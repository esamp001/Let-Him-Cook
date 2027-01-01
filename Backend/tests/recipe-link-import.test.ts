import assert from 'node:assert/strict';
import test from 'node:test';
import { keepStatedDetails } from '../src/back-end-helpers/recipe-draft.helpers.js';
import { countCookingVerbs, getMonthStart, getSpeechCredits, hasRecipeText, removeHashtags } from '../src/back-end-helpers/recipe-import.helpers.js';
import { isSupadataError } from '../src/back-end-helpers/supadata-error.helpers.js';
import { getTikTokCaption, getTikTokSpeech } from '../src/modules/recipe-imports/supadata.client.js';

const videoUrl = 'https://www.tiktok.com/@cook.ph/video/123';

const withResponses = async (responses: Response[], run: (requestedUrls: string[]) => Promise<void>) => {
  const originalFetch = globalThis.fetch;
  const requestedUrls: string[] = [];

  globalThis.fetch = async (input) => {
    requestedUrls.push(String(input));
    const nextResponse = responses.shift();
    if (!nextResponse) throw new Error('offline');
    return nextResponse;
  };

  try {
    await run(requestedUrls);
  } finally {
    globalThis.fetch = originalFetch;
  }
};

test('cooking verbs are found in English and Tagalog but not in hashtags', () => {
  assert.equal(countCookingVerbs('Melt the butter, then add shrimp.'), 2);
  assert.ok(countCookingVerbs('Nililinisan ko yung shrimp tapos nilalagyan ko ng garlic') >= 2);
  assert.equal(countCookingVerbs('Easiest way of cooking shrimp! #cook #fry #lutongbahay'), 0);
  assert.equal(removeHashtags('Adobo #ulam  #fyp'), 'Adobo');
});

test('garbled speech and music are not treated as a recipe', () => {
  assert.equal(hasRecipeText('Adobong Pata ng Baboy', 'I don\'t know.'), false);
  assert.equal(hasRecipeText('', 'Boil the pork, then add tamarind.'), true);
  assert.equal(hasRecipeText(`Ingredients: ${'shrimp, garlic, butter, '.repeat(8)}`, ''), true);
});

test('steps are left empty when the text has none', () => {
  const draft = { title: 'Shrimp', description: 'Dish.', cuisine: 'other' as const, cookingTimeMinutes: null, difficulty: null, ingredients: [{ name: 'Shrimp', quantity: 'Not specified', optional: false, englishName: '' }], steps: ['Invented step.'] };

  assert.deepEqual(keepStatedDetails(draft, 'Ingredients: shrimp, garlic, butter').steps, []);
  assert.deepEqual(keepStatedDetails(draft, 'Fry the shrimp.').steps, ['Invented step.']);
});

test('credits and the monthly reset are calculated', () => {
  assert.equal(getSpeechCredits(33), 2);
  assert.equal(getSpeechCredits(105), 4);
  assert.equal(getMonthStart(new Date('2026-12-29T10:00:00Z')).toISOString(), '2026-12-01T00:00:00.000Z');
});

test('the caption and video length are read from Supadata', async () => {
  await withResponses([Response.json({ title: null, description: 'Adobo', media: { duration: 60 } })], async (requestedUrls) => {
    assert.deepEqual(await getTikTokCaption(videoUrl), { text: 'Adobo', durationSeconds: 60, coverUrl: null });
    assert.equal(new URL(requestedUrls[0]).searchParams.get('url'), videoUrl);
  });
});

test('speech is requested in Filipino and waits for a job', async () => {
  await withResponses([Response.json({ jobId: 'job-1' }, { status: 202 }), Response.json({ status: 'completed', content: [{ text: 'Lagyan ng bawang.', offset: 1_250, duration: 900, lang: 'fil' }, { text: ' ', offset: 2_000 }, { text: 'Igisa.', offset: 3_000 }] })], async (requestedUrls) => {
    assert.deepEqual(await getTikTokSpeech(videoUrl), { text: 'Lagyan ng bawang. Igisa.', lines: [{ text: 'Lagyan ng bawang.', startSeconds: 1.3 }, { text: 'Igisa.', startSeconds: 3 }] });
    assert.equal(new URL(requestedUrls[0]).searchParams.get('lang'), 'fil');
    assert.ok(requestedUrls[1].endsWith('/transcript/job-1'));
  });
  await withResponses([Response.json({ content: [] })], async () => {
    assert.deepEqual(await getTikTokSpeech(videoUrl), { text: '', lines: [] });
  });
});

test('Supadata failures become expected errors', async () => {
  for (const [response, code] of [[new Response(null, { status: 429 }), 'SUPADATA_LIMIT_REACHED'], [new Response(null, { status: 404 }), 'SUPADATA_VIDEO_NOT_FOUND'], [new Response(null, { status: 500 }), 'SUPADATA_UNAVAILABLE'], [undefined, 'SUPADATA_UNAVAILABLE']] as const) {
    await withResponses(response ? [response] : [], async () => {
      await assert.rejects(getTikTokCaption(videoUrl), (error) => isSupadataError(error) && error.code === code);
    });
  }
});
