const BASE = self.registration.scope;
const PREFIX = 'cong-nghe-12-';
const CACHE = `${PREFIX}v4`;

const url = (path) => new URL(path, BASE).href;

const STATIC_ASSETS = [
  '',
  'index.html',
  'assets/logo.svg',
  'manifest.webmanifest',
  'data/exams-index.json',
].map(url);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => (key.startsWith(PREFIX) && key !== CACHE) || key === 'cong-nghe-thpt-v1')
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request, fallback) {
  const cache = await caches.open(CACHE);

  try {
    const response = await fetch(
      request,
      request.mode === 'navigate' ? { cache: 'no-cache' } : undefined
    );
    if (response.ok) {
      await cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    return (
      (await cache.match(request)) ||
      (fallback && (await cache.match(fallback))) ||
      Response.error()
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  return networkFirst(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (!request.url.startsWith(BASE)) return;

  const path = request.url.slice(BASE.length);

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, url('index.html')));
    return;
  }

  if (
    path.startsWith('data/') ||
    path.startsWith('exam-images/') ||
    path.startsWith('manifest.webmanifest')
  ) {
    event.respondWith(networkFirst(request));
    return;
  }

  if (path.startsWith('assets/')) {
    event.respondWith(cacheFirst(request));
  }
});
