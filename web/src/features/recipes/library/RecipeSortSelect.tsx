import { SelectControl } from '../../../components/ui/SelectControl'
import type { RecipeSort } from '../../../types/recipe'

const LABELS: Record<RecipeSort, string> = {
  recent: 'Mais recentes',
  oldest: 'Mais antigas',
  title_asc: 'Nome (A–Z)',
  title_desc: 'Nome (Z–A)',
  difficulty_asc: 'Iniciante primeiro',
  difficulty_desc: 'Avançado primeiro',
}

interface Props {
  favoritesOnly: boolean
  onChange: (value: string) => void
  value: RecipeSort | ''
}

export function RecipeSortSelect({ favoritesOnly, onChange, value }: Props) {
  const options = Object.entries(LABELS).map(([sort, label]) => ({ label, value: sort }))
  if (favoritesOnly) options.unshift({ label: 'Favoritadas recentemente', value: '' })

  return (
    <div className="results-sort">
      <label htmlFor="recipe-sort">Ordenar por</label>
      <SelectControl
        id="recipe-sort"
        onValueChange={onChange}
        options={options}
        placeholder={LABELS.recent}
        value={favoritesOnly ? value : value || 'recent'}
      />
    </div>
  )
}
