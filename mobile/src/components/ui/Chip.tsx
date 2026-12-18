import { X } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';

interface Props {
  label: string;
  onPress?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  selected?: boolean;
}

export function Chip({ label, onPress, onRemove, removeLabel, selected }: Props) {
  const { colors } = useTheme();
  const active = selected || Boolean(onRemove);
  return (
    <Pressable
      accessibilityLabel={onRemove ? removeLabel ?? `Remover ${label}` : label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onRemove ?? onPress}
      style={[styles.chip, { backgroundColor: active ? colors.bgChip : colors.bgField, borderColor: active ? colors.borderFocus : colors.border }]}
    >
      <AppText style={{ fontSize: 14, color: active ? colors.textChip : colors.text }}>{label}</AppText>
      {onRemove && <X color={colors.textChip} size={14} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1 },
});
