import type { IngredientWordStatus } from '../ingredient-word.types.js';

export interface IngredientWordItem {
  word: string;
  status: IngredientWordStatus;
  requestCount: number;
}
