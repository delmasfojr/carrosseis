/* 🔔 O texto de cada aviso, escrito no próprio celular (usado pelo sw.js, com o app fechado, e pela tela Avisos).
 * estado = retrato do dia tirado pelo avisos.js na última vez em que o app foi usado:
 *   {dia, avisos: [{id, tipo, hora, dias, on}], trabalho, agua, leitura, estudo, contas, videos}
 * Os valores em dinheiro não aparecem: o aviso fica visível com a tela bloqueada.
 */
const AvisosTexto = (() => {
  const p2 = n => String(n).padStart(2, '0'), pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const entre = (a, b) => { const f = s => { const [x, y, z] = s.split('-').map(Number); return Date.UTC(x, y - 1, z); }; return Math.round((f(b) - f(a)) / 864e5); };
  const TIPOS = {resumo: '☀️ Resumo do dia', trabalho: '💼 Check-in do trabalho', leitura: '📖 Ler um pouco (10 min)', estudo: '📚 Estudar (meia hora)', agua: '💧 Beber água', fechar: '🌙 Fechar o dia'};

  /** cada parte do dia: null se não se aplica ou já foi feita; os contadores zeram quando o retrato é de outro dia */
  function partes(e, agora) {
    const hoje = iso(agora), mesmo = e.dia === hoje, w = e.trabalho, l = e.leitura, a = e.agua, s = e.estudo;
    const feitas = mesmo && w ? w.feitas : 0, lidas = mesmo && l ? l.lidas : 0, bebeu = mesmo && a ? a.agua : 0;
    const contas = (e.contas || []).map(c => ({...c, dias: entre(hoje, c.vence)})).filter(c => c.dias <= 1);
    return {
      trabalho: w && w.total && w.dias.includes(agora.getDay()) && feitas < w.total ? {t: 'Hora do check-in do trabalho', c: `${pl(w.total - feitas, 'checagem', 'checagens')} para fazer: Repediu e Google Meu Negócio.`, ir: 'trabalho', curto: 'check-in do trabalho'} : null,
      leitura: l && l.livro && lidas < l.meta ? {t: 'Tem 10 minutos? Leia pelo menos 2 páginas', c: `${l.livro}, a partir da página ${l.pag}.`, ir: 'leitura', curto: 'leitura'} : null,
      estudo: s && s.titulo && !(mesmo && s.feito) ? {t: 'Meia horinha de estudo?', c: `${s.titulo} · ${s.nome}`, ir: 'estudo', curto: 'estudo'} : null,
      agua: a && bebeu < a.meta ? {t: 'Hora de beber água', c: `Faltam ${pl(Math.ceil((a.meta - bebeu) / a.copo), 'copo', 'copos')} para a sua meta de hoje.`, ir: 'alimentacao', curto: 'água'} : null,
      contas: contas.length ? {t: contas.some(c => c.dias < 0) ? 'Tem conta atrasada' : contas.some(c => !c.dias) ? 'Tem conta vencendo hoje' : 'Tem conta vencendo amanhã', c: contas.slice(0, 3).map(c => c.nome).join(', ') + (contas.length > 3 ? ` e mais ${contas.length - 3}` : '') + '.', ir: 'dincontas', curto: 'contas'} : null,
      videos: (n => n ? {t: '', c: '', ir: 'rotina', curto: pl(n, 'vídeo para postar', 'vídeos para postar')} : null)((e.videos || []).filter(v => v.dia === hoje && !v.feito).length),
    };
  }
  /** {titulo, corpo, ir, quieto} */
  function montar(tipo, e, agora = new Date()) {
    const p = partes(e, agora), sai = x => ({titulo: x.t, corpo: x.c, ir: x.ir, quieto: false}), falta = [p.contas, p.trabalho, p.videos, p.estudo, p.leitura, p.agua].filter(Boolean);
    const emDia = {titulo: 'Tudo em dia por aqui 👏', corpo: 'Nada pendente agora. Aproveite o descanso.', ir: 'hoje', quieto: true};
    if (tipo === 'resumo') return falta.length ? {titulo: p.contas ? p.contas.t : 'Bom dia! O que tem para hoje', corpo: `${p.contas ? p.contas.c + ' ' : ''}Para hoje: ${falta.map(x => x.curto).join(', ')}.`, ir: 'hoje', quieto: false} : emDia;
    if (tipo === 'fechar') return {titulo: 'Antes de fechar o dia', corpo: `Lance os gastos de hoje.${falta.length ? ` Ainda dá tempo: ${falta.map(x => x.curto).join(', ')}.` : ' O resto está feito 👏'}`, ir: falta.length ? 'hoje' : 'dinresumo', quieto: false};
    if (p[tipo]) return sai(p[tipo]);
    const outro = [p.contas, p.leitura, p.estudo, p.agua].find(Boolean);  // já fez este: em vez de cobrar, sugere o que falta
    return outro ? sai(outro) : emDia;
  }
  /** qual aviso é este push? O servidor manda vazio, só na hora certa: vale o adiado que venceu ou o último horário (até 30 min atrás) */
  function qual(e, agora = new Date()) {
    if (e.teste && agora - e.teste < 12e4) return 'teste';
    if (e.adiado && agora >= e.adiado.ate - 6e4) return e.adiado.tipo;
    const min = agora.getHours() * 60 + agora.getMinutes(), q = a => { const [h, m] = a.hora.split(':').map(Number); return min - h * 60 - m; };
    const l = (e.avisos || []).filter(a => a.on && a.dias.includes(agora.getDay()) && q(a) >= -1 && q(a) <= 30).sort((a, b) => q(a) - q(b));
    return l.length ? l[0].tipo : 'resumo';
  }
  return {TIPOS, montar, qual, iso};
})();
if (typeof module !== 'undefined') module.exports = AvisosTexto;
