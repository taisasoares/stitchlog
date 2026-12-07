import { recipeNotFoundError } from '../errors/not-found';
import { RecipesRepository } from '../recipes/recipes.repository';

type RecipeAccessSource = Pick<RecipesRepository, 'findAccessById'>;

export class RecipeAccess {
  constructor(private readonly source: RecipeAccessSource = new RecipesRepository()) {}

  async assertCanRead(userId: number, recipeId: number): Promise<void> {
    await this.assertOwnsActiveRecipe(userId, recipeId);
  }

  async assertCanManage(userId: number, recipeId: number): Promise<void> {
    await this.assertOwnsActiveRecipe(userId, recipeId);
  }

  private async assertOwnsActiveRecipe(userId: number, recipeId: number): Promise<void> {
    const recipe = await this.source.findAccessById(recipeId);
    if (!recipe || recipe.ownerId !== userId || recipe.deletedAt !== null) {
      throw recipeNotFoundError();
    }
  }
}
