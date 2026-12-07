import type { Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import { components } from './swagger.components';
import { authPaths } from './swagger.auth';
import { categoryPaths } from './swagger.categories';
import { contentPaths } from './swagger.content';
import { executionPaths } from './swagger.executions';
import { favoritePaths } from './swagger.favorites';
import { materialPaths } from './swagger.materials';
import { recipePaths } from './swagger.recipes';
import { tagPaths } from './swagger.tags';
import { userPaths } from './swagger.users';

export const swaggerDocument: object = {
  openapi: '3.0.3',
  info: {
    title: 'StitchLog API',
    version: '1.0.0',
    description: 'API para gerenciamento de receitas de crochê.',
  },
  servers: [
    {
      url: `http://localhost:${process.env.PORT || '3000'}`,
      description: 'Servidor local',
    },
  ],
  paths: {
    ...contentPaths,
    ...userPaths,
    ...authPaths,
    ...recipePaths,
    ...categoryPaths,
    ...tagPaths,
    ...materialPaths,
    ...executionPaths,
    ...favoritePaths,
  },
  components,
};

export function setupSwagger(app: Express): void {
  app.get('/api-docs.json', (_req, res) => res.json(swaggerDocument));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}
