import { NamedCatalogRepository } from '../named-catalog/named-catalog.repository';
import { withTransaction } from '../transaction';
import { Category } from './categories.entity';

export class CategoriesRepository extends NamedCatalogRepository<Category> {
  constructor() {
    super('categories', Category);
  }

  async delete(id: number, userId: number): Promise<boolean> {
    return withTransaction(async (client) => {
      await client.query(
        'SELECT 1 FROM categories WHERE id = $1 AND user_id = $2 FOR UPDATE;',
        [id, userId],
      );
      await client.query(
        'UPDATE recipes SET category_id = NULL WHERE category_id = $1 AND user_id = $2;',
        [id, userId],
      );
      const result = await client.query(
        'DELETE FROM categories WHERE id = $1 AND user_id = $2;',
        [id, userId],
      );
      return result.rowCount === 1;
    });
  }
}
