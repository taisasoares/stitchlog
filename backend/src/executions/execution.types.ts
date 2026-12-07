import type { RecipeContent } from '../recipe-content/content.types';
import type { LoopState, Occurrence } from '../recipe-content/occurrences';

export interface Position {
  stepKey: string;
  unit: number;
  pass: number;
  row: number | null;
}

export interface InstructionPosition {
  instructionKey: string;
  innerKey: string | null;
  repetition: number | null;
}

interface GroupProgress {
  repetitions: number;
  conditionMet: boolean;
}

export interface RowProgress {
  stepKey: string;
  unit: number;
  pass: number;
  row: number;
  status: 'in_progress' | 'completed';
  position: InstructionPosition | null;
  groups: Record<string, GroupProgress>;
}

interface GuidanceDone {
  stepKey: string;
  unit: number;
  pass: number;
}

export interface ExecutionState {
  cursor: Position | null;
  rows: RowProgress[];
  guidances: GuidanceDone[];
  loops: LoopState[];
}

export type ExecutionAction =
  | { type: 'advance' }
  | { type: 'back' }
  | { type: 'goto'; to: Position }
  | { type: 'complete_row' | 'uncomplete_row'; at?: Position }
  | { type: 'complete_guidance' | 'uncomplete_guidance'; at?: Position }
  | { type: 'end_condition'; scope: 'rows' | 'instructions' }
  | { type: 'reopen_condition'; scope: 'rows'; stepKey: string; unit: number }
  | { type: 'reopen_condition'; scope: 'instructions'; instructionKey: string }
  | { type: 'restart_unit'; sectionKey: string; unit: number };

export interface ExecutionSummary {
  completedItems: number;
  totalItems: number;
  progress: number | null;
  completed: boolean;
}

export interface TrackedExecution extends ExecutionSummary {
  executionId: number;
  recipeId: number;
  versionId: number;
  outdated: boolean;
  revision: number;
  content: RecipeContent;
  occurrences: Array<Occurrence & { completed: boolean }>;
  cursor: (Occurrence & { completed: boolean }) | null;
  row: ExecutionState['rows'][number] | null;
  loops: ExecutionState['loops'];
}

export interface TimelineItem {
  type: 'row' | 'guidance';
  stepKey: string;
  unit: number;
  pass: number;
  row: number | null;
  completedAt: string;
}

export interface ExecutionTimeline {
  startedAt: string;
  completedAt: string | null;
  undatedItems: number;
  items: TimelineItem[];
}
