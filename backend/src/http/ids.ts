import { AppError } from '../errors/AppError';
import { MAX_INTEGER } from '../limits';


const INVALID_ID_ERRORS = {
  category: ['ID de categoria inválido.', 'INVALID_CATEGORY_ID'],
  execution: ['ID de execução inválido.', 'INVALID_EXECUTION_ID'],
  material: ['ID de material inválido.', 'INVALID_MATERIAL_ID'],
  recipe: ['ID de receita inválido.', 'INVALID_RECIPE_ID'],
  tag: ['ID de tag inválido.', 'INVALID_TAG_ID'],
  user: ['ID de usuário inválido.', 'INVALID_USER_ID'],
} as const;

export function isPositiveId(value: unknown): value is number {
  return typeof value === 'number'
    && Number.isInteger(value)
    && value > 0
    && value <= MAX_INTEGER;
}

export function toId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return isPositiveId(id) ? id : null;
}

export function parseId(value: unknown, resource: keyof typeof INVALID_ID_ERRORS): number {
  const id = toId(value);
  if (id === null) {
    const [message, code] = INVALID_ID_ERRORS[resource];
    throw new AppError(message, 400, code);
  }
  return id;
}
