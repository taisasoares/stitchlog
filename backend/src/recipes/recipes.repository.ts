import type { PoolClient } from 'pg';
import { FIRST_PAGE, Page, Paged } from '../http/pagination';
import { pool } from '../db';
import { ContentRepository } from '../recipe-content/content.repository';
import { RecipeContent } from '../recipe-content/content.types';
import { withTransaction } from '../transaction';
import { RECIPE_COLUMNS, RECIPE_JOINS, RecipeRow, toRecipe } from './recipe-row';
import { Recipe } from './recipes.entity';
import { RECIPE_DIFFICULTIES, RecipeDifficulty, RecipeSort } from './recipes.constants';

export interface RecipeWriteData {
  title: string;
  description: string | null;
  difficulty: RecipeDifficulty;
  categoryId: number | null;
}

interface CreateRecipeData extends RecipeWriteData {
  userId: number;
}

export interface RecipeRelations {
  tagIds?: number[];
  materials?: Array<{ materialId: number; quantity: number | null; notes: string | null }>;
  content?: RecipeContent;
  baseVersionId?: number | null;
}

export class ContentConflictError extends Error {}

interface RecipeAccessRecord {
  ownerId: number;
  deletedAt: Date | null;
}

export interface RecipeFilters {
  search?: string;
  categoryId?: number;
  difficulty?: RecipeDifficulty;
  tagId?: number;
  sort?: RecipeSort;
  favorites?: boolean;
}

const DIFFICULTY_RANK = `array_position(ARRAY[${
  RECIPE_DIFFICULTIES.map((difficulty) => `'${difficulty}'`).join(', ')
}]::text[], r.difficulty::text)`;

const NEWEST = 'r.created_at DESC, r.id DESC';

const ORDER_BY: Record<RecipeSort, string> = {
  recent: NEWEST,
  oldest: 'r.created_at, r.id',
  title_asc: `LOWER(r.title), ${NEWEST}`,
  title_desc: `LOWER(r.title) DESC, ${NEWEST}`,
  difficulty_asc: `${DIFFICULTY_RANK}, ${NEWEST}`,
  difficulty_desc: `${DIFFICULTY_RANK} DESC, ${NEWEST}`,
};

export class RecipesRepository {
  constructor(
    private readonly contentRepository: Pick<ContentRepository, 'save'> = new ContentRepository(),
  ) {}

  async findAll(
    userId: number,
    filters: RecipeFilters = {},
    page: Page = FIRST_PAGE,
  ): Promise<Paged<Recipe>> {
    const matching = `
      FROM recipes r
      ${RECIPE_JOINS}
      LEFT JOIN favorites f ON f.recipe_id = r.id AND f.user_id = r.user_id
      WHERE r.user_id = $5
        AND r.deleted_at IS NULL
        AND ($1::text IS NULL OR r.title ILIKE '%' || $1 || '%')
        AND ($2::integer IS NULL OR r.category_id = $2)
        AND ($3::text IS NULL OR LOWER(r.difficulty) = LOWER($3))
        AND ($4::integer IS NULL OR EXISTS (
          SELECT 1
          FROM recipe_tags rt
          WHERE rt.recipe_id = r.id AND rt.tag_id = $4
        ))
        AND (NOT $6::boolean OR f.recipe_id IS NOT NULL)`;
    const values = [
      filters.search?.replace(/[\\%_]/g, '\\$&') ?? null,
      filters.categoryId ?? null,
      filters.difficulty ?? null,
      filters.tagId ?? null,
      userId,
      filters.favorites ?? false,
    ];
    const order = filters.favorites && !filters.sort
      ? 'f.created_at DESC, r.id DESC'
      : ORDER_BY[filters.sort ?? 'recent'];

    const [result, count] = await Promise.all([
      pool.query<RecipeRow>(
        `SELECT ${RECIPE_COLUMNS} ${matching} ORDER BY ${order} LIMIT $7 OFFSET $8`,
        [...values, page.limit, page.offset],
      ),
      pool.query<{ total: number }>(`SELECT COUNT(*)::integer AS total ${matching}`, values),
    ]);
    return { items: result.rows.map(toRecipe), total: count.rows[0].total };
  }

  async findById(
    id: number,
    userId: number,
    executor: Pick<PoolClient, 'query'> = pool,
  ): Promise<Recipe | null> {
    const query = `
      SELECT ${RECIPE_COLUMNS}
      FROM recipes r
      ${RECIPE_JOINS}
      WHERE r.id = $1 AND r.user_id = $2 AND r.deleted_at IS NULL
      LIMIT 1;
    `;
    const result = await executor.query<RecipeRow>(query, [id, userId]);
    const row = result.rows[0];
    return row ? toRecipe(row) : null;
  }

  async findAccessById(id: number): Promise<RecipeAccessRecord | null> {
    const result = await pool.query<{ user_id: number; deleted_at: Date | null }>(`
      SELECT user_id, deleted_at
      FROM recipes
      WHERE id = $1
      LIMIT 1;
    `, [id]);

    const row = result.rows[0];
    return row ? { ownerId: row.user_id, deletedAt: row.deleted_at } : null;
  }

  async create(data: CreateRecipeData, relations: RecipeRelations = {}): Promise<Recipe> {
    return withTransaction(async (client) => {
      const result = await client.query<{ id: number }>(`
        INSERT INTO recipes (title, description, difficulty, category_id, user_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id;
      `, [data.title, data.description, data.difficulty, data.categoryId, data.userId]);

      const { id } = result.rows[0];
      await this.saveRelations(client, data.userId, id, relations);
      return (await this.findById(id, data.userId, client))!;
    });
  }

  async update(
    id: number,
    userId: number,
    data: RecipeWriteData,
    relations: RecipeRelations = {},
  ): Promise<Recipe | null> {
    return withTransaction(async (client) => {
      const result = await client.query(`
        UPDATE recipes
        SET title = $3,
            description = $4,
            difficulty = $5,
            category_id = $6
        WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL;
      `, [id, userId, data.title, data.description, data.difficulty, data.categoryId]);
      if (result.rowCount !== 1) return null;

      await this.saveRelations(client, userId, id, relations);
      return this.findById(id, userId, client);
    });
  }

  private async saveRelations(
    client: PoolClient,
    userId: number,
    recipeId: number,
    { tagIds, materials, content, baseVersionId }: RecipeRelations,
  ): Promise<void> {
    if (content && baseVersionId !== undefined) {
      const current = await client.query<{ current_version_id: number | null }>(
        'SELECT current_version_id FROM recipes WHERE id = $1',
        [recipeId],
      );
      if (current.rows[0].current_version_id !== baseVersionId) throw new ContentConflictError();
    }
    if (tagIds) {
      await client.query('DELETE FROM recipe_tags WHERE recipe_id = $1', [recipeId]);
      await client.query(`
        INSERT INTO recipe_tags (user_id, recipe_id, tag_id)
        SELECT $1::integer, $2::integer, UNNEST($3::integer[]);
      `, [userId, recipeId, tagIds]);
    }
    if (materials) {
      await client.query('DELETE FROM recipe_materials WHERE recipe_id = $1', [recipeId]);
      for (const [index, material] of materials.entries()) {
        await client.query(`
          INSERT INTO recipe_materials
            (user_id, recipe_id, material_id, quantity, notes, position)
          VALUES ($1, $2, $3, $4, $5, $6);
        `, [userId, recipeId, material.materialId, material.quantity, material.notes, index + 1]);
      }
    }
    if (content) await this.contentRepository.save(client, recipeId, content);
  }

  async moveToTrash(id: number, userId: number): Promise<boolean> {
    const result = await pool.query(`
      UPDATE recipes
      SET deleted_at = NOW()
      WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL;
    `, [id, userId]);
    return result.rowCount === 1;
  }
}
