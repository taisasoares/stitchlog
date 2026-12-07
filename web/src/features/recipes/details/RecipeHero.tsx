import { CalendarDays, FolderOpen } from 'lucide-react'
import { useAuth } from '../../../auth/useAuth'
import { formatLongDate } from '../../../domain/format'
import { useFavorites } from '../../../hooks/useFavorites'
import type { Recipe } from '../../../types/recipe'
import type { Tag } from '../../../types/tag'
import { DifficultyBars } from '../DifficultyBars'
import { FavoriteButton } from '../FavoriteButton'
import { RecipeCover } from '../RecipeCover'

export function RecipeHero({ recipe, tags }: { recipe: Recipe; tags: Tag[] }) {
  const { user } = useAuth()
  const favorites = useFavorites(user?.id)

  return (
    <header className="recipe-details-hero">
      <div className="recipe-details-cover">
        <FavoriteButton
          className="details-favorite details-cover-favorite"
          disabled={favorites.disabled(recipe.id)}
          isFavorite={favorites.ids.has(recipe.id)}
          onToggle={() => void favorites.toggle(recipe.id)}
          size={22}
          title={recipe.title}
        />
        <RecipeCover alt={`Capa da receita ${recipe.title}`} recipeId={recipe.id} />
      </div>

      <div className="recipe-details-summary">
        <div className="details-title-row">
          <h1>{recipe.title}</h1>
        </div>

        <div className="details-meta" aria-label="Informações da receita">
          <span><FolderOpen aria-hidden="true" size={18} />Categoria: {recipe.category ?? 'Sem categoria'}</span>
          <span>
            <DifficultyBars level={recipe.difficulty} />
            <span className="visually-hidden">Dificuldade: </span>
            {recipe.difficulty}
          </span>
          <span><CalendarDays aria-hidden="true" size={18} />{formatLongDate(recipe.created_at)}</span>
        </div>

        {tags.length > 0 && (
          <ul className="details-tags" aria-label="Tags da receita">
            {tags.map((tag) => <li key={tag.id}>{tag.name}</li>)}
          </ul>
        )}

        <div className="details-description">
          <h2>Sobre a receita</h2>
          <p>{recipe.description || 'Esta receita ainda não possui descrição.'}</p>
        </div>
      </div>
    </header>
  )
}
