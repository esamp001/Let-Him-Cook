import type { RecipePhotoResult } from './RecipePhotoResult.js';

export interface SavedRecipePhoto {
  photoResult: RecipePhotoResult;
  oldFileKey: string | null;
}
