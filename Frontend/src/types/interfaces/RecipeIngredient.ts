import type { IngredientDrawingKey } from '../cooking';

export interface RecipeIngredient {
  name: string;
  quantity?: string;
  isOwned?: boolean;
  isOptional?: boolean;
  // The drawing chosen for cooking mode. Without one, the name decides.
  drawing?: IngredientDrawingKey | null;
}
