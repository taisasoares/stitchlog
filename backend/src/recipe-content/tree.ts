import type { Instruction, RowBlockStep, Section, Step } from './content.types';

export interface StepPlace {
  section: Section;
  step: Step;
  block: RowBlockStep | null;
}

export function indexSteps(sections: readonly Section[]): Map<string, StepPlace> {
  const places = new Map<string, StepPlace>();
  for (const section of sections) {
    for (const step of section.steps) {
      places.set(step.key, { section, step, block: null });
      if (step.kind !== 'row_block') continue;
      for (const child of step.steps) places.set(child.key, { section, step: child, block: step });
    }
  }
  return places;
}

export function allInstructions(sections: readonly Section[]): Instruction[] {
  const expand = (instructions: readonly Instruction[]): Instruction[] => (
    instructions.flatMap((instruction) => (instruction.kind === 'group'
      ? [instruction, ...expand(instruction.instructions)]
      : [instruction]))
  );
  const visit = (steps: readonly Step[]): Instruction[] => steps.flatMap((step) => {
    if (step.kind === 'row') return expand(step.instructions);
    return step.kind === 'row_block' ? visit(step.steps) : [];
  });
  return sections.flatMap((section) => visit(section.steps));
}
