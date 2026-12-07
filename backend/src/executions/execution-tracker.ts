import type { Pool, PoolClient } from 'pg';
import { pool } from '../db';
import { AppError } from '../errors/AppError';
import { executionNotFoundError } from '../errors/not-found';
import { ContentRepository } from '../recipe-content/content.repository';
import { withTransaction } from '../transaction';
import {
  applyAction,
  ExecutionActionError,
  initialState,
  summarize,
} from './execution-navigator';
import { cursorColumns, loadNodeIds, loadState, saveState } from './execution-state.repository';
import { findExecution, insertExecution, lockCurrentVersion, updateExecution } from './execution.queries';
import { ExecutionAction, ExecutionState, TrackedExecution } from './execution.types';
import { toTrackedExecution } from './execution.view';

export class ExecutionTracker {
  constructor(
    private readonly source: Pick<Pool, 'connect'> = pool,
    private readonly content: Pick<ContentRepository, 'findByVersion'> = new ContentRepository(),
  ) {}

  async start(userId: number, recipeId: number): Promise<number | null> {
    return withTransaction(async (client) => {
      const versionId = await lockCurrentVersion(client, userId, recipeId);
      if (!versionId) return null;
      const content = await this.content.findByVersion(client, versionId);
      if (content.sections.length === 0) return null;

      const state = initialState(content);
      const ids = await loadNodeIds(client, versionId);
      return insertExecution(
        client, userId, recipeId, versionId,
        summarize(content, state).progress, cursorColumns(state.cursor, ids),
      );
    }, this.source);
  }

  async read(userId: number, executionId: number): Promise<TrackedExecution> {
    return withTransaction(async (client) => {
      await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY');
      const loaded = await this.load(client, userId, executionId, false);
      return toTrackedExecution(loaded.execution, loaded.content, loaded.state);
    }, this.source);
  }

  async act(
    userId: number,
    executionId: number,
    revision: number,
    action: ExecutionAction,
  ): Promise<TrackedExecution> {
    return withTransaction(async (client) => {
      const { execution, content, state, ids } = await this.load(client, userId, executionId, true);
      if (execution.revision !== revision) {
        throw new AppError(
          'O andamento mudou em outro lugar. Recarregue antes de continuar.',
          409,
          'EXECUTION_REVISION_CONFLICT',
        );
      }

      let next: ExecutionState;
      try {
        next = applyAction(content, state, action);
      } catch (error) {
        if (!(error instanceof ExecutionActionError)) throw error;
        throw new AppError(error.message, 409, 'EXECUTION_ACTION_NOT_ALLOWED');
      }

      await saveState(client, executionId, execution.version_id, state, next, ids);
      const { completed, progress } = summarize(content, next);
      await updateExecution(
        client, executionId, completed ? 'completed' : 'in_progress',
        progress, cursorColumns(next.cursor, ids),
      );
      return toTrackedExecution({ ...execution, revision: revision + 1 }, content, next);
    }, this.source);
  }

  private async load(client: PoolClient, userId: number, executionId: number, lock: boolean) {
    const execution = await findExecution(client, userId, executionId, lock);
    if (!execution) {
      throw executionNotFoundError();
    }
    const content = await this.content.findByVersion(client, execution.version_id);
    const ids = await loadNodeIds(client, execution.version_id);
    return { execution, content, ids, state: await loadState(client, execution, ids) };
  }
}
