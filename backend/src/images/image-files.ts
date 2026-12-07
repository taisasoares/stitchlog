import { AppError } from '../errors/AppError';
import { MAX_RECIPE_IMAGE_SIZE } from '../limits';
import { detectImage } from './detect-image';
import { emptyImageError, imageTooLargeError, invalidImageTypeError } from './image-errors';
import { ImageStorage } from './image.storage';

export interface UploadedImage {
  buffer: Buffer;
  mimetype: string;
}

export async function storeImage<T>(
  storage: Pick<ImageStorage, 'write' | 'delete'>,
  file: UploadedImage,
  save: (stored: { filename: string; mimeType: string; size: number }) => Promise<T>,
): Promise<T> {
  const size = file.buffer.length;
  if (size === 0) throw emptyImageError();
  if (size > MAX_RECIPE_IMAGE_SIZE) throw imageTooLargeError();
  const detected = detectImage(file.buffer);
  if (!detected || detected.mimeType !== file.mimetype) throw invalidImageTypeError();

  const filename = await storage.write(file.buffer, detected.extension);
  try {
    return await save({ filename, mimeType: detected.mimeType, size });
  } catch (error) {
    await storage.delete(filename);
    throw error;
  }
}

export async function readImage(
  storage: Pick<ImageStorage, 'read'>,
  image: { filename: string; mimeType: string },
  notFound: () => AppError,
): Promise<{ buffer: Buffer; mimeType: string }> {
  try {
    return { buffer: await storage.read(image.filename), mimeType: image.mimeType };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw notFound();
    throw error;
  }
}

export async function deleteImageFiles(
  storage: Pick<ImageStorage, 'delete'>,
  filenames: string[],
): Promise<void> {
  const results = await Promise.allSettled(filenames.map((filename) => storage.delete(filename)));
  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('Falha ao remover arquivo de imagem:', result.reason);
    }
  }
}
