import { RecipeContent, Step } from './content.types';
import { numberSection, RowRange, rowsPerPass, SectionNumbering } from './numbering';

export function toContentView(versionId: number | null, content: RecipeContent) {
  return {
    versionId,
    glossary: content.glossary,
    sections: content.sections.map((section) => {
      const numbering = numberSection(section);
      return {
        ...section,
        totalRows: numbering.totalRows,
        steps: section.steps.map((step) => numberStep(step, numbering)),
      };
    }),
  };
}

function numberStep(step: Step, numbering: SectionNumbering): object {
  if (step.kind === 'guidance') return step;
  const rows: RowRange = numbering.ranges.get(step.key)!;
  if (step.kind === 'row') return { ...step, rows };
  return {
    ...step,
    rows,
    rowsPerPass: rowsPerPass(step),
    steps: step.steps.map((child) => numberStep(child, numbering)),
  };
}
