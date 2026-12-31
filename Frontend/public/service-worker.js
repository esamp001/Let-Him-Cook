// Keeps the app's own files on the device, so it opens without data (ADR 0032). API replies are never kept here.
const appCacheName = 'let-him-cook-app';
const fontCacheName = 'let-him-cook-fonts';
const fontOrigins = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
// With a weak signal, the saved app opens instead of a blank page.
const pageTimeoutMs = 3000;

// Every page of the app is the same HTML. It is saved last, so it never points to files that are missing.
const saveApp = async (pageResponse) => {
  const html = await pageResponse.clone().text();
  const cache = await caches.open(appCacheName);
  const files = [...html.matchAll(/(?:src|href)="(\/[^"/][^"]*)"/g)].map(([, file]) => file);

  for (const file of files) {
    if (await cache.match(file)) continue;

    const response = await fetch(file);

    // The server answers a missing file with the page itself.
    if (!response.ok || response.headers.get('Content-Type')?.includes('text/html')) throw new Error(`${file} could not be saved.`);
    await cache.put(file, response);
  }

  await cache.put('/', pageResponse);

  // Remove the files of older versions.
  for (const request of await cache.keys()) {
    const { pathname, search } = new URL(request.url);
    if (pathname !== '/' && !files.includes(`${pathname}${search}`)) await cache.delete(request);
  }
};

const openPage = async (networkPage) => {
  const cache = await caches.open(appCacheName);
  const savedPage = await cache.match('/');

  if (!savedPage) return networkPage;

  const savedPageAfterTimeout = new Promise((resolve) => setTimeout(() => resolve(savedPage), pageTimeoutMs));

  return Promise.race([networkPage, savedPageAfterTimeout]).catch(() => savedPage);
};

const openFont = async (request) => {
  const cache = await caches.open(fontCacheName);
  const savedFont = await cache.match(request);

  if (savedFont) return savedFont;

  const response = await fetch(request);
  await cache.put(request, response.clone());
  return response;
};

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(fetch('/', { cache: 'no-store' }).then(saveApp));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);

  if (request.method !== 'GET') return;

  if (fontOrigins.includes(origin)) {
    event.respondWith(openFont(request));
    return;
  }

  // Google sign-in opens an /api address as a page, so it must reach the server.
  if (origin !== self.location.origin || pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    const networkPage = fetch(request);
    // Copied before the page is used, because a reply can be read only once.
    const pageCopy = networkPage.then((response) => (response.ok ? response.clone() : undefined));

    event.waitUntil(pageCopy.then((response) => response && saveApp(response)).catch(() => undefined));
    event.respondWith(openPage(networkPage));
    return;
  }

  // The page asks for its files with other headers than saveApp did, so differences in headers are ignored.
  event.respondWith(caches.open(appCacheName).then((cache) => cache.match(request, { ignoreVary: true })).then((savedFile) => savedFile ?? fetch(request)));
});
