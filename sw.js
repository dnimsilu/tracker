/* ============================================================
   sw.js — Service Worker
   
   A service worker is a background script that runs separately
   from your app. It intercepts network requests and can serve
   files from a local cache — this is what makes the app work
   offline on your phone.
   
   HOW IT WORKS:
   1. On first visit: caches all app files (HTML, CSS, JS)
   2. On next visit (even offline): serves files from cache
   3. When online: checks for updates in the background
   ============================================================ */

// Cache name — change this version string whenever you update
// your app files, so the old cache gets replaced
const CACHE_NAME = 'savings-tracker-v1';

// All the files that need to be cached for offline use
const FILES_TO_CACHE = [
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  // External libraries also cached so app works with no internet
  'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/tabler-icons.min.css',
  'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@2.44.0/fonts/tabler-icons.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js'
];

/* ── INSTALL event ───────────────────────────────────────────
   Fires when the service worker is first registered.
   Downloads and caches all app files.                        */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('Service Worker: caching app files...');
      // cache.addAll fetches and stores every file in the list
      return cache.addAll(FILES_TO_CACHE).catch(err => {
        // If any external file fails, continue anyway
        console.warn('Some files could not be cached:', err);
      });
    })
  );
  // Take control immediately without waiting for old SW to finish
  self.skipWaiting();
});

/* ── ACTIVATE event ──────────────────────────────────────────
   Fires after install. Clean up old caches from previous versions. */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME) // find old caches
          .map(name => {
            console.log('Service Worker: deleting old cache:', name);
            return caches.delete(name);        // delete them
          })
      );
    })
  );
  // Take control of all open tabs immediately
  self.clients.claim();
});

/* ── FETCH event ─────────────────────────────────────────────
   Fires for every network request the app makes.
   Strategy: Cache First → if cached, use it; otherwise fetch.
   This makes the app load instantly even with slow internet.  */
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      // If we have it cached, return the cached version
      if (cachedResponse) {
        return cachedResponse;
      }
      // Otherwise fetch from network and cache the response
      return fetch(event.request).then((networkResponse) => {
        // Only cache successful responses
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone(); // responses can only be read once
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      }).catch(() => {
        // If both cache and network fail (truly offline + not cached)
        // return a simple offline message for HTML pages
        if (event.request.destination === 'document') {
          return new Response('<h2>You are offline</h2><p>Open the app once with internet to cache it.</p>',
            { headers: { 'Content-Type': 'text/html' } });
        }
      });
    })
  );
});
