import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { FavoritesController } from './favorites.controller';

const router = Router();
const controller = new FavoritesController();

router.get('/users/:userId/favorites', requireAuth, controller.getUserFavorites);
router.post('/users/:userId/favorites/:recipeId', requireAuth, controller.add);
router.delete('/users/:userId/favorites/:recipeId', requireAuth, controller.remove);

export default router;
