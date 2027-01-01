import type { IngredientDrawingKey } from '../cooking';

export interface BrowseRecipe {
  id: string;
  title: string;
  description: string;
  cuisine: string | null;
  imageUrl: string | null;
  cookingTimeMinutes: number | null;
  difficulty: 'Easy' | 'Medium' | 'Hard' | null;
  ingredients: { name: string; quantity: string; isOptional: boolean; drawing?: IngredientDrawingKey | null }[];
  steps: string[];
  source: 'themealdb' | 'community';
  sourceUrl: string | null;
  videoUrl: string | null;
  // The TikTok to credit while the photo is its cover.
  coverSourceUrl: string | null;
}
