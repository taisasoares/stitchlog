import type { PropsWithChildren } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { toastConfig } from './toastConfig';
import { spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';

export function EditorModal({ children, onRequestClose }: PropsWithChildren<{ onRequestClose: () => void }>) {
  const { colors } = useTheme();
  return (
    <Modal animationType="slide" onRequestClose={onRequestClose} presentationStyle="fullScreen" visible>
      <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>{children}</View>
      <Toast config={toastConfig} />
    </Modal>
  );
}

interface PageProps extends PropsWithChildren {
  title: string;
  kicker?: string;
  cancelLabel?: string;
  doneLabel?: string;
  onCancel: () => void;
  onDone: () => void;
}

export function EditorPage({ title, kicker, cancelLabel = 'Cancelar', doneLabel = 'Concluir', onCancel, onDone, children }: PageProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.fill}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm, borderColor: colors.borderCard, backgroundColor: colors.bgCard }]}>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onCancel} style={styles.side}>
          <AppText style={{ color: colors.textLink }}>{cancelLabel}</AppText>
        </Pressable>
        <View style={styles.center}>
          {kicker && <AppText numberOfLines={1} style={{ fontSize: 12 }} variant="muted">{kicker}</AppText>}
          <AppText numberOfLines={1} variant="label">{title}</AppText>
        </View>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onDone} style={[styles.side, { alignItems: 'flex-end' }]}>
          <AppText style={{ color: colors.textLink }} variant="label">{doneLabel}</AppText>
        </Pressable>
      </View>
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={{ gap: spacing.lg, padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
        keyboardShouldPersistTaps="handled"
        style={styles.fill}
      >
        {children}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, borderBottomWidth: 1 },
  side: { minWidth: 84 },
  center: { flex: 1, alignItems: 'center' },
});
