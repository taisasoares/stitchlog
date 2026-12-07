import { Heart, Search, X } from 'lucide-react'
import { SelectControl } from '../../../components/ui/SelectControl'
import { plural } from '../../../domain/format'
import type { Category } from '../../../types/category'
import { RECIPE_DIFFICULTIES } from '../../../types/recipe'
import type { Tag } from '../../../types/tag'

export type RecipeFilterKey = 'search' | 'categoryId' | 'difficulty' | 'tagId' | 'favorites'

export interface ActiveRecipeFilter {
  key: RecipeFilterKey
  label: string
  removeLabel: string
}

interface RecipeFiltersBarProps {
  activeFilters: ActiveRecipeFilter[]
  categories: Category[]
  onChange: (key: RecipeFilterKey, value: string) => void
  onClear: () => void
  tags: Tag[]
  values: {
    categoryId: string
    difficulty: string
    favoritesOnly: boolean
    search: string
    tagId: string
  }
}

export function RecipeFiltersBar(props: RecipeFiltersBarProps) {
  const { activeFilters, categories, onChange, onClear, tags, values } = props
  const { categoryId, difficulty, favoritesOnly, search, tagId } = values
  const activeCount = plural(activeFilters.length, 'filtro ativo', 'filtros ativos')

  return (
    <section className="recipe-filters" aria-labelledby="recipe-filters-title">
      <div className="filters-heading">
        <div>
          <p className="filters-kicker">Encontre seu próximo projeto</p>
          <h2 id="recipe-filters-title">Filtrar receitas</h2>
        </div>
        <button
          aria-pressed={favoritesOnly}
          className="favorites-filter"
          onClick={() => onChange('favorites', favoritesOnly ? '' : 'true')}
          type="button"
        >
          <span>Somente favoritas</span>
          <Heart
            aria-hidden="true"
            className="favorites-filter-icon"
            fill={favoritesOnly ? 'currentColor' : 'none'}
            size={19}
            strokeWidth={2}
          />
        </button>
      </div>

      <div className="filters-grid">
        <div className="filter-field filter-search">
          <label htmlFor="recipe-search">Pesquisar por nome</label>
          <div className="search-input-wrap">
            <Search aria-hidden="true" size={20} strokeWidth={2} />
            <input
              id="recipe-search"
              onChange={(event) => onChange('search', event.target.value)}
              placeholder="Ex.: amigurumi"
              type="search"
              value={search}
            />
          </div>
        </div>
        <div className="filter-field">
          <label htmlFor="category-filter">Categoria</label>
          <SelectControl
            id="category-filter"
            onValueChange={(value) => onChange('categoryId', value)}
            options={[
              { label: 'Todas as categorias', value: '' },
              ...categories.map((category) => ({ label: category.name, value: String(category.id) })),
            ]}
            placeholder="Todas as categorias"
            value={categoryId}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="difficulty-filter">Dificuldade</label>
          <SelectControl
            id="difficulty-filter"
            onValueChange={(value) => onChange('difficulty', value)}
            options={[
              { label: 'Todas as dificuldades', value: '' },
              ...RECIPE_DIFFICULTIES.map((value) => ({ label: value, value })),
            ]}
            placeholder="Todas as dificuldades"
            value={difficulty}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="tag-filter">Tag</label>
          <SelectControl
            id="tag-filter"
            onValueChange={(value) => onChange('tagId', value)}
            options={[
              { label: 'Todas as tags', value: '' },
              ...tags.map((tag) => ({ label: tag.name, value: String(tag.id) })),
            ]}
            placeholder="Todas as tags"
            value={tagId}
          />
        </div>
      </div>

      {activeFilters.length > 0 && (
        <div className="filters-footer">
          <div className="active-filters" aria-label={activeCount}>
            <span className="active-filters-count">{activeCount}</span>
            <ul>
              {activeFilters.map((filter) => (
                <li key={filter.key}>
                  <button aria-label={filter.removeLabel} onClick={() => onChange(filter.key, '')} type="button">
                    {filter.label}<span aria-hidden="true"><X size={14} strokeWidth={2} /></span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button className="clear-filters" onClick={onClear} type="button">Limpar todos</button>
        </div>
      )}
    </section>
  )
}
