/* 💧 ALIMENTAÇÃO — Refeições, Evolução, Água e Peso. Calorias e macronutrientes pela tabela alimentos.js. Só registra: não julga nem manda comer menos.
 * Fica neste aparelho (localStorage 'alimentacao'): {meta: ml por dia, copo: ml, dias: {'2026-12-27': {agua: ml, ref: [{id, hora, tipo, txt, kcal?, mac?: [proteína, carboidrato, gordura] em g}]}},
 *   meus: [[nome, kcal por 100 g, '', [[medida, gramas]], 0, mac por 100 g ou nada]] (cadastrados por ele), pesos: {'2026-12-27': kg}, dieta: {troca: {refeição: opção}, hamburguer: false se desligado, sexta: {'2027-01-08': opção} (dieta.js), semanas e metas (acompanha.js)}}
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
  function comer(st, d, tipo, txt, agora = new Date(), kcal = null, mac = null) {
    const x = doDia(st, d);
    st.dias[d] = {...x, ref: [...x.ref, {id: +agora, hora: agora.toTimeString().slice(0, 5), tipo, txt, ...(kcal === null ? {} : {kcal}), ...(mac ? {mac} : {})}]};
  }
  const igual = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-–]/g, ' ').trim().toLowerCase();
  const num = (n, casas = 0) => n.toLocaleString('pt-BR', {maximumFractionDigits: casas});
  /** número digitado com vírgula ou ponto; NaN se não for número */
  const lerNum = t => /^\s*\d+([.,]\d+)?\s*$/.test(t) ? Number(String(t).replace(',', '.')) : NaN;
  const calorias = (kcal100, gramas) => Math.round(kcal100 * gramas / 100);
  const MACROS = [['Proteína', '#2F6FC4'], ['Carboidrato', '#EB6A00'], ['Gordura', '#1B9E77']];
  const r1 = n => Math.round(n * 10) / 10;
  const macros = (mac100, gramas) => mac100 ? mac100.map(x => r1(x * gramas / 100)) : null;
  /** macros de uma anotação. As antigas não têm: refaz pelo texto ("Arroz branco, 4 × colher de sopa cheia"), só se as calorias também baterem */
  function macDe(r, meus = []) {
    if (r.mac) return r.mac;
    const v = r.txt.lastIndexOf(', '); if (typeof r.kcal !== 'number' || v < 0) return null;
    const nome = r.txt.slice(0, v), qt = r.txt.slice(v + 2), n = Number((qt.match(/^[\d.,]+/) || [''])[0].replace(/\./g, '').replace(',', '.'));
    for (const a of [...meus, ...ALIMENTOS]) {
      if (a[0] !== nome || !a[5]) continue;
      const m = a[3].find(x => qt.endsWith(` × ${x[0]}`)), g = m ? n * m[1] : / g ou ml$/.test(qt) ? n : 0;
      if (g > 0 && Math.abs(calorias(a[1], g) - r.kcal) <= 1) return macros(a[5], g);
    }
    return null;
  }
  /** antes de trocar ou excluir um alimento dele, grava nas anotações os macros que ainda dependiam da lista */
  function fixarMacros(st) { for (const d of Object.values(st.dias)) d.ref = d.ref.map(r => { const mac = macDe(r, st.meus); return mac ? {...r, mac} : r; }); }
  /** gramas somadas de cada macro e quantas anotações ficaram sem eles */
  function somaMac(ref, meus) {
    const l = ref.map(r => macDe(r, meus)), ok = l.filter(Boolean);
    return {mac: [0, 1, 2].map(k => r1(ok.reduce((s, m) => s + m[k], 0))), com: ok.length, sem: l.length - ok.length};
  }
  /** os últimos n dias, do mais antigo até hoje; dia sem anotação fica com tem = false */
  function periodo(st, hoje, n) {
    const [a, m, d] = hoje.split('-').map(Number);
    return Array.from({length: n}, (_, i) => { const dia = iso(new Date(a, m - 1, d - n + 1 + i)), ref = doDia(st, dia).ref; return {dia, tem: ref.length > 0, ...soma(ref), ...(({mac, com, sem}) => ({mac, com, semMac: sem}))(somaMac(ref, st.meus))}; });
  }
  /** média por dia anotado; hoje ainda não acabou, então só entra se for o único dia. Dia sem calorias (ou sem macros) não puxa a média para baixo */
  function medias(l, hoje) {
    const antes = l.filter(x => x.tem && x.dia !== hoje), v = antes.length ? antes : l.filter(x => x.tem), med = (x, f) => x.length ? x.reduce((s, y) => s + f(y), 0) / x.length : null;
    const ck = v.filter(x => x.kcal), cm = v.filter(x => x.com);
    return {dias: v.length, kcal: med(ck, x => x.kcal), mac: cm.length ? [0, 1, 2].map(k => med(cm, x => x.mac[k])) : null};
  }
  /** alimentos que têm todas as palavras digitadas; primeiro os que começam com o texto; os dele vêm antes */
  function buscar(txt, meus = [], max = 8) {
    const q = igual(txt), ps = q.split(/\s+/).filter(Boolean); if (!ps.length) return [];
    const nota = a => { const n = igual(a[0]); return n === q ? 0 : n.startsWith(q) ? 1 : n.split(' ').some(p => p.startsWith(ps[0])) ? 2 : 3; };
    return [...meus, ...ALIMENTOS].filter(a => { const n = (igual(a[0]) + ' ' + igual(a[2])).split(/[\s,]+/); return ps.every(p => n.some(x => x.startsWith(p))); })
      .map((a, i) => [nota(a), i, a]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).slice(0, max).map(x => x[2]);
  }
  /** calorias somadas e quantas anotações ficaram sem o número */
  const soma = ref => ({kcal: ref.reduce((s, r) => s + (r.kcal || 0), 0), sem: ref.filter(r => typeof r.kcal !== 'number').length});
  /** [[dia, kg]] do mais antigo para o mais novo */
  const pesos = st => Object.entries(st.pesos || {}).sort((a, b) => a[0] < b[0] ? -1 : 1);
  function grafico(l) {
    if (l.length < 2) return '';
    const L = 300, A = 90, t = l.map(x => Date.parse(x[0] + 'T12:00')), v = l.map(x => x[1]), a = Math.min(...v), b = Math.max(...v), folga = Math.max(1 - (b - a), 0) / 2, X = i => 8 + (L - 16) * (t[i] - t[0]) / (t[t.length - 1] - t[0]), Y = k => A - 10 - (A - 20) * (k - a + folga) / (b - a + 2 * folga);
    return `<svg class="pesograf" viewBox="0 0 ${L} ${A}" role="img" aria-label="Peso de ${num(v[0], 1)} a ${num(v[v.length - 1], 1)} kg"><polyline points="${l.map((x, i) => `${X(i).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(' ')}"/>${l.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x[1]).toFixed(1)}" r="3.5"/>`).join('')}</svg>`;
  }
  const paraHoje = () => { const st = ler(), x = doDia(st, iso(new Date())); return {agua: x.agua, meta: st.meta, copo: st.copo, refeicoes: x.ref.length}; };
  function copoRapido() { const st = ler(); beber(st, iso(new Date()), 1); gravar(st); }
  const tipoDaHora = h => h < 10 ? TIPOS[0] : h >= 11 && h < 15 ? TIPOS[1] : h >= 18 ? TIPOS[3] : TIPOS[2];

  const br = d => d.split('-').reverse().slice(0, 2).join('/');
  const linhaMac = m => `P\u00a0${num(m[0], 1)}\u00a0g · C\u00a0${num(m[1], 1)}\u00a0g · G\u00a0${num(m[2], 1)}\u00a0g`;
  const quadroMac = m => `<div class="macros">${MACROS.map(([n, cor], k) => `<div><span><i style="background:${cor}"></i>${n}</span><b>${num(m[k], 1)} g</b></div>`).join('')}</div>`;
  const semMacros = n => n ? `<small>${n} ${n === 1 ? 'anotação sem macros fica' : 'anotações sem macros ficam'} fora desta soma.</small>` : '';
  const linhas = (l, meus, apaga) => l.map(r => { const m = macDe(r, meus); return `<div class="etarefa alim"><span><small>${esc(r.hora)} · ${esc(r.tipo)}</small><b>${esc(r.txt)}</b>${m ? `<small>${linhaMac(m)}</small>` : ''}</span>${typeof r.kcal === 'number' ? `<span class="kcal">${num(r.kcal)} kcal</span>` : ''}${apaga ? `<button class="sec" data-tira="${r.id}" aria-label="Apagar ${esc(r.txt)}">✕</button>` : ''}</div>`; }).join('');
  const abertos = c => [...c.querySelectorAll('details[open]')].map(x => x.id);
  const reabrir = (c, ids) => ids.forEach(id => { const y = id && c.querySelector('#' + id); if (y) y.open = true; });
  const estado = () => { const st = ler(); st.meus = st.meus || []; st.pesos = st.pesos || {}; return st; };

  /* ---------------------------------------------------------------- Refeições */
  let tipoSel = null, sel = null;  // refeição escolhida e o que o botão principal faz agora
  function refeicoes(c, aviso = '', foco = '') {
    const st = estado(), agora = new Date(), hoje = iso(agora), x = doDia(st, hoje), q = s => c.querySelector(s), ab = abertos(c);
    const salvar = (msg, foco) => { if (gravar(st)) refeicoes(c, msg, foco); };
    const tot = soma(x.ref), mac = somaMac(x.ref, st.meus); sel = null;
    c.innerHTML = `${x.ref.length ? `<div class="leicaixa"><b>🔥 ${num(tot.kcal)} kcal hoje</b><small>${TIPOS.map(t => [t, soma(x.ref.filter(r => r.tipo === t)).kcal]).filter(p => p[1]).map(p => `${p[0]}: ${num(p[1])}`).join(' · ')}${tot.sem ? `${tot.kcal ? ' · ' : ''}${tot.sem} ${tot.sem === 1 ? 'anotação sem calorias fica' : 'anotações sem calorias ficam'} fora da soma` : ''}</small>${mac.com ? quadroMac(mac.mac) : ''}${semMacros(mac.sem)}</div>` : ''}
      <form id="alimform"><label for="alimtipo">Refeição</label><select id="alimtipo">${TIPOS.map(t => `<option${t === (tipoSel || tipoDaHora(agora.getHours())) ? ' selected' : ''}>${t}</option>`).join('')}</select>
        <label for="alimtxt">O que você comeu? Um alimento por vez</label><input id="alimtxt" type="text" maxlength="300" placeholder="Ex.: arroz" autocomplete="off">
        <div id="alimachados"></div></form>
      <p id="alimaviso" role="status">${esc(aviso)}</p>
      <h3>🍽️ O que comi hoje</h3>
      ${linhas(x.ref, st.meus, true) || '<p class="dica">Nada anotado ainda.</p>'}
      ${st.meus.length ? `<details class="mais" id="alimmeus"><summary>🍎 Alimentos que eu cadastrei</summary>${st.meus.map((a, i) => `<div class="eaula"><span>${esc(a[0])} <small>${num(calorias(a[1], a[3][0][1]))} kcal${a[5] ? ` · ${linhaMac(macros(a[5], a[3][0][1]))}` : ' · sem macros'} em ${num(a[3][0][1], 1)} g ou ml</small></span><button data-meu="${i}" aria-label="Excluir ${esc(a[0])}">✕</button></div>`).join('')}</details>` : ''}
      <p class="dica">P = proteína, C = carboidrato, G = gordura. Os números são uma estimativa: usam a Tabela TACO, da Unicamp, e medidas caseiras médias. Os itens com ≈ não estão na TACO e são aproximados.</p>`;
    reabrir(c, ab); if (foco) q(foco)?.focus({preventScroll: true});
    c.querySelectorAll('[data-tira]').forEach(b => b.onclick = () => { if (!confirm('Apagar esta anotação?')) return; st.dias[hoje] = {...x, ref: x.ref.filter(r => r.id !== Number(b.dataset.tira))}; salvar('Anotação apagada.'); });
    c.querySelectorAll('[data-meu]').forEach(b => b.onclick = () => { if (!confirm('Excluir este alimento da sua lista? O que já foi anotado continua.')) return; fixarMacros(st); st.meus.splice(b.dataset.meu, 1); salvar(''); });
    /* alimentos: digitar → tocar no certo → medida e quantidade → adicionar */
    const avisar = t => { q('#alimaviso').textContent = t; }, achados = q('#alimachados'), txt = q('#alimtxt');
    const anotar = (t, kcal, mac = null) => { tipoSel = q('#alimtipo').value; comer(st, hoje, tipoSel, t, new Date(), kcal, mac); salvar(kcal === null ? 'Anotado, sem calorias.' : `Anotado: ${num(kcal)} kcal.`, '#alimtxt'); };
    function lista() {
      sel = null; const t = txt.value.trim(); if (!t) { achados.innerHTML = ''; return; }
      const l = buscar(t, st.meus);
      achados.innerHTML = `${l.map((a, i) => `<button type="button" class="alimitem" data-a="${i}"><b>${esc(a[0])}</b><small>${a[4] ? '≈ ' : ''}${num(calorias(a[1], a[3][0][1]))} kcal · 1 ${esc(a[3][0][0])}</small></button>`).join('')}
        ${l.length ? '' : '<p class="dica">Não achei esse alimento. Tente um nome mais simples ou cadastre com os números do rótulo.</p>'}
        <div class="leirapido"><button type="button" class="sec" id="alimnovo">＋ Cadastrar pelo rótulo</button><button type="button" class="sec" id="alimsem">Anotar sem calorias</button></div>`;
      achados.querySelectorAll('[data-a]').forEach(b => b.onclick = () => medir(l[b.dataset.a]));
      q('#alimsem').onclick = () => anotar(t, null); q('#alimnovo').onclick = () => cadastrar(t);
    }
    function medir(a) {
      const med = [...a[3], ['gramas ou ml', 1]];
      achados.innerHTML = `<div class="leicaixa"><b>${esc(a[0])}</b><small>${a[4] ? '≈ ' : ''}${num(a[1])} kcal em 100 g${a[4] ? ' (aproximado)' : ''}</small>
        <div class="alimmed"><div><label for="alimqtd">Quantidade</label><input id="alimqtd" type="text" inputmode="decimal" maxlength="6" value="1"></div><div><label for="alimmedida">Medida</label><select id="alimmedida">${med.map((m, i) => `<option value="${i}">${esc(m[0])}${m[1] === 1 ? '' : ` (${num(m[1], 1)} g)`}</option>`).join('')}</select></div></div>
        <div aria-live="polite"><p class="alimtotal" id="alimtotal"></p><small id="alimtotmac"></small></div><button class="principal">Adicionar</button><button type="button" class="sec" id="alimvolta">← Outro alimento</button></div>`;
      const conta = () => {
        const n = lerNum(q('#alimqtd').value), m = med[q('#alimmedida').value], g = n * m[1], ok = g > 0 && g <= 5000;
        q('#alimtotal').textContent = ok ? `${a[4] ? '≈ ' : ''}${num(calorias(a[1], g))} kcal${m[1] === 1 ? '' : ` · ${num(g, 1)} g`}` : 'Confira a quantidade.';
        q('#alimtotmac').textContent = !ok ? '' : a[5] ? linhaMac(macros(a[5], g)) : 'Sem macros: este alimento foi cadastrado só com as calorias.';
        return ok ? {n, m, g} : null;
      };
      q('#alimqtd').oninput = conta; q('#alimmedida').onchange = () => { const m = med[q('#alimmedida').value]; q('#alimqtd').value = m[1] === 1 ? 100 : 1; conta(); };
      q('#alimvolta').onclick = () => { txt.value = ''; lista(); txt.focus(); };
      sel = () => { const r = conta(); if (!r) return; anotar(r.m[1] === 1 ? `${a[0]}, ${num(r.g, 1)} g ou ml` : `${a[0]}, ${num(r.n, 2)} × ${r.m[0]}`, calorias(a[1], r.g), macros(a[5], r.g)); };
      conta(); q('#alimqtd').select();
    }
    function cadastrar(nome) {
      const campo = (id, t, ex) => `<div><label for="${id}">${t}</label><input id="${id}" type="text" inputmode="decimal" maxlength="6" placeholder="${ex}"></div>`;
      achados.innerHTML = `<div class="leicaixa"><b>Cadastrar pelo rótulo</b><label for="alnome">Nome</label><input id="alnome" type="text" maxlength="60" value="${esc(nome.slice(0, 60))}">${campo('alg', 'Porção do rótulo (g ou ml)', 'Ex.: 30')}${campo('alk', 'Calorias (kcal) nessa porção', 'Ex.: 120')}
        <p class="dica">Macros da porção, em gramas (opcional)</p><div class="alimtres">${campo('alp', 'Proteína', '0')}${campo('alc', 'Carboidrato', '0')}${campo('algo', 'Gordura', '0')}</div><button class="principal">Salvar alimento</button></div>`;
      sel = () => {
        const n = q('#alnome').value.trim(), g = lerNum(q('#alg').value), k = lerNum(q('#alk').value), ms = ['#alp', '#alc', '#algo'].map(s => q(s).value.trim()), tem = ms.some(Boolean), mac = ms.map(lerNum);
        if (!n) return avisar('Escreva o nome do alimento.');
        if (!(g > 0 && g <= 2000) || !(k >= 0) || k / g > 9.5) return avisar('Confira os números do rótulo: a porção em gramas e as calorias (kcal, não kJ).');
        if (tem && mac.some(isNaN)) return avisar('Preencha os três macros (use 0 se não tiver) ou deixe os três em branco.');
        if (tem && mac[0] + mac[1] + mac[2] > g * 1.1) return avisar('Confira os macros: juntos, eles pesam mais do que a porção.');
        const novo = [n, 100 * k / g, '', [['porção do rótulo', g]], 0, ...(tem ? [mac.map(x => 100 * x / g)] : [])]; fixarMacros(st); st.meus = [novo, ...st.meus.filter(a => igual(a[0]) !== igual(n))];
        if (gravar(st)) { avisar('Alimento cadastrado. Agora diga quanto você comeu.'); medir(novo); }
      };
      q('#alg').focus();
    }
    txt.oninput = () => { avisar(''); lista(); };
    q('#alimtipo').onchange = () => { tipoSel = q('#alimtipo').value; };
    q('#alimform').onsubmit = e => { e.preventDefault(); if (sel) return sel(); if (!txt.value.trim()) return avisar('Escreva o que você comeu.'); avisar('Toque no alimento da lista para calcular as calorias.'); };
  }

  /* ---------------------------------------------------------------- Evolução */
  let nDias = 7, diaSel = null;
  function evolucao(c) {
    const st = estado(), hoje = iso(new Date()), l = periodo(st, hoje, nDias), md = medias(l, hoje), ab = abertos(c), i = l.findIndex(x => x.dia === diaSel);
    const antes = Object.keys(st.dias).filter(d => d < hoje && (st.dias[d].agua || st.dias[d].ref.length)).sort().reverse().slice(0, 60);
    const eixo = (x, k) => nDias === 7 ? br(x.dia) : (nDias - 1 - k) % 7 === 0 ? br(x.dia) : '';
    const ler1 = x => `${br(x.dia)}: ${x.tem ? `${num(x.kcal)} kcal${x.com ? `, ${linhaMac(x.mac)}` : ''}` : 'nada anotado'}`;
    const dados = f => l.map((x, k) => ({eixo: eixo(x, k), titulo: ler1(x), v: f(x), fraco: x.dia === hoje})), d = l[i];
    c.innerHTML = `<div class="seg">${[7, 30].map(n => `<button data-n="${n}" class="${n === nDias ? 'on' : ''}" aria-pressed="${n === nDias}">${n} dias</button>`).join('')}</div>
      ${md.dias ? `<div class="leicaixa"><b>${md.kcal === null ? 'Sem calorias neste período' : `Média de ${num(md.kcal)} kcal por dia`}</b><small>${md.dias === 1 ? '1 dia anotado' : `${md.dias} dias anotados`}${l.some(x => x.tem && x.dia !== hoje) ? '. Hoje fica fora da média, porque ainda não acabou.' : '.'}</small>${md.mac ? quadroMac(md.mac) : ''}</div>
      <div class="leicaixa"><b>Calorias por dia</b>${Graficos.barras({dados: dados(x => [x.kcal]), series: [['Calorias', '#2F6FC4']], sel: i, alt: 'Calorias por dia'})}</div>
      <div class="leicaixa"><b>Macronutrientes por dia, em gramas</b>${Graficos.barras({dados: dados(x => x.mac), series: MACROS, pilha: true, sel: i, alt: 'Macronutrientes por dia'})}</div>
      <p id="evodia" role="status">${d ? `<b>${br(d.dia)}</b> ${d.tem ? `${num(d.kcal)} kcal${d.com ? ` · ${linhaMac(d.mac)}` : ''}${d.semMac ? ` · ${d.semMac} sem macros` : ''}` : 'nada anotado'}` : 'Toque num dia do gráfico para ver os números.'}</p>` : `<p class="dica">Nada anotado nos últimos ${nDias} dias. Anote na aba Refeições e os gráficos aparecem aqui.</p>`}
      ${antes.length ? `<details class="mais" id="alimantes"><summary>📅 Dias anteriores</summary>${antes.map(k => { const ref = st.dias[k].ref, s = soma(ref), m = somaMac(ref, st.meus); return `<h3>${br(k)} <small>💧 ${litros(st.dias[k].agua)}${s.kcal ? ` · 🔥 ${num(s.kcal)} kcal` : ''}${m.com ? ` · ${linhaMac(m.mac)}` : ''}</small></h3>${linhas(ref, st.meus)}`; }).join('')}</details>` : ''}`;
    reabrir(c, ab);
    c.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { nDias = Number(b.dataset.n); diaSel = null; evolucao(c); });
    Graficos.ligar(c, k => { diaSel = l[k].dia; evolucao(c); });
  }

  /* ---------------------------------------------------------------- Água */
  function agua(c, aviso = '') {
    const st = estado(), hoje = iso(new Date()), x = doDia(st, hoje), q = s => c.querySelector(s), ab = abertos(c), salvar = msg => { if (gravar(st)) agua(c, msg); };
    c.innerHTML = `<div class="leicaixa"><b>💧 ${litros(x.agua)} de ${litros(st.meta)}</b><div class="ebarra"><i style="width:${Math.min(100, 100 * x.agua / st.meta)}%"></i></div>
        <div class="leirapido"><button class="sec" data-copo="-1"${x.agua ? '' : ' disabled'}>− 1 copo</button><button class="principal alimcopo" data-copo="1">+ 1 copo (${st.copo} ml)</button></div></div>
      <p id="aguaaviso" role="status">${esc(aviso)}</p>
      <details class="mais" id="alimcfg"><summary>⚙️ Meta de água e tamanho do copo</summary><form id="alimaj">
        <label for="alimmeta">Meta por dia (ml)</label><input id="alimmeta" type="number" inputmode="numeric" min="250" step="50" value="${st.meta}">
        <label for="alimcopo">Meu copo tem (ml)</label><input id="alimcopo" type="number" inputmode="numeric" min="50" step="10" value="${st.copo}">
        <button class="principal">Salvar</button></form></details>`;
    reabrir(c, ab);
    c.querySelectorAll('[data-copo]').forEach(b => b.onclick = () => { beber(st, hoje, Number(b.dataset.copo)); salvar(''); });
    q('#alimaj').onsubmit = e => {
      e.preventDefault(); const meta = Number(q('#alimmeta').value), copo = Number(q('#alimcopo').value);
      if (!(meta >= 250) || !(copo >= 50)) return;
      Object.assign(st, {meta, copo}); salvar('Meta salva.');
    };
  }

  /* ---------------------------------------------------------------- Peso */
  function peso(c, aviso = '') {
    const st = estado(), hoje = iso(new Date()), q = s => c.querySelector(s), ab = abertos(c), ps = pesos(st), ult = ps[ps.length - 1], ant = ps[ps.length - 2];
    const dif = k => Math.abs(k) < 0.05 ? 'igual' : `${k > 0 ? '+' : '−'}${num(Math.abs(k), 1)} kg`;
    c.innerHTML = `<div class="leicaixa">${ult ? `<b>${num(ult[1], 1)} kg <small>em ${br(ult[0])}</small></b>${ant ? `<small>Desde ${br(ant[0])}: ${dif(ult[1] - ant[1])}${ps.length > 2 ? ` · desde o começo (${br(ps[0][0])}): ${dif(ult[1] - ps[0][1])}` : ''}</small>` : ''}${grafico(ps.slice(-60))}` : '<small>Anote quando se pesar. A partir da segunda vez, aparece a evolução.</small>'}
        <form id="pesoform" novalidate><label for="pesokg">${st.pesos[hoje] ? 'Corrigir o peso de hoje (kg)' : 'Peso de hoje (kg)'}</label><div class="pesolinha"><input id="pesokg" type="text" inputmode="decimal" maxlength="6" placeholder="Ex.: 80,5" autocomplete="off"><button class="principal">Salvar peso</button></div></form><p id="pesoaviso" role="status">${esc(aviso)}</p></div>
      ${ps.length ? `<details class="mais" id="pesohist"><summary>📈 Histórico do peso</summary>${[...ps].reverse().map(p => `<div class="eaula"><span>${p[0].split('-').reverse().join('/')} · <b>${num(p[1], 1)} kg</b></span><button data-peso="${p[0]}" aria-label="Apagar o peso de ${br(p[0])}">✕</button></div>`).join('')}</details>` : ''}`;
    reabrir(c, ab);
    q('#pesoform').onsubmit = e => {
      e.preventDefault(); const kg = lerNum(q('#pesokg').value);
      if (!(kg >= 20 && kg <= 400)) { q('#pesoaviso').textContent = 'Confira o peso, em quilos. Exemplo: 80,5'; return; }
      st.pesos[hoje] = Math.round(kg * 10) / 10; if (gravar(st)) peso(c, 'Peso salvo.');
    };
    c.querySelectorAll('[data-peso]').forEach(b => b.onclick = () => { if (!confirm('Apagar este peso?')) return; delete st.pesos[b.dataset.peso]; if (gravar(st)) peso(c); });
  }

  const TELAS = {alimentacao: refeicoes, alimevolucao: evolucao, alimagua: agua, alimpeso: peso, alimdieta: c => Dieta.desenhar(c)};
  function mostrar(id) { diaSel = null; TELAS[id](document.querySelector(`#${id} .alimcont`)); }
  return {mostrar, estado, gravar, quadroMac, paraHoje, copoRapido, contas: {beber, comer, iso, buscar, calorias, soma, pesos, lerNum, macros, macDe, somaMac, periodo, medias, fixarMacros}};
})();
