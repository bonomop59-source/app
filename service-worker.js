// Service Worker per EasyStore PWA
// Gestisce il caching offline e l'installazione

const CACHE_NAME = 'easystore-v1';
const RUNTIME_CACHE = 'easystore-runtime-v1';

// File da cachare subito all'installazione
const STATIC_CACHE_URLS = [
  '/',
  '/index.html',
  '/loading.js',
  '/loading.css',
  '/api-client.js',
  '/config.js',
  '/auto-sync.js',
  '/brain.js',
  '/logo.png',
  '/manifest.json'
];

// Installa Service Worker
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installazione...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Caching file statici');
        return cache.addAll(STATIC_CACHE_URLS.map(url => new Request(url, { cache: 'reload' })));
      })
      .catch((error) => {
        console.error('[Service Worker] Errore durante caching:', error);
      })
  );
  self.skipWaiting(); // Attiva immediatamente il nuovo service worker
});

// Attiva Service Worker
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Attivazione...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
            console.log('[Service Worker] Rimozione cache vecchia:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim(); // Prendi controllo di tutte le pagine
});

// Intercetta richieste
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignora richieste non GET
  if (request.method !== 'GET') {
    return;
  }

  // Ignora richieste API (vanno sempre al server)
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Strategia: Cache First per file statici, Network First per HTML
  event.respondWith(
    caches.match(request)
      .then((cachedResponse) => {
        // Se è HTML, prova sempre la rete prima
        if (request.headers.get('accept').includes('text/html')) {
          return fetch(request)
            .then((networkResponse) => {
              // Se la rete risponde, aggiorna la cache
              if (networkResponse.ok) {
                const responseClone = networkResponse.clone();
                caches.open(RUNTIME_CACHE).then((cache) => {
                  cache.put(request, responseClone);
                });
              }
              return networkResponse;
            })
            .catch(() => {
              // Se la rete fallisce, usa la cache
              return cachedResponse || new Response('Offline', {
                status: 503,
                statusText: 'Service Unavailable',
                headers: new Headers({
                  'Content-Type': 'text/html'
                })
              });
            });
        }

        // Per altri file, usa cache first
        if (cachedResponse) {
          return cachedResponse;
        }

        // Se non in cache, vai alla rete
        return fetch(request)
          .then((networkResponse) => {
            // Se la rete risponde, salva in cache
            if (networkResponse.ok) {
              const responseClone = networkResponse.clone();
              caches.open(RUNTIME_CACHE).then((cache) => {
                cache.put(request, responseClone);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            // Se offline e non in cache, ritorna pagina offline
            if (request.headers.get('accept').includes('text/html')) {
              return new Response(`
                <!DOCTYPE html>
                <html>
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <title>Offline - EasyStore</title>
                  <style>
                    body {
                      margin: 0;
                      padding: 0;
                      background: #000;
                      color: #00e6d1;
                      font-family: Arial, sans-serif;
                      display: flex;
                      justify-content: center;
                      align-items: center;
                      height: 100vh;
                      text-align: center;
                    }
                    h1 { font-size: 2rem; margin-bottom: 1rem; }
                    p { font-size: 1.2rem; opacity: 0.8; }
                  </style>
                </head>
                <body>
                  <div>
                    <h1>📡 Offline</h1>
                    <p>Nessuna connessione disponibile</p>
                    <p>Alcune funzionalità potrebbero non essere disponibili</p>
                  </div>
                </body>
                </html>
              `, {
                status: 503,
                statusText: 'Service Unavailable',
                headers: new Headers({
                  'Content-Type': 'text/html'
                })
              });
            }
            return new Response('Offline', { status: 503 });
          });
      })
  );
});

// Gestione notifiche push (per future implementazioni)
self.addEventListener('push', (event) => {
  console.log('[Service Worker] Push notification ricevuta');
  // Qui puoi aggiungere logica per notifiche push
});

// Gestione click su notifiche
self.addEventListener('notificationclick', (event) => {
  console.log('[Service Worker] Click su notifica');
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});

