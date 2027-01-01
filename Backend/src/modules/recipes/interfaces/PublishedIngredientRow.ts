import type { IngredientDrawing } from '../recipe.types.js';

export interface PublishedIngredientRow {
  recipe_id: string;
  name: string;
  quantity: string;
  is_optional: boolean;
  drawing: IngredientDrawing | null;
  position: number;
}
