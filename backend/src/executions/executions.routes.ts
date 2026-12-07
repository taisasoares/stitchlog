import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { ExecutionsController } from './executions.controller';

const router = Router();
const controller = new ExecutionsController();

router.get('/executions', requireAuth, controller.getAll);
router.get('/executions/:id/timeline', requireAuth, controller.getTimeline);
router.get('/executions/:id/progress', requireAuth, controller.getProgress);
router.get('/executions/:id/state', requireAuth, controller.getState);
router.post('/executions/:id/actions', requireAuth, controller.act);
router.get('/executions/:id', requireAuth, controller.getById);
router.post('/executions', requireAuth, controller.create);
router.delete('/executions/:id', requireAuth, controller.remove);

export default router;
