import { Router } from 'express';
import authRoutes from './auth/auth.routes';
import categoryRoutes from './categories/categories.routes';
import contentRoutes from './recipe-content/content.routes';
import executionRoutes from './executions/executions.routes';
import favoriteRoutes from './favorites/favorites.routes';
import materialRoutes from './materials/materials.routes';
import recipeImageRoutes from './recipe-images/recipe-images.routes';
import recipeRoutes from './recipes/recipes.routes';
import stitchTypeRoutes from './stitch-types/stitch-types.routes';
import tagRoutes from './tags/tags.routes';
import trashRoutes from './trash/trash.routes';
import userRoutes from './users/users.routes';

export const apiRouters: Router[] = [
  authRoutes, userRoutes, recipeRoutes, recipeImageRoutes, categoryRoutes, tagRoutes,
  materialRoutes, executionRoutes, favoriteRoutes, trashRoutes, contentRoutes,
  stitchTypeRoutes,
];

interface RouteLayer {
  route?: { path: string; stack: Array<{ method: string }> };
}

export type RouteMethod = 'get' | 'post' | 'put' | 'delete';

export function listApiRoutes(): Array<{ method: RouteMethod; path: string }> {
  return apiRouters.flatMap((router) => (router.stack as unknown as RouteLayer[])
    .flatMap((layer) => {
      const { route } = layer;
      if (!route) return [];
      return [...new Set(route.stack.map((handler) => handler.method))]
        .map((method) => ({ method: method as RouteMethod, path: route.path }));
    }));
}
