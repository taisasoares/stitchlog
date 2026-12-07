import { pool } from '../db';
import { Recipe } from '../recipes/recipes.entity';
import { RECIPE_COLUMNS, RECIPE_JOINS, RecipeRow, toRecipe } from '../recipes/recipe-row';

export class FavoritesRepository {
  async findByUserId(userId: number): Promise<Recipe[]> {
    const result = await pool.query<RecipeRow>(`
      SELECT ${RECIPE_COLUMNS}
      FROM favorites f
      JOIN recipes r ON r.id = f.recipe_id
      ${RECIPE_JOINS}
      WHERE f.user_id = $1 AND r.user_id = $1 AND r.deleted_at IS NULL
      ORDER BY f.created_at DESC;
    `, [userId]);

    return result.rows.map(toRecipe);
  }

  async exists(userId: number, recipeId: number): Promise<boolean> {
    const result = await pool.query(`
      SELECT 1
      FROM favorites
      WHERE user_id = $1 AND recipe_id = $2
      LIMIT 1;
    `, [userId, recipeId]);
    return result.rowCount === 1;
  }

  async create(userId: number, recipeId: number): Promise<void> {
    await pool.query(
      'INSERT INTO favorites (user_id, recipe_id) VALUES ($1, $2);',
      [userId, recipeId],
    );
  }

  async delete(userId: number, recipeId: number): Promise<boolean> {
    const result = await pool.query(`
      DELETE FROM favorites
      WHERE user_id = $1 AND recipe_id = $2;
    `, [userId, recipeId]);
    return result.rowCount === 1;
  }
}
