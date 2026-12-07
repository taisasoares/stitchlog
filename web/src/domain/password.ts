import { FIELD_LIMITS } from './limits'

export function passwordRuleError(password: string): string {
  const invalid = password.length < FIELD_LIMITS.passwordMinLength
    || new TextEncoder().encode(password).length > FIELD_LIMITS.passwordMaxBytes
  return invalid
    ? `A senha deve ter pelo menos ${FIELD_LIMITS.passwordMinLength} caracteres e no máximo ${FIELD_LIMITS.passwordMaxBytes} bytes.`
    : ''
}

export const PASSWORD_HELP = `Pelo menos ${FIELD_LIMITS.passwordMinLength} caracteres.`

export const confirmationError = (password: string, confirmation: string): string =>
  password === confirmation ? '' : 'As senhas não são iguais.'
