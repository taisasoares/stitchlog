import type { Occurrence, TrackedExecution } from './executionTypes'
import type { StepPlace } from '@shared/recipe-content/tree'
import { formatInstructions, type GlossaryEntry, type Instruction, type RowStep } from './recipeContent'

export type * from './executionTypes'
export { occurrenceKey } from '@shared/recipe-content/occurrences'
export { indexSteps, type StepPlace } from '@shared/recipe-content/tree'

export function occurrenceTitle(occurrence: Occurrence, places: Map<string, StepPlace>): string {
  if (occurrence.type === 'guidance') return 'Orientação'
  if (occurrence.rowNumber !== null) return `${occurrence.rowNumber}ª Carreira`
  const step = places.get(occurrence.stepKey)?.step as RowStep | undefined
  return step?.until ? `Carreira ${occurrence.row} da repetição` : 'Carreira'
}

export const unitKey = (sectionKey: string, unit: number) => `${sectionKey}|${unit}`

interface RowPointer {
  instruction: Instruction
  now: Instruction
  repetition: number
  isFirst: boolean
  isLast: boolean
}

export function rowPointer(step: RowStep, row: TrackedExecution['row']): RowPointer {
  const position = row?.position
  const index = Math.max(step.instructions.findIndex(({ key }) => key === position?.instructionKey), 0)
  const instruction = step.instructions[index]
  const inner = instruction.kind === 'group'
    ? Math.max(instruction.instructions.findIndex(({ key }) => key === position?.innerKey), 0)
    : 0
  const repetition = instruction.kind === 'group' ? position?.repetition ?? 1 : 1
  const lastOfGroup = instruction.kind !== 'group' || (
    inner === instruction.instructions.length - 1
    && instruction.repeat.mode === 'fixed' && repetition >= instruction.repeat.count
  )
  return {
    instruction,
    now: instruction.kind === 'group' ? instruction.instructions[inner] : instruction,
    repetition,
    isFirst: index === 0 && inner === 0 && repetition === 1,
    isLast: index === step.instructions.length - 1 && lastOfGroup,
  }
}

export const formatInstruction = (instruction: Instruction, glossary: GlossaryEntry[]) => (
  formatInstructions([instruction], glossary)
)
