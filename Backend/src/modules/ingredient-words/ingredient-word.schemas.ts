import { z } from 'zod';
import { normalizeIngredientWord } from '../../back-end-helpers/ingredient-word.helpers.js';

export const ingredientWordSchema = z.string().trim().max(200).transform(normalizeIngredientWord).pipe(z.string().min(1).max(200));
export const ingredientWordStatusSchema = z.enum(['requested', 'not_food', 'food']);

export const ingredientWordRequestSchema = z.object({
  words: z.array(ingredientWordSchema).min(1).max(30),
});

export const ingredientWordListQuerySchema = z.object({
  status: ingredientWordStatusSchema.default('requested'),
});

export const ingredientWordParamsSchema = z.object({
  word: ingredientWordSchema,
});

export const ingredientWordDecisionSchema = z.object({
  status: z.enum(['not_food', 'food']),
});
