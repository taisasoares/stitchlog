import { Router } from 'express';
import { requireAuth } from '../auth/requireAuth';
import { STITCH_CATALOG } from '../recipe-content/content.types';

const router = Router();

router.get('/stitch-types', requireAuth, (_req, res) => {
  res.json(STITCH_CATALOG);
});

export default router;
