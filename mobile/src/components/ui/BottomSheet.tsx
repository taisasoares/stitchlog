import type { PropsWithChildren } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { toastConfig } from './toastConfig';
import { radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function BottomSheet({ open, onClose, children }: PropsWithChildren<{ open: boolean; onClose: () => void }>) {
  const { colors } = useTheme();
  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={open}>
      <Pressable accessibilityLabel="Fechar" accessibilityRole="button" onPress={onClose} style={styles.backdrop} />
      <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>{children}</View>
      <Toast config={toastConfig} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    maxHeight: '70%',
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderWidth: 1,
  },
});
