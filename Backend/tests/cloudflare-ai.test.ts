import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, RequestHandler, Response } from 'express';
import { getInvalidReplyReason } from '../src/back-end-helpers/ai-error.helpers.js';
import { getJsonText, isCloudflareDailyLimit } from '../src/back-end-helpers/cloudflare-ai.helpers.js';
import { env } from '../src/config/env.js';
import { extractRecipeDraft, generateChatTurn, generateRecipeSuggestions, resolveIngredientsToEnglish, selectExternalRecipeHighlights } from '../src/modules/ai/ai.client.js';
import { continueCookingConversation, createRecipeDraft, generateRecipes } from '../src/modules/ai/ai.controller.js';
import type { CookingPlan } from '../src/modules/ai/ai.types.js';

env.aiProvider = 'cloudflare';
env.cloudflareAccountId = 'test-account';
env.cloudflareAiToken = 'test-token';

const plan: CookingPlan = { ingredients: ['tofu'], cuisine: 'any', preferences: [] };
const recipeText = 'Garlic shrimp. Melt the butter, then cook the shrimp for two minutes.';
const draft = { title: 'Garlic shrimp', description: 'Quick shrimp.', cuisine: 'other', cookingTimeMinutes: null, difficulty: null, ingredients: [{ name: 'shrimp', quantity: '500g', optional: false }], steps: ['Cook the shrimp.'] };
const suggestion = { title: 'Fried tofu', description: 'Crispy tofu.', cookingTimeMinutes: 15, difficulty: 'Easy', ingredients: [{ name: 'tofu', quantity: '1 block', optional: false }], steps: ['Fry the tofu.'], videoSearchQuery: 'fried tofu', recommendationReason: 'Uses your tofu.' };

const createReply = (content: unknown, finishReason = 'stop') => new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: finishReason }] }), { status: 200 });

// Answers every request with the given reply and returns what was sent.
const withCloudflare = async <TResult>(createResponse: () => Response, run: () => Promise<TResult>) => {
  const originalFetch = globalThis.fetch;
  const requests: { url: string; authorization: string | null; body: any }[] = [];

  globalThis.fetch = async (input, init) => {
    requests.push({ url: String(input), authorization: new Headers(init?.headers).get('Authorization'), body: JSON.parse(String(init?.body)) });
    return createResponse();
  };

  try {
    return { result: await run(), requests };
  } finally {
    globalThis.fetch = originalFetch;
  }
};

const runHandler = async (handler: RequestHandler, body: unknown) => {
  const result: { status: number; body: any } = { status: 0, body: undefined };
  const response = {
    status: (status: number) => {
      result.status = status;
      return response;
    },
    json: (responseBody: unknown) => {
      result.body = responseBody;
      return response;
    },
  } as unknown as Response;

  await handler({ body } as Request, response, (error?: unknown) => {
    throw error;
  });
  return result;
};

test('every AI feature sends its request to Cloudflare with a JSON schema', async () => {
  const features: [string, unknown, () => Promise<unknown>][] = [
    ['chat', { messageInEnglish: 'Hi', intent: 'chat', plan, reply: 'Hello!', followUpOptions: [] }, () => generateChatTurn('Hi', plan, [], [])],
    ['ingredient names', { ingredients: ['eggplant'] }, () => resolveIngredientsToEnglish(['talong'])],
    ['best matches', { recipeIds: ['1'] }, () => selectExternalRecipeHighlights(plan, [])],
    ['written recipe draft', draft, () => extractRecipeDraft(recipeText)],
    ['spoken recipe draft', draft, () => extractRecipeDraft(recipeText, true)],
    ['recipe suggestions', { availableIngredients: ['tofu'], preferences: [], recipes: [suggestion] }, () => generateRecipeSuggestions('tofu', 'any')],
  ];

  for (const [name, reply, run] of features) {
    const { result, requests } = await withCloudflare(() => createReply(JSON.stringify(reply)), run);

    assert.ok(result, name);
    assert.equal(requests.length, 1, name);
    assert.equal(requests[0].url, 'https://api.cloudflare.com/client/v4/accounts/test-account/ai/v1/chat/completions', name);
    assert.equal(requests[0].authorization, 'Bearer test-token', name);
    assert.equal(requests[0].body.model, env.cloudflareAiModel, name);
    assert.equal(requests[0].body.response_format.json_schema.schema.type, 'object', name);
  }
});

test('a used-up daily limit asks the user to come back tomorrow in every AI feature', async () => {
  const createLimitResponse = () => new Response(JSON.stringify({ errors: [{ code: 3036, message: 'You have used up your daily free allocation of 10,000 neurons.' }] }), { status: 429 });
  const handlers: [RequestHandler, unknown, string][] = [
    [continueCookingConversation, { message: 'Hi' }, 'The cooking assistant has reached its limit for today. Please try again tomorrow.'],
    [createRecipeDraft, { rawText: recipeText }, 'The recipe importer has reached its limit for today. Please try again tomorrow.'],
    [generateRecipes, { message: 'a new request' }, 'The cooking assistant has reached its limit for today. Please try again tomorrow.'],
  ];

  for (const [handler, body, message] of handlers) {
    const { result } = await withCloudflare(createLimitResponse, () => runHandler(handler, body));
    assert.equal(result.status, 503);
    assert.deepEqual(result.body.error, { code: 'AI_DAILY_LIMIT_REACHED', message });
  }
});

test('other Cloudflare failures and missing keys say the assistant is not available', async () => {
  const { result: rejected } = await withCloudflare(() => new Response('{"errors":[{"code":10000,"message":"Authentication error"}]}', { status: 401 }), () => runHandler(continueCookingConversation, { message: 'Hi' }));
  assert.deepEqual(rejected.body.error, { code: 'AI_PROVIDER_UNAVAILABLE', message: 'The cooking assistant is not available right now. Please try again shortly.' });

  env.cloudflareAiToken = '';
  try {
    const { result, requests } = await withCloudflare(() => createReply('{}'), () => runHandler(continueCookingConversation, { message: 'Hi' }));
    assert.equal(result.status, 503);
    assert.equal(requests.length, 0);
  } finally {
    env.cloudflareAiToken = 'test-token';
  }
});

test('an unusable recipe draft asks for clearer text instead of failing', async () => {
  const { result, requests } = await withCloudflare(() => createReply('I cannot do that.'), () => runHandler(createRecipeDraft, { rawText: recipeText }));

  assert.equal(result.status, 422);
  assert.equal(requests.length, 1);
});

test('a rejected recipe draft logs the reason without the recipe text', async () => {
  const replies: [string, string][] = [
    ['{"title": "Secret sinigang", "ingredients": [{"name": "onion"', 'Recipe draft rejected: recipe draft import returned incomplete or invalid JSON.'],
    [JSON.stringify({ ...draft, title: 'Secret sinigang', cuisine: 'secret', steps: [] }), 'Recipe draft rejected: cuisine (invalid_enum_value), steps (too_small)'],
  ];
  const originalWarn = console.warn;

  for (const [reply, expectedLog] of replies) {
    const logs: string[] = [];
    console.warn = (message: string) => logs.push(message);

    try {
      await withCloudflare(() => createReply(reply), () => runHandler(createRecipeDraft, { rawText: recipeText }));
    } finally {
      console.warn = originalWarn;
    }

    assert.deepEqual(logs, [expectedLog]);
  }

  assert.equal(getInvalidReplyReason(new Error('Secret sinigang')), 'Unknown reason.');
});

test('the recipe draft prompt asks for JSON on one line, so the model does not fill its reply with blank lines', async () => {
  const { requests } = await withCloudflare(() => createReply(JSON.stringify(draft)), () => extractRecipeDraft(recipeText));
  assert.match(requests[0].body.messages[0].content, /Write the JSON on one line, without line breaks or indentation\./);
});

test('a cut-off recipe draft is marked as possibly incomplete', async () => {
  const { result } = await withCloudflare(() => createReply(JSON.stringify(draft), 'length'), () => extractRecipeDraft(recipeText));
  assert.equal(result.mayBeIncomplete, true);
});

test('reads JSON from code fences and parsed objects, and tells the daily limit from a busy service', () => {
  assert.equal(getJsonText('```json\n{"a":1}\n```'), '{"a":1}');
  assert.equal(getJsonText({ a: 1 }), '{"a":1}');
  assert.equal(getJsonText(null), '');
  assert.equal(getJsonText('No JSON here'), '');
  assert.equal(isCloudflareDailyLimit(429, '{"code":3036}'), true);
  assert.equal(isCloudflareDailyLimit(429, '{"code":3040,"message":"Capacity temporarily exceeded"}'), false);
});
