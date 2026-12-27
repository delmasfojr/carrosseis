/* 🏠 HOJE — a tela inicial: o que fazer agora, juntando leitura, estudo e vídeos do dia.
 * Não guarda nada: lê o que Leitura, Estudo, Rotina, Alimentacao, Trabalho e Dinheiro já guardam. Tocar num item abre a tela dele.
 * "Tenho 10 / 30 min" sugere o que cabe no tempo livre.
 */
const Hoje = (() => {
  const $ = s => document.querySelector(s);
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const MIN_PAGINA = 2.5;  // leitura sem pressa: 10 min dão umas 4 páginas
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const hm = m => m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h${Math.round(m % 60) ? ' ' + Math.round(m % 60) + ' min' : ''}`;
  let livre = 0, dados = null, vez = 0;

  /** o que cabe em `min` minutos: [{icone, titulo, sub, ir}] */
  function sugestoes(min, d) {
    const r = [], l = d.leitura, e = d.estudo;
    if (l && l.livro) {
      let n = Math.max(2, Math.floor(min / MIN_PAGINA));
      if (l.total) n = Math.min(n, l.total - l.pag);
      if (n > 0) r.push({icone: '📖', titulo: `Ler ${pl(n, 'página', 'páginas')}`, sub: `${l.livro}, a partir da página ${l.pag}`, ir: 'leitura'});
    }
    if (e) {
      const t = e.proximas.find(x => x.min <= min + 2) || e.proximas.find(x => x.tipo === 'questoes' || x.tipo === 'lista') || e.proximas[0];
      if (t) {
        const cabe = t.min <= min + 2, qs = Math.max(1, Math.floor(min / e.porQuestao));
        r.push({icone: '📚', ir: 'estudo', sub: cabe ? `${t.nome} · ${hm(t.min)}` : `${t.nome} · ${t.txt}`,
          titulo: cabe ? t.curto || t.txt : t.tipo === 'questoes' || t.tipo === 'lista' ? `Resolver ${pl(qs, 'questão', 'questões')}` : `Estudar ${min} min e parar onde der`});
      }
    }
    return r;
  }

  const linha = (x, k, grupo) => `<button class="hojeitem${x.feito ? ' feito' : ''}" data-${grupo}="${k}"><i>${x.feito ? '✅' : x.icone}</i><span><b>${esc(x.titulo)}</b><small>${esc(x.sub)}</small></span><em aria-hidden="true">›</em></button>`;

  /** tudo o que o dia pede, na ordem em que aparece */
  function itens(d) {
    const r = [], l = d.leitura, e = d.estudo, w = d.trabalho, a = d.comida;
    for (const x of d.dinheiro ? d.dinheiro.vencendo : []) r.push({icone: x.atrasada ? '⚠️' : '🧾', titulo: `Pagar ${x.nome}`, sub: `${x.quando} · ${x.valor}`, mes: x.mes, ir: 'dincontas'});
    if (w && !w.empresas) r.push({icone: '💼', titulo: 'Cadastrar as empresas da agência', sub: 'Check-in do trabalho', ir: 'trabalho'});
    else if (w && (w.temHoje || w.feitas)) r.push({icone: '💼', titulo: w.feitas === w.total ? 'Check-in do trabalho feito' : 'Fazer o check-in do trabalho', sub: `${w.feitas} de ${w.total} checagens: campanhas e Google Meu Negócio`, feito: w.feitas === w.total, ir: 'trabalho'});
    if (a) r.push({icone: '💧', titulo: a.agua >= a.meta ? 'Meta de água batida' : `Beber mais ${pl(Math.ceil((a.meta - a.agua) / a.copo), 'copo', 'copos')} de água`, sub: `${pl(a.refeicoes, 'refeição anotada', 'refeições anotadas')} hoje`, feito: a.agua >= a.meta, agua: true, ir: 'alimentacao'});
    if (l) r.push(l.livro ? {icone: '📖', titulo: l.lidas >= l.meta ? `Leitura feita: ${pl(l.lidas, 'página', 'páginas')}` : `Ler ${pl(l.meta - l.lidas, 'página', 'páginas')}`, sub: `${l.livro}, página ${l.pag}`, feito: l.lidas >= l.meta, ir: 'leitura'}
      : {icone: '📖', titulo: 'Escolher o próximo livro', sub: 'Leitura', ir: 'leitura'});
    if (e && e.hoje.length) {
      const pend = e.hoje.filter(t => !t.feito), t = pend[0];
      r.push(t ? {icone: '📚', titulo: t.curto || t.txt, sub: `${t.nome} · ${pend.length > 1 ? `${pend.length} tarefas, ` : ''}faltam ${hm(pend.reduce((s, x) => s + x.min, 0))} de estudo`, ir: 'estudo'}
        : {icone: '📚', titulo: 'Estudo de hoje feito', sub: pl(e.hoje.length, 'tarefa', 'tarefas'), feito: true, ir: 'estudo'});
    }
    for (const x of d.videos || []) r.push({icone: '🎬', titulo: x.titulo, sub: `Postar${x.hora ? ` às ${x.hora}` : ''} · ${x.nome}${x.feito ? '' : ` · ${x.etapa}`}`, feito: x.feito, trilha: x.trilha, ir: 'rotina'});
    if (d.gravar) r.push({icone: '🎙️', titulo: `Gravar ${pl(d.gravar.n, 'vídeo', 'vídeos')} da semana`, sub: d.gravar.nomes.join(', '), trilha: d.gravar.trilha, ir: 'rotina'});
    return r;
  }

  function abrir(x) {
    if (x.mes) return Dinheiro.abrirContas(x.mes);
    if (x.trilha) Rotina.escolher(x.trilha);
    tela(x.ir);
  }

  function desenhar() {
    const c = $('#hojeconteudo'), agora = new Date(), d = dados, lista = itens(d), feitos = lista.filter(x => x.feito).length;
    const sug = livre ? sugestoes(livre, d) : [];
    c.innerHTML = `<p class="hojedata">${DIAS[agora.getDay()]}, ${agora.toLocaleDateString('pt-BR', {day: 'numeric', month: 'long'})}</p>
      <div class="hojelivre"><b>Tem um tempinho agora?</b>
        <div class="hojetempos">${[10, 30].map(m => `<button data-livre="${m}" class="${livre === m ? 'on' : ''}" aria-pressed="${livre === m}">Tenho ${m} min</button>`).join('')}</div>
        ${livre ? sug.map((x, k) => linha(x, k, 'sug')).join('') || '<p>Nada pendente que caiba agora. Aproveite para descansar.</p>' : ''}</div>
      <div class="hojeagua"><button class="hojeitem" id="hojedin"><i>💰</i><span>${!d.dinheiro.temRenda ? '<b>Organizar o meu dinheiro</b><small>Cadastre o que entra e as contas</small>' : d.dinheiro.livre < 0 ? `<b>O mês passou ${esc(d.dinheiro.falta)}</b><small>Segure os gastos que puder</small>` : `<b>Posso gastar ${esc(d.dinheiro.texto)} hoje</b><small>Já com as contas e o que vou guardar</small>`}</span></button><button class="sec" id="hojegasto">＋ Gasto</button></div>
      <h3>Para hoje${lista.length ? ` <small>${feitos} de ${lista.length} feitos</small>` : ''}</h3>
      ${lista.length ? `<div class="ebarra"><i style="width:${Math.round(100 * feitos / lista.length)}%"></i></div>` : ''}
      ${lista.map((x, k) => [x, k]).sort((a, b) => !!a[0].feito - !!b[0].feito).map(([x, k]) => x.agua ? `<div class="hojeagua">${linha(x, k, 'item')}<button class="sec" id="hojecopo">+1 copo</button></div>` : linha(x, k, 'item')).join('') || '<p class="dica">Nada marcado para hoje.</p>'}
      ${d.falhas.length ? `<p class="dica">Não consegui carregar: ${d.falhas.join(' e ')}. Abra com internet.</p>` : ''}`;
    c.querySelectorAll('[data-livre]').forEach(b => b.onclick = () => { const m = Number(b.dataset.livre); livre = livre === m ? 0 : m; desenhar(); });
    c.querySelector('#hojedin').onclick = () => tela(d.dinheiro.temRenda ? 'dinresumo' : 'dincontas');
    c.querySelector('#hojegasto').onclick = () => Dinheiro.lancarGasto();
    const cp = c.querySelector('#hojecopo'); if (cp) cp.onclick = () => { Alimentacao.copoRapido(); dados.comida = Alimentacao.paraHoje(); desenhar(); };
    c.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => abrir(sug[b.dataset.sug]));
    c.querySelectorAll('[data-item]').forEach(b => b.onclick = () => abrir(lista[b.dataset.item]));
  }

  async function mostrar() {
    const minha = ++vez, falhas = [];
    const pegar = async (nome, fn) => { try { return await fn(); } catch { falhas.push(nome); return null; } };
    if (!dados) $('#hojeconteudo').innerHTML = '<p class="dica">Montando o seu dia…</p>';
    const [leitura, estudo, rot] = await Promise.all([pegar('a leitura', () => Leitura.paraHoje()), pegar('os estudos', () => Estudo.paraHoje()), pegar('os vídeos', () => Rotina.paraHoje())]);
    if (minha !== vez) return;  // ele voltou à tela enquanto carregava: vale a busca mais nova
    dados = {dinheiro: Dinheiro.paraHoje(), comida: Alimentacao.paraHoje(), trabalho: Trabalho.paraHoje(), leitura, estudo, videos: rot && rot.videos, gravar: rot && rot.gravar, falhas};
    desenhar();
  }
  // o app fica aberto de um dia para o outro: ao voltar para ele, refaz o dia
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#hoje').hidden) mostrar(); });
  return {mostrar, contas: {sugestoes, itens}};
})();
