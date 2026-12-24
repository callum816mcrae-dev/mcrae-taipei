/* Offline support: keep the app, data and photos on the phone so the plan still opens underground or without roaming. */
const V = 'mcrae-v3-5';
const CORE = ['./', 'index.html', 'style.css', 'app.js', 'sync.js', 'manifest.webmanifest', 'icons/icon.svg', 'data/places.json', 'data/events.json', 'data/events_en.json', 'data/videos.json', 'data/weather.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname.endsWith('supabase.co') || u.hostname.includes('youtube') || u.hostname.includes('google.com') || u.hostname.includes('open-meteo') || u.hostname.includes('er-api')) return;
  const sameOrigin = u.origin === location.origin;
  const isData = sameOrigin && (u.pathname.endsWith('.json') || u.pathname.endsWith('.js') || u.pathname.endsWith('.css') || u.pathname.endsWith('.html') || u.pathname.endsWith('/'));
  if (isData) { // network first, fall back to cache
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  // photos, fonts, map tiles, libraries: cache first
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; })));
});
