const CACHE_NAME = 'courseflix-ai-v1.2.0';
const STATIC_CACHE_URLS = [
  '/',
  '/index.html',
  '/courses.html',
  '/login.html',
  '/styles.css?v=1.2.0',
  '/script.js?v=1.2.0',
  '/courses-script.js?v=1.2.0',
  '/user-manager-new.js?v=1.2.0',
  '/profile-manager.js?v=1.2.0',
  '/notification-system.js?v=1.2.0',
  '/rating-system.js?v=1.2.0',
  '/review-moderation.js?v=1.2.0',
  '/theme-editor.js?v=1.2.0',
  '/content-manager.js?v=1.2.0',
  '/admin-setup.js?v=1.2.0',
  '/favicon.svg',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// Install event - cache static resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching static resources');
        return cache.addAll(STATIC_CACHE_URLS);
      })
      .catch((error) => {
        console.error('Cache installation failed:', error);
      })
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
  );
  self.clients.claim();
});

// Fetch event - Network First strategy for development
self.addEventListener('fetch', (event) => {
  // Skip service worker for Firebase, external APIs, and admin pages
  if (
    event.request.url.includes('firebase') ||
    event.request.url.includes('admin') ||
    event.request.url.includes('googleapis') ||
    event.request.method !== 'GET'
  ) {
    return;
  }

  // Network First strategy - always try to get fresh content
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // If network request is successful, update cache and return response
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          
          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });
        }
        return response;
      })
      .catch(() => {
        // Network failed, try to get from cache
        return caches.match(event.request)
          .then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse;
            }
            // If no cache available, return offline page for navigation requests
            if (event.request.destination === 'document') {
              return caches.match('/index.html');
            }
            throw new Error('No cached content available');
          });
      })
  );
});

// Background sync for offline functionality
self.addEventListener('sync', (event) => {
  if (event.tag === 'background-sync') {
    event.waitUntil(
      // Handle background sync tasks
      console.log('Background sync triggered')
    );
  }
});

// Push notification handling
self.addEventListener('push', (event) => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      data: data.data
    };

    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});
