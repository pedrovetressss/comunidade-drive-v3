// Aviso das 21h (parte 3.3): recebe o push do servidor e abre a comunidade no clique. Não guarda cache.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { corpo: e.data?.text() }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Comunidade DRIVE', {
    body: d.corpo || 'Faça 1 missão hoje para manter a sua sequência.',
    icon: '../assets/img/favicon-2p.png',
    badge: '../assets/img/favicon-2p.png',
    tag: 'aviso-21h',
    data: { url: d.url || './#/inicio' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './#/inicio', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abertas) => {
    const aba = abertas.find((c) => c.url.startsWith(self.registration.scope));
    if (aba) return aba.navigate(url).then((c) => (c || aba).focus());
    return clients.openWindow(url);
  }));
});
