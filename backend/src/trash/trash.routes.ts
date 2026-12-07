import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { TrashController } from './trash.controller';

const router = Router();
const controller = new TrashController();

router.get('/trash/recipes', requireAuth, controller.list);
router.post('/trash/recipes/:id/restore', requireAuth, controller.restore);
router.delete('/trash/recipes/:id', requireAuth, controller.remove);

export default router;
