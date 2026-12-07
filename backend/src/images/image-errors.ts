import { AppError } from '../errors/AppError';

export const invalidImageTypeError = (): AppError => (
  new AppError('A imagem deve ser JPEG, PNG ou WebP.', 400, 'INVALID_IMAGE_TYPE')
);

export const imageTooLargeError = (): AppError => (
  new AppError('A imagem deve possuir no máximo 5 MB.', 413, 'IMAGE_TOO_LARGE')
);

export const imageRequiredError = (): AppError => (
  new AppError('Uma imagem é obrigatória.', 400, 'IMAGE_REQUIRED')
);

export const emptyImageError = (): AppError => (
  new AppError('O arquivo de imagem está vazio.', 400, 'INVALID_IMAGE_UPLOAD')
);
