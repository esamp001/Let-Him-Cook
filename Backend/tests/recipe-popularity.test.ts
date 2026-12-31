import assert from 'node:assert/strict';
import test from 'node:test';
import { getCanonicalRecipeKey, getPopularRecipes, getSearchSuggestions } from '../src/back-end-helpers/recipe-popularity.helpers.js';
import type { BrowseRecipe } from '../src/modules/recipes/interfaces/BrowseRecipe.js';

const createRecipe = (id: string, title: string): BrowseRecipe => ({ id, title, description: '', cuisine: null, imageUrl: null, cookingTimeMinutes: null, difficulty: null, ingredients: [], steps: [], source: 'themealdb', sourceUrl: null, videoUrl: null, coverSourceUrl: null });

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

test('search suggestions use popular recipes and leave out staples', () => {
  const toRecipe = (id: string, names: string[]): BrowseRecipe => ({ id, title: id, description: '', cuisine: null, imageUrl: null, cookingTimeMinutes: null, difficulty: null, ingredients: names.map((name) => ({ name, quantity: '', isOptional: false })), steps: ['Cook.'], source: 'themealdb', sourceUrl: null, videoUrl: null, coverSourceUrl: null });
  const popularRecipes = [toRecipe('1', ['Salt', 'Lamb Mince', 'Romano Pepper', 'Sumac']), toRecipe('2', ['Salt'])];
  const otherRecipes = Array.from({ length: 48 }, (_, index) => toRecipe(`other-${index}`, ['Salt']));

  assert.deepEqual(getSearchSuggestions(popularRecipes, [...popularRecipes, ...otherRecipes], 3), ['lamb mince + romano pepper']);
});
