import type { IngredientDrawingKey } from '../cooking';

export interface IngredientDrawingProps {
  drawing: IngredientDrawingKey;
  size: number;
  // The place inside a larger drawing.
  x?: number;
  y?: number;
}
