import { pool } from '../db';
import { RECIPE_COLUMNS, RECIPE_JOINS, recipeFields, RecipeRow } from '../recipes/recipe-row';
import { TrashedRecipe } from './trash.entity';

interface TrashedRecipeRow extends RecipeRow {
  deleted_at: Date;
}

export class TrashRepository {
  async findAll(userId: number): Promise<TrashedRecipe[]> {
    const result = await pool.query<TrashedRecipeRow>(`
      SELECT ${RECIPE_COLUMNS}, r.deleted_at
      FROM recipes r
      ${RECIPE_JOINS}
      WHERE r.user_id = $1 AND r.deleted_at IS NOT NULL
      ORDER BY r.deleted_at DESC, r.id DESC;
    `, [userId]);

    return result.rows.map((row) => new TrashedRecipe(...recipeFields(row), row.deleted_at));
  }

  async restore(id: number, userId: number): Promise<boolean> {
    const result = await pool.query(`
      UPDATE recipes
      SET deleted_at = NULL
      WHERE id = $1 AND user_id = $2 AND deleted_at IS NOT NULL;
    `, [id, userId]);
    return result.rowCount === 1;
  }

  async deletePermanently(id: number, userId: number): Promise<boolean> {
    const result = await pool.query(`
      DELETE FROM recipes
      WHERE id = $1 AND user_id = $2 AND deleted_at IS NOT NULL;
    `, [id, userId]);
    return result.rowCount === 1;
  }
}
