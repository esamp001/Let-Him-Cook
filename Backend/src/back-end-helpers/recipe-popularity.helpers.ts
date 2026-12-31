import type { BrowseRecipe } from '../modules/recipes/interfaces/BrowseRecipe.js';

// An ingredient used by more than 5% of all recipes is a staple.
const stapleShare = 0.05;

/**
 * Name: getCanonicalRecipeKey.
 * Returns: The recipe key with its source, such as 'themealdb:52772' or 'community:<uuid>'.
 * Parameters: recipeKey, a saved recipe key that may be TheMealDB's plain numeric ID.
 * Description: Chat saves plain TheMealDB IDs while Explore adds the source, so both must count as one recipe.
 */
export const getCanonicalRecipeKey = (recipeKey: string): string => /^[0-9]+$/.test(recipeKey) ? `themealdb:${recipeKey}` : recipeKey;

/**
 * Name: sortByMostSaved.
 * Returns: A new list with the most-saved recipes first.
 * Parameters: Catalog recipes and save counts by canonical recipe key.
 * Description: Sorts by saves, then title, so recipes with the same number of saves stay in A to Z order.
 */
export const sortByMostSaved = (recipes: BrowseRecipe[], saveCounts: Record<string, number>): BrowseRecipe[] => (
  [...recipes].sort((first, second) => (saveCounts[second.id] ?? 0) - (saveCounts[first.id] ?? 0) || first.title.localeCompare(second.title))
);

/**
 * Name: getPopularRecipes.
 * Returns: The most-saved recipes, up to the limit.
 * Parameters: Catalog recipes, save counts by canonical recipe key, and the number of recipes to return.
 * Description: Takes the first recipes by saves, so recipes without saves fill the remaining places.
 */
export const getPopularRecipes = (recipes: BrowseRecipe[], saveCounts: Record<string, number>, limit: number): BrowseRecipe[] => (
  sortByMostSaved(recipes, saveCounts).slice(0, limit)
);

/**
 * Name: getSearchSuggestions.
 * Returns: Up to the limit of searches, such as "lamb mince + romano pepper".
 * Parameters: popularRecipes shown on Home; allRecipes in the catalog; limit.
 * Description: Uses the first two ingredients of each popular recipe, without staples such as salt that a large share of all recipes use.
 */
export const getSearchSuggestions = (popularRecipes: BrowseRecipe[], allRecipes: BrowseRecipe[], limit: number): string[] => {
  const recipeCounts = new Map<string, number>();

  for (const recipe of allRecipes) {
    for (const name of new Set(recipe.ingredients.map((ingredient) => ingredient.name.toLowerCase()))) {
      recipeCounts.set(name, (recipeCounts.get(name) ?? 0) + 1);
    }
  }

  const suggestions = popularRecipes
    .map((recipe) => [...new Set(recipe.ingredients.map((ingredient) => ingredient.name.toLowerCase()))]
      .filter((name) => (recipeCounts.get(name) ?? 0) <= allRecipes.length * stapleShare)
      .slice(0, 2)
      .join(' + '))
    .filter(Boolean);

  return [...new Set(suggestions)].slice(0, limit);
};
