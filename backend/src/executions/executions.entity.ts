export type ExecutionStatus = 'in_progress' | 'completed';

export class Execution {
  constructor(
    public readonly id: number,
    public readonly recipe_id: number,
    public readonly recipe_title: string,
    public readonly status: ExecutionStatus,
    public readonly progress: number | null,
    public readonly started_at: Date,
    public readonly updated_at: Date,
    public readonly completed_at: Date | null,
    public readonly version_id: number,
    public readonly revision: number,
  ) {}
}
