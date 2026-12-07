import {
  CONTENT_LIMITS,
  newKey,
  type Instruction,
  type InstructionGroup,
  type SimpleInstruction,
} from '../../../domain/recipeContent'
import { integerIn } from '../../../domain/number'

export interface InstructionDraft {
  key: string
  kind: Instruction['kind']
  source?: Instruction
  quantity: string
  stitch: string
  text: string
  note: string
  noteOpen: boolean
  count: string
  untilMode: boolean
  condition: string
  samePoint: boolean
  children: InstructionDraft[]
}

export type DraftErrors = Record<string, string>

export function updateDraft(
  drafts: InstructionDraft[],
  key: string,
  changes: Partial<InstructionDraft>,
): InstructionDraft[] {
  return drafts.map((draft) => draft.key === key
    ? { ...draft, ...changes }
    : { ...draft, children: updateDraft(draft.children, key, changes) })
}

export function newDraft(kind: Instruction['kind']): InstructionDraft {
  return {
    key: newKey(),
    kind,
    quantity: '',
    stitch: '',
    text: '',
    note: '',
    noteOpen: false,
    count: '',
    untilMode: false,
    condition: '',
    samePoint: false,
    children: kind === 'group' ? [newDraft('stitch')] : [],
  }
}

export function toDraft(instruction: Instruction): InstructionDraft {
  const draft: InstructionDraft = {
    ...newDraft(instruction.kind),
    key: instruction.key,
    source: instruction,
    note: instruction.note ?? '',
    noteOpen: Boolean(instruction.note),
    children: [],
  }
  if (instruction.kind === 'group') {
    if (instruction.repeat.mode === 'fixed') draft.count = String(instruction.repeat.count)
    else {
      draft.untilMode = true
      draft.condition = instruction.repeat.condition
    }
    draft.samePoint = instruction.samePoint
    draft.children = instruction.instructions.map(toDraft)
    return draft
  }
  draft.quantity = instruction.quantity?.toString() ?? ''
  if (instruction.kind === 'action') draft.text = instruction.text
  else {
    draft.stitch = instruction.stitchTypeId === null
      ? `g:${instruction.glossaryKey}`
      : `s:${instruction.stitchTypeId}`
  }
  return draft
}

function buildSimple(draft: InstructionDraft, errors: DraftErrors): SimpleInstruction | null {
  const note = draft.note.trim() || null
  const quantity = integerIn(draft.quantity, 1, CONTENT_LIMITS.quantity)
  const quantityMessage = `Quantidade: número inteiro de 1 a ${CONTENT_LIMITS.quantity}.`

  if (draft.kind === 'action') {
    const text = draft.text.trim()
    if (!text) errors[draft.key] = 'Descreva a ação.'
    else if (draft.quantity && quantity === null) errors[draft.key] = quantityMessage
    else {
      const base = draft.source?.kind === 'action'
        ? draft.source
        : { kind: 'action' as const, key: draft.key, text, quantity: null, note: null }
      return { ...base, text, quantity: draft.quantity ? quantity : null, note }
    }
    return null
  }

  if (quantity === null) errors[draft.key] = quantityMessage
  else if (!draft.stitch) errors[draft.key] = 'Selecione o ponto.'
  else {
    const [origin, id] = [draft.stitch.slice(0, 1), draft.stitch.slice(2)]
    const base = draft.source?.kind === 'stitch'
      ? draft.source
      : { kind: 'stitch' as const, key: draft.key, stitchTypeId: null, glossaryKey: null, quantity, note: null }
    return {
      ...base,
      stitchTypeId: origin === 's' ? Number(id) : null,
      glossaryKey: origin === 'g' ? id : null,
      quantity,
      note,
    }
  }
  return null
}

function buildGroup(draft: InstructionDraft, errors: DraftErrors): InstructionGroup | null {
  const instructions = draft.children.flatMap((child) => buildSimple(child, errors) ?? [])
  const source = draft.source?.kind === 'group' ? draft.source : undefined
  const count = integerIn(draft.count, 1, CONTENT_LIMITS.repeatCount)
  const condition = draft.condition.trim()
  let repeat: InstructionGroup['repeat'] | null = null
  if (draft.untilMode && condition) repeat = { mode: 'until', condition }
  if (!draft.untilMode && count !== null) repeat = { mode: 'fixed', count }
  if (!repeat) {
    errors[draft.key] = draft.untilMode
      ? 'Descreva a condição para parar de repetir.'
      : `Informe quantas vezes repetir, de 1 a ${CONTENT_LIMITS.repeatCount}.`
  } else if (draft.children.length === 0) {
    errors[draft.key] = 'Adicione ao menos um item ao grupo.'
  }
  if (!repeat || instructions.length === 0) return null

  const base = source
    ?? { kind: 'group' as const, key: draft.key, repeat, samePoint: false, instructions: [], note: null }
  return { ...base, repeat, samePoint: draft.samePoint, instructions, note: draft.note.trim() || null }
}

export function buildInstructions(drafts: InstructionDraft[]) {
  const errors: DraftErrors = {}
  const instructions = drafts.flatMap((draft): Instruction[] => {
    const built = draft.kind === 'group' ? buildGroup(draft, errors) : buildSimple(draft, errors)
    return built ? [built] : []
  })
  return { instructions, errors }
}
