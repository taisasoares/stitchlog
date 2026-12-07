import { Pencil, Plus, Trash2 } from 'lucide-react'
import { IconAction, ItemActions } from '../../components/ui/ItemActions'
import { CONTENT_LIMITS, type Section, type Step } from '../../domain/recipeContent'

interface StepActionsProps {
  name: string
  onAddToBlock: () => void
  onEdit: () => void
  onRemove: () => void
  step: Step
}

export function StepActions({ name, onAddToBlock, onEdit, onRemove, step }: StepActionsProps) {
  return (
    <ItemActions>
      {step.kind === 'row_block' && (
        <IconAction disabled={step.steps.length >= CONTENT_LIMITS.stepsPerList} icon={Plus} iconSize={20} label={`Adicionar etapa no ${name}`} onClick={onAddToBlock} title="Adicionar carreira ou orientação ao bloco" />
      )}
      <IconAction icon={Pencil} label={`Editar ${name}`} onClick={onEdit} title="Editar" />
      <IconAction danger icon={Trash2} label={`Excluir ${name}`} onClick={onRemove} title="Excluir" />
    </ItemActions>
  )
}

interface SectionActionsProps {
  onAddStep: () => void
  onEdit: () => void
  onRemove: () => void
  section: Section
}

export function SectionActions({ onAddStep, onEdit, onRemove, section }: SectionActionsProps) {
  return (
    <ItemActions>
      <IconAction disabled={section.steps.length >= CONTENT_LIMITS.stepsPerList} icon={Plus} iconSize={20} label={`Adicionar etapa em ${section.name}`} onClick={onAddStep} title="Adicionar carreira ou orientação" />
      <IconAction icon={Pencil} label={`Editar seção ${section.name}`} onClick={onEdit} title="Editar seção" />
      <IconAction danger icon={Trash2} label={`Excluir seção ${section.name}`} onClick={onRemove} title="Excluir seção" />
    </ItemActions>
  )
}
