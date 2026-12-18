import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { occurrenceKey, occurrenceTitle, type ExecutionAction, type StepPlace, type TrackedExecution } from '@web/domain/execution';
import { rowsPerPass } from '@web/domain/recipeContent';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';
import { ContentNote } from '../../content/ContentNote';
import { CurrentRow } from './CurrentRow';
import { describePosition } from '@web/features/executions/tracker/positionDetails';
import { RowLoopControls } from './RowLoopControls';

interface Props {
  onAction: (action: ExecutionAction) => void;
  place: StepPlace;
  places: Map<string, StepPlace>;
  state: TrackedExecution;
}

export function CurrentPosition({ onAction, place, places, state }: Props) {
  const { colors } = useTheme();
  const cursor = state.cursor!;
  const { block, section, step } = place;
  const { context, done, loop, row, singleItem, totalRows } = describePosition(place, state);

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
      <AppText variant="eyebrow">{context}</AppText>
      <AppText accessibilityRole="header" variant="title">
        {occurrenceTitle(cursor, places)}
        {cursor.type === 'row' && cursor.rowNumber !== null && totalRows !== null && (
          <AppText style={{ fontSize: 16 }} variant="muted"> de {totalRows}</AppText>
        )}
      </AppText>
      {block && block.repeat.mode === 'fixed' && rowsPerPass(block) > 1 && (
        <AppText variant="muted">O bloco tem {rowsPerPass(block)} carreiras e é feito {block.repeat.count}x.</AppText>
      )}
      {done && (
        <View style={styles.done}>
          <Check color={colors.bgPrimary} size={17} />
          <AppText variant="label">Concluída</AppText>
        </View>
      )}
      {section.note && <ContentNote text={section.note} />}
      {block?.note && <ContentNote text={block.note} />}

      {step.kind === 'guidance' && (
        <View style={{ gap: 8 }}>
          <AppText style={{ fontSize: 20, lineHeight: 28 }} variant="heading">{step.text}</AppText>
          {!step.requiresCompletion && <AppText variant="muted">Apenas informativa: não precisa ser marcada.</AppText>}
          {step.note && <ContentNote text={step.note} />}
        </View>
      )}
      {row && <CurrentRow completed={done} glossary={state.content.glossary} key={occurrenceKey(cursor)} onAction={onAction} row={state.row} step={row} />}

      {loop && <RowLoopControls loop={loop} onAction={onAction} unit={cursor.unit} />}

      {row && !done && !singleItem && (
        <Button label="Concluir a carreira inteira" onPress={() => onAction({ type: 'complete_row' })} variant="link" />
      )}
      {done && (
        <Button
          label="Desmarcar como concluída"
          onPress={() => onAction({ type: cursor.type === 'row' ? 'uncomplete_row' : 'uncomplete_guidance' })}
          variant="link"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
