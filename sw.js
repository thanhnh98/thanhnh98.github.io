// Service Worker for Sắp Tết PWA
// Version được tự động update bởi scripts/update-version.js khi deploy
const CACHE_NAME = 'sap-tet-v1.0.1798781056416-8a6727ee';

// Invalid subdomains list
const INVALID_SUBDOMAINS = [
    'webmail', 'mail', 'admin', 'ftp', 'cpanel', 'whm', 'blog', 'shop', 'store',
    'api', 'app', 'dev', 'test', 'staging', 'beta', 'alpha', 'demo', 'support',
    'help', 'docs', 'cdn', 'static', 'assets', 'img', 'images', 'files',
    'download', 'upload', 'secure', 'ssl', 'vpn', 'remote', 'server', 'db',
    'database', 'mysql', 'phpmyadmin', 'panel', 'control', 'manage', 'dashboard',
    'portal', 'login', 'auth', 'user', 'users', 'account', 'accounts', 'profile',
    'profiles', 'settings', 'config', 'configuration', 'system', 'sys', 'monitor',
    'monitoring', 'stats', 'statistics', 'analytics', 'logs', 'log', 'backup',
    'backups', 'restore', 'recovery', 'maintenance', 'maint', 'status', 'health',
    'ping', 'check', 'verify', 'validate', 'testing', 'qa', 'quality',
    'preview', 'sandbox', 'playground', 'lab', 'labs', 'experiment',
    'experiments', 'research', 'development', 'develop', 'build', 'builder',
    'compile', 'deploy', 'deployment', 'release', 'releases', 'version', 'versions',
    'v1', 'v2', 'v3', 'v4', 'v5', 'legacy', 'old', 'new', 'latest', 'current',
    'production', 'prod', 'live', 'public', 'private', 'internal', 'external',
    'frontend', 'backend', 'client', 'service', 'services', 'microservice',
    'gateway', 'proxy', 'loadbalancer', 'cache', 'redis', 'memcached', 'elasticsearch',
    'kibana', 'grafana', 'prometheus', 'jenkins', 'ci', 'cd', 'pipeline', 'workflow'
];
const urlsToCache = [
  '/',
  '/index.html',
  '/css/style.css',
  '/css/colors.css',
  '/css/pwa.css',
  '/css/home-retention.css',
  '/css/style-preview.min.css',
  '/css/colors-preview.min.css',
  '/css/home-retention-preview.min.css',
  '/css/home-preview.css',
  '/css/home-preview-desktop.css',
  '/css/home-mobile-experiment.css',
  '/components/header.html',
  '/js/header-loader.js',
  '/js/site-language.js',
  '/css/site-language.css',
  '/css/footer-compact.css',
  '/data/site-vi-en.json',
  '/js/analytics.js',
  '/js/lunar-calendar.js',
  '/js/home-retention.js',
  '/js/home-ads.js',
  '/js/home-share-image.js',
  '/js/home-shop-preview.js',
  '/js/home-fireworks.js',
  '/js/home-daily-quote.js',
  '/js/home-wish-share-image.js',
  '/js/home-preview.js',
  '/js/vendor/lucide-subset.js',
  '/data/events-data.js',
  '/images/floating-peach-blossom.svg',
  '/images/tet-background-pattern.svg',
  '/images/tet-corner-decoration.svg',
  '/assets/images/ic_app-208.webp',
  '/assets/fonts/thuphap4-home-preview.woff2',
  '/assets/images/home-preview/hero-scene-mobile.webp',
  '/assets/images/home-preview/hero-scene-desktop.webp',
  '/assets/images/home-preview/mascot-boy-mobile.webp',
  '/assets/images/home-preview/mascot-girl-mobile.webp',
  '/assets/images/home-preview/mascot-boy.webp',
  '/assets/images/home-preview/mascot-girl.webp',
  '/assets/images/home-preview/countdown-calendar.webp',
  '/assets/images/home-preview/countdown-lantern.webp',
  '/assets/images/home-preview/sleeping-cat.webp',
  '/assets/images/home-preview/countdown-flower.webp',
  '/assets/images/home-preview/quote-banner-mobile.webp',
  '/assets/images/home-preview/quote-banner.webp',
  '/assets/images/home-preview/shortcut-calendar.svg',
  '/assets/images/home-preview/shortcut-diary.svg',
  '/assets/images/home-preview/shortcut-games.svg',
  '/assets/images/home-preview/shortcut-gifts.svg',
  '/assets/images/home-preview/shortcut-photos.svg',
  '/assets/images/home-preview/shortcut-scholar.svg',
  '/assets/images/tet-runner/horse-mascot.webp',
  '/assets/images/google_play.png',
  '/assets/images/apple_store.png',
  '/assets/images/facebook.png',
  '/assets/images/tiktok.png',
  '/favicon.ico',
  '/favicon.png',
  '/android-chrome-192x192.png',
  '/android-chrome-512x512.png',
  '/apple-touch-icon.png'
];

// Install event - cache resources
self.addEventListener('install', event => {
  console.log('Service Worker: Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: Caching files');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('Service Worker: Cached all files successfully');
        return self.skipWaiting();
      })
      .catch(err => {
        console.log('Service Worker: Cache failed', err);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('Service Worker: Activating...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('Service Worker: Activated');
      return self.clients.claim();
    })
  );
});

// Function to check if subdomain is invalid
function isInvalidSubdomain(url) {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;
    
    if (!hostname.includes('saptet.vn')) {
      return false;
    }
    
    const subdomain = hostname.split('.')[0];
    const isValidSubdomain = subdomain === 'www' || subdomain === 'saptet';
    
    return INVALID_SUBDOMAINS.includes(subdomain) && !isValidSubdomain;
  } catch (e) {
    return false;
  }
}

// Fetch event - serve cached content when offline and handle subdomain redirects
self.addEventListener('fetch', event => {
  // Skip cache on localhost for easier development
  try {
    const url = new URL(event.request.url);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      event.respondWith(fetch(event.request));
      return;
    }
  } catch (e) {}

  // Handle subdomain redirects
  if (isInvalidSubdomain(event.request.url)) {
    console.log('Service Worker: Invalid subdomain detected, redirecting to 404');
    event.respondWith(
      fetch('/404.html')
        .then(response => {
          return new Response(response.body, {
            status: 404,
            statusText: 'Not Found',
            headers: response.headers
          });
        })
        .catch(() => {
          return new Response('404 - Subdomain not found', {
            status: 404,
            statusText: 'Not Found',
            headers: { 'Content-Type': 'text/html' }
          });
        })
    );
    return;
  }

  // The home page changes between releases and every day. A precache can contain
  // an older page if the new worker installs while GitHub Pages is propagating.
  const requestUrl = new URL(event.request.url);
  const isSameOrigin = requestUrl.origin === self.location.origin;
  const isHomePage = isSameOrigin && event.request.mode === 'navigate' &&
    (requestUrl.pathname === '/' || requestUrl.pathname === '/index.html');
  const isEvePage = isSameOrigin && event.request.mode === 'navigate' &&
    (requestUrl.pathname === '/giao-thua/' || requestUrl.pathname === '/giao-thua/index.html');
  const isLunarTodayPage = isSameOrigin && event.request.mode === 'navigate' &&
    (requestUrl.pathname === '/lich-am-hom-nay' || requestUrl.pathname === '/lich-am-hom-nay.html');
  const isHomeStylesheet = isSameOrigin && event.request.destination === 'style' &&
    (requestUrl.pathname === '/css/home-preview.css' || requestUrl.pathname === '/css/home-preview-desktop.css' || requestUrl.pathname === '/css/home-retention.css');
  // A cached timer and a newer stage must agree on the exact midnight boundary.
  const isHomeClock = isSameOrigin && (
    ['/js/home-retention.js', '/js/home-preview.js', '/js/home-eve.js', '/css/home-eve.css'].includes(requestUrl.pathname) ||
    requestUrl.pathname.startsWith('/js/eve/')
  );
  // The shop feed changes independently of the app shell; refresh it on every visit.
  const isShopCatalog = isSameOrigin && requestUrl.pathname === '/data/aff/products';
  const freshPage = isHomePage || isLunarTodayPage || isEvePage;
  if (freshPage || isHomeStylesheet || isHomeClock || isShopCatalog) {
    const cacheKey = freshPage ? requestUrl.pathname : event.request;
    const networkResponse = fetch(event.request, { cache: freshPage || isShopCatalog ? 'no-store' : 'no-cache' });
    event.waitUntil(networkResponse.then(response => {
      if (response && response.status === 200 && response.type === 'basic') {
        return caches.open(CACHE_NAME)
          .then(cache => cache.put(cacheKey, response.clone()));
      }
    }).catch(() => {}));
    event.respondWith(
      networkResponse.catch(() => caches.match(event.request, { ignoreSearch: true })
        .then(cached => cached || (isHomePage ? caches.match('/index.html') : undefined)))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true })
      .then(response => {
        // Return cached version or fetch from network
        if (response) {
          return response;
        }
        return fetch(event.request).then(response => {
          // Check if we received a valid response
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Clone the response
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(event.request, responseToCache);
            });

          return response;
        });
      })
      .catch(() => {
        // If both cache and network fail, show offline page
        if (event.request.destination === 'document') {
          return caches.match('/index.html');
        }
      })
  );
});

// Handle background sync for offline actions
self.addEventListener('sync', event => {
  if (event.tag === 'background-sync') {
    console.log('Service Worker: Background sync triggered');
    // Handle any background sync tasks here
  }
});

// Handle push notifications (for future use)
self.addEventListener('push', event => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body,
      icon: '/android-chrome-192x192.png',
      badge: '/favicon-32x32.png',
      vibrate: [100, 50, 100],
      data: {
        dateOfArrival: Date.now(),
        primaryKey: 1
      },
      actions: [
        {
          action: 'explore',
          title: 'Xem ngay',
          icon: '/android-chrome-192x192.png'
        },
        {
          action: 'close',
          title: 'Đóng',
          icon: '/favicon-32x32.png'
        }
      ]
    };
    
    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});
