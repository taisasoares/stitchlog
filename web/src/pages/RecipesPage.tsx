import { useEffect } from 'react'
import { PiYarn } from 'react-icons/pi'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../auth/useAuth'
import { InfiniteScroll } from '../components/ui/InfiniteScroll'
import { RecipeCard } from '../features/recipes/library/RecipeCard'
import { RecipeFiltersBar } from '../features/recipes/library/RecipeFiltersBar'
import { RecipeSortSelect } from '../features/recipes/library/RecipeSortSelect'
import { useRecipeFilters } from '../features/recipes/library/useRecipeFilters'
import { useAsync } from '../hooks/useAsync'
import { useFavorites } from '../hooks/useFavorites'
import { useInfiniteList } from '../hooks/useInfiniteList'
import { useRouteSuccessToast } from '../hooks/useRouteSuccessToast'
import { listCategories } from '../services/categoriesApi'
import { listRecipes } from '../services/recipesApi'
import { listTags } from '../services/tagsApi'

export function RecipesPage() {
  const { user } = useAuth()
  const options = useAsync(
    (signal) => Promise.all([listCategories(signal), listTags(signal)]),
    'filter-options',
  )
  const categories = options.data?.[0] ?? []
  const tags = options.data?.[1] ?? []
  const filters = useRecipeFilters(categories, tags)
  const favorites = useFavorites(user?.id)
  const list = useInfiniteList(
    JSON.stringify(filters.query),
    (page, signal) => listRecipes({ ...filters.query, ...page }, signal),
    { typing: Boolean(filters.query.search) },
  )
  useRouteSuccessToast()

  useEffect(() => {
    if (options.error) toast.error(options.error, { toastId: 'recipe-filter-options-error' })
  }, [options.error])

  const { favoritesOnly } = filters.values
  const hasFilters = filters.active.length > 0
  const { error, loading: waiting, total } = list
  const ready = !waiting && !error

  async function toggleFavorite(recipeId: number) {
    if (await favorites.toggle(recipeId) && favoritesOnly) list.remove(recipeId)
  }

  return (
    <section className="recipes-page">
      <div className="recipes-hero">
        <div>
          <p className="eyebrow">Sua biblioteca</p>
          <h1>Receitas para transformar fios em histórias.</h1>
          <p className="recipes-intro">Guarde suas receitas, encontre o nível ideal e retome os projetos que despertam sua criatividade.</p>
        </div>
        <Link className="primary-action" to="/recipes/new">Nova receita</Link>
        <span className="hero-stitch hero-stitch-one" aria-hidden="true" />
        <span className="hero-stitch hero-stitch-two" aria-hidden="true" />
      </div>

      <RecipeFiltersBar
        activeFilters={filters.active}
        categories={categories}
        onChange={filters.update}
        onClear={filters.clear}
        tags={tags}
        values={filters.values}
      />

      {error && <p className="error-message recipes-list-error" role="alert">{error}</p>}

      <div className="results-toolbar">
        <div>
          <span className="results-accent" aria-hidden="true" />
          <p className="results-count" role="status" aria-live="polite">
            {ready && (
              <>
                <strong>{total}</strong> {total === 1 ? 'receita encontrada' : 'receitas encontradas'}
                {hasFilters && ' para sua seleção'}
              </>
            )}
          </p>
        </div>
        <RecipeSortSelect
          favoritesOnly={favoritesOnly}
          onChange={(value) => filters.update('sort', value)}
          value={filters.sort}
        />
      </div>

      {waiting && (
        <div className="recipes-loading" role="status" aria-live="polite">
          <p>Carregando receitas…</p>
          <div className="recipe-grid" aria-hidden="true">
            {[0, 1, 2].map((item) => <div className="recipe-card-skeleton" key={item}><span /><span /><span /></div>)}
          </div>
        </div>
      )}

      {ready && total === 0 && (
        <div className="recipes-empty">
          <span className="empty-yarn-icon" aria-hidden="true"><PiYarn className="yarn-icon" /></span>
          <h2>{hasFilters ? 'Nenhuma receita por aqui ainda' : 'Sua biblioteca está pronta para começar'}</h2>
          <p>{hasFilters
            ? 'Tente remover um dos filtros ou limpar sua seleção para descobrir outras receitas.'
            : 'Crie sua primeira receita para vê-la neste espaço.'}</p>
          {hasFilters && <button className="secondary-button" onClick={filters.clear} type="button">Limpar filtros</button>}
        </div>
      )}

      {ready && total > 0 && (
        <>
          <div className="recipe-grid">
            {list.items.map((recipe) => (
              <RecipeCard
                favoriteDisabled={favorites.disabled(recipe.id)}
                isFavorite={favorites.ids.has(recipe.id)}
                key={recipe.id}
                onToggleFavorite={() => void toggleFavorite(recipe.id)}
                recipe={recipe}
              />
            ))}
          </div>
          <InfiniteScroll
            error={list.moreError}
            hasMore={list.hasMore}
            loading={list.loadingMore}
            onLoadMore={() => void list.loadMore()}
          />
        </>
      )}
    </section>
  )
}
