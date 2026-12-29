/* 💰 DINHEIRO (telas) — Resumo, Histórico, Gastos, Contas, Metas e Ajustes. As contas ficam no dinheiro-contas.js.
 * Fica só neste aparelho (localStorage 'dinheiro'); a cópia de segurança é o copia.js.
 */
const Dinheiro = (() => {
  const D = DinheiroContas, CHAVE = 'dinheiro', $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const rs = c => (c / 100).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
  const campo = c => c ? (c / 100).toFixed(2).replace('.', ',') : '';
  const hoje = () => D.iso(new Date()), mesHoje = () => hoje().slice(0, 7);
  const nomeMes = m => { const [a, b] = m.split('-').map(Number); return new Date(a, b - 1, 1).toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'}); };
  const curto = d => d.split('-').reverse().slice(0, 2).join('/');
  const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const VAZIO_FORM = () => ({tipo: 's', cat: '', pag: 'conta'});
  let mes = null, form = VAZIO_FORM(), editando = null, fixaAberta = null, saldoAberto = false, nMeses = 6, mesSel = null, catSel = null;

  function ler() {
    try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && Array.isArray(s.lanc)) return {...D.novo(hoje()), ...s}; } catch {}
    return D.novo(hoje());
  }
  function gravar(st) { try { localStorage.setItem(CHAVE, JSON.stringify(st)); Copia.proteger(); return true; } catch { alert('Não consegui salvar neste aparelho.'); return false; } }
  const cat = (st, id) => st.cats.find(c => c.id === id) || {icone: '📦', nome: 'Outros'};
  const opcoes = (st, sel) => st.cats.map(c => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>${esc(c.icone)} ${esc(c.nome)}</option>`).join('');
  const dica = t => `<p class="dica">${t}</p>`;
  const navMes = () => `<div class="dinmes"><button class="sec" data-mes="-1" aria-label="Mês anterior">‹</button><b>${nomeMes(mes)}</b><button class="sec" data-mes="1" aria-label="Próximo mês">›</button></div>`;
  const aviso = (c, t) => { const a = c.querySelector('.dinaviso'); a.textContent = t; a.scrollIntoView({block: 'nearest'}); };

  const selPag = v => `<label>Como paga?<select name="pag"><option value="conta">Boleto, Pix ou débito</option><option value="cartao"${v === 'cartao' ? ' selected' : ''}>Cartão de crédito (entra na fatura)</option></select></label>`;
  const avisoCartao = (st, m) => D.faltaCartao(st, m) ? '<button class="hojeitem" data-ir="dinajustes"><i>💳</i><span><b>Falta dizer os dias do cartão</b><small>Sem o dia em que fecha e o dia em que vence, não consigo somar a fatura nem avisar. Toque para preencher em Ajustes.</small></span><em aria-hidden="true">›</em></button>' : '';
  /** contas a vencer; de meses anteriores, uma linha por mês, para a lista não crescer sem fim */
  function aVencer(st, d, ate) {
    const v = D.vencendo(st, d, ate), m = d.slice(0, 7), velhas = v.filter(x => x.mes < m && x.dias < 0);
    const juntas = [...new Set(velhas.map(x => x.mes))].map(k => { const l = velhas.filter(x => x.mes === k); return {nome: l.length > 1 ? `${l.length} contas de ${nomeMes(k)}` : l[0].nome, valor: l.reduce((s, x) => s + x.valor, 0), quando: l.length > 1 ? 'Em aberto' : quando(l[0].dias), atrasada: true, mes: k}; });
    return [...juntas, ...v.filter(x => !velhas.includes(x)).map(x => ({nome: x.nome, valor: x.valor, quando: quando(x.dias), atrasada: x.dias < 0, mes: x.mes}))];
  }

  /** pagou ou recebeu agora, ou isto já estava no saldo que ele informou? Só pergunta quando há dúvida */
  const jaEstava = (st, m, x) => D.duvida(st, m, x.id, x.vence) && confirm(`${x.nome}: este valor já estava no saldo que você informou em ${curto(st.saldo.em)}?\n\nOK = já estava, não mexe no saldo.\nCancelar = aconteceu depois, mexe no saldo.`);

  /* ---------------------------------------------------------------- Saldo da conta */
  function caixaSaldo(st, h) {
    if (saldoAberto) {
      const l = D.abertas(st, hoje()), v = h.real ? h.real.saldo : null;
      return `<form novalidate id="dinsaldo" class="dincaixa"><label for="dinsaldov">Quanto tem na conta agora?</label><input id="dinsaldov" type="text" inputmode="decimal" placeholder="0,00" autocomplete="off" value="${v === null ? '' : v ? campo(Math.abs(v)) : '0'}">
        <label class="check"><input type="checkbox" id="dinneg"${v < 0 ? ' checked' : ''}><span>Está no negativo</span></label>
        <small>Some as contas do banco e o dinheiro na carteira. Não conte o que está guardado nas suas metas.</small>
        ${l.length ? `<p><b>O que disto já aconteceu?</b> Marque o que já entrou ou já saiu deste saldo.</p>${l.map(x => `<label class="check"><input type="checkbox" data-feita="${esc(`${x.mes}:${x.id}`)}"><span>${x.tipo === 'e' ? 'Recebi' : 'Paguei'} ${esc(x.nome)}${x.mes < mesHoje() ? ` de ${nomeMes(x.mes)}` : ''}: ${rs(x.valor)}</span></label>`).join('')}` : ''}
        <button class="principal">Salvar saldo</button><div class="dinacoes"><button type="button" id="dinsaldofecha">Cancelar</button></div></form>`;
    }
    if (!h.real) return '<button class="hojeitem" data-saldo><i>🏦</i><span><b>Informar o saldo da conta</b><small>Assim o que sobra ou falta num mês passa para o outro.</small></span><em aria-hidden="true">›</em></button>';
    const r = h.real, li = (nome, v, sinal) => v ? `<div><span>${nome}</span><b>${sinal} ${rs(v)}</b></div>` : '';
    return `<div class="dincaixa"><div class="dinlinha"><b>🏦 Saldo da conta</b><em>${rs(r.saldo)}</em></div><small>Pelo que você lançou desde ${curto(st.saldo.em)}. Se o banco mostrar outro valor, atualize.</small>
      <div class="dinacoes"><button data-saldo>Atualizar saldo</button></div>
      <details class="mais"><summary>Do saldo ao que está livre</summary><div class="dintab"><div><span>Saldo da conta</span><b>${rs(r.saldo)}</b></div>${li('Ainda vai entrar', r.receber, '+')}${li('Contas a pagar', r.pagar, '−')}${li('Compras no cartão', r.cartao, '−')}${li('Ainda vou guardar', r.guardar, '−')}<div class="dintotal"><span>Livre até o fim do mês</span><b>${rs(r.livre)}</b></div></div></details></div>`;
  }
  function ligarSaldo(c, st) {
    c.querySelectorAll('[data-saldo]').forEach(b => b.onclick = () => { saldoAberto = true; resumo(c, ler(), ''); $('#dinsaldov').focus(); });
    const f = $('#dinsaldo'); if (!f) return;
    $('#dinsaldofecha').onclick = () => { saldoAberto = false; resumo(c, ler(), ''); };
    f.onsubmit = e => {
      e.preventDefault(); const t = $('#dinsaldov').value.trim(), v = /^0+([.,]0*)?$/.test(t) ? 0 : D.centavos(t);
      if (v === null) return aviso(c, 'Escreva o saldo, por exemplo 1.250,00.');
      D.informarSaldo(st, $('#dinneg').checked ? -v : v, hoje(), [...f.querySelectorAll('[data-feita]:checked')].map(x => x.dataset.feita));
      if (gravar(st)) { saldoAberto = false; resumo(c, st, 'Saldo salvo.'); scrollTo(0, 0); }
    };
  }

  /* ---------------------------------------------------------------- Resumo */
  function lancador(st) {
    const s = form.tipo === 's';
    return `<form novalidate id="dinform" class="dincaixa"><div class="seg"><button type="button" data-tipo="s" class="${s ? 'on' : ''}" aria-pressed="${s}">Gastei</button><button type="button" data-tipo="e" class="${s ? '' : 'on'}" aria-pressed="${!s}">Recebi</button></div>
      <label for="dinvalor">Quanto?</label><input id="dinvalor" type="text" inputmode="decimal" placeholder="0,00" autocomplete="off">
      ${s ? `<label>Com o quê?</label><div class="chips">${st.cats.map(c => `<button type="button" class="chip${form.cat === c.id ? ' on' : ''}" data-cat="${esc(c.id)}" aria-pressed="${form.cat === c.id}">${esc(c.icone)} ${esc(c.nome)}</button>`).join('')}</div>` : ''}
      <details class="dinmais"><summary>Descrição, data${s ? ', cartão e parcelas' : ''}</summary>
        <label for="dindesc">Descrição (opcional)</label><input id="dindesc" type="text" maxlength="80" autocomplete="off">
        <label for="dindata">Data</label><input id="dindata" type="date" value="${hoje()}">
        ${s ? `<label for="dinpag">Como pagou?</label><select id="dinpag"><option value="conta">Pix, débito ou dinheiro</option><option value="cartao">Cartão de crédito</option></select>
        <label for="dinn">Em quantas vezes? (o valor acima é o total)</label><input id="dinn" type="number" inputmode="numeric" min="1" max="60" value="1">` : ''}</details>
      <button class="principal">${s ? 'Lançar gasto' : 'Lançar entrada'}</button></form>`;
  }
  function resumo(c, st, msg) {
    const d = hoje(), m = d.slice(0, 7), h = D.hoje(st, d), temRenda = h.entra > 0 || !!h.real, cats = D.categorias(st, m), eco = D.economia(st, m);
    const venc = aVencer(st, d, 7), alerta = cats.filter(x => x.nivel !== 'ok');
    const topo = !temRenda ? `<div class="rotsemana"><small>Quanto posso gastar hoje?</small><b>Falta dizer o que entra</b><small>Cadastre o seu salário e as contas fixas para o aplicativo calcular.</small><button class="principal" data-ir="dincontas">Cadastrar o que entra</button></div>`
      : h.livre < 0 ? `<div class="rotsemana dinruim"><small>Quanto posso gastar hoje?</small><b>O mês passou ${rs(-h.livre)}</b><small>É o que falta para fechar ${st.poupar ? `guardando ${rs(st.poupar)}` : 'no zero'}. Segure os gastos que puder até o dia ${D.diasNoMes(m)}.</small></div>`
      : `<div class="rotsemana"><small>Quanto posso gastar hoje?</small><b class="dingrande">${rs(Math.max(0, h.resta))}</b><small>${h.resta < 0 ? `Você passou ${rs(-h.resta)} da cota de hoje. Amanhã a conta se refaz com o que sobrou.` : h.gastoHoje ? `Você já gastou ${rs(h.gastoHoje)} hoje.` : 'Nada gasto hoje.'} Livre até o fim do mês: ${rs(h.livre)}.</small></div>`;
    c.innerHTML = `${topo}<p class="dinaviso" role="status">${esc(msg)}</p>${caixaSaldo(st, h)}${avisoCartao(st, m)}${lancador(st)}
      ${venc.length ? `<h3>Contas a vencer</h3>${venc.map(x => `<button class="hojeitem" data-irmes="${x.mes}"><i>${x.atrasada ? '⚠️' : '🧾'}</i><span><b>${esc(x.nome)} · ${rs(x.valor)}</b><small>${x.quando}</small></span><em aria-hidden="true">›</em></button>`).join('')}` : ''}
      <h3>Como está o mês</h3><div class="dincaixa dintab">
        ${h.antes ? `<div><span>${st.saldo.em.slice(0, 7) === m ? 'Acerto com o saldo' : h.antes > 0 ? 'Sobrou de antes' : 'Faltou de antes'}</span><b>${h.antes > 0 ? '+' : '−'} ${rs(Math.abs(h.antes))}</b></div>` : ''}<div><span>Entra</span><b>${rs(h.entra)}</b></div><div><span>Contas fixas</span><b>− ${rs(h.fixas)}</b></div><div><span>Outros gastos</span><b>− ${rs(h.gastos)}</b></div>
        <div><span>Guardar</span><b>− ${rs(Math.max(st.poupar, h.guardado))}</b></div>${h.daReserva ? `<div><span>Veio da reserva</span><b>+ ${rs(h.daReserva)}</b></div>` : ''}<div class="dintotal"><span>Livre</span><b>${rs(h.livre)}</b></div></div>
      <h3>Onde estou exagerando?</h3>
      ${alerta.length ? alerta.map(x => barra(x)).join('') : dica(cats.length ? 'Nenhuma categoria passou do limite ou da sua média. 👏' : 'Lance os primeiros gastos para comparar.')}
      ${cats.length ? `<details class="mais"><summary>Todas as categorias</summary>${cats.map(x => barra(x)).join('')}</details>` : ''}
      <h3>Quanto dá para economizar?</h3>${economizar(st, eco, cats)}
      <button class="hojeitem" data-ir="dinhistorico"><i>📊</i><span><b>Histórico e gráficos</b><small>Quanto entrou e saiu em cada mês, e com o quê</small></span><em aria-hidden="true">›</em></button>
      ${Copia.lembrete(st.lanc.length + st.fixas.length + st.metas.length)}`;

    ligarSaldo(c, st);
    c.querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => { const v = $('#dinvalor').value; form.tipo = b.dataset.tipo; resumo(c, ler(), ''); $('#dinvalor').value = v; });
    c.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { form.cat = b.dataset.cat; c.querySelectorAll('[data-cat]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); });
    c.querySelectorAll('[data-irmes]').forEach(b => b.onclick = () => { abrirContas(b.dataset.irmes); });
    $('#dinform').onsubmit = e => {
      e.preventDefault();
      const valor = D.centavos($('#dinvalor').value), data = $('#dindata').value, s = form.tipo === 's', n = s ? Number($('#dinn').value || 1) : 1;
      if (!valor) return aviso(c, 'Escreva o valor, por exemplo 25,90.');
      if (s && !form.cat) return aviso(c, 'Escolha com o que você gastou.');
      if (!data) return aviso(c, 'Escolha a data.');
      if (!Number.isInteger(n) || n < 1 || n > 60) return aviso(c, 'As parcelas vão de 1 a 60.');
      const novo = ler();
      D.lancar(novo, {tipo: form.tipo, valor, cat: form.cat, desc: $('#dindesc').value.trim(), data, pag: s ? $('#dinpag').value : 'conta', n});
      if (!gravar(novo)) return;
      form = VAZIO_FORM(); resumo(c, novo, `${s ? 'Gasto' : 'Entrada'} de ${rs(valor)} ${s ? 'lançado' : 'lançada'}${n > 1 ? ` em ${n} vezes` : ''}.${novo.saldo && data < novo.saldo.em ? ` É de antes do saldo que você informou em ${curto(novo.saldo.em)}, então o saldo não muda.` : ''}`);
      scrollTo(0, 0);
    };
  }
  const quando = n => n < 0 ? `Atrasada há ${pl(-n, 'dia', 'dias')}` : n === 0 ? 'Vence hoje' : n === 1 ? 'Vence amanhã' : `Vence em ${n} dias`;
  function barra(x) {
    const ref = x.limite || x.media, pct = ref ? Math.min(100, Math.round(100 * x.total / ref)) : 0;
    const txt = {passou: `Passou ${rs(x.total - x.limite)} do limite`, perto: `Perto do limite: restam ${rs(x.limite - x.total)}`, acima: `${rs(x.total - x.media)} acima da sua média`, ok: x.limite ? `Restam ${rs(x.limite - x.total)}` : x.media ? `Sua média é ${rs(x.media)}` : 'Sem limite definido'}[x.nivel];
    return `<div class="dincaixa dincat n-${x.nivel}"><div><b>${esc(x.icone)} ${esc(x.nome)}</b><span>${rs(x.total)}${x.limite ? ` de ${rs(x.limite)}` : ''}</span></div>${ref ? `<div class="ebarra"><i style="width:${pct}%"></i></div>` : ''}<small>${txt}</small></div>`;
  }
  function economizar(st, eco, cats) {
    const cortes = cats.filter(x => x.media && x.total > x.media);
    if (!eco.n) return dica(`Depois do seu primeiro mês completo de lançamentos, mostro aqui quanto costuma sobrar de verdade.${st.poupar ? ` Por enquanto, o plano é guardar <b>${rs(st.poupar)}</b> por mês.` : ' Por enquanto, defina em <b>Metas</b> quanto quer guardar por mês.'}`);
    return `<div class="dincaixa"><b>${eco.media > 0 ? `Costuma sobrar ${rs(eco.media)} por mês` : `Costuma faltar ${rs(-eco.media)} por mês`}</b><small>Média ${eco.n === 1 ? 'do último mês completo' : `dos últimos ${eco.n} meses completos`}, antes de guardar.</small>
      ${cortes.length ? `<p>Ficando na sua média, você teria economizado neste mês:</p><ul>${cortes.map(x => `<li>${esc(x.nome)}: ${rs(x.total - x.media)}</li>`).join('')}</ul>` : ''}
      ${eco.media > 0 && st.poupar > eco.media ? `<p>A sua meta de guardar ${rs(st.poupar)} está acima do que costuma sobrar.</p>` : ''}</div>`;
  }

  /* ---------------------------------------------------------------- Histórico (gráficos por mês) */
  const mesCurto = m => { const [a, b] = m.split('-').map(Number); return new Date(a, b - 1, 1).toLocaleDateString('pt-BR', {month: 'short'}).replace('.', ''); };
  const PARTE = {andamento: 'em andamento', incompleto: 'mês incompleto', '': ''};
  function historico(c, st) {
    const l = D.historico(st, mesHoje(), nMeses), i = Math.max(0, l.findIndex(x => x.mes === mesSel) + 1 || l.length) - 1, x = l[i], ant = l[i - 1] || D.historico(st, x.mes, 2).slice(0, -1)[0];
    const algo = l.some(y => y.entra || y.sai), tab = c.querySelector('#dintabela')?.open;
    const ids = o => Object.keys(o).filter(k => o[k]), dif = v => !v ? 'igual ao mês anterior' : `${rs(Math.abs(v))} a ${v > 0 ? 'mais' : 'menos'} que em ${mesCurto(ant.mes)}`;
    const cats = [...new Set([...ids(x.cats), ...ids(ant ? ant.cats : {})])].map(k => ({...cat(st, k), total: x.cats[k] || 0, antes: ant ? ant.cats[k] || 0 : 0})).sort((a, b) => b.total - a.total || b.antes - a.antes);
    const usadas = st.cats.filter(k => l.some(y => y.cats[k.id])), escolhida = usadas.find(k => k.id === catSel) || usadas.map(k => [l.reduce((s, y) => s + (y.cats[k.id] || 0), 0), k]).sort((a, b) => b[0] - a[0]).map(p => p[1])[0];
    const cheios = l.filter(y => !y.parte), rot = y => `${nomeMes(y.mes)}${y.parte ? ` (${PARTE[y.parte]})` : ''}`;
    const coluna = (y, v, t) => ({eixo: mesCurto(y.mes), titulo: `${rot(y)}: ${t}`, v: v.map(k => k / 100), fraco: !!y.parte});
    if (!algo) { c.innerHTML = dica('Ainda não há nada lançado. Lance os gastos no <b>Resumo</b> e as contas fixas em <b>Contas</b>: os gráficos aparecem aqui. Para ver meses antigos, lance com a data da época.'); return; }
    c.innerHTML = `<div class="seg">${[6, 12].map(n => `<button data-nm="${n}" class="${n === nMeses ? 'on' : ''}" aria-pressed="${n === nMeses}">${n} meses</button>`).join('')}</div>
      <div class="dincaixa" id="grafmes"><b>Entrou e saiu, em reais</b>${Graficos.barras({dados: l.map(y => coluna(y, [y.entra, y.sai], `entrou ${rs(y.entra)}, saiu ${rs(y.sai)}`)), series: [['Entrou', '#2F6FC4'], ['Saiu', '#EB6A00']], sel: i, alt: 'Entradas e saídas por mês'})}<small>Mais claro = mês incompleto ou em andamento. Toque num mês para ver com o que foi.</small></div>
      <h3 id="histmes">${nomeMes(x.mes)}${x.parte ? ` <small>${PARTE[x.parte]}</small>` : ''}</h3>
      <div class="dincaixa dintab"><div><span>Entrou</span><b>${rs(x.entra)}</b></div><div><span>Saiu</span><b>${rs(x.sai)}</b></div><div class="dintotal"><span>${x.sobra < 0 ? 'Faltou' : 'Sobrou'}</span><b>${rs(Math.abs(x.sobra))}</b></div>
        ${x.parte === 'andamento' ? '<small>Já conta as contas fixas e as parcelas do mês inteiro.</small>' : ''}</div>
      ${cats.length ? `<div class="dincaixa"><b>Para onde foi o dinheiro</b>${ant && (x.parte || ant.parte) ? '<small>Um dos dois meses não está completo, então a diferença ainda não diz muito.</small>' : ''}
        ${cats.map(k => `<div class="histcat"><div class="dinlinha"><span>${esc(k.icone)} ${esc(k.nome)}</span><em>${rs(k.total)}</em></div><div class="ebarra"><i style="width:${Math.round(100 * k.total / (cats[0].total || 1))}%"></i></div>${ant ? `<small>${dif(k.total - k.antes)}</small>` : ''}</div>`).join('')}</div>` : dica('Nenhum gasto neste mês.')}
      ${escolhida ? `<h3>Uma categoria ao longo do tempo</h3><div class="dincaixa" id="grafcat"><label for="histcat">Categoria</label><select id="histcat">${usadas.map(k => `<option value="${esc(k.id)}"${k === escolhida ? ' selected' : ''}>${esc(k.icone)} ${esc(k.nome)}</option>`).join('')}</select>
        ${Graficos.barras({dados: l.map(y => coluna(y, [y.cats[escolhida.id] || 0], rs(y.cats[escolhida.id] || 0))), series: [[escolhida.nome, '#EB6A00']], sel: i, alt: `${escolhida.nome} por mês`})}
        <small>${nomeMes(x.mes)}: ${rs(x.cats[escolhida.id] || 0)}.${cheios.length ? ` Média ${cheios.length === 1 ? 'do mês completo' : `dos ${cheios.length} meses completos`}: ${rs(Math.round(cheios.reduce((s, y) => s + (y.cats[escolhida.id] || 0), 0) / cheios.length))}.` : ''}</small></div>` : ''}
      <details class="mais" id="dintabela"${tab ? ' open' : ''}><summary>Ver os números em lista</summary>${[...l].reverse().map(y => `<div class="edia"><b>${rot(y)}</b> <span>${y.sobra < 0 ? 'faltou' : 'sobrou'} ${rs(Math.abs(y.sobra))}</span><small>Entrou ${rs(y.entra)}, saiu ${rs(y.sai)}</small></div>`).join('')}</details>`;
    c.querySelectorAll('[data-nm]').forEach(b => b.onclick = () => { nMeses = Number(b.dataset.nm); historico(c, ler()); });
    Graficos.ligar(c, k => { mesSel = l[k].mes; historico(c, ler()); });
    if (escolhida) $('#histcat').onchange = e => { catSel = e.target.value; historico(c, ler()); };
  }

  /* ---------------------------------------------------------------- Gastos (lançamentos do mês) */
  function gastos(c, st, msg) {
    const r = D.doMes(st, mes), dias = [...new Set(r.lancs.map(l => l.data))].sort().reverse();
    const item = l => `<div class="dincaixa dinlanc"><button data-abre="${esc(l.id)}" aria-expanded="${editando === l.id}"><i>${l.tipo === 'e' ? '💵' : esc(cat(st, l.cat).icone)}</i><span><b>${esc(l.desc || (l.tipo === 'e' ? 'Entrada' : cat(st, l.cat).nome))}</b><small>${l.tipo === 'e' ? 'Entrada' : esc(cat(st, l.cat).nome)}${l.pag === 'cartao' ? ' · cartão' : ''}${l.n ? ` · parcela ${l.i + 1} de ${l.n}` : ''}</small></span><em>${l.tipo === 'e' ? '+' : '−'} ${rs(l.valor)}</em></button>
      ${editando === l.id ? `<form novalidate id="dinedita">${l.grupo ? dica('Compra parcelada: a mudança vale para todas as parcelas. Para corrigir valor ou data, exclua e lance de novo.') : `<label for="edvalor">Valor</label><input id="edvalor" type="text" inputmode="decimal" value="${campo(l.valor)}"><label for="eddata">Data</label><input id="eddata" type="date" value="${esc(l.data)}">`}
        ${l.tipo === 's' ? `<label for="edcat">Categoria</label><select id="edcat">${opcoes(st, l.cat)}</select>` : ''}<label for="eddesc">Descrição</label><input id="eddesc" type="text" maxlength="80" value="${esc(l.desc)}">
        <button class="principal">Salvar</button><button type="button" class="perigo" id="edtira">${l.grupo ? 'Excluir todas as parcelas' : 'Excluir'}</button></form>` : ''}</div>`;
    c.innerHTML = `${navMes()}<div class="dincaixa dintab"><div><span>Gastos lançados</span><b>${rs(r.gastos)}</b></div><div><span>Entradas lançadas</span><b>${rs(r.lancs.filter(l => l.tipo === 'e').reduce((s, l) => s + l.valor, 0))}</b></div></div>
      <p class="dinaviso" role="status">${esc(msg)}</p>
      ${dias.map(d => `<h3>${curto(d)}</h3>${r.lancs.filter(l => l.data === d).reverse().map(item).join('')}`).join('') || dica('Nenhum lançamento neste mês. As contas fixas ficam na aba Contas.')}
      <button class="principal" data-ir="dinresumo">Lançar gasto</button>`;
    c.querySelectorAll('[data-abre]').forEach(b => b.onclick = () => { editando = editando === b.dataset.abre ? null : b.dataset.abre; gastos(c, ler(), ''); });
    const f = $('#dinedita'); if (!f) return;
    const l = st.lanc.find(x => x.id === editando), todos = l.grupo ? st.lanc.filter(x => x.grupo === l.grupo) : [l];
    f.onsubmit = e => {
      e.preventDefault();
      if (!l.grupo) { const v = D.centavos($('#edvalor').value); if (!v || !$('#eddata').value) return aviso(c, 'Confira o valor e a data.'); l.valor = v; l.data = $('#eddata').value; }
      todos.forEach(x => { x.desc = $('#eddesc').value.trim(); if (x.tipo === 's') x.cat = $('#edcat').value; });
      if (gravar(st)) { editando = null; gastos(c, st, 'Lançamento salvo.'); }
    };
    $('#edtira').onclick = () => { if (!confirm(l.grupo ? `Excluir as ${todos.length} parcelas desta compra?` : 'Excluir este lançamento?')) return; st.lanc = st.lanc.filter(x => !todos.includes(x)); if (gravar(st)) { editando = null; gastos(c, st, 'Lançamento excluído.'); } };
  }

  /* ---------------------------------------------------------------- Contas (fixas do mês e o que entra) */
  function contas(c, st, msg) {
    const lista = D.contasDoMes(st, mes), fat = D.fatura(st, mes), rendas = D.contasDoMes(st, mes, 'e');
    const boletos = lista.filter(x => !x.cartao), falta = boletos.filter(x => !x.pago).reduce((s, x) => s + x.valor, 0), d = hoje(), velhas = mes === d.slice(0, 7) ? aVencer(st, d, -1).filter(x => x.mes < mes) : [];
    const editor = x => fixaAberta !== x.id ? '' : `<form novalidate class="dineditafixa" data-id="${esc(x.id)}"><label>Nome<input name="nome" type="text" maxlength="60" value="${esc(x.nome)}"></label><label>Valor por mês<input name="valor" type="text" inputmode="decimal" value="${campo(st.fixas.find(y => y.id === x.id).valor)}"></label>
      ${x.tipo === 's' ? `<label>Vence no dia<input name="dia" type="number" inputmode="numeric" min="1" max="31" value="${x.dia}"></label><label>Categoria<select name="cat">${opcoes(st, x.cat)}</select></label>${selPag(x.pag)}` : ''}
      <small>A mudança vale de ${nomeMes(mes)} em diante.</small><button class="principal">Salvar</button><button type="button" class="perigo" data-encerra>Encerrar a partir deste mês</button></form>`;
    const linha = x => `<div class="dincaixa dinconta${x.pago && !x.cartao ? ' paga' : ''}"><div class="dinlinha">${x.cartao ? `<span><b>💳 ${esc(x.nome)}</b><small>No cartão, ${curto(x.vence)}. Você paga junto com a fatura.</small></span>` : `<label class="check"><input type="checkbox" data-paga="${esc(x.id)}"${x.pago ? ' checked' : ''}><span><b>${esc(x.nome)}</b><small>${x.pago ? 'Paga' : x.vence < d ? `Atrasada, venceu em ${curto(x.vence)}` : `Vence em ${curto(x.vence)}`}</small></span></label>`}<em>${rs(x.valor)}</em></div>
      ${x.id === '_fatura' ? `<small>${x.jaPago && !x.pago ? `Você já pagou ${rs(x.jaPago)}. Isto é o que foi comprado depois. ` : ''}Lembrete: estas compras já estão contadas no seu mês.</small>` : `<div class="dinacoes">${x.pago ? x.cartao ? `<button data-normal="${esc(x.id)}">Voltar ao valor normal</button>` : '' : `<button data-outro="${esc(x.id)}">${x.cartao ? 'Veio outro valor' : 'Paguei outro valor'}</button>`}<button data-fixa="${esc(x.id)}">Editar</button></div>${editor(x)}`}</div>`;
    c.innerHTML = `${navMes()}${velhas.map(x => `<button class="hojeitem" data-irmes="${x.mes}"><i>⚠️</i><span><b>${esc(x.nome)} · ${rs(x.valor)}</b><small>${x.quando}. Toque para ver ${nomeMes(x.mes)}</small></span><em aria-hidden="true">›</em></button>`).join('')}${avisoCartao(st, mes)}
      <p class="dinaviso" role="status">${esc(msg)}</p>
      <h3>Contas do mês ${boletos.length ? `<small>${falta ? `faltam ${rs(falta)}` : 'tudo pago ✅'}</small>` : ''}</h3>
      ${lista.map(linha).join('')}${fat ? linha(fat) : ''}${lista.length || fat ? '' : dica('Aluguel, luz, internet, escola: cadastre uma vez e a conta volta todo mês.')}
      <details class="mais"${lista.length ? '' : ' open'}><summary>Nova conta fixa</summary><form novalidate data-nova="s"><label>Nome<input name="nome" type="text" maxlength="60" autocomplete="off"></label><label>Valor por mês<input name="valor" type="text" inputmode="decimal" placeholder="0,00"></label><label>Vence no dia<input name="dia" type="number" inputmode="numeric" min="1" max="31"></label>
        <label>Categoria<select name="cat">${opcoes(st, 'moradia')}</select></label>${selPag()}<label>Faltam quantos meses? (vazio = sem fim)<input name="meses" type="number" inputmode="numeric" min="1" max="480"></label><button class="principal">Adicionar conta</button></form></details>
      <h3>O que entra todo mês</h3>
      ${rendas.map(x => `<div class="dincaixa dinconta${x.pago ? ' paga' : ''}"><div class="dinlinha"><label class="check"><input type="checkbox" data-paga="${esc(x.id)}"${x.pago ? ' checked' : ''}><span><b>${esc(x.nome)}</b><small>${x.pago ? 'Recebida' : 'Marque quando cair na conta'}</small></span></label><em>${rs(x.valor)}</em></div><div class="dinacoes">${x.pago ? '' : `<button data-outro="${esc(x.id)}">Recebi outro valor</button>`}<button data-fixa="${esc(x.id)}">Editar</button></div>${editor(x)}</div>`).join('') || dica('Salário e outras entradas certas. O que cai de vez em quando você lança em <b>Resumo → Recebi</b>.')}
      <details class="mais"${rendas.length ? '' : ' open'}><summary>Nova entrada fixa</summary><form novalidate data-nova="e"><label>Nome<input name="nome" type="text" maxlength="60" placeholder="Ex.: salário da agência" autocomplete="off"></label><label>Valor por mês<input name="valor" type="text" inputmode="decimal" placeholder="0,00"></label><button class="principal">Adicionar entrada</button></form></details>`;
    const salvar = t => { if (gravar(st)) contas(c, st, t); };
    const achar = id => id === '_fatura' ? fat : [...lista, ...rendas].find(x => x.id === id), renda = x => x.tipo === 'e';
    c.querySelectorAll('[data-irmes]').forEach(b => b.onclick = () => { mes = b.dataset.irmes; contas(c, ler(), ''); });
    c.querySelectorAll('[data-paga]').forEach(b => b.onchange = () => { const x = achar(b.dataset.paga); if (b.checked) D.pagar(st, mes, x.id, x.total || x.valor, d, jaEstava(st, mes, x)); else D.despagar(st, mes, x.id); salvar(b.checked ? `${x.nome}: ${renda(x) ? 'recebida' : 'paga'}.` : `${x.nome}: em aberto.`); });
    c.querySelectorAll('[data-outro]').forEach(b => b.onclick = () => {
      const x = achar(b.dataset.outro), t = prompt(x.cartao ? `Quanto veio de ${x.nome} neste mês?` : renda(x) ? `Quanto você recebeu de ${x.nome}?` : `Quanto você pagou em ${x.nome}?`, campo(x.valor)); if (t === null) return;
      const v = D.centavos(t); if (!v) return aviso(c, 'Não entendi o valor. Use, por exemplo, 98,40.');
      D.pagar(st, mes, x.id, v, d, !x.cartao && jaEstava(st, mes, x)); salvar(x.cartao ? `${x.nome}: ${rs(v)} neste mês.` : `${x.nome}: ${renda(x) ? 'recebida' : 'paga'}, ${rs(v)}.`);
    });
    c.querySelectorAll('[data-normal]').forEach(b => b.onclick = () => { const x = achar(b.dataset.normal); D.despagar(st, mes, x.id); salvar(`${x.nome}: valor normal de volta.`); });
    c.querySelectorAll('[data-fixa]').forEach(b => b.onclick = () => { fixaAberta = fixaAberta === b.dataset.fixa ? null : b.dataset.fixa; contas(c, ler(), ''); });
    const campos = (f, tipo) => {
      const nome = f.nome.value.trim(), valor = D.centavos(f.valor.value), dia = tipo === 's' ? Number(f.dia.value) : 1;
      const erro = !nome ? 'Escreva o nome.' : !valor ? 'Confira o valor.' : !Number.isInteger(dia) || dia < 1 || dia > 31 ? 'O dia do vencimento vai de 1 a 31.' : '';
      if (erro) { aviso(c, erro); return null; }
      return {nome, valor, dia, cat: tipo === 's' ? f.cat.value : null, pag: tipo === 's' ? f.pag.value : 'conta'};
    };
    c.querySelectorAll('[data-nova]').forEach(f => f.onsubmit = e => {
      e.preventDefault(); const tipo = f.dataset.nova, v = campos(f, tipo); if (!v) return;
      const n = tipo === 's' ? Number(f.meses.value) : 0; if (n && (!Number.isInteger(n) || n < 1)) return aviso(c, 'Confira o número de meses.');
      st.fixas.push({id: 'f' + Date.now(), tipo, ...v, desde: mes, ate: n ? D.maisMes(mes, n - 1) : null}); salvar(`${v.nome}: ${tipo === 's' ? 'conta adicionada' : 'entrada adicionada'}.`);
    });
    c.querySelectorAll('.dineditafixa').forEach(f => {
      const x = st.fixas.find(y => y.id === f.dataset.id);
      f.onsubmit = e => { e.preventDefault(); const v = campos(f, x.tipo); if (!v) return; D.mudarFixa(st, x.id, v, mes); fixaAberta = null; salvar(`${v.nome}: mudança salva.`); };
      f.querySelector('[data-encerra]').onclick = () => { if (!confirm(`Encerrar ${x.nome} a partir de ${nomeMes(mes)}? Os meses anteriores continuam como estão.`)) return; D.tirarFixa(st, x.id, mes, d); fixaAberta = null; salvar(`${x.nome}: encerrada.`); };
    });
  }

  /* ---------------------------------------------------------------- Metas */
  function metas(c, st, msg) {
    const m = mesHoje(), r = D.doMes(st, m), nec = st.metas.reduce((s, x) => s + (D.meta(x, m).porMes || 0), 0);
    c.innerHTML = `<form novalidate id="dinpoupar" class="dincaixa"><label for="dinguardar">Quanto quero guardar por mês?</label><div class="dinlado"><input id="dinguardar" type="text" inputmode="decimal" placeholder="0,00" value="${campo(st.poupar)}"><button class="sec">Salvar</button></div>
        <small>Este valor sai da conta antes do "quanto posso gastar hoje". Guardado neste mês: ${rs(r.guardado)}.${r.daReserva ? ` Tirado para gastar: ${rs(r.daReserva)}.` : ''}</small>${nec > st.poupar ? `<p>Para cumprir os prazos das metas, seriam ${rs(nec)} por mês.</p>` : ''}</form>
      <p class="dinaviso" role="status">${esc(msg)}</p>
      <h3>Minhas metas</h3>${st.metas.map(x => { const k = D.meta(x, m), pct = Math.max(0, Math.min(100, Math.floor(100 * k.tem / x.alvo)));
        return `<div class="dincaixa" data-meta="${esc(x.id)}"><div class="dinlinha"><b>${k.falta ? '🎯' : '🎉'} ${esc(x.nome)}</b><em>${pct}%</em></div><div class="ebarra"><i style="width:${pct}%"></i></div><small>${rs(k.tem)} de ${rs(x.alvo)}${k.falta ? '' : ' · meta batida!'}${k.venceu ? ` · o prazo era ${nomeMes(x.prazo)}` : k.porMes ? ` · ${rs(k.porMes)} por mês até ${nomeMes(x.prazo)}` : ''}</small>
          <div class="dinacoes"><button data-g="1">Guardei</button><button data-g="-1" data-uso>Tirei para gastar</button><button data-g="-1">Tirei sem gastar</button><button data-g="0">Excluir</button></div></div>`; }).join('') || dica('Reserva de emergência, viagem, um equipamento: crie a primeira meta.')}
      ${st.metas.length ? dica('<b>Tirei para gastar</b>: o valor entra no que você pode gastar neste mês; lance o gasto normalmente. <b>Tirei sem gastar</b>: o dinheiro volta para a conta ou vai para outra meta.') : ''}
      <details class="mais"${st.metas.length ? '' : ' open'}><summary>Nova meta</summary><form novalidate id="dinmeta"><label>Para quê?<input name="nome" type="text" maxlength="60" placeholder="Ex.: reserva de emergência" autocomplete="off"></label><label>Quanto precisa juntar?<input name="alvo" type="text" inputmode="decimal" placeholder="0,00"></label>
        <label>Quanto já tem? (opcional)<input name="inicio" type="text" inputmode="decimal" placeholder="0,00"></label><label>Até quando? (opcional)<input name="prazo" type="month" min="${m}"></label><button class="principal">Criar meta</button></form></details>`;
    const salvar = t => { if (gravar(st)) metas(c, st, t); };
    $('#dinpoupar').onsubmit = e => { e.preventDefault(); const t = $('#dinguardar').value.trim(), v = /^0*([.,]0*)?$/.test(t) ? 0 : D.centavos(t); if (v === null) return aviso(c, 'Confira o valor.'); st.poupar = v; salvar('Valor salvo.'); };
    $('#dinmeta').onsubmit = e => {
      e.preventDefault(); const f = e.target, nome = f.nome.value.trim(), alvo = D.centavos(f.alvo.value), ti = f.inicio.value.trim(), inicio = ti ? D.centavos(ti) : 0, prazo = f.prazo.value || null;
      if (!nome || !alvo || inicio === null) return aviso(c, 'Confira o nome e os valores da meta.');
      if (prazo && !/^\d{4}-(0[1-9]|1[0-2])$/.test(prazo)) return aviso(c, 'Escreva o prazo como ano e mês, por exemplo 2027-12.');
      st.metas.push({id: 'm' + Date.now(), nome, alvo, inicio, prazo, regs: []}); salvar('Meta criada.');
    };
    c.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
      const x = st.metas.find(y => y.id === b.closest('[data-meta]').dataset.meta), g = Number(b.dataset.g);
      if (!g) { if (!confirm(`Excluir a meta ${x.nome}?${D.meta(x, m).tem > 0 ? ' O dinheiro dela não volta sozinho para o saldo da conta. Se ele voltou, cancele e use antes "Tirei sem gastar".' : ''}`)) return; D.tirarMeta(st, x.id); return salvar('Meta excluída.'); }
      const t = prompt(g > 0 ? `Quanto você guardou para ${x.nome}?` : `Quanto você tirou de ${x.nome}?`); if (t === null) return;
      const v = D.centavos(t); if (!v) return aviso(c, 'Não entendi o valor. Use, por exemplo, 150,00.');
      if (g < 0 && v > D.meta(x, m).tem) return aviso(c, `Nesta meta há só ${rs(D.meta(x, m).tem)}.`);
      const uso = 'uso' in b.dataset; x.regs.push({em: hoje(), v: g * v, ...(uso ? {uso} : {})}); salvar(g > 0 ? `${rs(v)} guardados.` : uso ? `${rs(v)} retirados e liberados para gastar. Agora lance o gasto no Resumo.` : `${rs(v)} retirados.`);
    });
  }

  /* ---------------------------------------------------------------- Ajustes */
  function ajustes(c, st, msg) {
    const cats = new Map(D.categorias(st, mesHoje()).map(x => [x.id, x]));
    c.innerHTML = `<p class="dinaviso" role="status">${esc(msg)}</p><h3>Limite por categoria</h3><form novalidate id="dinlim" class="dincaixa"><small>Por mês, contando as contas fixas da categoria. Deixe vazio para não limitar. Aviso quando chegar a 80%.</small>
        ${st.cats.map(x => `<label class="dinlimite"><span>${esc(x.icone)} ${esc(x.nome)}${(cats.get(x.id) || {}).media ? `<small>média ${rs(cats.get(x.id).media)}</small>` : ''}</span><input type="text" inputmode="decimal" data-lim="${esc(x.id)}" value="${campo(st.limites[x.id])}" placeholder="sem limite"></label>`).join('')}<button class="principal">Salvar limites</button></form>
      <form novalidate id="dincat" class="dincaixa"><label for="dincatnome">Nova categoria</label><div class="dinlado"><input id="dincatnome" type="text" maxlength="24" placeholder="Ex.: Pets" autocomplete="off"><button class="sec">Adicionar</button></div></form>
      <h3>Cartão de crédito</h3><form novalidate id="dincartao" class="dincaixa"><small>Com os dois dias, o aplicativo soma a fatura e avisa o vencimento. Se você usa mais de um cartão, eles são somados como um só.</small>
        <label>A fatura fecha no dia<input name="fecha" type="number" inputmode="numeric" min="1" max="31" value="${st.cartao ? st.cartao.fecha : ''}"></label><label>E vence no dia<input name="vence" type="number" inputmode="numeric" min="1" max="31" value="${st.cartao ? st.cartao.vence : ''}"></label><button class="principal">Salvar cartão</button></form>
      <h3>Cópia de segurança</h3><div id="dincopia"></div>`;
    const salvar = t => { if (gravar(st)) { ajustes(c, st, t); scrollTo(0, 0); } };
    $('#dinlim').onsubmit = e => {
      e.preventDefault(); const novo = {};
      for (const i of c.querySelectorAll('[data-lim]')) { if (!i.value.trim()) continue; const v = D.centavos(i.value); if (!v) { i.focus(); return aviso(c, `Confira o limite de ${cat(st, i.dataset.lim).nome}.`); } novo[i.dataset.lim] = v; }
      st.limites = novo; salvar('Limites salvos.');
    };
    $('#dincat').onsubmit = e => { e.preventDefault(); const n = $('#dincatnome').value.trim(); if (!n) return aviso(c, 'Escreva o nome da categoria.'); if (st.cats.some(x => x.nome.toLowerCase() === n.toLowerCase())) return aviso(c, 'Essa categoria já existe.'); st.cats.push({id: 'c' + Date.now(), icone: '🏷️', nome: n}); salvar('Categoria criada.'); };
    $('#dincartao').onsubmit = e => {
      e.preventDefault(); const f = e.target, fecha = Number(f.fecha.value), vence = Number(f.vence.value), ok = x => Number.isInteger(x) && x >= 1 && x <= 31;
      if (!f.fecha.value && !f.vence.value) { st.cartao = null; return salvar('Cartão removido dos avisos.'); }
      if (!ok(fecha) || !ok(vence)) return aviso(c, 'Os dias vão de 1 a 31.');
      st.cartao = {fecha, vence, ...(st.cartao ? st.cartao.desde && {desde: st.cartao.desde} : {desde: hoje()})}; salvar('Cartão salvo.');
    };
    Copia.desenhar($('#dincopia'));
  }

  const TELAS = {dinresumo: resumo, dinhistorico: historico, dingastos: gastos, dincontas: contas, dinmetas: metas, dinajustes: ajustes};
  function mostrar(id) {
    const c = $(`#${id} .dincont`);
    if (!mes || id === 'dinresumo') mes = mesHoje();
    editando = fixaAberta = mesSel = null; saldoAberto = false;
    TELAS[id](c, ler(), '');
    // um ouvinte só por tela, para os botões que levam a outra aba ou a outro mês
    c.onclick = e => { const b = e.target.closest('[data-ir],[data-mes]'); if (!b) return; if (b.dataset.ir) return tela(b.dataset.ir); mes = D.maisMes(mes, Number(b.dataset.mes)); editando = fixaAberta = null; TELAS[id](c, ler(), ''); };
  }
  /** para a tela 🏠 Hoje */
  function paraHoje() {
    const st = ler(), d = hoje(), h = D.hoje(st, d);
    return {temRenda: h.entra > 0 || !!h.real, livre: h.livre, resta: h.resta, vencendo: aVencer(st, d, 3).map(x => ({...x, valor: rs(x.valor)})), texto: rs(Math.max(0, h.resta)), falta: rs(Math.abs(h.livre))};
  }
  /** para os avisos: contas em aberto até 40 dias à frente, sem valores */
  const paraAvisos = () => D.vencendo(ler(), hoje(), 40).map(x => ({nome: x.nome, vence: x.vence}));
  function lancarGasto() { form = VAZIO_FORM(); tela('dinresumo'); const i = $('#dinvalor'); i.scrollIntoView({block: 'center'}); i.focus({preventScroll: true}); }
  function abrirContas(m) { tela('dincontas'); mes = m; contas($('#dincontas .dincont'), ler(), ''); }
  return {mostrar, paraHoje, paraAvisos, lancarGasto, abrirContas};
})();
