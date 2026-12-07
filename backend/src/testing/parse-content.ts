import assert from 'node:assert/strict';
import { RecipeContent } from '../recipe-content/content.types';
import { parseRecipeContent } from '../recipe-content/content.validator';

export function parseContent(input: unknown, createKey?: () => string): RecipeContent {
  const result = parseRecipeContent(input, createKey);
  assert.equal(result.ok, true, JSON.stringify(result));
  return (result as { content: RecipeContent }).content;
}
