import axios from 'axios';
import { useState } from 'react';
import { describeContentIssue, incompleteContent, type RecipeContent } from '@web/domain/recipeContent';
import type { RecipeMaterial } from '@web/types/material';
import type { RecipeInput } from '@web/types/recipe';

import { getApiErrorMessage } from '../../../services/apiClient';
import { getRecipeContent } from '../../../services/contentApi';
import { notify } from '../../../services/notify';
import { createRecipe, deleteRecipeImage, updateRecipe, uploadRecipeImage } from '../../../services/recipesApi';
import type { PickedImage } from './prepareImage';
import type { RecipeEditorData } from './useRecipeEditorData';

export interface RecipeSubmission {
  image: PickedImage | null;
  recipe: RecipeInput;
  removeImage: boolean;
  tagIds: number[];
}

export function materialsPayload(materials: RecipeMaterial[]) {
  return materials.map(({ id, notes, quantity }) => ({ materialId: id, quantity, notes }));
}

function saveErrorMessage(error: unknown, content: RecipeContent): string {
  const details = axios.isAxiosError<{ error?: { details?: Array<{ path: string; message: string }> } }>(error)
    ? error.response?.data?.error?.details
    : undefined;
  return details?.[0] ? describeContentIssue(details[0], content) : getApiErrorMessage(error);
}

export type AfterSave = { to: 'details'; recipeId: number } | { to: 'edit'; recipeId: number } | { to: 'back' };

export function useRecipeSave(recipeId: number | null, data: RecipeEditorData, contentDirty: boolean, finish: (destination: AfterSave) => void) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  function fail(message: string) {
    setSaveError(message);
    notify.error(message);
    setSaving(false);
  }

  async function keepEditing(id: number, stored: Omit<RecipeEditorData['saved'], 'content'>) {
    data.setSaved((current) => ({ ...current, ...stored }));
    if (contentDirty) {
      try {
        const content = await getRecipeContent(id);
        data.setContent(content.content);
        data.setSaved((current) => ({ ...current, content }));
      } catch {
      }
    }
    setSaving(false);
  }

  async function save({ image, recipe: input, removeImage, tagIds }: RecipeSubmission) {
    const { content, materials, saved } = data;
    const incomplete = incompleteContent(content);
    if (incomplete) return fail(incomplete);
    setSaving(true);
    setSaveError('');

    const payload = {
      ...input,
      tagIds,
      materials: materialsPayload(materials),
      ...(contentDirty ? { content: recipeId === null ? content : { ...content, baseVersionId: saved.content.versionId } } : {}),
    };
    let savedRecipe;
    try {
      savedRecipe = recipeId === null ? await createRecipe(payload) : await updateRecipe(recipeId, payload);
    } catch (requestError) {
      return fail(saveErrorMessage(requestError, content));
    }

    try {
      if (image) await uploadRecipeImage(savedRecipe.id, image);
      else if (removeImage) await deleteRecipeImage(savedRecipe.id);
    } catch {
      notify.warning(`A receita foi salva, mas a imagem não pôde ser ${image ? 'enviada' : 'removida'}.`);
      if (recipeId === null) return finish({ to: 'edit', recipeId: savedRecipe.id });
      return keepEditing(recipeId, { values: input, tagIds, materials });
    }

    notify.success(recipeId === null ? 'Receita criada com sucesso.' : 'Receita atualizada com sucesso.');
    finish(recipeId === null ? { to: 'details', recipeId: savedRecipe.id } : { to: 'back' });
  }

  return { save, saving, saveError };
}
