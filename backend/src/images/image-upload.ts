import { RequestHandler } from 'express';
import multer from 'multer';
import { AppError } from '../errors/AppError';
import { MAX_RECIPE_IMAGE_SIZE, RECIPE_IMAGE_TYPES } from '../limits';
import { imageTooLargeError, invalidImageTypeError } from './image-errors';

const allowedMimeTypes = new Set<string>(RECIPE_IMAGE_TYPES);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RECIPE_IMAGE_SIZE, files: 1, fields: 0 },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(invalidImageTypeError());
      return;
    }
    callback(null, true);
  },
}).single('image');

export const parseImage: RequestHandler = (req, res, next) => {
  upload(req, res, (error) => {
    if (!error || error instanceof AppError) {
      next(error);
      return;
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      next(imageTooLargeError());
      return;
    }
    next(new AppError('Arquivo de imagem inválido.', 400, 'INVALID_IMAGE_UPLOAD'));
  });
};
