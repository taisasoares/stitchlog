import { Box } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../../components/ui/AppText';
import { SectionBlock } from '../../components/ui/SectionBlock';
import { useAsync } from '../../hooks/useAsync';
import { useReloadOnFocus } from '../../hooks/useReloadOnFocus';
import { listRecipeMaterials } from '../../services/materialsApi';
import { useTheme } from '../../theme/useTheme';

export function RecipeMaterialsSection({ recipeId }: { recipeId: number }) {
  const { colors } = useTheme();
  const { data: items = [], error, loading, reload } = useAsync((signal) => listRecipeMaterials(recipeId, signal), recipeId);
  useReloadOnFocus(reload);

  return (
    <SectionBlock
      icon={Box}
      kicker="Prepare sua bancada"
      summary={`${items.length} ${items.length === 1 ? 'item necessário' : 'itens necessários'}`}
      title="Materiais"
    >
      {loading && <AppText variant="muted">Carregando materiais…</AppText>}
      {error !== '' && <AppText accessibilityRole="alert" variant="error">{error}</AppText>}
      {!loading && !error && items.length === 0 && (
        <AppText variant="muted">Nenhum material associado. Edite a receita para montar a lista de materiais.</AppText>
      )}
      {items.map((item) => (
        <View key={item.id} style={styles.row}>
          <View style={[styles.marker, { backgroundColor: colors.bgPrimary }]} />
          <View style={{ flex: 1 }}>
            <AppText variant="label">{item.name}</AppText>
            {item.notes && <AppText variant="muted">{item.notes}</AppText>}
          </View>
          {item.quantity !== null && <AppText accessibilityLabel={`Quantidade: ${item.quantity}`} variant="label">x{item.quantity}</AppText>}
        </View>
      ))}
    </SectionBlock>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  marker: { width: 8, height: 8, borderRadius: 4 },
});
