import type { IngredientDrawingKey } from '../cooking';

export interface FoodRowProps {
  drawings: IngredientDrawingKey[];
  center: number;
  bottom: number;
  // The size when there are one, two, or three drawings.
  sizes: readonly [number, number, number];
}
