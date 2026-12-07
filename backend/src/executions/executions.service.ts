import { executionNotFoundError } from '../errors/not-found';
import { RecipeAccess } from '../access/recipe-access';
import { AppError } from '../errors/AppError';
import { Page } from '../http/pagination';
import { ExecutionFilters } from './execution-filters.input';
import { Execution } from './executions.entity';
import { ExecutionPage, ExecutionsRepository } from './executions.repository';
import { ExecutionAction, ExecutionTimeline, TrackedExecution } from './execution.types';
import { ExecutionTracker } from './execution-tracker';

export interface ExecutionProgress {
  execution_id: number;
  completed_items: number;
  total_items: number;
  progress: number | null;
}

type ExecutionsDataSource = Pick<
  ExecutionsRepository,
  'findAll' | 'findById' | 'findCompletedItems' | 'delete'
>;
type RecipeAccessPolicy = Pick<RecipeAccess, 'assertCanRead'>;
type Tracker = Pick<ExecutionTracker, 'start' | 'read' | 'act'>;

export class ExecutionsService {
  constructor(
    private readonly repository: ExecutionsDataSource = new ExecutionsRepository(),
    private readonly access: RecipeAccessPolicy = new RecipeAccess(),
    private readonly tracker: Tracker = new ExecutionTracker(),
  ) {}

  async listAllExecutions(
    userId: number,
    filters?: ExecutionFilters,
    page?: Page,
  ): Promise<ExecutionPage> {
    return this.repository.findAll(userId, filters, page);
  }

  async getExecutionById(id: number, userId: number): Promise<Execution> {
    const execution = await this.repository.findById(id, userId);
    if (!execution) throw executionNotFoundError();
    return execution;
  }

  async calculateExecutionProgress(id: number, userId: number): Promise<ExecutionProgress> {
    const tracked = await this.tracker.read(userId, id);
    return {
      execution_id: id,
      completed_items: tracked.completedItems,
      total_items: tracked.totalItems,
      progress: tracked.progress,
    };
  }

  async getExecutionTimeline(id: number, userId: number): Promise<ExecutionTimeline> {
    const execution = await this.getExecutionById(id, userId);
    const completed = await this.repository.findCompletedItems(id);
    const items = completed.flatMap(({ completedAt, ...item }) => (
      completedAt ? [{ ...item, completedAt: completedAt.toISOString() }] : []
    ));
    return {
      startedAt: execution.started_at.toISOString(),
      completedAt: execution.completed_at?.toISOString() ?? null,
      undatedItems: completed.length - items.length,
      items,
    };
  }

  async createExecution(userId: number, recipeId: number): Promise<Execution> {
    await this.access.assertCanRead(userId, recipeId);
    const id = await this.tracker.start(userId, recipeId);
    if (id === null) {
      throw new AppError(
        'Cadastre o passo a passo da receita antes de executá-la.',
        409,
        'RECIPE_CONTENT_EMPTY',
      );
    }
    return this.getExecutionById(id, userId);
  }

  async getExecutionState(id: number, userId: number): Promise<TrackedExecution> {
    return this.tracker.read(userId, id);
  }

  async applyExecutionAction(
    id: number,
    userId: number,
    revision: number,
    action: ExecutionAction,
  ): Promise<TrackedExecution> {
    return this.tracker.act(userId, id, revision, action);
  }

  async deleteExecution(id: number, userId: number): Promise<void> {
    if (!await this.repository.delete(id, userId)) throw executionNotFoundError();
  }
}
