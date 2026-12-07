import { recipeNotFoundError, tagNotFoundError } from '../errors/not-found';
import { RecipeAccess } from '../access/recipe-access';
import { AppError } from '../errors/AppError';
import { isForeignKeyViolation } from '../errors/pg-errors';
import { NamedCatalogData, NamedCatalogService } from '../named-catalog/named-catalog.service';
import { Tag } from './tags.entity';
import { TagsRepository } from './tags.repository';

type TagsDataSource = NamedCatalogData<Tag>
  & Pick<TagsRepository, 'findByRecipeId' | 'attachToRecipe' | 'detachFromRecipe'>;
type RecipeAccessPolicy = Pick<RecipeAccess, 'assertCanRead' | 'assertCanManage'>;

export class TagsService extends NamedCatalogService<Tag, TagsDataSource> {
  constructor(
    repository: TagsDataSource = new TagsRepository(),
    private readonly access: RecipeAccessPolicy = new RecipeAccess(),
  ) {
    super(repository, {
      userForeignKey: 'tags_user_id_fkey',
      uniqueNameIndex: 'tags_user_name_lower_key',
      notFound: tagNotFoundError,
      duplicateName: () => new AppError('Já existe uma tag com este nome.', 409, 'TAG_ALREADY_EXISTS'),
    });
  }

  async listRecipeTags(recipeId: number, userId: number): Promise<Tag[]> {
    await this.access.assertCanRead(userId, recipeId);
    return this.repository.findByRecipeId(recipeId, userId);
  }

  async attachTagToRecipe(recipeId: number, tagId: number, userId: number): Promise<void> {
    await this.access.assertCanManage(userId, recipeId);
    await this.get(tagId, userId);

    try {
      await this.repository.attachToRecipe(userId, recipeId, tagId);
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async detachTagFromRecipe(recipeId: number, tagId: number, userId: number): Promise<void> {
    await this.access.assertCanManage(userId, recipeId);
    await this.get(tagId, userId);
    await this.repository.detachFromRecipe(userId, recipeId, tagId);
  }

  protected rethrowWriteError(error: unknown): never {
    if (isForeignKeyViolation(error, 'recipe_tags_recipe_id_fkey')) {
      throw recipeNotFoundError();
    }
    if (isForeignKeyViolation(error, 'recipe_tags_tag_id_fkey')) throw tagNotFoundError();
    super.rethrowWriteError(error);
  }
}
