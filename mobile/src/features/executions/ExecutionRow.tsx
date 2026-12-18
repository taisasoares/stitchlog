import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatDateTime, formatDuration } from '@web/domain/format';
import type { Execution } from '@web/types/execution';

import { AppText } from '../../components/ui/AppText';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { RecipeCover } from '../recipes/RecipeCover';

export function ExecutionRow({ execution }: { execution: Execution }) {
  const { colors } = useTheme();
  const completed = execution.status === 'completed';
  const date = (completed && execution.completed_at) || execution.updated_at;
  const action = completed ? 'Ver' : 'Retomar';

  return (
    <Pressable
      accessibilityLabel={`${action} execução: ${execution.recipe_title}`}
      accessibilityRole="button"
      onPress={() => router.push(`/executions/${execution.id}`)}
      style={[styles.row, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}
    >
      <RecipeCover recipeId={execution.recipe_id} style={styles.cover} />
      <View style={styles.info}>
        <AppText numberOfLines={2} variant="label">{execution.recipe_title}</AppText>
        <AppText style={{ fontSize: 13 }} variant="muted">
          {completed ? `Concluído ${formatDuration(execution.started_at, date)}` : `Atualizado em ${formatDateTime(date)}`}
        </AppText>
        {execution.progress === null ? (
          <AppText style={{ fontSize: 13 }} variant="muted">Em aberto</AppText>
        ) : (
          <View style={styles.progress}>
            <View style={{ flex: 1 }}><ProgressBar label={`Progresso: ${execution.progress}%`} value={execution.progress} /></View>
            <AppText variant="label">{execution.progress}%</AppText>
          </View>
        )}
      </View>
      <ChevronRight color={colors.textMuted} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  cover: { width: 64, height: 64, borderRadius: 10 },
  info: { flex: 1, gap: 4 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
