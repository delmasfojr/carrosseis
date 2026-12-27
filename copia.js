/* 💾 CÓPIA DE SEGURANÇA — um arquivo com as anotações da vida (dinheiro, alimentação, trabalho, leitura, estudo e o que já foi postado).
 * Não leva as chaves do Gemini e do YouTube, nem carrosséis, roteiros e vídeos.
 */
const Copia = (() => {
  const NOMES = {dinheiro: 'Dinheiro', alimentacao: 'Água e alimentação', trabalho: 'Trabalho', leitura: 'Leitura', estudo: 'Estudo', rotinaPostado: 'Vídeos postados', rotinaTarefas: 'Tarefas do Instagram', perguntas: 'Banco de perguntas'};
  const QUANDO = 'copiaEm';
  function montar(agora = new Date()) {
    const dados = {};
    for (const k of Object.keys(NOMES)) { const v = localStorage.getItem(k); if (v) try { dados[k] = JSON.parse(v); } catch {} }
    return {app: 'delmao-simplifica', versao: 1, em: agora.toISOString(), dados};
  }
  /** devolve as partes conhecidas do arquivo, ou joga um erro com o motivo */
  function conferir(txt) {
    let x; try { x = JSON.parse(txt); } catch { throw new Error('Este arquivo não é uma cópia do aplicativo.'); }
    if (!x || x.app !== 'delmao-simplifica' || x.versao !== 1 || !x.dados || typeof x.dados !== 'object') throw new Error('Este arquivo não é uma cópia do aplicativo.');
    const partes = Object.keys(NOMES).filter(k => x.dados[k] && typeof x.dados[k] === 'object'), d = x.dados.dinheiro;
    if (!partes.length) throw new Error('Esta cópia está vazia.');
    if (d && !['lanc', 'fixas', 'metas', 'cats'].every(k => Array.isArray(d[k]))) throw new Error('A parte do dinheiro desta cópia está incompleta.');
    return {em: x.em, partes, dados: x.dados};
  }
  const ultima = () => { try { return localStorage.getItem(QUANDO); } catch { return null; } };
  function baixar() {
    const c = montar(), a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(c)], {type: 'application/json'}));
    a.href = u; a.download = `copia-delmao-${DinheiroContas.iso(new Date())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
    try { localStorage.setItem(QUANDO, c.em); } catch {}
  }
  function restaurar(c) {
    const antes = Object.fromEntries(c.partes.map(k => [k, localStorage.getItem(k)]));
    try { c.partes.forEach(k => localStorage.setItem(k, JSON.stringify(c.dados[k]))); }
    catch (e) { for (const k in antes) antes[k] === null ? localStorage.removeItem(k) : localStorage.setItem(k, antes[k]); throw new Error('Não coube neste aparelho. Nada foi mudado.'); }
  }
  /** pede ao navegador para não apagar os dados sozinho quando faltar espaço; ele pode negar, e aí vale a cópia */
  let pedido = false;
  function proteger() { if (pedido || !navigator.storage || !navigator.storage.persist) return; pedido = true; navigator.storage.persist().catch(() => {}); }
  /** aviso no Resumo quando há o que perder (n = lançamentos, contas fixas e metas) e a cópia está velha */
  function lembrete(n) {
    const u = ultima(), dias = u ? Math.floor((Date.now() - new Date(u)) / 864e5) : null;
    if (n < 3 || (dias !== null && dias < 14)) return '';
    return `<p class="dica">${u ? `A sua última cópia de segurança tem ${dias} dias.` : 'Você ainda não fez uma cópia de segurança.'} <button class="sec dincopiar" data-ir="dinajustes">Fazer cópia</button></p>`;
  }
  function desenhar(c, msg = '') {
    const u = ultima();
    c.innerHTML = `<div class="dincaixa"><small>Guarda num arquivo: ${Object.values(NOMES).join(', ').toLowerCase()}. Carrosséis, roteiros, vídeos e as suas chaves não entram. O arquivo mostra os seus valores: guarde num lugar só seu, como o seu Drive.</small>
      <p role="status"><b>${msg || (u ? `Última cópia: ${new Date(u).toLocaleDateString('pt-BR')}` : 'Nenhuma cópia feita ainda.')}</b></p>
      <small id="copiaprot"></small><button class="principal" id="copiabaixar">Baixar cópia de segurança</button><label class="copiavolta" for="copiaarq">Recuperar de uma cópia</label><input id="copiaarq" type="file" accept=".json,application/json"></div>`;
    if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(ok => { const s = c.querySelector('#copiaprot'); if (s) s.textContent = ok ? '🔒 O navegador não vai apagar estes dados sozinho. Se você limpar os dados do site ou trocar de celular, só a cópia salva.' : '⚠️ O navegador pode apagar estes dados se faltar espaço. Instale o aplicativo na tela inicial e mantenha a cópia em dia.'; }).catch(() => {});
    c.querySelector('#copiabaixar').onclick = () => { baixar(); desenhar(c, 'Cópia baixada. Confira na pasta de downloads.'); };
    c.querySelector('#copiaarq').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const x = conferir(await f.text());
        if (!confirm(`Cópia de ${new Date(x.em).toLocaleDateString('pt-BR')}. Isto SUBSTITUI o que está neste aparelho em: ${x.partes.map(k => NOMES[k]).join(', ')}. Continuar?`)) { e.target.value = ''; return; }
        restaurar(x); location.reload();
      } catch (er) { desenhar(c, er.message); }
    };
  }
  return {montar, conferir, restaurar, proteger, lembrete, desenhar};
})();
