import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { BackLink } from '../components/ui/BackLink'
import { parseId } from '../domain/routeId'
import { RecipeContentEditor } from '../features/content/RecipeContentEditor'
import { RecipeMaterialsEditor } from '../features/materials/RecipeMaterialsEditor'
import { LeaveEditorGuard } from '../features/recipes/editor/LeaveEditorGuard'
import { RecipeForm } from '../features/recipes/editor/RecipeForm'
import { useRecipeEditorData } from '../features/recipes/editor/useRecipeEditorData'
import { materialsPayload, useRecipeSave } from '../features/recipes/editor/useRecipeSave'
import { useRecipeImage } from '../hooks/useRecipeImage'

export function RecipeEditorPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams()
  const recipeId = mode === 'edit' ? parseId(id) : null
  const data = useRecipeEditorData(mode, recipeId)
  const { saved, materials, content } = data
  const contentDirty = JSON.stringify(content) !== JSON.stringify(saved.content.content)
  const { save, saving, saveError, allowLeaveRef } = useRecipeSave(recipeId, data, contentDirty)
  const [formDirty, setFormDirty] = useState(false)
  const existingImage = useRecipeImage(recipeId)

  if (data.loading) {
    return (
      <section className="editor-page" aria-busy="true">
        <div className="editor-loading" role="status">
          <span />
          <span />
          <span />
          <p>Carregando formulário…</p>
        </div>
      </section>
    )
  }

  const dirty = formDirty
    || contentDirty
    || JSON.stringify(materialsPayload(materials)) !== JSON.stringify(materialsPayload(saved.materials))
  const canShowForm = !data.loadError && (mode === 'create' || saved.values)
  const cancelTo = mode === 'edit' ? `/recipes/${id}` : '/recipes'

  return (
    <section className="editor-page">
      <BackLink className="editor-back-link" fallback={cancelTo} fallbackLabel={mode === 'create' ? 'Voltar às receitas' : 'Voltar aos detalhes'}>
        <ArrowLeft aria-hidden="true" size={18} strokeWidth={2} />
      </BackLink>
      {data.loadError && <p className="error-message editor-alert" role="alert">{data.loadError}</p>}
      {saveError && <p className="error-message editor-alert" role="alert">{saveError}</p>}
      {canShowForm && (
        <>
          <div className="editor-body" inert={saving}>
            <RecipeForm
              cancelTo={cancelTo}
              categories={data.categories}
              existingImageUrl={existingImage.url ?? undefined}
              initialTagIds={saved.tagIds}
              initialValues={saved.values ?? undefined}
              isSubmitting={saving}
              onCreateCategory={data.addCategory}
              onCreateTag={data.addTag}
              onDirtyChange={setFormDirty}
              onSubmit={save}
              submitLabel={mode === 'create' ? 'Criar receita' : 'Salvar alterações'}
              tags={data.tags}
            />
            <div className="editor-recipe-resources">
              <RecipeMaterialsEditor items={materials} onChange={data.setMaterials} />
              <RecipeContentEditor content={content} onChange={data.setContent} />
            </div>
          </div>
          <LeaveEditorGuard allowRef={allowLeaveRef} dirty={dirty} />
        </>
      )}
    </section>
  )
}
