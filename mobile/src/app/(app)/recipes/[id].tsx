import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Pencil, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { parseId } from '@web/domain/routeId';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Spinner } from '../../../components/ui/Spinner';
import { RecipeContentSection } from '../../../features/content/RecipeContentSection';
import { RecipeMaterialsSection } from '../../../features/materials/RecipeMaterialsSection';
import { RecipeExecutionActions } from '../../../features/recipes/details/RecipeExecutionActions';
import { RecipeHero } from '../../../features/recipes/details/RecipeHero';
import { useRecipeDetails } from '../../../features/recipes/details/useRecipeDetails';
import { useReloadOnFocus } from '../../../hooks/useReloadOnFocus';
import { getApiErrorMessage } from '../../../services/apiClient';
import { notify } from '../../../services/notify';
import { deleteRecipe } from '../../../services/recipesApi';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';

export default function RecipeDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RecipeDetails id={id} key={id} />;
}

function RecipeDetails({ id }: { id: string | undefined }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const recipeId = parseId(id);
  const { recipe, tags, error, loading, reload } = useRecipeDetails(recipeId);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useReloadOnFocus(reload);

  async function moveToTrash() {
    if (!recipe) return;
    setDeleting(true);
    try {
      await deleteRecipe(recipe.id);
      setConfirming(false);
      router.back();
      notify.success('Receita movida para a lixeira.');
    } catch (requestError) {
      notify.error(getApiErrorMessage(requestError));
      setDeleting(false);
    }
  }

  const actions = recipe ? (
    <View style={styles.actions}>
      <Pressable
        accessibilityLabel="Editar receita"
        accessibilityRole="button"
        onPress={() => router.push(`/recipes/${recipe.id}/edit`)}
        style={({ pressed }) => [styles.actionButton, pressed && { backgroundColor: colors.bgChip }]}
      >
        <Pencil color={colors.text} size={22} />
      </Pressable>
      <Pressable
        accessibilityLabel="Mover para a lixeira"
        accessibilityRole="button"
        onPress={() => setConfirming(true)}
        style={({ pressed }) => [styles.actionButton, pressed && { backgroundColor: `${colors.textError}26` }]}
      >
        <Trash2 color={colors.textError} size={22} />
      </Pressable>
    </View>
  ) : null;

  if (recipeId === null) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
        <EmptyState actionLabel="Voltar às receitas" message="O endereço informado não corresponde a uma receita válida." onAction={() => router.back()} title="Receita inválida" />
      </View>
    );
  }
  if (loading) return <View style={[styles.fill, { backgroundColor: colors.bgPage }]}><Spinner /></View>;
  if (error || !recipe) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
        <EmptyState actionLabel="Voltar às receitas" message={error || 'Receita não encontrada.'} onAction={() => router.back()} title="Não foi possível abrir a receita" />
      </View>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.bgPage }]}>
      <Stack.Screen options={{ headerRight: () => actions }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <RecipeHero recipe={recipe} tags={tags} />
        <RecipeExecutionActions recipeId={recipe.id} />
        <RecipeMaterialsSection recipeId={recipe.id} />
        <RecipeContentSection recipeId={recipe.id} />
      </ScrollView>
      <ConfirmDialog
        busy={deleting}
        confirmLabel="Mover para a lixeira"
        message={`“${recipe.title}” sairá da sua biblioteca. Você poderá restaurá-la na lixeira, em Configurações.`}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void moveToTrash()}
        open={confirming}
        title="Mover para a lixeira?"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  content: { gap: spacing.xl, padding: spacing.lg },
});
