import type { RecipeDraft } from '../modules/ai/ai.types.js';

/**
 * Name: normalizeIngredientWord.
 * Returns: The whole name in lowercase, without accents or punctuation.
 * Parameters: name, an ingredient from a draft.
 * Description: Lets "Safe" and "safe." count as the same word, while "safe flour" stays a different one.
 */
export const normalizeIngredientWord = (name: string): string => (
  name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
);

/**
 * Name: removeIngredientWords.
 * Returns: The draft without the ingredients whose whole name is one of the words.
 * Parameters: draft, written by AI; words, already normalized.
 * Description: AI does not reliably leave out a misheard word, so code removes it.
 */
export const removeIngredientWords = (draft: RecipeDraft, words: string[]): RecipeDraft => ({
  ...draft,
  ingredients: draft.ingredients.filter(({ name }) => !words.includes(normalizeIngredientWord(name))),
});
