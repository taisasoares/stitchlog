import {
  rowLabel,
  rowsPerPass,
  type RowBlockStep,
  type Section,
  type SectionNumbering,
  type Step,
} from '../../domain/recipeContent'

export function stepName(step: Step, numbering: SectionNumbering): string {
  if (step.kind === 'guidance') {
    return `orientação “${step.text.length > 40 ? `${step.text.slice(0, 40)}…` : step.text}”`
  }
  if (step.kind === 'row_block' && rowsPerPass(step) === 0) return 'bloco sem carreiras'
  const label = rowLabel(numbering.ranges.get(step.key))
  return step.kind === 'row_block' ? `bloco (${label})` : label
}

export function updateSection(sections: Section[], sectionKey: string, update: (section: Section) => Section): Section[] {
  return sections.map((section) => section.key === sectionKey ? update(section) : section)
}

export function updateSteps(
  sections: Section[],
  sectionKey: string,
  blockKey: string | undefined,
  update: (steps: Step[]) => Step[],
): Section[] {
  return updateSection(sections, sectionKey, (section) => ({
    ...section,
    steps: blockKey === undefined
      ? update(section.steps)
      : section.steps.map((step) => step.kind === 'row_block' && step.key === blockKey
        ? { ...step, steps: update(step.steps) as RowBlockStep['steps'] }
        : step),
  }))
}

export function upsert<T extends { key: string }>(items: T[], saved: T): T[] {
  return items.some(({ key }) => key === saved.key)
    ? items.map((item) => item.key === saved.key ? saved : item)
    : [...items, saved]
}

export function findBlock(section: Section | undefined, blockKey: string | undefined): RowBlockStep | undefined {
  return section?.steps.find((step): step is RowBlockStep => step.kind === 'row_block' && step.key === blockKey)
}

export function firstRowFor(numbering: SectionNumbering, step?: Step, block?: RowBlockStep): number | null {
  if (step) return numbering.ranges.get(step.key)?.first ?? null
  if (block) {
    const first = numbering.ranges.get(block.key)?.first
    return first == null ? null : first + rowsPerPass(block)
  }
  return numbering.totalRows === null ? null : numbering.totalRows + 1
}
