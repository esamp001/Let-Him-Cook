import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express, { type Request, type Response } from 'express';
import { env } from '../src/config/env.js';
import { db } from '../src/database/knex.js';
import { saveTikTokCover } from '../src/modules/community/community.controller.js';
import { communityRouter } from '../src/modules/community/community.routes.js';

const ownerId = '00000000-0000-4000-8000-000000000001';
const otherUserId = '00000000-0000-4000-8000-000000000002';
const recipeId = '00000000-0000-4000-8000-000000000003';
const ownImportId = '00000000-0000-4000-8000-000000000004';
const otherUserImportId = '00000000-0000-4000-8000-000000000005';
const otherVideoImportId = '00000000-0000-4000-8000-000000000006';
const videoUrl = 'https://www.tiktok.com/@cook/video/1';
const coverUrl = 'https://p16.tiktokcdn.com/cover.jpeg';
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

const tables: Record<string, Record<string, unknown>[]> = {
  community_recipes: [{ id: recipeId, author_user_id: ownerId, source_url: videoUrl, status: 'private' }],
  recipe_link_imports: [
    { id: ownImportId, user_id: ownerId, source_url: videoUrl, cover_url: coverUrl },
    { id: otherUserImportId, user_id: otherUserId, source_url: videoUrl, cover_url: coverUrl },
    { id: otherVideoImportId, user_id: ownerId, source_url: 'https://www.tiktok.com/@cook/video/2', cover_url: coverUrl },
  ],
};
let recipeUpdates: string[] = [];

// Applies each query's own "column = value" filters, so a removed ownership filter makes these tests fail.
const runQuery = ({ text, values = [] }: { text: string; values?: unknown[] }) => {
  if (text.startsWith('update "community_recipes"')) recipeUpdates.push(text);
  if (!text.startsWith('select')) return [];

  const filters = [...text.matchAll(/"(\w+)" = \$(\d+)/g)];
  const rows = tables[text.match(/from "(\w+)"/)?.[1] ?? ''] ?? [];
  return rows.filter((row) => filters.every(([, column, position]) => row[column] === values[Number(position) - 1]));
};

// Replaces the PostgreSQL connection, so these tests never need a database.
Object.assign(db.client, {
  acquireConnection: async () => ({
    query: (query: string | { text: string; values?: unknown[] }, callback: (error: null, result: unknown) => void) => {
      const rows = runQuery(typeof query === 'string' ? { text: query } : query);
      callback(null, { command: 'SELECT', rows, rowCount: rows.length });
    },
  }),
  releaseConnection: async () => undefined,
});

const copyCover = async (userId: string, importId: string) => {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];
  const result: { status: number; body: any; requests: string[] } = { status: 0, body: undefined, requests };
  const response = {
    locals: { authUser: { id: userId, email: 'cook@example.com', name: 'Cook', role: 'user', emailVerified: true } },
    status: (status: number) => {
      result.status = status;
      return response;
    },
    json: (responseBody: unknown) => {
      result.body = responseBody;
      return response;
    },
  } as unknown as Response;

  recipeUpdates = [];
  Object.assign(env, { r2AccountId: 'test-account', r2Bucket: 'test-bucket', r2AccessKeyId: 'test-key', r2SecretAccessKey: 'test-secret' });
  globalThis.fetch = async (input, init) => {
    requests.push(`${init?.method ?? 'GET'} ${new URL(String(input)).hostname}`);
    return new Response(jpeg);
  };

  try {
    await saveTikTokCover({ params: { recipeId }, body: { importId } } as unknown as Request, response, (error?: unknown) => {
      throw error;
    });
    return result;
  } finally {
    globalThis.fetch = originalFetch;
  }
};

test('the owner can copy the cover from their own import of the same video', async () => {
  const { status, body, requests } = await copyCover(ownerId, ownImportId);

  assert.equal(status, 200);
  assert.match(body.data.imageUrl, new RegExp(`^/api/v1/community/recipes/${recipeId}/photo`));
  assert.deepEqual(requests, ['GET p16.tiktokcdn.com', 'PUT test-account.r2.cloudflarestorage.com']);
  assert.match(recipeUpdates[0], /"is_tiktok_cover" = /);
});

test('another user cannot change the photo of a recipe', async () => {
  const { status, requests } = await copyCover(otherUserId, otherUserImportId);

  assert.equal(status, 404);
  assert.deepEqual(requests, []);
  assert.deepEqual(recipeUpdates, []);
});

test('an import from another user or of another video is refused before anything is opened', async () => {
  for (const importId of [otherUserImportId, otherVideoImportId]) {
    const { status, body, requests } = await copyCover(ownerId, importId);

    assert.equal(status, 422);
    assert.equal(body.error.code, 'COVER_NOT_AVAILABLE');
    assert.deepEqual(requests, []);
    assert.deepEqual(recipeUpdates, []);
  }
});

test('uploads and TikTok covers share one limit of 30 in 15 minutes', async () => {
  const server = express().use(communityRouter).listen(0, '127.0.0.1');

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address() as AddressInfo;
    const sendPhoto = async (path: string) => (await fetch(`http://127.0.0.1:${port}/recipes/${recipeId}/photo${path}`, { method: 'PUT' })).status;

    for (let count = 0; count < 15; count += 1) {
      assert.equal(await sendPhoto('/upload'), 401);
      assert.equal(await sendPhoto('/tiktok-cover'), 401);
    }

    assert.equal(await sendPhoto('/upload'), 429);
    assert.equal(await sendPhoto('/tiktok-cover'), 429);
    assert.equal(await sendPhoto(''), 401);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
