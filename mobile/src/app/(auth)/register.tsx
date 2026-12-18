import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { FIELD_LIMITS } from '@shared/limits';
import { confirmationError, PASSWORD_HELP, passwordRuleError } from '@web/domain/password';

import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { useAuth } from '../../auth/useAuth';
import { getApiErrorMessage } from '../../services/apiClient';
import { registerAccount } from '../../services/authApi';
import { notify } from '../../services/notify';

const emptyForm = { name: '', email: '', password: '', confirmation: '' };

export default function RegisterScreen() {
  const { login } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field: keyof typeof emptyForm) => (value: string) => setForm((current) => ({ ...current, [field]: value }));

  async function submit() {
    const name = form.name.trim();
    const email = form.email.trim();
    const validationError = name
      ? passwordRuleError(form.password) || confirmationError(form.password, form.confirmation)
      : 'Informe seu nome.';
    setError(validationError);
    if (validationError) return;

    setSubmitting(true);
    try {
      await registerAccount({ name, email, password: form.password });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      setSubmitting(false);
      return;
    }
    try {
      await login({ email, password: form.password });
      notify.success('Conta criada. Sua biblioteca está pronta.');
    } catch {
      notify.warning('Conta criada. Entre com seu e-mail e senha.');
      setSubmitting(false);
    }
  }

  return (
    <Screen contentStyle={{ justifyContent: 'center' }}>
      <Card>
        <AppText variant="eyebrow">Nova conta</AppText>
        <AppText variant="title">Crie sua biblioteca</AppText>
        <AppText variant="muted">Suas receitas, materiais e execuções ficam visíveis somente para você.</AppText>
        <View style={{ gap: 14, marginTop: 8 }}>
          <TextField autoComplete="name" label="Nome" maxLength={FIELD_LIMITS.userName} onChangeText={update('name')} value={form.name} />
          <TextField
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            label="E-mail"
            maxLength={FIELD_LIMITS.email}
            onChangeText={update('email')}
            value={form.email}
          />
          <TextField autoComplete="new-password" help={PASSWORD_HELP} label="Senha" onChangeText={update('password')} password value={form.password} />
          <TextField autoComplete="new-password" label="Confirmar senha" onChangeText={update('confirmation')} password value={form.confirmation} />
          {error !== '' && <AppText variant="error" accessibilityRole="alert">{error}</AppText>}
          <Button label="Criar conta" loading={submitting} onPress={submit} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4, alignItems: 'center' }}>
          <AppText variant="muted">Já tem conta?</AppText>
          <Link href="/login"><AppText variant="label" style={{ textDecorationLine: 'underline' }}>Entrar</AppText></Link>
        </View>
      </Card>
    </Screen>
  );
}
