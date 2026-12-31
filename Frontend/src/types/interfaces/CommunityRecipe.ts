import type { CommunityRecipeStatus } from '../community';
import type { BrowseRecipe } from './BrowseRecipe';

export interface CommunityRecipe extends BrowseRecipe {
  recipeId: string;
  // The TikTok to credit while the photo is its cover.
  coverSourceUrl: string | null;
  status: CommunityRecipeStatus;
  helpfulCount: number;
  notHelpfulCount: number;
  submittedAt: string | null;
  publishedAt: string | null;
}
