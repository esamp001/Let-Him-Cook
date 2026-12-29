import type { BrowseRecipe } from '../modules/recipes/interfaces/BrowseRecipe.js';

/**
 * Name: getCanonicalRecipeKey.
 * Returns: The recipe key with its source, such as 'themealdb:52772' or 'community:<uuid>'.
 * Parameters: recipeKey, a saved recipe key that may be TheMealDB's plain numeric ID.
 * Description: Chat saves plain TheMealDB IDs while Explore adds the source, so both must count as one recipe.
 */
export const getCanonicalRecipeKey = (recipeKey: string): string => /^[0-9]+$/.test(recipeKey) ? `themealdb:${recipeKey}` : recipeKey;

/**
 * Name: getPopularRecipes.
 * Returns: The most-saved recipes, up to the limit.
 * Parameters: Catalog recipes, save counts by canonical recipe key, and the number of recipes to return.
 * Description: Sorts by saves, then title, so recipes without saves fill the remaining places.
 */
export const getPopularRecipes = (recipes: BrowseRecipe[], saveCounts: Record<string, number>, limit: number): BrowseRecipe[] => (
  [...recipes]
    .sort((first, second) => (saveCounts[second.id] ?? 0) - (saveCounts[first.id] ?? 0) || first.title.localeCompare(second.title))
    .slice(0, limit)
);
