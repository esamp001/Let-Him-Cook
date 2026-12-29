/**
 * Name: getCanonicalRecipeKey.
 * Returns: The recipe key with its source, such as 'themealdb:52772' or 'community:<uuid>'.
 * Parameters: recipeId, an app-wide recipe ID that may be TheMealDB's plain numeric ID.
 * Description: Matches the keys the API uses for save counts.
 */
export const getCanonicalRecipeKey = (recipeId: string) => /^[0-9]+$/.test(recipeId) ? `themealdb:${recipeId}` : recipeId;

/**
 * Name: isSameRecipeId.
 * Returns: True when both IDs point to the same recipe.
 * Parameters: two app-wide recipe IDs such as 'themealdb:52772', 'community:<uuid>', or '52772'.
 * Description: Chat recipes use TheMealDB's plain numeric ID while Explore adds the source, so both forms must match.
 */
export const isSameRecipeId = (firstId: string, secondId: string) => getCanonicalRecipeKey(firstId) === getCanonicalRecipeKey(secondId);

/**
 * Name: formatSaveCount.
 * Returns: A short number such as '86' or '1.2K'.
 * Parameters: saveCount, how many people saved a recipe.
 * Description: Keeps large counts short enough to fit inside the heart button.
 */
export const formatSaveCount = (saveCount: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(saveCount);
