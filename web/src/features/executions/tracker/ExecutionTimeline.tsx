import { ChevronRight, History } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  occurrenceKey,
  occurrenceTitle,
  type ExecutionTimeline as Timeline,
  type StepPlace,
  type TimelineItem,
  type TrackedExecution,
} from '../../../domain/execution'
import { formatDateTime, formatLongDate, formatTime, plural } from '../../../domain/format'
import { useHistoryEntryState } from '../../../hooks/useHistoryEntryState'
import { getApiErrorMessage } from '../../../services/apiClient'
import { getExecutionTimeline } from '../../../services/executionsApi'

const PAGE_SIZE = 30

interface Props {
  places: Map<string, StepPlace>
  state: TrackedExecution
}

export function ExecutionTimeline(props: Props) {
  const [open, setOpen] = useHistoryEntryState('timeline-open', false)

  return (
    <section aria-labelledby="timeline-title" className="execution-timeline">
      <h2 id="timeline-title">
        <button aria-expanded={open} onClick={() => setOpen(!open)} type="button">
          <History aria-hidden="true" size={20} />
          <span>Linha do tempo</span>
          <ChevronRight aria-hidden="true" className="execution-timeline-chevron" size={20} />
        </button>
      </h2>
      {open && <Entries {...props} />}
    </section>
  )
}

function Entries({ places, state }: Props) {
  const [timeline, setTimeline] = useState<Timeline | null>(null)
  const [error, setError] = useState('')
  const [limit, setLimit] = useHistoryEntryState('timeline-limit', PAGE_SIZE)
  const { executionId, revision } = state

  useEffect(() => {
    const controller = new AbortController()
    getExecutionTimeline(executionId, controller.signal)
      .then((loaded) => {
        setTimeline(loaded)
        setError('')
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError))
      })
    return () => controller.abort()
  }, [executionId, revision])

  if (error) return <p className="error-message" role="alert">{error}</p>
  if (!timeline) return <p className="execution-timeline-note" role="status">Carregando…</p>

  const occurrences = new Map(state.occurrences.map((item) => [occurrenceKey(item), item]))
  const days = new Map<string, TimelineItem[]>()
  for (const item of timeline.items.slice(0, limit)) {
    const day = formatLongDate(item.completedAt)
    const list = days.get(day)
    if (list) list.push(item)
    else days.set(day, [item])
  }

  function describe(item: TimelineItem) {
    const occurrence = occurrences.get(occurrenceKey(item))
    const place = places.get(item.stepKey)
    if (!occurrence || !place) return null
    const { section, step } = place
    const unit = section.units > 1 ? ` · unidade ${item.unit}` : ''
    return {
      title: step.kind === 'guidance' ? step.text : occurrenceTitle(occurrence, places),
      context: `${section.name}${unit}`,
    }
  }

  return (
    <>
      {timeline.completedAt && (
        <p className="execution-timeline-milestone">Projeto concluído em {formatDateTime(timeline.completedAt)}</p>
      )}
      {timeline.items.length === 0 && (
        <p className="execution-timeline-note">As próximas carreiras e orientações concluídas aparecem aqui.</p>
      )}
      {[...days].map(([day, items]) => (
        <div key={day}>
          <h3>{day}</h3>
          <ol>
            {items.map((item) => {
              const text = describe(item)
              return text && (
                <li key={occurrenceKey(item)}>
                  <time dateTime={item.completedAt}>{formatTime(item.completedAt)}</time>
                  <span><strong>{text.title}</strong><small>{text.context}</small></span>
                </li>
              )
            })}
          </ol>
        </div>
      ))}
      {timeline.items.length > limit && (
        <button className="secondary-action" onClick={() => setLimit(limit + PAGE_SIZE)} type="button">Mostrar mais</button>
      )}
      {timeline.undatedItems > 0 && (
        <p className="execution-timeline-note">
          {plural(timeline.undatedItems, 'item concluído', 'itens concluídos')} antes do registro de datas não {timeline.undatedItems === 1 ? 'aparece' : 'aparecem'} aqui.
        </p>
      )}
      <p className="execution-timeline-milestone">Projeto iniciado em {formatDateTime(timeline.startedAt)}</p>
    </>
  )
}
