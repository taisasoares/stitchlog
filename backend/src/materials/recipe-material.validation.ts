import { isPositiveId } from '../http/ids';
import { FIELD_LIMITS } from '../limits';

export function parseRecipeMaterialData(
  body: unknown,
): { quantity: number | null; notes: string | null } | null {
  if (!body || typeof body !== 'object') return null;
  const { quantity, notes } = body as Record<string, unknown>;

  const normalizedQuantity = quantity ?? null;
  if (normalizedQuantity !== null && !isPositiveId(normalizedQuantity)) return null;
  if (
    (notes !== undefined && notes !== null && typeof notes !== 'string')
    || (typeof notes === 'string' && notes.trim().length > FIELD_LIMITS.materialNotes)
  ) {
    return null;
  }

  return {
    quantity: normalizedQuantity,
    notes: typeof notes === 'string' ? notes.trim() || null : null,
  };
}
