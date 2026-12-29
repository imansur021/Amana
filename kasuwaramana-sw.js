// Only public storefront files are eligible. Never store API requests, account data or payment URLs.
const CACHE_VERSION='kasuwaramana-shell-v15-shopping';
const APP_SHELL=[
  "/",
  "/index.html",
  "/app.html",
  "/manifest.json",
  "/market.css",
  "/market-v2.css",
  "/item-detail-ui.css",
  "/item-detail-ui.js",
  "/discovery.js",
  "/discovery.css",
  "/smart-search.js",
  "/smart-search.css",
  "/seller-store.js",
  "/seller-store.css",
  "/seller-drafts.html",
  "/seller-drafts.css",
  "/seller-drafts.js",
  "/seller-inventory.js",
  "/seller-inventory.css",
  "/item-feedback.js",
  "/item-feedback.css",
  "/cart-lines.js",
  "/order-centre.js",
  "/order-centre.css",
  "/after-sales.js",
  "/after-sales.css",
  "/buyer-explore.js",
  "/buyer-explore.css",
  "/seller-quality.js",
  "/seller-quality.css",
  "/watchlist.js",
  "/watchlist.css",
  "/catalog-pager.js",
  "/catalog-pager.css",
  "/home-brand.css",
  "/home-brand.js",
  "/console-ui.css",
  "/detail-polish.css",
  "/catalog-ui-polish.css",
  "/help-centre.js",
  "/help-centre.css",
  "/brand.css",
  "/market.js",
  "/panel-focus.js",
  "/kasuwaramana-shared.js",
  "/i18n.js",
  "/mobile-ux-enhancements.js",
  "/mobile-ux-enhancements.css",
  "/animation-enhancements.css",
  "/listing-enhancements.css",
  "/listing-enhancements.js",
  "/assets/categories.webp",
  "/assets/dm-sans-extended.woff2",
  "/assets/dm-sans-latin.woff2",
  "/assets/favicon.svg",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/assets/icons.svg",
  "/assets/katsina-market.webp"
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_VERSION).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^(kasuwaramana|amana)-shell-/.test(k)&&k!==CACHE_VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  const url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||req.headers.has('authorization')||!APP_SHELL.includes(url.pathname)) return;
  event.respondWith(fetch(req).then(response=>{
    if(response.ok && !url.search) {
      const copy=response.clone();
      caches.open(CACHE_VERSION).then(cache=>cache.put(url.pathname,copy)).catch(()=>{});
    }
    return response;
  }).catch(async()=>await caches.match(url.pathname) || Response.error()));
});

self.addEventListener('push', function (event) {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch (e) {
    payload = { title: 'Kasuwar Amana', body: event.data.text() };
  }

  const title = payload.title || 'Kasuwar Amana';
  const options = {
    body: payload.body || '',
    icon: 'assets/favicon.svg',
    badge: 'assets/favicon.svg',
    tag: payload.tag || 'kasuwaramana-notification',
    data: { url: payload.url || './' },
    // Replacing same-tag notifications (e.g. repeated rider-status pings
    // on the same order) instead of stacking them is deliberate — a buyer
    // doesn't need three separate "your delivery is on the way" toasts.
    renotify: true,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Tapping the notification focuses an already-open KasuwarAmana tab if there is
// one (rather than opening a duplicate), navigating it to the relevant
// order; otherwise opens a fresh tab at that URL.
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
