import assert from 'node:assert/strict';
import test from 'node:test';
import { searchTheMealDbRecipes } from '../src/modules/recipes/themealdb.client.js';

const createMeal = (idMeal: string) => ({ idMeal, strMeal: `Chicken ${idMeal}`, strInstructions: 'Cook the chicken.', strIngredient1: 'Chicken', strMeasure1: '1' });

test('a search reads recipe details from the saved list and looks up only missing recipes', async () => {
  const originalFetch = globalThis.fetch;
  const requestedPaths: string[] = [];
  const responses: Record<string, unknown[]> = {
    'list.php?i=list': [{ strIngredient: 'Chicken' }],
    'filter.php?i=Chicken': [{ idMeal: '1' }, { idMeal: '2' }, { idMeal: '3' }],
    'search.php?f=c': [createMeal('1'), createMeal('2')],
    'lookup.php?i=3': [createMeal('3')],
  };

  globalThis.fetch = async (input) => {
    const path = String(input).split('/').at(-1) ?? '';
    requestedPaths.push(path);
    return new Response(JSON.stringify({ meals: responses[path] ?? null }), { status: 200 });
  };

  try {
    const recipes = await searchTheMealDbRecipes(['chicken']);
    assert.deepEqual(recipes.map((recipe) => recipe.id), ['1', '2', '3']);
    assert.deepEqual(requestedPaths.filter((path) => path.startsWith('lookup.php')), ['lookup.php?i=3']);

    requestedPaths.length = 0;
    await searchTheMealDbRecipes(['chicken']);
    assert.equal(requestedPaths.filter((path) => path.startsWith('search.php')).length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
