import { pool } from '../db';

export interface RecipeImageMetadata {
  recipeId: number;
  filename: string;
  mimeType: string;
  updatedAt: Date;
}

export interface SaveRecipeImageData {
  recipeId: number;
  filename: string;
  mimeType: string;
}

interface RecipeImageRow {
  recipe_id: number;
  filename: string;
  mime_type: string;
  updated_at: Date;
}

export class RecipeImagesRepository {
  async findByRecipeId(recipeId: number): Promise<RecipeImageMetadata | null> {
    const result = await pool.query<RecipeImageRow>(`
      SELECT recipe_id, filename, mime_type, updated_at
      FROM recipe_images
      WHERE recipe_id = $1
      LIMIT 1;
    `, [recipeId]);
    const row = result.rows[0];
    return row ? this.toMetadata(row) : null;
  }

  async findFilenamesByUserId(userId: number): Promise<string[]> {
    const result = await pool.query<{ filename: string }>(`
      SELECT i.filename
      FROM recipe_images i
      JOIN recipes r ON r.id = i.recipe_id
      WHERE r.user_id = $1;
    `, [userId]);
    return result.rows.map((row) => row.filename);
  }

  async save(data: SaveRecipeImageData): Promise<string | null> {
    const previous = await this.findByRecipeId(data.recipeId);
    await pool.query(`
      INSERT INTO recipe_images (
        recipe_id, filename, mime_type, updated_at
      )
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT (recipe_id) DO UPDATE
      SET filename = EXCLUDED.filename,
          mime_type = EXCLUDED.mime_type,
          updated_at = NOW();
    `, [data.recipeId, data.filename, data.mimeType]);
    return previous?.filename ?? null;
  }

  async delete(recipeId: number): Promise<string | null> {
    const result = await pool.query<{ filename: string }>(
      'DELETE FROM recipe_images WHERE recipe_id = $1 RETURNING filename;',
      [recipeId],
    );
    return result.rows[0]?.filename ?? null;
  }

  private toMetadata(row: RecipeImageRow): RecipeImageMetadata {
    return {
      recipeId: row.recipe_id,
      filename: row.filename,
      mimeType: row.mime_type,
      updatedAt: row.updated_at,
    };
  }
}
