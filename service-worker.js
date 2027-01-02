// service-worker.js — офлайн-режим и быстрая загрузка сайта TheWitcheryCat.
//
// Как работает:
// • страницы (HTML) — сначала из сети, если сети нет — из кэша, иначе страница «Нет подключения»;
// • скрипты и стили — тоже сначала из сети (чтобы не смешались старые и новые файлы);
// • шрифты, картинки и иконки — сразу из кэша, а в фоне обновляются из сети;
// • Яндекс.Метрика, YouTube и прочие внешние сервисы не кэшируются.
//
// VERSION зависит от содержимого сборки — так посетители получают новую версию.

const VERSION = 'cc06e894d3a476e534ad';
const CACHE = `twc-${VERSION}`;

const PRECACHE = [
  '/icons/holiday-winter.svg', '/icons/holiday-love.svg', '/icons/holiday-spring.svg',
  '/icons/holiday-space.svg', '/icons/holiday-music.svg', '/icons/holiday-halloween.svg',
  '/press/', '/press.css', '/press.js', '/artist-norilsk',
  '/media/', '/media/kit.css', '/media/kit.js',
  '/links/', '/links/hub.css', '/north.css', '/north.js', '/sun-astro.js',
  '/universe/', '/universe/sky.css', '/universe/map.js', '/companion.css', '/companion.js',
  '/', '/index.html', '/moon.html', '/moon/', '/textpesen.html', '/privacy-policy.html', '/offline.html',
  '/fonts/Witchery-Ink.woff2', '/fonts/Witchery-Fracture.woff2',
  '/style.css', '/style-moon-rec.css', '/icons.css', '/pages.css', '/404.html',
  '/config.js', '/script.js', '/metrika.js', '/chatbot.js', '/moon-astro.js', '/moon-calendar.js', '/recommendations-engine.js',
  '/manifest.json', '/icons/logo.png', '/icons/northern-night.svg', '/icons/favicon-32x32.png', '/icons/android-chrome-192x192.png'
];


self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // по одному файлу: если какого-то нет, остальные всё равно закэшируются
    await Promise.all(PRECACHE.map(url => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('twc-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, offlinePage, event) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
    return response;
  } catch (e) {
    const path = new URL(request.url).pathname;
    const cached = await cache.match(request, { ignoreSearch: true })
      || await cache.match(path.replace(/\/$/, '/index.html'))
      || await cache.match(path.replace(/(\/[^/.]+)$/, '$1.html'));   // /textpesen → /textpesen.html
    return cached || (offlinePage ? cache.match('/offline.html') : Response.error());
  }
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const update = fetch(request).then(response => {
    if (response.ok || response.type === 'opaque') event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
    return response;
  }).catch(() => cached);
  if (cached) { event.waitUntil(update); return cached; }
  return update;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  // Перемотка видео использует частичные ответы. Не сохраняем ролики в кэше страниц.
  if (request.method !== 'GET' || request.destination === 'video' || request.headers.has('range')) return;
  const url = new URL(request.url);

  if (url.search || /^(?:\/admin|\/api)(?:\/|$)/i.test(url.pathname)) return;
  if (url.origin === self.location.origin) {
    if (url.pathname === '/media/TheWitcheryCat-press-kit.zip' || url.pathname.startsWith('/media/texts/')) {
      event.respondWith(networkFirst(request, false, event));
    } else if (request.mode === 'navigate' || request.destination === 'document') {
      event.respondWith(networkFirst(request, true, event));
    } else if (['script', 'style', 'manifest'].includes(request.destination)) {
      event.respondWith(networkFirst(request, false, event));
    } else {
      event.respondWith(staleWhileRevalidate(request, event));
    }
    return;
  }

  // всё остальное (Метрика, YouTube, VK, band.link) — как обычно, без кэша
});
