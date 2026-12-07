import { Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { getAuthenticatedUserId } from '../http/auth-user';
import { isPositiveId, parseId } from '../http/ids';
import { ExecutionsService } from './executions.service';
import { parsePage } from '../http/pagination';
import { invalidExecutionFiltersError, parseExecutionFilters } from './execution-filters.input';
import { parseExecutionAction } from './execution-action.input';

type ExecutionsUseCases = Pick<
  ExecutionsService,
  | 'listAllExecutions'
  | 'getExecutionById'
  | 'getExecutionTimeline'
  | 'calculateExecutionProgress'
  | 'createExecution'
  | 'deleteExecution'
  | 'getExecutionState'
  | 'applyExecutionAction'
>;

export class ExecutionsController {
  constructor(private readonly service: ExecutionsUseCases = new ExecutionsService()) {}

  getAll = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.service.listAllExecutions(
      getAuthenticatedUserId(req),
      parseExecutionFilters(req.query),
      parsePage(req.query, invalidExecutionFiltersError),
    ));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const execution = await this.service.getExecutionById(
      parseId(req.params.id, 'execution'),
      getAuthenticatedUserId(req),
    );
    res.json(execution);
  };

  getTimeline = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.service.getExecutionTimeline(
      parseId(req.params.id, 'execution'),
      getAuthenticatedUserId(req),
    ));
  };

  getProgress = async (req: Request, res: Response): Promise<void> => {
    const progress = await this.service.calculateExecutionProgress(
      parseId(req.params.id, 'execution'),
      getAuthenticatedUserId(req),
    );
    res.json(progress);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const execution = await this.service.createExecution(userId, this.parseRecipeId(req.body));
    res.status(201).json(execution);
  };

  getState = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.service.getExecutionState(
      parseId(req.params.id, 'execution'),
      getAuthenticatedUserId(req),
    ));
  };

  act = async (req: Request, res: Response): Promise<void> => {
    const id = parseId(req.params.id, 'execution');
    const userId = getAuthenticatedUserId(req);
    const revision = (req.body as { revision?: unknown } | undefined)?.revision;
    const action = parseExecutionAction(req.body);
    if (!action || typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) {
      throw new AppError('Ação de execução inválida.', 400, 'INVALID_EXECUTION_ACTION');
    }
    res.json(await this.service.applyExecutionAction(id, userId, revision, action));
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteExecution(
      parseId(req.params.id, 'execution'),
      getAuthenticatedUserId(req),
    );
    res.status(204).send();
  };

  private parseRecipeId(body: unknown): number {
    const recipeId = (body as { recipeId?: unknown } | undefined)?.recipeId;
    if (!isPositiveId(recipeId)) {
      throw new AppError('Informe a receita a executar.', 400, 'INVALID_EXECUTION_DATA');
    }
    return recipeId;
  }
}
