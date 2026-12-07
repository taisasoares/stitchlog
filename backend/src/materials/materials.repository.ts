import { pool } from '../db';
import { NamedCatalogRepository } from '../named-catalog/named-catalog.repository';
import { Material, RecipeMaterial } from './materials.entity';

interface RecipeMaterialRow {
  id: number;
  name: string;
  quantity: number | null;
  notes: string | null;
  position: number;
}

export interface RecipeMaterialWriteData {
  quantity: number | null;
  notes: string | null;
}

export class MaterialsRepository extends NamedCatalogRepository<Material> {
  constructor() {
    super('materials', Material);
  }

  async findByRecipeId(recipeId: number, userId: number): Promise<RecipeMaterial[]> {
    const result = await pool.query<RecipeMaterialRow>(`
      SELECT m.id, m.name, rm.quantity, rm.notes, rm.position
      FROM recipe_materials rm
      JOIN materials m ON m.id = rm.material_id
      WHERE rm.recipe_id = $1 AND rm.user_id = $2
      ORDER BY rm.position, m.id;
    `, [recipeId, userId]);

    return result.rows.map((row) => this.toRecipeMaterial(row));
  }

  async attachToRecipe(
    userId: number,
    recipeId: number,
    materialId: number,
    data: RecipeMaterialWriteData,
  ): Promise<RecipeMaterial> {
    const result = await pool.query<RecipeMaterialRow>(`
      WITH inserted AS (
        INSERT INTO recipe_materials (user_id, recipe_id, material_id, quantity, notes, position)
        SELECT $1::integer, $2::integer, $3::integer, $4::integer, $5::varchar,
               COALESCE(MAX(position), 0) + 1
        FROM recipe_materials
        WHERE recipe_id = $2::integer
        RETURNING material_id, quantity, notes, position
      )
      SELECT m.id, m.name, i.quantity, i.notes, i.position
      FROM inserted i
      JOIN materials m ON m.id = i.material_id;
    `, [userId, recipeId, materialId, data.quantity, data.notes]);

    return this.toRecipeMaterial(result.rows[0]);
  }

  async updateRecipeMaterial(
    userId: number,
    recipeId: number,
    materialId: number,
    data: RecipeMaterialWriteData,
  ): Promise<RecipeMaterial | null> {
    const result = await pool.query<RecipeMaterialRow>(`
      WITH updated AS (
        UPDATE recipe_materials
        SET quantity = $4, notes = $5
        WHERE user_id = $1 AND recipe_id = $2 AND material_id = $3
        RETURNING material_id, quantity, notes, position
      )
      SELECT m.id, m.name, u.quantity, u.notes, u.position
      FROM updated u
      JOIN materials m ON m.id = u.material_id;
    `, [userId, recipeId, materialId, data.quantity, data.notes]);

    const row = result.rows[0];
    return row ? this.toRecipeMaterial(row) : null;
  }

  async detachFromRecipe(userId: number, recipeId: number, materialId: number): Promise<void> {
    await pool.query(`
      DELETE FROM recipe_materials
      WHERE user_id = $1 AND recipe_id = $2 AND material_id = $3;
    `, [userId, recipeId, materialId]);
  }

  private toRecipeMaterial(row: RecipeMaterialRow): RecipeMaterial {
    return new RecipeMaterial(row.id, row.name, row.quantity, row.notes, row.position);
  }
}
