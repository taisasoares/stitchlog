import { ArrowDown, ArrowUp } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '../../theme/useTheme';

interface Props {
  index: number;
  count: number;
  label: string;
  onMove: (delta: -1 | 1) => void;
}

export function MoveButtons({ index, count, label, onMove }: Props) {
  const { colors } = useTheme();
  const first = index === 0;
  const last = index === count - 1;
  return (
    <>
      <Pressable accessibilityLabel={`Subir ${label}`} accessibilityRole="button" disabled={first} hitSlop={6} onPress={() => onMove(-1)} style={[styles.icon, first && styles.off]}>
        <ArrowUp color={colors.textMuted} size={19} />
      </Pressable>
      <Pressable accessibilityLabel={`Descer ${label}`} accessibilityRole="button" disabled={last} hitSlop={6} onPress={() => onMove(1)} style={[styles.icon, last && styles.off]}>
        <ArrowDown color={colors.textMuted} size={19} />
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  icon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
});
