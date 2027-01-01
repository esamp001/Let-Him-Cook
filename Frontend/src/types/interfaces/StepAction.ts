import type { ActionRule } from './ActionRule';

export interface StepAction {
  rule: ActionRule;
  // The positions in the recipe's ingredient list of the food it is done to.
  ingredientIndexes: number[];
}
