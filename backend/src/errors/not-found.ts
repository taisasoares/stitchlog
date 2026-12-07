import { AppError } from './AppError';

const notFound = (message: string, code: string) => (): AppError => new AppError(message, 404, code);

export const recipeNotFoundError = notFound('Receita não encontrada.', 'RECIPE_NOT_FOUND');
export const categoryNotFoundError = notFound('Categoria não encontrada.', 'CATEGORY_NOT_FOUND');
export const tagNotFoundError = notFound('Tag não encontrada.', 'TAG_NOT_FOUND');
export const materialNotFoundError = notFound('Material não encontrado.', 'MATERIAL_NOT_FOUND');
export const userNotFoundError = notFound('Usuário não encontrado.', 'USER_NOT_FOUND');
export const executionNotFoundError = notFound('Execução não encontrada.', 'EXECUTION_NOT_FOUND');
