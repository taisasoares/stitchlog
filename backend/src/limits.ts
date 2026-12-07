export const FIELD_LIMITS = {
  categoryName: 100,
  tagName: 80,
  materialName: 120,
  materialNotes: 300,
  recipeTitle: 200,
  recipeDescription: 5000,
  userName: 100,
  email: 200,
  passwordMinLength: 8,
  passwordMaxBytes: 72,
} as const;

export const MAX_INTEGER = 2_147_483_647;

export const MAX_RECIPE_IMAGE_SIZE = 5 * 1024 * 1024;
export const RECIPE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
