import { useAsync } from '../../hooks/useAsync'
import { listRecipeMaterials } from '../../services/materialsApi'
import { MaterialList } from './MaterialList'
import { MaterialsFrame } from './MaterialsFrame'

export function RecipeMaterialsSection({ recipeId }: { recipeId: number }) {
  const { data: items = [], error, loading } = useAsync(
    (signal) => listRecipeMaterials(recipeId, signal),
    recipeId,
  )

  return (
    <MaterialsFrame
      count={items.length}
      emptyHint={!loading && !error && items.length === 0 ? 'Edite a receita para montar a lista de materiais.' : undefined}
    >
      {loading && <div className="details-section-loading" role="status">Carregando materiais…</div>}
      {error && <p className="error-message details-inline-alert" role="alert">{error}</p>}
      <MaterialList items={items} />
    </MaterialsFrame>
  )
}
