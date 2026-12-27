/* 💼 TRABALHO — check-in diário da agência, em duas listas: campanhas da Repediu e Google Meu Negócio.
 * A checagem é manual (não há ligação com as contas). Fica neste aparelho (localStorage 'trabalho'):
 *   {empresas: [{id, nome, em: ['c', 'g']}] (em = listas de que participa; sem o campo, as duas), dias: [1..5] (dias da semana com check-in), feito: {'2026-12-28': {id: {c: hora, g: hora}}}}
 */
const Trabalho = (() => {
  const CHAVE = 'trabalho', ITENS = {c: '📣 Repediu · campanhas', g: '📍 Google Meu Negócio'}, CURTO = {c: 'Repediu', g: 'Google'}, DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function ler() {
    try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && Array.isArray(s.empresas)) return s; } catch {}
    return {empresas: [], dias: [1, 2, 3, 4, 5], feito: {}};
  }
  function gravar(st) { try { localStorage.setItem(CHAVE, JSON.stringify(st)); return true; } catch { alert('Não consegui salvar neste aparelho.'); return false; } }
  const em = e => Array.isArray(e.em) ? e.em : Object.keys(ITENS);
  const igual = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  /** texto colado: um título com Repediu ou Google (GMN) e, embaixo, uma empresa por linha → [{nome, em}] */
  function lerLista(txt) {
    const r = []; let g = null;
    for (const l of String(txt).split(/\r?\n/).map(x => x.replace(/^[\s*•\-–]+/, '').trim()).filter(Boolean)) {
      const t = igual(l).replace(/[:*\s]+$/, '');
      if (/^(repediu|campanhas)( \(\d+\))?$/.test(t)) { g = 'c'; continue; }
      if (/^(google|gmn|google meu negocio)( \(\d+\))?$/.test(t)) { g = 'g'; continue; }
      if (!g) continue;
      const nome = l.slice(0, 80), x = r.find(y => igual(y.nome) === igual(nome));
      if (!x) r.push({nome, em: [g]}); else if (!x.em.includes(g)) x.em.push(g);
    }
    return r;
  }
  /** junta a lista às empresas: a que já existe só muda de lista (o histórico fica); nenhuma é apagada */
  function juntar(st, lista, base = Date.now()) {
    let novas = 0;
    lista.forEach((n, i) => { const x = st.empresas.find(e => igual(e.nome) === igual(n.nome)); if (x) x.em = n.em; else { st.empresas.push({id: 'e' + (base + i), nome: n.nome, em: n.em}); novas++; } });
    return novas;
  }
  function alternar(st, d, id, item, agora = new Date()) {
    const dia = {...st.feito[d]}, e = {...dia[id]};
    if (e[item]) delete e[item]; else e[item] = agora.toTimeString().slice(0, 5);
    dia[id] = e; st.feito[d] = dia;
  }
  /** checagens feitas e o total, só das empresas atuais */
  function conta(st, d) {
    const dia = st.feito[d] || {};
    return {feitas: st.empresas.reduce((s, e) => s + em(e).filter(k => (dia[e.id] || {})[k]).length, 0), total: st.empresas.reduce((s, e) => s + em(e).length, 0)};
  }
  function paraHoje(agora = new Date()) { const st = ler(); return {...conta(st, iso(agora)), empresas: st.empresas.length, temHoje: st.dias.includes(agora.getDay()), dias: st.dias}; }

  function desenhar(c, aviso = '') {
    const st = ler(), agora = new Date(), hoje = iso(agora), k = conta(st, hoje), dia = st.feito[hoje] || {}, q = s => c.querySelector(s);
    const salvar = msg => { if (gravar(st)) desenhar(c, msg); };
    const abertos = [...c.querySelectorAll('details[open]')].map(x => x.id);
    const antes = Object.keys(st.feito).filter(d => d < hoje).sort().reverse().slice(0, 14);
    c.innerHTML = `${st.empresas.length ? `<div class="leicaixa"><b>${k.total && k.feitas === k.total ? '✅ Check-in de hoje completo' : `${k.feitas} de ${k.total} checagens feitas hoje`}</b><div class="ebarra"><i style="width:${k.total ? 100 * k.feitas / k.total : 0}%"></i></div>${st.dias.includes(agora.getDay()) ? '' : '<small>Hoje é dia de folga no check-in. Marque só se quiser.</small>'}</div>`
        : '<p class="dica">Cadastre as empresas que você acompanha na agência. Depois é só marcar aqui, todo dia, o que já checou.</p>'}
      ${Object.entries(ITENS).map(([i, nome]) => { const l = st.empresas.filter(e => em(e).includes(i)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')), ok = l.filter(e => (dia[e.id] || {})[i]).length;
        return l.length ? `<div class="leicaixa trablista"><b>${nome} <small>${ok} de ${l.length}</small></b>${l.map(e => { const h = (dia[e.id] || {})[i];
          return `<label class="check"><input type="checkbox" data-e="${e.id}" data-i="${i}"${h ? ' checked' : ''}> <span>${esc(e.nome)}${h ? ` <small>às ${esc(h)}</small>` : ''}</span></label>`; }).join('')}</div>` : ''; }).join('')}
      <form id="trabnova" class="leilinha"><label for="trabnome">Adicionar empresa</label><div><input id="trabnome" type="text" maxlength="80" placeholder="Nome da empresa" autocomplete="off"><button class="sec">Adicionar</button></div>
        <div class="trabem">${Object.entries(CURTO).map(([i, n]) => `<label class="check"><input type="checkbox" name="em" value="${i}" checked> <span>${n}</span></label>`).join('')}</div></form>
      <p id="trabaviso" role="status">${esc(aviso)}</p>
      ${antes.length && st.empresas.length ? `<details class="mais" id="trabantes"><summary>📅 Dias anteriores</summary>${antes.map(d => { const a = conta(st, d); return `<div class="edia"><b>${d.split('-').reverse().slice(0, 2).join('/')}</b> <span>${a.feitas} de ${a.total}</span></div>`; }).join('')}</details>` : ''}
      <details class="mais" id="trabaj"><summary>⚙️ Dias do check-in e empresas</summary><label>Em que dias você trabalha?</label>
        <div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="chip${st.dias.includes(d) ? ' on' : ''}" data-dia="${d}" aria-pressed="${st.dias.includes(d)}">${DIAS[d]}</button>`).join('')}</div>
        ${st.empresas.map(e => `<div class="eaula"><span>${esc(e.nome)}</span>${Object.entries(CURTO).map(([i, n]) => `<button class="${em(e).includes(i) ? 'trabon' : ''}" data-em="${i}" data-de="${e.id}" aria-pressed="${em(e).includes(i)}">${n}</button>`).join('')}<button data-nome="${e.id}">Renomear</button><button data-tira="${e.id}">Remover</button></div>`).join('')}</details>
      <details class="mais" id="trabcolar"${st.empresas.length ? '' : ' open'}><summary>📋 Colar a lista de empresas</summary><label for="trabtxt">Cole a lista, com os títulos Repediu e Google</label><textarea id="trabtxt" rows="6" placeholder="Repediu&#10;Empresa A&#10;Empresa B&#10;&#10;Google&#10;Empresa C"></textarea><button class="principal" id="trabjunta">Preencher empresas</button></details>`;
    abertos.forEach(id => { const x = id && q('#' + id); if (x) x.open = true; });
    c.querySelectorAll('[data-i]').forEach(b => b.onchange = () => { alternar(st, hoje, b.dataset.e, b.dataset.i); salvar(''); });
    c.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { const d = Number(b.dataset.dia); st.dias = st.dias.includes(d) ? st.dias.filter(x => x !== d) : [...st.dias, d]; salvar(''); });
    c.querySelectorAll('[data-nome]').forEach(b => b.onclick = () => { const e = st.empresas.find(x => x.id === b.dataset.nome), n = (prompt('Nome da empresa:', e.nome) || '').trim(); if (n) { e.nome = n; salvar('Nome salvo.'); } });
    c.querySelectorAll('[data-tira]').forEach(b => b.onclick = () => { const e = st.empresas.find(x => x.id === b.dataset.tira); if (!confirm(`Remover ${e.nome} do check-in?`)) return; st.empresas = st.empresas.filter(x => x !== e); salvar('Empresa removida.'); });
    c.querySelectorAll('[data-em]').forEach(b => b.onclick = () => {
      const e = st.empresas.find(x => x.id === b.dataset.de), i = b.dataset.em, l = em(e);
      if (l.includes(i) && l.length === 1) { q('#trabaviso').textContent = 'A empresa precisa ficar em pelo menos uma lista. Para tirar das duas, use Remover.'; return; }
      e.em = l.includes(i) ? l.filter(x => x !== i) : [...l, i]; salvar('');
    });
    q('#trabjunta').onclick = () => {
      const l = lerLista(q('#trabtxt').value);
      if (!l.length) { q('#trabaviso').textContent = 'Não achei empresas. A lista precisa dos títulos Repediu e Google, cada um na sua linha.'; return; }
      const novas = juntar(st, l); q('#trabcolar').open = false; salvar(`Lista preenchida: ${l.length} empresas, ${novas} novas.`);
    };
    q('#trabnova').onsubmit = ev => {
      ev.preventDefault(); const n = q('#trabnome').value.trim();
      if (!n) { q('#trabaviso').textContent = 'Escreva o nome da empresa.'; return; }
      if (st.empresas.some(e => e.nome.toLowerCase() === n.toLowerCase())) { q('#trabaviso').textContent = 'Essa empresa já está na lista.'; return; }
      const l = [...c.querySelectorAll('[name=em]:checked')].map(x => x.value);
      if (!l.length) { q('#trabaviso').textContent = 'Marque Repediu, Google ou os dois.'; return; }
      st.empresas.push({id: 'e' + Date.now(), nome: n, em: l}); salvar('Empresa adicionada.');
    };
  }
  return {desenhar, paraHoje, contas: {alternar, conta, lerLista, juntar}};
})();
