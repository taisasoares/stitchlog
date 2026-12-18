import { View } from 'react-native';

import { AppText } from '../../components/ui/AppText';
import { useTheme } from '../../theme/useTheme';

export function Avatar({ name }: { name: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgChip }}
    >
      <AppText style={{ color: colors.textChip, fontSize: 22 }} variant="heading">{name.trim().charAt(0).toUpperCase()}</AppText>
    </View>
  );
}
