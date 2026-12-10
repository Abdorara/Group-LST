// LST CLUB: خدمة الهاتف (اشعارات + تمكين تثبيت التطبيق). لا تخزن اي صفحة ولا تغير سلوك الموقع.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// كروم لا يعرض نافذة تثبيت التطبيق الا اذا وجد معالج fetch. هذا المعالج يمرر الصفحات للشبكة كما هي،
// ولو انقطع الانترنت يعرض رسالة بسيطة بدل صفحة خطأ المتصفح.
const OFFLINE = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LST CLUB</title></head>' +
  '<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1430;color:#fff;font-family:sans-serif;text-align:center;padding:24px">' +
  '<div><h2>لا يوجد اتصال بالانترنت</h2><p>تحقق من الاتصال ثم اعد المحاولة.</p>' +
  '<button onclick="location.reload()" style="padding:10px 20px;border:0;border-radius:10px;font-size:1rem;background:#d4a72c;color:#111">اعادة المحاولة</button></div></body></html>';
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.mode !== 'navigate') return;
  e.respondWith(fetch(r).catch(() => new Response(OFFLINE, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } })));
});

let iconUrl;
async function pickIcon() {
  if (iconUrl !== undefined) return iconUrl;
  for (const n of ['icon-192.png', 'logo.png', 'logo.jpg', 'logo.jpeg']) {
    try {
      const r = await fetch('/' + n, { method: 'HEAD' });
      if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) return (iconUrl = '/' + n);
    } catch (e) {}
  }
  return (iconUrl = null);
}

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil((async () => {
    const cl = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    cl.forEach(c => c.postMessage({ type: 'notice' }));
    const icon = await pickIcon();
    const o = { body: d.body || '', tag: d.tag || 'lst-club', lang: d.lang || 'ar', dir: d.dir || 'rtl', data: { url: d.url || '/#lists' } };
    if (icon) { o.icon = icon; o.badge = icon; }
    await self.registration.showNotification(d.title || 'LST CLUB', o);
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/#lists', self.location.origin).href;
  e.waitUntil((async () => {
    const cl = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cl) {
      if (new URL(c.url).origin === self.location.origin) {
        try { await c.focus(); } catch (x) {}
        c.postMessage({ type: 'go', url });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
