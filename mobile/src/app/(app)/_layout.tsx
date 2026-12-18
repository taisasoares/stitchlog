import { Stack } from 'expo-router';

import { SessionExpiredDialog } from '../../components/auth/SessionExpiredDialog';
import { useTheme } from '../../theme/useTheme';

export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          headerTintColor: colors.text,
          headerStyle: { backgroundColor: colors.bgPage },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="recipes/[id]" options={{ headerShown: true, title: '' }} />
        <Stack.Screen name="recipes/new" options={{ headerShown: true, title: 'Nova receita' }} />
        <Stack.Screen name="recipes/[id]/edit" options={{ headerShown: true, title: 'Editar receita' }} />
        <Stack.Screen name="executions/[id]" options={{ headerShown: true, title: 'Execução' }} />
        <Stack.Screen name="settings/profile" options={{ headerShown: true, title: 'Perfil' }} />
        <Stack.Screen name="settings/security" options={{ headerShown: true, title: 'Segurança' }} />
        <Stack.Screen name="settings/lists" options={{ headerShown: true, title: 'Minhas listas' }} />
        <Stack.Screen name="settings/trash" options={{ headerShown: true, title: 'Lixeira' }} />
      </Stack>
      <SessionExpiredDialog />
    </>
  );
}
