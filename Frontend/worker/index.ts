import type { WorkerEnv } from './interfaces/WorkerEnv';

// Forwards /api requests to the backend, so the browser uses one address and sign-in cookies keep working.
export default {
  fetch: async (request: Request, env: WorkerEnv): Promise<Response> => {
    const { pathname, search } = new URL(request.url);
    const headers = new Headers(request.headers);

    headers.set('X-Proxy-Secret', env.PROXY_SECRET);
    // Overwrites any value the visitor sent, so rate limits count the real address.
    headers.set('X-Visitor-IP', request.headers.get('CF-Connecting-IP') ?? '');

    try {
      // Redirects go to the browser, because Google sign-in must open there.
      const response = await fetch(new Request(new URL(`${pathname}${search}`, env.API_ORIGIN), request), { headers, redirect: 'manual' });

      // The backend always answers errors with JSON. An error page means Cloudflare or Nginx could not reach it.
      if (response.status < 500 || response.headers.get('Content-Type')?.includes('application/json')) return response;
      console.error(`The backend could not be reached (status ${response.status}).`);
    } catch (error) {
      console.error('The backend could not be reached.', error);
    }

    return Response.json({ error: { code: 'BACKEND_UNAVAILABLE', message: 'The server is not available right now. Try again in a moment.' } }, { status: 502 });
  },
};
