import { materialNotFoundError, recipeNotFoundError } from '../errors/not-found';
import { RecipeAccess } from '../access/recipe-access';
import { AppError } from '../errors/AppError';
import { isForeignKeyViolation, isUniqueViolation } from '../errors/pg-errors';
import { NamedCatalogData, NamedCatalogService } from '../named-catalog/named-catalog.service';
import { Material, RecipeMaterial } from './materials.entity';
import { MaterialsRepository, RecipeMaterialWriteData } from './materials.repository';

type MaterialsDataSource = NamedCatalogData<Material> & Pick<
  MaterialsRepository,
  'findByRecipeId' | 'attachToRecipe' | 'updateRecipeMaterial' | 'detachFromRecipe'
>;
type RecipeAccessPolicy = Pick<RecipeAccess, 'assertCanRead' | 'assertCanManage'>;

export class MaterialsService extends NamedCatalogService<Material, MaterialsDataSource> {
  constructor(
    repository: MaterialsDataSource = new MaterialsRepository(),
    private readonly access: RecipeAccessPolicy = new RecipeAccess(),
  ) {
    super(repository, {
      userForeignKey: 'materials_user_id_fkey',
      uniqueNameIndex: 'materials_user_name_lower_key',
      notFound: materialNotFoundError,
      duplicateName: () => new AppError(
        'Já existe um material com este nome.',
        409,
        'MATERIAL_ALREADY_EXISTS',
      ),
    });
  }

  async delete(id: number, userId: number): Promise<void> {
    await this.get(id, userId);
    try {
      await super.delete(id, userId);
    } catch (error) {
      if (isForeignKeyViolation(error, 'recipe_materials_material_id_fkey')) {
        throw new AppError(
          'O material não pode ser excluído porque está associado a receitas, inclusive da lixeira.',
          409,
          'MATERIAL_IN_USE',
        );
      }
      this.rethrowWriteError(error);
    }
  }

  async listRecipeMaterials(recipeId: number, userId: number): Promise<RecipeMaterial[]> {
    await this.access.assertCanRead(userId, recipeId);
    return this.repository.findByRecipeId(recipeId, userId);
  }

  async attachMaterialToRecipe(
    recipeId: number,
    materialId: number,
    userId: number,
    input: RecipeMaterialWriteData,
  ): Promise<RecipeMaterial> {
    await this.access.assertCanManage(userId, recipeId);
    await this.get(materialId, userId);

    try {
      return await this.repository.attachToRecipe(
        userId,
        recipeId,
        materialId,
        this.normalizeRecipeMaterialInput(input),
      );
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async updateRecipeMaterial(
    recipeId: number,
    materialId: number,
    userId: number,
    input: RecipeMaterialWriteData,
  ): Promise<RecipeMaterial> {
    await this.access.assertCanManage(userId, recipeId);
    await this.get(materialId, userId);

    const material = await this.repository.updateRecipeMaterial(
      userId,
      recipeId,
      materialId,
      this.normalizeRecipeMaterialInput(input),
    );
    if (!material) throw this.recipeMaterialNotFoundError();
    return material;
  }

  async detachMaterialFromRecipe(
    recipeId: number,
    materialId: number,
    userId: number,
  ): Promise<void> {
    await this.access.assertCanManage(userId, recipeId);
    await this.get(materialId, userId);
    await this.repository.detachFromRecipe(userId, recipeId, materialId);
  }

  private normalizeRecipeMaterialInput(input: RecipeMaterialWriteData): RecipeMaterialWriteData {
    return {
      quantity: input.quantity,
      notes: input.notes?.trim() || null,
    };
  }

  protected rethrowWriteError(error: unknown): never {
    if (isUniqueViolation(error, 'recipe_materials_pkey')) {
      throw new AppError('Este material já está associado à receita.', 409, 'MATERIAL_ALREADY_LINKED');
    }
    if (isForeignKeyViolation(error, 'recipe_materials_recipe_id_fkey')) {
      throw recipeNotFoundError();
    }
    if (isForeignKeyViolation(error, 'recipe_materials_material_id_fkey')) throw materialNotFoundError();
    super.rethrowWriteError(error);
  }

  private recipeMaterialNotFoundError(): AppError {
    return new AppError(
      'O material não está associado a esta receita.',
      404,
      'RECIPE_MATERIAL_NOT_FOUND',
    );
  }
}
