/* 🎥✍️ LOUSA LIVRE — grava com a câmera e a lousa, sem questão nem roteiro (a tela é a do resolver.js, em modo livre).
   Cada gravação fica guardada neste celular (IndexedDB 'lousa') até o professor apagar. */
const Lousa = (() => {
  const $ = s => document.querySelector(s);
  const db = () => new Promise((ok, erro) => {
    const r = indexedDB.open('lousa', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('g', {keyPath: 'id'});
    r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
  });
  async function usar(modo, f) {
    const d = await db();
    try {
      return await new Promise((ok, erro) => {
        const t = d.transaction('g', modo), r = f(t.objectStore('g'));
        t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => erro(t.error || new Error('sem espaço no celular'));
      });
    } finally { d.close(); }
  }
  const guardar = g => usar('readwrite', s => s.put(g));
  const todas = () => usar('readonly', s => s.getAll());
  const apagar = id => usar('readwrite', s => s.delete(id));

  const dois = n => String(n).padStart(2, '0');
  const tempo = s => `${Math.floor(s / 60)}:${dois(s % 60)}`;
  const tamanho = b => `${(b / 1e6).toFixed(1).replace('.', ',')} MB`;
  const tituloPadrao = d => `Lousa ${dois(d.getDate())}-${dois(d.getMonth() + 1)} ${dois(d.getHours())}h${dois(d.getMinutes())}`;
  const formato = () => { try { return localStorage.getItem('lousaFormato') === 'deitado' ? 'deitado' : 'pe'; } catch { return 'pe'; } };
  const marcar = () => document.querySelectorAll('#lformato button').forEach(b => b.classList.toggle('on', b.dataset.lf === formato()));
  let urls = [];

  function abrir() {
    if (!window.Resolver) return alert('A lousa ainda está carregando. Tente de novo em 1 segundo.');
    const titulo = $('#ltitulo').value.trim() || tituloPadrao(new Date());
    let ultima = null, fila = Promise.resolve();
    const salvar = () => { const g = {...ultima}; fila = fila.then(() => guardar(g)).catch(e =>
      alert('Não consegui guardar a gravação neste celular (' + e.message + '). Salve ou mande para o Drive antes de fechar.')); };
    window.Resolver.abrir({livre: true, titulo, deitado: formato() === 'deitado',
      aoGravar: (blob, nome, segundos) => {
        const d = new Date();
        ultima = {id: `${d.getTime()}`, titulo, nome, blob, segundos, quando: d.toISOString()}; salvar();
        navigator.storage?.persist?.().catch(() => {});  // pede ao navegador para não limpar sozinho
      },
      aoSom: blob => {  // trocou o som na tela final: a lista fica com a versão escolhida
        if (!ultima || blob === ultima.blob) return;
        ultima.blob = blob; ultima.nome = ultima.nome.replace(/\.\w+$/, (blob.type || '').includes('mp4') ? '.mp4' : '.webm'); salvar();
      },
      aoFim: () => { if (ultima) $('#ltitulo').value = ''; fila.then(listar); }});
  }

  async function listar() {
    const box = $('#llista');
    let l; try { l = await todas(); } catch (e) { box.textContent = 'Não consegui ler as gravações: ' + e.message; return; }
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    box.innerHTML = l.length ? '' : '<p class="dica">Nenhuma ainda. O que você gravar aqui fica guardado neste celular até você apagar.</p>';
    l.sort((a, b) => b.id - a.id).forEach(g => box.append(cartao(g)));
  }
  function cartao(g) {
    const d = document.createElement('div'); d.className = 'bloco';
    d.innerHTML = `<b></b><br><small>${new Date(g.quando).toLocaleString('pt-BR')} · ${tempo(g.segundos)} · ${tamanho(g.blob.size)}</small><div class="lver"></div>
      <div class="acoes"><button class="sec" data-a="ver">▶ Ver</button><button class="sec" data-a="comp">📲 Compartilhar</button></div>
      <div class="acoes"><button class="sec" data-a="drive">📤 Drive</button><button class="sec" data-a="baixar">⬇️ Salvar</button><button class="sec perigo" data-a="apagar">🗑️ Apagar</button></div>`;
    d.querySelector('b').textContent = g.titulo;
    let u = ''; const url = () => { if (!u) urls.push(u = URL.createObjectURL(g.blob)); return u; };
    const baixar = () => { const a = Object.assign(document.createElement('a'), {href: url(), download: g.nome}); document.body.append(a); a.click(); a.remove(); };
    const faz = {
      baixar,
      ver() {
        const v = d.querySelector('.lver');
        if (v.firstChild) { v.innerHTML = ''; return; }
        const e = Object.assign(document.createElement('video'), {src: url(), controls: true, playsInline: true});
        e.style.cssText = 'width:100%;max-height:420px;margin:8px 0;background:#000;border-radius:8px'; v.append(e); e.play().catch(() => {});
      },
      async comp() {
        const f = new File([g.blob], g.nome, {type: g.blob.type});
        if (!navigator.canShare?.({files: [f]})) return baixar();
        try { await navigator.share({files: [f], title: g.titulo}); } catch (e) { if (e.name !== 'AbortError') alert('Não deu para compartilhar: ' + e.message + '\nUse o ⬇️ Salvar.'); }
      },
      drive() { window.Resolver.mandarDrive(g.blob, g.nome); },
      async apagar() { if (confirm(`Apagar “${g.titulo}” deste celular? Não dá para desfazer.`)) { await apagar(g.id); listar(); } },
    };
    d.querySelectorAll('[data-a]').forEach(b => b.onclick = () => faz[b.dataset.a]());
    return d;
  }
  function mostrar() { marcar(); listar(); }
  function iniciar() {
    document.querySelectorAll('#lformato button').forEach(b => b.onclick = () => { try { localStorage.setItem('lousaFormato', b.dataset.lf); } catch {} marcar(); });
    $('#labrir').onclick = abrir;
  }
  return {iniciar, mostrar};
})();
Lousa.iniciar();
