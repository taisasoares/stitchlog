import { SelectControl } from '../../../components/ui/SelectControl'
import { CONTENT_LIMITS } from '../../../domain/recipeContent'
import type { InstructionDraft } from './instructionDrafts'

interface FieldProps {
  autoFocus: boolean
  draft: InstructionDraft
  invalid: { 'aria-invalid': boolean; 'aria-describedby': string | undefined }
  number: string
  onChange: (changes: Partial<InstructionDraft>) => void
}

function QuantityInput({ autoFocus, draft, invalid, number, onChange }: FieldProps) {
  return (
    <input
      {...invalid}
      aria-label={`Quantidade, instrução ${number}`}
      autoFocus={autoFocus}
      className="instruction-quantity"
      data-autofocus={number === '1' || undefined}
      inputMode="numeric"
      min="1"
      onChange={(event) => onChange({ quantity: event.target.value })}
      placeholder={draft.kind === 'action' ? '–' : 'Qtd.'}
      type="number"
      value={draft.quantity}
    />
  )
}

export function StitchFields(props: FieldProps & { onNewStitch?: () => void; options: Array<{ label: string; value: string }> }) {
  const { draft, invalid, number, onChange, onNewStitch, options } = props
  return (
    <>
      <QuantityInput {...props} />
      <div className="instruction-main">
        <SelectControl
          {...invalid}
          action={onNewStitch && { label: 'Adicionar ponto personalizado', onSelect: onNewStitch }}
          aria-label={`Ponto, instrução ${number}`}
          onValueChange={(stitch) => onChange({ stitch })}
          options={options}
          placeholder="Selecione o ponto"
          value={draft.stitch}
        />
      </div>
    </>
  )
}

export function ActionFields(props: FieldProps) {
  const { autoFocus, draft, invalid, number, onChange } = props
  return (
    <>
      <QuantityInput {...props} />
      <textarea
        {...invalid}
        aria-label={`Texto da ação, instrução ${number}`}
        autoFocus={autoFocus}
        className="instruction-main"
        maxLength={CONTENT_LIMITS.actionText}
        onChange={(event) => onChange({ text: event.target.value })}
        placeholder="Ex.: pb no anel mágico"
        rows={1}
        value={draft.text}
      />
    </>
  )
}

export function GroupFields({ autoFocus, draft, invalid, number, onChange }: FieldProps) {
  return (
    <div className="instruction-main instruction-group-heading">
      <strong>Grupo</strong>
      {draft.untilMode ? (
        <label className="instruction-condition">
          repetir até
          <input
            {...invalid}
            aria-label={`Condição, instrução ${number}`}
            maxLength={CONTENT_LIMITS.condition}
            onChange={(event) => onChange({ condition: event.target.value })}
            placeholder="Ex.: acabar a carreira"
            value={draft.condition}
          />
        </label>
      ) : (
        <label>
          repetir
          <input
            {...invalid}
            aria-label={`Repetições, instrução ${number}`}
            autoFocus={autoFocus}
            className="instruction-quantity"
            inputMode="numeric"
            min="1"
            onChange={(event) => onChange({ count: event.target.value })}
            type="number"
            value={draft.count}
          />
          vezes
        </label>
      )}
      <label>
        <input checked={draft.untilMode} onChange={(event) => onChange({ untilMode: event.target.checked })} type="checkbox" />
        até uma condição
      </label>
      <label>
        <input checked={draft.samePoint} onChange={(event) => onChange({ samePoint: event.target.checked })} type="checkbox" />
        no mesmo ponto de base
      </label>
    </div>
  )
}
