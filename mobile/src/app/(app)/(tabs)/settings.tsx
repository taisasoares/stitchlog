import { router } from 'expo-router';
import { LogOut, ShieldCheck, Tags, Trash2, UserRound } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import { formatMonthYear } from '@web/domain/format';

import { AppText } from '../../../components/ui/AppText';
import { ListRow } from '../../../components/ui/ListRow';
import { Screen } from '../../../components/ui/Screen';
import { SegmentedControl } from '../../../components/ui/SegmentedControl';
import { useAuth } from '../../../auth/useAuth';
import { Avatar } from '../../../features/settings/Avatar';
import { notify } from '../../../services/notify';
import { getUser } from '../../../services/usersApi';
import { useTheme } from '../../../theme/useTheme';
import type { ThemePreference } from '../../../theme/storage';

export default function SettingsTab() {
  const { user, logout, updateUser } = useAuth();
  const { preference, setPreference } = useTheme();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (userId === null) return;
    const controller = new AbortController();
    getUser(userId, controller.signal).then(updateUser).catch(() => {});
    return () => controller.abort();
  }, [updateUser, userId]);

  if (!user) return null;

  return (
    <Screen contentStyle={{ gap: 16 }}>
      <AppText accessibilityRole="header" variant="title">Configurações</AppText>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar name={user.name} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading">{user.name}</AppText>
          <AppText variant="muted">{user.email}</AppText>
          <AppText style={{ fontSize: 13 }} variant="muted">desde {formatMonthYear(user.created_at)}</AppText>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <AppText variant="label">Aparência</AppText>
        <SegmentedControl<ThemePreference>
          label="Tema do aplicativo"
          onChange={setPreference}
          segments={[
            { value: 'system', label: 'Sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Escuro' },
          ]}
          value={preference}
        />
      </View>

      <View style={{ gap: 8 }}>
        <ListRow icon={UserRound} label="Perfil" onPress={() => router.push('/settings/profile')} />
        <ListRow icon={ShieldCheck} label="Segurança" onPress={() => router.push('/settings/security')} />
        <ListRow icon={Tags} label="Minhas listas" onPress={() => router.push('/settings/lists')} />
        <ListRow icon={Trash2} label="Lixeira" onPress={() => router.push('/settings/trash')} />
        <ListRow
          chevron={false}
          danger
          icon={LogOut}
          label="Sair da conta"
          onPress={() => {
            logout();
            notify.info('Sessão encerrada com segurança.');
          }}
        />
      </View>
    </Screen>
  );
}
