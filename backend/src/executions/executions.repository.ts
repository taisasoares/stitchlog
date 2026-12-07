import { pool } from '../db';
import { FIRST_PAGE, Page, Paged } from '../http/pagination';
import { ExecutionFilters } from './execution-filters.input';
import { TimelineItem } from './execution.types';
import { Execution, ExecutionStatus } from './executions.entity';

interface ExecutionRow {
  id: number;
  recipe_id: number;
  recipe_title: string;
  status: ExecutionStatus;
  progress: number | null;
  started_at: Date;
  updated_at: Date;
  completed_at: Date | null;
  version_id: number;
  revision: number;
}

const SELECT_EXECUTION = `
  SELECT e.id, e.recipe_id, r.title AS recipe_title,
         e.status, e.progress, e.started_at, e.updated_at, e.completed_at,
         e.version_id, e.revision
  FROM executions e
  JOIN recipes r ON r.id = e.recipe_id`;

export type CompletedItem = Omit<TimelineItem, 'completedAt'> & { completedAt: Date | null };

export interface ExecutionPage extends Paged<Execution> {
  counts: Record<ExecutionStatus, number>;
}

const ACCENTED = 'áàâãäéèêëíìîïóòôõöúùûüçñýÿ';
const PLAIN = 'aaaaaeeeeiiiiooooouuuucnyy';

const searchPattern = (text: string) => text
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '')
  .toLowerCase()
  .replace(/[\\%_]/g, '\\$&');

export class ExecutionsRepository {
  async findAll(
    userId: number,
    filters: ExecutionFilters = {},
    page: Page = FIRST_PAGE,
  ): Promise<ExecutionPage> {
    const matching = `
      WHERE e.user_id = $1 AND r.deleted_at IS NULL
        AND ($2::integer IS NULL OR e.recipe_id = $2)
        AND ($3::text IS NULL
             OR translate(LOWER(r.title), '${ACCENTED}', '${PLAIN}') LIKE '%' || $3 || '%')`;
    const values = [
      userId,
      filters.recipeId ?? null,
      filters.search ? searchPattern(filters.search) : null,
    ];
    const order = filters.status === 'completed'
      ? 'COALESCE(e.completed_at, e.updated_at) DESC, e.id DESC'
      : 'e.updated_at DESC, e.id DESC';

    const [result, grouped] = await Promise.all([
      pool.query<ExecutionRow>(
        `${SELECT_EXECUTION} ${matching}
           AND ($4::text IS NULL OR e.status = $4)
         ORDER BY ${order} LIMIT $5 OFFSET $6`,
        [...values, filters.status ?? null, page.limit, page.offset],
      ),
      pool.query<{ status: ExecutionStatus; total: number }>(
        `SELECT e.status, COUNT(*)::integer AS total
         FROM executions e
         JOIN recipes r ON r.id = e.recipe_id
         ${matching}
         GROUP BY e.status`,
        values,
      ),
    ]);

    const counts = { in_progress: 0, completed: 0 };
    for (const row of grouped.rows) counts[row.status] = row.total;
    return {
      items: result.rows.map((row) => this.toEntity(row)),
      total: filters.status ? counts[filters.status] : counts.in_progress + counts.completed,
      counts,
    };
  }

  async findById(id: number, userId: number): Promise<Execution | null> {
    const result = await pool.query<ExecutionRow>(`
      ${SELECT_EXECUTION}
      WHERE e.id = $1 AND e.user_id = $2 AND r.deleted_at IS NULL
      LIMIT 1;
    `, [id, userId]);

    const row = result.rows[0];
    return row ? this.toEntity(row) : null;
  }

  async findCompletedItems(executionId: number): Promise<CompletedItem[]> {
    const result = await pool.query<CompletedItem>(`
      SELECT d.type, s.node_key AS "stepKey", d.unit, d.pass, d.row,
             d.completed_at AS "completedAt"
      FROM (
        SELECT 'row' AS type, step_id, unit, pass, row_index AS row, completed_at
        FROM execution_rows
        WHERE execution_id = $1 AND status = 'completed'
        UNION ALL
        SELECT 'guidance', step_id, unit, pass, NULL, completed_at
        FROM execution_guidances
        WHERE execution_id = $1
      ) d
      JOIN section_steps s ON s.id = d.step_id
      JOIN recipe_sections sec ON sec.id = s.section_id
      LEFT JOIN section_steps block ON block.id = s.parent_step_id
      ORDER BY d.completed_at DESC NULLS LAST, sec.position DESC, d.unit DESC,
               COALESCE(block.position, s.position) DESC, d.pass DESC, s.position DESC,
               d.row DESC;
    `, [executionId]);
    return result.rows;
  }

  async delete(id: number, userId: number): Promise<boolean> {
    const result = await pool.query(
      `DELETE FROM executions e
       USING recipes r
       WHERE e.id = $1 AND e.user_id = $2
         AND r.id = e.recipe_id AND r.deleted_at IS NULL;`,
      [id, userId],
    );
    return result.rowCount === 1;
  }

  private toEntity(row: ExecutionRow): Execution {
    return new Execution(
      row.id,
      row.recipe_id,
      row.recipe_title,
      row.status,
      row.progress,
      row.started_at,
      row.updated_at,
      row.completed_at,
      row.version_id,
      row.revision,
    );
  }
}
