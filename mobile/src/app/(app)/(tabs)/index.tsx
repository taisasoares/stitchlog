import { router } from 'expo-router';
import { Heart, Plus, Search } from 'lucide-react-native';
import { useCallback, useEffect } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { plural } from '@web/domain/format';
import { RECIPE_DIFFICULTIES, RECIPE_SORTS, type RecipeSort } from '@web/types/recipe';

import { AppText } from '../../../components/ui/AppText';
import { Button } from '../../../components/ui/Button';
import { Chip } from '../../../components/ui/Chip';
import { ErrorState } from '../../../components/ui/ErrorState';
import { SelectField } from '../../../components/ui/SelectField';
import { Spinner } from '../../../components/ui/Spinner';
import { useAuth } from '../../../auth/useAuth';
import { RecipeCard } from '../../../features/recipes/library/RecipeCard';
import { useRecipeFilters } from '../../../features/recipes/library/useRecipeFilters';
import { useAsync } from '../../../hooks/useAsync';
import { useFavorites } from '../../../hooks/useFavorites';
import { useInfiniteList } from '../../../hooks/useInfiniteList';
import { useReloadOnFocus } from '../../../hooks/useReloadOnFocus';
import { listCategories } from '../../../services/categoriesApi';
import { notify } from '../../../services/notify';
import { listRecipes } from '../../../services/recipesApi';
import { listTags } from '../../../services/tagsApi';
import { fonts, radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';

const SORT_LABELS: Record<RecipeSort, string> = {
  recent: 'Mais recentes',
  oldest: 'Mais antigas',
  title_asc: 'Nome (A–Z)',
  title_desc: 'Nome (Z–A)',
  difficulty_asc: 'Iniciante primeiro',
  difficulty_desc: 'Avançado primeiro',
};

export default function RecipesTab() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const options = useAsync((signal) => Promise.all([listCategories(signal), listTags(signal)]), 'filter-options');
  const categories = options.data?.[0] ?? [];
  const tags = options.data?.[1] ?? [];
  const filters = useRecipeFilters(categories, tags);
  const favorites = useFavorites(user?.id);
  const list = useInfiniteList(JSON.stringify(filters.query), (page, signal) => listRecipes({ ...filters.query, ...page }, signal), {
    typing: Boolean(filters.query.search),
  });

  useEffect(() => {
    if (options.error) notify.error(options.error);
  }, [options.error]);

  const reloadAll = useCallback(() => {
    list.reload();
    favorites.reload();
    options.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.reload, favorites.reload, options.reload]);
  useReloadOnFocus(reloadAll);

  const { favoritesOnly, sort } = filters.values;
  const hasFilters = filters.active.length > 0;
  const ready = !list.loading && !list.error;

  async function toggleFavorite(recipeId: number) {
    if ((await favorites.toggle(recipeId)) && favoritesOnly) list.remove(recipeId);
  }

  const sortOptions = [
    ...(favoritesOnly ? [{ label: 'Favoritadas recentemente', value: '' }] : []),
    ...RECIPE_SORTS.map((value) => ({ label: SORT_LABELS[value], value })),
  ];

  const header = (
    <View style={styles.header}>
      <AppText variant="eyebrow">Sua biblioteca</AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AppText variant="title">Receitas</AppText>
        <Pressable
          accessibilityLabel="Nova receita"
          accessibilityRole="button"
          onPress={() => router.push('/recipes/new')}
          style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgPrimary }}
        >
          <Plus color={colors.textOnPrimary} size={24} />
        </Pressable>
      </View>

      <View style={[styles.search, { backgroundColor: colors.bgField, borderColor: colors.border }]}>
        <Search color={colors.textMuted} size={20} />
        <TextInput
          accessibilityLabel="Pesquisar por nome"
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
          onChangeText={(value) => filters.update('search', value)}
          placeholder="Ex.: amigurumi"
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          style={[styles.searchInput, { color: colors.text }]}
          value={filters.values.search}
        />
      </View>

      <ScrollView contentContainerStyle={styles.filterRow} horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}>
        <Chip
          label="Somente favoritas"
          onPress={() => filters.update('favorites', favoritesOnly ? '' : 'true')}
          selected={favoritesOnly}
        />
        <SelectField
          label="Categoria"
          onChange={(value) => filters.update('categoryId', value)}
          options={[{ label: 'Todas as categorias', value: '' }, ...categories.map((category) => ({ label: category.name, value: String(category.id) }))]}
          value={filters.values.categoryId}
        />
        <SelectField
          label="Dificuldade"
          onChange={(value) => filters.update('difficulty', value)}
          options={[{ label: 'Todas as dificuldades', value: '' }, ...RECIPE_DIFFICULTIES.map((value) => ({ label: value, value }))]}
          value={filters.values.difficulty}
        />
        <SelectField
          label="Tag"
          onChange={(value) => filters.update('tagId', value)}
          options={[{ label: 'Todas as tags', value: '' }, ...tags.map((tag) => ({ label: tag.name, value: String(tag.id) }))]}
          value={filters.values.tagId}
        />
        <SelectField
          label="Ordenar por"
          onChange={(value) => filters.update('sort', value)}
          options={sortOptions}
          placeholder={favoritesOnly ? 'Ordenar: favoritadas' : 'Ordenar: mais recentes'}
          value={sort}
        />
      </ScrollView>

      {hasFilters && (
        <View style={styles.active}>
          <AppText variant="muted">{plural(filters.active.length, 'filtro ativo', 'filtros ativos')}</AppText>
          <View style={styles.chips}>
            {filters.active.map((filter) => (
              <Chip key={filter.key} label={filter.label} onRemove={() => filters.update(filter.key, '')} removeLabel={`Remover filtro: ${filter.label}`} />
            ))}
          </View>
          <Button label="Limpar todos" onPress={filters.clear} variant="link" />
        </View>
      )}

      {ready && (
        <AppText accessibilityLiveRegion="polite" variant="muted">
          <AppText variant="label">{list.total}</AppText> {list.total === 1 ? 'receita encontrada' : 'receitas encontradas'}
          {hasFilters && ' para sua seleção'}
        </AppText>
      )}
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.bgPage, paddingTop: insets.top }]}>
      <FlatList
        ItemSeparatorComponent={() => <View style={{ height: spacing.lg }} />}
        ListEmptyComponent={
          list.loading ? (
            <Spinner />
          ) : list.error ? (
            <ErrorState message={list.error} onRetry={list.refresh} />
          ) : (
            <View style={styles.empty}>
              <Heart color={colors.textMuted} size={32} />
              <AppText style={{ textAlign: 'center' }} variant="heading">
                {hasFilters ? 'Nenhuma receita por aqui ainda' : 'Sua biblioteca está pronta para começar'}
              </AppText>
              <AppText style={{ textAlign: 'center' }} variant="muted">
                {hasFilters
                  ? 'Tente remover um dos filtros ou limpar sua seleção para descobrir outras receitas.'
                  : 'Toque em + para criar sua primeira receita.'}
              </AppText>
              {hasFilters && <Button label="Limpar filtros" onPress={filters.clear} variant="secondary" />}
            </View>
          )
        }
        ListFooterComponent={
          list.loadingMore ? (
            <Spinner />
          ) : list.moreError ? (
            <ErrorState message={list.moreError} onRetry={() => void list.loadMore()} />
          ) : undefined
        }
        ListHeaderComponent={header}
        contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl }]}
        data={ready ? list.items : []}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(recipe) => String(recipe.id)}
        onEndReached={() => void list.loadMore()}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl onRefresh={list.refresh} refreshing={list.refreshing} tintColor={colors.bgPrimary} />}
        renderItem={({ item }) => (
          <RecipeCard
            favoriteDisabled={favorites.disabled(item.id)}
            isFavorite={favorites.ids.has(item.id)}
            onToggleFavorite={() => void toggleFavorite(item.id)}
            recipe={item}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: spacing.lg },
  header: { gap: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.lg },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1 },
  searchInput: { flex: 1, minHeight: 48, fontSize: 16, fontFamily: fonts.regular },
  filterRow: { gap: 8, paddingRight: spacing.lg },
  active: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  empty: { alignItems: 'stretch', gap: 8, padding: spacing.xl },
});
