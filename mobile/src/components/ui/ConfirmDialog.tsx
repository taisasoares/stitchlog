import { useState, type PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { toastConfig } from './toastConfig';
import { radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';
import { AppText } from './AppText';
import { Button } from './Button';

export function ModalSheet({ open, onRequestClose, children }: PropsWithChildren<{ open: boolean; onRequestClose?: () => void }>) {
  const { colors } = useTheme();
  return (
    <Modal animationType="fade" onRequestClose={onRequestClose} transparent visible={open}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>{children}</View>
      </KeyboardAvoidingView>
      <Toast config={toastConfig} />
    </Modal>
  );
}

interface Props {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  busy?: boolean;
  pendingLabel?: string;
  tone?: 'default' | 'danger';
  autoClose?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirmar', busy, pendingLabel, tone = 'default', autoClose, onConfirm, onCancel }: Props) {
  const [pending, setPending] = useState(false);
  const working = busy || pending;

  async function confirm() {
    if (!autoClose) {
      void onConfirm();
      return;
    }
    setPending(true);
    try {
      await onConfirm();
      onCancel();
    } catch {
    } finally {
      setPending(false);
    }
  }

  return (
    <ModalSheet onRequestClose={working ? undefined : onCancel} open={open}>
      <AppText variant="heading">{title}</AppText>
      {message && <AppText variant="muted">{message}</AppText>}
      <Button disabled={working} label="Cancelar" onPress={onCancel} variant="secondary" />
      <Button label={working && pendingLabel ? pendingLabel : confirmLabel} loading={working} onPress={() => void confirm()} variant={tone === 'danger' ? 'danger' : 'primary'} />
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { gap: spacing.md, padding: spacing.xl, borderRadius: radius.lg, borderWidth: 1 },
});
