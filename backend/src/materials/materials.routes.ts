import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { addCatalogRoutes } from '../named-catalog/named-catalog.routes';
import { MaterialsController } from './materials.controller';

const router = Router();
const controller = new MaterialsController();

addCatalogRoutes(router, '/materials', controller);

router.get('/recipes/:recipeId/materials', requireAuth, controller.getRecipeMaterials);
router.post('/recipes/:recipeId/materials', requireAuth, controller.attachToRecipe);
router.put(
  '/recipes/:recipeId/materials/:materialId',
  requireAuth,
  controller.updateRecipeMaterial,
);
router.delete(
  '/recipes/:recipeId/materials/:materialId',
  requireAuth,
  controller.detachFromRecipe,
);

export default router;
