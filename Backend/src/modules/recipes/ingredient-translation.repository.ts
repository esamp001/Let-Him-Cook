import { db } from '../../database/knex.js';
import type { IngredientTranslations } from './recipe.types.js';

export const findIngredientTranslations = async (words: string[]): Promise<IngredientTranslations> => {
  if (words.length === 0) return new Map();

  const rows = await db('ingredient_translations')
    .select<{ word: string; english_names: string[] }[]>('word', 'english_names')
    .whereIn('word', words);

  return new Map(rows.map((row) => [row.word, row.english_names]));
};

export const saveIngredientTranslation = async (word: string, englishNames: string[]): Promise<void> => {
  // Two searches can look up the same new word at once; the first one is kept.
  await db('ingredient_translations')
    .insert({ word, english_names: JSON.stringify(englishNames) })
    .onConflict('word')
    .ignore();
};
