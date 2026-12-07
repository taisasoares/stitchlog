import { RecipeAccess } from '../access/recipe-access';
import { AppError } from '../errors/AppError';
import { deleteImageFiles, readImage, storeImage, UploadedImage } from '../images/image-files';
import { ImageStorage } from '../images/image.storage';
import { RecipeImageMetadata, RecipeImagesRepository } from './recipe-images.repository';

interface RecipeImageResponse {
  image_url: string;
}

type ImagesDataSource = Pick<RecipeImagesRepository, 'findByRecipeId' | 'save' | 'delete'>;
type RecipeAccessPolicy = Pick<RecipeAccess, 'assertCanRead' | 'assertCanManage'>;
type RecipeImageFiles = Pick<ImageStorage, 'write' | 'read' | 'delete'>;

export class RecipeImagesService {
  constructor(
    private readonly repository: ImagesDataSource = new RecipeImagesRepository(),
    private readonly access: RecipeAccessPolicy = new RecipeAccess(),
    private readonly storage: RecipeImageFiles = new ImageStorage(),
  ) {}

  async upload(
    recipeId: number,
    authenticatedUserId: number,
    file: UploadedImage,
  ): Promise<RecipeImageResponse> {
    await this.access.assertCanManage(authenticatedUserId, recipeId);
    const previousFilename = await storeImage(this.storage, file, async ({ filename, mimeType }) => (
      this.repository.save({ recipeId, filename, mimeType })
    ));
    if (previousFilename) await deleteImageFiles(this.storage, [previousFilename]);

    return { image_url: `/api/recipes/${recipeId}/image` };
  }

  async find(recipeId: number, userId: number): Promise<RecipeImageMetadata> {
    await this.access.assertCanRead(userId, recipeId);
    const metadata = await this.repository.findByRecipeId(recipeId);
    if (!metadata) throw this.imageNotFoundError();
    return metadata;
  }

  async read(metadata: RecipeImageMetadata): Promise<{ buffer: Buffer; mimeType: string }> {
    return readImage(this.storage, metadata, () => this.imageNotFoundError());
  }

  async remove(recipeId: number, userId: number): Promise<void> {
    await this.access.assertCanManage(userId, recipeId);
    const filename = await this.repository.delete(recipeId);
    if (filename) await deleteImageFiles(this.storage, [filename]);
  }

  private imageNotFoundError(): AppError {
    return new AppError('Imagem da receita não encontrada.', 404, 'RECIPE_IMAGE_NOT_FOUND');
  }
}
