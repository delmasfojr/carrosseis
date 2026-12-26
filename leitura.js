/* 📖 LEITURA — trilha da aba Rotina para o professor retomar o hábito de ler: meta de páginas por dia, registro pela página
 * em que parou, dias seguidos e previsão de término. Falhou um dia? A meta continua a mesma, sem páginas "atrasadas".
 * Tudo fica neste aparelho (localStorage 'leitura'):
 *   {meta, atual: id do livro, livros: [{id, titulo, pag, total, fim, regs: [{em, dia, de, ate, meta}]}]}
 */
const Leitura = (() => {
  const CHAVE = 'leitura';
  const padrao = () => ({meta: 10, atual: 'karamazov', livros: [{id: 'karamazov', titulo: 'Os Irmãos Karamázov', pag: 108, total: null, fim: null, regs: []}]});
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

  /* ---------------------------------------------------------------- contas (sem tela) */
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const mais = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const entre = (a, b) => Math.round((deIso(b) - deIso(a)) / 864e5);
  const livroAtual = st => st.livros.find(l => l.id === st.atual && !l.fim) || null;

  /** {dia: {n: páginas lidas, meta: a meta que valia naquele dia}}, somando todos os livros */
  function porDia(st) {
    const r = {};
    for (const x of st.livros.flatMap(l => l.regs).sort((a, b) => a.em - b.em)) r[x.dia] = {n: (r[x.dia] ? r[x.dia].n : 0) + x.ate - x.de, meta: x.meta};
    return r;
  }
  /** dias seguidos até hoje (hoje ainda sem leitura não quebra a sequência) e o recorde */
  function sequencia(st, hoje) {
    const pd = porDia(st);
    let agora = 0, recorde = 0, corrida = 0, antes = null;
    for (let d = pd[hoje] ? hoje : mais(hoje, -1); pd[d]; d = mais(d, -1)) agora++;
    for (const d of Object.keys(pd).sort()) { corrida = antes && mais(antes, 1) === d ? corrida + 1 : 1; recorde = Math.max(recorde, corrida); antes = d; }
    return {agora, recorde};
  }
  /** páginas por dia: média dos últimos 14 dias (contando os sem leitura); com menos de 3 dias de registro, usa a meta */
  function ritmo(st, hoje) {
    const pd = porDia(st), dias = Object.keys(pd).sort();
    const janela = dias.length ? Math.min(14, entre(dias[0], hoje) + 1) : 0;
    let soma = 0;
    for (let i = 0; i < janela; i++) soma += (pd[mais(hoje, -i)] || {n: 0}).n;
    return janela >= 3 && soma ? {n: soma / janela, real: true} : {n: st.meta, real: false};
  }
  function previsao(st, l, hoje) {
    if (!l.total || l.pag >= l.total) return null;
    const r = ritmo(st, hoje);
    return {dia: mais(hoje, Math.ceil((l.total - l.pag) / r.n)), real: r.real, n: r.n};
  }
  /** "parei na página X": devolve '' se registrou, ou o motivo de não ter registrado */
  function registrar(st, pag, agora = new Date()) {
    const l = livroAtual(st);
    if (!l) return 'Escolha um livro primeiro.';
    if (!Number.isInteger(pag) || pag < 1) return 'Digite o número da página em que você parou.';
    if (pag === l.pag) return `Você já está na página ${pag}.`;
    if (pag < l.pag) return `Você já está na página ${l.pag}. Para voltar, use “Ajustar livro e meta”.`;
    if (l.total && pag > l.total) return `Este livro vai até a página ${l.total}.`;
    l.regs.push({em: +agora, dia: iso(agora), de: l.pag, ate: pag, meta: st.meta});
    l.pag = pag;
    if (l.total && pag === l.total) { l.fim = iso(agora); st.atual = null; }
    return '';
  }
  /** último registro de hoje que ainda dá para desfazer (não atropela livro novo nem página ajustada à mão) */
  function desfazivel(st, hoje) {
    const l = livroAtual(st) || st.livros.filter(x => x.regs.length).sort((a, b) => b.regs[b.regs.length - 1].em - a.regs[a.regs.length - 1].em)[0];
    const x = l && l.regs[l.regs.length - 1];
    return x && x.dia === hoje && x.ate === l.pag ? {l, x} : null;
  }
  function desfazer(st, hoje) {
    const u = desfazivel(st, hoje);
    if (!u) return false;
    u.l.regs.pop(); u.l.pag = u.x.de; u.l.fim = null; st.atual = u.l.id;
    return true;
  }

  /* ---------------------------------------------------------------- guardar */
  function ler() {
    try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && Array.isArray(s.livros)) return s; } catch {}
    return padrao();
  }
  function gravar(st) {
    try { localStorage.setItem(CHAVE, JSON.stringify(st)); return true; } catch { alert('Não consegui salvar a leitura neste aparelho.'); return false; }
  }

  /* ---------------------------------------------------------------- tela */
  const br = s => deIso(s).toLocaleDateString('pt-BR', {day: 'numeric', month: 'long', year: 'numeric'});
  const fraseHoje = (st, hoje) => {
    const n = (porDia(st)[hoje] || {n: 0}).n;
    return n >= st.meta ? `✅ Meta de hoje batida: ${pl(n, 'página', 'páginas')}` : `${st.meta - n === 1 ? 'Falta' : 'Faltam'} ${pl(st.meta - n, 'página', 'páginas')} para a meta de hoje`;
  };

  /** linha curta no topo do "Hoje" das outras trilhas */
  function lembrete(c, abrir) {
    const st = ler();
    if (!livroAtual(st)) return;
    const b = document.createElement('button');
    b.className = 'sec leilembra';
    b.textContent = `📖 ${fraseHoje(st, iso(new Date()))}`;
    b.onclick = abrir;
    c.append(b);
  }

  function desenhar(c, aviso = '') {
    const st = ler(), hoje = iso(new Date()), l = livroAtual(st), pd = porDia(st), n = (pd[hoje] || {n: 0}).n, sq = sequencia(st, hoje);
    const q = s => c.querySelector(s), num = s => q(s).value.trim() === '' ? null : Number(q(s).value);
    const salvar = msg => { if (gravar(st)) desenhar(c, msg); };
    const lidos = st.livros.filter(x => x.fim), u = desfazivel(st, hoje);
    let h = '';
    if (l) {
      const pv = previsao(st, l, hoje), pct = l.total ? Math.floor(100 * l.pag / l.total) : 0;
      h += `<div class="rotsemana"><small>Lendo agora</small><b>${esc(l.titulo)}</b>
        <small>Página ${l.pag}${l.total ? ` de ${l.total} · ${pct}% do livro` : ''}</small>
        ${l.total ? `<div class="ebarra" style="margin-top:8px"><i style="width:${pct}%"></i></div>` : ''}
        ${pv ? `<small style="margin-top:6px">🏁 ${pv.real ? `No seu ritmo (${pv.n.toLocaleString('pt-BR', {maximumFractionDigits: 1})} por dia)` : `Lendo ${pl(pv.n, 'página', 'páginas')} por dia`}, termina em ${br(pv.dia)}</small>` : ''}</div>`;
      if (!l.total) h += `<form class="leilinha" id="leitotalf"><label for="leitotal">Quantas páginas tem a sua edição?</label><div><input id="leitotal" type="number" inputmode="numeric" min="${l.pag}" placeholder="Total"><button class="sec">Salvar</button></div></form>`;
    }
    h += `<div class="leicaixa"><b>${fraseHoje(st, hoje)}</b><div class="ebarra"><i style="width:${Math.min(100, Math.round(100 * n / st.meta))}%"></i></div><small>${n} de ${st.meta} páginas hoje</small></div>`;
    if (l) h += `<form class="leilinha" id="leiparei"><label for="leipag">Parei na página</label><div><input id="leipag" type="number" inputmode="numeric" min="1" placeholder="${l.pag}"><button class="principal">Marcar</button></div></form>
      <div class="leirapido"><button class="sec" data-mais="5">+5 páginas</button><button class="sec" data-mais="10">+10 páginas</button></div>`;
    h += `<p id="leiaviso" role="status">${esc(aviso)}</p>`;
    if (u) h += `<button class="sec leidesfaz" id="leidesfaz">↩︎ Desfazer o último registro (p. ${u.x.de} → ${u.x.ate})</button>`;

    const seg = mais(hoje, -((deIso(hoje).getDay() + 6) % 7));
    h += `<h3>🔥 ${sq.agora ? pl(sq.agora, 'dia seguido', 'dias seguidos') : 'Comece a sequência hoje'}</h3><div class="leisemana">${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((nome, i) => {
      const d = mais(seg, i), x = pd[d], bateu = x && x.n >= x.meta;
      return `<div class="${x ? 'leu' : ''}${bateu ? ' meta' : ''}${d === hoje ? ' hoje' : ''}"><small>${nome}</small><b>${x ? x.n : d > hoje ? '' : '–'}</b><small>${bateu ? '⭐' : '&nbsp;'}</small></div>`;
    }).join('')}</div>
      <p class="dica">Ler 1 página já conta o dia; a ⭐ é de meta batida. Recorde: <b>${pl(sq.recorde, 'dia seguido', 'dias seguidos')}</b>. Se falhar um dia, a meta não acumula.</p>`;

    if (l) h += `<details class="mais"><summary>⚙️ Ajustar livro e meta</summary><form id="leiajuste">
        <label for="leimeta">Meta de páginas por dia</label><input id="leimeta" type="number" inputmode="numeric" min="1" value="${st.meta}">
        <label for="leititulo">Livro</label><input id="leititulo" type="text" value="${esc(l.titulo)}">
        <label for="leiatual">Página atual (corrigir aqui não conta como leitura)</label><input id="leiatual" type="number" inputmode="numeric" min="0" value="${l.pag}">
        <label for="leifim">Total de páginas</label><input id="leifim" type="number" inputmode="numeric" min="1" value="${l.total || ''}">
        <button class="principal">Salvar ajustes</button></form>
        <button class="sec leidesfaz" id="leiterminei">🏁 Terminei este livro</button></details>`;
    else h += `<h3>📗 Próximo livro</h3><form id="leinovo"><label for="leititulo">Livro</label><input id="leititulo" type="text">
        <label for="leiatual">Página em que você está</label><input id="leiatual" type="number" inputmode="numeric" min="0" value="0">
        <label for="leifim">Total de páginas (se souber)</label><input id="leifim" type="number" inputmode="numeric" min="1">
        <label for="leimeta">Meta de páginas por dia</label><input id="leimeta" type="number" inputmode="numeric" min="1" value="${st.meta}">
        <button class="principal">Começar a ler</button></form>`;
    if (lidos.length) h += `<h3>✅ Lidos (${lidos.length})</h3>${lidos.map(x => `<div class="rotitem e-postado"><b>${esc(x.titulo)}</b><small>Terminado em ${br(x.fim)}</small></div>`).join('')}`;
    c.innerHTML = h;

    const avisar = t => { q('#leiaviso').textContent = t; q('#leiaviso').scrollIntoView({block: 'nearest'}); };
    const marcar = pag => {
      if (l && pag - l.pag > 100 && !confirm(`São ${pag - l.pag} páginas de uma vez. Confirma a página ${pag}?`)) return;
      const erro = registrar(st, pag);
      if (erro) return avisar(erro);
      const depois = porDia(st)[hoje] || {n: 0};
      salvar(l.fim ? `🎉 Você terminou ${l.titulo}!` : n < st.meta && depois.n >= st.meta ? '🎉 Meta do dia batida!' : `Marcado: ${pl(depois.n - n, 'página', 'páginas')}.`);
    };
    /** campos do formulário de livro; devolve null (e avisa) se algo não fecha */
    const campos = () => {
      const v = {meta: num('#leimeta'), titulo: q('#leititulo').value.trim(), pag: num('#leiatual') ?? 0, total: num('#leifim')};
      const inteiro = x => Number.isInteger(x) && x >= 0;
      const erro = !v.titulo ? 'Escreva o nome do livro.' : !inteiro(v.meta) || v.meta < 1 ? 'A meta precisa ser de pelo menos 1 página.'
        : !inteiro(v.pag) ? 'Confira a página atual.' : v.total !== null && (!inteiro(v.total) || v.total <= v.pag) ? 'O total precisa ser maior que a página atual.' : '';
      if (erro) { avisar(erro); return null; }
      return v;
    };
    const ao = (s, ev, fn) => { const e = q(s); if (e) e.addEventListener(ev, x => { x.preventDefault(); fn(); }); };
    ao('#leiparei', 'submit', () => marcar(num('#leipag')));
    c.querySelectorAll('[data-mais]').forEach(b => b.onclick = () => marcar(l.total ? Math.min(l.total, l.pag + Number(b.dataset.mais)) : l.pag + Number(b.dataset.mais)));
    ao('#leitotalf', 'submit', () => {
      const t = num('#leitotal');
      if (!Number.isInteger(t) || t <= l.pag) return avisar('O total precisa ser maior que a página atual.');
      l.total = t; salvar('Total salvo.');
    });
    const bd = q('#leidesfaz'); if (bd) bd.onclick = () => { desfazer(st, hoje); salvar('Registro desfeito.'); };
    ao('#leiajuste', 'submit', () => { const v = campos(); if (!v) return; st.meta = v.meta; Object.assign(l, {titulo: v.titulo, pag: v.pag, total: v.total}); salvar('Ajustes salvos.'); });
    const bt = q('#leiterminei'); if (bt) bt.onclick = () => { if (!confirm(`Terminou ${l.titulo}?`)) return; l.fim = hoje; st.atual = null; salvar(`🎉 Você terminou ${l.titulo}!`); };
    ao('#leinovo', 'submit', () => {
      const v = campos(); if (!v) return;
      const id = 'l' + Date.now();
      st.meta = v.meta; st.livros.push({id, titulo: v.titulo, pag: v.pag, total: v.total, fim: null, regs: []}); st.atual = id; salvar('Boa leitura!');
    });
  }
  return {desenhar, lembrete, contas: {padrao, iso, mais, porDia, sequencia, ritmo, previsao, registrar, desfazivel, desfazer}};
})();
if (typeof module !== 'undefined') module.exports = Leitura;
