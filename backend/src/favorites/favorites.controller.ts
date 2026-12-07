import { Request, Response } from 'express';
import { getAuthenticatedUserId } from '../http/auth-user';
import { parseId } from '../http/ids';
import { FavoritesService } from './favorites.service';

type FavoritesUseCases = Pick<
  FavoritesService,
  'listUserFavorites' | 'addFavorite' | 'removeFavorite'
>;

export class FavoritesController {
  constructor(private readonly service: FavoritesUseCases = new FavoritesService()) {}

  getUserFavorites = async (req: Request, res: Response): Promise<void> => {
    const recipes = await this.service.listUserFavorites(
      parseId(req.params.userId, 'user'),
      getAuthenticatedUserId(req),
    );
    res.json(recipes);
  };

  add = async (req: Request, res: Response): Promise<void> => {
    await this.service.addFavorite(
      parseId(req.params.userId, 'user'),
      parseId(req.params.recipeId, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.removeFavorite(
      parseId(req.params.userId, 'user'),
      parseId(req.params.recipeId, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };
}
