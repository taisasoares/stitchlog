import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

interface Props extends PropsWithChildren {
  scroll?: boolean;
  contentStyle?: ViewStyle;
  top?: boolean;
}

export function Screen({ children, scroll = true, contentStyle, top = true }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: (top ? insets.top : 0) + spacing.lg, paddingBottom: insets.bottom + spacing.lg };

  if (!scroll) {
    return <View style={[styles.fill, { backgroundColor: colors.bgPage }, styles.content, padding, contentStyle]}>{children}</View>;
  }
  return (
    <KeyboardAwareScrollView
      bottomOffset={24}
      contentContainerStyle={[styles.content, padding, contentStyle]}
      keyboardShouldPersistTaps="handled"
      style={[styles.fill, { backgroundColor: colors.bgPage }]}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg },
});
