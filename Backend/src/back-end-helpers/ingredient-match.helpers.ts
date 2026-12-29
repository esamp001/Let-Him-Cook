import type { ExternalRecipe } from '../modules/recipes/interfaces/ExternalRecipe.js';
import type { IngredientTranslations } from '../modules/recipes/recipe.types.js';

// "Fish sauce" is not fish and "egg plant" is not egg, so these words must also be in the ingredient the user named.
const productWords: readonly string[] = ['broth', 'cube', 'flour', 'ketchup', 'noodle', 'oil', 'paste', 'plant', 'powder', 'sauce', 'seasoning', 'stock', 'vinegar'];

const meatNames: readonly string[] = ['beef', 'chicken', 'duck', 'lamb', 'pork', 'turkey'];

/**
 * Name: toSingularWord.
 * Returns: The word without a common English plural ending.
 * Parameters: word, one lowercase word.
 * Description: Lets "tomatoes" match "tomato" and "eggs" match "egg".
 */
const toSingularWord = (word: string) => word
  .replace(/ies$/, 'y')
  .replace(/oes$/, 'o')
  .replace(/([^s])s$/, '$1');

/**
 * Name: getIngredientWords.
 * Returns: The unique lowercase words of an ingredient name.
 * Parameters: ingredient, a name in any language.
 * Description: Gives the words used to look up translations.
 */
export const getIngredientWords = (ingredient: string): string[] => {
  return [...new Set(ingredient.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean))];
};

/**
 * Name: getWordMeanings.
 * Returns: For each word, every way to say it, each as a list of singular words.
 * Parameters: ingredient name; translations, saved English names by word.
 * Description: Turns "patis" into [["patis"], ["fish", "sauce"]], so names in two languages can be compared.
 */
const getWordMeanings = (ingredient: string, translations: IngredientTranslations): string[][][] => {
  return getIngredientWords(ingredient).map((word) => [
    [toSingularWord(word)],
    ...(translations.get(word) ?? []).map((englishName) => getIngredientWords(englishName).map(toSingularWord)),
  ]);
};

/**
 * Name: coversMeanings.
 * Returns: True when every word on the second side has a meaning found on the first side.
 * Parameters: available and needed, word meanings from getWordMeanings.
 * Description: Compares two ingredient names without caring about language or word order.
 */
const coversMeanings = (available: string[][][], needed: string[][][]): boolean => {
  const availableWords = new Set(available.flat(2));

  return needed.length > 0 && needed.every((meanings) => meanings.some((words) => words.every((word) => availableWords.has(word))));
};

/**
 * Name: hasSameSpelling.
 * Returns: True when the names differ only by spaces or plurals.
 * Parameters: first and second, ingredient names.
 * Description: Lets "Egg Plants" match "eggplant".
 */
const hasSameSpelling = (first: string, second: string): boolean => {
  const [firstSpelling, secondSpelling] = [first, second].map((name) => getIngredientWords(name).map(toSingularWord).join(''));

  return firstSpelling.length > 0 && firstSpelling === secondSpelling;
};

/**
 * Name: isSameIngredient.
 * Returns: True when both names mean the same ingredient.
 * Parameters: first and second, ingredient names; translations, saved English names by word.
 * Description: Decides what the user already has. "Pork" is not the same as "pork belly".
 */
export const isSameIngredient = (first: string, second: string, translations: IngredientTranslations = new Map()): boolean => {
  const firstMeanings = getWordMeanings(first, translations);
  const secondMeanings = getWordMeanings(second, translations);

  return hasSameSpelling(first, second) || (coversMeanings(firstMeanings, secondMeanings) && coversMeanings(secondMeanings, firstMeanings));
};

/**
 * Name: usesIngredient.
 * Returns: True when the recipe ingredient is the requested one or a more exact kind of it.
 * Parameters: recipeIngredient, a name from a recipe; requestedIngredient, a name from the user; translations, saved English names by word.
 * Description: "Pork" finds "pork belly", but "pork belly" does not find "pork", and "fish" does not find "fish sauce".
 */
export const usesIngredient = (recipeIngredient: string, requestedIngredient: string, translations: IngredientTranslations = new Map()): boolean => {
  if (hasSameSpelling(recipeIngredient, requestedIngredient)) return true;

  const recipeMeanings = getWordMeanings(recipeIngredient, translations);
  const requestedMeanings = getWordMeanings(requestedIngredient, translations);
  const requestedWords = requestedMeanings.flat(2);

  return coversMeanings(recipeMeanings, requestedMeanings)
    && recipeMeanings.flat(2).every((word) => !productWords.includes(word) || requestedWords.includes(word));
};

/**
 * Name: countMatchedIngredients.
 * Returns: How many of the requested ingredients the recipe uses.
 * Parameters: recipe from any source; requestedIngredients from the cooking plan; translations, saved English names by word.
 * Description: Compares ingredient names in code, so matches are never guessed by AI.
 */
export const countMatchedIngredients = (recipe: ExternalRecipe, requestedIngredients: string[], translations: IngredientTranslations = new Map()): number => {
  return requestedIngredients.filter((requested) => recipe.ingredients.some(({ name }) => usesIngredient(name, requested, translations))).length;
};

/**
 * Name: rankByIngredients.
 * Returns: A new array with the recipes that use the most requested ingredients first.
 * Parameters: recipes from every source; requestedIngredients from the cooking plan; translations, saved English names by word.
 * Description: Breaks ties by the fewest ingredients in the recipe. The source of a recipe never affects its rank.
 */
export const rankByIngredients = (recipes: ExternalRecipe[], requestedIngredients: string[], translations: IngredientTranslations = new Map()): ExternalRecipe[] => {
  const matchCounts = new Map(recipes.map((recipe) => [recipe.id, countMatchedIngredients(recipe, requestedIngredients, translations)]));

  return [...recipes].sort((first, second) => {
    const matchDifference = (matchCounts.get(second.id) ?? 0) - (matchCounts.get(first.id) ?? 0);

    return matchDifference || first.ingredients.length - second.ingredients.length;
  });
};

/**
 * Name: getBroaderIngredients.
 * Returns: The ingredients with meat cuts replaced by the meat itself, or null when there is no cut to replace.
 * Parameters: ingredients from the cooking plan.
 * Description: Turns "pork belly" into "pork" so the user can choose a wider search when nothing matched.
 */
export const getBroaderIngredients = (ingredients: string[]): string[] | null => {
  const broaderIngredients = ingredients.map((ingredient) => {
    const words = getIngredientWords(ingredient).map(toSingularWord);
    const meat = words.find((word) => meatNames.includes(word));

    return meat && words.length > 1 && !words.some((word) => productWords.includes(word)) ? meat : ingredient;
  });

  return broaderIngredients.some((ingredient, index) => ingredient !== ingredients[index]) ? broaderIngredients : null;
};
