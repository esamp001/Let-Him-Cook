import assert from 'node:assert/strict';
import test from 'node:test';
import { formatVideoTime, getMealDbRecipeId, getStepClips, getStepStartTimes } from '../src/front-end-helpers/step-time.helpers.ts';

test('only recipes from TheMealDB have a meal ID', () => {
  assert.equal(getMealDbRecipeId('themealdb:52772'), '52772');
  assert.equal(getMealDbRecipeId('52772'), '52772');
  assert.equal(getMealDbRecipeId('community:469879e8-4cc2-4c94-952e-de6c0e72585b'), null);
});

test('a time is ignored when the video or the step has changed', () => {
  const tutorial = { videoId: 'abcdefghijk', stepTimes: [{ position: 0, text: 'Chop.', startSeconds: 4 }, { position: 1, text: 'Fry.', startSeconds: 9 }] };

  assert.deepEqual(getStepStartTimes(['Chop.', 'Fry.', 'Serve.'], 'abcdefghijk', tutorial), [4, 9, null]);
  assert.deepEqual(getStepStartTimes(['Chop.', 'Fry it.'], 'abcdefghijk', tutorial), [4, null]);
  assert.deepEqual(getStepStartTimes(['Chop.'], 'zzzzzzzzzzz', tutorial), [null]);
  assert.deepEqual(getStepStartTimes(['Chop.'], null, { videoId: null, stepTimes: [] }), [null]);
  assert.deepEqual(getStepStartTimes(['Chop.'], 'abcdefghijk', null), [null]);
});

test('a clip ends at the next marked moment of the video, not at the next step', () => {
  assert.deepEqual(getStepClips([20, null, 5, 5, 40]), [
    { startSeconds: 20, endSeconds: 40 },
    null,
    { startSeconds: 5, endSeconds: 20 },
    { startSeconds: 5, endSeconds: 20 },
    { startSeconds: 40, endSeconds: null },
  ]);
});

test('video times show minutes, seconds, and tenths', () => {
  assert.equal(formatVideoTime(0), '0:00.0');
  assert.equal(formatVideoTime(64.5), '1:04.5');
  assert.equal(formatVideoTime(59.96), '1:00.0');
});
