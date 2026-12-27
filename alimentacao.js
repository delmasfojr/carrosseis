/* 💧 ALIMENTAÇÃO — copos de água e o que ele comeu em cada dia. Só registra: não julga nem conta calorias.
 * Fica neste aparelho (localStorage 'alimentacao'): {meta: ml por dia, copo: ml, dias: {'2026-12-27': {agua: ml, ref: [{id, hora, tipo, txt}]}}}
 */
const Alimentacao = (() => {
  const CHAVE = 'alimentacao', TIPOS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const litros = ml => (ml / 1000).toLocaleString('pt-BR', {maximumFractionDigits: 2}) + ' L';
  const VAZIO = {agua: 0, ref: []};

  function ler() {
    try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && s.dias) return s; } catch {}
    return {meta: 2000, copo: 250, dias: {}};
  }
  function gravar(st) { try { localStorage.setItem(CHAVE, JSON.stringify(st)); return true; } catch { alert('Não consegui salvar neste aparelho.'); return false; } }
  const doDia = (st, d) => st.dias[d] || VAZIO;
  /** soma (ou tira) copos do dia, sem deixar negativo */
  function beber(st, d, copos) { const x = doDia(st, d); st.dias[d] = {...x, agua: Math.max(0, x.agua + copos * st.copo)}; }
  function comer(st, d, tipo, txt, agora = new Date()) {
    const x = doDia(st, d);
    st.dias[d] = {...x, ref: [...x.ref, {id: +agora, hora: agora.toTimeString().slice(0, 5), tipo, txt}]};
  }
  const paraHoje = () => { const st = ler(), x = doDia(st, iso(new Date())); return {agua: x.agua, meta: st.meta, copo: st.copo, refeicoes: x.ref.length}; };
  function copoRapido() { const st = ler(); beber(st, iso(new Date()), 1); gravar(st); }
  const tipoDaHora = h => h < 10 ? TIPOS[0] : h >= 11 && h < 15 ? TIPOS[1] : h >= 18 ? TIPOS[3] : TIPOS[2];

  function desenhar(c, aviso = '') {
    const st = ler(), agora = new Date(), hoje = iso(agora), x = doDia(st, hoje), q = s => c.querySelector(s);
    const salvar = msg => { if (gravar(st)) desenhar(c, msg); };
    const antes = Object.keys(st.dias).filter(d => d < hoje && (st.dias[d].agua || st.dias[d].ref.length)).sort().reverse().slice(0, 30);
    const refs = (l, apaga) => l.map(r => `<div class="etarefa alim"><span><small>${esc(r.hora)} · ${esc(r.tipo)}</small><b>${esc(r.txt)}</b></span>${apaga ? `<button class="sec" data-tira="${r.id}" aria-label="Apagar ${esc(r.txt)}">✕</button>` : ''}</div>`).join('');
    c.innerHTML = `<div class="leicaixa"><b>💧 ${litros(x.agua)} de ${litros(st.meta)}</b><div class="ebarra"><i style="width:${Math.min(100, 100 * x.agua / st.meta)}%"></i></div>
        <div class="leirapido"><button class="sec" data-copo="-1"${x.agua ? '' : ' disabled'}>− 1 copo</button><button class="principal alimcopo" data-copo="1">+ 1 copo (${st.copo} ml)</button></div></div>
      <h3>🍽️ O que comi hoje</h3>
      ${refs(x.ref, true) || '<p class="dica">Nada anotado ainda.</p>'}
      <form id="alimform"><label for="alimtipo">Refeição</label><select id="alimtipo">${TIPOS.map(t => `<option${t === tipoDaHora(agora.getHours()) ? ' selected' : ''}>${t}</option>`).join('')}</select>
        <label for="alimtxt">O que você comeu?</label><input id="alimtxt" type="text" maxlength="300" placeholder="Ex.: arroz, feijão, frango e salada" autocomplete="off">
        <button class="principal">Anotar</button></form>
      <p id="alimaviso" role="status">${esc(aviso)}</p>
      ${antes.length ? `<details class="mais"><summary>📅 Dias anteriores</summary>${antes.map(d => `<h3>${d.split('-').reverse().slice(0, 2).join('/')} <small>💧 ${litros(st.dias[d].agua)}</small></h3>${refs(st.dias[d].ref)}`).join('')}</details>` : ''}
      <details class="mais"><summary>⚙️ Meta de água e tamanho do copo</summary><form id="alimaj">
        <label for="alimmeta">Meta por dia (ml)</label><input id="alimmeta" type="number" inputmode="numeric" min="250" step="50" value="${st.meta}">
        <label for="alimcopo">Meu copo tem (ml)</label><input id="alimcopo" type="number" inputmode="numeric" min="50" step="10" value="${st.copo}">
        <button class="principal">Salvar</button></form></details>`;
    c.querySelectorAll('[data-copo]').forEach(b => b.onclick = () => { beber(st, hoje, Number(b.dataset.copo)); salvar(''); });
    c.querySelectorAll('[data-tira]').forEach(b => b.onclick = () => { if (!confirm('Apagar esta anotação?')) return; st.dias[hoje] = {...x, ref: x.ref.filter(r => r.id !== Number(b.dataset.tira))}; salvar('Anotação apagada.'); });
    q('#alimform').onsubmit = e => { e.preventDefault(); const t = q('#alimtxt').value.trim(); if (!t) { q('#alimaviso').textContent = 'Escreva o que você comeu.'; return; } comer(st, hoje, q('#alimtipo').value, t); salvar('Anotado.'); };
    q('#alimaj').onsubmit = e => {
      e.preventDefault(); const meta = Number(q('#alimmeta').value), copo = Number(q('#alimcopo').value);
      if (!(meta >= 250) || !(copo >= 50)) return;
      Object.assign(st, {meta, copo}); salvar('Meta salva.');
    };
  }
  return {desenhar, paraHoje, copoRapido, contas: {beber, comer, iso}};
})();
