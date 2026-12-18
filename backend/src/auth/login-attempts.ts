export const MAX_LOGIN_ATTEMPTS = 3;
export const LOGIN_BLOCK_MS = 15 * 60_000;

interface Attempts {
  failures: number;
  expiresAt: number;
}

export class LoginAttemptLimiter {
  private readonly attempts = new Map<string, Attempts>();

  constructor(
    private readonly now: () => number = Date.now,
    private readonly maxAttempts = MAX_LOGIN_ATTEMPTS,
    private readonly blockMs = LOGIN_BLOCK_MS,
  ) {}

  secondsUntilAllowed(key: string): number {
    const entry = this.attempts.get(key);
    if (!entry) return 0;
    const remaining = entry.expiresAt - this.now();
    if (remaining <= 0) {
      this.attempts.delete(key);
      return 0;
    }
    return entry.failures >= this.maxAttempts ? Math.ceil(remaining / 1000) : 0;
  }

  registerFailure(key: string): void {
    const now = this.now();
    this.removeExpired(now);
    const failures = (this.attempts.get(key)?.failures ?? 0) + 1;
    this.attempts.set(key, { failures, expiresAt: now + this.blockMs });
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }

  private removeExpired(now: number): void {
    for (const [key, entry] of this.attempts) {
      if (entry.expiresAt <= now) this.attempts.delete(key);
    }
  }
}

export function formatWait(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  return minutes <= 1 ? 'menos de 1 minuto' : `${minutes} minutos`;
}
