import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { EMPTY_CONTENT } from '../../../domain/recipeContent'
import { getApiErrorMessage } from '../../../services/apiClient'
import { createCategory, listCategories } from '../../../services/categoriesApi'
import { getRecipeContent, type LoadedContent } from '../../../services/contentApi'
import { listRecipeMaterials } from '../../../services/materialsApi'
import { getRecipe } from '../../../services/recipesApi'
import { createTag, listRecipeTags, listTags } from '../../../services/tagsApi'
import type { Category } from '../../../types/category'
import type { RecipeMaterial } from '../../../types/material'
import type { RecipeInput } from '../../../types/recipe'
import type { Tag } from '../../../types/tag'

export interface SavedRecipe {
  values: RecipeInput | null
  tagIds: number[]
  materials: RecipeMaterial[]
  content: LoadedContent
}

const NOTHING_SAVED: SavedRecipe = {
  values: null,
  tagIds: [],
  materials: [],
  content: { versionId: null, content: EMPTY_CONTENT },
}

export function useRecipeEditorData(mode: 'create' | 'edit', recipeId: number | null) {
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [saved, setSaved] = useState<SavedRecipe>(NOTHING_SAVED)
  const [materials, setMaterials] = useState<RecipeMaterial[]>([])
  const [content, setContent] = useState(EMPTY_CONTENT)
  const invalid = mode === 'edit' && recipeId === null
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(!invalid)

  useEffect(() => {
    if (invalid) return
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      try {
        const options = Promise.all([listCategories(signal), listTags(signal)])
        const current = recipeId === null ? null : Promise.all([
          getRecipe(recipeId, signal),
          listRecipeTags(recipeId, signal),
          listRecipeMaterials(recipeId, signal),
          getRecipeContent(recipeId, signal),
        ])
        const [[availableCategories, availableTags], loaded] = await Promise.all([options, current])
        setCategories(availableCategories)
        setTags(availableTags)
        if (!loaded) return
        const [recipe, recipeTags, recipeMaterials, recipeContent] = loaded
        setMaterials(recipeMaterials)
        setContent(recipeContent.content)
        setSaved({
          values: {
            title: recipe.title,
            description: recipe.description,
            difficulty: recipe.difficulty,
            categoryId: recipe.category_id,
          },
          tagIds: recipeTags.map((tag) => tag.id),
          materials: recipeMaterials,
          content: recipeContent,
        })
      } catch (requestError) {
        if (!signal.aborted) setLoadError(getApiErrorMessage(requestError))
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [invalid, recipeId])

  async function addCategory(name: string): Promise<Category> {
    const category = await createCategory(name)
    setCategories((current) => [...current, category])
    toast.success('Categoria adicionada.')
    return category
  }

  async function addTag(name: string): Promise<Tag> {
    const tag = await createTag(name)
    setTags((current) => [...current, tag])
    toast.success('Tag adicionada.')
    return tag
  }

  return {
    categories,
    tags,
    addCategory,
    addTag,
    saved,
    setSaved,
    materials,
    setMaterials,
    content,
    setContent,
    loading,
    loadError: invalid ? 'Receita inválida.' : loadError,
  }
}

export type RecipeEditorData = ReturnType<typeof useRecipeEditorData>
