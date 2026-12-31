import assert from 'node:assert/strict';
import test from 'node:test';
import { isPhotoStorageError, type PhotoStorageErrorCode } from '../src/back-end-helpers/photo-storage-error.helpers.js';
import { buildPhotoFileKey } from '../src/back-end-helpers/recipe-photo.helpers.js';
import { env } from '../src/config/env.js';
import { deletePhotoFile, readPhotoFile, savePhotoFile } from '../src/modules/community/photo-storage.client.js';

const r2Settings = { r2AccountId: 'test-account', r2Bucket: 'test-bucket', r2AccessKeyId: 'test-key', r2SecretAccessKey: 'test-secret' };
const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const fileKey = buildPhotoFileKey('recipe-1', 'version-1');

// Answers every request with the given reply and returns what was sent.
const withR2 = async <TResult>(createResponse: () => Response, run: () => Promise<TResult>) => {
  const originalFetch = globalThis.fetch;
  const requests: { url: string; method?: string; authorization: string | null; body: unknown }[] = [];

  Object.assign(env, r2Settings);
  globalThis.fetch = async (input, init) => {
    requests.push({ url: String(input), method: init?.method, authorization: new Headers(init?.headers).get('Authorization'), body: init?.body });
    return createResponse();
  };

  try {
    return { result: await run(), requests };
  } finally {
    globalThis.fetch = originalFetch;
  }
};

const hasCode = (code: PhotoStorageErrorCode) => (error: unknown) => isPhotoStorageError(error) && error.code === code;

test('a photo is saved in the bucket with a signed request', async () => {
  const { requests } = await withR2(() => new Response(null, { status: 200 }), () => savePhotoFile(fileKey, photo));

  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'PUT');
  assert.equal(requests[0].url, 'https://test-account.r2.cloudflarestorage.com/test-bucket/recipes/recipe-1/version-1.jpg');
  assert.match(requests[0].authorization ?? '', /^AWS4-HMAC-SHA256 Credential=test-key\/\d{8}\/auto\/s3\/aws4_request/);
  assert.deepEqual(Buffer.from(requests[0].body as Uint8Array), photo);
});

test('a saved photo is read back, and a missing one is undefined', async () => {
  const saved = await withR2(() => new Response(new Uint8Array(photo)), () => readPhotoFile(fileKey));
  const missing = await withR2(() => new Response(null, { status: 404 }), () => readPhotoFile(fileKey));

  assert.deepEqual(saved.result, photo);
  assert.equal(missing.result, undefined);
});

test('a refused or missing bucket stops the upload', async () => {
  for (const status of [403, 404, 500]) {
    await withR2(() => new Response(null, { status }), () => assert.rejects(savePhotoFile(fileKey, photo), hasCode('PHOTO_STORAGE_UNAVAILABLE')));
  }
});

test('a failed delete is logged and does not stop the user', async (context) => {
  const logError = context.mock.method(console, 'error', () => undefined);
  await withR2(() => new Response(null, { status: 500 }), () => deletePhotoFile(fileKey));

  assert.equal(logError.mock.callCount(), 1);
  assert.ok(String(logError.mock.calls[0].arguments[0]).includes(fileKey));
});

test('photo storage is off when a setting is missing', async () => {
  const { requests } = await withR2(() => new Response(null, { status: 200 }), async () => {
    env.r2Bucket = '';
    await assert.rejects(savePhotoFile(fileKey, photo), hasCode('PHOTO_STORAGE_OFF'));
  });

  assert.equal(requests.length, 0);
});
