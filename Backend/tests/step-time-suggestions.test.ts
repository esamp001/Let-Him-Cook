import assert from 'node:assert/strict';
import test from 'node:test';
import { getSuggestedTimes } from '../src/back-end-helpers/step-time.helpers.js';
import { env } from '../src/config/env.js';
import { suggestStepTimes } from '../src/modules/ai/ai.client.js';
import { recipeDraftRequestSchema } from '../src/modules/ai/ai.types.js';

const spokenLines = [{ text: 'Hello po.', startSeconds: 0 }, { text: 'Igisa ang bawang.', startSeconds: 4.2 }, { text: 'Ilagay ang baboy.', startSeconds: 9.8 }];
const steps = ['Igisa ang bawang.', 'Ilagay ang baboy.', 'Ihain.'];

const withAiReply = async (reply: () => Response, run: (prompts: string[]) => Promise<void>) => {
  const originalFetch = globalThis.fetch;
  const { cloudflareAccountId, cloudflareAiToken } = env;
  const prompts: string[] = [];
  Object.assign(env, { cloudflareAccountId: 'account', cloudflareAiToken: 'token' });
  globalThis.fetch = async (_input, options) => {
    prompts.push(String(options?.body));
    return reply();
  };

  try {
    await run(prompts);
  } finally {
    globalThis.fetch = originalFetch;
    Object.assign(env, { cloudflareAccountId, cloudflareAiToken });
  }
};

const toReply = (content: string) => () => Response.json({ choices: [{ message: { content }, finish_reason: 'stop' }] });

test('times come from the speech, and unusable lines give no time', () => {
  assert.deepEqual(getSuggestedTimes(3, [1, 2, -1], spokenLines), [4.2, 9.8, null]);
  assert.deepEqual(getSuggestedTimes(3, [1, 99, 2], spokenLines), [4.2, null, 9.8]);
  assert.deepEqual(getSuggestedTimes(3, [1, 2], spokenLines), [null, null, null]);
});

test('each step gets the time of the line that AI picked', async () => {
  await withAiReply(toReply('{"lines":[1,2,-1]}'), async (prompts) => {
    assert.deepEqual(await suggestStepTimes(steps, spokenLines), [4.2, 9.8, null]);
    assert.equal(prompts.length, 1);
    assert.equal(prompts[0].includes('9.8'), false);
  });
});

test('a failed or unusable answer leaves the steps without times', async () => {
  for (const reply of [toReply('not json'), toReply('{"lines":["one"]}'), () => new Response(null, { status: 500 })]) {
    await withAiReply(reply, async () => {
      assert.deepEqual(await suggestStepTimes(steps, spokenLines), [null, null, null]);
    });
  }
});

test('AI is not asked when there is no speech or no step', async () => {
  await withAiReply(toReply('{"lines":[]}'), async (prompts) => {
    assert.deepEqual(await suggestStepTimes(steps, []), [null, null, null]);
    assert.deepEqual(await suggestStepTimes([], spokenLines), []);
    assert.equal(prompts.length, 0);
  });
});

test('pasted text needs no spoken lines', () => {
  const rawText = 'Chicken adobo with soy sauce and vinegar.';

  assert.deepEqual(recipeDraftRequestSchema.parse({ rawText }).spokenLines, []);
  assert.equal(recipeDraftRequestSchema.safeParse({ rawText, spokenLines: [{ text: 'Hi', startSeconds: -1 }] }).success, false);
});
