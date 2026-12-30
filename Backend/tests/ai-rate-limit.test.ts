import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { app } from '../src/app.js';

const aiPaths = ['chat', 'recipe-drafts', 'recipes'] as const;

test('limits each visitor to 20 AI requests, shared by every AI route', async () => {
  // Reads the visitor's address from the header, as the live server does behind Nginx.
  app.set('trust proxy', 1);
  const server = app.listen(0);

  try {
    const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
    // An empty body is rejected before the AI is called, but it still counts.
    const sendAiRequest = (path: string, visitorIp: string) => fetch(`${baseUrl}/ai/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': visitorIp },
      body: '{}',
    });

    for (let requestNumber = 1; requestNumber <= 20; requestNumber += 1) {
      const response = await sendAiRequest(aiPaths[requestNumber % aiPaths.length], '203.0.113.7');
      assert.equal(response.status, 400);
    }

    for (const path of aiPaths) {
      const limitedResponse = await sendAiRequest(path, '203.0.113.7');
      assert.equal(limitedResponse.status, 429);
      assert.equal((await limitedResponse.json() as { error: { code: string } }).error.code, 'TOO_MANY_REQUESTS');
    }

    assert.equal((await sendAiRequest('chat', '203.0.113.8')).status, 400);
    assert.equal((await fetch(`${baseUrl}/health`, { headers: { 'X-Forwarded-For': '203.0.113.7' } })).status, 200);
  } finally {
    server.close();
  }
});
