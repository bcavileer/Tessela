// Service Worker for Tessella PWA - Simplified to avoid errors
const CACHE_NAME = 'tessella-v8-simplified';

// Install event - immediately take control
self.addEventListener('install', (event) => {
  console.log('Tessella: Service worker installing');
  self.skipWaiting(); // Take control immediately
});

// Activate event - clean up and take control
self.addEventListener('activate', (event) => {
  console.log('Tessella: Service worker activating');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Tessella: Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Tessella: Service worker activated');
      return self.clients.claim();
    })
  );
});

// Simplified fetch - just pass through to network
self.addEventListener('fetch', (event) => {
  // Just pass through to network for now to avoid caching issues
  event.respondWith(fetch(event.request));
});