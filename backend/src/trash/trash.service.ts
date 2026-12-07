import { AppError } from '../errors/AppError';
import { deleteImageFiles } from '../images/image-files';
import { ImageStorage } from '../images/image.storage';
import { RecipeImagesRepository } from '../recipe-images/recipe-images.repository';
import { TrashedRecipe } from './trash.entity';
import { TrashRepository } from './trash.repository';

type TrashDataSource = Pick<TrashRepository, 'findAll' | 'restore' | 'deletePermanently'>;
type RecipeImagesDataSource = Pick<RecipeImagesRepository, 'findByRecipeId'>;
type ImageStorageDataSource = Pick<ImageStorage, 'delete'>;

export class TrashService {
  constructor(
    private readonly repository: TrashDataSource = new TrashRepository(),
    private readonly imagesRepository: RecipeImagesDataSource = new RecipeImagesRepository(),
    private readonly imageStorage: ImageStorageDataSource = new ImageStorage(),
  ) {}

  async listTrash(userId: number): Promise<TrashedRecipe[]> {
    return this.repository.findAll(userId);
  }

  async restoreRecipe(id: number, userId: number): Promise<void> {
    if (!await this.repository.restore(id, userId)) throw this.recipeNotFoundError();
  }

  async deleteRecipePermanently(id: number, userId: number): Promise<void> {
    const image = await this.imagesRepository.findByRecipeId(id);
    if (!await this.repository.deletePermanently(id, userId)) throw this.recipeNotFoundError();
    if (image) await deleteImageFiles(this.imageStorage, [image.filename]);
  }

  private recipeNotFoundError(): AppError {
    return new AppError('Receita não encontrada na lixeira.', 404, 'RECIPE_NOT_FOUND');
  }
}
