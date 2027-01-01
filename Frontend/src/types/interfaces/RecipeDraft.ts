import type { RecipeCuisine } from '../recipe';
import type { DraftIngredient } from './DraftIngredient';
import type { Recipe } from './Recipe';

export interface RecipeDraft {
  title: string;
  description: string;
  cuisine: RecipeCuisine;
  cookingTimeMinutes: number | null;
  difficulty: Recipe['difficulty'];
  ingredients: DraftIngredient[];
  steps: string[];
  // The time in the video for every step, in the same order as steps.
  stepTimes: (number | null)[];
  // False while the times are only suggestions. Only checked times are saved.
  areTimesChecked: boolean;
}
