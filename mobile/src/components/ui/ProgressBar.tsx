import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/useTheme';

export function ProgressBar({ label, value, large }: { label: string; value: number; large?: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: value }}
      style={[styles.track, { backgroundColor: colors.bgSubtle, height: large ? 12 : 8 }]}
    >
      <View style={{ width: `${value}%`, height: '100%', borderRadius: 6, backgroundColor: colors.bgPrimary }} />
    </View>
  );
}

const styles = StyleSheet.create({ track: { borderRadius: 6, overflow: 'hidden', width: '100%' } });
