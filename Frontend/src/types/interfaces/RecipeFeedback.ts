import type { CommunityRecipeStatus, RecipeReaction } from '../community';

export interface RecipeFeedback {
  helpfulCount: number;
  notHelpfulCount: number;
  myReaction: RecipeReaction | null;
  hasOpenReport: boolean;
  isOwner: boolean;
  status: CommunityRecipeStatus;
}
