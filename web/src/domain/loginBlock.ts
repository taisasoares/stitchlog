export const LOGIN_BLOCK_CODE = 'TOO_MANY_LOGIN_ATTEMPTS'

export function blockedEmailKey(email: string): string {
  return email.trim().toLowerCase()
}

export function formatCountdown(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds))
  const minutes = Math.floor(total / 60)
  return `${minutes}:${String(total % 60).padStart(2, '0')}`
}
