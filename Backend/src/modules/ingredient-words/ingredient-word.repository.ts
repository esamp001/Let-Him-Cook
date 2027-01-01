import { db } from '../../database/knex.js';
import type { IngredientWordDecision, IngredientWordStatus } from './ingredient-word.types.js';
import type { IngredientWordCountRow } from './interfaces/IngredientWordCountRow.js';
import type { IngredientWordItem } from './interfaces/IngredientWordItem.js';
import type { IngredientWordSets } from './interfaces/IngredientWordSets.js';

export const requestIngredientWords = async (userId: string, words: string[]): Promise<void> => {
  const uniqueWords = [...new Set(words)];

  await db.transaction(async (transaction) => {
    // A word that an admin already decided keeps its decision.
    await transaction('ingredient_words')
      .insert(uniqueWords.map((word) => ({ word })))
      .onConflict('word')
      .ignore();
    await transaction('ingredient_word_requests')
      .insert(uniqueWords.map((word) => ({ word, user_id: userId })))
      .onConflict(['word', 'user_id'])
      .ignore();
  });
};

// A word waiting for a decision is only left out for the users who requested it.
export const findIngredientWordSets = async (words: string[], userId: string | null): Promise<IngredientWordSets> => {
  if (words.length === 0) return { notFood: [], food: [] };

  const wordRows = await db('ingredient_words')
    .select<{ word: string; status: IngredientWordStatus }[]>('word', 'status')
    .whereIn('word', words);
  const requestRows = userId
    ? await db('ingredient_word_requests').select<{ word: string }[]>('word').whereIn('word', words).where({ user_id: userId })
    : [];
  const requestedWords = requestRows.map(({ word }) => word);

  return {
    notFood: wordRows.filter(({ word, status }) => status === 'not_food' || (status === 'requested' && requestedWords.includes(word))).map(({ word }) => word),
    food: wordRows.filter(({ status }) => status === 'food').map(({ word }) => word),
  };
};

export const listIngredientWords = async (status: IngredientWordStatus): Promise<IngredientWordItem[]> => {
  const wordRows = await db('ingredient_words')
    .leftJoin('ingredient_word_requests', 'ingredient_word_requests.word', 'ingredient_words.word')
    .select('ingredient_words.word', 'ingredient_words.status')
    .count<IngredientWordCountRow[]>('ingredient_word_requests.user_id as request_count')
    .where('ingredient_words.status', status)
    .groupBy('ingredient_words.word', 'ingredient_words.status')
    .orderBy([{ column: 'request_count', order: 'desc' }, { column: 'ingredient_words.word' }]);

  // A word nobody requests any more, because the accounts were deleted, needs no decision.
  return wordRows
    .map((row) => ({ word: row.word, status: row.status, requestCount: Number(row.request_count) }))
    .filter(({ requestCount }) => status !== 'requested' || requestCount > 0);
};

export const decideIngredientWord = async (word: string, moderatorUserId: string, status: IngredientWordDecision): Promise<boolean> => {
  const updatedRows = await db('ingredient_words')
    .where({ word })
    .update({ status, decided_by_user_id: moderatorUserId, decided_at: db.fn.now(), updatedAt: db.fn.now() });

  return updatedRows > 0;
};
