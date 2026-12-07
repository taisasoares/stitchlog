import { RecipeAccess } from './recipe-access';

export function fakeRecipeAccess(owners: Map<number, number>): RecipeAccess {
  return new RecipeAccess({
    findAccessById: async (id) => {
      const ownerId = owners.get(id);
      return ownerId === undefined ? null : { ownerId, deletedAt: null };
    },
  });
}
