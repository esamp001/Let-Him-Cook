import assert from 'node:assert/strict';
import test from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { continueCookingConversation } from '../src/modules/ai/ai.controller.js';

const tofuPlan = { ingredients: ['tofu'], cuisine: 'any', preferences: [] };
const tofuMeal = { idMeal: '52814', strMeal: 'Ma Po Tofu', strArea: 'Chinese', strCategory: 'Beef', strInstructions: 'Cook the tofu.', strIngredient1: 'Tofu', strMeasure1: '450g' };

// Runs the chat controller with queued Ollama responses and a fixed TheMealDB result.
const runChat = async (body: unknown, ollamaResponses: unknown[], meals: unknown[] | null = null) => {
  const originalFetch = globalThis.fetch;
  const prompts: string[] = [];
  const mealDbPaths: string[] = [];
  const result: { status: number; body: any; error: unknown } = { status: 0, body: undefined, error: undefined };

  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));

    if (url.pathname === '/api/generate') {
      prompts.push(JSON.parse(String(init?.body)).prompt);
      return new Response(JSON.stringify({ response: JSON.stringify(ollamaResponses[prompts.length - 1]) }), { status: 200 });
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
      fallbackOptions: [{ id: 'add_recipe', label: 'Create your own version' }],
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
