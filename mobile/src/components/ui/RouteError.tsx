import { StyleSheet, Text, View, useColorScheme } from 'react-native';

import { fonts, palettes } from '../../theme/tokens';
import { Button } from './Button';

export function RouteError({ error, retry }: { error: Error; retry: () => Promise<void> | void }) {
  const colors = palettes[useColorScheme() === 'dark' ? 'dark' : 'light'];
  return (
    <View accessibilityRole="alert" style={[styles.box, { backgroundColor: colors.bgPage }]}>
      <Text style={[styles.eyebrow, { color: colors.textMuted }]}>ALGO DEU ERRADO</Text>
      <Text style={[styles.title, { color: colors.text }]}>Não foi possível mostrar esta página</Text>
      <Text style={[styles.text, { color: colors.textMuted }]}>Tente recarregar. Se o problema continuar, saia da conta e entre novamente.</Text>
      {__DEV__ && <Text style={[styles.detail, { color: colors.textError }]}>{error.message}</Text>}
      <Button label="Recarregar" onPress={() => void retry()} variant="secondary" />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, justifyContent: 'center', gap: 12, padding: 24 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1 },
  title: { fontFamily: fonts.extraBold, fontSize: 24, lineHeight: 30 },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  detail: { fontFamily: fonts.regular, fontSize: 13 },
});
