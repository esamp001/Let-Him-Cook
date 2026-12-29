import type { CommunityRecipeStatus } from '../community.types.js';

export interface RecipePhotoResult {
  imageUrl: string | null;
  status: CommunityRecipeStatus;
}
