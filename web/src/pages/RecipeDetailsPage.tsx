import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { BackLink } from '../components/ui/BackLink'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { parseId } from '../domain/routeId'
import { RecipeContentSection } from '../features/content/RecipeContentSection'
import { RecipeMaterialsSection } from '../features/materials/RecipeMaterialsSection'
import { RecipeExecutionActions } from '../features/recipes/details/RecipeExecutionActions'
import { RecipeHero } from '../features/recipes/details/RecipeHero'
import { RecipeLoading, RecipeUnavailable } from '../features/recipes/details/RecipeStatus'
import { useRecipeDetails } from '../features/recipes/details/useRecipeDetails'
import { useRouteSuccessToast } from '../hooks/useRouteSuccessToast'
import { getApiErrorMessage } from '../services/apiClient'
import { deleteRecipe } from '../services/recipesApi'

export function RecipeDetailsPage() {
  const { id } = useParams()
  return <RecipeDetails id={id} key={id} />
}

function RecipeDetails({ id }: { id: string | undefined }) {
  const navigate = useNavigate()
  const recipeId = parseId(id)
  const { recipe, tags, error, loading } = useRecipeDetails(recipeId)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  useRouteSuccessToast()

  async function deleteCurrentRecipe() {
    if (!recipe) return
    try {
      await deleteRecipe(recipe.id)
      navigate('/recipes', {
        replace: true,
        state: { success: 'Receita movida para a lixeira.' },
      })
    } catch (requestError) {
      toast.error(getApiErrorMessage(requestError))
      throw requestError
    }
  }

  if (recipeId === null) {
    return <RecipeUnavailable message="O endereço informado não corresponde a uma receita válida." title="Receita inválida" />
  }
  if (loading) return <RecipeLoading />
  if (error || !recipe) {
    return <RecipeUnavailable message={error || 'Receita não encontrada.'} title="Não foi possível abrir a receita" />
  }

  return (
    <article className="recipe-details">
      <div className="details-topbar">
        <BackLink className="editor-back-link" fallback="/recipes" fallbackLabel="Voltar às receitas">
          <ArrowLeft aria-hidden="true" size={18} strokeWidth={2} />
        </BackLink>

        <div className="details-owner-actions" aria-label="Ações da receita">
          <Link aria-label="Editar receita" className="details-header-action" title="Editar receita" state={{ fromDetails: true }} to={`/recipes/${recipe.id}/edit`}>
            <Pencil aria-hidden="true" size={19} />
          </Link>
          <button aria-label="Mover para a lixeira" className="details-header-action danger" onClick={() => setDeleteDialogOpen(true)} title="Mover para a lixeira" type="button">
            <Trash2 aria-hidden="true" size={19} />
          </button>
        </div>
      </div>

      <RecipeHero recipe={recipe} tags={tags} />
      <RecipeExecutionActions recipeId={recipe.id} />
      <RecipeMaterialsSection recipeId={recipe.id} />
      <RecipeContentSection recipeId={recipe.id} />

      <ConfirmDialog
        confirmLabel="Mover para a lixeira"
        description={`“${recipe.title}” sairá da sua biblioteca. Você pode restaurá-la em Configurações, na aba Lixeira.`}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={deleteCurrentRecipe}
        open={deleteDialogOpen}
        pendingLabel="Movendo…"
        title="Mover para a lixeira?"
      />
    </article>
  )
}
