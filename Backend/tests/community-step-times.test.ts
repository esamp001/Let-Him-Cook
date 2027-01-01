import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test, { beforeEach } from 'node:test';
import cookieParser from 'cookie-parser';
import express, { type Request, type Response as ExpressResponse } from 'express';
import { db } from '../src/database/knex.js';
import { saveStepTimes } from '../src/modules/community/community.controller.js';
import { communityRouter } from '../src/modules/community/community.routes.js';
import { listStepTimes } from '../src/modules/recipes/recipe.controller.js';

const ownerId = '00000000-0000-4000-8000-000000000001';
const otherUserId = '00000000-0000-4000-8000-000000000002';
const recipeId = '00000000-0000-4000-8000-000000000003';
const videoId = '7651166594692910357';
const addStep = { position: 0, text: 'Add the pork.', startSeconds: 4.26 };
const boilStep = { position: 1, text: 'Boil the pork.', startSeconds: 12 };
const recipe = { id: recipeId, author_user_id: ownerId, source_url: `https://www.tiktok.com/@cook/video/${videoId}`, status: 'private' };
const steps = [
  { recipe_id: recipeId, instruction: 'Add the pork.', position: 0, video_start_seconds: null },
  { recipe_id: recipeId, instruction: 'Boil the pork.', position: 1, video_start_seconds: '12.5' },
];
const tables: Record<string, Record<string, unknown>[]> = { community_recipes: [recipe], community_recipe_steps: steps };
let updates: { text: string; values: unknown[] }[] = [];

// Replaces the PostgreSQL connection. It applies each query's own filters, so these tests never need a database.
Object.assign(db.client, {
  acquireConnection: async () => ({
    query: (query: string | { text: string; values?: unknown[] }, callback: (error: null, result: unknown) => void) => {
      const { text, values = [] } = typeof query === 'string' ? { text: query } : query;
      if (text.startsWith('update')) updates.push({ text, values });
      const filters = [...text.matchAll(/"(\w+)" = \$(\d+)/g)];
      const rows = text.startsWith('select')
        ? (tables[text.match(/from "(\w+)"/)?.[1] ?? ''] ?? []).filter((row) => filters.every(([, column, position]) => row[column] === values[Number(position) - 1]))
        : [];
      callback(null, { command: text.split(' ')[0].toUpperCase(), rows, rowCount: rows.length });
    },
  }),
  releaseConnection: async () => undefined,
});

const callAs = async (handler: typeof saveStepTimes, user: { id: string; role: string } | undefined, requestedId: string, body?: unknown) => {
  const result: { status: number; body: any } = { status: 0, body: undefined };
  const response = {
    locals: { authUser: user },
    status: (status: number) => {
      result.status = status;
      return response;
    },
    json: (responseBody: unknown) => {
      result.body = responseBody;
      return response;
    },
  } as unknown as ExpressResponse;

  await handler({ params: { recipeId: requestedId }, body } as unknown as Request, response, (error?: unknown) => {
    throw error;
  });
  return result;
};

const owner = { id: ownerId, role: 'user' };

beforeEach(() => {
  updates = [];
  recipe.status = 'private';
});

test('the owner saves times, and a step that is not marked loses its old time', async () => {
  const { status, body } = await callAs(saveStepTimes, owner, recipeId, { videoId, stepTimes: [addStep] });

  assert.equal(status, 200);
  assert.deepEqual(body.data, { videoId, stepTimes: [{ ...addStep, startSeconds: 4.3 }] });
  assert.deepEqual(updates.map(({ values }) => values), [[null, recipeId], [4.3, recipeId, 0]]);
});

test('saving times on a published recipe does not send it back for review', async () => {
  recipe.status = 'published';

  assert.equal((await callAs(saveStepTimes, owner, recipeId, { videoId, stepTimes: [addStep, boilStep] })).status, 200);
  assert.equal(updates.some(({ text }) => text.startsWith('update "community_recipes"')), false);
});

test('only the owner can save times, not another user or an admin', async () => {
  for (const status of ['private', 'published']) {
    recipe.status = status;

    for (const user of [{ id: otherUserId, role: 'user' }, { id: otherUserId, role: 'admin' }]) {
      assert.equal((await callAs(saveStepTimes, user, recipeId, { videoId, stepTimes: [addStep] })).status, 404);
    }
  }

  assert.deepEqual(updates, []);
});

test('times for another video, another step, or outside the limits are not saved', async () => {
  const cases: [string, unknown, number][] = [
    [recipeId, { videoId: '1', stepTimes: [addStep] }, 409],
    [recipeId, { videoId, stepTimes: [{ ...addStep, text: 'Add the chicken.' }] }, 409],
    [recipeId, { videoId, stepTimes: [{ ...addStep, position: 1 }] }, 409],
    [otherUserId, { videoId, stepTimes: [addStep] }, 404],
    ['x', { videoId, stepTimes: [addStep] }, 400],
    [recipeId, { videoId: 'abc', stepTimes: [addStep] }, 400],
    [recipeId, { videoId, stepTimes: [addStep, addStep] }, 400],
    [recipeId, { videoId, stepTimes: [{ ...addStep, startSeconds: -1 }] }, 400],
    [recipeId, { videoId, stepTimes: [{ ...addStep, startSeconds: 10_801 }] }, 400],
  ];

  for (const [requestedId, body, expectedStatus] of cases) {
    assert.equal((await callAs(saveStepTimes, owner, requestedId, body)).status, expectedStatus, JSON.stringify(body));
  }

  assert.deepEqual(updates, []);
});

test('only people who may see the recipe can read its times', async () => {
  const marked = { data: { videoId, stepTimes: [{ position: 1, text: 'Boil the pork.', startSeconds: 12.5 }] } };
  const requestedId = `community:${recipeId}`;

  assert.deepEqual((await callAs(listStepTimes, owner, requestedId)).body, marked);
  assert.deepEqual((await callAs(listStepTimes, { id: otherUserId, role: 'admin' }, requestedId)).body, marked);
  assert.equal((await callAs(listStepTimes, { id: otherUserId, role: 'user' }, requestedId)).status, 404);
  assert.equal((await callAs(listStepTimes, undefined, requestedId)).status, 404);

  recipe.status = 'published';
  assert.deepEqual((await callAs(listStepTimes, undefined, requestedId)).body, marked);
});

test('a visitor who is not signed in cannot save times', async () => {
  const server = express().use(express.json()).use(cookieParser()).use('/community', communityRouter).listen(0, '127.0.0.1');

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/community/recipes/${recipeId}/step-times`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId, stepTimes: [addStep] }),
    });

    assert.equal(response.status, 401);
  } finally {
    server.close();
  }
});
