import assert from 'node:assert/strict';
import test from 'node:test';
import { getTikTokPlayerStatus } from '../src/front-end-helpers/tiktok.helpers.ts';

test('an error from the TikTok player counts as blocked, unless it only needs a press', () => {
  const cases: [unknown, string | null][] = [
    [{ type: 'onPlayerError', value: { errorCode: 2005, errorType: 'TOO_MANY_REQUESTS' }, 'x-tiktok-player': true }, 'blocked'],
    [{ type: 'onPlayerError', 'x-tiktok-player': true }, 'blocked'],
    [{ type: 'onPlayerError', value: { errorCode: 3002, errorType: 'AUTOPLAY_ERROR' }, 'x-tiktok-player': true }, 'ready'],
    [{ type: 'onError', value: 1, 'x-tiktok-player': true }, 'ready'],
    [{ type: 'onPlayerReady', 'x-tiktok-player': true }, 'ready'],
    [{ type: 'onPlayerError' }, null],
    ['onPlayerError', null],
    [null, null],
  ];

  for (const [data, status] of cases) assert.equal(getTikTokPlayerStatus(data), status, JSON.stringify(data));
});
