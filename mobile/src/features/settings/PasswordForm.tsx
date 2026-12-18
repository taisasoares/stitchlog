import { useState } from 'react';
import { View } from 'react-native';
import { confirmationError, PASSWORD_HELP, passwordRuleError } from '@web/domain/password';
import type { PublicUser } from '@web/types/auth';

import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { TextField } from '../../components/ui/TextField';
import { getApiErrorCode, getApiErrorMessage } from '../../services/apiClient';
import { notify } from '../../services/notify';
import { updateUserAccount } from '../../services/usersApi';

const emptyForm = { current: '', password: '', confirmation: '' };
type Errors = Partial<typeof emptyForm>;

export function PasswordForm({ user }: { user: PublicUser }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const field = (key: keyof typeof emptyForm) => ({
    error: errors[key],
    onChangeText: (value: string) => setForm((current) => ({ ...current, [key]: value })),
    password: true,
    value: form[key],
  });

  async function submit() {
    const found: Errors = {
      current: form.current ? undefined : 'Informe a senha atual.',
      password: passwordRuleError(form.password) || undefined,
      confirmation: confirmationError(form.password, form.confirmation) || undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    setSaving(true);
    try {
      await updateUserAccount(user.id, { name: user.name, email: user.email, password: form.password, currentPassword: form.current });
      setForm(emptyForm);
      notify.success('Senha alterada.');
    } catch (requestError) {
      const message = getApiErrorMessage(requestError);
      if (getApiErrorCode(requestError) === 'CURRENT_PASSWORD_INVALID') setErrors({ current: message });
      else notify.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <AppText variant="heading">Alterar senha</AppText>
      <AppText variant="muted">Use uma senha que você não usa em outros lugares.</AppText>
      <View style={{ gap: 14 }}>
        <TextField autoComplete="current-password" label="Senha atual" {...field('current')} />
        <TextField autoComplete="new-password" help={PASSWORD_HELP} label="Nova senha" {...field('password')} />
        <TextField autoComplete="new-password" label="Confirmar nova senha" {...field('confirmation')} />
        <Button label="Alterar senha" loading={saving} onPress={() => void submit()} />
      </View>
    </Card>
  );
}
