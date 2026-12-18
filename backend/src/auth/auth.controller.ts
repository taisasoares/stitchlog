import { Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { AuthService } from './auth.service';
import { formatWait, LoginAttemptLimiter, MAX_LOGIN_ATTEMPTS } from './login-attempts';

type Authenticator = Pick<AuthService, 'login'>;

export class AuthController {
  constructor(
    private readonly service: Authenticator = new AuthService(),
    private readonly limiter: LoginAttemptLimiter = new LoginAttemptLimiter(),
  ) {}

  login = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== 'string'
      || email.trim().length === 0
      || typeof password !== 'string'
      || password.length === 0
    ) {
      throw new AppError(
        'E-mail e senha são obrigatórios.',
        400,
        'INVALID_LOGIN_DATA',
      );
    }

    const key = `${req.ip}|${email.trim().toLowerCase()}`;
    const wait = this.limiter.secondsUntilAllowed(key);
    if (wait > 0) {
      res.set('Retry-After', String(wait));
      throw new AppError(
        `Muitas tentativas de login (${MAX_LOGIN_ATTEMPTS} seguidas). Tente novamente em ${formatWait(wait)}.`,
        429,
        'TOO_MANY_LOGIN_ATTEMPTS',
        { retryAfterSeconds: wait },
      );
    }

    try {
      const result = await this.service.login(email, password);
      this.limiter.reset(key);
      res.status(200).json(result);
    } catch (error) {
      if (error instanceof AppError && error.code === 'INVALID_CREDENTIALS') {
        this.limiter.registerFailure(key);
      }
      throw error;
    }
  };
}
