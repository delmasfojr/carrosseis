/* 💰 DINHEIRO (contas, sem tela) — tudo em centavos inteiros, para não perder dinheiro em arredondamento.
 * st = {desde: '2026-12-27' (1º dia de uso), poupar: centavos por mês, limites: {cat: centavos}, cats: [{id, icone, nome}],
 *   cartao: {fecha: dia, vence: dia, desde?: dia do cadastro} | null,
 *   lanc:  [{id, tipo: 's' saída | 'e' entrada, valor, cat, desc, data, pag: 'conta' | 'cartao', grupo?, i?, n?, orig?}],  // parcela i de n
 *   fixas: [{id, tipo: 's' | 'e', nome, valor, dia, cat, pag?: 'cartao', desde: '2026-12', ate: '2027-05' | null}],  // no cartão: entra na fatura, não se paga à parte
 *   pagas: {'2026-12': {idDaConta: {valor, em}, _fatura: {valor, em}}},
 *   metas: [{id, nome, alvo, inicio, prazo: '2027-12' | null, regs: [{em, v, uso?: true}]}],  // uso: tirou para gastar
 *   usado: [{em, v, uso}]}  // o que já foi usado de metas apagadas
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
  const novo = hoje => ({desde: hoje, poupar: 0, limites: {}, cats: CATS.map(([id, icone, nome]) => ({id, icone, nome})), cartao: null, lanc: [], fixas: [], pagas: {}, metas: [], usado: []});

  /** lança uma saída ou entrada; em n parcelas, o total é dividido sem perder centavo (a sobra vai na primeira) */
  function lancar(st, {tipo = 's', valor, cat = 'outros', desc = '', data, pag = 'conta', n = 1}, id = 'l' + Date.now()) {
    if (tipo === 'e' || n <= 1) { st.lanc.push({id, tipo, valor, cat: tipo === 'e' ? null : cat, desc, data, pag: tipo === 'e' ? 'conta' : pag}); return; }
    const base = Math.floor(valor / n), dia = Number(data.slice(8));
    for (let i = 0; i < n; i++) st.lanc.push({id: `${id}-${i}`, tipo, valor: i ? base : valor - base * (n - 1), cat, desc, pag, data: noDia(maisMes(data.slice(0, 7), i), dia), grupo: id, i, n, orig: data});
  }

  const vale = (c, m) => c.desde <= m && (!c.ate || c.ate >= m);
  /** contas fixas de um mês, com o valor pago de verdade quando já foi paga */
  const contasDoMes = (st, m) => st.fixas.filter(c => c.tipo === 's' && vale(c, m)).map(c => { const p = (st.pagas[m] || {})[c.id]; return {...c, cartao: c.pag === 'cartao', valor: p ? p.valor : c.valor, pago: !!p, vence: noDia(m, c.dia)}; }).sort((a, b) => a.vence.localeCompare(b.vence));
  function doMes(st, m) {
    const lancs = st.lanc.filter(l => l.data.slice(0, 7) === m), contas = contasDoMes(st, m);
    const entra = soma(st.fixas.filter(c => c.tipo === 'e' && vale(c, m))) + soma(lancs.filter(l => l.tipo === 'e'));
    const gastos = soma(lancs.filter(l => l.tipo === 's')), fixas = soma(contas);
    const regs = [...st.metas.flatMap(x => x.regs), ...(st.usado || [])].filter(r => r.em.slice(0, 7) === m);
    const guardado = soma(regs.filter(r => !r.uso), r => r.v), daReserva = -soma(regs.filter(r => r.uso), r => r.v);
    return {lancs, contas, regs, entra, gastos, fixas, guardado, daReserva, sobra: entra - gastos - fixas, livre: entra - gastos - fixas - Math.max(st.poupar, guardado) + daReserva};
  }
  /** quanto dá para gastar hoje: o que está livre no mês (sem contar o gasto de hoje) dividido pelos dias que faltam, contando hoje;
   *  o que saiu da reserva hoje vale inteiro para hoje */
  function hoje(st, dia) {
    const m = dia.slice(0, 7), r = doMes(st, m), dias = diasNoMes(m) - Number(dia.slice(8)) + 1;
    const gastoHoje = soma(r.lancs.filter(l => l.tipo === 's' && l.data === dia && !l.i));
    const usoHoje = -soma(r.regs.filter(x => x.uso && x.em === dia), x => x.v);
    const porDia = Math.floor(Math.max(0, r.livre + gastoHoje - usoHoje) / dias);
    return {...r, dias, gastoHoje, porDia, resta: Math.min(r.livre, porDia - gastoHoje + usoHoje)};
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
  /** o que cai na fatura que VENCE no mês m: compras, parcelas e contas fixas pagas no cartão */
  function itensFatura(st, m) {
    const fixas = [-2, -1, 0].map(k => maisMes(m, k)).flatMap(x => contasDoMes(st, x)).filter(c => c.cartao).map(c => ({valor: c.valor, data: c.vence}));
    return [...st.lanc.filter(l => l.tipo === 's' && l.pag === 'cartao'), ...fixas].filter(l => mesFatura(l, st.cartao) === m);
  }
  /** fatura que VENCE no mês m; se já foi paga, reabre só com o que foi comprado do dia do pagamento em diante */
  function fatura(st, m) {
    if (!st.cartao) return null;
    const p = (st.pagas[m] || {})._fatura, itens = itensFatura(st, m), total = soma(itens), jaPago = p ? p.valor : 0;
    const resta = p ? Math.max(0, Math.min(total - jaPago, soma(itens.filter(l => (l.orig || l.data) >= p.em)))) : total;
    return total || p ? {id: '_fatura', nome: 'Fatura do cartão', valor: resta || jaPago, total: jaPago + resta, jaPago, pago: !!p && !resta, vence: noDia(m, st.cartao.vence)} : null;
  }
  /** usa o cartão neste mês, mas não disse os dias: sem eles não há fatura nem aviso */
  const faltaCartao = (st, m) => !st.cartao && (st.lanc.some(l => l.tipo === 's' && l.pag === 'cartao' && l.data.slice(0, 7) === m) || contasDoMes(st, m).some(c => c.cartao));
  /** contas em aberto: atrasadas (desde que começou a usar) e as que vencem em até `ate` dias */
  function vencendo(st, dia, ate = 3) {
    const m = dia.slice(0, 7), meses = [], fim = maisMes(m, 1), cadastro = (st.cartao && st.cartao.desde) || '';
    for (let x = [st.desde.slice(0, 7), maisMes(m, -1)].sort()[0]; x <= fim; x = maisMes(x, 1)) meses.push(x);
    return meses.flatMap(x => [...contasDoMes(st, x).filter(c => !c.cartao), fatura(st, x)].filter(Boolean).map(c => ({...c, mes: x})))
      .filter(c => !c.pago && !(c.id === '_fatura' && c.vence < cadastro)).map(c => ({...c, dias: entreDias(dia, c.vence)})).filter(c => c.dias <= ate).sort((a, b) => a.dias - b.dias);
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
  /** encerra: some do mês m em diante; se já foi paga em m (ou cobrada no cartão até o dia de hoje), este mês continua contando */
  function tirarFixa(st, id, m, dia = '') {
    const c = st.fixas.find(x => x.id === id), fim = (st.pagas[m] || {})[id] || (c.pag === 'cartao' && noDia(m, c.dia) <= dia) ? m : maisMes(m, -1);
    if (c.desde > fim) st.fixas = st.fixas.filter(x => x !== c); else c.ate = fim;
  }

  /** apaga a meta, mas guarda o que já saiu dela para gastos: senão o mês ficaria devendo esse dinheiro */
  function tirarMeta(st, id) { const x = st.metas.find(y => y.id === id); st.usado = [...(st.usado || []), ...x.regs.filter(r => r.uso)]; st.metas = st.metas.filter(y => y !== x); }
  const guardadoNa = x => x.inicio + soma(x.regs, r => r.v);
  /** o que falta e quanto guardar por mês até o prazo (contando este mês) */
  function meta(x, m) {
    const tem = guardadoNa(x), falta = Math.max(0, x.alvo - tem), meses = x.prazo ? Math.max(1, entreMeses(m, x.prazo) + 1) : null;
    return {tem, falta, porMes: meses && falta ? Math.ceil(falta / meses) : null, venceu: !!x.prazo && x.prazo < m && falta > 0};
  }
  return {iso, maisMes, noDia, diasNoMes, centavos, novo, lancar, contasDoMes, doMes, hoje, categorias, mesesCheios, economia, fatura, faltaCartao, vencendo, pagar, despagar, mudarFixa, tirarFixa, tirarMeta, meta};
})();
if (typeof module !== 'undefined') module.exports = DinheiroContas;
