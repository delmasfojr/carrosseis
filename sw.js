/* Guarda só as telas do app no celular (para abrir mesmo com internet ruim).
   Fontes, desenhos, mascote e biblioteca NÃO passam por aqui: no Android isso travava o desenho dos cards.
   O próprio navegador guarda esses arquivos no cache dele. */
importScripts('avisos-texto.js');
const CACHE = 'carrosseis-v119';
const TELAS = /\/(|index\.html|app\.js|concursos\.js|estudo\.js|estudo\.json|lista_unica\.json|cards\.js|roteiro\.js|youtube\.js|gravador\.js|gravar\.js|lousa\.js|perguntas\.js|rotina\.js|leitura\.js|hoje\.js|graficos\.js|alimentacao\.js|dieta\.js|acompanha\.js|alimentos\.js|trabalho\.js|dinheiro-contas\.js|dinheiro\.js|copia\.js|avisos\.js|avisos-texto\.js|voz-nucleo\.mjs|voz-worker\.mjs|tinta\.js|resolver\.js|imagens\.js|mesa\.html|mesa\.js|mesa-celular\.js|som-limpo\.js|estudio\.html|estudio\.js|estudio-remoto\.js|editor\.js|aparelho\.html|cola\.html|aparelho\.js|prompt\.md|prompt-roteiro\.md|prompt-desenhos\.md|desenhos\.json|gatilhos\.json|questoes\.json|basicas\.json|em\.json|fund\.json|concq\.json|vest\.json|macetes\.json|manifest\.webmanifest)$/;
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE && k !== 'avisos') await caches.delete(k);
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

/* 🔔 Avisos: o push chega vazio; o texto sai do retrato do dia que o avisos.js deixou no cache 'avisos'. */
const lerAvisos = async () => { const r = await (await caches.open('avisos')).match('estado'); return r ? r.json() : null; };
const gravarAvisos = async e => (await caches.open('avisos')).put('estado', new Response(JSON.stringify(e)));
self.addEventListener('push', ev => ev.waitUntil((async () => {
  let x = {titulo: 'Delmão, dá uma olhada no seu dia', corpo: 'Abra o aplicativo para ver o que falta.', ir: 'hoje', quieto: false}, tipo = 'resumo';
  try {
    const e = await lerAvisos();
    if (e) {
      tipo = AvisosTexto.qual(e);
      x = tipo === 'teste' ? {titulo: 'Funcionou! 🔔', corpo: 'Os avisos vão chegar assim neste celular.', ir: 'hoje', quieto: false} : AvisosTexto.montar(tipo, e);
      if (e.teste || e.adiado) { if (tipo === 'teste') delete e.teste; else delete e.adiado; await gravarAvisos(e); }
    }
  } catch {}
  await self.registration.showNotification(x.titulo, {body: x.corpo, icon: 'icone-192.png', tag: 'aviso', renotify: !x.quieto, silent: x.quieto, data: {ir: x.ir, tipo},
    actions: tipo === 'teste' || x.quieto ? [] : [{action: 'abrir', title: 'Fazer agora'}, {action: 'adiar', title: 'Adiar 30 min'}]});
})()));
self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const {ir, tipo} = ev.notification.data || {};
  ev.waitUntil(ev.action === 'adiar' ? (async () => {
    try {
      const e = await lerAvisos();
      const r = await fetch(e.servidor, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({acao: 'adiar', id: e.id, min: 30})});
      if (!r.ok) throw new Error();
      await gravarAvisos({...e, adiado: {tipo, ate: Date.now() + 30 * 6e4}});
    } catch { await self.registration.showNotification('Não consegui adiar', {body: 'Parece que a internet falhou. Toque para abrir agora.', icon: 'icone-192.png', tag: 'aviso', data: {ir, tipo}}); }
  })() : (async () => {
    const aba = (await self.clients.matchAll({type: 'window', includeUncontrolled: true})).find(c => /\/(index\.html)?([?#].*)?$/.test(c.url));
    if (aba) { aba.postMessage({ir}); try { await aba.focus(); } catch {} } else await self.clients.openWindow(`./#ir=${ir || 'hoje'}`);
  })());
});
