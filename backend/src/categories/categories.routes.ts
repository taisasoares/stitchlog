import { Router } from 'express';
import { addCatalogRoutes } from '../named-catalog/named-catalog.routes';
import { CategoriesController } from './categories.controller';

const router = Router();
addCatalogRoutes(router, '/categories', new CategoriesController());

export default router;
