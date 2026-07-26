/* Service worker do Portfólio de Aprendizagem.
   Objetivo único: a app abrir sem rede depois de instalada no telemóvel.
   Estratégia: responde já com a cópia em cache e atualiza-a em segundo plano
   (a versão nova entra na abertura seguinte com rede). */

'use strict';

const CACHE = 'portfolio-aprendizagem-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html'])));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(emCache => {
      const daRede = fetch(e.request).then(resp => {
        if (resp && resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copia));
        }
        return resp;
      }).catch(() => emCache);
      return emCache || daRede;
    })
  );
});
