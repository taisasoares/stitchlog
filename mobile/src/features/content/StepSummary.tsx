import { StyleSheet, View } from 'react-native';
import {
  conditionText,
  formatInstructions,
  rowLabel,
  rowsPerPass,
  type GlossaryEntry,
  type Instruction,
  type SectionNumbering,
  type Step,
} from '@web/domain/recipeContent';

import { AppText } from '../../components/ui/AppText';
import { useTheme } from '../../theme/useTheme';
import { ContentNote } from './ContentNote';

function instructionNotes(instructions: Instruction[], glossary: GlossaryEntry[]): Array<{ key: string; text: string }> {
  return instructions.flatMap((instruction) => [
    ...(instruction.note ? [{ key: instruction.key, text: `${formatInstructions([instruction], glossary)}: ${instruction.note}` }] : []),
    ...(instruction.kind === 'group' ? instructionNotes(instruction.instructions, glossary) : []),
  ]);
}

interface Props {
  glossary: GlossaryEntry[];
  numbering: SectionNumbering;
  step: Step;
}

export function StepSummary({ glossary, numbering, step }: Props) {
  const { colors } = useTheme();
  const action = step.kind === 'guidance' && step.requiresCompletion;
  return (
    <View style={[styles.copy, step.kind === 'guidance' && { backgroundColor: action ? colors.bgChip : colors.bgSubtle, padding: 10, borderRadius: 10 }]}>
      {step.kind === 'guidance' && (
        <>
          <AppText variant="eyebrow">Orientação</AppText>
          <AppText>{step.text}</AppText>
        </>
      )}
      {step.kind === 'row' && (
        <>
          <AppText variant="label">{rowLabel(numbering.ranges.get(step.key))}</AppText>
          <AppText>{formatInstructions(step.instructions, glossary)}</AppText>
          {instructionNotes(step.instructions, glossary).map((note) => <ContentNote key={note.key} text={note.text} />)}
          {step.until && <AppText variant="muted">Repetir até: {conditionText(step.until)}</AppText>}
          {step.expectedStitches !== null && (
            <AppText variant="muted">
              Total: {step.expectedStitches} {step.expectedStitches === 1 ? 'ponto' : 'pontos'}
              {step.rowCount !== 1 && ' em cada carreira'}
            </AppText>
          )}
        </>
      )}
      {step.kind === 'row_block' && (
        <>
          <AppText variant="label">{rowsPerPass(step) === 0 ? 'Bloco sem carreiras' : rowLabel(numbering.ranges.get(step.key))}</AppText>
          <AppText>
            Bloco de carreiras, {step.repeat.mode === 'fixed' ? `feito ${step.repeat.count}x` : `repetido até: ${conditionText(step.repeat.condition)}`}
          </AppText>
          {rowsPerPass(step) > 0 && <AppText variant="muted">As carreiras do bloco mostram a numeração da primeira passagem.</AppText>}
        </>
      )}
      {step.note && <ContentNote text={step.note} />}
    </View>
  );
}

const styles = StyleSheet.create({ copy: { gap: 4 } });
