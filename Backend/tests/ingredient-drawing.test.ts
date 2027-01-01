import assert from 'node:assert/strict';
import test from 'node:test';
import { toCommunitySourceRecipe, toExternalChatRecipe } from '../src/back-end-helpers/ai-recipe.helpers.js';
import { toCommunityRecipe } from '../src/back-end-helpers/community-recipe.helpers.js';
import { generatedRecipeSchema, recipeDraftSchema } from '../src/modules/ai/ai.types.js';
import { createCommunityRecipeSchema } from '../src/modules/community/community.schemas.js';
import type { CommunityRecipeRow } from '../src/modules/community/interfaces/CommunityRecipeRow.js';
import { savedRecipeSnapshotSchema } from '../src/modules/favorites/favorites.schemas.js';
import type { BrowseRecipe } from '../src/modules/recipes/interfaces/BrowseRecipe.js';

const draft = { title: 'Adobo', description: 'Dish.', cuisine: 'filipino', cookingTimeMinutes: null, difficulty: null, steps: ['Ilagay ang toyo.'] };
const suka = { name: 'Suka', quantity: '1 cup' };

test('a draft keeps English names and never fails without one', () => {
  const ingredients = [
    { ...suka, optional: false, englishName: ' vinegar ' },
    { ...suka, optional: false, englishName: null },
    { ...suka, optional: false },
  ];

  assert.deepEqual(recipeDraftSchema.parse({ ...draft, ingredients }).ingredients.map(({ englishName }) => englishName), ['vinegar', '', '']);
});

test('recipe suggestions do not need an English name', () => {
  const suggestion = { title: 'Tofu', description: 'Dish.', cookingTimeMinutes: 10, difficulty: 'Easy', ingredients: [{ ...suka, optional: false }], steps: ['Cook.'], videoSearchQuery: 'tofu', recommendationReason: 'Easy.' };

  assert.equal(generatedRecipeSchema.safeParse(suggestion).success, true);
});

test('saving a recipe keeps its drawings and drops unknown ones', () => {
  const saved = createCommunityRecipeSchema.parse({ title: 'Adobo', steps: ['Cook.'], ingredients: [{ ...suka, drawing: 'sauce_bottle' }, { ...suka, drawing: 'bowl' }, { ...suka, drawing: 'spaceship' }, suka] });
  const favorite = savedRecipeSnapshotSchema.parse({ id: 'community:1', title: 'Adobo', imageUrl: '', cookingTimeMinutes: null, difficulty: null, steps: ['Cook.'], ingredients: [{ ...suka, drawing: 'sauce_bottle' }, { ...suka, drawing: 'spaceship' }, suka] });

  assert.deepEqual(saved.ingredients.map(({ drawing }) => drawing), ['sauce_bottle', 'bowl', null, null]);
  assert.deepEqual(favorite.ingredients.map(({ drawing }) => drawing), ['sauce_bottle', null, undefined]);
});

test('a saved drawing reaches My recipes and chat', () => {
  const recipeRow = { id: '1', title: 'Adobo', is_tiktok_cover: false } as CommunityRecipeRow;
  const ingredientRow = { recipe_id: '1', name: 'Suka', quantity: '1 cup', is_optional: false, drawing: 'sauce_bottle' as const, position: 0 };
  const browseRecipe: BrowseRecipe = { id: 'community:1', title: 'Adobo', description: '', cuisine: 'filipino', imageUrl: null, cookingTimeMinutes: null, difficulty: null, ingredients: [{ ...suka, isOptional: false, drawing: 'sauce_bottle' }], steps: ['Cook.'], source: 'community', sourceUrl: null, videoUrl: null, coverSourceUrl: null };

  assert.equal(toCommunityRecipe(recipeRow, [ingredientRow], []).ingredients[0].drawing, 'sauce_bottle');
  assert.equal(toExternalChatRecipe(toCommunitySourceRecipe(browseRecipe), []).ingredients[0].drawing, 'sauce_bottle');
});
