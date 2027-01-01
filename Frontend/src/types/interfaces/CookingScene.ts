import type { CookingAction, Cookware, IngredientDrawingKey } from '../cooking';

export interface CookingScene {
  cookware: Cookware;
  // Null when the step does not say what to do in a way the app knows.
  action: CookingAction | null;
  // The food that the action is done to. Empty when the step does not name it, so no food is guessed.
  drawings: IngredientDrawingKey[];
  // True while the cookware is only heating up, so it is drawn without any food.
  isEmpty?: boolean;
}
