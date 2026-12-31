import assert from 'node:assert/strict';
import test from 'node:test';
import { getPhotoType } from '../src/back-end-helpers/recipe-photo.helpers.js';
import { isTikTokImageUrl } from '../src/back-end-helpers/tiktok.helpers.js';
import { readTikTokCover } from '../src/modules/community/tiktok-cover.client.js';
import { getTikTokCaption } from '../src/modules/recipe-imports/supadata.client.js';

const coverUrl = 'https://p16-common-sign.tiktokcdn-us.com/cover.image?x-expires=1';
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);

// Answers every request with the given reply and returns the requests that were sent.
const withResponse = async <TResult>(createResponse: () => Response, run: () => Promise<TResult>) => {
  const originalFetch = globalThis.fetch;
  const requests: { url: string; redirect?: string }[] = [];

  globalThis.fetch = async (input, init) => {
    requests.push({ url: String(input), redirect: init?.redirect });
    return createResponse();
  };

  try {
    return { result: await run(), requests };
  } finally {
    globalThis.fetch = originalFetch;
  }
};

test('only https addresses on TikTok image servers are opened', async () => {
  assert.equal(isTikTokImageUrl(coverUrl), true);
  assert.equal(isTikTokImageUrl('https://p16-sign-sg.tiktokcdn.com/a.jpeg'), true);

  for (const url of ['http://p16.tiktokcdn.com/a', 'https://127.0.0.1/a', 'https://eviltiktokcdn.com/a', 'https://p16.tiktokcdn.com.evil.com/a', 'https://p16.tiktokcdn.com:8080/a', 'https://user@p16.tiktokcdn.com/a', 'not a link']) {
    assert.equal(isTikTokImageUrl(url), false, url);
    const { result, requests } = await withResponse(() => new Response(new Uint8Array(jpeg)), () => readTikTokCover(url));
    assert.equal(result, undefined);
    assert.equal(requests.length, 0);
  }
});

test('a cover is read without following redirects', async () => {
  const saved = await withResponse(() => new Response(new Uint8Array(jpeg)), () => readTikTokCover(coverUrl));
  const redirected = await withResponse(() => new Response(null, { status: 302, headers: { Location: 'http://127.0.0.1/' } }), () => readTikTokCover(coverUrl));

  assert.deepEqual(saved.result, jpeg);
  assert.equal(saved.requests[0].redirect, 'manual');
  assert.equal(redirected.result, undefined);
  assert.equal(redirected.requests.length, 1);
});

test('expired, oversized, and non-picture covers are skipped', async () => {
  const replies: (() => Response)[] = [
    () => new Response(null, { status: 403 }),
    () => new Response(new Uint8Array(Buffer.concat([jpeg, Buffer.alloc(2 * 1_024 * 1_024)]))),
    () => new Response('<html></html>', { headers: { 'Content-Type': 'image/jpeg' } }),
  ];

  for (const reply of replies) {
    assert.equal((await withResponse(reply, () => readTikTokCover(coverUrl))).result, undefined);
  }
});

test('the picture type is read from the file itself', () => {
  assert.equal(getPhotoType(jpeg), 'image/jpeg');
  assert.equal(getPhotoType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), 'image/png');
  assert.equal(getPhotoType(Buffer.from('RIFF0000WEBPVP8 ')), 'image/webp');
  assert.equal(getPhotoType(Buffer.from('<svg>')), null);
});

test('the import keeps only a cover address from TikTok', async () => {
  const getCoverUrl = async (thumbnailUrl: string) => (await withResponse(() => Response.json({ description: 'Adobo', media: { duration: 60, thumbnailUrl } }), () => getTikTokCaption('https://www.tiktok.com/@cook/video/1'))).result.coverUrl;

  assert.equal(await getCoverUrl(coverUrl), coverUrl);
  assert.equal(await getCoverUrl('https://example.com/cover.jpg'), null);
});
