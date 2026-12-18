import { CalendarDays, FolderOpen } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { formatLongDate } from '@web/domain/format';
import type { Recipe } from '@web/types/recipe';
import type { Tag } from '@web/types/tag';

import { useAuth } from '../../../auth/useAuth';
import { AppText } from '../../../components/ui/AppText';
import { Chip } from '../../../components/ui/Chip';
import { useFavorites } from '../../../hooks/useFavorites';
import { useReloadOnFocus } from '../../../hooks/useReloadOnFocus';
import { radius, spacing } from '../../../theme/tokens';
import { useTheme } from '../../../theme/useTheme';
import { DifficultyMeter } from '../DifficultyBars';
import { FavoriteButton } from '../FavoriteButton';
import { RecipeCover } from '../RecipeCover';

export function RecipeHero({ recipe, tags }: { recipe: Recipe; tags: Tag[] }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const favorites = useFavorites(user?.id);
  useReloadOnFocus(favorites.reload);

  return (
    <View style={styles.hero}>
      <View>
        <RecipeCover alt={`Capa da receita ${recipe.title}`} recipeId={recipe.id} style={styles.cover} />
        <View style={styles.favorite}>
          <FavoriteButton
            disabled={favorites.disabled(recipe.id)}
            isFavorite={favorites.ids.has(recipe.id)}
            onToggle={() => void favorites.toggle(recipe.id)}
            title={recipe.title}
          />
        </View>
      </View>
      <AppText accessibilityRole="header" variant="title">{recipe.title}</AppText>
      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <FolderOpen color={colors.textMuted} size={18} />
          <AppText variant="muted">Categoria: {recipe.category ?? 'Sem categoria'}</AppText>
        </View>
        <DifficultyMeter level={recipe.difficulty} />
        <View style={styles.metaItem}>
          <CalendarDays color={colors.textMuted} size={18} />
          <AppText variant="muted">{formatLongDate(recipe.created_at)}</AppText>
        </View>
      </View>
      {tags.length > 0 && (
        <View accessibilityLabel="Tags da receita" style={styles.tags}>
          {tags.map((tag) => <Chip key={tag.id} label={tag.name} selected />)}
        </View>
      )}
      <View style={{ gap: 4 }}>
        <AppText variant="heading">Sobre a receita</AppText>
        <AppText variant="muted">{recipe.description || 'Esta receita ainda não possui descrição.'}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.md },
  cover: { height: 240, borderRadius: radius.lg },
  favorite: { position: 'absolute', top: spacing.md, right: spacing.md },
  meta: { gap: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
