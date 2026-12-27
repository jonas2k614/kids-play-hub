const CACHE_VERSION = 'kids-play-hub-v1';
const CORE_CACHE = `${CACHE_VERSION}-core`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const NETWORK_TIMEOUT_MS = 2000;

const CORE_PRECACHE_URLS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './games/zhuyin-play/index.html',
  './games/tinytalk-pwa/index.html',
];

const ASSET_PRECACHE_URLS = [
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './games/zhuyin-play/assets/icons/icon-192.png',
  './games/tinytalk-pwa/assets/icons/icon-192.png',
];

const ASSET_EXT_RE = /\.(svg|png|webp|mp3|wav|ico)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CORE_CACHE).then((cache) =>
        Promise.allSettled(CORE_PRECACHE_URLS.map((u) => cache.add(u))),
      ),
      caches.open(ASSET_CACHE).then((cache) =>
        Promise.allSettled(ASSET_PRECACHE_URLS.map((u) => cache.add(u))),
      ),
    ]).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CORE_CACHE && k !== ASSET_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok) {
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstWithTimeout(request, isNavigation) {
  const cache = await caches.open(CORE_CACHE);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);

  try {
    const response = await fetch(request, {
      cache: 'no-cache',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    clearTimeout(timer);
    const cached = await cache.match(request);
    if (cached) return cached;
    if (isNavigation) {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }
    throw new Error('Offline and not cached');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== self.location.origin) return;

  if (ASSET_EXT_RE.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(networkFirstWithTimeout(request, request.mode === 'navigate'));
});
