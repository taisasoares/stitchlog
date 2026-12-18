import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';

interface Props {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  danger?: boolean;
  chevron?: boolean;
}

export function ListRow({ icon: Icon, label, onPress, danger, chevron = true }: Props) {
  const { colors } = useTheme();
  const color = danger ? colors.textError : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderColor: colors.borderCard, backgroundColor: pressed ? colors.bgSubtle : colors.bgCard }]}
    >
      <Icon color={danger ? colors.textError : colors.textMuted} size={20} />
      <AppText style={{ flex: 1, color }} variant="label">{label}</AppText>
      {chevron && <ChevronRight color={colors.textMuted} size={20} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52, paddingHorizontal: spacing.lg, borderWidth: 1, borderRadius: 12 },
});
