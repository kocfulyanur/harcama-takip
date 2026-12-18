// Uygulamanın internetsiz açılabilmesi için dosyaları telefonda saklar.
// Sadece uygulamanın kendi dosyalarına dokunur; harcama verilerinize erişmez, bir yere göndermez.
const CACHE = 'harcama-takip-v8';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  // önbelleği atlayıp sunucudaki en yeni dosyaları al
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  if (isPage){
    // Sayfa: internet varsa her zaman en yenisi, yoksa telefondaki kopya
    e.respondWith(fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
      .then(res => { if (res.ok){ const cl = res.clone(); caches.open(CACHE).then(c => c.put('./', cl)); } return res; })
      .catch(() => caches.match('./').then(r => r || caches.match('./index.html'))));
    return;
  }
  // Simgeler vb.: önce telefondaki kopya, arkada yenisini indir
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
