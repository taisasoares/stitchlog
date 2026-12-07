import type { PoolClient } from 'pg';
import { StructuredExecutionRow } from './execution-state.repository';

export async function lockCurrentVersion(
  client: PoolClient,
  userId: number,
  recipeId: number,
): Promise<number | null> {
  const recipe = await client.query<{ current_version_id: number | null }>(
    `SELECT current_version_id FROM recipes
     WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL FOR SHARE`,
    [recipeId, userId],
  );
  return recipe.rows[0]?.current_version_id ?? null;
}

export async function insertExecution(
  client: PoolClient,
  userId: number,
  recipeId: number,
  versionId: number,
  progress: number | null,
  cursor: (number | null)[],
): Promise<number> {
  const inserted = await client.query<{ id: number }>(
    `INSERT INTO executions (
       user_id, recipe_id, version_id, status, progress,
       cursor_step_id, cursor_unit, cursor_pass, cursor_row
     ) VALUES ($1, $2, $3, 'in_progress', $4, $5, $6, $7, $8)
     RETURNING id`,
    [userId, recipeId, versionId, progress, ...cursor],
  );
  return inserted.rows[0].id;
}

export async function findExecution(
  client: PoolClient,
  userId: number,
  executionId: number,
  lock: boolean,
): Promise<StructuredExecutionRow | null> {
  const result = await client.query<StructuredExecutionRow>(
    `SELECT e.id, e.recipe_id, e.version_id, e.revision, r.current_version_id,
            e.cursor_step_id, e.cursor_unit, e.cursor_pass, e.cursor_row
     FROM executions e
     JOIN recipes r ON r.id = e.recipe_id
     WHERE e.id = $1 AND e.user_id = $2 AND r.deleted_at IS NULL
     ${lock ? 'FOR UPDATE OF e' : ''}`,
    [executionId, userId],
  );
  return result.rows[0] ?? null;
}

export async function updateExecution(
  client: PoolClient,
  executionId: number,
  status: 'in_progress' | 'completed',
  progress: number | null,
  cursor: (number | null)[],
): Promise<void> {
  await client.query(
    `UPDATE executions SET
       revision = revision + 1,
       status = $2::varchar,
       progress = $3,
       completed_at = CASE WHEN $2::varchar = 'completed'
                           THEN COALESCE(completed_at, NOW()) END,
       cursor_step_id = $4, cursor_unit = $5, cursor_pass = $6, cursor_row = $7,
       updated_at = NOW()
     WHERE id = $1`,
    [executionId, status, progress, ...cursor],
  );
}
