import { countCookingVerbs } from './recipe-import.helpers.js';
import type { RecipeDraft } from '../modules/ai/ai.types.js';

const missingQuantity = 'Not specified';

const numberWords: Record<string, string> = {
  a: '1', an: '1', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', dozen: '12',
  isa: '1', isang: '1', dalawa: '2', dalawang: '2', tatlo: '3', tatlong: '3', apat: '4', lima: '5', limang: '5',
  half: '1/2', kalahati: '1/2', kalahating: '1/2', quarter: '1/4',
};

/**
 * Name: getStatedNumbers.
 * Returns: The numbers in the text, with fractions written as 1/2 and number words written as digits.
 * Parameters: text, a recipe or an ingredient quantity.
 * Description: Lets quantities be compared even when the AI writes "one cup" as "1 cup" or a half sign as "1/2".
 */
export const getStatedNumbers = (text: string): string[] => text
  .toLowerCase()
  .replace(/[¼½¾⅓⅔]/g, (fraction) => ` ${fraction.normalize('NFKD').replace('\u2044', '/')} `)
  .replace(/\p{L}+/gu, (word) => (Object.hasOwn(numberWords, word) ? numberWords[word] : word))
  .match(/\d+(?:[./]\d+)?/g) ?? [];

/**
 * Name: keepStatedDetails.
 * Returns: The draft with invented quantities replaced by "Not specified" and unsupported optional marks and steps removed.
 * Parameters: draft, the AI recipe draft; rawText, the text it was made from.
 * Description: Checks the AI's ingredients and steps against the user's text, because the model does not always follow the prompt.
 */
export const keepStatedDetails = (draft: RecipeDraft, rawText: string): RecipeDraft => {
  const statedNumbers = new Set(getStatedNumbers(rawText));
  const mentionsOptional = /\b(?:optional|opsyonal|if you (?:like|want|have))\b/i.test(rawText);

  return {
    ...draft,
    // A text without cooking verbs describes no steps, so the user fills them in.
    steps: countCookingVerbs(rawText) > 0 ? draft.steps : [],
    ingredients: draft.ingredients.map((ingredient) => ({
      ...ingredient,
      quantity: getStatedNumbers(ingredient.quantity).every((number) => statedNumbers.has(number)) ? ingredient.quantity : missingQuantity,
      optional: ingredient.optional && mentionsOptional,
    })),
  };
};
