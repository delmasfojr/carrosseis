/* 📚 Trilha de estudos do professor: rever TODO o material (slides do Professor + listas) no tempo que ele tem.
   estudo.json (montar_estudo.py) traz cada aula com o número de slides e de questões; aqui isso vira uma fila de
   tarefas curtas (≤ ~40 slides ou 10 questões) que é encaixada nos dias a partir de HOJE. Atrasou? A fila só anda:
   o plano se refaz sozinho, sem "dívida". Tudo fica neste aparelho (localStorage 'estudo'). */
const Estudo = (() => {
  const q = s => document.querySelector(s);
  const CHAVE = 'estudo';
  const PADRAO = {
    min: [180, 60, 60, 60, 60, 60, 180],  // domingo..sábado, em minutos
    porSlide: 1, porQuestao: 3, voz: 10,
    minLivros: [60, 60, 60, 60, 60, 60, 60],  // trilha dos livros: 1 h a mais por dia, em paralelo à das aulas
    minQuestoes: [0, 30, 30, 30, 30, 30, 30],  // 🎯 trilha das questões da Lista Única (domingo livre: é dia de gravar)
    niveisLU: {1: true, 2: true, 3: true, 4: true, 5: true},
    prioridade: ['FME 5'],  // volumes que abrem a trilha dos livros (inteiros, na ordem marcada): os assuntos difíceis
    livros: 2, porPagina: 1.5,  // livros inteiros (FME + Lacerda): 1 = todos os exercícios, 2 = ímpares, 3 = 1 a cada 3, 0 = fora
    trilhas: {principal: true, enem: true, concursos: true, mb: true},
    reforco: ['principal:61 - Análise Combinatória', 'principal:63 - Probabilidade'],
    usar: {},  // trilhas ligadas {Q, A, L}: false = some da tela (relógio, dia, resumo)
    parei: {},  // 📍 onde está em cada livro {'FME 1': {pag, ex: 'feitos'|'fazer', em}}
    feito: {}, erros: {}, revisado: {},
    tempo: {}, rel: null,  // ⏱️ tempo estudado por dia {data: {A: seg, L: seg}} e o relógio ligado {t: 'A'|'L', ini: ms}
  };
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const LIVRO_TRILHA = {mb: 'Lacerda, Praticando a Aritmética (capítulo do tema)', concursos: 'Manual Completo de RLM ou o FME do tema',
    enem: 'refaça as questões erradas olhando a resolução comentada'};
  let dados = null, st = null, lu = null, TODAS = new Map();
  let rasc = null, livroSel = null, aba = 'hoje';  // rasc = ajustes mudados e ainda não salvos; livroSel = livro aberto no 📍
  // 🧭 degraus do plano (dom..sáb, em minutos): começa no "sem tempo" e sobe quando bater a meta 2 semanas seguidas
  const PRESETS = {
    sem: {nome: '😮‍💨 Sem tempo', min: [0, 0, 0, 0, 0, 0, 0], minLivros: [0, 0, 30, 0, 30, 0, 0], minQuestoes: [0, 30, 30, 30, 30, 30, 30]},
    normal: {nome: '🙂 Normal', min: [0, 0, 30, 0, 30, 0, 60], minLivros: [0, 40, 0, 40, 0, 40, 0], minQuestoes: [0, 30, 30, 30, 30, 30, 30]},
    firme: {nome: '🔥 Pegando firme', min: [0, 60, 60, 60, 60, 60, 120], minLivros: [0, 60, 60, 60, 60, 60, 60], minQuestoes: [0, 40, 40, 40, 40, 40, 40]},
  };

  const ler = () => { try { return {...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) || '{}')}; } catch { return {...PADRAO}; } };
  const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch {} };
  const dia = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
  const iso = d => { const x = dia(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const hoje = () => iso(new Date());
  const mais = (d, n) => { const x = dia(d); x.setDate(x.getDate() + n); return x; };
  const br = d => dia(d).toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'});
  const hm = m => m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(Math.round(m % 60)).padStart(2, '0') : ''}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const partes = (total, alvo) => {  // divide 1..total em pedaços parecidos de ~alvo (o último não fica minúsculo)
    const n = Math.max(1, Math.round(total / alvo)), r = [];
    for (let i = 0; i < n; i++) r.push([Math.floor(i * total / n) + 1, Math.floor((i + 1) * total / n)]);
    return r;
  };

  // a trilha está ligada? Desligada (ou sem minuto nenhum na semana) ela some da tela inteira
  const MINS = {Q: 'minQuestoes', A: 'min', L: 'minLivros'};
  const ligada = (t, s = st) => (s.usar || {})[t] !== false && s[MINS[t]].some(x => x > 0) &&
    (t === 'A' ? dados.trilhas.some(x => s.trilhas[x.id] !== false) : t === 'L' ? !!s.livros : [1, 2, 3, 4, 5].some(n => s.niveisLU[n] !== false));
  const ativa = t => ligada(t) && (t !== 'Q' || !!lu);

  /* ---------------------------------------------------------------- a fila de tarefas */
  const VOLUMES = {'FME 1': 'Conjuntos e Funções', 'FME 2': 'Logaritmos', 'FME 3': 'Trigonometria',
    'FME 4': 'Sequências, Matrizes e Sistemas', 'FME 5': 'Combinatória e Probabilidade', 'FME 6': 'Complexos e Polinômios',
    'FME 7': 'Geometria Analítica', 'FME 9': 'Geometria Plana', 'FME 10': 'Geometria Espacial',
    'FME 11': 'Financeira e Estatística', 'Lacerda': 'Aritmética (Matemática Básica)'};
  const FRAC = {1: '', 2: ' (só os ímpares)', 3: ' (1 a cada 3: o 1º, o 4º, o 7º…)'};
  const conta = (i, f, fr) => Math.ceil((f - i + 1) / fr);  // quantos exercícios de i..f entram com a fração fr
  // um capítulo de livro vira, tópico por tópico e na ordem do próprio livro: 📖 teoria (só as páginas de teoria contam
  // tempo) e logo em seguida ✏️ os exercícios daquele tópico, em blocos de ~14 números (~20 min fazendo os ímpares).
  // Os blocos são fixos: mudar "todos/ímpares" não bagunça o que já foi marcado. Medidas: medir_topicos.py (campo top).
  const pgs = ([a, b]) => a === b ? `p. ${a}` : `p. ${a}–${b}`;
  const escolhidos = (i, f, fr) => { const r = []; for (let n = i; n <= f; n++) if ((n - 1) % fr === 0) r.push(n); return r.length ? r : [i]; };
  function tarefasCap(c, base, fase2) {
    const out = [], fr = st.livros, b = {...base, nome: c.nome, doLivro: true, fase2};
    const pos = st.parei[c.livro], P = pos ? pos.pag : 0;  // 📍 a tarefa em que ele parou no meio começa na página dele
    const resp = c.livro === 'Lacerda' ? 'Respostas no próprio livro.' : 'Respostas no fim do livro.';
    (c.top || []).forEach((t, k) => {
      if (t.teo) partes(t.teo[1] - t.teo[0] + 1, 10).forEach(([i, f], j, arr) => { const a = t.teo[0] + i - 1, z = t.teo[0] + f - 1, de = P > a && P <= z ? P : a;
        out.push({...b, id: `${c.id}#t${k + 1}.${j + 1}`, tipo: 'livro', livro: c.livro,
        pag: [a, z], np: z - de + 1, min: Math.max(3, t.tp / arr.length * st.porPagina * (z - de + 1) / (z - a + 1)),
        txt: `Teoria: ${t.t} (${pgs([de, z])})`, curto: `Ler ${pgs([de, z])}`, sub: t.t, onde: de,
        det: !t.ex ? 'Só leitura: este trecho não tem exercícios.' : j < arr.length - 1 ? 'Teoria e exercícios resolvidos. Continua na próxima tarefa.'
          : `Pare quando chegar ao exercício ${t.ex[0]}: os exercícios são a próxima tarefa.`}); });
      if (t.ex) partes(t.ex[1] - t.ex[0] + 1, 14).forEach(([i, f], j) => {
        const ini = t.ex[0] + i - 1, n2 = t.ex[0] + f - 1, onde = n => (t.px.filter(x => x[1] <= n).pop() || t.px[0])[0];
        let n1 = ini;
        if (P && pos.ex === 'feitos' && onde(n2) >= P) while (n1 < n2 && onde(n1) < P) n1++;
        const ns = escolhidos(n1, n2, fr), pe = [onde(n1), onde(n2)];
        const quais = n1 === n2 ? `Exercício ${n1}` : fr === 3 || ns.length === 1 ? `Exercício${ns.length > 1 ? 's' : ''} ${ns.join(', ')}` : `Exercícios ${n1}–${n2}${FRAC[fr]}`;
        out.push({...b, id: `${c.id}#x${k + 1}.${j + 1}`, tipo: 'lista', livro: c.livro, nums: [ini, n2], pex: [onde(ini), onde(n2)], nq: ns.length, min: ns.length * st.porQuestao * (t.peso || 1),
          txt: `${quais} · ${t.t}`, curto: quais, sub: `${t.t} · ${pgs(pe)}`, onde: pe[0], det: `${resp} Anote os que errou.`}); });
    });
    if (c.vest) for (let i = 1, k = 1; i <= c.vest; i += 20, k++) {
      const f = Math.min(c.vest, i + 19);
      out.push({...b, id: `${c.id}#e${k}`, tipo: 'lista', nq: conta(i, f, fr), min: conta(i, f, fr) * st.porQuestao, txt: `Questões de vestibular ${i}–${f}${FRAC[fr]}`,
        det: 'Revisão do volume. Respostas no fim do livro.'}); }
    return out;
  }

  /* Até 26/12/2026 cada capítulo era "ler tudo" (#p1, #p2… de ~30 páginas) + "exercícios" (#e1… de 20 em 20). Uma vez só, passa o que
     já estava marcado para a divisão por tópico: a tarefa nova fica feita se TODAS as suas páginas (ou números) já estavam feitas. */
  function converterProgresso() {
    if (st.porTopico) return;
    if (!st.livros) return;  // livros fora do plano: converte quando voltarem
    for (const c of dados.capitulos || []) {
      if (!c.top || !Object.keys(st.feito).some(k => k.startsWith(c.id + '#'))) continue;
      const pag = new Map(), num = new Map(), fr = [];  // página/número (ou fração do capítulo, no Lacerda) -> dia em que foi feito
      if (c.pag) partes(c.pag[1] - c.pag[0] + 1, 30).forEach(([i, f], k) => { const d = st.feito[`${c.id}#p${k + 1}`];
        if (d) for (let p = i; p <= f; p++) pag.set(c.pag[0] + p - 1, d); });
      if (c.ex) for (let i = c.ex[0], k = 1; i <= c.ex[1]; i += 20, k++) { const d = st.feito[`${c.id}#e${k}`];
        if (d) for (let n = i; n <= Math.min(c.ex[1], i + 19); n++) num.set(n, d); }
      const partesLac = c.nex ? Math.max(1, Math.round(c.nex / 20)) : 0;
      for (let k = 1; k <= partesLac; k++) fr.push(st.feito[`${c.id}#e${k}`]);
      const novas = tarefasCap(c, {}, true), exs = novas.filter(t => t.nums), total = exs.reduce((s, t) => s + t.nums[1] - t.nums[0] + 1, 0);
      let antes = 0;
      for (const t of novas) {
        let ds = [];
        if (t.pag) for (let p = t.pag[0]; p <= t.pag[1]; p++) { if (c.pag && p >= c.pag[0] && p <= c.pag[1]) ds.push(pag.get(p)); }
        else if (partesLac) { const q = t.nums[1] - t.nums[0] + 1, a = antes / total, z = (antes + q) / total; antes += q;
          ds = fr.filter((_, k) => (k + 1) / partesLac > a + 1e-9 && k / partesLac < z - 1e-9); }
        else for (let n = Math.max(t.nums[0], c.ex ? c.ex[0] : 0); n <= t.nums[1]; n++) ds.push(num.get(n));
        if (ds.length && ds.every(Boolean) && !st.feito[t.id]) st.feito[t.id] = ds.sort()[ds.length - 1];
      }
    }
    st.porTopico = true; gravar();
  }
  /* 📍 "estou na página 37 do FME 1": o que vem antes fica feito (valor 'parei', para dar para corrigir depois), o que vem depois
     continua pendente. Exercícios de antes: 'feitos' ou 'fazer' (só leu a teoria: os exercícios entram na fila). */
  const capsDe = livro => dados.capitulos.filter(c => c.livro === livro && c.top);
  const paginasDe = livro => { const ps = capsDe(livro).flatMap(c => c.top.flatMap(t => [...(t.teo || []), ...(t.exp || [])])); return [Math.min(...ps), Math.max(...ps)]; };
  function aplicarParei(livro, pag, ex, primeiro) {
    st.parei = {...st.parei, [livro]: {pag, ex, em: hoje()}};
    for (const t of capsDe(livro).flatMap(c => tarefasCap(c, {}, true))) {
      if (!t.pag && !t.pex) continue;
      const passou = t.pag ? t.pag[1] < pag : ex === 'feitos' && t.pex[1] < pag;
      if (passou) st.feito[t.id] = st.feito[t.id] || 'parei';
      else if (st.feito[t.id] === 'parei') delete st.feito[t.id];
    }
    if (primeiro) { st.prioridade = [livro, ...st.prioridade.filter(l => l !== livro)]; if (rasc) rasc.prioridade = [...st.prioridade]; }
    gravar();
  }
  function dicaPagina(livro, pag) {  // confere com ele: em que capítulo e tópico cai essa página
    const [a, z] = paginasDe(livro);
    if (!pag) return `Use o número impresso na página (de ${a} a ${z}).`;
    if (pag < a || pag > z) return `⚠️ Este livro vai da página ${a} à ${z}.`;
    let r = '';
    for (const c of capsDe(livro)) for (const t of c.top) {
      const n = (t.px || []).filter(x => x[0] === pag)[0];
      if (t.teo && t.teo[0] <= pag && pag <= t.teo[1]) r = `${c.nome} · teoria de ${t.t}`;
      else if (t.exp && t.exp[0] <= pag && pag <= t.exp[1]) r = `${c.nome} · exercícios de ${t.t}${n ? ` (a partir do ${n[1]})` : ''}`;
    }
    return r ? `📖 ${r}` : '';
  }

  // nome de uma tarefa anotada com erro (as da divisão antiga dos livros não existem mais: usa o nome do capítulo)
  const nomeDe = id => { const t = TODAS.get(id), c = !t && (dados.capitulos || []).find(c => id.startsWith(c.id + '#')); return t ? t.nome : c ? c.nome : id; };

  function tarefas() {
    const fila = [], depois = [], caps = {};  // depois = fase 2: livros das aulas sem ⭐, depois de todas as aulas
    const prio = st.livros ? st.prioridade.filter(l => VOLUMES[l]) : [];
    if (st.livros) (dados.capitulos || []).forEach(c => prio.includes(c.livro) || (caps[c.aula] = caps[c.aula] || []).push(c));
    const comAulas = ligada('A');
    for (const a of dados.aulas) {
      const nome = `${a.num} · ${a.titulo}`, base = {aula: a.id, nome};
      if (!comAulas || st.trilhas[a.trilha] === false) {  // aula desligada: os capítulos dos livros continuam, na trilha dos livros
        (caps[a.id] || []).forEach(c => depois.push(...tarefasCap(c, base, true)));
        continue;
      }
      const reforco = st.reforco.includes(a.id);
      if (reforco) fila.push({...base, id: a.id + '#livro', tipo: 'livro', min: 50,
        txt: 'Ler a teoria no livro', det: a.livro || LIVRO_TRILHA[a.trilha] || 'livro do tema'});
      partes(a.slides, 40).forEach(([i, f], k, arr) => a.slides && fila.push({...base, id: `${a.id}#s${k + 1}`, tipo: 'slides',
        min: (f - i + 1) * st.porSlide, txt: arr.length > 1 ? `Slides ${i}–${f} (versão do Professor)` : 'Slides da aula (versão do Professor)',
        det: 'Leia cada exemplo tentando resolver antes de olhar a resolução.'}));
      const prova = /^[SR]0/.test(a.num);
      partes(a.questoes, prova ? 15 : 10).forEach(([i, f], k) => a.questoes && fila.push({...base, id: `${a.id}#l${k + 1}`, tipo: 'lista',
        min: (f - i + 1) * st.porQuestao, txt: `${prova ? 'Prova' : 'Lista'}: questões ${i}–${f}`,
        det: 'Resolva sem olhar o gabarito; depois confira e anote as que errou.'}));
      if (a.slides && st.voz) fila.push({...base, id: a.id + '#voz', tipo: 'voz', min: reforco ? 30 : st.voz,
        txt: reforco ? 'Dar a aula em voz alta (grave no celular)' : 'Explicar em voz alta, sem o slide',
        det: reforco ? 'Apresente a aula inteira como se a turma estivesse na sua frente.' : 'Escolha 2 exemplos e explique o porquê de cada passo. Onde travar, volte ao slide.'});
      (caps[a.id] || []).forEach(c => (reforco ? fila : depois).push(...tarefasCap(c, base, !reforco)));
    }
    // volumes priorizados: inteiros, no começo da trilha dos livros (mesmo os capítulos de aulas com ⭐)
    const primeiro = prio.flatMap(l => dados.capitulos.filter(c => c.livro === l).flatMap(c => tarefasCap(c, {aula: c.aula, nome: c.nome}, true)));
    return fila.concat(primeiro, depois);
  }

  /* 🎯 Lista Única: blocos de ~30 min (lista_unica.json, montado por montar_lista_unica.py), na ordem da escada:
     em cada rodada, cada assunto sobe N1 → N5 com um bloco de cada nível. */
  const NIV = {1: 'Nível 1 · Concursos', 2: 'Nível 2 · ENEM', 3: 'Nível 3 · Vestibulares regionais', 4: 'Nível 4 · Vestibulares concorridos e militares', 5: 'Nível 5 · ITA e IME'};
  function tarefasLU() {
    if (!lu) return [];
    return lu.blocos.filter(b => st.niveisLU[b.nivel] !== false).map(b => ({id: b.id, aula: 'lu:' + b.assunto, tipo: 'questoes', min: b.min, rodada: b.rodada,
      nome: `${b.assunto} · N${b.nivel}`,
      txt: `Lista Única, p. ${b.p[0]}${b.p[1] > b.p[0] ? '–' + b.p[1] : ''}: ${b.q} ${b.q > 1 ? 'questões' : 'questão'}`,
      det: `${NIV[b.nivel]} (${b.banca.replace(/ \((concursos|vestibular)\)/g, '')}) · rodada ${b.rodada}. ` +
        (b.gab.length ? `Gabarito na${b.gab.length > 1 ? 's' : ''} p. ${b.gab.join(', ')}. ` : 'Discursiva: o PDF não traz gabarito. ') +
        'Resolva sem olhar e anote as que errou.'}));
  }

  // encaixa as tarefas que faltam nos dias, a partir de hoje (o que já foi feito hoje continua na lista de hoje)
  function agenda(fila, minutos = st.min, comRev = true, dias = 4000) {
    const pend = fila.filter(t => !st.feito[t.id]), out = [];
    const errosAbertos = Object.keys(st.erros).filter(k => st.erros[k] && !st.revisado[k]);
    let i = 0;
    for (let n = 0; n < dias && (i < pend.length || n === 0); n++) {
      const d = mais(new Date(), n), chave = iso(d), cap = minutos[d.getDay()] || 0, lista = [];
      if (n === 0) lista.push(...fila.filter(t => st.feito[t.id] === chave));
      const sab = comRev && d.getDay() === 6 && cap > 0;
      if (sab && (n > 0 || errosAbertos.length || st.feito['rev:' + chave]))
        lista.push({id: 'rev:' + chave, tipo: 'rev', min: 30, nome: 'Revisão da semana', txt: 'Refazer as questões que você errou',
          det: n === 0 ? (errosAbertos.length ? errosAbertos.map(k => `${nomeDe(k)}: ${st.erros[k]}`).join(' · ') : 'Nenhum erro anotado nesta semana. 👏') : 'As questões anotadas como erradas durante a semana.'});
      let usado = lista.reduce((s, t) => s + t.min, 0);
      while (i < pend.length && cap > 0 && (usado + pend[i].min <= cap + 10 || usado === 0)) { lista.push(pend[i]); usado += pend[i].min; i++; }
      out.push({d, chave, cap, lista, usado});
    }
    return out;
  }

  /* ---------------------------------------------------------------- telas */
  const ICONE = {livro: '📚', slides: '🖥️', lista: '✏️', voz: '🎤', rev: '🔁', questoes: '🎯'};
  // agora = a próxima tarefa a fazer: em destaque e com a explicação; as outras ficam em uma linha
  function cartao(t, agora) {
    const f = !!st.feito[t.id];
    return `<div class="etarefa${f ? ' ok' : ''}${agora ? ' agora' : ''}" data-id="${esc(t.id)}">
      <label class="echeck"><input type="checkbox" ${f ? 'checked' : ''}>
        <span>${agora ? '<small class="eag">AGORA</small>' : ''}<b>${ICONE[t.tipo]} ${esc(t.curto || t.txt)}</b><small>${esc(t.sub || t.nome)}</small>${agora ? `<em>${esc(t.det)}</em>` : ''}</span><i class="emin">${hm(t.min)}</i></label>
      ${(t.tipo === 'lista' || t.tipo === 'questoes') && f ? `<input class="eerros" type="text" inputmode="numeric" placeholder="Errou alguma? Anote os números (ex.: 3, 7, 12)" value="${esc(st.erros[t.id] || '')}">` : ''}
    </div>`;
  }

  // duas trilhas em paralelo, cada uma com o seu horário: aulas (slides + listas) e livros (FME + Lacerda).
  // Os capítulos das aulas com ⭐ ficam na trilha das aulas, junto da aula.
  function duas(fila) {
    const on = {A: ligada('A'), L: ligada('L'), Q: ativa('Q')};
    const A = on.A ? fila.filter(t => !t.fase2) : [], L = on.L ? fila.filter(t => t.fase2) : [], Q = on.Q ? tarefasLU() : [];
    TODAS = new Map([...fila, ...Q].map(t => [t.id, t]));
    // a revisão de sábado fica na trilha das aulas; sem aula no sábado, vai para a das questões; senão, para a dos livros
    const rev = on.A && st.min[6] > 0 ? 'A' : on.Q && st.minQuestoes[6] > 0 ? 'Q' : 'L';
    return {A, L, Q, on, agA: A.length ? agenda(A, st.min, rev === 'A') : [], agL: L.length ? agenda(L, st.minLivros, rev === 'L') : [],
      agQ: Q.length ? agenda(Q, st.minQuestoes, rev === 'Q') : []};
  }
  const data = d => d.toLocaleDateString('pt-BR', {day: 'numeric', month: 'long', year: 'numeric'});
  function resumo(nome, f, ag, minutos) {
    const total = f.reduce((s, t) => s + t.min, 0), feito = f.filter(t => st.feito[t.id]).reduce((s, t) => s + t.min, 0);
    const pct = total ? Math.round(100 * feito / total) : 0, semana = minutos.reduce((a, b) => a + b, 0);
    return `<p><b>${nome} · ${pct}% feito</b></p><div class="ebarra"><i style="width:${pct}%"></i></div>
      <p>Faltam ${hm(total - feito)} (${hm(semana)} por semana). Termina por volta de <b>${data(ag[ag.length - 1].d)}</b>.</p>`;
  }
  // um quadro por trilha: cabeçalho com o relógio, a tarefa de agora, as 2 seguintes e o resto recolhido
  function quadro(tr, x, ag) {
    if (!x) return '';
    const te = x.lista.filter(t => t.np), ex = x.lista.filter(t => t.nq), som = (l, k) => l.reduce((s, t) => s + t[k], 0), np = som(te, 'np'), nq = som(ex, 'nq');
    const oque = [np ? `${np} página${np > 1 ? 's' : ''} de teoria (${hm(som(te, 'min'))})` : '', nq ? `${nq} exercício${nq > 1 ? 's' : ''} (${hm(som(ex, 'min'))})` : ''].filter(Boolean).join(' + ');
    const pend = x.lista.filter(t => !st.feito[t.id]), feitas = x.lista.filter(t => st.feito[t.id]), resto = pend.slice(3);
    const prox = feitas.length && !pend.length && ag[1] ? ag.slice(1).flatMap(d => d.lista).find(t => !t.id.startsWith('rev:')) : null;
    const atual = tr === 'L' && ag.flatMap(d => d.lista).find(t => t.livro && !st.feito[t.id]);
    return `<section class="etr"><div class="ecab" data-t="${tr}" data-oque="${esc(oque)}"></div><em class="ebarra" data-tb="${tr}"><i></i></em>
      ${tr === 'L' ? `<details class="epos"><summary>📍 ${atual ? `<b>${esc(atual.livro)}, página ${atual.onde}</b> · <u>mudar</u>` : '<u>Dizer em que página do livro estou</u>'}</summary><div id="eonde"></div></details><p id="epmsg" role="status"></p>` : ''}
      ${feitas.map(t => cartao(t)).join('')}${pend.slice(0, 3).map((t, k) => cartao(t, k === 0)).join('')}
      ${resto.length ? `<details class="mais"><summary>Mais ${resto.length} tarefa${resto.length > 1 ? 's' : ''} para hoje</summary>${resto.map(t => cartao(t)).join('')}</details>` : ''}
      ${!pend.length ? `<p class="dica">${feitas.length ? 'Meta de hoje cumprida! 🎉' : x.cap ? 'Tudo feito! 🎉' : 'Hoje é folga nesta trilha.'}</p>` : ''}
      ${prox ? `<button class="sec" data-adiantar="${esc(prox.id)}">⏩ Quero adiantar: ${esc(prox.curto || prox.txt)}</button>` : ''}</section>`;
  }

  /* ---------------------------------------------------------------- ⏱️ relógio de estudo
     Conta o tempo de cada trilha. Guarda a hora em que começou, então continua contando com o app fechado. */
  const TR = {A: '🖥️ Aulas', L: '📗 Livros', Q: '🎯 Questões'};
  const relo = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
  const somaDia = (dia, t) => ((st.tempo[dia] || {})[t] || 0) + (st.rel && st.rel.t === t && iso(st.rel.ini) === dia ? (Date.now() - st.rel.ini) / 1000 : 0);
  const metaDia = (t, d = new Date()) => (({A: st.min, L: st.minLivros, Q: st.minQuestoes}[t] || [])[dia(d).getDay()] || 0) * 60;
  function somar(dia, t, seg) { const x = st.tempo[dia] = st.tempo[dia] || {}; x[t] = Math.max(0, (x[t] || 0) + seg); }
  function pararRelogio() {
    if (!st.rel) return;
    let seg = (Date.now() - st.rel.ini) / 1000;
    if (seg > 4 * 3600 && !confirm(`O relógio ficou ligado ${hm(seg / 60)}. Contar esse tempo todo?\n(Cancelar = não conta esta sessão; dá para corrigir com o +5 min.)`)) seg = 0;
    somar(iso(st.rel.ini), st.rel.t, seg); st.rel = null;
  }
  function relogio() {
    const d = hoje(), sem = [...Array(7)].map((_, n) => mais(new Date(), -n));
    const feitoSem = sem.reduce((s, x) => s + Object.keys(TR).filter(ativa).reduce((a, t) => a + somaDia(iso(x), t), 0), 0);
    const metaSem = sem.reduce((s, x) => s + Object.keys(TR).filter(ativa).reduce((a, t) => a + metaDia(t, x), 0), 0);
    document.querySelectorAll('#ehoje .ecab').forEach(el => {
      const t = el.dataset.t, seg = somaDia(d, t), meta = metaDia(t), on = !!st.rel && st.rel.t === t, pct = meta ? Math.min(100, 100 * seg / meta) : 0;
      el.classList.toggle('on', on);
      el.innerHTML = `<h3>${TR[t]}<small>${el.dataset.oque ? esc(el.dataset.oque) : meta ? `meta: ${hm(meta / 60)}` : 'sem meta hoje'}${meta && seg >= meta ? ' ✅' : ''}</small></h3>
        <i class="erelt">${relo(seg)}</i><button class="erelbt" data-rel="${t}" aria-label="${on ? 'Parar' : 'Ligar'} o relógio">${on ? '⏸️' : '▶️'}</button>`;
      q(`#ehoje [data-tb="${t}"] i`).style.width = pct + '%';
    });
    q('#esemtotal').innerHTML = `⏱️ Últimos 7 dias: <b>${hm(feitoSem / 60)}</b> estudados de ${hm(metaSem / 60)} planejados.${metaSem && feitoSem >= 0.8 * metaSem ? ' 🔥 Bateu 80% da meta: se bater de novo na próxima semana, suba um degrau em ⚙️ Ajustes.' : ''}` +
      `<details class="eaj"${q('#esemtotal details[open]') ? ' open' : ''}><summary>Corrigir o tempo de hoje</summary>` + Object.keys(TR).filter(ativa).map(t => `<div class="eajl"><span>${TR[t]} · ${relo(somaDia(d, t))}</span><button data-aj="${t}:-5">−5 min</button><button data-aj="${t}:5">+5 min</button></div>`).join('') + '</details>';
  }
  setInterval(() => {  // atualiza só o número do relógio ligado, e avisa quando bater a meta do dia
    if (!st || !st.rel || q('#estudo').hidden) return;
    const box = q(`#ehoje .ecab[data-t="${st.rel.t}"] .erelt`), seg = somaDia(hoje(), st.rel.t), meta = metaDia(st.rel.t);
    if (box) box.textContent = relo(seg);
    if (meta && seg >= meta && !st.rel.avisou) { st.rel.avisou = true; gravar(); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch {} relogio(); }
  }, 1000);

  function mostrar() {
    if (!dados) { carregar(); return; }
    converterProgresso();
    if (st.rel && !ativa(st.rel.t)) { pararRelogio(); gravar(); }
    const fila = tarefas(), {A, L, Q, on, agA, agL, agQ} = duas(fila);
    document.querySelectorAll('#estudo [data-so]').forEach(el => el.hidden = !on[el.dataset.so]);
    const tem = m => m.some(x => x > 0);
    const rod = (Q.find(t => !st.feito[t.id]) || {}).rodada, fimRod = rod && agQ.find(x => x.lista.some(t => t.rodada === rod)) &&
      [...agQ].reverse().find(x => x.lista.some(t => t.rodada === rod));
    q('#eresumo').innerHTML = (Q.length && tem(st.minQuestoes) ? resumo('🎯 Questões: Lista Única', Q, agQ, st.minQuestoes) +
      (fimRod ? `<p class="dica">🎯 Meta realista: fechar a <b>rodada ${rod}</b> (todos os assuntos, um bloco de cada nível) por volta de <b>${data(fimRod.d)}</b>.</p>` : '') : '') +
      (A.length ? resumo('🖥️ Aulas: slides e listas', A, agA, st.min) : '') + (L.length && tem(st.minLivros) ? resumo('📗 Livros: FME e Lacerda', L, agL, st.minLivros) : '');
    const hA = agA[0], hL = agL[0], hQ = agQ[0];
    const dh = new Date();
    const tot = [hA, hL, hQ].reduce((s, x) => s + (x ? x.usado : 0), 0), falta = [hA, hL, hQ].reduce((s, x) => s + (x ? x.lista.filter(t => !st.feito[t.id]).reduce((a, t) => a + t.min, 0) : 0), 0);
    q('#ehojetit').innerHTML = `${DIAS[dh.getDay()]}, ${br(dh)} · ${tot && !falta ? '<b>tudo feito por hoje 🎉</b>' : `faltam <b>${hm(falta)}</b>`}`;
    q('#ehoje').innerHTML = quadro('L', hL, agL) + quadro('Q', hQ, agQ) + quadro('A', hA, agA) ||
      '<p class="dica">Nada para estudar ainda. Abra ⚙️ Ajustes, escolha o que quer estudar e toque em 💾 Salvar.</p>';
    relogio();
    if (hL) { const at = L.find(t => t.livro && !st.feito[t.id]); ondeEstou(at); }
    const li = x => x ? x.lista.map(t => `<li>${ICONE[t.tipo]} ${esc(t.nome)} — ${esc(t.txt)}</li>`).join('') : '';
    q('#esemana').innerHTML = [1, 2, 3, 4, 5, 6, 7].map(n => { const a = agA[n], l = agL[n], z = agQ[n], d = mais(new Date(), n);
      return `<div class="edia"><b>${DIAS[d.getDay()]}, ${br(d)}</b> <span>${hm((a ? a.usado : 0) + (l ? l.usado : 0) + (z ? z.usado : 0))}</span>
      <ul>${li(z) + li(a) + li(l) || '<li>sem estudo</li>'}</ul></div>`; }).join('');
    trilhaCompleta(fila);
    trilhaLU(Q);
    ajustes();
    mostrarAba();
  }
  function mostrarAba() {
    document.querySelectorAll('#estudo [data-eaba]').forEach(el => el.hidden = el.dataset.eaba !== aba);
    document.querySelectorAll('#eabas button').forEach(b => { b.classList.toggle('on', b.dataset.ea === aba); if (b.dataset.ea === 'ajustes') b.textContent = rasc ? 'Ajustes •' : 'Ajustes'; });
  }

  // atual = próxima tarefa dos livros: o formulário já abre no livro e na página em que ele está
  function ondeEstou(atual) {
    livroSel = livroSel || (atual ? atual.livro : 'FME 1');
    const dele = atual && atual.livro === livroSel, p = dele ? {pag: atual.onde, ex: (st.parei[livroSel] || {}).ex} : st.parei[livroSel];
    q('#eonde').innerHTML = `<select id="eplivro">${Object.entries(VOLUMES).map(([l, n]) => `<option value="${esc(l)}"${l === livroSel ? ' selected' : ''}>${esc(l)} · ${esc(n)}${st.parei[l] ? ` (p. ${st.parei[l].pag})` : ''}</option>`).join('')}</select>
      <div class="eplinha"><label>Página<input id="eppag" type="number" inputmode="numeric" min="1" value="${p ? p.pag : ''}" placeholder="37"></label>
        <label>Exercícios até aí<select id="epex"><option value="feitos">Já fiz</option><option value="fazer"${p && p.ex === 'fazer' ? ' selected' : ''}>Ainda quero fazer</option></select></label></div>
      <label class="check"><input id="epprim" type="checkbox" checked> Continuar por este livro agora</label>
      <p id="epdica">${esc(dicaPagina(livroSel, p ? p.pag : 0))}</p>
      <button id="epsalvar" class="principal">📍 Salvar e recalcular</button>
`;
  }

  function trilhaCompleta(fila) {
    const por = {};
    fila.forEach(t => (por[t.aula] = por[t.aula] || []).push(t));
    let html = '';
    for (const tr of dados.trilhas) {
      const aulas = dados.aulas.filter(a => a.trilha === tr.id);
      if (st.trilhas[tr.id] === false) { html += `<h4>${esc(tr.nome)} <small>(fora do plano)</small></h4>`; continue; }
      html += `<h4>${esc(tr.nome)}</h4>`;
      let grupo = '';
      for (const a of aulas) {
        if (a.grupo !== grupo) { grupo = a.grupo; if (tr.id === 'principal' || tr.id === 'mbr') html += `<div class="egrupo">${esc(grupo)}</div>`; }
        const ts = por[a.id] || [], ok = ts.filter(t => st.feito[t.id]).length, ref = st.reforco.includes(a.id);
        const lv = [...new Set(ts.filter(t => t.doLivro).map(t => t.nome.split(' · ')[0]))];
        html += `<div class="eaula${ok === ts.length && ts.length ? ' ok' : ''}" data-aula="${esc(a.id)}">
          <span><b>${esc(a.num)}</b> ${esc(a.titulo)}<small>${a.slides} slides · ${a.questoes} questões · ${ok}/${ts.length} etapas</small>${lv.length ? `<small>📗 + ${esc(lv.join(', '))}</small>` : ''}</span>
          <button class="eref${ref ? ' on' : ''}" title="Reforço: entra a leitura no livro e a aula em voz alta">⭐</button>
          <button class="ejasei">${ok === ts.length && ts.length ? '↺' : '✓ Já sei'}</button></div>`;
      }
    }
    q('#etrilha').innerHTML = html;
  }

  function trilhaLU(Q) {
    const box = q('#elu');
    if (!box) return;
    if (!lu) { box.innerHTML = '<p class="dica">A Lista Única ainda não carregou (abra com internet).</p>'; return; }
    const ok = Q.filter(t => st.feito[t.id]), rod = (lu.blocos.find(b => !st.feito[b.id] && st.niveisLU[b.nivel] !== false) || {}).rodada;
    let html = `<p class="dica">${ok.length} de ${Q.length} blocos feitos${rod ? ` · você está na <b>rodada ${rod}</b>` : ''}. Em cada rodada, cada assunto sobe a escada N1 → N5 com um bloco de cada nível.</p>`;
    lu.assuntos.forEach((a, i) => {
      const bs = Q.filter(t => t.aula === 'lu:' + a), f = bs.filter(t => st.feito[t.id]).length;
      const qs = lu.blocos.filter(b => b.assunto === a && st.niveisLU[b.nivel] !== false).reduce((s, b) => s + b.q, 0);
      if (bs.length) html += `<div class="eaula${f === bs.length ? ' ok' : ''}"><span><b>${String(i + 1).padStart(2, '0')}</b> ${esc(a)}<small>${qs} questões · ${f}/${bs.length} blocos</small><em class="ebarra"><i style="width:${Math.round(100 * f / bs.length)}%"></i></em></span></div>`;
    });
    box.innerHTML = html;
  }

  /* ⚙️ Ajustar o plano: as mudanças ficam num rascunho até o 💾 Salvar e recalcular */
  const CAMPOS = ['usar', 'min', 'minLivros', 'minQuestoes', 'niveisLU', 'prioridade', 'livros', 'porPagina', 'porSlide', 'porQuestao', 'voz', 'trilhas'];
  const editar = () => rasc = rasc || JSON.parse(JSON.stringify(Object.fromEntries(CAMPOS.map(k => [k, st[k]]))));
  function salvarPlano() {
    const havia = !!rasc;
    if (rasc) Object.assign(st, rasc);
    rasc = null; gravar(); mostrar();
    const h = new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
    q('#esalvomsg').textContent = `✅ ${havia ? 'Salvo' : 'Nada mudou; plano refeito'} às ${h}. As datas de término estão em Progresso.`;
  }

  function ajustes() {
    const st0 = st;
    { const st = rasc || st0;  // desenha o rascunho, se houver
    document.querySelectorAll('#estudo [data-sor]').forEach(el => el.hidden = !ligada(el.dataset.sor, st));
    q('#eusar').innerHTML = [['Q', '🎯 Questões (Lista Única)'], ['L', '📗 Livros (teoria e exercícios)'], ['A', '🖥️ Aulas (slides e listas)']].map(([t, n]) =>
      `<label class="check"><input type="checkbox" data-usar="${t}" ${ligada(t, st) ? 'checked' : ''}> ${n}</label>`).join('');
    q('#esalvar').classList.toggle('pend', !!rasc); mostrarAba();
    q('#esalvomsg').textContent = rasc ? '⚠️ Mudanças ainda não salvas.' : '';
    q('#ediasq').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<label>${DIAS[d].slice(0, 3)}<input type="number" min="0" max="600" step="10" data-diaq="${d}" value="${st.minQuestoes[d]}"></label>`).join('');
    q('#eniveis').innerHTML = Object.entries(NIV).map(([n, nome]) => `<label class="check"><input type="checkbox" data-nivel="${n}" ${st.niveisLU[n] !== false ? 'checked' : ''}> ${esc(nome)}</label>`).join('');
    const on = Object.keys(MINS).filter(t => (st.usar || {})[t] !== false && ligada(t, st)), semanal = p => on.reduce((s, t) => s + p[MINS[t]].reduce((a, b) => a + b, 0), 0);
    const igual = p => on.length && on.every(t => p[MINS[t]].join() === st[MINS[t]].join()), algum = Object.values(PRESETS).some(igual);
    q('#epresets').innerHTML = Object.entries(PRESETS).filter(([, p]) => on.length && on.every(t => p[MINS[t]].some(x => x))).map(([k, p]) =>
      `<button class="eprio${igual(p) ? ' on' : ''}" data-preset="${k}"><b>${p.nome}</b><small>${hm(semanal(p))} por semana</small></button>`).join('') +
      (on.length && !algum ? `<button class="eprio on" disabled><b>✏️ Do meu jeito</b><small>${hm(semanal(st))} por semana (minutos escolhidos por você)</small></button>` : '');
    q('#edias').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<label>${DIAS[d].slice(0, 3)}<input type="number" min="0" max="600" step="10" data-dia="${d}" value="${st.min[d]}"></label>`).join('');
    q('#ediaslivros').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<label>${DIAS[d].slice(0, 3)}<input type="number" min="0" max="600" step="10" data-dial="${d}" value="${st.minLivros[d]}"></label>`).join('');
    q('#etrilhas').innerHTML = dados.trilhas.map(t => `<label class="check"><input type="checkbox" data-trilha="${t.id}" ${st.trilhas[t.id] !== false ? 'checked' : ''}> ${esc(t.nome)}</label>`).join('');
    q('#eprio').innerHTML = Object.entries(VOLUMES).map(([l, nome]) => { const n = st.prioridade.indexOf(l);
      return `<button class="eprio${n >= 0 ? ' on' : ''}" data-prio="${esc(l)}">${n >= 0 ? `📌 ${n + 1}º` : '📌'} <b>${esc(l)}</b> ${esc(nome)}</button>`; }).join('');
    q('#elivros').value = st.livros; q('#epagina').value = st.porPagina;
    q('#eslide').value = st.porSlide; q('#equestao').value = st.porQuestao; q('#evoz').value = st.voz;
    }
  }

  /* ---------------------------------------------------------------- ações */
  function marcar(id, sim) {
    if (sim) st.feito[id] = hoje(); else delete st.feito[id];
    if (id.startsWith('rev:') && sim) Object.keys(st.erros).forEach(k => { if (st.erros[k]) st.revisado[k] = true; });
    gravar(); mostrar();
  }

  function ligar() {
    const tela = q('#estudo');
    tela.addEventListener('change', e => {
      const el = e.target, card = el.closest('.etarefa');
      if (card && el.type === 'checkbox') return marcar(card.dataset.id, el.checked);
      if (el.id === 'eplivro') { livroSel = el.value; return ondeEstou(duas(tarefas()).L.find(t => t.livro && !st.feito[t.id])); }
      if (el.classList.contains('eerros')) { st.erros[card.dataset.id] = el.value.trim(); delete st.revisado[card.dataset.id]; gravar(); return; }
      if (!el.closest('#eajustes')) return;
      { const st = editar();  // só no rascunho: vale depois do 💾
      if (el.dataset.usar) { const t = el.dataset.usar; st.usar = {...st.usar, [t]: el.checked};
        if (el.checked) {  // ligou: precisa ter horário e conteúdo, senão continuaria sumida
          if (!st[MINS[t]].some(x => x > 0)) st[MINS[t]] = [...PRESETS.normal[MINS[t]]];
          if (t === 'L' && !st.livros) st.livros = 2;
          if (t === 'A' && !dados.trilhas.some(x => st.trilhas[x.id] !== false)) st.trilhas = {};
          if (t === 'Q' && ![1, 2, 3, 4, 5].some(n => st.niveisLU[n] !== false)) st.niveisLU = {}; } }
      else if (el.dataset.dia) st.min[+el.dataset.dia] = Math.max(0, +el.value || 0);
      else if (el.dataset.diaq) st.minQuestoes[+el.dataset.diaq] = Math.max(0, +el.value || 0);
      else if (el.dataset.nivel) st.niveisLU = {...st.niveisLU, [el.dataset.nivel]: el.checked};
      else if (el.dataset.dial) st.minLivros[+el.dataset.dial] = Math.max(0, +el.value || 0);
      else if (el.dataset.trilha) st.trilhas[el.dataset.trilha] = el.checked;
      else if (el.id === 'eslide') st.porSlide = Math.max(0.2, +el.value || 1);
      else if (el.id === 'equestao') st.porQuestao = Math.max(0.5, +el.value || 3);
      else if (el.id === 'evoz') st.voz = Math.max(0, +el.value || 0);
      else if (el.id === 'elivros') st.livros = +el.value;
      else if (el.id === 'epagina') st.porPagina = Math.max(0.2, +el.value || 1.5);
      else return; }
      ajustes();
    });
    tela.addEventListener('input', e => { if (e.target.id === 'eppag') q('#epdica').textContent = dicaPagina(livroSel, +e.target.value); });
    tela.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'esalvar') return salvarPlano();
      if (b.id === 'epsalvar') {
        const pag = Math.round(+q('#eppag').value), [a, z] = paginasDe(livroSel);
        if (!(pag >= a && pag <= z)) { q('#epmsg').textContent = `⚠️ Digite uma página de ${a} a ${z}.`; return; }
        aplicarParei(livroSel, pag, q('#epex').value, q('#epprim').checked); mostrar();
        const prox = tarefas().find(t => t.livro === livroSel && !st.feito[t.id]);
        q('#epmsg').textContent = `✅ Pronto! O plano foi refeito a partir da página ${pag}.` + (prox ? '' : ' Este livro está completo.');
        return; }
      if (b.dataset.rel) { const t = b.dataset.rel, era = st.rel && st.rel.t; pararRelogio();
        if (era !== t) st.rel = {t, ini: Date.now()}; gravar(); return relogio(); }
      if (b.dataset.aj) { const [t, m] = b.dataset.aj.split(':'); somar(hoje(), t, +m * 60); gravar(); return relogio(); }
      if (b.dataset.ea) { aba = b.dataset.ea; mostrarAba(); return window.scrollTo(0, 0); }
      if (b.dataset.preset) { const p = PRESETS[b.dataset.preset], r = editar();
        for (const t of Object.keys(MINS)) if (ligada(t, r)) r[MINS[t]] = [...p[MINS[t]]]; else r.usar = {...r.usar, [t]: false};
        return ajustes(); }
      if (b.dataset.adiantar) { st.feito[b.dataset.adiantar] = hoje(); gravar(); return mostrar(); }
      if (b.dataset.prio) { const l = b.dataset.prio, r = editar();
        r.prioridade = r.prioridade.includes(l) ? r.prioridade.filter(x => x !== l) : [...r.prioridade, l]; return ajustes(); }
      const linha = b.closest('.eaula');
      if (!linha) return;
      const id = linha.dataset.aula;
      if (b.classList.contains('eref')) {
        st.reforco = st.reforco.includes(id) ? st.reforco.filter(x => x !== id) : [...st.reforco, id];
      } else if (b.classList.contains('ejasei')) {
        const ts = tarefas().filter(t => t.aula === id && !t.doLivro), todas = ts.every(t => st.feito[t.id]);
        if (todas) { if (!confirm('Voltar esta aula para a trilha (desmarcar tudo)?')) return; ts.forEach(t => delete st.feito[t.id]); }
        else ts.forEach(t => st.feito[t.id] = st.feito[t.id] || 'pulado');
      }
      gravar(); mostrar();
    });
    q('#ezerar').addEventListener('click', () => {
      if (!confirm('Apagar todo o progresso da trilha e começar do zero? (os ajustes de horário continuam)')) return;
      st.feito = {}; st.erros = {}; st.revisado = {}; st.parei = {}; gravar(); mostrar();
    });
  }

  let buscando = null;  // a tela Hoje e a aba Estudo podem pedir ao mesmo tempo: uma busca só
  function buscar() {
    if (dados) return Promise.resolve();
    return buscando = buscando || (async () => {
      st = ler();
      const r = await fetch(BASE + 'estudo.json', {cache: 'no-cache'}), d = await r.json();
      try { const r2 = await fetch(BASE + 'lista_unica.json', {cache: 'no-cache'}); if (r2.ok) lu = await r2.json(); } catch {}
      dados = d;
    })().finally(() => { buscando = null; });
  }
  /** para a tela 🏠 Hoje: as tarefas do dia (questões, livros, aulas) e o que vem depois */
  async function paraHoje() {
    await buscar();
    converterProgresso();
    const {agA, agL, agQ} = duas(tarefas()), ags = [agQ, agL, agA];
    const limpa = t => ({id: t.id, tipo: t.tipo, nome: t.sub || t.nome, txt: t.txt, curto: t.curto, min: t.min, feito: !!st.feito[t.id]});
    const dia1 = ags.flatMap(a => a.length ? a[0].lista.map(limpa) : []);
    // só a próxima de cada trilha: as seguintes dependem dela (exercício depois da teoria, voz alta depois dos slides)
    const proximas = ags.map(a => a.slice(0, 8).flatMap(x => x.lista).find(t => t.tipo !== 'rev' && !st.feito[t.id])).filter(Boolean).map(limpa);
    return {hoje: dia1, proximas, porQuestao: st.porQuestao};
  }

  async function carregar() {
    q('#ehoje').innerHTML = '<p class="dica">Carregando a trilha…</p>';
    try { await buscar(); } catch (e) { q('#ehoje').innerHTML = `<p class="dica">Não consegui abrir a trilha (${esc(e.message)}).</p>`; return; }
    mostrar();
  }

  document.addEventListener('DOMContentLoaded', ligar);
  if (document.readyState !== 'loading') ligar();
  return {mostrar, paraHoje, _agenda: () => agenda(tarefas()), _duas: () => duas(tarefas()), _tarefas: () => tarefas()};
})();
