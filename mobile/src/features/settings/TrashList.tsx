import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatLongDate } from '@web/domain/format';
import type { TrashedRecipe } from '@web/types/recipe';

import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ErrorState } from '../../components/ui/ErrorState';
import { Spinner } from '../../components/ui/Spinner';
import { useAsync } from '../../hooks/useAsync';
import { useReloadOnFocus } from '../../hooks/useReloadOnFocus';
import { getApiErrorMessage } from '../../services/apiClient';
import { notify } from '../../services/notify';
import { deleteRecipeForever, listTrashedRecipes, restoreRecipe } from '../../services/trashApi';
import { radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/useTheme';

export function TrashList() {
  const { colors } = useTheme();
  const { data: recipes = [], error, loading, setData: setRecipes, reload } = useAsync(listTrashedRecipes, 'trash');
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrashedRecipe | null>(null);
  useReloadOnFocus(reload);

  const removeFromList = (recipeId: number) => setRecipes((current = []) => current.filter(({ id }) => id !== recipeId));

  async function restore(recipe: TrashedRecipe) {
    setRestoringId(recipe.id);
    try {
      await restoreRecipe(recipe.id);
      removeFromList(recipe.id);
      notify.success('Receita restaurada para sua biblioteca.');
    } catch (requestError) {
      notify.error(getApiErrorMessage(requestError));
    } finally {
      setRestoringId(null);
    }
  }

  async function deleteForever() {
    if (!deleteTarget) return;
    try {
      await deleteRecipeForever(deleteTarget.id);
      removeFromList(deleteTarget.id);
      notify.success('Receita excluída definitivamente.');
    } catch (requestError) {
      notify.error(getApiErrorMessage(requestError));
      throw requestError;
    }
  }

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <View style={{ gap: spacing.md }}>
      <AppText variant="muted">Receitas ficam aqui até serem restauradas ou excluídas de vez.</AppText>
      {recipes.length === 0 && <AppText variant="label" style={{ textAlign: 'center', padding: spacing.xl }}>A lixeira está vazia.</AppText>}
      {recipes.map((recipe) => (
        <View key={recipe.id} style={[styles.item, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
          <View>
            <AppText variant="label">{recipe.title}</AppText>
            <AppText style={{ fontSize: 13 }} variant="muted">Excluída em {formatLongDate(recipe.deleted_at)}</AppText>
          </View>
          <View style={styles.actions}>
            <View style={{ flex: 1 }}>
              <Button disabled={restoringId === recipe.id} label="Restaurar" onPress={() => void restore(recipe)} variant="secondary" />
            </View>
            <View style={{ flex: 1 }}>
              <Button disabled={restoringId === recipe.id} label="Excluir de vez" onPress={() => setDeleteTarget(recipe)} variant="link" />
            </View>
          </View>
        </View>
      ))}

      <ConfirmDialog
        autoClose
        confirmLabel="Excluir de vez"
        message={`“${deleteTarget?.title ?? ''}” e todos os seus dados serão apagados. Não é possível desfazer.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteForever}
        open={Boolean(deleteTarget)}
        pendingLabel="Excluindo…"
        title="Excluir definitivamente?"
        tone="danger"
      />
    </View>
  );
}


const styles = StyleSheet.create({
  item: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
