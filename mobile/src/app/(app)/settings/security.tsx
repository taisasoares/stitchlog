import { TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Screen } from '../../../components/ui/Screen';
import { useAuth } from '../../../auth/useAuth';
import { DeleteAccountDialog } from '../../../features/settings/DeleteAccountDialog';
import { PasswordForm } from '../../../features/settings/PasswordForm';
import { useTheme } from '../../../theme/useTheme';

export default function SecurityScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [deleting, setDeleting] = useState(false);
  if (!user) return null;

  return (
    <Screen contentStyle={{ gap: 16 }} top={false}>
      <PasswordForm user={user} />
      <Card style={{ borderColor: colors.borderError }}>
        <TriangleAlert color={colors.textError} size={24} />
        <AppText variant="heading">Excluir conta</AppText>
        <AppText variant="muted">Apaga a conta, as receitas, as execuções e as imagens. Não há como desfazer.</AppText>
        <Button label="Excluir minha conta" onPress={() => setDeleting(true)} variant="danger" />
      </Card>
      <DeleteAccountDialog onClose={() => setDeleting(false)} open={deleting} userId={user.id} />
    </Screen>
  );
}
