import { useState } from 'react';

import { AppText } from './AppText';
import { Button } from './Button';
import { ModalSheet } from './ConfirmDialog';
import { TextField } from './TextField';
import { getApiErrorMessage } from '../../services/apiClient';

interface Props {
  open: boolean;
  label: string;
  masculine: boolean;
  maxLength: number;
  initialName?: string;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
}

export function CreateOptionDialog({ open, ...form }: Props) {
  return <ModalSheet onRequestClose={form.onClose} open={open}>{open && <NameForm {...form} />}</ModalSheet>;
}

function NameForm({ label, masculine, maxLength, initialName, onClose, onSave }: Omit<Props, 'open'>) {
  const [name, setName] = useState(initialName ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const renaming = initialName !== undefined;

  async function submit() {
    const normalized = name.trim();
    if (!normalized) {
      setError(`Informe o nome ${masculine ? 'do' : 'da'} ${label}.`);
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(normalized);
      onClose();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError));
      setSaving(false);
    }
  }

  return (
    <>
      <AppText variant="heading">{renaming ? `Renomear ${label}` : `Adicionar ${masculine ? 'novo' : 'nova'} ${label}`}</AppText>
      <AppText variant="muted">
        {renaming ? 'O novo nome aparece em todas as receitas.' : `${masculine ? 'Ele' : 'Ela'} ficará disponível nas suas receitas.`}
      </AppText>
      <TextField
        autoCapitalize="sentences"
        autoFocus
        error={error}
        label="Nome"
        maxLength={maxLength}
        onChangeText={(value) => {
          setName(value);
          setError('');
        }}
        onSubmitEditing={() => void submit()}
        returnKeyType="done"
        value={name}
      />
      <Button disabled={saving} label="Cancelar" onPress={onClose} variant="secondary" />
      <Button label={renaming ? 'Salvar' : `Adicionar ${label}`} loading={saving} onPress={() => void submit()} />
    </>
  );
}
