import { StyleSheet, View } from 'react-native';
import type { GlossaryEntry, SectionNumbering, Step } from '@web/domain/recipeContent';

import { useTheme } from '../../theme/useTheme';
import { StepSummary } from './StepSummary';

interface Props {
  glossary: GlossaryEntry[];
  numbering: SectionNumbering;
  steps: Step[];
  nested?: boolean;
}

export function StepList({ glossary, numbering, steps, nested }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.list, nested && { marginLeft: 8, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: colors.borderFocus }]}>
      {steps.map((step) => (
        <View key={step.key} style={styles.item}>
          <StepSummary glossary={glossary} numbering={numbering} step={step} />
          {step.kind === 'row_block' && step.steps.length > 0 && <StepList glossary={glossary} nested numbering={numbering} steps={step.steps} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  item: { gap: 8 },
});
