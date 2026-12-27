/* 💰 DINHEIRO (contas, sem tela) — tudo em centavos inteiros, para não perder dinheiro em arredondamento.
 * st = {desde: '2026-12-27' (1º dia de uso), poupar: centavos por mês, limites: {cat: centavos}, cats: [{id, icone, nome}],
 *   cartao: {fecha: dia, vence: dia} | null,
 *   lanc:  [{id, tipo: 's' saída | 'e' entrada, valor, cat, desc, data, pag: 'conta' | 'cartao', grupo?, i?, n?, orig?}],  // parcela i de n
 *   fixas: [{id, tipo: 's' | 'e', nome, valor, dia, cat, desde: '2026-12', ate: '2027-05' | null}],
 *   pagas: {'2026-12': {idDaConta: {valor, em}, _fatura: {valor, em}}},
 *   metas: [{id, nome, alvo, inicio, prazo: '2027-12' | null, regs: [{em, v}]}]}
 * Cada parcela pesa no mês dela. A fatura do cartão é só um lembrete: as compras já foram contadas nos gastos.
 */
const DinheiroContas = (() => {
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const maisMes = (m, n) => { const [a, b] = m.split('-').map(Number), t = a * 12 + b - 1 + n; return `${Math.floor(t / 12)}-${p2(t % 12 + 1)}`; };
  const entreMeses = (a, b) => { const [x, y] = a.split('-').map(Number), [z, w] = b.split('-').map(Number); return (z - x) * 12 + w - y; };
  const diasNoMes = m => { const [a, b] = m.split('-').map(Number); return new Date(a, b, 0).getDate(); };
  const noDia = (m, dia) => `${m}-${p2(Math.min(dia, diasNoMes(m)))}`;  // dia 31 em mês curto vira o último dia
  const entreDias = (a, b) => { const f = s => { const [x, y, z] = s.split('-').map(Number); return Date.UTC(x, y - 1, z); }; return Math.round((f(b) - f(a)) / 864e5); };
  const soma = (l, f = x => x.valor) => l.reduce((s, x) => s + f(x), 0);

  /** "1.234,56", "12,5", "12.50", "R$ 30" → centavos; null se não for um valor positivo */
  function centavos(txt) {
    let t = String(txt).replace(/R\$|\s/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d+([.,]\d{1,2})?$/.test(t)) t = t.replace(',', '.');
    else return null;
    const c = Math.round(Number(t) * 100);
    return c > 0 && c < 1e11 ? c : null;
  }

  const CATS = [['mercado', '🛒', 'Mercado'], ['comer', '🍔', 'Comer fora'], ['moradia', '🏠', 'Moradia'], ['transporte', '🚗', 'Transporte'], ['saude', '💊', 'Saúde'],
    ['estudos', '📚', 'Estudos'], ['lazer', '🎉', 'Lazer'], ['compras', '🛍️', 'Compras'], ['assinaturas', '📺', 'Assinaturas'], ['trabalho', '💼', 'Trabalho'], ['outros', '📦', 'Outros']];
  const novo = hoje => ({desde: hoje, poupar: 0, limites: {}, cats: CATS.map(([id, icone, nome]) => ({id, icone, nome})), cartao: null, lanc: [], fixas: [], pagas: {}, metas: []});

  /** lança uma saída ou entrada; em n parcelas, o total é dividido sem perder centavo (a sobra vai na primeira) */
  function lancar(st, {tipo = 's', valor, cat = 'outros', desc = '', data, pag = 'conta', n = 1}, id = 'l' + Date.now()) {
    if (tipo === 'e' || n <= 1) { st.lanc.push({id, tipo, valor, cat: tipo === 'e' ? null : cat, desc, data, pag: tipo === 'e' ? 'conta' : pag}); return; }
    const base = Math.floor(valor / n), dia = Number(data.slice(8));
    for (let i = 0; i < n; i++) st.lanc.push({id: `${id}-${i}`, tipo, valor: i ? base : valor - base * (n - 1), cat, desc, pag, data: noDia(maisMes(data.slice(0, 7), i), dia), grupo: id, i, n, orig: data});
  }

  const vale = (c, m) => c.desde <= m && (!c.ate || c.ate >= m);
  /** contas fixas de um mês, com o valor pago de verdade quando já foi paga */
  const contasDoMes = (st, m) => st.fixas.filter(c => c.tipo === 's' && vale(c, m)).map(c => { const p = (st.pagas[m] || {})[c.id]; return {...c, valor: p ? p.valor : c.valor, pago: !!p, vence: noDia(m, c.dia)}; }).sort((a, b) => a.vence.localeCompare(b.vence));
  function doMes(st, m) {
    const lancs = st.lanc.filter(l => l.data.slice(0, 7) === m), contas = contasDoMes(st, m);
    const entra = soma(st.fixas.filter(c => c.tipo === 'e' && vale(c, m))) + soma(lancs.filter(l => l.tipo === 'e'));
    const gastos = soma(lancs.filter(l => l.tipo === 's')), fixas = soma(contas);
    const guardado = soma(st.metas.flatMap(x => x.regs).filter(r => r.em.slice(0, 7) === m), r => r.v);
    return {lancs, contas, entra, gastos, fixas, guardado, sobra: entra - gastos - fixas, livre: entra - gastos - fixas - Math.max(st.poupar, guardado)};
  }
  /** quanto dá para gastar hoje: o que está livre no mês (sem contar o gasto de hoje) dividido pelos dias que faltam, contando hoje */
  function hoje(st, dia) {
    const m = dia.slice(0, 7), r = doMes(st, m), dias = diasNoMes(m) - Number(dia.slice(8)) + 1;
    const gastoHoje = soma(r.lancs.filter(l => l.tipo === 's' && l.data === dia && !l.i));
    const porDia = Math.floor(Math.max(0, r.livre + gastoHoje) / dias);
    return {...r, dias, gastoHoje, porDia, resta: porDia - gastoHoje};
  }

  const porCat = (st, m) => { const r = {}, d = doMes(st, m); for (const x of [...d.lancs.filter(l => l.tipo === 's'), ...d.contas]) r[x.cat] = (r[x.cat] || 0) + x.valor; return r; };
  /** até 3 meses completos antes deste; o mês em que ele começou só entra se começou até o dia 5 */
  function mesesCheios(st, m) {
    const ini = Number(st.desde.slice(8)) <= 5 ? st.desde.slice(0, 7) : maisMes(st.desde.slice(0, 7), 1), r = [];
    for (let k = 1; k <= 3; k++) { const x = maisMes(m, -k); if (x >= ini) r.push(x); }
    return r;
  }
  /** gasto por categoria no mês, com limite e média dos meses completos anteriores */
  function categorias(st, m) {
    const agora = porCat(st, m), cheios = mesesCheios(st, m), antes = cheios.map(x => porCat(st, x));
    return st.cats.map(c => {
      const total = agora[c.id] || 0, limite = st.limites[c.id] || 0, media = cheios.length ? Math.round(soma(antes, x => x[c.id] || 0) / cheios.length) : null;
      const nivel = limite && total > limite ? 'passou' : limite && total >= 0.8 * limite ? 'perto' : !limite && media && total > media ? 'acima' : 'ok';
      return {...c, total, limite, media, nivel};
    }).filter(c => c.total || c.limite || c.media).sort((a, b) => b.total - a.total);
  }
  /** quanto costuma sobrar por mês, pelos gastos reais; n = 0 enquanto não houver um mês completo */
  function economia(st, m) {
    const cheios = mesesCheios(st, m), n = cheios.length;
    return {n, media: n ? Math.round(soma(cheios, x => doMes(st, x).sobra) / n) : null};
  }

  /* cartão: compra no dia do fechamento (ou depois) cai na fatura seguinte */
  function mesFatura(l, cartao) {
    const o = l.orig || l.data, fecha = maisMes(o.slice(0, 7), Number(o.slice(8)) >= cartao.fecha ? 1 : 0);
    return maisMes(fecha, (cartao.vence > cartao.fecha ? 0 : 1) + (l.i || 0));
  }
  /** fatura que VENCE no mês m */
  function fatura(st, m) {
    if (!st.cartao) return null;
    const p = (st.pagas[m] || {})._fatura, valor = p ? p.valor : soma(st.lanc.filter(l => l.tipo === 's' && l.pag === 'cartao' && mesFatura(l, st.cartao) === m));
    return valor ? {id: '_fatura', nome: 'Fatura do cartão', valor, pago: !!p, vence: noDia(m, st.cartao.vence)} : null;
  }
  /** contas em aberto: atrasadas (do mês passado para cá) e as que vencem em até `ate` dias */
  function vencendo(st, dia, ate = 3) {
    const m = dia.slice(0, 7);
    return [-1, 0, 1].map(k => maisMes(m, k)).flatMap(x => [...contasDoMes(st, x), fatura(st, x)].filter(Boolean).map(c => ({...c, mes: x})))
      .filter(c => !c.pago).map(c => ({...c, dias: entreDias(dia, c.vence)})).filter(c => c.dias <= ate).sort((a, b) => a.dias - b.dias);
  }
  function pagar(st, m, id, valor, em) { st.pagas[m] = {...st.pagas[m], [id]: {valor, em}}; }
  function despagar(st, m, id) { const x = {...st.pagas[m]}; delete x[id]; st.pagas[m] = x; }

  /** muda uma conta ou entrada fixa a partir do mês m, sem alterar os meses que já passaram */
  function mudarFixa(st, id, campos, m, idNovo = 'f' + Date.now()) {
    const c = st.fixas.find(x => x.id === id);
    if (c.desde >= m) { Object.assign(c, campos); return; }
    st.fixas.push({...c, ...campos, id: idNovo, desde: m});
    c.ate = maisMes(m, -1);
    for (const k of Object.keys(st.pagas)) if (k >= m && st.pagas[k][id]) { pagar(st, k, idNovo, st.pagas[k][id].valor, st.pagas[k][id].em); despagar(st, k, id); }
  }
  /** encerra: some do mês m em diante; se já foi paga em m, este mês continua contando */
  function tirarFixa(st, id, m) {
    const c = st.fixas.find(x => x.id === id), fim = (st.pagas[m] || {})[id] ? m : maisMes(m, -1);
    if (c.desde > fim) st.fixas = st.fixas.filter(x => x !== c); else c.ate = fim;
  }

  const guardadoNa = x => x.inicio + soma(x.regs, r => r.v);
  /** o que falta e quanto guardar por mês até o prazo (contando este mês) */
  function meta(x, m) {
    const tem = guardadoNa(x), falta = Math.max(0, x.alvo - tem), meses = x.prazo ? Math.max(1, entreMeses(m, x.prazo) + 1) : null;
    return {tem, falta, porMes: meses && falta ? Math.ceil(falta / meses) : null, venceu: !!x.prazo && x.prazo < m && falta > 0};
  }
  return {iso, maisMes, noDia, diasNoMes, centavos, novo, lancar, contasDoMes, doMes, hoje, categorias, mesesCheios, economia, fatura, vencendo, pagar, despagar, mudarFixa, tirarFixa, meta};
})();
if (typeof module !== 'undefined') module.exports = DinheiroContas;
