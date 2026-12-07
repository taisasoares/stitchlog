import { AppError } from '../errors/AppError';
import { FIELD_LIMITS } from '../limits';
import { NamedCatalogController, NamedCatalogUseCases } from '../named-catalog/named-catalog.controller';
import { CategoriesService } from './categories.service';

export class CategoriesController extends NamedCatalogController<NamedCatalogUseCases> {
  constructor(service: NamedCatalogUseCases = new CategoriesService()) {
    super(service, {
      resource: 'category',
      maxNameLength: FIELD_LIMITS.categoryName,
      invalidData: () => new AppError(
        'Um nome de categoria válido é obrigatório.',
        400,
        'INVALID_CATEGORY_DATA',
      ),
    });
  }
}
