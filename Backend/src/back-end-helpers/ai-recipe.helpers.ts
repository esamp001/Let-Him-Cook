import type { CookingPlan, RecipeDraft } from '../modules/ai/ai.types.js';
import type { BrowseRecipe } from '../modules/recipes/interfaces/BrowseRecipe.js';
import type { ExternalRecipe } from '../modules/recipes/interfaces/ExternalRecipe.js';
import type { IngredientTranslations } from '../modules/recipes/recipe.types.js';
import { getBroaderIngredients, isSameIngredient, usesIngredient } from './ingredient-match.helpers.js';

const draftCuisineValues = ['any', 'filipino', 'asian', 'italian', 'western', 'other'] as const;

/**
 * Name: normalizeIngredient.
 * Returns: A trimmed, lowercase ingredient name.
 * Parameters: ingredient text to normalize.
 * Description: Makes ingredient comparisons case- and whitespace-insensitive.
 */
export const normalizeIngredient = (ingredient: string) => ingredient.trim().toLowerCase();

/**
 * Name: getDraftCuisine.
 * Returns: A supported recipe-draft cuisine value.
 * Parameters: optional raw cuisine text.
 * Description: Normalizes recognized cuisine values and falls back to other.
 */
const getDraftCuisine = (rawCuisine: string | undefined): RecipeDraft['cuisine'] => {
  const normalizedCuisine = rawCuisine?.trim().toLowerCase();
  return draftCuisineValues.includes(normalizedCuisine as RecipeDraft['cuisine'])
    ? normalizedCuisine as RecipeDraft['cuisine']
    : 'other';
};

/**
 * Name: getCookingTimeMinutes.
 * Returns: Total cooking minutes or null.
 * Parameters: raw cooking-time text.
 * Description: Extracts hour and minute values from a recipe metadata line.
 */
const getCookingTimeMinutes = (rawText: string) => {
  const hours = Number(rawText.match(/(\d+)\s*(?:hours?|hrs?)/i)?.[1] ?? 0);
  const minutes = Number(rawText.match(/(\d+)\s*(?:minutes?|mins?)/i)?.[1] ?? 0);
  const total = (hours * 60) + minutes;
  return total > 0 ? total : null;
};

/**
 * Name: parseIngredient.
 * Returns: A structured ingredient with name, quantity, and optional flag.
 * Parameters: one ingredient-list line.
 * Description: Converts a simple bullet ingredient entry into recipe-draft data.
 */
const parseIngredient = (line: string) => {
  const cleaned = line.replace(/^[-*•]\s*/, '').trim();
  const optional = /,?\s*optional$/i.test(cleaned);
  const withoutOptional = cleaned.replace(/,?\s*optional$/i, '').trim();
  const quantityMatch = withoutOptional.match(/^((?:\d+(?:[/.]\d+)?|½|¼|¾|⅓|⅔)(?:\s*(?:kg|g|grams?|cups?|tablespoons?|tbsp\.?|teaspoons?|tsp\.?|cloves?|pieces?|medium|large|small|litres?|liters?|l|ml))?)\s+(.+)$/i);

  return {
    name: quantityMatch?.[2] ?? withoutOptional,
    quantity: quantityMatch?.[1] ?? 'Not specified',
    optional,
    englishName: '',
  };
};

/**
 * Name: parseStructuredRecipeDraft.
 * Returns: A recipe draft or null when the text is not structured enough.
 * Parameters: raw user-supplied recipe text.
 * Description: Parses titled ingredient bullets and numbered steps without AI.
 */
export const parseStructuredRecipeDraft = (rawText: string): RecipeDraft | null => {
  const lines = rawText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const ingredientsIndex = lines.findIndex((line) => /^ingredients?:?$/i.test(line));
  const stepsIndex = lines.findIndex((line) => /^(instructions|steps|directions):?$/i.test(line));

  if (ingredientsIndex < 1 || stepsIndex <= ingredientsIndex + 1) return null;

  const title = lines.slice(0, ingredientsIndex).find((line) => !/^(cuisine|cooking time|difficulty):/i.test(line));
  const ingredientLines = lines.slice(ingredientsIndex + 1, stepsIndex).filter((line) => /^[-*•]/.test(line));
  const metadataIndex = lines.findIndex((line, index) => index > stepsIndex && /^(cuisine|cooking time|difficulty):/i.test(line));
  const stepLines = lines.slice(stepsIndex + 1, metadataIndex === -1 ? undefined : metadataIndex).filter((line) => /^\d+[.)]\s+/.test(line));

  if (!title || ingredientLines.length === 0 || stepLines.length === 0) return null;

  const cuisineLine = lines.find((line) => /^cuisine:/i.test(line));
  const cookingTimeLine = lines.find((line) => /^cooking time:/i.test(line));
  const difficultyLine = lines.find((line) => /^difficulty:/i.test(line));
  const difficulty = difficultyLine?.replace(/^difficulty:\s*/i, '').trim().toLowerCase();

  return {
    title,
    description: `${title} imported from your recipe text.`,
    cuisine: getDraftCuisine(cuisineLine?.replace(/^cuisine:\s*/i, '')),
    cookingTimeMinutes: getCookingTimeMinutes(cookingTimeLine?.replace(/^cooking time:\s*/i, '') ?? ''),
    difficulty: difficulty === 'easy' ? 'Easy' : difficulty === 'medium' ? 'Medium' : difficulty === 'hard' ? 'Hard' : null,
    ingredients: ingredientLines.map(parseIngredient),
    steps: stepLines.map((line) => line.replace(/^\d+[.)]\s+/, '').trim()),
  };
};

/**
 * Name: hasNewPlanDetails.
 * Returns: True when the next plan has an ingredient, preference, or cuisine that the previous plan did not.
 * Parameters: plan before the latest message and plan after it.
 * Description: Decides when to offer a recipe search, so small talk does not repeat the offer.
 */
export const hasNewPlanDetails = (previousPlan: CookingPlan, nextPlan: CookingPlan) => {
  const previousDetails = new Set([...previousPlan.ingredients, ...previousPlan.preferences].map(normalizeIngredient));

  return previousPlan.cuisine !== nextPlan.cuisine
    || [...nextPlan.ingredients, ...nextPlan.preferences].some((detail) => !previousDetails.has(normalizeIngredient(detail)));
};

/**
 * Name: formatExternalRecipeExplanation.
 * Returns: A conversational explanation containing only verified recipe facts.
 * Parameters: cooking plan, external recipes, AI-selected recipe IDs, and saved English names by word.
 * Description: Validates selected IDs and describes ingredient matches computed from supplied data.
 */
export const formatExternalRecipeExplanation = (plan: CookingPlan, recipes: ExternalRecipe[], selectedRecipeIds: string[], translations: IngredientTranslations = new Map()) => {
  const selectedIdSet = new Set(selectedRecipeIds);
  const selectedRecipes = recipes.filter((recipe) => selectedIdSet.has(recipe.id)).slice(0, 2);
  const recipesToExplain = selectedRecipes.length > 0 ? selectedRecipes : recipes.slice(0, 2);
  const explanations = recipesToExplain.map((recipe) => {
    const matchingIngredients = recipe.ingredients
      .map((ingredient) => ingredient.name)
      .filter((ingredient) => plan.ingredients.some((requested) => usesIngredient(ingredient, requested, translations)));

    return matchingIngredients.length > 0
      ? `${recipe.title} includes ${matchingIngredients.join(', ')} from your ingredients.`
      : `${recipe.title} is one of the available recipe matches.`;
  });

  return `I found ${recipes.length} matching ${recipes.length === 1 ? 'recipe' : 'recipes'} for you. ${explanations.join(' ')}`;
};

/**
 * Name: formatCuisineName.
 * Returns: A user-friendly cuisine label.
 * Parameters: cuisine value from a cooking plan.
 * Description: Capitalizes named cuisines and formats any cuisine naturally.
 */
export const formatCuisineName = (cuisine: CookingPlan['cuisine']) => cuisine === 'any' ? 'any cuisine' : `${cuisine[0].toUpperCase()}${cuisine.slice(1)}`;

/**
 * Name: formatNoRecipeMatchReply.
 * Returns: A source-miss message appropriate for the requested cuisine.
 * Parameters: Cuisine from the current cooking plan.
 * Description: Explains that no sourced recipe matched before offering explicit fallback choices.
 */
export const formatNoRecipeMatchReply = (cuisine: CookingPlan['cuisine']) => cuisine === 'any'
  ? "I couldn't find source recipes that match your current ingredients. You can create your own version and save it to My recipes."
  : `I couldn't find ${formatCuisineName(cuisine)} recipes that match your current ingredients. What would you like to do?`;

/**
 * Name: getFallbackOptions.
 * Returns: Available fallback choices for a source search with no matches.
 * Parameters: plan, the cooking plan that found no recipes.
 * Description: Offers relevant source-search alternatives and a path to create a personal recipe draft.
 */
export const getFallbackOptions = ({ cuisine, ingredients }: CookingPlan) => {
  const broaderIngredients = getBroaderIngredients(ingredients);

  return [
    ...(broaderIngredients ? [{ id: 'broaden_ingredients' as const, label: `Show recipes with ${broaderIngredients.join(', ')}` }] : []),
    ...(cuisine === 'any' ? [] : [
      { id: 'relax_ingredients' as const, label: `${formatCuisineName(cuisine)} recipes — extra ingredients OK` },
      { id: 'relax_cuisine' as const, label: 'Keep my ingredients — any cuisine' },
    ]),
    { id: 'add_recipe' as const, label: 'Create your own version' },
  ];
};

/**
 * Name: toCommunitySourceRecipe.
 * Returns: A community recipe in the shape that chat search and ranking use.
 * Parameters: recipe, a published community recipe.
 * Description: Lets community and TheMealDB recipes go through the same matching and ranking.
 */
export const toCommunitySourceRecipe = (recipe: BrowseRecipe): ExternalRecipe => ({
  id: recipe.id,
  title: recipe.title,
  area: recipe.cuisine,
  category: null,
  videoUrl: recipe.videoUrl,
  imageUrl: recipe.imageUrl,
  ingredients: recipe.ingredients.map(({ name, quantity }) => ({ name, quantity })),
  steps: recipe.steps,
  communityRecipe: recipe,
});

/**
 * Name: toExternalChatRecipe.
 * Returns: A sourced recipe formatted for chat display.
 * Parameters: recipe from TheMealDB or the community; availableIngredients from the cooking plan; translations, saved English names by word.
 * Description: Maps recipe data, keeps its source, and calculates owned and missing ingredients.
 */
export const toExternalChatRecipe = ({ communityRecipe, ...externalRecipe }: ExternalRecipe, availableIngredients: string[], translations: IngredientTranslations = new Map()) => {
  const ingredients = externalRecipe.ingredients.map((ingredient, index) => ({
    name: ingredient.name,
    quantity: ingredient.quantity || 'Not listed',
    optional: communityRecipe?.ingredients[index]?.isOptional ?? false,
    drawing: communityRecipe?.ingredients[index]?.drawing ?? null,
  }));
  const isAvailable = (name: string) => availableIngredients.some((available) => isSameIngredient(name, available, translations));
  const mealDbDescription = externalRecipe.area ? `${externalRecipe.area} recipe provided by TheMealDB.` : 'Recipe provided by TheMealDB.';

  return {
    id: externalRecipe.id,
    title: externalRecipe.title,
    description: communityRecipe ? communityRecipe.description : mealDbDescription,
    cookingTimeMinutes: communityRecipe?.cookingTimeMinutes ?? null,
    difficulty: communityRecipe?.difficulty ?? null,
    ingredients,
    steps: externalRecipe.steps,
    videoSearchQuery: externalRecipe.title,
    recommendationReason: communityRecipe ? 'Shared by the Let Him Cook community.' : 'Found in TheMealDB using your cooking plan.',
    source: communityRecipe ? 'community' as const : 'themealdb' as const,
    sourceUrl: communityRecipe?.sourceUrl ?? null,
    videoUrl: externalRecipe.videoUrl,
    coverSourceUrl: communityRecipe?.coverSourceUrl ?? null,
    alreadyHave: ingredients.filter(({ name }) => isAvailable(name)),
    missingIngredients: ingredients.filter(({ name, optional }) => !optional && !isAvailable(name)),
    imageUrl: externalRecipe.imageUrl,
  };
};
