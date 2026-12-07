import { Link } from 'react-router-dom'
import type { Recipe } from '../../../types/recipe'
import { DifficultyBars } from '../DifficultyBars'
import { FavoriteButton } from '../FavoriteButton'
import { RecipeCover } from '../RecipeCover'

interface Props {
  favoriteDisabled: boolean
  isFavorite: boolean
  onToggleFavorite: () => void
  recipe: Recipe
}

export function RecipeCard({ favoriteDisabled, isFavorite, onToggleFavorite, recipe }: Props) {
  return (
    <article className="recipe-card">
      <div className="recipe-card-media">
        <RecipeCover recipeId={recipe.id} />
        <span className="recipe-category">{recipe.category ?? 'Sem categoria'}</span>
        <FavoriteButton
          className="favorite-button"
          disabled={favoriteDisabled}
          isFavorite={isFavorite}
          onToggle={onToggleFavorite}
          size={21}
          title={recipe.title}
        />
      </div>
      <div className="recipe-card-content">
        <span className="difficulty-meter">
          <DifficultyBars level={recipe.difficulty} />
          <span className="visually-hidden">Dificuldade: </span>
          {recipe.difficulty}
        </span>
        <h2><Link className="recipe-card-link" to={`/recipes/${recipe.id}`}>{recipe.title}</Link></h2>
        <p>{recipe.description || 'Uma receita esperando para ganhar forma nas suas mãos.'}</p>
      </div>
    </article>
  )
}
