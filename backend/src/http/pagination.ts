import { AppError } from '../errors/AppError';
import { MAX_INTEGER } from '../limits';

export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 100;

export interface Page {
  limit: number;
  offset: number;
}

export interface Paged<T> {
  items: T[];
  total: number;
}

export const FIRST_PAGE: Page = { limit: DEFAULT_PAGE_SIZE, offset: 0 };

export function parsePage(
  query: { limit?: unknown; offset?: unknown },
  invalid: () => AppError,
): Page {
  const read = (value: unknown, fallback: number, min: number, max: number): number => {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^\d+$/.test(value)) throw invalid();
    const number = Number(value);
    if (number < min || number > max) throw invalid();
    return number;
  };
  return {
    limit: read(query.limit, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE),
    offset: read(query.offset, 0, 0, MAX_INTEGER),
  };
}
