import { Request, Response } from 'express';
import { getAuthenticatedUserId } from '../http/auth-user';
import { parseId } from '../http/ids';
import { imageRequiredError } from '../images/image-errors';
import { RecipeImagesService } from './recipe-images.service';

type RecipeImagesUseCases = Pick<RecipeImagesService, 'upload' | 'find' | 'read' | 'remove'>;

export class RecipeImagesController {
  constructor(private readonly service: RecipeImagesUseCases = new RecipeImagesService()) {}

  upload = async (req: Request, res: Response): Promise<void> => {
    if (!req.file) throw imageRequiredError();
    const result = await this.service.upload(
      parseId(req.params.id, 'recipe'),
      getAuthenticatedUserId(req),
      req.file,
    );
    res.json(result);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.remove(parseId(req.params.id, 'recipe'), getAuthenticatedUserId(req));
    res.status(204).send();
  };

  get = async (req: Request, res: Response): Promise<void> => {
    const metadata = await this.service.find(
      parseId(req.params.id, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.set({
      'Cache-Control': 'private, no-cache',
      ETag: `W/"${metadata.recipeId}-${metadata.updatedAt.getTime()}"`,
      'Last-Modified': metadata.updatedAt.toUTCString(),
    });
    res.vary('Authorization');
    if (req.fresh) {
      res.status(304).end();
      return;
    }
    const image = await this.service.read(metadata);
    res.type(image.mimeType).send(image.buffer);
  };
}
