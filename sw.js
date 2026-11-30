/*
 * yamm (Yet Another Mind Map) — service worker
 * Funzionamento offline (cache dei file dell'app) e ricezione di file
 * condivisi dal menu Condividi di Android (Web Share Target).
 * SPDX-License-Identifier: GPL-3.0-or-later
 */
'use strict';

const VERSION     = 'mg-v5';
const SHELL_CACHE = `${VERSION}-shell`;
const FONT_CACHE  = 'mg-fonts';
const SHARE_CACHE = 'mg-share';

const SHELL = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'graph.json',
  'manifest.webmanifest',
  'vendor/d3.min.js',
  'vendor/qrcode.js',
  'vendor/jsQR.js',
  'vendor/marked.umd.js',
  'vendor/purify.min.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(k => k.endsWith('-shell') && k !== SHELL_CACHE)
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // File condiviso da un'altra app (Android): salvalo e apri l'app
  if (req.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith(handleShare(req));
    return;
  }
  if (req.method !== 'GET') return;

  // Font Google: stale-while-revalidate
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(req, FONT_CACHE));
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Navigazione: prima la rete (aggiornamenti), poi la cache (offline)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => { putInCache(SHELL_CACHE, 'index.html', res.clone()); return res; })
        .catch(() => caches.match('index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Altri file dell'app: cache, aggiornata in background
  event.respondWith(staleWhileRevalidate(req, SHELL_CACHE));
});

async function handleShare(req) {
  try {
    const form = await req.formData();
    const file = form.get('map');
    if (file && typeof file.text === 'function') {
      const text  = await file.text();
      const cache = await caches.open(SHARE_CACHE);
      await cache.put('shared-map', new Response(text, { headers: { 'Content-Type': 'application/json' } }));
    }
  } catch (e) { /* il client mostrerà un errore se il file manca */ }
  return Response.redirect('./?shared=1', 303);
}

async function staleWhileRevalidate(req, cacheName) {
  const cache  = await caches.open(cacheName);
  const cached = await cache.match(req, { ignoreSearch: true });
  const fresh  = fetch(req)
    .then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; })
    .catch(() => cached);
  return cached || fresh;
}

function putInCache(cacheName, key, res) {
  if (res && res.ok) caches.open(cacheName).then(c => c.put(key, res)).catch(() => {});
}
