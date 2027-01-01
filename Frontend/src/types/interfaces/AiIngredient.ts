import type { IngredientDrawingKey } from '../cooking';

export interface AiIngredient {
  name: string;
  quantity: string;
  optional: boolean;
  drawing?: IngredientDrawingKey | null;
}
