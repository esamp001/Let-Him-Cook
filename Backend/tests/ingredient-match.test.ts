import assert from 'node:assert/strict';
import test from 'node:test';
import { getBroaderIngredients, isSameIngredient, rankByIngredients, usesIngredient } from '../src/back-end-helpers/ingredient-match.helpers.js';
import { getEnglishNames, getMainSpelling } from '../src/back-end-helpers/dictionary.helpers.js';
import type { ExternalRecipe } from '../src/modules/recipes/interfaces/ExternalRecipe.js';

const toRecipe = (id: string, names: string[]): ExternalRecipe => ({ id, title: id, area: null, category: null, imageUrl: null, videoUrl: null, ingredients: names.map((name) => ({ name, quantity: '' })), steps: ['Cook.'] });

test('a general ingredient finds an exact cut, but not the other way around', () => {
  assert.equal(usesIngredient('pork belly', 'pork'), true);
  assert.equal(usesIngredient('Pork', 'pork belly'), false);
  assert.equal(usesIngredient('Tomatoes', 'tomato'), true);
});

test('products and similar words do not count as the ingredient', () => {
  assert.equal(usesIngredient('fish sauce', 'fish'), false);
  assert.equal(usesIngredient('fish sauce', 'fish sauce'), true);
  assert.equal(usesIngredient('eggplant', 'egg'), false);
  assert.equal(usesIngredient('Egg Plants', 'egg'), false);
  assert.equal(isSameIngredient('Egg Plants', 'eggplant'), true);
  assert.equal(usesIngredient('Tomato Ketchup', 'tomato'), false);
});

test('saved translations match Tagalog and English names', () => {
  const translations = new Map([['kamatis', ['tomato']], ['patis', ['fish sauce']], ['liempo', ['pork belly']], ['gabi', ['evening', 'taro']]]);

  assert.equal(usesIngredient('kamatis', 'tomatoes', translations), true);
  assert.equal(usesIngredient('gabi', 'taro', translations), true);
  assert.equal(usesIngredient('patis', 'fish', translations), false);
  assert.equal(isSameIngredient('liempo', 'pork belly', translations), true);
  assert.equal(isSameIngredient('kamatis', 'kamatis'), true);
  assert.equal(usesIngredient('kamatis', 'tomato'), false);
});

test('dictionary definitions become short English names', () => {
  assert.deepEqual(getEnglishNames(['<a href="#">tamarind</a>', 'fish sauce, a byproduct of making bagoong', 'taro (<i>Colocasia esculenta</i>)', 'tofu; bean curd', 'a liquid condiment that tastes like fish']), ['tamarind', 'fish sauce', 'taro', 'tofu', 'bean curd']);
  assert.equal(getMainSpelling(['<span>alternative spelling of</span> <b>liyempo</b>']), 'liyempo');
  assert.equal(getMainSpelling(['tamarind']), null);
});

test('more matched ingredients rank first, then fewer to buy', () => {
  const recipes = [toRecipe('one-match-long', ['pork', 'salt', 'rice']), toRecipe('one-match-short', ['pork']), toRecipe('two-matches', ['pork belly', 'garlic', 'salt', 'rice'])];

  assert.deepEqual(rankByIngredients(recipes, ['pork', 'garlic']).map((recipe) => recipe.id), ['two-matches', 'one-match-short', 'one-match-long']);
});

test('only meat cuts are widened', () => {
  assert.deepEqual(getBroaderIngredients(['pork belly', 'garlic']), ['pork', 'garlic']);
  assert.equal(getBroaderIngredients(['pork', 'chicken stock']), null);
});
