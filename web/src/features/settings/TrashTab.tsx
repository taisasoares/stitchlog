import { RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'react-toastify'
import { formatLongDate } from '../../domain/format'
import { useAsync } from '../../hooks/useAsync'
import { getApiErrorMessage } from '../../services/apiClient'
import {
  deleteRecipeForever,
  listTrashedRecipes,
  restoreRecipe,
} from '../../services/trashApi'
import type { TrashedRecipe } from '../../types/recipe'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SettingsCard } from './SettingsCard'

export function TrashTab() {
  const { data: recipes = [], error, loading, setData: setRecipes } = useAsync(listTrashedRecipes, 'trash')
  const [restoringId, setRestoringId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TrashedRecipe | null>(null)

  function removeFromList(recipeId: number) {
    setRecipes((current = []) => current.filter(({ id }) => id !== recipeId))
  }

  async function restore(recipe: TrashedRecipe) {
    setRestoringId(recipe.id)
    try {
      await restoreRecipe(recipe.id)
      removeFromList(recipe.id)
      toast.success('Receita restaurada para sua biblioteca.')
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError))
    } finally {
      setRestoringId(null)
    }
  }

  async function deleteForever() {
    if (!deleteTarget) return
    try {
      await deleteRecipeForever(deleteTarget.id)
      removeFromList(deleteTarget.id)
      toast.success('Receita excluída definitivamente.')
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError))
      throw requestError
    }
  }

  return (
    <SettingsCard
      className="trash-panel"
      description="Receitas ficam aqui até serem restauradas ou excluídas de vez."
      icon={Trash2}
      title="Lixeira"
    >
      {loading && <p className="catalog-status" role="status">Carregando…</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
      {!loading && !error && recipes.length === 0 && <p className="catalog-status"><strong>A lixeira está vazia.</strong></p>}

      {recipes.length > 0 && (
        <ul className="catalog-list">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <span>
                <strong>{recipe.title}</strong>
                <small>{recipe.category ?? 'Sem categoria'} · excluída em {formatLongDate(recipe.deleted_at)}</small>
              </span>
              <div className="resource-card-actions">
                <button
                  aria-label={`Restaurar ${recipe.title}`}
                  disabled={restoringId === recipe.id}
                  onClick={() => void restore(recipe)}
                  type="button"
                >
                  <RotateCcw aria-hidden="true" size={18} />Restaurar
                </button>
                <button
                  aria-label={`Excluir ${recipe.title} de vez`}
                  className="danger-text"
                  disabled={restoringId === recipe.id}
                  onClick={() => setDeleteTarget(recipe)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={18} />Excluir de vez
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        confirmLabel="Excluir de vez"
        description={`“${deleteTarget?.title ?? ''}” e todos os seus dados serão apagados. Não é possível desfazer.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteForever}
        open={Boolean(deleteTarget)}
        title="Excluir definitivamente?"
      />
    </SettingsCard>
  )
}
