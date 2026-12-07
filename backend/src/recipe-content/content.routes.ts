import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { ContentController } from './content.controller';

const router = Router();
const controller = new ContentController();

router.get('/recipes/:recipeId/content', requireAuth, controller.get);

export default router;
