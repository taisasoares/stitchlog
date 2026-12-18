import { ChevronRight, History } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  occurrenceKey,
  occurrenceTitle,
  type ExecutionTimeline as Timeline,
  type StepPlace,
  type TimelineItem,
  type TrackedExecution,
} from '@web/domain/execution';
import { formatDateTime, formatLongDate, formatTime, plural } from '@web/domain/format';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { getApiErrorMessage } from '../../../services/apiClient';
import { getExecutionTimeline } from '../../../services/executionsApi';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';

const PAGE_SIZE = 30;

interface Props {
  places: Map<string, StepPlace>;
  state: TrackedExecution;
}

export function ExecutionTimeline(props: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.box, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.header}>
        <History color={colors.textMuted} size={20} />
        <AppText accessibilityRole="header" style={{ flex: 1 }} variant="heading">Linha do tempo</AppText>
        <ChevronRight color={colors.textMuted} size={20} style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }} />
      </Pressable>
      {open && <Entries {...props} />}
    </View>
  );
}

function Entries({ places, state }: Props) {
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [error, setError] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { executionId, revision } = state;

  useEffect(() => {
    const controller = new AbortController();
    getExecutionTimeline(executionId, controller.signal)
      .then((loaded) => {
        setTimeline(loaded);
        setError('');
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError));
      });
    return () => controller.abort();
  }, [executionId, revision]);

  if (error) return <AppText accessibilityRole="alert" variant="error">{error}</AppText>;
  if (!timeline) return <AppText variant="muted">Carregando…</AppText>;

  const occurrences = new Map(state.occurrences.map((item) => [occurrenceKey(item), item]));
  const days = new Map<string, TimelineItem[]>();
  for (const item of timeline.items.slice(0, limit)) {
    const day = formatLongDate(item.completedAt);
    const list = days.get(day);
    if (list) list.push(item);
    else days.set(day, [item]);
  }

  function describe(item: TimelineItem) {
    const occurrence = occurrences.get(occurrenceKey(item));
    const place = places.get(item.stepKey);
    if (!occurrence || !place) return null;
    const { section, step } = place;
    const unit = section.units > 1 ? `\nunidade ${item.unit}` : '';
    return { title: step.kind === 'guidance' ? step.text : occurrenceTitle(occurrence, places), context: `${section.name}${unit}` };
  }

  return (
    <View style={{ gap: spacing.md }}>
      {timeline.completedAt && <AppText variant="label">Projeto concluído em {formatDateTime(timeline.completedAt)}</AppText>}
      {timeline.items.length === 0 && <AppText variant="muted">As próximas carreiras e orientações concluídas aparecem aqui.</AppText>}
      {[...days].map(([day, items]) => (
        <View key={day} style={{ gap: 6 }}>
          <AppText variant="eyebrow">{day}</AppText>
          {items.map((item) => {
            const text = describe(item);
            return (
              text && (
                <View key={occurrenceKey(item)} style={styles.entry}>
                  <AppText style={{ width: 48 }} variant="muted">{formatTime(item.completedAt)}</AppText>
                  <View style={{ flex: 1 }}>
                    <AppText variant="label">{text.title}</AppText>
                    <AppText style={{ fontSize: 13 }} variant="muted">{text.context}</AppText>
                  </View>
                </View>
              )
            );
          })}
        </View>
      ))}
      {timeline.items.length > limit && <Button label="Mostrar mais" onPress={() => setLimit(limit + PAGE_SIZE)} variant="secondary" />}
      {timeline.undatedItems > 0 && (
        <AppText variant="muted">
          {plural(timeline.undatedItems, 'item concluído', 'itens concluídos')} antes do registro de datas não {timeline.undatedItems === 1 ? 'aparece' : 'aparecem'} aqui.
        </AppText>
      )}
      <AppText variant="label">Projeto iniciado em {formatDateTime(timeline.startedAt)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
  entry: { flexDirection: 'row', gap: 8 },
});
