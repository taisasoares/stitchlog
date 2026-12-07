import { useState } from 'react'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SectionAddButton } from '../../components/ui/SectionAddButton'
import { SortableList } from '../../components/ui/SortableList'
import {
  CONTENT_LIMITS,
  numberSection,
  type RecipeContent,
  type Section,
  type SectionNumbering,
  type Step,
} from '../../domain/recipeContent'
import { SectionActions, StepActions } from './contentActions'
import { findBlock, firstRowFor, stepName, updateSteps, upsert } from './contentEdits'
import { ContentFrame } from './ContentFrame'
import { ContentSectionCard } from './ContentSectionCard'
import { GlossarySection } from './GlossarySection'
import { SectionModal } from './SectionModal'
import type { StepEditing } from './StepList'
import { StepModal } from './step/StepModal'

interface Props {
  content: RecipeContent
  onChange: (content: RecipeContent) => void
}

type Modal =
  | { type: 'section'; sectionKey?: string }
  | { type: 'step'; sectionKey: string; blockKey?: string; stepKey?: string }

type Removal = {
  sectionKey: string
  blockKey?: string
  stepKey?: string
  title: string
  description: string
}

export function RecipeContentEditor({ content, onChange }: Props) {
  const [modal, setModal] = useState<Modal | null>(null)
  const [removal, setRemoval] = useState<Removal | null>(null)
  const { sections } = content
  const setSections = (next: Section[]) => onChange({ ...content, sections: next })

  const modalSection = sections.find(({ key }) => key === modal?.sectionKey)
  const modalBlock = modal?.type === 'step' ? findBlock(modalSection, modal.blockKey) : undefined
  const modalStep = modal?.type === 'step'
    ? (modalBlock?.steps ?? modalSection?.steps)?.find(({ key }) => key === modal.stepKey)
    : undefined

  async function remove() {
    if (!removal) return
    setSections(removal.stepKey === undefined
      ? sections.filter(({ key }) => key !== removal.sectionKey)
      : updateSteps(sections, removal.sectionKey, removal.blockKey, (steps) => steps.filter(({ key }) => key !== removal.stepKey)))
  }

  function stepEditing(section: Section, numbering: SectionNumbering): StepEditing {
    const label = (step: Step, blockKey?: string) =>
      `${stepName(step, numbering)} de ${blockKey ? `bloco de ${section.name}` : section.name}`
    const blockOf = (step: Step) => section.steps.find((candidate) => candidate.kind === 'row_block'
      && candidate.steps.some(({ key }) => key === step.key))?.key

    return {
      getLabel: (step) => label(step, blockOf(step)),
      onReorder: (blockKey, steps) => setSections(updateSteps(sections, section.key, blockKey, () => steps)),
      renderActions: (step, blockKey) => (
        <StepActions
          name={label(step, blockKey)}
          onAddToBlock={() => setModal({ type: 'step', sectionKey: section.key, blockKey: step.key })}
          onEdit={() => setModal({ type: 'step', sectionKey: section.key, blockKey, stepKey: step.key })}
          onRemove={() => setRemoval({
            sectionKey: section.key,
            blockKey,
            stepKey: step.key,
            title: step.kind === 'row_block' ? 'Excluir bloco?' : 'Excluir etapa?',
            description: step.kind === 'row_block'
              ? `O bloco e as etapas dele sairão de “${section.name}” quando você salvar.`
              : `${stepName(step, numbering)} sairá de “${section.name}” quando você salvar.`,
          })}
          step={step}
        />
      ),
    }
  }

  return (
    <ContentFrame
      action={(
        <SectionAddButton
          disabled={sections.length >= CONTENT_LIMITS.sections}
          label="Adicionar seção"
          onClick={() => setModal({ type: 'section' })}
        />
      )}
      count={sections.length}
      empty={{ title: 'Nenhuma seção cadastrada', hint: 'Use o botão + para criar a primeira parte da peça, como “Corpo”.' }}
    >
      {sections.length > 0 && (
        <SortableList
          className="content-sections"
          getId={(section) => section.key}
          getLabel={(section) => `seção ${section.name}`}
          items={sections}
          onReorder={setSections}
          renderItem={(section) => (
            <ContentSectionCard
              actions={(
                <SectionActions
                  onAddStep={() => setModal({ type: 'step', sectionKey: section.key })}
                  onEdit={() => setModal({ type: 'section', sectionKey: section.key })}
                  onRemove={() => setRemoval({
                    sectionKey: section.key,
                    title: 'Excluir seção?',
                    description: `“${section.name}” e as etapas dela sairão da receita quando você salvar.`,
                  })}
                  section={section}
                />
              )}
              editing={(numbering) => stepEditing(section, numbering)}
              glossary={content.glossary}
              section={section}
            />
          )}
        />
      )}

      {modal?.type === 'section' && (
        <SectionModal
          onClose={() => setModal(null)}
          onSave={(saved) => {
            setSections(upsert(sections, saved))
            setModal(null)
          }}
          section={modalSection}
        />
      )}
      <GlossarySection content={content} onChange={(glossary) => onChange({ ...content, glossary })} />

      {modal?.type === 'step' && modalSection && (
        <StepModal
          firstRow={firstRowFor(numberSection(modalSection), modalStep, modalBlock)}
          glossary={content.glossary}
          insideBlock={Boolean(modalBlock)}
          onAddGlossary={(entry) => onChange({ ...content, glossary: [...content.glossary, entry] })}
          onClose={() => setModal(null)}
          onSave={(saved) => {
            setSections(updateSteps(sections, modalSection.key, modalBlock?.key, (steps) => upsert(steps, saved)))
            setModal(null)
          }}
          sectionName={modalBlock ? `${modalSection.name} · bloco` : modalSection.name}
          step={modalStep}
        />
      )}

      <ConfirmDialog
        confirmLabel="Excluir"
        description={removal?.description ?? ''}
        onClose={() => setRemoval(null)}
        onConfirm={remove}
        open={Boolean(removal)}
        title={removal?.title ?? ''}
      />
    </ContentFrame>
  )
}
