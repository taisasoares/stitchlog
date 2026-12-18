import { StyleSheet, View } from 'react-native';
import { RECIPE_DIFFICULTIES, type RecipeDifficulty } from '@web/types/recipe';

import { useTheme } from '../../theme/useTheme';
import { AppText } from '../../components/ui/AppText';

export function DifficultyMeter({ level }: { level: RecipeDifficulty }) {
  const { colors } = useTheme();
  const filled = RECIPE_DIFFICULTIES.indexOf(level) + 1;
  return (
    <View accessibilityLabel={`Dificuldade: ${level}`} accessible style={styles.row}>
      <View style={styles.bars}>
        {[1, 2, 3].map((bar) => (
          <View key={bar} style={[styles.bar, { height: 6 + bar * 4, backgroundColor: bar <= filled ? colors.bgPrimary : colors.border }]} />
        ))}
      </View>
      <AppText style={{ fontSize: 14 }} variant="muted">{level}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { width: 5, borderRadius: 2 },
});
