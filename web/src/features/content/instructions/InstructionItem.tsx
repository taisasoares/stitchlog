import { StickyNote, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { IconAction, ItemActions } from '../../../components/ui/ItemActions'
import { CONTENT_LIMITS } from '../../../domain/recipeContent'
import { ActionFields, GroupFields, StitchFields } from './InstructionFields'
import type { InstructionDraft } from './instructionDrafts'

interface Props {
  autoFocus: boolean
  children: ReactNode
  draft: InstructionDraft
  error?: string
  number: string
  onChange: (changes: Partial<InstructionDraft>) => void
  onNewStitch?: () => void
  onRemove: () => void
  stitchOptions: Array<{ label: string; value: string }>
}

export function InstructionItem(props: Props) {
  const { autoFocus, children, draft, error, number, onChange, onNewStitch, onRemove, stitchOptions } = props
  const errorId = `instruction-error-${draft.key}`
  const fields = {
    autoFocus,
    draft,
    invalid: { 'aria-invalid': Boolean(error), 'aria-describedby': error ? errorId : undefined },
    number,
    onChange,
  }

  return (
    <div className="instruction-item">
      <div className="instruction-fields">
        {draft.kind === 'stitch' && <StitchFields {...fields} onNewStitch={onNewStitch} options={stitchOptions} />}
        {draft.kind === 'action' && <ActionFields {...fields} />}
        {draft.kind === 'group' && <GroupFields {...fields} />}
        <ItemActions>
          <IconAction
            aria-expanded={draft.noteOpen}
            icon={StickyNote}
            iconSize={17}
            label={`Observação, instrução ${number}`}
            onClick={() => onChange({ noteOpen: !draft.noteOpen || Boolean(draft.note.trim()) })}
            title="Observação"
          />
          <IconAction danger icon={Trash2} iconSize={17} label={`Remover instrução ${number}`} onClick={onRemove} title="Remover" />
        </ItemActions>
      </div>
      {draft.noteOpen && (
        <input
          aria-label={`Texto da observação, instrução ${number}`}
          className="instruction-note"
          maxLength={CONTENT_LIMITS.note}
          onChange={(event) => onChange({ note: event.target.value })}
          placeholder="Observação sobre esta instrução"
          value={draft.note}
        />
      )}
      {error && <small className="field-error" id={errorId}>{error}</small>}
      {children}
    </div>
  )
}
