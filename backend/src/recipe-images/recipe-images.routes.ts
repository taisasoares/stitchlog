import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { RecipeImagesController } from './recipe-images.controller';
import { parseImage } from '../images/image-upload';

const router = Router();
const controller = new RecipeImagesController();

router.get('/recipes/:id/image', requireAuth, controller.get);
router.put('/recipes/:id/image', requireAuth, parseImage, controller.upload);
router.delete('/recipes/:id/image', requireAuth, controller.remove);

export default router;
