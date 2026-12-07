import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { NamedCatalogController, NamedCatalogUseCases } from './named-catalog.controller';

export function addCatalogRoutes(
  router: Router,
  path: string,
  controller: NamedCatalogController<NamedCatalogUseCases>,
): void {
  router.get(path, requireAuth, controller.getAll);
  router.get(`${path}/:id`, requireAuth, controller.getById);
  router.post(path, requireAuth, controller.create);
  router.put(`${path}/order`, requireAuth, controller.reorder);
  router.put(`${path}/:id`, requireAuth, controller.update);
  router.delete(`${path}/:id`, requireAuth, controller.remove);
}
