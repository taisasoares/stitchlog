import { Request, Response } from 'express';
import { getAuthenticatedUserId } from '../http/auth-user';
import { parseId } from '../http/ids';
import { validateFilters, validatePage, validateRecipeInput, validateRelations } from './recipe.input';
import { RecipesService } from './recipes.service';

type RecipesUseCases = Pick<
  RecipesService,
  'listAllRecipes' | 'getRecipeById' | 'createRecipe' | 'updateRecipe' | 'deleteRecipe'
>;

export class RecipesController {
  constructor(private readonly service: RecipesUseCases = new RecipesService()) {}

  getAll = async (req: Request, res: Response): Promise<void> => {
    const recipes = await this.service.listAllRecipes(
      getAuthenticatedUserId(req),
      validateFilters(req.query),
      validatePage(req.query),
    );
    res.json(recipes);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const recipe = await this.service.getRecipeById(
      parseId(req.params.id, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.status(200).json(recipe);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const recipe = await this.service.createRecipe(
      getAuthenticatedUserId(req),
      { ...validateRecipeInput(req.body), ...validateRelations(req.body) },
    );
    res.status(201).json(recipe);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const recipe = await this.service.updateRecipe(
      parseId(req.params.id, 'recipe'),
      getAuthenticatedUserId(req),
      {
        ...validateRecipeInput(req.body),
        ...validateRelations(req.body, { requireBaseVersion: true }),
      },
    );
    res.status(200).json(recipe);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteRecipe(
      parseId(req.params.id, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };
}
