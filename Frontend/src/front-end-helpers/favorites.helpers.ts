/**
 * Name: isSameRecipeId.
 * Returns: True when both IDs point to the same recipe.
 * Parameters: two app-wide recipe IDs such as 'themealdb:52772', 'community:<uuid>', or '52772'.
 * Description: Chat recipes use TheMealDB's plain numeric ID while Explore adds the source, so both forms must match.
 */
export const isSameRecipeId = (firstId: string, secondId: string) => firstId.replace(/^themealdb:/, '') === secondId.replace(/^themealdb:/, '');
