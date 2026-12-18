import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../../components/ui/AppText';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';

interface Props {
  disabled: boolean;
  primary: string;
  onBack: () => void;
  onNext: () => void;
}

export function ControlsBar({ disabled, primary, onBack, onNext }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: colors.bgCard, borderTopColor: colors.borderCard, paddingBottom: insets.bottom + spacing.md }]}>
      <Pressable
        accessibilityLabel="Voltar"
        accessibilityRole="button"
        disabled={disabled}
        onPress={onBack}
        style={[styles.back, { borderColor: colors.border, opacity: disabled ? 0.6 : 1 }]}
      >
        <ArrowLeft color={colors.text} size={22} />
        <AppText variant="label">Voltar</AppText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onNext}
        style={[styles.next, { backgroundColor: colors.bgPrimary, opacity: disabled ? 0.6 : 1 }]}
      >
        <AppText numberOfLines={2} style={{ color: colors.textOnPrimary, flexShrink: 1, textAlign: 'center' }} variant="label">{primary}</AppText>
        <ArrowRight color={colors.textOnPrimary} size={22} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1 },
  back: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 56, paddingHorizontal: 16, borderRadius: radius.md, borderWidth: 1 },
  next: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 56, paddingHorizontal: 12, borderRadius: radius.md },
});
