import { allInstructions } from '@shared/recipe-content/tree'
import type { RowRange } from '@shared/recipe-content/numbering'
import {
  STITCH_CATALOG,
  type GlossaryEntry,
  type Instruction,
  type RecipeContent,
  type Step,
} from '@shared/recipe-content/content.types'

export * from '@shared/recipe-content/content.types'
export * from '@shared/recipe-content/numbering'

export const EMPTY_CONTENT: RecipeContent = { glossary: [], sections: [] }

export function newKey(): string {
  return `w${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export function toContent({ glossary, sections }: RecipeContent): RecipeContent {
  const clean = (step: Step): Step => {
    const copy = { ...step } as Step & { rows?: unknown; rowsPerPass?: unknown }
    delete copy.rows
    delete copy.rowsPerPass
    if (copy.kind === 'row_block') copy.steps = copy.steps.map(clean) as typeof copy.steps
    return copy
  }
  return {
    glossary,
    sections: sections.map((section) => {
      const copy = { ...section, steps: section.steps.map(clean) } as typeof section & { totalRows?: unknown }
      delete copy.totalRows
      return copy
    }),
  }
}

export function rowLabel(range: RowRange | undefined): string {
  if (!range || range.first === null) return 'Carreira numerada na execução'
  if (range.last === null) return `A partir da ${range.first}ª Carreira`
  if (range.last === range.first) return `${range.first}ª Carreira`
  return `${range.first}ª a ${range.last}ª Carreiras`
}

export function conditionText(condition: string): string {
  return condition.replace(/^até\s+/i, '')
}

export function formatInstructions(instructions: Instruction[], glossary: GlossaryEntry[]): string {
  return instructions.map((instruction) => {
    if (instruction.kind === 'group') {
      const inner = formatInstructions(instruction.instructions, glossary)
      const { repeat, samePoint } = instruction
      const times = repeat.mode === 'until'
        ? ` até ${conditionText(repeat.condition)}`
        : repeat.count === 1 && samePoint ? '' : ` ${repeat.count}x`
      return `(${inner})${times}${samePoint ? ' no mesmo ponto' : ''}`
    }
    if (instruction.kind === 'action') {
      return instruction.quantity === null ? instruction.text : `${instruction.quantity} ${instruction.text}`
    }
    return `${instruction.quantity} ${resolveStitch(instruction, glossary)?.abbreviation ?? '?'}`
  }).join(', ')
}

export function resolveStitch(instruction: Instruction, glossary: GlossaryEntry[]) {
  if (instruction.kind !== 'stitch') return null
  const catalog = STITCH_CATALOG.find(({ id }) => id === instruction.stitchTypeId)
  if (catalog) return { abbreviation: catalog.abbreviation, name: catalog.name, definition: null }
  const entry = glossary.find(({ key }) => key === instruction.glossaryKey)
  return entry
    ? { abbreviation: entry.abbreviation ?? entry.term, name: entry.term, definition: entry.definition }
    : null
}

export function glossaryLabel({ abbreviation, term }: { abbreviation: string | null; term: string }): string {
  return abbreviation ? `${abbreviation} – ${term}` : term
}

export function glossaryUsage({ sections }: RecipeContent, glossaryKey: string): number {
  return allInstructions(sections)
    .filter((instruction) => instruction.kind === 'stitch' && instruction.glossaryKey === glossaryKey)
    .length
}

export function usedStitchIds({ sections }: RecipeContent): Set<number> {
  return new Set(allInstructions(sections).flatMap((instruction) => (
    instruction.kind === 'stitch' && instruction.stitchTypeId !== null ? [instruction.stitchTypeId] : []
  )))
}

export function incompleteContent({ sections }: RecipeContent): string | null {
  for (const { name, steps } of sections) {
    if (steps.length === 0) return `A seção “${name}” está vazia. Adicione uma etapa ou exclua a seção.`
    if (steps.some((step) => step.kind === 'row_block' && !step.steps.some((child) => child.kind === 'row'))) {
      return `Há um bloco sem carreiras na seção “${name}”. Adicione uma carreira ou exclua o bloco.`
    }
  }
  return null
}

export function describeContentIssue(
  issue: { path: string; message: string },
  { sections }: RecipeContent,
): string {
  const match = /^content\.sections\[(\d+)\](?:\.steps\[(\d+)\])?/.exec(issue.path)
  const section = match ? sections[Number(match[1])] : undefined
  if (!section) return `Passo a passo: ${issue.message}`
  const item = match?.[2] === undefined ? '' : `, item ${Number(match[2]) + 1}`
  return `Seção “${section.name}”${item}: ${issue.message}`
}
