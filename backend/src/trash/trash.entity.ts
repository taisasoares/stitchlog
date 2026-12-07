import { RecipeDifficulty } from '../recipes/recipes.constants';
import { Recipe } from '../recipes/recipes.entity';

export class TrashedRecipe extends Recipe {
  constructor(
    id: number,
    title: string,
    description: string | null,
    difficulty: RecipeDifficulty,
    categoryId: number | null,
    category: string | null,
    createdAt: Date,
    public readonly deleted_at: Date,
  ) {
    super(id, title, description, difficulty, categoryId, category, createdAt);
  }
}
