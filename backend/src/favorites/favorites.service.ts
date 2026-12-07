import { recipeNotFoundError, userNotFoundError } from '../errors/not-found';
import { RecipeAccess } from '../access/recipe-access';
import { AppError } from '../errors/AppError';
import { isForeignKeyViolation, isUniqueViolation } from '../errors/pg-errors';
import { Recipe } from '../recipes/recipes.entity';
import { FavoritesRepository } from './favorites.repository';

type FavoritesDataSource = Pick<
  FavoritesRepository,
  'findByUserId' | 'exists' | 'create' | 'delete'
>;
type RecipeAccessPolicy = Pick<RecipeAccess, 'assertCanRead'>;

export class FavoritesService {
  constructor(
    private readonly repository: FavoritesDataSource = new FavoritesRepository(),
    private readonly access: RecipeAccessPolicy = new RecipeAccess(),
  ) {}

  async listUserFavorites(userId: number, authenticatedUserId: number): Promise<Recipe[]> {
    this.ensureOwnAccount(userId, authenticatedUserId);
    return this.repository.findByUserId(userId);
  }

  async addFavorite(
    userId: number,
    recipeId: number,
    authenticatedUserId: number,
  ): Promise<void> {
    this.ensureOwnAccount(userId, authenticatedUserId);
    await this.access.assertCanRead(userId, recipeId);
    if (await this.repository.exists(userId, recipeId)) throw this.duplicateFavoriteError();

    try {
      await this.repository.create(userId, recipeId);
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async removeFavorite(
    userId: number,
    recipeId: number,
    authenticatedUserId: number,
  ): Promise<void> {
    this.ensureOwnAccount(userId, authenticatedUserId);
    await this.access.assertCanRead(userId, recipeId);
    if (!await this.repository.delete(userId, recipeId)) throw this.favoriteNotFoundError();
  }

  private ensureOwnAccount(userId: number, authenticatedUserId: number): void {
    if (userId !== authenticatedUserId) {
      throw userNotFoundError();
    }
  }

  private rethrowWriteError(error: unknown): never {
    if (isUniqueViolation(error, 'favorites_pkey')) throw this.duplicateFavoriteError();
    if (isForeignKeyViolation(error, 'favorites_user_id_fkey')) {
      throw userNotFoundError();
    }
    if (isForeignKeyViolation(error, 'favorites_recipe_id_fkey')) {
      throw recipeNotFoundError();
    }
    throw error;
  }

  private duplicateFavoriteError(): AppError {
    return new AppError(
      'Esta receita já está nos favoritos do usuário.',
      409,
      'FAVORITE_ALREADY_EXISTS',
    );
  }

  private favoriteNotFoundError(): AppError {
    return new AppError('Favorito não encontrado.', 404, 'FAVORITE_NOT_FOUND');
  }
}
