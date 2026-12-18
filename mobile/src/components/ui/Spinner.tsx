import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '../../theme/useTheme';

export function Spinner() {
  const { colors } = useTheme();
  return (
    <View accessibilityLabel="Carregando" style={styles.center}>
      <ActivityIndicator color={colors.bgPrimary} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({ center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 } });
