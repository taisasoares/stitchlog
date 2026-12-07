import { RecipeAccess } from '../access/recipe-access';
import { ContentRepository } from './content.repository';
import { toContentView } from './content.view';

type ContentDataSource = Pick<ContentRepository, 'findCurrent'>;
type RecipeAccessPolicy = Pick<RecipeAccess, 'assertCanRead'>;

export class ContentService {
  constructor(
    private readonly repository: ContentDataSource = new ContentRepository(),
    private readonly access: RecipeAccessPolicy = new RecipeAccess(),
  ) {}

  async getRecipeContent(recipeId: number, userId: number) {
    await this.access.assertCanRead(userId, recipeId);
    const stored = await this.repository.findCurrent(recipeId);
    return toContentView(
      stored?.versionId ?? null,
      stored?.content ?? { glossary: [], sections: [] },
    );
  }
}
