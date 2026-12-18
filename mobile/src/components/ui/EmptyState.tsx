import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { Button } from './Button';

interface Props {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.box}>
      <AppText variant="heading" style={styles.center}>{title}</AppText>
      {message && <AppText variant="muted" style={styles.center}>{message}</AppText>}
      {actionLabel && onAction && <Button label={actionLabel} onPress={onAction} variant="secondary" />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'stretch', gap: 8, padding: 24 },
  center: { textAlign: 'center' },
});
