import { AppError } from './AppError';

export function deletedAccountError(): AppError {
  return new AppError('Token de autenticação inválido.', 401, 'INVALID_TOKEN');
}
