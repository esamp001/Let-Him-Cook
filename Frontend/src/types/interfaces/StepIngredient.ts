import type { IngredientDrawingKey } from '../cooking';

export interface StepIngredient {
  name: string;
  amount: string;
  drawing: IngredientDrawingKey;
}
