import type { ReactNode } from 'react'
import {
  numberSection,
  type GlossaryEntry,
  type Section,
  type SectionNumbering,
} from '../../domain/recipeContent'
import { ContentNote } from './ContentNote'
import { StepList, type StepEditing } from './StepList'

interface Props {
  actions?: ReactNode
  editing?: (numbering: SectionNumbering) => StepEditing
  glossary: GlossaryEntry[]
  section: Section
}

function sectionSummary(section: Section, { totalRows }: SectionNumbering): string {
  const rows = totalRows === null
    ? 'total de carreiras definido na execução'
    : totalRows > 0 && `${totalRows} ${totalRows === 1 ? 'carreira' : 'carreiras'}${section.units > 1 ? ' em cada' : ''}`
  const units = section.units > 1 && `Faça ${section.units} unidades`
  if (units && rows) return `${units} (${rows})`
  return units || rows || ''
}

export function ContentSectionCard({ actions, editing, glossary, section }: Props) {
  const numbering = numberSection(section)
  const summary = sectionSummary(section, numbering)

  return (
    <div className="content-section">
      <div className="content-section-heading">
        <div>
          <h3>{section.name}</h3>
          {summary && <p>{summary}</p>}
        </div>
        {actions}
      </div>
      {section.note && <ContentNote text={section.note} />}
      {editing && section.steps.length === 0 ? (
        <p className="content-section-empty">Seção vazia: adicione ao menos uma carreira ou orientação para poder salvar.</p>
      ) : (
        <StepList editing={editing?.(numbering)} glossary={glossary} numbering={numbering} steps={section.steps} />
      )}
    </div>
  )
}
