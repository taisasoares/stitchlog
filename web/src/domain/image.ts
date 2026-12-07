import { MAX_RECIPE_IMAGE_SIZE, RECIPE_IMAGE_TYPES } from './limits'

export const IMAGE_ACCEPT = RECIPE_IMAGE_TYPES.join(',')
export const MAX_IMAGE_LABEL = `${MAX_RECIPE_IMAGE_SIZE / (1024 * 1024)} MB`

export function imageFileError(file: File): string | null {
  if (!(RECIPE_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return 'Escolha uma imagem JPEG, PNG ou WebP.'
  }
  if (file.size === 0) return 'O arquivo está vazio.'
  if (file.size > MAX_RECIPE_IMAGE_SIZE) return `A imagem deve possuir no máximo ${MAX_IMAGE_LABEL}.`
  return null
}
