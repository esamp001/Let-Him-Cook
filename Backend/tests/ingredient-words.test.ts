import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeIngredientWord, removeIngredientWords } from '../src/back-end-helpers/ingredient-word.helpers.js';
import type { RecipeDraft } from '../src/modules/ai/ai.types.js';
import { ingredientWordDecisionSchema, ingredientWordRequestSchema } from '../src/modules/ingredient-words/ingredient-word.schemas.js';

const toDraft = (names: string[]) => ({
  title: 'Giniling', description: 'Test', cuisine: 'filipino', cookingTimeMinutes: null, difficulty: null, steps: ['Igisa.'],
  ingredients: names.map((name) => ({ name, quantity: '', optional: false, englishName: '' })),
}) as RecipeDraft;

test('only the whole name counts, whatever its capitals, accents, or punctuation', () => {
  assert.equal(normalizeIngredientWord(' Jalapeño-Chili. '), 'jalapeno chili');

  const draft = removeIngredientWords(toDraft(['Safe', 'safe.', 'safe flour', 'bawang']), ['safe']);

  assert.deepEqual(draft.ingredients.map(({ name }) => name), ['safe flour', 'bawang']);
});

test('requests need at least one real word, and a decision is food or not food', () => {
  assert.deepEqual(ingredientWordRequestSchema.parse({ words: ['Safe!'] }), { words: ['safe'] });
  assert.equal(ingredientWordRequestSchema.safeParse({ words: [] }).success, false);
  assert.equal(ingredientWordRequestSchema.safeParse({ words: ['...'] }).success, false);
  assert.equal(ingredientWordDecisionSchema.safeParse({ status: 'requested' }).success, false);
});
