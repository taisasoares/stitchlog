import { isDeepStrictEqual } from 'node:util';
import type { Pool, PoolClient } from 'pg';
import { pool } from '../db';
import { withTransaction } from '../transaction';
import { readContent } from './content.reader';
import { RecipeContent } from './content.types';
import { insertContent } from './content.writer';

interface StoredContent {
  versionId: number;
  content: RecipeContent;
}

const EMPTY_CONTENT: RecipeContent = { glossary: [], sections: [] };

export class ContentRepository {
  constructor(private readonly source: Pick<Pool, 'connect'> = pool) {}

  async findCurrent(recipeId: number): Promise<StoredContent | null> {
    return withTransaction(async (client) => {
      await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY');
      const result = await client.query<{ current_version_id: number | null }>(
        'SELECT current_version_id FROM recipes WHERE id = $1',
        [recipeId],
      );
      const versionId = result.rows[0]?.current_version_id;
      if (!versionId) return null;
      return { versionId, content: await this.findByVersion(client, versionId) };
    }, this.source);
  }

  async replace(recipeId: number, content: RecipeContent): Promise<number | null> {
    return withTransaction((client) => this.save(client, recipeId, content), this.source);
  }

  async save(
    client: PoolClient,
    recipeId: number,
    content: RecipeContent,
  ): Promise<number | null> {
    const recipe = await client.query<{ current_version_id: number | null }>(
      'SELECT current_version_id FROM recipes WHERE id = $1 FOR UPDATE',
      [recipeId],
    );
    if (recipe.rowCount !== 1) throw new Error(`Receita ${recipeId} não existe.`);

    const currentId = recipe.rows[0].current_version_id;
    const current = currentId ? await this.findByVersion(client, currentId) : EMPTY_CONTENT;
    if (isDeepStrictEqual(current, content)) return currentId;

    const version = await client.query<{ id: number }>(
      `INSERT INTO recipe_versions (recipe_id, version_number)
       SELECT $1::integer, COALESCE(MAX(version_number), 0) + 1
       FROM recipe_versions WHERE recipe_id = $1::integer
       RETURNING id`,
      [recipeId],
    );
    const versionId = version.rows[0].id;
    await insertContent(client, versionId, content);
    await client.query(
      'UPDATE recipes SET current_version_id = $2 WHERE id = $1',
      [recipeId, versionId],
    );
    await client.query(
      `DELETE FROM recipe_versions v
       WHERE v.recipe_id = $1 AND v.id <> $2
         AND NOT EXISTS (SELECT 1 FROM executions e WHERE e.version_id = v.id)`,
      [recipeId, versionId],
    );
    return versionId;
  }

  async findByVersion(client: PoolClient, versionId: number): Promise<RecipeContent> {
    return readContent(client, versionId);
  }
}
