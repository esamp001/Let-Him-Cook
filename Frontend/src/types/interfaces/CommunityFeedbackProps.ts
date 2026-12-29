import type { RecipeFeedback } from './RecipeFeedback';

export interface CommunityFeedbackProps {
  recipeId: string;
  feedback: RecipeFeedback;
  onFeedbackChange: (feedback: RecipeFeedback) => void;
}
