import { RecipeDifficulty } from './recipes.constants';
import { Recipe } from './recipes.entity';

export interface RecipeRow {
  id: number;
  title: string;
  description: string | null;
  difficulty: RecipeDifficulty;
  category_id: number | null;
  category: string | null;
  created_at: Date;
}

export const RECIPE_COLUMNS = `
  r.id, r.title, r.description, r.difficulty, r.category_id,
  c.name AS category, r.created_at
`;

export const RECIPE_JOINS = `
  LEFT JOIN categories c ON c.id = r.category_id
`;

export function recipeFields(row: RecipeRow): ConstructorParameters<typeof Recipe> {
  return [
    row.id,
    row.title,
    row.description,
    row.difficulty,
    row.category_id,
    row.category,
    row.created_at,
  ];
}

export function toRecipe(row: RecipeRow): Recipe {
  return new Recipe(...recipeFields(row));
}
