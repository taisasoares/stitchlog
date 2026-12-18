import { useState } from 'react';

import { useAuth } from '../../auth/useAuth';
import { getApiErrorMessage } from '../../services/apiClient';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { ModalSheet } from '../ui/ConfirmDialog';
import { TextField } from '../ui/TextField';

function ReloginForm() {
  const { login, logout, user } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setError('');
    setSubmitting(true);
    try {
      await login({ email: user!.email, password });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <AppText variant="heading">Sua sessão expirou</AppText>
      <AppText variant="muted">Digite a senha de {user?.email} para continuar. Depois, salve novamente.</AppText>
      <TextField autoComplete="current-password" error={error} label="Senha" onChangeText={setPassword} password value={password} />
      <Button disabled={submitting} label="Sair sem salvar" onPress={logout} variant="secondary" />
      <Button label="Entrar" loading={submitting} onPress={submit} />
    </>
  );
}

export function SessionExpiredDialog() {
  const { expired } = useAuth();
  return <ModalSheet open={expired}>{expired && <ReloginForm />}</ModalSheet>;
}
