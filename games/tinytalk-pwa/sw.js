/**
 * TinyTalk Service Worker — Split Caching Strategy
 * - Non-GET / non-HTTP(S) / cross-origin: Pass-through
 * - ./assets/ images & icons (.svg, .png, .webp, .ico): Cache-First
 * - App shell, JS/CSS, vocab JSON, manifest: Network-First with 2000ms AbortController timeout
 */

const CACHE_NAME = 'tinytalk-v5';
const NETWORK_TIMEOUT_MS = 2000;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/app.js',
  './js/audio.js',
  './js/game.js',
  './js/speech.js',
  './js/storage.js',
  './data/vocab_db.json',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
  // Fruits
  './assets/images/apple.webp',
  './assets/images/banana.webp',
  './assets/images/grape.webp',
  './assets/images/peach.webp',
  './assets/images/strawberry.webp',
  './assets/images/watermelon.webp',
  './assets/images/kiwi.webp',
  './assets/images/lemon.webp',
  // Animals
  './assets/images/bear.webp',
  './assets/images/cat.webp',
  './assets/images/dog.webp',
  './assets/images/elephant.webp',
  './assets/images/fish.webp',
  './assets/images/rabbit.webp',
  './assets/images/duck.webp',
  './assets/images/lion.webp',
  './assets/images/zebra.webp',
  './assets/images/jellyfish.webp',
  // Colors
  './assets/images/red.svg',
  './assets/images/blue.svg',
  './assets/images/yellow.svg',
  './assets/images/green.svg',
  './assets/images/orange.svg',
  './assets/images/purple.svg',
  './assets/images/pink.svg',
  './assets/images/white.svg',
  // Daily
  './assets/images/car.webp',
  './assets/images/book.webp',
  './assets/images/sun.webp',
  './assets/images/hat.webp',
  './assets/images/milk.webp',
  './assets/images/tree.webp',
  './assets/images/clock.webp',
  './assets/images/umbrella.webp',
  // Vehicles
  './assets/images/boat.webp',
  './assets/images/firetruck.webp',
  './assets/images/helicopter.webp',
  './assets/images/plane.webp',
  './assets/images/rocket.webp',
  './assets/images/train.webp',
  './assets/images/bus.webp',
  './assets/images/van.webp',
  // Food
  './assets/images/cake.webp',
  './assets/images/egg.webp',
  './assets/images/icecream.webp',
  './assets/images/noodle.webp',
  './assets/images/pizza.webp',
  './assets/images/rice.webp',
  './assets/images/bread.webp',
  './assets/images/juice.webp',
  // Nature
  './assets/images/cloud.webp',
  './assets/images/flower.webp',
  './assets/images/leaf.webp',
  './assets/images/moon.webp',
  './assets/images/rain.webp',
  './assets/images/star.webp',
  './assets/images/rainbow.webp',
  './assets/images/igloo.webp',
  // Body
  './assets/images/ear.webp',
  './assets/images/foot.webp',
  './assets/images/hand.webp',
  './assets/images/mouth.webp',
  './assets/images/nose.webp',
  './assets/images/teeth.webp',
  './assets/images/eye.webp',
  './assets/images/arm.webp',
  // Toys
  './assets/images/ball.webp',
  './assets/images/drum.webp',
  './assets/images/kite.webp',
  './assets/images/puzzle.webp',
  './assets/images/robot.webp',
  './assets/images/yoyo.webp',
  './assets/images/teddy.webp',
  './assets/images/blocks.webp',
  './assets/images/violin.webp',
  './assets/images/xylophone.webp',
  // Numbers
  './assets/images/one.svg',
  './assets/images/two.svg',
  './assets/images/three.svg',
  './assets/images/four.svg',
  './assets/images/five.svg',
  './assets/images/six.svg',
  './assets/images/seven.svg',
  './assets/images/eight.svg',
  './assets/images/nine.svg',
  './assets/images/ten.svg',
  // Clothes
  './assets/images/shirt.webp',
  './assets/images/pants.webp',
  './assets/images/dress.webp',
  './assets/images/shoes.webp',
  './assets/images/socks.webp',
  './assets/images/jacket.webp',
  './assets/images/vest.webp',
  './assets/images/zipper.webp',
  // Family
  './assets/images/mom.webp',
  './assets/images/dad.webp',
  './assets/images/baby.webp',
  './assets/images/sister.webp',
  './assets/images/brother.webp',
  './assets/images/grandma.webp',
  './assets/images/grandpa.webp',
  './assets/images/uncle.webp',
  // Home
  './assets/images/bed.webp',
  './assets/images/chair.webp',
  './assets/images/table.webp',
  './assets/images/cup.webp',
  './assets/images/door.webp',
  './assets/images/key.webp',
  './assets/images/lamp.webp',
  './assets/images/soap.webp',
  './assets/images/window.webp',
  './assets/images/quilt.webp',
  // Shapes
  './assets/images/circle.svg',
  './assets/images/square.svg',
  './assets/images/triangle.svg',
  './assets/images/heart.svg',
  './assets/images/diamond.svg',
  './assets/images/oval.svg',
  './assets/images/rectangle.svg',
  './assets/images/arrow.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isStaticImageAsset(pathname) {
  return (
    pathname.includes('/assets/') &&
    /\.(svg|png|webp|ico)$/i.test(pathname)
  );
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok) {
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstWithTimeout(request) {
  const cache = await caches.open(CACHE_NAME);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), NETWORK_TIMEOUT_MS);

  try {
    const response = await fetch(request, {
      cache: 'no-cache',
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (response && response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    clearTimeout(timeoutId);
    const cached = await cache.match(request);
    if (cached) return cached;

    if (request.mode === 'navigate') {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }

    return new Response('Offline', {
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Pass-through for non-GET requests
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Pass-through for non-http(s) protocols or cross-origin requests
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.origin !== self.location.origin) return;

  if (isStaticImageAsset(url.pathname)) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(networkFirstWithTimeout(request));
  }
});
