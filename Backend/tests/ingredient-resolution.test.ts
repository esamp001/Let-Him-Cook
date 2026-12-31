import assert from 'node:assert/strict';
import test from 'node:test';
import { env } from '../src/config/env.js';
import { isAiError } from '../src/back-end-helpers/ai-error.helpers.js';
import { resolveIngredientsToEnglish } from '../src/modules/ai/ai.client.js';

env.cloudflareAccountId = 'test-account';
env.cloudflareAiToken = 'test-token';

const createReply = (content: unknown) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) }, finish_reason: 'stop' }] }), { status: 200 });

test('ingredient resolver translates every supplied ingredient in one request', async () => {
  const originalFetch = globalThis.fetch;
  let requestCount = 0;

  globalThis.fetch = async () => {
    requestCount += 1;
    return createReply({ ingredients: ['eggplant', 'chicken', 'tomato'] });
  };

  try {
    const ingredients = await resolveIngredientsToEnglish(['talong', 'manok', 'kamatis']);

    assert.deepEqual(ingredients, ['eggplant', 'chicken', 'tomato']);
    assert.equal(requestCount, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('ingredient resolver rejects a response that drops an ingredient', async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async () => createReply({ ingredients: ['eggplant', 'chicken'] });

  try {
    await assert.rejects(
      resolveIngredientsToEnglish(['talong', 'manok', 'kamatis']),
      (error: unknown) => isAiError(error, 'AI_INVALID_RESPONSE')
        && error.message === 'The ingredient resolver did not return one English ingredient for every supplied ingredient.',
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
