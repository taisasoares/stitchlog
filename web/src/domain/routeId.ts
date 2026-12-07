import { MAX_INTEGER } from './limits'

export function parseId(value: string | null | undefined): number | null {
  return value && /^[1-9]\d*$/.test(value) && Number(value) <= MAX_INTEGER ? Number(value) : null
}
