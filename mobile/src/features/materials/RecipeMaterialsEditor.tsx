import { Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { RecipeMaterial } from '@web/types/material';

import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { MoveButtons } from '../../components/ui/MoveButtons';
import { moveItem } from '../../components/ui/moveItem';
import { CreateOptionDialog } from '../../components/ui/CreateOptionDialog';
import { runAfterModalClose } from '../../components/ui/modalTiming';
import { useAsync } from '../../hooks/useAsync';
import { createMaterial, listMaterials } from '../../services/materialsApi';
import { notify } from '../../services/notify';
import { FIELD_LIMITS } from '@shared/limits';
import { useTheme } from '../../theme/useTheme';
import { MaterialSheet, type MaterialFormValues } from './MaterialSheet';

const emptyForm: MaterialFormValues = { materialId: '', quantity: '', notes: '' };

interface Props {
  items: RecipeMaterial[];
  onChange: (items: RecipeMaterial[]) => void;
}

export function RecipeMaterialsEditor({ items, onChange }: Props) {
  const { colors } = useTheme();
  const { data: catalog = [], error: loadError, loading, setData: setCatalog } = useAsync(listMaterials, 'materials');
  const [target, setTarget] = useState<number | 'new' | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RecipeMaterial | null>(null);

  const editingItem = typeof target === 'number' ? items.find((item) => item.id === target) : undefined;
  const available = catalog.filter((material) => !items.some(({ id }) => id === material.id));

  function openSheet(item?: RecipeMaterial) {
    setForm(item ? { materialId: String(item.id), quantity: item.quantity?.toString() ?? '', notes: item.notes ?? '' } : emptyForm);
    setTarget(item?.id ?? 'new');
    setSheetOpen(true);
  }

  function save(saved: RecipeMaterial) {
    onChange(editingItem ? items.map((item) => (item.id === saved.id ? saved : item)) : [...items, saved]);
    setSheetOpen(false);
    setTarget(null);
  }

  async function addToCatalog(name: string) {
    const material = await createMaterial(name);
    setCatalog((current = []) => [...current, material]);
    setForm((current) => ({ ...current, materialId: String(material.id) }));
    notify.success('Material cadastrado.');
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.heading}>
        <View style={{ flex: 1 }}>
          <AppText variant="heading">Materiais</AppText>
          <AppText variant="muted">{items.length === 0 ? 'Use o botão para montar a lista.' : `${items.length} ${items.length === 1 ? 'item' : 'itens'}`}</AppText>
        </View>
        <Pressable
          accessibilityLabel="Adicionar material"
          accessibilityRole="button"
          disabled={loading || Boolean(loadError)}
          onPress={() => openSheet()}
          style={[styles.add, { backgroundColor: colors.bgPrimary, opacity: loading || loadError ? 0.5 : 1 }]}
        >
          <Plus color={colors.textOnPrimary} size={22} />
        </Pressable>
      </View>
      {loadError !== '' && <AppText accessibilityRole="alert" variant="error">{loadError}</AppText>}

      {items.map((item, index) => (
        <View key={item.id} style={[styles.row, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
          <View style={{ flex: 1 }}>
            <AppText variant="label">{item.name}{item.quantity !== null ? `  x${item.quantity}` : ''}</AppText>
            {item.notes && <AppText style={{ fontSize: 13 }} variant="muted">{item.notes}</AppText>}
          </View>
          <MoveButtons count={items.length} index={index} label={item.name} onMove={(delta) => onChange(moveItem(items, index, delta))} />
          <Pressable accessibilityLabel={`Editar ${item.name}`} accessibilityRole="button" hitSlop={6} onPress={() => openSheet(item)} style={styles.icon}>
            <Pencil color={colors.textMuted} size={19} />
          </Pressable>
          <Pressable accessibilityLabel={`Remover ${item.name}`} accessibilityRole="button" hitSlop={6} onPress={() => setDeleteTarget(item)} style={styles.icon}>
            <Trash2 color={colors.textError} size={19} />
          </Pressable>
        </View>
      ))}
      {items.length > 0 && <Button label="Adicionar material" onPress={() => openSheet()} variant="secondary" />}

      <MaterialSheet
        available={available}
        catalogIsEmpty={catalog.length === 0}
        editing={editingItem}
        onChange={(changes) => setForm((current) => ({ ...current, ...changes }))}
        onClose={() => {
          setSheetOpen(false);
          setTarget(null);
        }}
        onRequestNew={() => {
          setSheetOpen(false);
          runAfterModalClose(() => setCreating(true));
        }}
        onSave={save}
        open={sheetOpen}
        values={form}
      />
      <CreateOptionDialog
        label="material"
        masculine
        maxLength={FIELD_LIMITS.materialName}
        onClose={() => {
          setCreating(false);
          runAfterModalClose(() => setSheetOpen(true));
        }}
        onSave={addToCatalog}
        open={creating}
      />
      <ConfirmDialog
        confirmLabel="Remover item"
        message={`“${deleteTarget?.name ?? 'Este item'}” sairá da lista desta receita quando você salvar.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onChange(items.filter(({ id }) => id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
        open={Boolean(deleteTarget)}
        title="Remover material?"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 12, borderRadius: 12, borderWidth: 1 },
  icon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
