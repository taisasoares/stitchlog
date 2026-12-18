import { StickyNote } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../components/ui/AppText';
import { useTheme } from '../../theme/useTheme';

export function ContentNote({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.note, { backgroundColor: colors.bgSubtle }]}>
      <StickyNote color={colors.textMuted} size={15} style={{ marginTop: 3 }} />
      <AppText style={{ flex: 1, fontSize: 14 }}>
        <AppText style={{ fontSize: 14 }} variant="label">Observação: </AppText>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({ note: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 10 } });
