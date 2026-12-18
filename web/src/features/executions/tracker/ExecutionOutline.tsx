import { Check, ChevronRight, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import {
  occurrenceKey,
  occurrenceTitle,
  unitKey,
  type ExecutionAction,
  type StepPlace,
  type TrackedExecution,
} from '../../../domain/execution'
import { formatInstructions } from '../../../domain/recipeContent'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { useHistoryEntryState } from '../../../hooks/useHistoryEntryState'

interface Props {
  onAction: (action: ExecutionAction) => void
  onRestart: (action: ExecutionAction) => Promise<void>
  places: Map<string, StepPlace>
  state: TrackedExecution
}

export function ExecutionOutline({ onAction, onRestart, places, state }: Props) {
  const { content, cursor, occurrences } = state
  const currentUnit = cursor ? unitKey(cursor.sectionKey, cursor.unit) : ''
  const [toggled, setToggled] = useHistoryEntryState<Record<string, boolean>>('outline-open', {})
  const [restart, setRestart] = useState<{ sectionKey: string; unit: number; name: string } | null>(null)

  const byUnit = new Map<string, typeof occurrences>()
  for (const item of occurrences) {
    const key = unitKey(item.sectionKey, item.unit)
    const list = byUnit.get(key)
    if (list) list.push(item)
    else byUnit.set(key, [item])
  }

  return (
    <section aria-labelledby="outline-title" className="execution-outline">
      <h2 id="outline-title">Roteiro</h2>
      {content.sections.flatMap((section) => Array.from({ length: section.units }, (_, index) => {
        const unit = index + 1
        const key = unitKey(section.key, unit)
        const items = byUnit.get(key) ?? []
        const required = items.filter((item) => item.type === 'row' || item.requiresCompletion)
        const done = required.filter((item) => item.completed).length
        const open = toggled[key] ?? key === currentUnit
        const unitLabel = section.units > 1 ? `Unidade ${unit} de ${section.units}` : null
        const name = unitLabel ? `${section.name} (${unitLabel.toLowerCase()})` : section.name

        return (
          <div className="execution-unit" key={key}>
            <h3>
              <button aria-expanded={open} onClick={() => setToggled((current) => ({ ...current, [key]: !open }))} type="button">
                <ChevronRight aria-hidden="true" size={20} />
                <span>
                  {section.name}
                  {unitLabel && <span className="execution-unit-label">{unitLabel}</span>}
                </span>
                <small>{done} de {required.length}</small>
              </button>
            </h3>
            {open && (
              <>
                <ol>
                  {items.map((item) => {
                    const step = places.get(item.stepKey)!.step
                    const current = cursor !== null && occurrenceKey(item) === occurrenceKey(cursor)
                    return (
                      <li key={occurrenceKey(item)}>
                        <button
                          aria-current={current ? 'step' : undefined}
                          className={item.completed ? 'done' : undefined}
                          onClick={() => onAction({
                            type: 'goto',
                            to: { stepKey: item.stepKey, unit: item.unit, pass: item.pass, row: item.type === 'row' ? item.row : null },
                          })}
                          type="button"
                        >
                          <span aria-hidden="true" className="execution-mark">{item.completed && <Check size={15} />}</span>
                          <span>
                            <strong>{occurrenceTitle(item, places)}</strong>
                            <span>
                              {step.kind === 'guidance'
                                ? step.text
                                : step.kind === 'row' && formatInstructions(step.instructions, content.glossary)}
                            </span>
                          </span>
                          {item.completed && <span className="visually-hidden">concluída</span>}
                        </button>
                      </li>
                    )
                  })}
                </ol>
                <button className="execution-restart" onClick={() => setRestart({ sectionKey: section.key, unit, name })} type="button">
                  <RotateCcw aria-hidden="true" size={17} />Reiniciar {section.units > 1 ? 'esta unidade' : 'esta seção'}
                </button>
              </>
            )}
          </div>
        )
      }))}

      <ConfirmDialog
        confirmLabel="Reiniciar"
        description={`O progresso de “${restart?.name ?? ''}” será apagado: carreiras e orientações. As demais partes não mudam.`}
        onClose={() => setRestart(null)}
        onConfirm={async () => {
          if (restart) await onRestart({ type: 'restart_unit', sectionKey: restart.sectionKey, unit: restart.unit })
        }}
        open={Boolean(restart)}
        pendingLabel="Reiniciando…"
        title="Reiniciar do começo?"
      />
    </section>
  )
}
