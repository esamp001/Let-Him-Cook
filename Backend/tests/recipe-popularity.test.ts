import assert from 'node:assert/strict';
import test from 'node:test';
import { getCanonicalRecipeKey, getPopularRecipes } from '../src/back-end-helpers/recipe-popularity.helpers.js';
import type { BrowseRecipe } from '../src/modules/recipes/interfaces/BrowseRecipe.js';

const createRecipe = (id: string, title: string): BrowseRecipe => ({ id, title, description: '', cuisine: null, imageUrl: null, cookingTimeMinutes: null, difficulty: null, ingredients: [], steps: [], source: 'themealdb', sourceUrl: null });

test('chat and Explore keys for the same recipe become one key', () => {
  assert.equal(getCanonicalRecipeKey('52772'), 'themealdb:52772');
  assert.equal(getCanonicalRecipeKey('themealdb:52772'), 'themealdb:52772');
  assert.equal(getCanonicalRecipeKey('community:abc'), 'community:abc');
});

test('popular recipes are ordered by saves and filled with other recipes', () => {
  const recipes = [createRecipe('themealdb:1', 'Curry'), createRecipe('themealdb:2', 'Adobo'), createRecipe('community:3', 'Sinigang'), createRecipe('themealdb:4', 'Bibingka')];
  const popularRecipes = getPopularRecipes(recipes, { 'community:3': 5, 'themealdb:1': 2 }, 3);

  assert.deepEqual(popularRecipes.map((recipe) => recipe.id), ['community:3', 'themealdb:1', 'themealdb:2']);
  assert.equal(recipes[0]?.id, 'themealdb:1');
});
