import { useState } from 'react'
import { integerIn } from '../../domain/number'
import { CONTENT_LIMITS, newKey, type Section } from '../../domain/recipeContent'
import { EditorModal } from '../../components/ui/EditorModal'

interface Props {
  onClose: () => void
  onSave: (section: Section) => void
  section?: Section
}

export function SectionModal({ onClose, onSave, section }: Props) {
  const [name, setName] = useState(section?.name ?? '')
  const [units, setUnits] = useState(String(section?.units ?? 1))
  const [note, setNote] = useState(section?.note ?? '')
  const [errors, setErrors] = useState<{ name?: string; units?: string }>({})

  function submit() {
    const count = integerIn(units, 1, CONTENT_LIMITS.units)
    const next = {
      name: name.trim() ? undefined : 'Informe o nome da seção.',
      units: count !== null ? undefined : `Informe um número inteiro de 1 a ${CONTENT_LIMITS.units}.`,
    }
    setErrors(next)
    if (next.name || count === null) {
      document.getElementById(next.name ? 'section-name' : 'section-units')?.focus()
      return
    }
    onSave({
      ...(section ?? { key: newKey(), steps: [] }),
      name: name.trim(),
      units: count,
      note: note.trim() || null,
    })
  }

  return (
    <EditorModal
      kicker="Passo a passo"
      onClose={onClose}
      onSubmit={submit}
      open
      submitLabel={section ? 'Concluir edição' : 'Adicionar seção'}
      title={section ? `Editar ${section.name}` : 'Adicionar seção'}
    >
      <div className="resource-form-grid section-form-grid">
        <div className="form-field">
          <label htmlFor="section-name">Nome <span aria-hidden="true" className="field-required">*</span></label>
          <input aria-invalid={Boolean(errors.name)} data-autofocus id="section-name" maxLength={CONTENT_LIMITS.sectionName} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Asas" required value={name} />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </div>
        <div className="form-field">
          <label htmlFor="section-units">Unidades</label>
          <input aria-invalid={Boolean(errors.units)} id="section-units" inputMode="numeric" max={CONTENT_LIMITS.units} min="1" onChange={(event) => setUnits(event.target.value)} type="number" value={units} />
          {errors.units && <small className="field-error">{errors.units}</small>}
        </div>
      </div>
      <p className="field-help">Use 2 ou mais unidades para peças repetidas, como um par de asas.</p>
      <div className="form-field">
        <label htmlFor="section-note">Observações <span>(opcional)</span></label>
        <textarea id="section-note" maxLength={CONTENT_LIMITS.note} onChange={(event) => setNote(event.target.value)} rows={2} value={note} />
      </div>
    </EditorModal>
  )
}
