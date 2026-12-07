import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { parseId } from '../../../domain/routeId'
import type { Category } from '../../../types/category'
import { isRecipeDifficulty, isRecipeSort, type RecipeDifficulty, type RecipeFilters, type RecipeSort } from '../../../types/recipe'
import type { Tag } from '../../../types/tag'
import type { ActiveRecipeFilter, RecipeFilterKey } from './RecipeFiltersBar'

const idParam = (value: string | null): string => parseId(value) === null ? '' : value!

export function useRecipeFilters(categories: Category[], tags: Tag[]) {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const categoryId = idParam(searchParams.get('categoryId'))
  const difficultyParam = searchParams.get('difficulty') ?? ''
  const difficulty: RecipeDifficulty | '' = isRecipeDifficulty(difficultyParam) ? difficultyParam : ''
  const tagId = idParam(searchParams.get('tagId'))
  const favoritesOnly = searchParams.get('favorites') === 'true'
  const sortParam = searchParams.get('sort') ?? ''
  const sort: RecipeSort | '' = isRecipeSort(sortParam) ? sortParam : ''

  const query = useMemo<RecipeFilters>(() => {
    const next: RecipeFilters = {}
    if (search.trim()) next.search = search.trim()
    if (categoryId) next.categoryId = Number(categoryId)
    if (difficulty) next.difficulty = difficulty
    if (tagId) next.tagId = Number(tagId)
    if (sort) next.sort = sort
    if (favoritesOnly) next.favorites = true
    return next
  }, [categoryId, difficulty, favoritesOnly, search, sort, tagId])

  const categoryName = categories.find((category) => String(category.id) === categoryId)?.name
  const tagName = tags.find((tag) => String(tag.id) === tagId)?.name
  const active: ActiveRecipeFilter[] = []
  if (search) active.push({
    key: 'search',
    label: `Busca: “${search}”`,
    removeLabel: `Remover busca por ${search}`,
  })
  if (categoryId) active.push({
    key: 'categoryId',
    label: `Categoria: ${categoryName ?? `#${categoryId}`}`,
    removeLabel: `Remover filtro de categoria ${categoryName ?? categoryId}`,
  })
  if (difficulty) active.push({
    key: 'difficulty',
    label: `Dificuldade: ${difficulty}`,
    removeLabel: `Remover filtro de dificuldade ${difficulty}`,
  })
  if (tagId) active.push({
    key: 'tagId',
    label: `Tag: ${tagName ?? `#${tagId}`}`,
    removeLabel: `Remover filtro de tag ${tagName ?? tagId}`,
  })
  if (favoritesOnly) active.push({
    key: 'favorites',
    label: 'Somente favoritas',
    removeLabel: 'Remover filtro de receitas favoritas',
  })

  useEffect(() => {
    const invalid = Object.entries({ categoryId, difficulty, sort, tagId })
      .filter(([name, value]) => !value && searchParams.has(name))
      .map(([name]) => name)
    if (invalid.length === 0) return
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      invalid.forEach((name) => next.delete(name))
      return next
    }, { replace: true })
  }, [categoryId, difficulty, searchParams, setSearchParams, sort, tagId])

  function update(key: RecipeFilterKey | 'sort', value: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }

  return {
    values: { search, categoryId, difficulty, tagId, favoritesOnly },
    sort,
    active,
    query,
    update,
    clear: () => setSearchParams(sort ? { sort } : {}, { replace: true }),
  }
}
