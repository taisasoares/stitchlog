import { Text, type TextProps } from 'react-native';

import { useTheme } from '../../theme/useTheme';
import { fonts } from '../../theme/tokens';

type Variant = 'body' | 'muted' | 'title' | 'heading' | 'label' | 'eyebrow' | 'error';

const sizes: Record<Variant, { fontSize: number; fontFamily: string; lineHeight?: number }> = {
  body: { fontSize: 16, fontFamily: fonts.regular, lineHeight: 22 },
  muted: { fontSize: 15, fontFamily: fonts.regular, lineHeight: 21 },
  title: { fontSize: 30, fontFamily: fonts.extraBold, lineHeight: 36 },
  heading: { fontSize: 20, fontFamily: fonts.bold, lineHeight: 26 },
  label: { fontSize: 15, fontFamily: fonts.bold },
  eyebrow: { fontSize: 12, fontFamily: fonts.bold },
  error: { fontSize: 14, fontFamily: fonts.medium, lineHeight: 19 },
};

const MAX_SCALE: Partial<Record<Variant, number>> = { title: 1.3, heading: 1.5, eyebrow: 1.5 };

export function AppText({ variant = 'body', style, ...props }: TextProps & { variant?: Variant }) {
  const { colors } = useTheme();
  const color = variant === 'muted' || variant === 'eyebrow' ? colors.textMuted : variant === 'error' ? colors.textError : colors.text;
  return (
    <Text
      maxFontSizeMultiplier={MAX_SCALE[variant] ?? 2}
      {...props}
      style={[sizes[variant], { color }, variant === 'eyebrow' && { textTransform: 'uppercase', letterSpacing: 1 }, style]}
    />
  );
}
