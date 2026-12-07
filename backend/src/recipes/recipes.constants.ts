export const RECIPE_DIFFICULTIES = [
  'Iniciante',
  'Intermediário',
  'Avançado',
] as const;

export type RecipeDifficulty = typeof RECIPE_DIFFICULTIES[number];

export function isRecipeDifficulty(value: string): value is RecipeDifficulty {
  return RECIPE_DIFFICULTIES.some((difficulty) => difficulty === value);
}

export const RECIPE_SORTS = [
  'recent',
  'oldest',
  'title_asc',
  'title_desc',
  'difficulty_asc',
  'difficulty_desc',
] as const;

export type RecipeSort = typeof RECIPE_SORTS[number];

export function isRecipeSort(value: string): value is RecipeSort {
  return RECIPE_SORTS.some((sort) => sort === value);
}
