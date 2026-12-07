import { Request } from 'express';
import { AppError } from '../errors/AppError';
import { isPositiveId, toId } from '../http/ids';
import { Page, parsePage } from '../http/pagination';
import { FIELD_LIMITS } from '../limits';
import { parseRecipeMaterialData } from '../materials/recipe-material.validation';
import { parseRecipeContent } from '../recipe-content/content.validator';
import { isRecipeDifficulty, isRecipeSort, RecipeDifficulty, RecipeSort } from './recipes.constants';
import { RecipeFilters, RecipeRelations } from './recipes.repository';
import { RecipeInput } from './recipes.service';

const MAX_RECIPE_TAGS = 100;
const MAX_RECIPE_MATERIALS = 200;

export function validateFilters(query: Request['query']): RecipeFilters {
  const search = parseOptionalText(query.search, 200);
  const parsedDifficulty = parseOptionalText(query.difficulty, 50);
  let difficulty: RecipeDifficulty | undefined;
  if (parsedDifficulty) {
    if (!isRecipeDifficulty(parsedDifficulty)) throw invalidFiltersError();
    difficulty = parsedDifficulty;
  }

  const parsedSort = parseOptionalText(query.sort, 50);
  let sort: RecipeSort | undefined;
  if (parsedSort) {
    if (!isRecipeSort(parsedSort)) throw invalidFiltersError();
    sort = parsedSort;
  }

  const { favorites } = query;
  if (favorites !== undefined && favorites !== 'true' && favorites !== 'false') {
    throw invalidFiltersError();
  }

  return {
    ...(favorites === 'true' ? { favorites: true } : {}),
    ...(sort ? { sort } : {}),
    ...(search ? { search } : {}),
    ...(difficulty ? { difficulty } : {}),
    ...(query.categoryId !== undefined
      ? { categoryId: parseFilterId(query.categoryId) }
      : {}),
    ...(query.tagId !== undefined ? { tagId: parseFilterId(query.tagId) } : {}),
  };
}

export function validatePage(query: Request['query']): Page {
  return parsePage(query, invalidFiltersError);
}

function parseOptionalText(value: unknown, maxLength: number): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string') throw invalidFiltersError();
  const normalized = value.trim();
  if (normalized.length === 0) return undefined;
  if (normalized.length > maxLength) throw invalidFiltersError();
  return normalized;
}

function parseFilterId(value: unknown): number {
  const id = toId(value);
  if (id === null) throw invalidFiltersError();
  return id;
}

export function validateRecipeInput(body: unknown): RecipeInput {
  if (!body || typeof body !== 'object') throw invalidRecipeDataError();

  const { title, description, difficulty, categoryId } = body as Record<string, unknown>;
  const normalizedDifficulty = typeof difficulty === 'string' ? difficulty.trim() : '';
  if (
    typeof title !== 'string'
    || title.trim().length === 0
    || title.trim().length > FIELD_LIMITS.recipeTitle
    || (description !== undefined && description !== null && typeof description !== 'string')
    || !isRecipeDifficulty(normalizedDifficulty)
    || (categoryId !== undefined && categoryId !== null && !isPositiveId(categoryId))
  ) {
    throw invalidRecipeDataError();
  }
  if (typeof description === 'string' && description.trim().length > FIELD_LIMITS.recipeDescription) {
    throw new AppError(
      `A descrição deve ter no máximo ${FIELD_LIMITS.recipeDescription} caracteres.`,
      400,
      'INVALID_RECIPE_DATA',
    );
  }

  return {
    title: title.trim(),
    description: typeof description === 'string' ? description.trim() : null,
    difficulty: normalizedDifficulty,
    categoryId: typeof categoryId === 'number' ? categoryId : null,
  };
}

export function validateRelations(
  body: Record<string, unknown>,
  { requireBaseVersion = false } = {},
): RecipeRelations {
  const { tagIds, materials, content } = body;
  return {
    ...(tagIds === undefined ? {} : { tagIds: validateTagIds(tagIds) }),
    ...(materials === undefined ? {} : { materials: validateMaterials(materials) }),
    ...(content === undefined ? {} : validateContent(content, requireBaseVersion)),
  };
}

function validateTagIds(value: unknown): number[] {
  if (
    !Array.isArray(value)
    || value.length > MAX_RECIPE_TAGS
    || !value.every(isPositiveId)
    || new Set(value).size !== value.length
  ) {
    throw new AppError('A lista de tags é inválida.', 400, 'INVALID_RECIPE_DATA');
  }
  return value;
}

function validateMaterials(value: unknown): NonNullable<RecipeRelations['materials']> {
  const invalid = () => new AppError(
    'A lista de materiais é inválida.', 400, 'INVALID_RECIPE_DATA',
  );
  if (!Array.isArray(value) || value.length > MAX_RECIPE_MATERIALS) throw invalid();

  const materials = value.map((item: unknown) => {
    const data = parseRecipeMaterialData(item);
    const materialId = (item as { materialId?: unknown } | null)?.materialId;
    if (!data || !isPositiveId(materialId)) throw invalid();
    return { materialId, ...data };
  });
  if (new Set(materials.map(({ materialId }) => materialId)).size !== materials.length) {
    throw invalid();
  }
  return materials;
}

function validateContent(value: unknown, requireBaseVersion: boolean): RecipeRelations {
  const result = parseRecipeContent(value);
  if (!result.ok) {
    throw invalidContentError(result.issues.map(({ path, message }) => ({
      path: path === 'content' ? path : `content.${path}`,
      message,
    })));
  }
  if (!requireBaseVersion) return { content: result.content };

  const { baseVersionId } = value as Record<string, unknown>;
  if (baseVersionId !== null && !isPositiveId(baseVersionId)) {
    throw invalidContentError([{
      path: 'content.baseVersionId',
      message: 'Informe a versão carregada, ou nulo se a receita não tinha conteúdo.',
    }]);
  }
  return { content: result.content, baseVersionId };
}

function invalidContentError(details: unknown): AppError {
  return new AppError(
    'O conteúdo da receita é inválido.', 400, 'INVALID_RECIPE_CONTENT', details,
  );
}

function invalidRecipeDataError(): AppError {
  return new AppError(
    'Título e dificuldade válidos são obrigatórios; a categoria é opcional.',
    400,
    'INVALID_RECIPE_DATA',
  );
}

function invalidFiltersError(): AppError {
  return new AppError(
    'Filtros de receitas inválidos.',
    400,
    'INVALID_RECIPE_FILTERS',
  );
}
