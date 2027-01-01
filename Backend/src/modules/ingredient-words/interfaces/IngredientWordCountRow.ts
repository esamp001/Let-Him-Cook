import type { IngredientWordStatus } from '../ingredient-word.types.js';

export interface IngredientWordCountRow {
  word: string;
  status: IngredientWordStatus;
  request_count: string;
}
