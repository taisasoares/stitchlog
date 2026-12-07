import { pool } from '../db';
import { NamedCatalogRepository } from '../named-catalog/named-catalog.repository';
import { Tag } from './tags.entity';

export class TagsRepository extends NamedCatalogRepository<Tag> {
  constructor() {
    super('tags', Tag);
  }

  async findByRecipeId(recipeId: number, userId: number): Promise<Tag[]> {
    const result = await pool.query<{ id: number; name: string }>(`
      SELECT t.id, t.name
      FROM tags t
      JOIN recipe_tags rt ON rt.tag_id = t.id
      WHERE rt.recipe_id = $1 AND rt.user_id = $2
      ORDER BY t.position, LOWER(t.name), t.id;
    `, [recipeId, userId]);

    return result.rows.map((row) => this.toEntity(row));
  }

  async attachToRecipe(userId: number, recipeId: number, tagId: number): Promise<void> {
    await pool.query(`
      INSERT INTO recipe_tags (user_id, recipe_id, tag_id)
      VALUES ($1, $2, $3)
      ON CONFLICT DO NOTHING;
    `, [userId, recipeId, tagId]);
  }

  async detachFromRecipe(userId: number, recipeId: number, tagId: number): Promise<void> {
    await pool.query(`
      DELETE FROM recipe_tags
      WHERE user_id = $1 AND recipe_id = $2 AND tag_id = $3;
    `, [userId, recipeId, tagId]);
  }
}
