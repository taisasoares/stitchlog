import { CheckCircle2, Clock3 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import type { TrackedExecution } from '@web/domain/execution';

import { AppText } from '../../../components/ui/AppText';
import { ProgressBar } from '../../../components/ui/ProgressBar';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';

export function ProgressPanel({ state }: { state: TrackedExecution }) {
  const { colors } = useTheme();
  const { completed, completedItems, progress, totalItems } = state;
  const Icon = completed ? CheckCircle2 : Clock3;
  return (
    <View style={[styles.panel, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
      <View style={styles.row}>
        <Icon color={colors.bgPrimary} size={24} />
        <View style={{ flex: 1 }}>
          <AppText variant="eyebrow">Progresso do projeto</AppText>
          <AppText variant="heading">{progress === null ? `${completedItems} feitas` : `${progress}%`}</AppText>
          <AppText variant="muted">
            {progress === null ? 'O total depende de uma repetição ainda em aberto.' : `${completedItems} de ${totalItems}`}
          </AppText>
        </View>
      </View>
      {progress !== null && <ProgressBar label="Progresso" large value={progress} />}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
