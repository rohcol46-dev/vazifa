// Keeps Vazifa working without internet. The build step fills in the next two lines.
const VERSION = 'dev';
const FILES = ["./"];
const CACHE = `vazifa-${VERSION}`, SHARED = 'vazifa-shared', at = f => new URL(f, registration.scope).href, HOME = at('./'), DATA = at('data/scholarships.json'), CONFIG = at('config.json');

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(at(f), { cache: 'reload' }))))));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('vazifa-') && k !== CACHE && k !== SHARED) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, url = r.url.split(/[?#]/)[0]; if (!url.startsWith(HOME)) return;
  // A message shared from WhatsApp or SMS stops here, on the phone. It is never sent to the website.
  if (r.method === 'POST' && url === at('share')) return e.respondWith(keepShared(r));
  if (r.method !== 'GET') return;
  if (url === DATA || url === CONFIG) return e.respondWith(quickThenFresh(e, url));
  e.respondWith(saved(r, url));
});

// Without internet, a shared page opens in the app instead, which has the same facts on this device.
async function saved(r, url) {
  const c = await caches.open(CACHE), hit = await c.match(url === at('index.html') ? HOME : url); if (hit) return hit;
  return r.mode === 'navigate' ? fetch(r).catch(() => { const page = url.slice(HOME.length).match(/^s\/(?:([a-z0-9-]+)\.html)?$/); return page ? Response.redirect(at((page[1] ?? 'index') === 'index' ? './#all' : `./#s/${page[1]}`), 302) : c.match(HOME); }) : fetch(r);
}
// Opens with the copy on this device, so it is quick on slow internet, and gets newer dates in the background.
async function quickThenFresh(e, url) {
  const c = await caches.open(CACHE), old = await c.match(url);
  const fresh = fetch(url, { cache: 'no-cache' }).then(async r => {
    if (!r.ok) return r; const text = await r.clone().text(), before = old && await old.clone().text(); await c.put(url, r.clone());
    if (before !== undefined && before !== text) for (const w of await self.clients.matchAll({ type: 'window' })) w.postMessage('new data');
    return r;
  });
  if (!old) return fresh; e.waitUntil(fresh.catch(() => { /* no internet, the saved copy is fine */ })); return old.clone();
}
async function keepShared(r) {
  const f = await r.formData(), text = ['title', 'text', 'url'].map(k => f.get(k)).filter(v => typeof v === 'string' && v.trim()).join('\n').slice(0, 20000);
  await (await caches.open(SHARED)).put(at('message'), new Response(text)); return Response.redirect(at('./#check'), 303);
}
