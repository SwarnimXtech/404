// Keeps the app itself available offline. It never sees or stores a conversation:
// requests to /api/ are passed straight to the network and are not cached.
const CACHE = 'ds-__VERSION__';
const SHELL = __SHELL__;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ds-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// What another app shared, until the page collects it. Memory only: never a cache, never a database.
let shared = null;

async function receive(request) {
  try {
    const form = await request.formData();
    const file = form.getAll('files').find((f) => f instanceof File && f.size > 0) ?? null;
    const parts = ['title', 'text', 'url'].map((k) => String(form.get(k) ?? '').trim()).filter(Boolean);
    shared = { file, text: [...new Set(parts)].join('\n') };
    // Forgotten if nobody collects it.
    setTimeout(() => (shared = null), 60000);
  } catch {
    shared = null;
  }
  return Response.redirect(new URL('./?shared', self.registration.scope), 303);
}

self.addEventListener('message', (event) => {
  if (event.data !== 'take-shared') return;
  event.ports[0]?.postMessage(shared);
  shared = null;
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-target')) {
    event.respondWith(receive(request));
    return;
  }
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(request).then((response) => {
          // The screenshot reader's language files are large, so they are kept after first use.
          if (response.ok && url.pathname.includes('/ocr/')) {
            const copy = response.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return response;
        }),
    ),
  );
});

// ---------- notices while the app is closed ----------
// The push is empty, so neither the push service nor a lock screen learns what it is about.
self.addEventListener('push', (e) => {
  e.waitUntil(self.registration.showNotification('Sajag', { body: 'There is something new to look at.', icon: 'icon-192.png', tag: 'sajag' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => (list[0] ? list[0].focus() : self.clients.openWindow('./#account'))));
});
