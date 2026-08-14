/* Service worker do Portfólio de Aprendizagem.
   Objetivo único: a app abrir sem rede depois de instalada no telemóvel.
   Estratégia: responde já com a cópia em cache e atualiza-a em segundo plano
   (a versão nova entra na abertura seguinte com rede). */

'use strict';

const CACHE = 'portfolio-aprendizagem-v2';
const PRECACHE = ['./', './index.html'];

/* Chave canónica: sem query string. A leitura e a escrita têm de usar a mesma
   chave, senão uma abertura com ?algo ficava servida da cópia inicial para
   sempre e a cache enchia-se de duplicados. */
function chaveDe(url){
  const u = new URL(url);
  return u.origin + u.pathname;
}

self.addEventListener('install', e => {
  // Um ficheiro em falta não pode abortar a instalação inteira (addAll é
  // tudo-ou-nada): sem isto, um 404 no URL de diretório deixava a app sem
  // qualquer cópia offline, em silêncio.
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(PRECACHE.map(u => c.add(u).catch(() => {})))
  ));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks
        .filter(k => k !== CACHE && k.indexOf('portfolio-aprendizagem') === 0)
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const pedido = e.request;
  if (pedido.method !== 'GET') return;
  let chave;
  try {
    if (new URL(pedido.url).origin !== self.location.origin) return;
    chave = chaveDe(pedido.url);
  } catch (err) { return; }

  const daRede = fetch(pedido).then(resp => {
    // Respostas redirecionadas não podem servir uma navegação a partir da
    // cache (o browser rejeita-as), por isso não se guardam.
    if (resp && resp.ok && !resp.redirected){
      const copia = resp.clone();
      return caches.open(CACHE).then(c => c.put(chave, copia)).then(() => resp);
    }
    return resp;
  });

  // Prender a atualização ao ciclo de vida: sem isto, o service worker podia
  // ser terminado logo após responder da cache e a versão nova nunca chegava
  // a ser gravada — a app ficava presa numa versão antiga.
  e.waitUntil(daRede.catch(() => {}));

  e.respondWith(
    caches.match(chave).then(emCache =>
      emCache || daRede.catch(() => Response.error()))
  );
});
