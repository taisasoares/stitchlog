import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Recipe } from '@web/types/recipe';

import { AppText } from '../../../components/ui/AppText';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';
import { DifficultyMeter } from '../DifficultyBars';
import { FavoriteButton } from '../FavoriteButton';
import { RecipeCover } from '../RecipeCover';

interface Props {
  favoriteDisabled: boolean;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  recipe: Recipe;
}

export function RecipeCard({ favoriteDisabled, isFavorite, onToggleFavorite, recipe }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderCard }]}>
      <Pressable accessibilityHint="Abre os detalhes da receita" accessibilityRole="button" onPress={() => router.push(`/recipes/${recipe.id}`)}>
        <View>
          <RecipeCover alt={`Capa da receita ${recipe.title}`} recipeId={recipe.id} style={styles.cover} />
          <View style={[styles.category, { backgroundColor: colors.bgOverlay }]}>
            <AppText style={{ fontSize: 13 }} variant="label">{recipe.category ?? 'Sem categoria'}</AppText>
          </View>
        </View>
        <View style={styles.content}>
          <DifficultyMeter level={recipe.difficulty} />
          <AppText numberOfLines={2} variant="heading">{recipe.title}</AppText>
          <AppText numberOfLines={3} variant="muted">{recipe.description || 'Uma receita esperando para ganhar forma nas suas mãos.'}</AppText>
        </View>
      </Pressable>
      <View style={styles.favorite}>
        <FavoriteButton disabled={favoriteDisabled} isFavorite={isFavorite} onToggle={onToggleFavorite} title={recipe.title} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  cover: { height: 180 },
  category: { position: 'absolute', left: spacing.md, bottom: spacing.md, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  content: { gap: 6, padding: spacing.lg },
  favorite: { position: 'absolute', top: spacing.md, right: spacing.md },
});
