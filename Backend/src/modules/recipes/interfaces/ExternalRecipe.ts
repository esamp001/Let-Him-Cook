import type { BrowseRecipe } from './BrowseRecipe.js';
import type { ExternalRecipeIngredient } from './ExternalRecipeIngredient.js';

export interface ExternalRecipe {
  id: string;
  title: string;
  area: string | null;
  category: string | null;
  imageUrl: string | null;
  videoUrl: string | null;
  ingredients: ExternalRecipeIngredient[];
  steps: string[];
  // Set only for a published community recipe; otherwise the recipe comes from TheMealDB.
  communityRecipe?: BrowseRecipe;
}
