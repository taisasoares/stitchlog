import { Stack, router } from 'expo-router';
import { BookOpen, PartyPopper } from 'lucide-react-native';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { indexSteps, type ExecutionAction } from '@web/domain/execution';
import type { Execution } from '@web/types/execution';
import { chainEffect, type ChainEffect } from '@web/features/executions/tracker/chainEffect';
import { describePosition } from '@web/features/executions/tracker/positionDetails';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Spinner } from '../../../components/ui/Spinner';
import { getApiErrorMessage } from '../../../services/apiClient';
import { createExecution } from '../../../services/executionsApi';
import { notify } from '../../../services/notify';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';
import { ChainDialog } from './ChainDialog';
import { ConfettiRain } from './ConfettiRain';
import { ControlsBar } from './ControlsBar';
import { CurrentPosition } from './CurrentPosition';
import { ExecutionOutline } from './ExecutionOutline';
import { ExecutionTimeline } from './ExecutionTimeline';
import { ProgressPanel } from './ProgressPanel';
import { useTrackedExecution } from './useTrackedExecution';

export function TrackedExecutionView({ execution }: { execution: Execution }) {
  const { colors } = useTheme();
  const { state, loadError, saving, celebration, endCelebration, onAction, onConfirmedAction } = useTrackedExecution(execution.id);
  const [restartDialog, setRestartDialog] = useState(false);
  const [chain, setChain] = useState<(ChainEffect & { action: ExecutionAction }) | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const places = useMemo(() => indexSteps(state?.content.sections ?? []), [state?.content]);

  async function startOnNewVersion() {
    try {
      const created = await createExecution(execution.recipe_id);
      router.replace(`/executions/${created.id}`);
    } catch (requestError) {
      notify.error(getApiErrorMessage(requestError));
      throw requestError;
    }
  }

  const openRecipe = (
    <Pressable accessibilityLabel="Ver receita" accessibilityRole="button" hitSlop={10} onPress={() => router.push(`/recipes/${execution.recipe_id}`)}>
      <BookOpen color={colors.text} size={22} />
    </Pressable>
  );

  if (loadError) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
        <EmptyState actionLabel="Voltar aos projetos" message={loadError} onAction={() => router.back()} title="Não foi possível abrir este projeto" />
      </View>
    );
  }
  if (!state) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
        <Spinner />
      </View>
    );
  }

  const { completed, cursor } = state;
  const place = cursor ? places.get(cursor.stepKey) : undefined;

  function onPositionAction(action: ExecutionAction) {
    if (saving) return;
    const effect = cursor && place && chainEffect(action, state!, place);
    if (effect) setChain({ ...effect, action });
    else onAction(action);
  }

  function onOutlineAction(action: ExecutionAction) {
    onAction(action);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
      <Stack.Screen options={{ headerRight: () => openRecipe }} />
      <ScrollView contentContainerStyle={styles.content} ref={scrollRef}>
        <View>
          <AppText variant="eyebrow">{completed ? 'Execução concluída' : 'Em andamento'}</AppText>
          <AppText accessibilityRole="header" variant="title">{execution.recipe_title}</AppText>
        </View>

        {state.outdated && (
          <View accessibilityRole="alert" style={[styles.outdated, { backgroundColor: colors.bgChip, borderColor: colors.borderFocus }]}>
            <AppText>A receita mudou depois que você começou.</AppText>
            <Button label="Começar com a versão nova" onPress={() => setRestartDialog(true)} variant="secondary" />
          </View>
        )}

        <ProgressPanel state={state} />

        {cursor && place ? (
          <CurrentPosition onAction={onPositionAction} place={place} places={places} state={state} />
        ) : (
          <View style={[styles.finished, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
            <PartyPopper color={colors.bgPrimary} size={36} />
            <AppText variant="heading">{completed ? 'Peça concluída!' : 'Fim do roteiro'}</AppText>
            <AppText style={{ textAlign: 'center' }} variant="muted">Para rever algo, use o botão abaixo ou toque num item do roteiro.</AppText>
            <Button label="Voltar" loading={saving} onPress={() => onAction({ type: 'back' })} variant="secondary" />
          </View>
        )}

        <ExecutionOutline onAction={onOutlineAction} onRestart={onConfirmedAction} places={places} state={state} />
        <ExecutionTimeline places={places} state={state} />
      </ScrollView>

      {cursor && place && (
        <ControlsBar
          disabled={saving}
          onBack={() => onAction({ type: 'back' })}
          onNext={() => onPositionAction({ type: 'advance' })}
          primary={describePosition(place, state).primary}
        />
      )}

      {celebration > 0 && <ConfettiRain key={celebration} onDone={endCelebration} />}

      <ChainDialog
        effect={chain}
        onClose={() => setChain(null)}
        onConfirm={async () => {
          if (chain) await onConfirmedAction(chain.action);
        }}
      />

      <ConfirmDialog
        autoClose
        confirmLabel="Começar de novo"
        message="Será criada outra execução, do começo, com a receita atual. Esta continua guardada em Projetos."
        onCancel={() => setRestartDialog(false)}
        onConfirm={startOnNewVersion}
        open={restartDialog}
        pendingLabel="Criando…"
        title="Começar com a versão nova?"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxl },
  outdated: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  finished: { alignItems: 'stretch', gap: spacing.md, padding: spacing.xl, borderRadius: radius.lg, borderWidth: 1 },
});
