import type { z } from 'zod';
import type { ingredientDrawingSchema } from './recipe.schemas.js';

export type IngredientDrawing = z.infer<typeof ingredientDrawingSchema>;

// English names by lowercase Tagalog word, from the ingredient_translations table.
export type IngredientTranslations = Map<string, string[]>;
