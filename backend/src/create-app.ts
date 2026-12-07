import express, { Express } from 'express';
import { setupSwagger } from '../docs/swagger';
import { errorHandler } from './errors/errorHandler';
import { notFoundHandler } from './errors/notFoundHandler';
import { apiRouters } from './routes';

export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.use('/api/recipes', express.json({ limit: '1mb' }));
  app.use(express.json());

  setupSwagger(app);

  for (const router of apiRouters) app.use('/api', router);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
