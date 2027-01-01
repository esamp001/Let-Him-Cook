import type { IngredientDrawingKey } from '../cooking';

export interface DraftIngredient {
  name: string;
  quantity: string;
  optional: boolean;
  // What the AI calls this food in English, used only to choose the first drawing.
  englishName?: string;
  // Empty when no drawing surely fits.
  drawing?: IngredientDrawingKey | null;
  // True when the owner picked the drawing, so a new name keeps it.
  isDrawingChosen?: boolean;
  // True when the app does not know this food, so it may be a misheard word.
  needsCheck?: boolean;
  // True when the user marked it. It is not saved, and the admins are asked about it.
  isNotFood?: boolean;
}
