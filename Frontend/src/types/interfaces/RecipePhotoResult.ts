import type { CommunityRecipeStatus } from '../community';

export interface RecipePhotoResult {
  imageUrl: string | null;
  status: CommunityRecipeStatus;
}
