import type { BrowseRecipe } from '../../recipes/interfaces/BrowseRecipe.js';
import type { CommunityRecipeStatus } from '../community.types.js';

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
