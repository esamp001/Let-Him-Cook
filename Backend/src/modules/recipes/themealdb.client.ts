import { env } from '../../config/env.js';
import { isSameIngredient, usesIngredient } from '../../back-end-helpers/ingredient-match.helpers.js';
import { getListedNames, readText, toExternalRecipe } from '../../back-end-helpers/themealdb-recipe.helpers.js';
import { mealDbResponseSchema } from './recipe.schemas.js';
import type { ExternalRecipe } from './interfaces/ExternalRecipe.js';
import type { ListedIngredient } from './interfaces/ListedIngredient.js';

let listedIngredientsCache: ListedIngredient[] | null = null;
let listedAreasCache: Record<string, unknown>[] | null = null;
let browseRecipesCache: { expiresAt: number; recipes: ExternalRecipe[] } | null = null;
let browseRecipesPromise: Promise<ExternalRecipe[]> | null = null;
const browseCacheTtlMs = 60 * 60 * 1_000;
const maxCloserKinds = 5;
const mealDbAlphabet = 'abcdefghijklmnopqrstuvwxyz';

const getMeals = async (path: string) => {
  const response = await fetch(new URL(path, `${env.theMealDbBaseUrl}/`));

  if (!response.ok) {
    throw new Error(`TheMealDB returned status ${response.status}.`);
  }

  const payload = mealDbResponseSchema.parse(await response.json());
  return payload.meals ?? [];
};

const getListedIngredients = async (): Promise<ListedIngredient[]> => {
  if (listedIngredientsCache) return listedIngredientsCache;

  const listedIngredients = (await getMeals('list.php?i=list')).flatMap((meal) => {
    const name = readText(meal, 'strIngredient');
    return name ? [{ name, names: getListedNames(name, readText(meal, 'strDescription')) }] : [];
  });

  listedIngredientsCache = listedIngredients;
  return listedIngredients;
};

export const findTheMealDbIngredientNames = async (requestedIngredient: string): Promise<string[]> => {
  const listedIngredients = await getListedIngredients();
  const sameIngredients = listedIngredients.filter(({ names }) => names.some((name) => isSameIngredient(name, requestedIngredient)));
  if (sameIngredients.length > 0) return sameIngredients.map(({ name }) => name);

  // Without an exact name, use closer kinds of it, such as "Pork belly slices" for "pork belly".
  const closerKinds = listedIngredients.filter(({ name }) => usesIngredient(name, requestedIngredient)).slice(0, maxCloserKinds);
  return closerKinds.length > 0 ? closerKinds.map(({ name }) => name) : [requestedIngredient];
};

// Recipes use a nationality ("Norwegian") or a country ("Norway") as their area, so both names are returned.
export const listTheMealDbAreaNames = async (countries: string[]): Promise<string[]> => {
  listedAreasCache ??= await getMeals('list.php?a=list');

  return listedAreasCache
    .filter((area) => countries.includes(readText(area, 'strCountry') ?? ''))
    .flatMap((area) => [readText(area, 'strArea'), readText(area, 'strCountry')])
    .filter((name): name is string => name !== null)
    .map((name) => name.toLowerCase());
};

const searchMealSummariesByIngredient = async (requestedIngredient: string) => {
  const summaries: Awaited<ReturnType<typeof getMeals>> = [];

  for (const ingredient of await findTheMealDbIngredientNames(requestedIngredient)) {
    summaries.push(...await getMeals(`filter.php?i=${encodeURIComponent(ingredient.replace(/\s+/g, '_'))}`));
  }

  return summaries;
};

export const listTheMealDbRecipes = async (): Promise<ExternalRecipe[]> => {
  if (browseRecipesCache && browseRecipesCache.expiresAt > Date.now()) return browseRecipesCache.recipes;
  if (browseRecipesPromise) return browseRecipesPromise;

  browseRecipesPromise = (async () => {
    const recipes: ExternalRecipe[] = [];
    const seenIds = new Set<string>();

    for (const letter of mealDbAlphabet) {
      const meals = await getMeals(`search.php?f=${letter}`);
      for (const meal of meals) {
        const recipe = toExternalRecipe(meal);
        if (!recipe || recipe.ingredients.length === 0 || recipe.steps.length === 0 || seenIds.has(recipe.id)) continue;
        seenIds.add(recipe.id);
        recipes.push(recipe);
      }
    }

    browseRecipesCache = { expiresAt: Date.now() + browseCacheTtlMs, recipes };
    return recipes;
  })();

  try {
    return await browseRecipesPromise;
  } finally {
    browseRecipesPromise = null;
  }
};

export const searchTheMealDbRecipes = async (ingredients: string[]): Promise<ExternalRecipe[]> => {
  const requestedIngredients = ingredients.map((ingredient) => ingredient.trim()).filter(Boolean);

  if (requestedIngredients.length === 0) return [];

  const summaryGroups: Awaited<ReturnType<typeof getMeals>>[] = [];

  for (const ingredient of requestedIngredients) {
    summaryGroups.push(await searchMealSummariesByIngredient(ingredient));
  }

  const ingredientMatchCounts = new Map<string, number>();
  // Create a Map where each recipe ID (string) maps to a match count (number).

  for (const summaries of summaryGroups) {
    // Loop through each group of meal summaries associated with an ingredient.

    const idsForIngredient = new Set(
      summaries
        .map((meal) => readText(meal, 'idMeal'))
        // Extract the meal ID from each summary.
        .filter((id): id is string => Boolean(id))
      // Remove missing or empty IDs and tell TypeScript the remaining IDs are strings.
    );
    // Store unique meal IDs for the current ingredient group.

    for (const id of idsForIngredient) {
      // Loop through each unique meal ID in the current ingredient group.

      ingredientMatchCounts.set(
        id,
        (ingredientMatchCounts.get(id) ?? 0) + 1
      );
      // Increment the count for this meal ID by 1.
    }
  }

  const ids = [...ingredientMatchCounts.keys()].sort((first, second) => (
    (ingredientMatchCounts.get(second) ?? 0) - (ingredientMatchCounts.get(first) ?? 0)
  ));

  // One ingredient can match over 100 recipes. TheMealDB blocks that many lookups, so the saved list is used first.
  const listedRecipes = new Map((await listTheMealDbRecipes()).map((recipe) => [recipe.id, recipe]));
  const recipes: ExternalRecipe[] = [];

  for (const id of ids) {
    const recipe = listedRecipes.get(id) ?? await getTheMealDbRecipeById(id);
    if (recipe) recipes.push(recipe);
  }

  return recipes;
};

export const getTheMealDbRecipeById = async (id: string): Promise<ExternalRecipe | null> => {
  // TheMealDB IDs are numeric; other IDs (such as older saved chat recipes) make it return "meals": "Invalid ID".
  if (!/^\d+$/.test(id)) return null;

  const meals = await getMeals(`lookup.php?i=${encodeURIComponent(id)}`);
  const recipe = meals[0] ? toExternalRecipe(meals[0]) : null;

  return recipe && recipe.ingredients.length > 0 && recipe.steps.length > 0 ? recipe : null;
};
