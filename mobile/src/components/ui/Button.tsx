import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { fonts, radius } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';

interface Props {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'link' | 'danger';
}

export function Button({ label, onPress, loading, disabled, variant = 'primary' }: Props) {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  const primary = variant === 'primary' || variant === 'danger';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'link' && styles.link,
        variant === 'primary' && { backgroundColor: pressed ? colors.bgPrimaryPressed : colors.bgPrimary },
        variant === 'danger' && { backgroundColor: colors.bgDanger, opacity: pressed ? 0.85 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border, backgroundColor: pressed ? colors.bgSubtle : 'transparent' },
        inactive && { opacity: 0.6 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.textOnPrimary : colors.text} />
      ) : (
        <AppText
          style={{
            fontFamily: fonts.bold,
            color: primary ? colors.textOnPrimary : variant === 'link' ? colors.textLink : colors.text,
          }}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, paddingHorizontal: 16 },
  link: { minHeight: 40 },
});
