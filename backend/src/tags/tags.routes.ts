import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { addCatalogRoutes } from '../named-catalog/named-catalog.routes';
import { TagsController } from './tags.controller';

const router = Router();
const controller = new TagsController();
addCatalogRoutes(router, '/tags', controller);

router.get('/recipes/:recipeId/tags', requireAuth, controller.getRecipeTags);
router.post('/recipes/:recipeId/tags/:tagId', requireAuth, controller.attachToRecipe);
router.delete('/recipes/:recipeId/tags/:tagId', requireAuth, controller.detachFromRecipe);

export default router;
