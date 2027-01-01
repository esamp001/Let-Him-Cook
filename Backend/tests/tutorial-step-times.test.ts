import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express, { type Request, type Response as ExpressResponse } from 'express';
import { db } from '../src/database/knex.js';
import { saveTutorialStepTimes } from '../src/modules/moderation/moderation.controller.js';
import { moderationRouter } from '../src/modules/moderation/moderation.routes.js';
import { recipeRouter } from '../src/modules/recipes/recipe.routes.js';

const videoId = 'abcdefghijk';
const meal = {
  idMeal: '1',
  strMeal: 'Garlic rice',
  strInstructions: 'Chop the garlic.\r\nFry the garlic.',
  strIngredient1: 'Garlic',
  strMeasure1: '1 clove',
  strYoutube: `https://www.youtube.com/watch?v=${videoId}`,
};
const chopStep = { position: 0, text: 'Chop the garlic.', startSeconds: 4.26 };
const fryStep = { position: 1, text: 'Fry the garlic.', startSeconds: 12 };
let queries: { text: string; values: unknown[] }[] = [];

// Replaces the PostgreSQL connection, so these tests never need a database.
Object.assign(db.client, {
  acquireConnection: async () => ({
    query: (query: string | { text: string; values?: unknown[] }, callback: (error: null, result: unknown) => void) => {
      const { text, values = [] } = typeof query === 'string' ? { text: query } : query;
      queries.push({ text, values });
      const rows = text.startsWith('select') ? [{ video_id: videoId, step_position: 1, step_text: 'Fry the garlic.', start_seconds: '12.5' }] : [];
      callback(null, { command: text.split(' ')[0].toUpperCase(), rows, rowCount: rows.length });
    },
  }),
  releaseConnection: async () => undefined,
});

const saveTimes = async (mealId: string, body: unknown) => {
  const originalFetch = globalThis.fetch;
  const result: { status: number; body: any } = { status: 0, body: undefined };
  const response = {
    locals: {},
    status: (status: number) => {
      result.status = status;
      return response;
    },
    json: (responseBody: unknown) => {
      result.body = responseBody;
      return response;
    },
  } as unknown as ExpressResponse;

  queries = [];
  globalThis.fetch = async (input) => Response.json({ meals: String(input).endsWith('i=1') ? [meal] : null });

  try {
    await saveTutorialStepTimes({ params: { mealId }, body } as unknown as Request, response, (error?: unknown) => {
      throw error;
    });
    return result;
  } finally {
    globalThis.fetch = originalFetch;
  }
};

const requestFrom = async (path: string, init?: RequestInit) => {
  const app = express().use(express.json()).use('/recipes', recipeRouter).use('/moderation', moderationRouter);
  const server = app.listen(0, '127.0.0.1');

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    return await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`, init);
  } finally {
    server.close();
  }
};

test('saving replaces the old times and keeps tenths of a second', async () => {
  const { status, body } = await saveTimes('1', { videoId, stepTimes: [chopStep, fryStep] });

  assert.equal(status, 200);
  assert.deepEqual(body.data.stepTimes.map(({ startSeconds }: { startSeconds: number }) => startSeconds), [4.3, 12]);
  assert.match(queries.map(({ text }) => text).join('\n'), /delete from "tutorial_step_times"[\s\S]*insert into "tutorial_step_times"/);
});

test('clearing every step removes the times', async () => {
  const { status, body } = await saveTimes('1', { videoId, stepTimes: [] });

  assert.equal(status, 200);
  assert.deepEqual(body.data, { videoId: null, stepTimes: [] });
  assert.equal(queries.some(({ text }) => text.startsWith('insert')), false);
});

test('times for another video, another step text, or an unknown recipe are not saved', async () => {
  const cases: [string, unknown, number][] = [
    ['1', { videoId: 'zzzzzzzzzzz', stepTimes: [chopStep] }, 409],
    ['1', { videoId, stepTimes: [{ ...chopStep, text: 'Chop the onion.' }] }, 409],
    ['1', { videoId, stepTimes: [{ ...chopStep, position: 9 }] }, 409],
    ['2', { videoId, stepTimes: [chopStep] }, 404],
    ['x', { videoId, stepTimes: [chopStep] }, 400],
    ['1', { videoId, stepTimes: [chopStep, chopStep] }, 400],
    ['1', { videoId, stepTimes: [{ ...chopStep, startSeconds: -1 }] }, 400],
    ['1', { videoId, stepTimes: [{ ...chopStep, startSeconds: 10_801 }] }, 400],
  ];

  for (const [mealId, body, expectedStatus] of cases) {
    const { status } = await saveTimes(mealId, body);
    assert.equal(status, expectedStatus, JSON.stringify(body));
    assert.deepEqual(queries, []);
  }
});

test('anyone can read the times, with or without the source in the ID', async () => {
  for (const recipeId of ['1', 'themealdb:1']) {
    queries = [];
    const response = await requestFrom(`/recipes/${recipeId}/step-times`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { data: { videoId, stepTimes: [{ position: 1, text: 'Fry the garlic.', startSeconds: 12.5 }] } });
    assert.deepEqual(queries[0].values, ['1']);
  }

  assert.equal((await requestFrom('/recipes/community:1/step-times')).status, 400);
});

test('a visitor who is not signed in cannot save times', async () => {
  const response = await requestFrom('/moderation/tutorials/1/step-times', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ videoId, stepTimes: [chopStep] }),
  });

  assert.equal(response.status, 401);
});
