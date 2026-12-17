// Aviso das 21h (parte 3.3): recebe o push do servidor e abre a comunidade no clique. Não guarda cache.
// Item 60: versão nova assume na hora (skipWaiting + clients.claim) em vez de
// esperar todas as abas fecharem, e o clique só abre endereço do próprio app
// — antes, a URL vinda no push podia apontar para qualquer site.
self.addEventListener('install', (e) => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { corpo: e.data?.text() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Drive AI', {
    body: d.corpo || 'Faça 1 etapa hoje para manter a sua sequência.',
    icon: '../assets/img/favicon-drive-ai.png',
    badge: '../assets/img/favicon-drive-ai.png',
    tag: 'aviso-21h',
    data: { url: d.url || './#/inicio' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const destino = new URL(e.notification.data?.url || './#/inicio', self.registration.scope);
  const url = destino.href.startsWith(self.registration.scope)
    ? destino.href
    : new URL('./#/inicio', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
    const aba = abertas.find((c) => c.url.startsWith(self.registration.scope));
    if (aba) return aba.navigate(url).then((c) => (c || aba).focus());
    return clients.openWindow(url);
  }));
});
