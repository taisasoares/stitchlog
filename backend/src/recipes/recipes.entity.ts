import { RecipeDifficulty } from './recipes.constants';

export class Recipe {
  constructor(
    public readonly id: number,
    public readonly title: string,
    public readonly description: string | null,
    public readonly difficulty: RecipeDifficulty,
    public readonly category_id: number | null,
    public readonly category: string | null,
    public readonly created_at: Date,
  ) {}
}
