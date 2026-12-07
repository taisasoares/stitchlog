import { CONTENT_LIMITS } from '../recipe-content/content.types';
import { ExecutionAction, Position } from './execution.types';

type Fields = Record<string, unknown>;

const isCount = (value: unknown): value is number => (
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 1_000_000
);
const isKey = (value: unknown): value is string => (
  typeof value === 'string' && value.length > 0 && value.length <= CONTENT_LIMITS.key
);
const isObject = (value: unknown): value is Fields => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

function parsePosition(value: unknown): Position | null {
  if (!isObject(value)) return null;
  const { stepKey, unit, pass, row } = value;
  if (!isKey(stepKey) || !isCount(unit) || !isCount(pass)) return null;
  if (row !== null && row !== undefined && !isCount(row)) return null;
  return { stepKey, unit, pass, row: row ?? null };
}

export function parseExecutionAction(body: unknown): ExecutionAction | null {
  if (!isObject(body)) return null;
  const { type, scope, stepKey, unit, instructionKey, sectionKey } = body;

  const at = body.at === undefined ? undefined : parsePosition(body.at);
  if (at === null) return null;

  switch (type) {
    case 'advance':
    case 'back':
      return { type };
    case 'goto': {
      const to = parsePosition(body.to);
      return to && { type, to };
    }
    case 'complete_row':
    case 'uncomplete_row':
    case 'complete_guidance':
    case 'uncomplete_guidance':
      return { type, at };
    case 'end_condition':
      return scope === 'rows' || scope === 'instructions' ? { type, scope } : null;
    case 'reopen_condition':
      if (scope === 'rows') {
        return isKey(stepKey) && isCount(unit) ? { type, scope, stepKey, unit } : null;
      }
      return scope === 'instructions' && isKey(instructionKey)
        ? { type, scope, instructionKey }
        : null;
    case 'restart_unit':
      return isKey(sectionKey) && isCount(unit) ? { type, sectionKey, unit } : null;
    default:
      return null;
  }
}
