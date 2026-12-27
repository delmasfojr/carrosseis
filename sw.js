/* Guarda só as telas do app no celular (para abrir mesmo com internet ruim).
   Fontes, desenhos, mascote e biblioteca NÃO passam por aqui: no Android isso travava o desenho dos cards.
   O próprio navegador guarda esses arquivos no cache dele. */
const CACHE = 'carrosseis-v106';
const TELAS = /\/(|index\.html|app\.js|concursos\.js|estudo\.js|estudo\.json|lista_unica\.json|cards\.js|roteiro\.js|youtube\.js|gravador\.js|gravar\.js|rotina\.js|leitura\.js|hoje\.js|alimentacao\.js|trabalho\.js|dinheiro-contas\.js|dinheiro\.js|copia\.js|voz-nucleo\.mjs|voz-worker\.mjs|tinta\.js|resolver\.js|mesa\.html|mesa\.js|mesa-celular\.js|som-limpo\.js|estudio\.html|estudio\.js|estudio-remoto\.js|editor\.js|aparelho\.html|cola\.html|aparelho\.js|prompt\.md|prompt-roteiro\.md|prompt-desenhos\.md|desenhos\.json|gatilhos\.json|questoes\.json|basicas\.json|em\.json|fund\.json|concq\.json|vest\.json|macetes\.json|manifest\.webmanifest)$/;
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !TELAS.test(u.pathname)) return;
  e.respondWith((async () => {  // busca a versão nova; sem internet, usa a guardada
    const c = await caches.open(CACHE);
    try {
      // no-cache: sempre confere com o site, senão o celular mistura arquivo novo com página velha
      const r = await fetch(e.request, {cache: 'no-cache'});
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (err) {
      const guardado = await c.match(e.request);
      if (guardado) return guardado;
      throw err;
    }
  })());
});
