import { router } from 'expo-router';
import { View } from 'react-native';

import { EmptyState } from '../components/ui/EmptyState';
import { useTheme } from '../theme/useTheme';

export default function NotFoundScreen() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bgPage }}>
      <EmptyState
        actionLabel="Voltar às receitas"
        message="O endereço que você abriu não existe neste aplicativo."
        onAction={() => router.replace('/')}
        title="Página não encontrada"
      />
    </View>
  );
}
