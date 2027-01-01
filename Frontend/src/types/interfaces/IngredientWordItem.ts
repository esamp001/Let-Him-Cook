import type { IngredientWordStatus } from '../community';

export interface IngredientWordItem {
  word: string;
  status: IngredientWordStatus;
  requestCount: number;
}
