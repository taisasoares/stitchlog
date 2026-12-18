import { useState } from 'react';

import { useAuth } from '../../auth/useAuth';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { ModalSheet } from '../../components/ui/ConfirmDialog';
import { TextField } from '../../components/ui/TextField';
import { getApiErrorCode, getApiErrorMessage } from '../../services/apiClient';
import { notify } from '../../services/notify';
import { deleteAccount } from '../../services/usersApi';

interface Props {
  open: boolean;
  onClose: () => void;
  userId: number;
}

export function DeleteAccountDialog({ open, onClose, userId }: Props) {
  const [deleting, setDeleting] = useState(false);
  return (
    <ModalSheet onRequestClose={deleting ? undefined : onClose} open={open}>
      {open && <DeleteForm deleting={deleting} onClose={onClose} setDeleting={setDeleting} userId={userId} />}
    </ModalSheet>
  );
}

function DeleteForm({ deleting, onClose, setDeleting, userId }: { deleting: boolean; onClose: () => void; setDeleting: (value: boolean) => void; userId: number }) {
  const { logout } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function confirm() {
    if (deleting) return;
    if (!password) {
      setError('Informe sua senha.');
      return;
    }
    setDeleting(true);
    try {
      await deleteAccount(userId, password);
      logout();
      notify.success('Conta excluída.');
    } catch (requestError) {
      const message = getApiErrorMessage(requestError);
      if (getApiErrorCode(requestError) === 'CURRENT_PASSWORD_INVALID') setError(message);
      else notify.error(message);
      setDeleting(false);
    }
  }

  return (
    <>
      <AppText variant="heading">Excluir sua conta?</AppText>
      <AppText variant="muted">Suas receitas, catálogos, execuções e imagens serão apagados. Digite sua senha para confirmar.</AppText>
      <TextField
        autoComplete="current-password"
        autoFocus
        error={error}
        label="Senha atual"
        onChangeText={(value) => {
          setPassword(value);
          setError('');
        }}
        password
        value={password}
      />
      <Button disabled={deleting} label="Cancelar" onPress={onClose} variant="secondary" />
      <Button label="Excluir definitivamente" loading={deleting} onPress={() => void confirm()} variant="danger" />
    </>
  );
}
