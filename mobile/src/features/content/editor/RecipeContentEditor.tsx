import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CONTENT_LIMITS, numberSection, type RecipeContent, type Section, type SectionNumbering, type Step } from '@web/domain/recipeContent';
import { findBlock, firstRowFor, stepName, updateSteps, upsert } from '@web/features/content/contentEdits';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { MoveButtons } from '../../../components/ui/MoveButtons';
import { moveItem } from '../../../components/ui/moveItem';
import { useTheme } from '../../../theme/useTheme';
import { ContentNote } from '../ContentNote';
import { EditableStepList, type StepHandlers } from './EditableStepList';
import { GlossarySection } from './GlossarySection';
import { SectionSheet } from './SectionSheet';
import { StepSheet } from './step/StepSheet';

interface Props {
  content: RecipeContent;
  onChange: (content: RecipeContent) => void;
}

type Modal = { type: 'section'; sectionKey?: string } | { type: 'step'; sectionKey: string; blockKey?: string; stepKey?: string };

interface Removal {
  sectionKey: string;
  blockKey?: string;
  stepKey?: string;
  title: string;
  message: string;
}

export function RecipeContentEditor({ content, onChange }: Props) {
  const { colors } = useTheme();
  const [modal, setModal] = useState<Modal | null>(null);
  const [removal, setRemoval] = useState<Removal | null>(null);
  const { sections } = content;
  const setSections = (next: Section[]) => onChange({ ...content, sections: next });

  const modalSection = sections.find(({ key }) => key === modal?.sectionKey);
  const modalBlock = modal?.type === 'step' ? findBlock(modalSection, modal.blockKey) : undefined;
  const modalStep = modal?.type === 'step' ? (modalBlock?.steps ?? modalSection?.steps)?.find(({ key }) => key === modal.stepKey) : undefined;

  function remove() {
    if (!removal) return;
    setSections(
      removal.stepKey === undefined
        ? sections.filter(({ key }) => key !== removal.sectionKey)
        : updateSteps(sections, removal.sectionKey, removal.blockKey, (steps) => steps.filter(({ key }) => key !== removal.stepKey)),
    );
    setRemoval(null);
  }

  function handlersFor(section: Section, numbering: SectionNumbering): StepHandlers {
    const blockOf = (step: Step) =>
      section.steps.find((candidate) => candidate.kind === 'row_block' && candidate.steps.some(({ key }) => key === step.key))?.key;
    const label = (step: Step, blockKey?: string) => `${stepName(step, numbering)} de ${blockKey ? `bloco de ${section.name}` : section.name}`;
    return {
      label: (step, blockKey) => label(step, blockKey ?? blockOf(step)),
      onMove: (blockKey, index, delta) => setSections(updateSteps(sections, section.key, blockKey, (steps) => moveItem(steps, index, delta))),
      onAddToBlock: (blockKey) => setModal({ type: 'step', sectionKey: section.key, blockKey }),
      onEdit: (step, blockKey) => setModal({ type: 'step', sectionKey: section.key, blockKey, stepKey: step.key }),
      onRemove: (step, blockKey) =>
        setRemoval({
          sectionKey: section.key,
          blockKey,
          stepKey: step.key,
          title: step.kind === 'row_block' ? 'Excluir bloco?' : 'Excluir etapa?',
          message:
            step.kind === 'row_block'
              ? `O bloco e as etapas dele sairão de “${section.name}” quando você salvar.`
              : `${stepName(step, numbering)} sairá de “${section.name}” quando você salvar.`,
        }),
    };
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.heading}>
        <View style={{ flex: 1 }}>
          <AppText variant="heading">Passo a passo</AppText>
          <AppText variant="muted">
            {sections.length === 0 ? 'Use o botão para criar a primeira parte da peça, como “Corpo”.' : `${sections.length} ${sections.length === 1 ? 'seção' : 'seções'}`}
          </AppText>
        </View>
        <Pressable
          accessibilityLabel="Adicionar seção"
          accessibilityRole="button"
          disabled={sections.length >= CONTENT_LIMITS.sections}
          onPress={() => setModal({ type: 'section' })}
          style={[styles.add, { backgroundColor: colors.bgPrimary }]}
        >
          <Plus color={colors.textOnPrimary} size={22} />
        </Pressable>
      </View>

      {sections.map((section, index) => {
        const numbering = numberSection(section);
        return (
          <View key={section.key} style={[styles.card, { backgroundColor: colors.bgField, borderColor: colors.borderSubtle }]}>
            <View>
              <AppText accessibilityRole="header" variant="heading">{section.name}</AppText>
              <AppText variant="muted">
                {(() => {
                  const units = section.units > 1 && `Faça ${section.units} unidades`;
                  const rows = numbering.totalRows !== null && numbering.totalRows > 0 && `${numbering.totalRows} carreiras`;
                  return units && rows ? `${units} (${rows})` : units || rows || '';
                })()}
              </AppText>
            </View>
            {section.note && <ContentNote text={section.note} />}
            <View style={styles.actions}>
              <Pressable
                accessibilityLabel={`Adicionar etapa em ${section.name}`}
                accessibilityRole="button"
                disabled={section.steps.length >= CONTENT_LIMITS.stepsPerList}
                hitSlop={6}
                onPress={() => setModal({ type: 'step', sectionKey: section.key })}
                style={styles.icon}
              >
                <Plus color={colors.bgPrimary} size={21} />
              </Pressable>
              <MoveButtons count={sections.length} index={index} label={`seção ${section.name}`} onMove={(delta) => setSections(moveItem(sections, index, delta))} />
              <Pressable accessibilityLabel={`Editar seção ${section.name}`} accessibilityRole="button" hitSlop={6} onPress={() => setModal({ type: 'section', sectionKey: section.key })} style={styles.icon}>
                <Pencil color={colors.textMuted} size={19} />
              </Pressable>
              <Pressable
                accessibilityLabel={`Excluir seção ${section.name}`}
                accessibilityRole="button"
                hitSlop={6}
                onPress={() =>
                  setRemoval({ sectionKey: section.key, title: 'Excluir seção?', message: `“${section.name}” e as etapas dela sairão da receita quando você salvar.` })
                }
                style={styles.icon}
              >
                <Trash2 color={colors.textError} size={19} />
              </Pressable>
            </View>
            {section.steps.length === 0 ? (
              <AppText variant="muted">Seção vazia: adicione ao menos uma carreira ou orientação para poder salvar.</AppText>
            ) : (
              <EditableStepList glossary={content.glossary} handlers={handlersFor(section, numbering)} numbering={numbering} steps={section.steps} />
            )}
          </View>
        );
      })}
      {sections.length > 0 && <Button label="Adicionar seção" onPress={() => setModal({ type: 'section' })} variant="secondary" />}

      <GlossarySection content={content} onChange={(glossary) => onChange({ ...content, glossary })} />

      {modal?.type === 'section' && (
        <SectionSheet
          onClose={() => setModal(null)}
          onSave={(saved) => {
            setSections(upsert(sections, saved));
            setModal(null);
          }}
          section={modalSection}
        />
      )}
      {modal?.type === 'step' && modalSection && (
        <StepSheet
          firstRow={firstRowFor(numberSection(modalSection), modalStep, modalBlock)}
          glossary={content.glossary}
          insideBlock={Boolean(modalBlock)}
          onAddGlossary={(entry) => onChange({ ...content, glossary: [...content.glossary, entry] })}
          onClose={() => setModal(null)}
          onSave={(saved) => {
            setSections(updateSteps(sections, modalSection.key, modalBlock?.key, (steps) => upsert(steps, saved)));
            setModal(null);
          }}
          sectionName={modalBlock ? `${modalSection.name} (bloco)` : modalSection.name}
          step={modalStep}
        />
      )}

      <ConfirmDialog confirmLabel="Excluir" message={removal?.message} onCancel={() => setRemoval(null)} onConfirm={remove} open={Boolean(removal)} title={removal?.title ?? ''} />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  card: { gap: 12, padding: 14, borderRadius: 12, borderWidth: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  icon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
