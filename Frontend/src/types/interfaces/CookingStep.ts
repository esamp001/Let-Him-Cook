import type { CookingScene } from './CookingScene';
import type { StepDuration } from './StepDuration';
import type { StepIngredient } from './StepIngredient';

export interface CookingStep {
  text: string;
  label: string;
  ingredients: StepIngredient[];
  scene: CookingScene;
  durations: StepDuration[];
}
