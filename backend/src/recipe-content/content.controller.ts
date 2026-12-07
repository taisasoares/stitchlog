import { Request, Response } from 'express';
import { getAuthenticatedUserId } from '../http/auth-user';
import { parseId } from '../http/ids';
import { ContentService } from './content.service';

type ContentUseCases = Pick<ContentService, 'getRecipeContent'>;

export class ContentController {
  constructor(private readonly service: ContentUseCases = new ContentService()) {}

  get = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const recipeId = parseId(req.params.recipeId, 'recipe');
    res.json(await this.service.getRecipeContent(recipeId, userId));
  };
}
