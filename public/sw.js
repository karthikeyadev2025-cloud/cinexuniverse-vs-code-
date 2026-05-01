const CACHE = 'cinex-v1';
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/','index.html']).catch(()=>{})));self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (new URL(e.request.url).hostname.includes('supabase.co')) return;
  if (e.request.mode === 'navigate') { e.respondWith(caches.match('/index.html').then(r=>r||fetch(e.request)).catch(()=>caches.match('/index.html'))); return; }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&e.request.method==='GET'){caches.open(CACHE).then(c=>c.put(e.request,res.clone()));}return res;})).catch(()=>caches.match('/index.html')));
});
