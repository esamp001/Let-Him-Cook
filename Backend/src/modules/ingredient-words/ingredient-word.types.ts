import type { z } from 'zod';
import type { ingredientWordDecisionSchema, ingredientWordStatusSchema } from './ingredient-word.schemas.js';

export type IngredientWordStatus = z.infer<typeof ingredientWordStatusSchema>;
export type IngredientWordDecision = z.infer<typeof ingredientWordDecisionSchema>['status'];
