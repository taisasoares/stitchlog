import { GripVertical, Pencil, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import ReorderableList, { reorderItems, useReorderableDrag } from 'react-native-reorderable-list';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { CreateOptionDialog } from '../../../components/ui/CreateOptionDialog';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Spinner } from '../../../components/ui/Spinner';
import { spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';
import type { Catalog, CatalogItem } from './catalogs';
import type { CatalogState } from './useCatalog';

interface RowProps {
  item: CatalogItem;
  onEdit: () => void;
  onDelete: () => void;
}

function Row({ item, onEdit, onDelete }: RowProps) {
  const { colors } = useTheme();
  const drag = useReorderableDrag();
  return (
    <View style={[styles.row, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
      <Pressable accessibilityLabel={`Reordenar ${item.name}. Segure e arraste.`} accessibilityRole="button" hitSlop={8} onLongPress={drag} delayLongPress={120} style={styles.handle}>
        <GripVertical color={colors.textMuted} size={22} />
      </Pressable>
      <AppText numberOfLines={2} style={{ flex: 1 }}>{item.name}</AppText>
      <Pressable accessibilityLabel={`Renomear ${item.name}`} accessibilityRole="button" hitSlop={8} onPress={onEdit} style={styles.action}>
        <Pencil color={colors.textMuted} size={20} />
      </Pressable>
      <Pressable accessibilityLabel={`Excluir ${item.name}`} accessibilityRole="button" hitSlop={8} onPress={onDelete} style={styles.action}>
        <Trash2 color={colors.textError} size={20} />
      </Pressable>
    </View>
  );
}

interface Props {
  catalog: Catalog;
  state: CatalogState;
  header: React.ReactElement;
}

export function CatalogList({ catalog, state, header }: Props) {
  const { label, masculine, title } = catalog;
  const { error, items, loading, remove, reorder, save, reload } = state;
  const [editing, setEditing] = useState<CatalogItem | 'new' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CatalogItem | null>(null);
  const renameTarget = editing === 'new' ? null : editing;

  return (
    <>
      <ReorderableList
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        ListEmptyComponent={
          loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : (
            <AppText style={{ textAlign: 'center', padding: spacing.xl }} variant="muted">{catalog.emptyText}</AppText>
          )
        }
        ListHeaderComponent={
          <View style={styles.header}>
            {header}
            <AppText variant="muted">Segure a alça e arraste para definir a ordem em que {masculine ? 'os' : 'as'} {title.toLowerCase()} aparecem no app.</AppText>
            <Button label={`${masculine ? 'Novo' : 'Nova'} ${label}`} onPress={() => setEditing('new')} variant="secondary" />
          </View>
        }
        contentContainerStyle={styles.content}
        data={loading || error ? [] : items}
        keyExtractor={(item) => String(item.id)}
        onReorder={({ from, to }) => reorder(reorderItems(items, from, to))}
        renderItem={({ item }) => <Row item={item} onDelete={() => setDeleteTarget(item)} onEdit={() => setEditing(item)} />}
      />

      <CreateOptionDialog
        initialName={renameTarget?.name}
        label={label}
        masculine={masculine}
        maxLength={catalog.maxLength}
        onClose={() => setEditing(null)}
        onSave={(name) => save(name, renameTarget)}
        open={editing !== null}
      />
      <ConfirmDialog
        autoClose
        confirmLabel="Excluir"
        message={`“${deleteTarget?.name ?? ''}” será excluíd${masculine ? 'o' : 'a'}. ${catalog.deleteWarning}`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) await remove(deleteTarget.id);
        }}
        open={Boolean(deleteTarget)}
        pendingLabel="Excluindo…"
        title={`Excluir ${label}?`}
        tone="danger"
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { gap: spacing.md, paddingBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingRight: spacing.md, borderWidth: 1, borderRadius: 12 },
  handle: { paddingHorizontal: spacing.md, height: 56, justifyContent: 'center' },
  action: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
