export const STITCH_CATALOG = [
  { id: 1, abbreviation: 'corr', name: 'Correntinha' },
  { id: 2, abbreviation: 'pbx', name: 'Ponto baixíssimo' },
  { id: 3, abbreviation: 'pb', name: 'Ponto baixo' },
  { id: 4, abbreviation: 'mpa', name: 'Meio ponto alto' },
  { id: 5, abbreviation: 'pa', name: 'Ponto alto' },
  { id: 6, abbreviation: 'pad', name: 'Ponto alto duplo' },
  { id: 7, abbreviation: 'aum', name: 'Aumento' },
  { id: 8, abbreviation: 'dim', name: 'Diminuição' },
] as const;

export const CONTENT_LIMITS = {
  sections: 50,
  stepsPerList: 500,
  instructionsPerList: 100,
  glossaryEntries: 100,
  units: 1000,
  rowCount: 1000,
  repeatCount: 1000,
  quantity: 10_000,
  expectedStitches: 100_000,
  occurrences: 20_000,
  key: 64,
  sectionName: 120,
  actionText: 300,
  condition: 300,
  note: 1000,
  guidanceText: 2000,
  term: 80,
  abbreviation: 20,
  definition: 2000,
} as const;

type FixedRepeat = { mode: 'fixed'; count: number };
type UntilRepeat = { mode: 'until'; condition: string };
export type Repeat = FixedRepeat | UntilRepeat;

export interface StitchInstruction {
  kind: 'stitch';
  key: string;
  stitchTypeId: number | null;
  glossaryKey: string | null;
  quantity: number;
  note: string | null;
}

export interface ActionInstruction {
  kind: 'action';
  key: string;
  text: string;
  quantity: number | null;
  note: string | null;
}

export type SimpleInstruction = StitchInstruction | ActionInstruction;

export interface InstructionGroup {
  kind: 'group';
  key: string;
  repeat: Repeat;
  samePoint: boolean;
  instructions: SimpleInstruction[];
  note: string | null;
}

export type Instruction = SimpleInstruction | InstructionGroup;

export interface RowStep {
  kind: 'row';
  key: string;
  rowCount: number | null;
  until: string | null;
  expectedStitches: number | null;
  instructions: Instruction[];
  note: string | null;
}

export interface GuidanceStep {
  kind: 'guidance';
  key: string;
  text: string;
  requiresCompletion: boolean;
  note: string | null;
}

export interface RowBlockStep {
  kind: 'row_block';
  key: string;
  repeat: Repeat;
  steps: Array<RowStep | GuidanceStep>;
  note: string | null;
}

export type Step = RowStep | GuidanceStep | RowBlockStep;

export interface Section {
  key: string;
  name: string;
  units: number;
  note: string | null;
  steps: Step[];
}

export interface GlossaryEntry {
  key: string;
  term: string;
  abbreviation: string | null;
  definition: string | null;
}

export interface RecipeContent {
  glossary: GlossaryEntry[];
  sections: Section[];
}
