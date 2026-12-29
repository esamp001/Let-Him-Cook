import assert from 'node:assert/strict';
import test from 'node:test';
import { keepStatedIngredientDetails } from '../src/back-end-helpers/recipe-draft.helpers.js';
import { getTikTokPostUrl, isTikTokUrl } from '../src/back-end-helpers/tiktok.helpers.js';
import { recipeDraftRequestSchema } from '../src/modules/ai/ai.types.js';
import { createCommunityRecipeSchema, submitRecipeRequestSchema } from '../src/modules/community/community.schemas.js';
import { resolveTikTokUrl } from '../src/modules/recipes/tiktok.client.js';

const postUrl = 'https://www.tiktok.com/@cook.ph/video/6718335390845095173';

test('only https links on TikTok domains are accepted', () => {
  assert.equal(isTikTokUrl(postUrl), true);
  assert.equal(isTikTokUrl('https://vt.tiktok.com/ZS123/'), true);

  for (const url of ['http://www.tiktok.com/@a/video/1', 'https://tiktok.com.evil.com/@a/video/1', 'https://eviltiktok.com/', 'https://www.tiktok.com@evil.com/', 'https://www.tiktok.com:8443/', 'javascript:alert(1)', 'not a link']) {
    assert.equal(isTikTokUrl(url), false, url);
  }
});

test('post links lose their tracking details', () => {
  assert.equal(getTikTokPostUrl(`${postUrl}?_r=1&sender_device=mobile`), postUrl);
  assert.equal(getTikTokPostUrl('https://m.tiktok.com/v/123.html'), 'https://www.tiktok.com/@/video/123');
  assert.equal(getTikTokPostUrl('https://vt.tiktok.com/ZS123/'), null);
});

test('short links follow TikTok redirects and never leave TikTok', async () => {
  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];
  const redirects: Record<string, string> = {
    'https://vt.tiktok.com/good/': `${postUrl}?_r=1`,
    'https://vt.tiktok.com/expired/': 'https://www.tiktok.com/',
    'https://vt.tiktok.com/elsewhere/': 'https://example.com/internal',
  };

  globalThis.fetch = async (input) => {
    const url = String(input);
    requestedUrls.push(url);
    if (url === 'https://vt.tiktok.com/offline/') throw new Error('offline');
    return new Response(null, redirects[url] ? { status: 302, headers: { location: redirects[url] } } : { status: 200 });
  };

  try {
    assert.equal(await resolveTikTokUrl(postUrl), postUrl);
    assert.equal(requestedUrls.length, 0);
    assert.equal(await resolveTikTokUrl('https://vt.tiktok.com/good/'), postUrl);

    for (const url of ['https://vt.tiktok.com/expired/', 'https://vt.tiktok.com/elsewhere/', 'https://vt.tiktok.com/offline/']) {
      assert.equal(await resolveTikTokUrl(url), url);
    }

    assert.equal(requestedUrls.includes('https://example.com/internal'), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('the TikTok link is optional and other links are rejected', () => {
  const rawText = 'Chicken adobo with soy sauce and vinegar.';
  const recipe = { title: 'Adobo', ingredients: [{ name: 'Chicken' }], steps: ['Simmer.'] };

  assert.equal(recipeDraftRequestSchema.safeParse({ rawText }).success, true);
  assert.equal(recipeDraftRequestSchema.safeParse({ rawText, videoUrl: 'https://example.com' }).success, false);
  assert.equal(createCommunityRecipeSchema.parse(recipe).sourceUrl, null);
  assert.equal(createCommunityRecipeSchema.safeParse({ ...recipe, sourceUrl: 'https://example.com' }).success, false);
});

test('permission is never assumed when a recipe is submitted', () => {
  assert.equal(submitRecipeRequestSchema.parse(undefined).hasPermission, false);
  assert.equal(submitRecipeRequestSchema.parse({ hasPermission: true }).hasPermission, true);
});

test('invented quantities and optional marks are removed from a draft', () => {
  const toDraft = (quantities: string[]) => ({
    title: 'Shrimp',
    description: '',
    cuisine: 'other' as const,
    cookingTimeMinutes: null,
    difficulty: null,
    ingredients: quantities.map((quantity) => ({ name: 'Ingredient', quantity, optional: true })),
    steps: ['Cook.'],
  });
  const draft = keepStatedIngredientDetails(toDraft(['500g', 'some', '3 tablespoons', '1 tbsp']), '500g shrimp, some garlic, 3 tbsp butter and calamansi.');

  assert.deepEqual(draft.ingredients.map((ingredient) => ingredient.quantity), ['500g', 'some', '3 tablespoons', 'Not specified']);
  assert.equal(draft.ingredients.some((ingredient) => ingredient.optional), false);

  const wordedDraft = keepStatedIngredientDetails(toDraft(['1 cup', '1/2 tsp', '2 cloves']), 'One cup rice, ½ tsp salt, dalawang cloves garlic. Chili is optional.');

  assert.deepEqual(wordedDraft.ingredients.map((ingredient) => ingredient.quantity), ['1 cup', '1/2 tsp', '2 cloves']);
  assert.equal(wordedDraft.ingredients[0].optional, true);
});
