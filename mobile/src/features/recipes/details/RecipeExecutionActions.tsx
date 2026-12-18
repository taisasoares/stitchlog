import { router } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatLongDate, plural } from '@web/domain/format';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { useAsync } from '../../../hooks/useAsync';
import { useReloadOnFocus } from '../../../hooks/useReloadOnFocus';
import { getApiErrorMessage } from '../../../services/apiClient';
import { createExecution, listExecutions } from '../../../services/executionsApi';
import { notify } from '../../../services/notify';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';

export function RecipeExecutionActions({ recipeId }: { recipeId: number }) {
  const { colors } = useTheme();
  const { data, error, loading, reload } = useAsync(
    (signal) => Promise.all((['in_progress', 'completed'] as const).map((status) => listExecutions({ recipeId, status, limit: 1, offset: 0 }, signal))),
    recipeId,
  );
  const [starting, setStarting] = useState(false);
  useReloadOnFocus(reload);

  async function start() {
    setStarting(true);
    try {
      const execution = await createExecution(recipeId);
      router.push(`/executions/${execution.id}`);
    } catch (requestError) {
      notify.error(getApiErrorMessage(requestError));
    } finally {
      setStarting(false);
    }
  }

  const [running, done] = data ?? [];
  const active = running?.items[0];
  const completions = done?.total ?? 0;
  const lastCompletion = done?.items[0]?.completed_at;

  return (
    <View style={{ gap: spacing.md }}>
      {error ? (
        <AppText accessibilityRole="alert" variant="error">Execução indisponível: {error}</AppText>
      ) : active ? (
        <Button label="Retomar execução" onPress={() => router.push(`/executions/${active.id}`)} />
      ) : (
        <Button disabled={loading} label="Iniciar execução" loading={starting || loading} onPress={() => void start()} />
      )}
      {completions > 0 && lastCompletion && (
        <View style={[styles.history, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
          <CheckCircle2 color={colors.bgPrimary} size={22} />
          <View style={{ flex: 1 }}>
            <AppText variant="label">Você já completou esta receita {plural(completions, 'vez', 'vezes')}</AppText>
            <AppText variant="muted">A última conclusão foi em {formatLongDate(lastCompletion)}.</AppText>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  history: { flexDirection: 'row', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
});
