import { FIELD_LIMITS } from '../../../domain/limits'
import { isRecipeDifficulty, type RecipeInput } from '../../../types/recipe'

export interface FormValues {
  title: string
  description: string
  difficulty: string
  categoryId: string
}

export type FormErrors = Partial<Record<keyof FormValues, string>>

export function toFormValues(input?: RecipeInput): FormValues {
  return {
    title: input?.title ?? '',
    description: input?.description ?? '',
    difficulty: input?.difficulty ?? '',
    categoryId: input?.categoryId ? String(input.categoryId) : '',
  }
}

export function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {}
  const title = values.title.trim()

  if (!title) errors.title = 'Informe o título da receita.'
  else if (title.length > FIELD_LIMITS.recipeTitle) errors.title = `Use no máximo ${FIELD_LIMITS.recipeTitle} caracteres.`

  if (!isRecipeDifficulty(values.difficulty)) errors.difficulty = 'Selecione uma dificuldade.'

  return errors
}

export function valuesChanged(values: FormValues, saved: FormValues): boolean {
  return values.title.trim() !== saved.title
    || values.description.trim() !== saved.description.trim()
    || values.difficulty !== saved.difficulty
    || values.categoryId !== saved.categoryId
}
