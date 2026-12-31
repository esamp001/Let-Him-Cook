import type { CommunityRecipeStatus, RecipeReaction } from '../community.types.js';

export interface RecipeFeedback {
  helpfulCount: number;
  notHelpfulCount: number;
  myReaction: RecipeReaction | null;
  hasOpenReport: boolean;
  isOwner: boolean;
  status: CommunityRecipeStatus;
  // The TikTok to credit while the photo is its cover.
  coverSourceUrl: string | null;
}
