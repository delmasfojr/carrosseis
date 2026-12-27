/* 💼 TRABALHO — check-in diário da agência: em cada empresa, campanhas e Google Meu Negócio checados?
 * A checagem é manual (não há ligação com as contas). Fica neste aparelho (localStorage 'trabalho'):
 *   {empresas: [{id, nome}], dias: [1..5] (dias da semana com check-in), feito: {'2026-12-28': {id: {c: hora, g: hora}}}}
 */
const Trabalho = (() => {
  const CHAVE = 'trabalho', ITENS = {c: '📣 Campanhas', g: '📍 Google Meu Negócio'}, DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function ler() {
    try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && Array.isArray(s.empresas)) return s; } catch {}
    return {empresas: [], dias: [1, 2, 3, 4, 5], feito: {}};
  }
  function gravar(st) { try { localStorage.setItem(CHAVE, JSON.stringify(st)); return true; } catch { alert('Não consegui salvar neste aparelho.'); return false; } }
  function alternar(st, d, id, item, agora = new Date()) {
    const dia = {...st.feito[d]}, e = {...dia[id]};
    if (e[item]) delete e[item]; else e[item] = agora.toTimeString().slice(0, 5);
    dia[id] = e; st.feito[d] = dia;
  }
  /** checagens feitas e o total, só das empresas atuais */
  function conta(st, d) {
    const dia = st.feito[d] || {};
    return {feitas: st.empresas.reduce((s, e) => s + Object.keys(ITENS).filter(k => (dia[e.id] || {})[k]).length, 0), total: st.empresas.length * Object.keys(ITENS).length};
  }
  function paraHoje(agora = new Date()) { const st = ler(); return {...conta(st, iso(agora)), empresas: st.empresas.length, temHoje: st.dias.includes(agora.getDay())}; }

  function desenhar(c, aviso = '') {
    const st = ler(), agora = new Date(), hoje = iso(agora), k = conta(st, hoje), dia = st.feito[hoje] || {}, q = s => c.querySelector(s);
    const salvar = msg => { if (gravar(st)) desenhar(c, msg); };
    const abertos = [...c.querySelectorAll('details[open]')].map(x => x.id);
    const antes = Object.keys(st.feito).filter(d => d < hoje).sort().reverse().slice(0, 14);
    c.innerHTML = `${st.empresas.length ? `<div class="leicaixa"><b>${k.feitas === k.total ? '✅ Check-in de hoje completo' : `${k.feitas} de ${k.total} checagens feitas hoje`}</b><div class="ebarra"><i style="width:${100 * k.feitas / k.total}%"></i></div>${st.dias.includes(agora.getDay()) ? '' : '<small>Hoje é dia de folga no check-in. Marque só se quiser.</small>'}</div>`
        : '<p class="dica">Cadastre as empresas que você acompanha na agência. Depois é só marcar aqui, todo dia, o que já checou.</p>'}
      ${st.empresas.map(e => `<div class="leicaixa"><b>${esc(e.nome)}</b>${Object.entries(ITENS).map(([i, nome]) => { const h = (dia[e.id] || {})[i];
        return `<label class="check"><input type="checkbox" data-e="${e.id}" data-i="${i}"${h ? ' checked' : ''}> <span>${nome}${h ? ` <small>às ${esc(h)}</small>` : ''}</span></label>`; }).join('')}</div>`).join('')}
      <form id="trabnova" class="leilinha"><label for="trabnome">Adicionar empresa</label><div><input id="trabnome" type="text" maxlength="80" placeholder="Nome da empresa" autocomplete="off"><button class="sec">Adicionar</button></div></form>
      <p id="trabaviso" role="status">${esc(aviso)}</p>
      ${antes.length && st.empresas.length ? `<details class="mais" id="trabantes"><summary>📅 Dias anteriores</summary>${antes.map(d => { const a = conta(st, d); return `<div class="edia"><b>${d.split('-').reverse().slice(0, 2).join('/')}</b> <span>${a.feitas} de ${a.total}</span></div>`; }).join('')}</details>` : ''}
      <details class="mais" id="trabaj"><summary>⚙️ Dias do check-in e empresas</summary><label>Em que dias você trabalha?</label>
        <div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="chip${st.dias.includes(d) ? ' on' : ''}" data-dia="${d}" aria-pressed="${st.dias.includes(d)}">${DIAS[d]}</button>`).join('')}</div>
        ${st.empresas.map(e => `<div class="eaula"><span>${esc(e.nome)}</span><button data-nome="${e.id}">Renomear</button><button data-tira="${e.id}">Remover</button></div>`).join('')}</details>`;
    abertos.forEach(id => { const x = id && q('#' + id); if (x) x.open = true; });
    c.querySelectorAll('[data-i]').forEach(b => b.onchange = () => { alternar(st, hoje, b.dataset.e, b.dataset.i); salvar(''); });
    c.querySelectorAll('[data-dia]').forEach(b => b.onclick = () => { const d = Number(b.dataset.dia); st.dias = st.dias.includes(d) ? st.dias.filter(x => x !== d) : [...st.dias, d]; salvar(''); });
    c.querySelectorAll('[data-nome]').forEach(b => b.onclick = () => { const e = st.empresas.find(x => x.id === b.dataset.nome), n = (prompt('Nome da empresa:', e.nome) || '').trim(); if (n) { e.nome = n; salvar('Nome salvo.'); } });
    c.querySelectorAll('[data-tira]').forEach(b => b.onclick = () => { const e = st.empresas.find(x => x.id === b.dataset.tira); if (!confirm(`Remover ${e.nome} do check-in?`)) return; st.empresas = st.empresas.filter(x => x !== e); salvar('Empresa removida.'); });
    q('#trabnova').onsubmit = ev => {
      ev.preventDefault(); const n = q('#trabnome').value.trim();
      if (!n) { q('#trabaviso').textContent = 'Escreva o nome da empresa.'; return; }
      if (st.empresas.some(e => e.nome.toLowerCase() === n.toLowerCase())) { q('#trabaviso').textContent = 'Essa empresa já está na lista.'; return; }
      st.empresas.push({id: 'e' + Date.now(), nome: n}); salvar('Empresa adicionada.');
    };
  }
  return {desenhar, paraHoje, contas: {alternar, conta}};
})();
