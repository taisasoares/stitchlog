import { StyleSheet, View } from 'react-native';
import { formatInstruction, rowPointer, type ExecutionAction, type TrackedExecution } from '@web/domain/execution';
import { conditionText, resolveStitch, type GlossaryEntry, type RowStep } from '@web/domain/recipeContent';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { useTheme } from '../../../theme/useTheme';
import { ContentNote } from '../../content/ContentNote';

interface Props {
  completed: boolean;
  glossary: GlossaryEntry[];
  onAction: (action: ExecutionAction) => void;
  row: TrackedExecution['row'];
  step: RowStep;
}

export function CurrentRow({ completed, glossary, onAction, row, step }: Props) {
  const { colors } = useTheme();
  const pointer = rowPointer(step, row);
  const { instruction, now } = pointer;
  const meaning = resolveStitch(now, glossary);
  const group = instruction.kind === 'group' ? instruction : null;
  const groupDone = group ? row?.groups[group.key] : undefined;
  const parts = step.instructions.length > 1 || group;

  return (
    <View style={{ gap: 12 }}>
      {parts && (
        <View accessibilityLabel="Instruções da carreira" style={{ gap: 4 }}>
          {step.instructions.map((item, index) => {
            const current = item.key === instruction.key && !completed;
            return (
              <AppText
                accessibilityState={{ selected: current }}
                key={item.key}
                style={{ color: current ? colors.textChip : colors.textMuted, fontFamily: current ? 'Inter_700Bold' : undefined }}
              >
                {index + 1}. {formatInstruction(item, glossary)}
              </AppText>
            );
          })}
        </View>
      )}

      <View accessibilityLiveRegion="polite" style={[styles.now, { backgroundColor: colors.bgChip }]}>
        <AppText variant="eyebrow">{completed ? 'Carreira concluída' : 'Agora'}</AppText>
        <AppText style={{ fontSize: 22, lineHeight: 30 }} variant="heading">{formatInstruction(now, glossary)}</AppText>
        {meaning && <AppText variant="muted">{meaning.name}{meaning.definition && `: ${meaning.definition}`}</AppText>}
        {group && !completed && (
          <AppText variant="muted">
            Repetição {pointer.repetition}
            {group.repeat.mode === 'fixed' ? ` de ${group.repeat.count}` : `, até ${conditionText(group.repeat.condition)}`}
            {group.samePoint && ' (no mesmo ponto de base)'}
          </AppText>
        )}
      </View>

      {group?.repeat.mode === 'until' && !completed && (
        groupDone?.conditionMet ? (
          <Button
            label="Continuar repetindo estas instruções"
            onPress={() => onAction({ type: 'reopen_condition', scope: 'instructions', instructionKey: group.key })}
            variant="secondary"
          />
        ) : (
          <Button
            label={`Já atingi: ${conditionText(group.repeat.condition)}`}
            onPress={() => onAction({ type: 'end_condition', scope: 'instructions' })}
            variant="secondary"
          />
        )
      )}

      {now.note && <ContentNote text={now.note} />}
      {group?.note && <ContentNote text={group.note} />}
      {step.note && <ContentNote text={step.note} />}
      {step.expectedStitches !== null && (
        <View style={styles.total}>
          <AppText variant="muted">Ao fim da carreira</AppText>
          <AppText variant="label">{step.expectedStitches} {step.expectedStitches === 1 ? 'ponto' : 'pontos'}</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  now: { gap: 4, padding: 14, borderRadius: 12 },
  total: { flexDirection: 'row', justifyContent: 'space-between' },
});
