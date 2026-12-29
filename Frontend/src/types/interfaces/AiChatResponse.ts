import type { AiRecipe } from './AiRecipe';
import type { CookingPlan } from './CookingPlan';
import type { FallbackOption } from './FallbackOption';

export interface AiChatResponse {
  data?: {
    reply: string;
    action: 'choose_fallback' | 'generate_recipe' | 'answer';
    plan: CookingPlan;
    followUpOptions: string[];
    fallbackOptions: FallbackOption[];
    offerRecipeSearch: boolean;
    recipes: AiRecipe[];
  };
  error?: { message?: string };
}
