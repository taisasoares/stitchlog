import { Request } from 'express';
import { AppError } from '../errors/AppError';
import { toId } from '../http/ids';
import { ExecutionStatus } from './executions.entity';

export interface ExecutionFilters {
  status?: ExecutionStatus;
  search?: string;
  recipeId?: number;
}

export const invalidExecutionFiltersError = () => new AppError(
  'Filtros de execuções inválidos.',
  400,
  'INVALID_EXECUTION_FILTERS',
);

export function parseExecutionFilters(query: Request['query']): ExecutionFilters {
  const { status, search, recipeId } = query;
  const filters: ExecutionFilters = {};
  if (status !== undefined && status !== '') {
    if (status !== 'in_progress' && status !== 'completed') throw invalidExecutionFiltersError();
    filters.status = status;
  }
  if (search !== undefined) {
    if (typeof search !== 'string' || search.length > 200) throw invalidExecutionFiltersError();
    if (search.trim()) filters.search = search.trim();
  }
  if (recipeId !== undefined) {
    const id = toId(recipeId);
    if (id === null) throw invalidExecutionFiltersError();
    filters.recipeId = id;
  }
  return filters;
}
