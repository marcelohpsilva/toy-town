// Guarda o jogo no aparelho para abrir rápido e sem internet. A lista de arquivos é preenchida na construção.
const COFRE = 'toy-town-VERSAO';
const ARQUIVOS = /*ARQUIVOS*/ [];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(COFRE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('toy-town-') && k !== COFRE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  if (request.mode === 'navigate') {
    // a página vem da internet para pegar a versão nova; sem internet, ou se demorar, usa a guardada
    e.respondWith((async () => {
      const guardada = await caches.match('./');
      const nova = fetch(request);
      if (!guardada) return nova;
      const pressa = new Promise((ok) => setTimeout(ok, 2500, guardada));
      return Promise.race([nova.catch(() => guardada), pressa]);
    })());
    return;
  }
  e.respondWith(caches.match(request).then((r) => r ?? fetch(request)));
});
