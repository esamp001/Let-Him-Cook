import type { ExternalRecipe } from '../modules/recipes/interfaces/ExternalRecipe.js';
import type { ExternalRecipeIngredient } from '../modules/recipes/interfaces/ExternalRecipeIngredient.js';
import { isSameIngredient } from './ingredient-match.helpers.js';
import { getYouTubeVideoUrl } from './youtube.helpers.js';

// Matches a line with no words of its own, such as "step 1", "2." or a checkbox symbol.
const stepLabelPattern = /^\P{L}*(?:step\P{L}*)?$/iu;
// Matches the number before an instruction, such as "2) Mix" or "02.Mix". An amount such as "1.5 kg" has a digit after the point, so it stays.
const stepNumberPattern = /^\d+\s*[.):](?:\s+|(?=\p{L}))/u;

/**
 * Name: readText.
 * Returns: A trimmed string or null when the field is empty or not text.
 * Parameters: meal record and field key.
 * Description: Reads a text field from an untrusted TheMealDB record.
 */
export const readText = (meal: Record<string, unknown>, key: string) => {
  const value = meal[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
};

/**
 * Name: splitInstructions.
 * Returns: An array of nonempty cooking steps.
 * Parameters: instruction text or null.
 * Description: Separates provider instructions at line breaks and sentence boundaries, then removes labels and numbers because the page numbers the steps itself.
 */
const splitInstructions = (instructions: string | null) => (
  instructions
    ? instructions.split(/\r?\n|(?<=[.!?])\s+(?=[A-Z])/)
      .map((step) => step.trim().replace(stepNumberPattern, ''))
      .filter((step) => !stepLabelPattern.test(step))
    : []
);

/**
 * Name: extractIngredients.
 * Returns: The populated ingredient names and measurements.
 * Parameters: meal record with numbered ingredient and measure fields.
 * Description: Collects up to 20 TheMealDB ingredient fields into structured data.
 */
const extractIngredients = (meal: Record<string, unknown>): ExternalRecipeIngredient[] => (
  Array.from({ length: 20 }, (_, index) => index + 1)
    .map((index) => ({
      name: readText(meal, `strIngredient${index}`),
      quantity: readText(meal, `strMeasure${index}`) ?? '',
    }))
    .filter((ingredient): ingredient is ExternalRecipeIngredient & { name: string } => Boolean(ingredient.name))
);

/**
 * Name: toExternalRecipe.
 * Returns: A normalized recipe or null when its ID or title is missing.
 * Parameters: raw TheMealDB meal record.
 * Description: Maps provider fields into the application's external recipe shape.
 */
export const toExternalRecipe = (meal: Record<string, unknown>): ExternalRecipe | null => {
  const id = readText(meal, 'idMeal');
  const title = readText(meal, 'strMeal');

  if (!id || !title) return null;

  return {
    id,
    title,
    area: readText(meal, 'strArea'),
    category: readText(meal, 'strCategory'),
    imageUrl: readText(meal, 'strMealThumb'),
    videoUrl: getYouTubeVideoUrl(readText(meal, 'strYoutube')),
    ingredients: extractIngredients(meal),
    steps: splitInstructions(readText(meal, 'strInstructions')),
  };
};

/**
 * Name: getListedNames.
 * Returns: The ingredient's name, followed by other names for it.
 * Parameters: name and description of an ingredient in TheMealDB's list.
 * Description: Reads openings such as "Eggplant (US), aubergine (UK), or brinjal is a plant". An opening that does not include the ingredient's own name describes something else and is ignored.
 */
export const getListedNames = (name: string, description: string | null): string[] => {
  const [opening = ''] = (description ?? '').slice(0, 250).split(/\s(?:is|are)\s/);
  const openingNames = opening
    .split(/[(),;]|\s(?:or|and)\s/)
    .map((openingName) => openingName.replace(/^\s*(?:or|and)\s/, '').trim())
    .filter(Boolean);

  return openingNames.some((openingName) => isSameIngredient(openingName, name)) ? [...new Set([name, ...openingNames])] : [name];
};

/**
 * Name: matchesCuisine.
 * Returns: Whether the recipe belongs to the requested cuisine.
 * Parameters: recipe from any source; requested cuisine; areaNames, the lowercase TheMealDB areas of that cuisine.
 * Description: TheMealDB recipes list an area, and community recipes list the cuisine itself.
 */
export const matchesCuisine = (recipe: ExternalRecipe, cuisine: string, areaNames: string[]): boolean => {
  if (cuisine === 'any') return true;

  const area = recipe.area?.toLowerCase() ?? '';
  return area === cuisine || areaNames.includes(area);
};
