import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { FIELD_LIMITS, MAX_INTEGER } from '@shared/limits';
import { integerIn } from '@web/domain/number';
import type { Material, RecipeMaterial } from '@web/types/material';

import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { ModalSheet } from '../../components/ui/ConfirmDialog';
import { TextField } from '../../components/ui/TextField';
import { useTheme } from '../../theme/useTheme';

export interface MaterialFormValues {
  materialId: string;
  quantity: string;
  notes: string;
}

interface Props {
  open: boolean;
  editing?: RecipeMaterial;
  available: Material[];
  catalogIsEmpty: boolean;
  values: MaterialFormValues;
  onChange: (changes: Partial<MaterialFormValues>) => void;
  onClose: () => void;
  onRequestNew: () => void;
  onSave: (material: RecipeMaterial) => void;
}

const QUANTITY_LIMIT_TEXT = String(MAX_INTEGER).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function MaterialSheet({ open, editing, available, catalogIsEmpty, values, onChange, onClose, onRequestNew, onSave }: Props) {
  const { colors } = useTheme();
  const [errors, setErrors] = useState<{ material?: string; quantity?: string }>({});
  const options: Material[] = editing ? [editing] : available;

  function submit() {
    const quantity = values.quantity ? integerIn(values.quantity, 1, MAX_INTEGER) : null;
    const material = options.find(({ id }) => id === Number(values.materialId));
    const next = {
      material: material ? undefined : 'Selecione um material.',
      quantity: !values.quantity || quantity !== null ? undefined : `A quantidade deve ser um número inteiro de 1 a ${QUANTITY_LIMIT_TEXT}.`,
    };
    setErrors(next);
    if (!material || next.quantity) return;
    onSave({ id: material.id, name: material.name, position: 0, quantity, notes: values.notes.trim() || null });
  }

  function close() {
    setErrors({});
    onClose();
  }

  return (
    <ModalSheet onRequestClose={close} open={open}>
      <AppText variant="eyebrow">{editing ? 'Ajustar item' : 'Completar lista'}</AppText>
      <AppText variant="heading">{editing ? `Editar ${editing.name}` : 'Adicionar material'}</AppText>

      <View style={{ gap: 6 }}>
        <AppText variant="label">Item</AppText>
        {options.length === 0 ? (
          <AppText variant="muted">{catalogIsEmpty ? 'Cadastre um material para começar.' : 'Todos os itens já foram adicionados.'}</AppText>
        ) : (
          <ScrollView style={{ maxHeight: 168 }}>
            {options.map((option) => {
              const selected = String(option.id) === values.materialId;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled: Boolean(editing) }}
                  disabled={Boolean(editing)}
                  key={option.id}
                  onPress={() => {
                    onChange({ materialId: String(option.id) });
                    setErrors((current) => ({ ...current, material: undefined }));
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 }}
                >
                  <AppText style={{ flex: 1 }}>{option.name}</AppText>
                  {selected && <Check color={colors.bgPrimary} size={20} />}
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        {errors.material && <AppText accessibilityRole="alert" variant="error">{errors.material}</AppText>}
        {!editing && <Button label="Adicionar novo material" onPress={onRequestNew} variant="link" />}
      </View>

      <TextField
        error={errors.quantity}
        inputMode="numeric"
        keyboardType="number-pad"
        label="Quantidade"
        maxLength={String(MAX_INTEGER).length}
        onChangeText={(quantity) => onChange({ quantity })}
        placeholder="Ex.: 3"
        value={values.quantity}
      />
      <TextField label="Observações" maxLength={FIELD_LIMITS.materialNotes} onChangeText={(notes) => onChange({ notes })} placeholder="Ex.: vinho, fio fino" value={values.notes} />

      <Button label="Cancelar" onPress={close} variant="secondary" />
      <Button disabled={options.length === 0} label={editing ? 'Concluir edição' : 'Adicionar à lista'} onPress={submit} />
    </ModalSheet>
  );
}
