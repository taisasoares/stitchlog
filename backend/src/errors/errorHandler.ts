import { Request, Response, NextFunction } from 'express';
import { AppError } from './AppError';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) console.error('Erro capturado pelo servidor:', err);
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details === undefined ? {} : { details: err.details }),
      }
    });
    return;
  }

  const bodyError = (err as { type?: string } | null)?.type;
  if (bodyError === 'entity.too.large') {
    res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'O conteúdo enviado é grande demais.' },
    });
    return;
  }
  if (bodyError === 'entity.parse.failed') {
    res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'O corpo da requisição não é um JSON válido.' },
    });
    return;
  }

  if ((err as { code?: unknown } | null)?.code === '22021') {
    res.status(400).json({
      error: { code: 'INVALID_REQUEST', message: 'A requisição contém caracteres inválidos.' },
    });
    return;
  }

  const status = (err as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({
      error: { code: 'INVALID_REQUEST', message: 'A requisição é inválida.' },
    });
    return;
  }

  console.error('Erro capturado pelo servidor:', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Ocorreu um erro interno inesperado no servidor.'
    }
  });
}
