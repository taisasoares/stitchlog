import { Request } from 'express';
import { AppError } from '../errors/AppError';

export function getAuthenticatedUserId(req: Request): number {
  if (!req.auth) {
    throw new AppError('Autenticação obrigatória.', 401, 'AUTH_TOKEN_REQUIRED');
  }
  return req.auth.userId;
}
