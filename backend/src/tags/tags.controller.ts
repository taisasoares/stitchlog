import { Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { getAuthenticatedUserId } from '../http/auth-user';
import { parseId } from '../http/ids';
import { FIELD_LIMITS } from '../limits';
import { NamedCatalogController, NamedCatalogUseCases } from '../named-catalog/named-catalog.controller';
import { TagsService } from './tags.service';

type TagsUseCases = NamedCatalogUseCases
  & Pick<TagsService, 'listRecipeTags' | 'attachTagToRecipe' | 'detachTagFromRecipe'>;

export class TagsController extends NamedCatalogController<TagsUseCases> {
  constructor(service: TagsUseCases = new TagsService()) {
    super(service, {
      resource: 'tag',
      maxNameLength: FIELD_LIMITS.tagName,
      invalidData: () => new AppError('Um nome de tag válido é obrigatório.', 400, 'INVALID_TAG_DATA'),
    });
  }

  getRecipeTags = async (req: Request, res: Response): Promise<void> => {
    const tags = await this.service.listRecipeTags(
      parseId(req.params.recipeId, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.json(tags);
  };

  attachToRecipe = async (req: Request, res: Response): Promise<void> => {
    await this.service.attachTagToRecipe(
      parseId(req.params.recipeId, 'recipe'),
      parseId(req.params.tagId, 'tag'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };

  detachFromRecipe = async (req: Request, res: Response): Promise<void> => {
    await this.service.detachTagFromRecipe(
      parseId(req.params.recipeId, 'recipe'),
      parseId(req.params.tagId, 'tag'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };
}
