import { categoryNotFoundError } from '../errors/not-found';
import { AppError } from '../errors/AppError';
import { NamedCatalogData, NamedCatalogService } from '../named-catalog/named-catalog.service';
import { Category } from './categories.entity';
import { CategoriesRepository } from './categories.repository';

export class CategoriesService extends NamedCatalogService<Category> {
  constructor(repository: NamedCatalogData<Category> = new CategoriesRepository()) {
    super(repository, {
      userForeignKey: 'categories_user_id_fkey',
      uniqueNameIndex: 'categories_user_name_lower_key',
      notFound: categoryNotFoundError,
      duplicateName: () => new AppError(
        'Já existe uma categoria com este nome.',
        409,
        'CATEGORY_ALREADY_EXISTS',
      ),
    });
  }
}
