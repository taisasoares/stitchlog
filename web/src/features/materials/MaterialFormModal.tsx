import { useState } from 'react'
import { EditorModal } from '../../components/ui/EditorModal'
import { SelectControl } from '../../components/ui/SelectControl'
import { FIELD_LIMITS, MAX_INTEGER } from '../../domain/limits'
import { integerIn } from '../../domain/number'
import type { Material, RecipeMaterial } from '../../types/material'

export interface MaterialFormValues {
  materialId: string
  quantity: string
  notes: string
}

interface Props {
  editing?: RecipeMaterial
  available: Material[]
  catalogIsEmpty: boolean
  onChange: (changes: Partial<MaterialFormValues>) => void
  onClose: () => void
  onRequestNew: () => void
  onSave: (material: RecipeMaterial) => void
  open: boolean
  values: MaterialFormValues
}

const QUANTITY_LIMIT_TEXT = String(MAX_INTEGER).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export function MaterialFormModal(props: Props) {
  const { available, catalogIsEmpty, editing, onChange, onClose, onRequestNew, onSave, open, values } = props
  const [errors, setErrors] = useState<{ material?: string; quantity?: string }>({})
  const options = editing ? [editing] : available
  const materialError = values.materialId ? undefined : errors.material

  function submit() {
    const quantity = values.quantity ? integerIn(values.quantity, 1, MAX_INTEGER) : null
    const material = options.find(({ id }) => id === Number(values.materialId))
    const nextErrors = {
      material: material ? undefined : 'Selecione um material.',
      quantity: !values.quantity || quantity !== null
        ? undefined
        : `A quantidade deve ser um número inteiro de 1 a ${QUANTITY_LIMIT_TEXT}.`,
    }
    setErrors(nextErrors)
    if (!material || nextErrors.quantity) {
      document.getElementById(nextErrors.quantity ? 'material-quantity' : 'material-select')?.focus()
      return
    }
    setErrors({})
    onSave({ id: material.id, name: material.name, position: 0, quantity, notes: values.notes.trim() || null })
  }

  function close() {
    setErrors({})
    onClose()
  }

  function emptyOptionsText() {
    if (available.length > 0) return 'Selecione um item'
    return catalogIsEmpty ? 'Cadastre um material' : 'Todos os itens já foram adicionados'
  }

  return (
    <EditorModal
      kicker={editing ? 'Ajustar item' : 'Completar lista'}
      onClose={close}
      onSubmit={submit}
      open={open}
      submitLabel={editing ? 'Concluir edição' : 'Adicionar à lista'}
      title={editing ? `Editar ${editing.name}` : 'Adicionar material'}
    >
      <div className="resource-form-grid material-form-grid">
        <div className="form-field">
          <label htmlFor="material-quantity">Quantidade</label>
          <input
            aria-describedby={errors.quantity ? 'material-quantity-error' : undefined}
            aria-invalid={Boolean(errors.quantity)}
            data-autofocus
            id="material-quantity"
            inputMode="numeric"
            max={MAX_INTEGER}
            min="1"
            onChange={(event) => onChange({ quantity: event.target.value })}
            placeholder="Ex.: 3"
            step="1"
            type="number"
            value={values.quantity}
          />
          {errors.quantity && <small className="field-error" id="material-quantity-error">{errors.quantity}</small>}
        </div>
        <div className="form-field">
          <label htmlFor="material-select">Item <span aria-hidden="true" className="field-required">*</span></label>
          <SelectControl
            action={editing ? undefined : { label: 'Adicionar novo material', onSelect: onRequestNew }}
            aria-describedby={materialError ? 'material-select-error' : undefined}
            aria-invalid={Boolean(materialError)}
            disabled={Boolean(editing)}
            floating
            id="material-select"
            onValueChange={(materialId) => onChange({ materialId })}
            options={options.map((material) => ({ label: material.name, value: String(material.id) }))}
            placeholder={emptyOptionsText()}
            required
            value={values.materialId}
          />
          {materialError && <small className="field-error" id="material-select-error">{materialError}</small>}
        </div>
        <div className="form-field material-notes-field">
          <label htmlFor="material-notes">Observações</label>
          <input id="material-notes" maxLength={FIELD_LIMITS.materialNotes} onChange={(event) => onChange({ notes: event.target.value })} placeholder="Ex.: vinho, fio fino" value={values.notes} />
        </div>
      </div>
    </EditorModal>
  )
}
