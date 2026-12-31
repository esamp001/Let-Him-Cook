import assert from 'node:assert/strict';
import test from 'node:test';
import { filterBrowseRecipes, toMealDbBrowseRecipe } from '../src/back-end-helpers/recipe-browse.helpers.js';
import { getTheMealDbRecipeById, listTheMealDbRecipes, searchTheMealDbRecipes } from '../src/modules/recipes/themealdb.client.js';
import { getListedNames, matchesCuisine, toExternalRecipe } from '../src/back-end-helpers/themealdb-recipe.helpers.js';
import { toExternalChatRecipe } from '../src/back-end-helpers/ai-recipe.helpers.js';
import { getYouTubeVideoUrl } from '../src/back-end-helpers/youtube.helpers.js';
import { savedRecipeSnapshotSchema } from '../src/modules/favorites/favorites.schemas.js';
import type { BrowseRecipe } from '../src/modules/recipes/interfaces/BrowseRecipe.js';
import type { ExternalRecipe } from '../src/modules/recipes/interfaces/ExternalRecipe.js';

test('browse filters preserve recipe source, cuisine, title, and ingredient matching', () => {
  const recipes: BrowseRecipe[] = [
    { id: 'themealdb:1', title: 'Chicken Adobo', description: '', cuisine: 'Filipino', imageUrl: null, cookingTimeMinutes: null, difficulty: null, ingredients: [{ name: 'Chicken', quantity: '1 kg', isOptional: false }], steps: ['Cook chicken.'], source: 'themealdb', sourceUrl: null, videoUrl: null, coverSourceUrl: null },
    { id: 'community:2', title: 'Vegetable Adobo', description: '', cuisine: 'filipino', imageUrl: null, cookingTimeMinutes: null, difficulty: null, ingredients: [{ name: 'Eggplant', quantity: '1', isOptional: false }], steps: ['Cook eggplant.'], source: 'community', sourceUrl: null, videoUrl: null, coverSourceUrl: null },
  ];

  assert.deepEqual(filterBrowseRecipes(recipes, 'adobo', 'filipino', 'eggplant', 'community').map((recipe) => recipe.id), ['community:2']);
  assert.deepEqual(filterBrowseRecipes(recipes, '', 'filipino', 'chicken', 'all').map((recipe) => recipe.id), ['themealdb:1']);
});

test('TheMealDB browse scans first letters once and caches the result', async () => {
  const originalFetch = globalThis.fetch;
  let requestCount = 0;

  globalThis.fetch = async (input) => {
    requestCount += 1;
    const url = new URL(String(input));
    const meals = url.searchParams.get('f') === 'a' ? [
      { idMeal: '53000', strMeal: 'Adobo', strArea: 'Filipino', strIngredient1: 'Chicken', strMeasure1: '1 kg', strInstructions: 'Cook chicken.' },
      { idMeal: '53001', strMeal: 'Incomplete Adobo', strArea: 'Filipino', strIngredient1: 'Chicken', strMeasure1: '1 kg', strInstructions: '' },
      { idMeal: '53002', strMeal: 'Missing Ingredients', strArea: 'Filipino', strInstructions: 'Cook chicken.' },
    ] : null;
    return new Response(JSON.stringify({ meals }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  try {
    const first = await listTheMealDbRecipes();
    const second = await listTheMealDbRecipes();

    assert.equal(first.length, 1);
    assert.equal(first[0]?.title, 'Adobo');
    assert.equal(first[0]?.ingredients[0]?.name, 'Chicken');
    assert.equal(second, first);
    assert.equal(requestCount, 26);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('TheMealDB search uses every name its ingredient list has for eggplant', async () => {
  const originalFetch = globalThis.fetch;
  const searchedNames: string[] = [];

  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    const path = url.pathname.split('/').pop();
    const ingredient = url.searchParams.get('i');
    const id = url.searchParams.get('i');

    if (path === 'list.php') {
      return new Response(JSON.stringify({ meals: [{ strIngredient: 'Egg Plants' }, { strIngredient: 'Eggs' }, { strIngredient: 'Aubergine', strDescription: 'Eggplant (US), aubergine (UK), or brinjal is a plant.' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    if (path === 'filter.php') searchedNames.push(String(ingredient));

    if (path === 'filter.php' && ingredient === 'Egg_Plants') {
      return new Response(JSON.stringify({ meals: [{ idMeal: '53073', strMeal: 'Eggplant Adobo' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    if (path === 'filter.php' && ingredient === 'Aubergine') {
      return new Response(JSON.stringify({ meals: null }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    if (path === 'lookup.php' && id === '53073') {
      return new Response(JSON.stringify({ meals: [{ idMeal: '53073', strMeal: 'Eggplant Adobo', strArea: 'Filipino', strIngredient1: 'Egg Plants', strMeasure1: '1 lb', strInstructions: 'Cook the eggplant.' }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ meals: null }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  try {
    const englishRecipes = await searchTheMealDbRecipes(['eggplant']);

    assert.deepEqual(searchedNames, ['Egg_Plants', 'Aubergine']);
    assert.equal(englishRecipes.length, 1);
    assert.equal(englishRecipes[0]?.title, 'Eggplant Adobo');
    assert.equal(englishRecipes[0]?.ingredients[0]?.name, 'Egg Plants');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('TheMealDB lookup skips non-numeric IDs from older saved chat recipes', async () => {
  const originalFetch = globalThis.fetch;
  let requestCount = 0;

  globalThis.fetch = async () => {
    requestCount += 1;
    return new Response(JSON.stringify({ meals: 'Invalid ID' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  try {
    assert.equal(await getTheMealDbRecipeById('3f2b8c1e-5d4a-4e7b-9c1f-2a6d8e0b4c3a'), null);
    assert.equal(requestCount, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('cuisine groups match both the nationality and the country name', () => {
  const toRecipe = (area: string | null): ExternalRecipe => ({ id: '1', title: 'Dish', area, category: null, imageUrl: null, videoUrl: null, ingredients: [], steps: [] });
  const areaNames = ['norwegian', 'norway'];

  assert.equal(matchesCuisine(toRecipe('Norway'), 'western', areaNames), true);
  assert.equal(matchesCuisine(toRecipe('Norwegian'), 'western', areaNames), true);
  assert.equal(matchesCuisine(toRecipe('western'), 'western', []), true);
  assert.equal(matchesCuisine(toRecipe('Thai'), 'western', areaNames), false);
  assert.equal(matchesCuisine(toRecipe(null), 'any', []), true);
});

test('other ingredient names are read only from descriptions of that ingredient', () => {
  assert.deepEqual(getListedNames('Scallions', 'Scallions (green onion, spring onion and salad onion) are vegetables.'), ['Scallions', 'green onion', 'spring onion', 'salad onion']);
  assert.deepEqual(getListedNames('Beef Stock', 'Beef is meat from cattle.'), ['Beef Stock']);
  assert.deepEqual(getListedNames('Tofu', null), ['Tofu']);
});

test('only YouTube video links are kept, in one standard form', () => {
  const videoUrl = 'https://www.youtube.com/watch?v=4aZr5hZXP_s';

  for (const url of [videoUrl, 'http://youtube.com/watch?v=4aZr5hZXP_s&t=30', 'https://m.youtube.com/watch?v=4aZr5hZXP_s', 'https://youtu.be/4aZr5hZXP_s?si=abc', 'https://www.youtube.com/shorts/4aZr5hZXP_s', 'https://youtube.com/shorts/4aZr5hZXP_s/?feature=share']) {
    assert.equal(getYouTubeVideoUrl(url), videoUrl, url);
  }

  for (const url of [null, '', 'not a link', 'javascript:alert(1)', 'https://www.youtube.com/', 'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/shorts/', 'https://www.youtube.com/channel/4aZr5hZXP_s', 'https://example.com/shorts/4aZr5hZXP_s', 'https://www.youtube.com.evil.com/watch?v=4aZr5hZXP_s', 'https://example.com/watch?v=4aZr5hZXP_s']) {
    assert.equal(getYouTubeVideoUrl(url), null, String(url));
  }
});

test('a TheMealDB tutorial reaches recipe cards, chat results, and saved recipes', () => {
  const videoUrl = 'https://www.youtube.com/watch?v=4aZr5hZXP_s';
  const recipe = toExternalRecipe({ idMeal: '52772', strMeal: 'Teriyaki Chicken Casserole', strYoutube: videoUrl, strIngredient1: 'Chicken', strInstructions: 'Cook chicken.' });
  assert.ok(recipe);

  assert.equal(toMealDbBrowseRecipe(recipe).videoUrl, videoUrl);
  assert.equal(toExternalChatRecipe(recipe, []).videoUrl, videoUrl);
  assert.equal(savedRecipeSnapshotSchema.parse({ ...toMealDbBrowseRecipe(recipe), cuisine: undefined, imageUrl: '' }).videoUrl, videoUrl);
  assert.equal(toExternalRecipe({ idMeal: '1', strMeal: 'Adobo', strYoutube: '' })?.videoUrl, null);
});

test('step labels, numbers, and symbols are not shown as cooking steps', () => {
  const getSteps = (strInstructions: string) => toExternalRecipe({ idMeal: '1', strMeal: 'Soup', strInstructions })?.steps;

  assert.deepEqual(getSteps('step 1\r\nSoak the bread.\r\nSTEP 2:\r\n\u25a2\r\nBlend it.'), ['Soak the bread.', 'Blend it.']);
  assert.deepEqual(getSteps('1. Mix the flour.\n2. Bake it.\n3) shape the dough.\n04.Serve.'), ['Mix the flour.', 'Bake it.', 'shape the dough.', 'Serve.']);
});

test('real instructions are kept when step labels are removed', () => {
  const instructions = ['Stir.', '1.5 kg of beef goes in the pot.', 'Step back and let it rest.', 'STEP 1 - SAUCE', '2 eggs go in next.', '\u00d1ora peppers go in last.'];

  assert.deepEqual(toExternalRecipe({ idMeal: '1', strMeal: 'Soup', strInstructions: instructions.join('\n') })?.steps, instructions);
});
