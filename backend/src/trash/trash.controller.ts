import { Request, Response } from 'express';
import { getAuthenticatedUserId } from '../http/auth-user';
import { parseId } from '../http/ids';
import { TrashService } from './trash.service';

type TrashUseCases = Pick<
  TrashService,
  'listTrash' | 'restoreRecipe' | 'deleteRecipePermanently'
>;

export class TrashController {
  constructor(private readonly service: TrashUseCases = new TrashService()) {}

  list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.service.listTrash(getAuthenticatedUserId(req)));
  };

  restore = async (req: Request, res: Response): Promise<void> => {
    await this.service.restoreRecipe(
      parseId(req.params.id, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteRecipePermanently(
      parseId(req.params.id, 'recipe'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };
}
