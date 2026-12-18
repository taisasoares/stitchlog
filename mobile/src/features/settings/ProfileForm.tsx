import { useState } from 'react';
import { View } from 'react-native';
import { FIELD_LIMITS } from '@shared/limits';
import type { PublicUser } from '@web/types/auth';

import { useAuth } from '../../auth/useAuth';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { TextField } from '../../components/ui/TextField';
import { getApiErrorCode, getApiErrorMessage } from '../../services/apiClient';
import { notify } from '../../services/notify';
import { updateUserAccount } from '../../services/usersApi';

interface Errors {
  name?: string;
  email?: string;
  currentPassword?: string;
}

export function ProfileForm({ user }: { user: PublicUser }) {
  return <DetailsCard key={`${user.name}|${user.email}`} user={user} />;
}

function DetailsCard({ user }: { user: PublicUser }) {
  const { updateUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const emailChanged = email.trim().toLowerCase() !== user.email.toLowerCase();
  const dirty = emailChanged || name.trim() !== user.name;

  async function submit() {
    const found: Errors = {
      name: name.trim() ? undefined : 'Informe seu nome.',
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? undefined : 'Informe um e-mail válido.',
      currentPassword: emailChanged && !currentPassword ? 'Informe a senha atual para trocar o e-mail.' : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    setSaving(true);
    try {
      const saved = await updateUserAccount(user.id, {
        name: name.trim(),
        email: email.trim(),
        ...(emailChanged && { currentPassword }),
      });
      notify.success('Perfil atualizado.');
      updateUser(saved);
    } catch (requestError) {
      const code = getApiErrorCode(requestError);
      const message = getApiErrorMessage(requestError);
      if (code === 'CURRENT_PASSWORD_INVALID') setErrors({ currentPassword: message });
      else if (code === 'EMAIL_ALREADY_EXISTS') setErrors({ email: message });
      else notify.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <View style={{ gap: 14 }}>
        <TextField autoComplete="name" error={errors.name} label="Nome" maxLength={FIELD_LIMITS.userName} onChangeText={setName} value={name} />
        <TextField
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
          keyboardType="email-address"
          label="E-mail"
          maxLength={FIELD_LIMITS.email}
          onChangeText={setEmail}
          value={email}
        />
        {emailChanged && (
          <TextField
            autoComplete="current-password"
            error={errors.currentPassword}
            help="Necessária para trocar o e-mail."
            label="Senha atual"
            onChangeText={setCurrentPassword}
            password
            value={currentPassword}
          />
        )}
        <Button disabled={!dirty} label="Salvar alterações" loading={saving} onPress={() => void submit()} />
      </View>
    </Card>
  );
}
