import { CheckSquare, Square } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';

interface Props {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function CheckField({ label, value, onChange }: Props) {
  const { colors } = useTheme();
  const Icon = value ? CheckSquare : Square;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
    >
      <Icon color={value ? colors.bgPrimary : colors.textMuted} size={24} />
      <AppText style={{ flex: 1 }}>{label}</AppText>
    </Pressable>
  );
}
