
const CACHE_NAME = 'pillendb-version16';

const APP_FILES = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './lib/zxing-browser.min.js',
    './database.js',
    './handlers/order-actions.js',
    './handlers/barcode-scanner.js', 
    './utils/validators/kvnr.js',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './apple-touch-icon.png',
    './barcode.png'
];

// Installation: Dateien zwischenspeichern
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_FILES))
    );

    self.skipWaiting();
});

// Aktivierung: alte Caches entfernen
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        )
    );

    self.clients.claim();
});

// Dateien bevorzugt aus dem Cache laden
self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        caches.match(event.request)
            .then(cached => {
                if (cached) return cached;

                return fetch(event.request);
            })
    );
});
