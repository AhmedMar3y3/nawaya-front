/* Dr. Hope service worker
 * عمدًا بلا تخزين مؤقت للصفحات ولا للـAPI: حتى لا يبقى أي عميل على نسخة قديمة، وخصوصًا في صفحات الدفع.
 * وظيفته: جعل الموقع قابلًا للتثبيت كتطبيق، واستقبال إشعارات Push عند ربطها بالخادم. */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch (e) {}
      await self.clients.claim();
    })()
  );
});

// معالج فارغ: يكفي لاعتبار الموقع قابلًا للتثبيت في المتصفحات القديمة، ولا يتدخل في أي طلب.
self.addEventListener('fetch', () => {});

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'Dr. Hope';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      icon: data.icon || '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      dir: 'rtl',
      lang: 'ar',
      data: { url: data.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) { c.navigate && c.navigate(target); return c.focus(); }
      }
      return self.clients.openWindow(target);
    })
  );
});
