import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { CONTENT_LIMITS, type GlossaryEntry, type SectionNumbering, type Step } from '@web/domain/recipeContent';

import { AppText } from '../../../components/ui/AppText';
import { MoveButtons } from '../../../components/ui/MoveButtons';
import { useTheme } from '../../../theme/useTheme';
import { StepSummary } from '../StepSummary';

export interface StepHandlers {
  label: (step: Step, blockKey?: string) => string;
  onMove: (blockKey: string | undefined, index: number, delta: -1 | 1) => void;
  onAddToBlock: (blockKey: string) => void;
  onEdit: (step: Step, blockKey: string | undefined) => void;
  onRemove: (step: Step, blockKey: string | undefined) => void;
}

interface Props {
  steps: Step[];
  blockKey?: string;
  glossary: GlossaryEntry[];
  numbering: SectionNumbering;
  handlers: StepHandlers;
}

export function EditableStepList({ steps, blockKey, glossary, numbering, handlers }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.list, blockKey !== undefined && { marginLeft: 6, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: colors.borderFocus }]}>
      {steps.map((step, index) => {
        const label = handlers.label(step, blockKey);
        return (
          <View key={step.key} style={styles.item}>
            <StepSummary glossary={glossary} numbering={numbering} step={step} />
            <View style={styles.actions}>
              {step.kind === 'row_block' && (
                <Pressable
                  accessibilityLabel={`Adicionar etapa no ${label}`}
                  accessibilityRole="button"
                  disabled={step.steps.length >= CONTENT_LIMITS.stepsPerList}
                  hitSlop={6}
                  onPress={() => handlers.onAddToBlock(step.key)}
                  style={styles.icon}
                >
                  <Plus color={colors.bgPrimary} size={21} />
                </Pressable>
              )}
              <MoveButtons count={steps.length} index={index} label={label} onMove={(delta) => handlers.onMove(blockKey, index, delta)} />
              <Pressable accessibilityLabel={`Editar ${label}`} accessibilityRole="button" hitSlop={6} onPress={() => handlers.onEdit(step, blockKey)} style={styles.icon}>
                <Pencil color={colors.textMuted} size={19} />
              </Pressable>
              <Pressable accessibilityLabel={`Excluir ${label}`} accessibilityRole="button" hitSlop={6} onPress={() => handlers.onRemove(step, blockKey)} style={styles.icon}>
                <Trash2 color={colors.textError} size={19} />
              </Pressable>
            </View>
            {step.kind === 'row_block' && (
              <>
                {!step.steps.some((child) => child.kind === 'row') && (
                  <AppText variant="muted">Adicione ao menos uma carreira ao bloco para poder salvar.</AppText>
                )}
                {step.steps.length > 0 && (
                  <EditableStepList blockKey={step.key} glossary={glossary} handlers={handlers} numbering={numbering} steps={step.steps} />
                )}
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}


const styles = StyleSheet.create({
  list: { gap: 14 },
  item: { gap: 6 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  icon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
