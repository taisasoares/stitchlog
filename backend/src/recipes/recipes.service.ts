import { categoryNotFoundError, materialNotFoundError, recipeNotFoundError, tagNotFoundError } from '../errors/not-found';
import { RecipeAccess } from '../access/recipe-access';
import { AppError } from '../errors/AppError';
import { isForeignKeyViolation } from '../errors/pg-errors';
import { deletedAccountError } from '../errors/deletedAccountError';
import { Page, Paged } from '../http/pagination';
import { CategoriesRepository } from '../categories/categories.repository';
import { Recipe } from './recipes.entity';
import { RecipeDifficulty } from './recipes.constants';
import {
  ContentConflictError,
  RecipeFilters,
  RecipeRelations,
  RecipesRepository,
  RecipeWriteData,
} from './recipes.repository';

export interface RecipeInput extends RecipeRelations {
  title: string;
  description: string | null;
  difficulty: RecipeDifficulty;
  categoryId: number | null;
}

type RecipesDataSource = Pick<
  RecipesRepository,
  'findAll' | 'findById' | 'create' | 'update' | 'moveToTrash'
>;
type CategoriesDataSource = Pick<CategoriesRepository, 'findById'>;
type RecipeAccessPolicy = Pick<RecipeAccess, 'assertCanManage'>;

export class RecipesService {
  constructor(
    private readonly repository: RecipesDataSource = new RecipesRepository(),
    private readonly categoriesRepository: CategoriesDataSource = new CategoriesRepository(),
    private readonly access: RecipeAccessPolicy = new RecipeAccess(),
  ) {}

  async listAllRecipes(
    userId: number,
    filters: RecipeFilters = {},
    page?: Page,
  ): Promise<Paged<Recipe>> {
    return this.repository.findAll(userId, filters, page);
  }

  async getRecipeById(id: number, userId: number): Promise<Recipe> {
    const recipe = await this.repository.findById(id, userId);
    if (!recipe) throw recipeNotFoundError();
    return recipe;
  }

  async createRecipe(userId: number, input: RecipeInput): Promise<Recipe> {
    await this.ensureOwnCategory(input.categoryId, userId);

    try {
      return await this.repository.create(
        { ...this.normalizeInput(input), userId },
        { ...this.relationsOf(input), baseVersionId: undefined },
      );
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async updateRecipe(
    id: number,
    authenticatedUserId: number,
    input: RecipeInput,
  ): Promise<Recipe> {
    await this.access.assertCanManage(authenticatedUserId, id);
    await this.ensureOwnCategory(input.categoryId, authenticatedUserId);

    try {
      const recipe = await this.repository.update(
        id,
        authenticatedUserId,
        this.normalizeInput(input),
        this.relationsOf(input),
      );
      if (!recipe) throw recipeNotFoundError();
      return recipe;
    } catch (error) {
      if (error instanceof AppError) throw error;
      this.rethrowWriteError(error);
    }
  }

  async deleteRecipe(id: number, authenticatedUserId: number): Promise<void> {
    await this.access.assertCanManage(authenticatedUserId, id);
    const moved = await this.repository.moveToTrash(id, authenticatedUserId);
    if (!moved) throw recipeNotFoundError();
  }

  private normalizeInput(input: RecipeInput): RecipeWriteData {
    return {
      title: input.title.trim(),
      description: input.description?.trim() || null,
      difficulty: input.difficulty,
      categoryId: input.categoryId,
    };
  }

  private relationsOf({ tagIds, materials, content, baseVersionId }: RecipeInput): RecipeRelations {
    return { tagIds, materials, content, baseVersionId };
  }

  private async ensureOwnCategory(categoryId: number | null, userId: number): Promise<void> {
    if (categoryId === null) return;
    const category = await this.categoriesRepository.findById(categoryId, userId);
    if (!category) throw categoryNotFoundError();
  }

  private rethrowWriteError(error: unknown): never {
    if (error instanceof ContentConflictError) {
      throw new AppError(
        'A receita foi alterada em outro lugar. Recarregue antes de salvar.',
        409,
        'RECIPE_CONTENT_CONFLICT',
      );
    }
    if (isForeignKeyViolation(error, 'recipe_tags_tag_id_fkey')) {
      throw tagNotFoundError();
    }
    if (isForeignKeyViolation(error, 'recipe_materials_material_id_fkey')) {
      throw materialNotFoundError();
    }
    if (isForeignKeyViolation(error, 'recipes_category_id_fkey')) throw categoryNotFoundError();
    if (isForeignKeyViolation(error, 'recipes_user_id_fkey')) throw deletedAccountError();
    throw error;
  }
}
