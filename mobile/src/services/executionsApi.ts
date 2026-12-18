import type { ExecutionAction, ExecutionTimeline, TrackedExecution } from '@web/domain/execution';
import type { Execution, ExecutionFilters, ExecutionPage } from '@web/types/execution';
import type { PageRequest } from '@web/types/page';

import { apiClient } from './apiClient';

export async function listExecutions(params: ExecutionFilters & PageRequest, signal?: AbortSignal): Promise<ExecutionPage> {
  return (await apiClient.get<ExecutionPage>('/executions', { params, signal })).data;
}

export async function getExecution(id: number, signal?: AbortSignal): Promise<Execution> {
  return (await apiClient.get<Execution>(`/executions/${id}`, { signal })).data;
}

export async function getExecutionState(id: number, signal?: AbortSignal): Promise<TrackedExecution> {
  return (await apiClient.get<TrackedExecution>(`/executions/${id}/state`, { signal })).data;
}

export async function getExecutionTimeline(id: number, signal?: AbortSignal): Promise<ExecutionTimeline> {
  return (await apiClient.get<ExecutionTimeline>(`/executions/${id}/timeline`, { signal })).data;
}

export async function sendExecutionAction(id: number, revision: number, action: ExecutionAction): Promise<TrackedExecution> {
  return (await apiClient.post<TrackedExecution>(`/executions/${id}/actions`, { ...action, revision })).data;
}

export async function createExecution(recipeId: number): Promise<Execution> {
  return (await apiClient.post<Execution>('/executions', { recipeId })).data;
}
