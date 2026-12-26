/* The page works without a connection after the first visit. The newest version is fetched first, the stored one is the fallback. */
const STORE = 'site-4', FILES = ['./', 'index.html', 'style.css', 'core.js', 'stage.js', 'face.js', 'acts.js', 'icon-alarm.svg', 'plant.js', 'icon.svg', 'icon-180.png', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(STORE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== STORE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(STORE).then(c => c.put(e.request, copy)) } return r }).catch(() => caches.match(e.request, {ignoreSearch: true}))) });
