import { Plus } from 'lucide-react'
import { useState } from 'react'
import { SortableList } from '../../../components/ui/SortableList'
import {
  CONTENT_LIMITS,
  glossaryLabel,
  STITCH_CATALOG,
  type GlossaryEntry,
  type Instruction,
} from '../../../domain/recipeContent'
import { newDraft, type DraftErrors, type InstructionDraft } from './instructionDrafts'
import { InstructionItem } from './InstructionItem'

interface Props {
  drafts: InstructionDraft[]
  errors: DraftErrors
  glossary: GlossaryEntry[]
  onChange: (drafts: InstructionDraft[]) => void
  onNewStitch?: (draftKey: string) => void
  prefix: string
}

const KINDS = [['stitch', 'Ponto'], ['action', 'Ação'], ['group', 'Grupo']] as const

export function InstructionList({ drafts, errors, glossary, onChange, onNewStitch, prefix }: Props) {
  const [addedKey, setAddedKey] = useState('')
  const nested = prefix !== ''
  const full = drafts.length >= CONTENT_LIMITS.instructionsPerList
  const numberOf = (draft: InstructionDraft) => `${prefix}${drafts.indexOf(draft) + 1}`
  const update = (key: string, changes: Partial<InstructionDraft>) => {
    onChange(drafts.map((draft) => draft.key === key ? { ...draft, ...changes } : draft))
  }

  function add(kind: Instruction['kind']) {
    const draft = newDraft(kind)
    setAddedKey(draft.key)
    onChange([...drafts, draft])
  }

  const stitchOptions = [
    ...STITCH_CATALOG.map(({ id, abbreviation, name }) => ({ label: glossaryLabel({ abbreviation, term: name }), value: `s:${id}` })),
    ...glossary.map((entry) => ({ label: glossaryLabel(entry), value: `g:${entry.key}` })),
  ]

  return (
    <>
      <SortableList
        className="instruction-list"
        getId={(draft) => draft.key}
        getLabel={(draft) => `instrução ${numberOf(draft)}`}
        items={drafts}
        onReorder={onChange}
        renderItem={(draft) => (
          <InstructionItem
            autoFocus={draft.key === addedKey}
            draft={draft}
            error={errors[draft.key]}
            number={numberOf(draft)}
            onChange={(changes) => update(draft.key, changes)}
            onNewStitch={onNewStitch && (() => onNewStitch(draft.key))}
            onRemove={() => onChange(drafts.filter(({ key }) => key !== draft.key))}
            stitchOptions={stitchOptions}
          >
            {draft.kind === 'group' && (
              <div className="instruction-group">
                <InstructionList
                  drafts={draft.children}
                  errors={errors}
                  glossary={glossary}
                  onChange={(children) => update(draft.key, { children })}
                  onNewStitch={onNewStitch}
                  prefix={`${numberOf(draft)}.`}
                />
              </div>
            )}
          </InstructionItem>
        )}
      />
      <div className="instruction-add">
        {KINDS
          .filter(([kind]) => !(nested && kind === 'group'))
          .map(([kind, label]) => (
            <button
              aria-label={nested ? `Adicionar ${label.toLowerCase()} no grupo ${prefix.slice(0, -1)}` : `Adicionar ${label.toLowerCase()}`}
              disabled={full}
              key={kind}
              onClick={() => add(kind)}
              type="button"
            >
              <Plus aria-hidden="true" size={16} />{label}
            </button>
          ))}
      </div>
    </>
  )
}
