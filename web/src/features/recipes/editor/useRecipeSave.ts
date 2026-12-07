import axios from 'axios'
import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { describeContentIssue, incompleteContent, type RecipeContent } from '../../../domain/recipeContent'
import { getApiErrorMessage } from '../../../services/apiClient'
import { getRecipeContent } from '../../../services/contentApi'
import { createRecipe, deleteRecipeImage, updateRecipe, uploadRecipeImage } from '../../../services/recipesApi'
import type { RecipeMaterial } from '../../../types/material'
import type { RecipeFormSubmission } from './RecipeForm'
import type { RecipeEditorData } from './useRecipeEditorData'

export function materialsPayload(materials: RecipeMaterial[]) {
  return materials.map(({ id, notes, quantity }) => ({ materialId: id, quantity, notes }))
}

function saveErrorMessage(error: unknown, content: RecipeContent): string {
  const details = axios.isAxiosError<{ error?: { details?: Array<{ path: string; message: string }> } }>(error)
    ? error.response?.data?.error?.details
    : undefined
  return details?.[0] ? describeContentIssue(details[0], content) : getApiErrorMessage(error)
}

export function useRecipeSave(recipeId: number | null, data: RecipeEditorData, contentDirty: boolean) {
  const navigate = useNavigate()
  const fromDetails = Boolean((useLocation().state as { fromDetails?: boolean } | null)?.fromDetails)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const allowLeaveRef = useRef(false)

  function fail(message: string) {
    setSaveError(message)
    toast.error(message)
    setSaving(false)
  }

  function leaveTo(path: string, success?: string) {
    allowLeaveRef.current = true
    navigate(path, { replace: true, state: success ? { success } : null })
  }

  async function save({ imageFile, recipe: input, removeImage, tagIds }: RecipeFormSubmission) {
    const { content, materials, saved } = data
    const incomplete = incompleteContent(content)
    if (incomplete) return fail(incomplete)
    setSaving(true)
    setSaveError('')

    const payload = {
      ...input,
      tagIds,
      materials: materialsPayload(materials),
      ...(contentDirty
        ? { content: recipeId === null ? content : { ...content, baseVersionId: saved.content.versionId } }
        : {}),
    }
    let savedRecipe
    try {
      savedRecipe = recipeId === null ? await createRecipe(payload) : await updateRecipe(recipeId, payload)
    } catch (requestError) {
      return fail(saveErrorMessage(requestError, content))
    }

    try {
      if (imageFile) await uploadRecipeImage(savedRecipe.id, imageFile)
      else if (removeImage) await deleteRecipeImage(savedRecipe.id)
    } catch {
      toast.warning(`A receita foi salva, mas a imagem não pôde ser ${imageFile ? 'enviada' : 'removida'}.`)
      if (recipeId === null) return leaveTo(`/recipes/${savedRecipe.id}/edit`)
      return keepEditing(recipeId, { values: input, tagIds, materials })
    }

    const success = recipeId === null ? 'Receita criada com sucesso.' : 'Receita atualizada com sucesso.'
    if (recipeId !== null && fromDetails) {
      allowLeaveRef.current = true
      toast.success(success)
      void navigate(-1)
      return
    }
    leaveTo(`/recipes/${savedRecipe.id}`, success)
  }

  async function keepEditing(id: number, stored: Omit<RecipeEditorData['saved'], 'content'>) {
    data.setSaved((current) => ({ ...current, ...stored }))
    if (contentDirty) {
      try {
        const content = await getRecipeContent(id)
        data.setContent(content.content)
        data.setSaved((current) => ({ ...current, content }))
      } catch {
      }
    }
    setSaving(false)
  }

  return { save, saving, saveError, allowLeaveRef }
}
