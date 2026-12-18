import { useLocalSearchParams } from 'expo-router';
import { parseId } from '@web/domain/routeId';

import { RecipeEditor } from '../../../../features/recipes/editor/RecipeEditor';

export default function EditRecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipeId = parseId(id);
  return <RecipeEditor invalid={recipeId === null} key={id} recipeId={recipeId} />;
}
