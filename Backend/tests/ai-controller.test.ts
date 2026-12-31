import assert from 'node:assert/strict';
import test from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../src/config/env.js';
import { db } from '../src/database/knex.js';
import { continueCookingConversation } from '../src/modules/ai/ai.controller.js';

env.cloudflareAccountId = 'test-account';
env.cloudflareAiToken = 'test-token';

const communityRecipeId = '9b6c1c9e-6f55-4c1c-8d5a-0c1f6a1f0a11';
const communityRows: Record<string, unknown[]> = {
  community_recipes: [{ id: communityRecipeId, title: 'Sinigang', description: 'Sour soup.', cuisine: 'filipino', image_url: null, is_tiktok_cover: true, source_url: 'https://www.tiktok.com/@cook.ph/video/123', cooking_time_minutes: 45, difficulty: 'Easy' }],
  community_recipe_ingredients: ['pork belly', 'fish sauce', 'kamatis'].map((name, position) => ({ recipe_id: communityRecipeId, name, quantity: '1', is_optional: false, position })),
  ingredient_translations: [['kamatis', ['tomato']], ['pork', []], ['belly', []], ['fish', []], ['sauce', []]].map(([word, english_names]) => ({ word, english_names })),
  community_recipe_steps: [{ recipe_id: communityRecipeId, instruction: 'Boil the pork.', position: 0 }],
};
let hasCommunityRecipes = false;

// Answers database reads with fixed rows, so these tests never need PostgreSQL.
Object.assign(db.client, {
  acquireConnection: async () => ({}),
  releaseConnection: async () => undefined,
  _query: async (_connection: unknown, query: { sql: string; response?: unknown }) => {
    const tableName = query.sql.match(/from "(\w+)"/)?.[1] ?? '';
    if (tableName === 'community_recipes') assert.match(query.sql, /"status" = /);
    query.response = { command: 'SELECT', rows: hasCommunityRecipes ? communityRows[tableName] ?? [] : [] };
    return query;
  },
});

const tofuPlan = { ingredients: ['tofu'], cuisine: 'any', preferences: [] };
const tofuMeal = { idMeal: '52814', strMeal: 'Ma Po Tofu', strArea: 'Chinese', strCategory: 'Beef', strInstructions: 'Cook the tofu.', strIngredient1: 'Tofu', strMeasure1: '450g' };

// Runs the chat controller with queued AI replies and a fixed TheMealDB result.
const runChat = async (body: unknown, aiReplies: unknown[], meals: unknown[] | null = null) => {
  const originalFetch = globalThis.fetch;
  const prompts: string[] = [];
  const mealDbPaths: string[] = [];
  const result: { status: number; body: any; error: unknown } = { status: 0, body: undefined, error: undefined };

  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));

    if (url.hostname === 'api.cloudflare.com') {
      prompts.push(JSON.parse(String(init?.body)).messages[0].content);
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(aiReplies[prompts.length - 1]) }, finish_reason: 'stop' }] }), { status: 200 });
    }

    mealDbPaths.push(`${url.pathname}${url.search}`);
    return new Response(JSON.stringify({ meals }), { status: 200 });
  };

  const expressResponse = {
    status: (status: number) => {
      result.status = status;
      return expressResponse;
    },
    json: (responseBody: unknown) => {
      result.body = responseBody;
      return expressResponse;
    },
  } as unknown as Response;
  const next: NextFunction = (error?: unknown) => {
    result.error = error;
  };

  try {
    await continueCookingConversation({ body } as Request, expressResponse, next);
    assert.equal(result.error, undefined);
    return { ...result, prompts, mealDbPaths };
  } finally {
    globalThis.fetch = originalFetch;
  }
};

test('a greeting gets a chat reply without repeating the previous recipe search', async () => {
  const { status, body, prompts, mealDbPaths } = await runChat(
    { message: 'Hi', plan: tofuPlan, history: [{ role: 'user', content: 'What can I cook with tofu?' }] },
    [{ messageInEnglish: 'Test message.', intent: 'chat', plan: tofuPlan, reply: 'Hi there! How is the cooking going?', followUpOptions: [] }],
  );

  assert.equal(status, 200);
  assert.equal(prompts.length, 1);
  assert.match(prompts[0], /What can I cook with tofu\?/);
  assert.deepEqual(mealDbPaths, []);
  assert.deepEqual(body, {
    data: { reply: 'Hi there! How is the cooking going?', action: 'answer', plan: tofuPlan, followUpOptions: [], fallbackOptions: [], offerRecipeSearch: false, recipes: [] },
  });
});

test('naming ingredients offers a recipe search instead of running one', async () => {
  const plan = { ingredients: ['eggs', 'garlic'], cuisine: 'any', preferences: [] };
  const { body, mealDbPaths } = await runChat(
    { message: 'I have eggs and garlic' },
    [{ messageInEnglish: 'Test message.', intent: 'chat', plan, reply: 'Those go well together!', followUpOptions: [] }],
  );

  assert.equal(body.data.offerRecipeSearch, true);
  assert.deepEqual(body.data.plan, plan);
  assert.deepEqual(body.data.recipes, []);
  assert.deepEqual(mealDbPaths, []);
});

test('asking for recipes searches the source', async () => {
  const { body } = await runChat(
    { message: 'What can I cook with tofu?' },
    [{ messageInEnglish: 'Test message.', intent: 'find_recipes', plan: tofuPlan, reply: 'Sure!', followUpOptions: [] }, { ingredients: ['tofu'] }, { recipeIds: ['52814'] }],
    [tofuMeal],
  );

  assert.equal(body.data.action, 'generate_recipe');
  assert.equal(body.data.recipes[0].title, 'Ma Po Tofu');
});

test('the Find recipes button searches the plan without an AI chat turn', async () => {
  const { body, prompts } = await runChat(
    { message: 'Find recipes', plan: tofuPlan, findRecipes: true },
    [{ ingredients: ['tofu'] }, { recipeIds: ['52814'] }],
    [tofuMeal],
  );

  assert.equal(prompts.length, 2);
  assert.match(prompts[0], /ingredient-language resolver/);
  assert.equal(body.data.recipes[0].title, 'Ma Po Tofu');
});

test('a Home page search runs when the message has ingredients and chats when it does not', async () => {
  const withIngredients = await runChat(
    { message: 'chicken + potatoes', findRecipes: true },
    [{ messageInEnglish: 'Test message.', intent: 'chat', plan: tofuPlan, reply: 'Nice!', followUpOptions: [] }, { ingredients: ['tofu'] }, { recipeIds: ['52814'] }],
    [tofuMeal],
  );
  const withoutIngredients = await runChat(
    { message: 'Hi', findRecipes: true, plan: { ingredients: [], cuisine: 'filipino', preferences: [] } },
    [{ messageInEnglish: 'Test message.', intent: 'chat', plan: { ingredients: [], cuisine: 'filipino', preferences: [] }, reply: 'Hi! What do you have?', followUpOptions: [] }],
  );

  assert.equal(withIngredients.body.data.action, 'generate_recipe');
  assert.equal(withoutIngredients.body.data.reply, 'Hi! What do you have?');
  assert.deepEqual(withoutIngredients.mealDbPaths, []);
});

test('asking for recipes without ingredients or a cuisine asks for them', async () => {
  const { body, mealDbPaths } = await runChat(
    { message: 'Show me recipes' },
    [{ messageInEnglish: 'Test message.', intent: 'find_recipes', plan: { ingredients: [], cuisine: 'any', preferences: [] }, reply: 'Sure!', followUpOptions: [] }],
  );

  assert.equal(body.data.reply, 'Happy to help! What ingredients do you have, or which cuisine are you craving?');
  assert.deepEqual(mealDbPaths, []);
});

test('a source miss offers the personal recipe creation path without generating an AI recipe', async () => {
  const { status, body, prompts } = await runChat(
    { message: 'I only have pata. What can I make?' },
    [{ messageInEnglish: 'Test message.', intent: 'find_recipes', plan: { ingredients: ['pata'], cuisine: 'any', preferences: [] }, reply: 'Sure!', followUpOptions: [] }, { ingredients: ['pork hock'] }],
  );

  assert.equal(status, 200);
  assert.equal(prompts.length, 2);
  assert.deepEqual(body, {
    data: {
      reply: "I couldn't find source recipes that match your current ingredients. You can create your own version and save it to My recipes.",
      action: 'choose_fallback',
      plan: { ingredients: ['pork hock'], cuisine: 'any', preferences: [] },
      followUpOptions: [],
      fallbackOptions: [{ id: 'broaden_ingredients', label: 'Show recipes with pork' }, { id: 'add_recipe', label: 'Create your own version' }],
      offerRecipeSearch: false,
      recipes: [],
    },
  });
});

test('a question about shown recipes is answered from recipe data without a new search', async () => {
  const { body, prompts, mealDbPaths } = await runChat(
    { message: 'Are these filipino foods?', plan: tofuPlan, shownRecipeIds: ['52814'] },
    [{ messageInEnglish: 'Test message.', intent: 'chat', plan: tofuPlan, reply: 'No. Ma Po Tofu is listed as a Chinese recipe.', followUpOptions: [] }],
    [tofuMeal],
  );

  assert.equal(prompts.length, 1);
  assert.match(prompts[0], /"area":"Chinese"/);
  assert.equal(mealDbPaths.length, 1);
  assert.match(mealDbPaths[0], /lookup\.php\?i=52814$/);
  assert.equal(body.data.reply, 'No. Ma Po Tofu is listed as a Chinese recipe.');
  assert.deepEqual(body.data.recipes, []);
});

test('an unusable chat reply returns a provider error instead of a server error', async () => {
  const { status, body } = await runChat(
    { message: 'How long do I fry tofu?', plan: tofuPlan },
    [{ messageInEnglish: 'Test message.', intent: 'chat', plan: tofuPlan, reply: 'x'.repeat(2_001), followUpOptions: [] }],
  );

  assert.equal(status, 502);
  assert.equal(body.error.code, 'AI_PROVIDER_INVALID_RESPONSE');
});

test('a published community recipe is found when TheMealDB has no match', async () => {
  hasCommunityRecipes = true;

  try {
    const { body } = await runChat(
      { message: 'Find recipes', plan: { ingredients: ['pork belly'], cuisine: 'any', preferences: [] }, findRecipes: true },
      [{ ingredients: ['pork belly'] }, { recipeIds: [`community:${communityRecipeId}`] }],
    );
    const [recipe] = body.data.recipes;

    assert.equal(body.data.reply, 'I found 1 matching recipe for you. Sinigang includes pork belly from your ingredients.');
    assert.equal(recipe.id, `community:${communityRecipeId}`);
    assert.equal(recipe.source, 'community');
    assert.equal(recipe.sourceUrl, 'https://www.tiktok.com/@cook.ph/video/123');
    assert.equal(recipe.coverSourceUrl, 'https://www.tiktok.com/@cook.ph/video/123');
    assert.deepEqual(recipe.alreadyHave.map((ingredient: { name: string }) => ingredient.name), ['pork belly']);
  } finally {
    hasCommunityRecipes = false;
  }
});

test('a saved translation finds a Tagalog ingredient by its English name', async () => {
  hasCommunityRecipes = true;

  try {
    const { body } = await runChat(
      { message: 'Find recipes', plan: { ingredients: ['tomato'], cuisine: 'any', preferences: [] }, findRecipes: true },
      [{ ingredients: ['tomato'] }, { recipeIds: [`community:${communityRecipeId}`] }],
    );

    assert.equal(body.data.recipes[0].title, 'Sinigang');
    assert.deepEqual(body.data.recipes[0].alreadyHave.map((ingredient: { name: string }) => ingredient.name), ['kamatis']);
  } finally {
    hasCommunityRecipes = false;
  }
});

test('a question about a shown community recipe uses its data', async () => {
  hasCommunityRecipes = true;

  try {
    const { prompts, mealDbPaths } = await runChat(
      { message: 'Is this Filipino?', shownRecipeIds: [`community:${communityRecipeId}`] },
      [{ messageInEnglish: 'Test message.', intent: 'chat', plan: tofuPlan, reply: 'Yes.', followUpOptions: [] }],
    );

    assert.match(prompts[0], /"title":"Sinigang","area":"filipino"/);
    assert.deepEqual(mealDbPaths, []);
  } finally {
    hasCommunityRecipes = false;
  }
});

test('the wider search says which ingredient it used instead', async () => {
  const { body } = await runChat(
    { message: 'Show recipes with pork', plan: { ingredients: ['pork belly'], cuisine: 'any', preferences: [] }, fallbackChoice: 'broaden_ingredients' },
    [{ recipeIds: ['1'] }],
    [{ idMeal: '1', strMeal: 'Pork Stew', strInstructions: 'Cook.', strIngredient1: 'Pork' }],
  );

  assert.match(body.data.reply, /^These use pork instead of pork belly/);
  assert.deepEqual(body.data.recipes[0].alreadyHave, []);
});
