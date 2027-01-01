import type { IngredientDrawing } from '../recipe.types.js';

export interface BrowseRecipe {
  id: string;
  title: string;
  description: string;
  cuisine: string | null;
  imageUrl: string | null;
  cookingTimeMinutes: number | null;
  difficulty: 'Easy' | 'Medium' | 'Hard' | null;
  ingredients: { name: string; quantity: string; isOptional: boolean; drawing?: IngredientDrawing | null }[];
  steps: string[];
  source: 'themealdb' | 'community';
  sourceUrl: string | null;
  // TheMealDB's YouTube tutorial. A TikTok recipe's video is its sourceUrl.
  videoUrl: string | null;
  // The TikTok to credit while the photo is its cover.
  coverSourceUrl: string | null;
}
