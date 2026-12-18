import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Screen';
import { TextField } from '../../components/ui/TextField';
import { useAuth } from '../../auth/useAuth';
import { formatCountdown } from '@web/domain/loginBlock';
import { useLoginBlock } from '@web/hooks/useLoginBlock';
import { getApiErrorMessage, getRetryAfterSeconds } from '../../services/apiClient';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loginBlock = useLoginBlock(email, () => setError(''));

  async function submit() {
    if (loginBlock.blocked) return;
    setError('');
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      const retryAfter = getRetryAfterSeconds(requestError);
      if (retryAfter) loginBlock.start(email, retryAfter);
      setSubmitting(false);
    }
  }

  return (
    <Screen contentStyle={{ justifyContent: 'center' }}>
      <Card>
        <AppText variant="eyebrow">Área do usuário</AppText>
        <AppText variant="title">Entre no StitchLog</AppText>
        <AppText variant="muted">Acesse suas receitas, favoritos e execuções salvas.</AppText>
        <View style={{ gap: 14, marginTop: 8 }}>
          <TextField
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            label="E-mail"
            onChangeText={setEmail}
            value={email}
          />
          <TextField autoComplete="current-password" label="Senha" onChangeText={setPassword} password value={password} />
          {error !== '' && <AppText variant="error" accessibilityRole="alert">{error}</AppText>}
          <Button disabled={!email.trim() || !password || loginBlock.blocked} label={loginBlock.blocked ? `Tente novamente em ${formatCountdown(loginBlock.secondsLeft)}` : 'Entrar'} loading={submitting} onPress={submit} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 4, alignItems: 'center' }}>
          <AppText variant="muted">Ainda não tem conta?</AppText>
          <Link href="/register"><AppText variant="label" style={{ textDecorationLine: 'underline' }}>Criar conta</AppText></Link>
        </View>
      </Card>
    </Screen>
  );
}
