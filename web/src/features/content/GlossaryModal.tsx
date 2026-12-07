import { useState } from 'react'
import { CONTENT_LIMITS, newKey, type GlossaryEntry } from '../../domain/recipeContent'
import { EditorModal } from '../../components/ui/EditorModal'

interface Props {
  entry?: GlossaryEntry
  glossary: GlossaryEntry[]
  onClose: () => void
  onSave: (entry: GlossaryEntry) => void
}

export function GlossaryModal({ entry, glossary, onClose, onSave }: Props) {
  const [term, setTerm] = useState(entry?.term ?? '')
  const [abbreviation, setAbbreviation] = useState(entry?.abbreviation ?? '')
  const [definition, setDefinition] = useState(entry?.definition ?? '')
  const [error, setError] = useState('')

  function submit() {
    const name = term.trim()
    const repeated = glossary.some((other) => (
      other.key !== entry?.key && other.term.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR')
    ))
    if (!name || repeated) {
      setError(repeated ? 'Já existe um ponto com este nome na receita.' : 'Informe o nome do ponto.')
      document.getElementById('glossary-term')?.focus()
      return
    }
    onSave({
      key: entry?.key ?? newKey(),
      term: name,
      abbreviation: abbreviation.trim() || null,
      definition: definition.trim() || null,
    })
  }

  return (
    <EditorModal
      kicker="Pontos personalizados"
      onClose={onClose}
      onSubmit={submit}
      open
      submitLabel={entry ? 'Concluir edição' : 'Adicionar ponto'}
      title={entry ? `Editar ${entry.term}` : 'Adicionar ponto personalizado'}
    >
      <div className="resource-form-grid section-form-grid">
        <div className="form-field">
          <label htmlFor="glossary-term">Nome <span aria-hidden="true" className="field-required">*</span></label>
          <input aria-invalid={Boolean(error)} data-autofocus id="glossary-term" maxLength={CONTENT_LIMITS.term} onChange={(event) => { setTerm(event.target.value); setError('') }} placeholder="Ex.: Ponto pipoca" required value={term} />
          {error && <small className="field-error">{error}</small>}
        </div>
        <div className="form-field">
          <label htmlFor="glossary-abbreviation">Abreviação</label>
          <input id="glossary-abbreviation" maxLength={CONTENT_LIMITS.abbreviation} onChange={(event) => setAbbreviation(event.target.value)} placeholder="Ex.: pip" value={abbreviation} />
        </div>
      </div>
      <div className="form-field">
        <label htmlFor="glossary-definition">Como fazer <span>(opcional)</span></label>
        <textarea id="glossary-definition" maxLength={CONTENT_LIMITS.definition} onChange={(event) => setDefinition(event.target.value)} rows={3} value={definition} />
      </div>
    </EditorModal>
  )
}
