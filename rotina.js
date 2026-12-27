/* 🎬 ROTINA — o cronograma de vídeos do professor, em quatro trilhas: 📘 ENEM, 🏛️ Concurso, 🧩 Lógica (livro de RLM)
 * e 📸 Instagram (concursos: desafio às 19h → resposta às 12h; roteiros já prontos, com cartão PNG, legenda e comentário fixado).
 *
 * A 📖 Leitura fica na aba Estudos (leitura.js).
 * Cada semana tem um assunto e um vídeo por dia (seg a dom); grava no DOMINGO anterior e posta 1 por dia.
 *   ENEM:     seg/qua/qui/sex questões do ENEM (fácil → difícil), ter curiosidade, dom aula resumida.
 *   Concurso: seg/qua/qui/sex questões das bancas (FGV, Cebraspe, Vunesp, Cesgranrio), ter macete, dom aula resumida.
 * O plano vem de rotina/semanas.json (montado no PC por montar_rotina.py; o Claude atualiza e dá push).
 *
 * ✨ Criar roteiro: o PRÓPRIO APP cria o roteiro com o Gemini (Roteiro.daRotina): questão do ENEM pelo banco do app,
 * questão de concurso pelo cartão rotina/q/<id>.jpg, curiosidade/macete/aula pelo assunto.
 * Os roteiros criados ficam ligados ao item (localStorage rotinaRoteiros) e a etapa anda sozinha:
 *   ideia → roteiro (criado) → gravado → pronto (vídeo montado) → postado (YouTube, ou ✅ Postei).
 */
const Rotina = (() => {
  const $ = s => document.querySelector(s);
  const BASE_R = new URL('./', location.href).href;
  const ETAPAS = ['ideia', 'roteiro', 'gravado', 'pronto', 'postado'];
  const ROTULO = {ideia: '💡 Falta o roteiro', roteiro: '📝 Roteiro pronto', gravado: '🎙️ Gravado', pronto: '🎬 Vídeo pronto', postado: '✅ Postado'};
  const TIPO = {enem: '📘 ENEM', curiosidade: '🧠 Curiosidade', concurso: '🏛️ Concurso', macete: '⚡ Macete', vestibular: '🎓 Vestibular', aula: '🖥️ Aula', longo: '🎥 Vídeo longo', pegadinha: '🪤 Pegadinha', desafio: '🧩 Desafio', corte: '✂️ Corte', resposta: '✅ Resposta', vida: '🤳 Matemática da vida', react: '🎭 React', react_quiz: '❓ React de quiz', react_aula: '🎓 React de aula', meme: '😂 Meme', comparativo: '⚖️ Comparativo', caneta: '✍️ Resolução'};
  const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const NOMES = {enem: 'ENEM', concurso: 'Concurso', logica: 'Lógica', instagram: 'Instagram', caneta: 'Resoluções'};
  let plano = null, doApp = new Map(), criando = false;
  let vista = 'hoje', trilha = 'enem';

  const lerLS = (k, p) => { try { return JSON.parse(localStorage.getItem(k)) ?? p; } catch { return p; } };
  const gravarLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  try { vista = localStorage.getItem('rotinaVista') || 'hoje'; trilha = localStorage.getItem('rotinaTrilha') || 'enem'; } catch {}
  if (!NOMES[trilha]) trilha = 'enem';  // a Leitura já foi uma trilha daqui

  const data = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const mais = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const hoje0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const fmt = d => `${d.getDate()} ${MES[d.getMonth()]}`;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const semanas = () => (plano && plano.trilhas && plano.trilhas[trilha]) || [];

  /** roteiros do app ligados a este item (os criados pelo ✨) */
  const ligados = x => (lerLS('rotinaRoteiros', {})[x.id] || []).map(id => doApp.get(id)).filter(Boolean);

  /** etapa real: a maior entre a do plano, a dos roteiros do app, a da aba Gravar e a marcada aqui */
  function etapa(x) {
    let e = ETAPAS.indexOf(x.etapa || 'ideia');
    for (const r of ligados(x)) e = Math.max(e, r.youtube ? 4 : r.video ? 3 : r.gravado ? 2 : 1);
    const gs = lerLS('gravarStatus', {});
    if (gs[x.roteiro] === 'enviado' || gs['rot-' + x.id]) e = Math.max(e, 2);  // 'rot-': gravado pelo 🎥 da Rotina
    if (x.caneta && window.Resolver && window.Resolver.resolvidas().has(x.caneta.id)) e = Math.max(e, 2);  // gravou na lousa
    if (lerLS('rotinaPostado', {})[x.id]) e = 4;
    return ETAPAS[Math.max(0, e)];
  }
  const diaPost = (s, x) => mais(data(s.grava), 1 + x.dia);

  async function carregar() {
    try {
      const r = await fetch(BASE_R + 'rotina/semanas.json', {cache: 'no-store'});
      if (r.ok) { plano = await r.json(); gravarLS('rotinaCache', plano); }
    } catch {}
    if (!plano || !plano.trilhas) plano = lerLS('rotinaCache', null);
    try { doApp = new Map((await Roteiro.todos()).map(r => [r.id, r])); } catch { doApp = new Map(); }
  }

  /** semana "atual": a que tem postagem hoje; senão, a próxima a gravar */
  function semanaDe(d) {
    const ss = semanas();
    for (const s of ss) { const g = data(s.grava); if (d > g && d <= mais(g, 7)) return s; }
    return ss.find(s => data(s.grava) >= d) || ss[ss.length - 1];
  }

  async function criar(x, botao) {
    if (criando) return;
    if (typeof Roteiro === 'undefined' || !Roteiro.daRotina) return alert('Atualize o app (feche e abra de novo).');
    criando = true;
    const t0 = new Date().toISOString();
    if (x.gerar.assunto) botao.textContent = '⏳ Escrevendo o roteiro… (até 1 min)';
    botao.disabled = true;
    try {
      await Roteiro.daRotina(x.gerar, botao);
      const novos = (await Roteiro.todos()).filter(r => r.criado >= t0).map(r => r.id);
      if (novos.length) { const m = lerLS('rotinaRoteiros', {}); m[x.id] = [...new Set([...(m[x.id] || []), ...novos])]; gravarLS('rotinaRoteiros', m); }
    } finally { criando = false; }
    // gerarPdf/gerarAssunto já levam para o roteiro pronto; a Rotina se redesenha quando ele voltar
  }

  /** 🎥 o texto deste vídeo no formato do teleprompter da aba Gravar, já com a câmera da frente (ele mesmo se gravando) */
  function paraGravar(s, x) {
    if (x.texto && x.texto.fala) {
      const linhas = x.texto.fala.split('\n').map(l => l.trim()).filter(Boolean), frases = [], cenas = [];
      for (const l of linhas) { cenas.push(frases.length); frases.push(...(l.match(/[^.!?…]+[.!?…]*["”']?/g) || [l]).map(t => t.trim()).filter(Boolean)); }
      const d = diaPost(s, x), quando = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const nome = `${trilha === 'instagram' ? 'Instagram' : 'Rotina'} ${quando}${x.hora ? ' ' + x.hora : ''} - ${TIPO[x.tipo] ? TIPO[x.tipo].replace(/^\S+\s/, '') : x.tipo} - ${x.titulo}`;
      return {id: 'rot-' + x.id, titulo: x.titulo, arquivo: nome.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90),
        tipo: 'Rotina', frases, cenas, segundos: Math.round(frases.join(' ').split(/\s+/).length / 2.2), rosto: true, modo: 'rosto'};
    }
    const rs = ligados(x), g = rs.length && typeof Gravar !== 'undefined' ? Gravar.deRoteiro(rs[0]) : null;
    return g ? {...g, id: 'rot-' + x.id, rosto: true, modo: 'rosto'} : null;
  }

  function cartao(s, x, comData = true) {
    const e = etapa(x), d = diaPost(s, x), rs = ligados(x);
    const div = document.createElement('div');
    div.className = 'rotitem e-' + e;
    const quando = [comData ? `${DIAS[(d.getDay() + 6) % 7]} · ${fmt(d)}` : '', x.hora ? '🕒 ' + x.hora : ''].filter(Boolean).join(' · ');
    const tx = x.texto, linha = (rot, t) => t ? `<p><b>${rot}</b> ${esc(t)}</p>` : '';
    div.innerHTML = `<div class="rottopo"><span>${TIPO[x.tipo] || x.tipo}</span>${quando ? `<span>${quando}</span>` : ''}</div>
      <b>${esc(x.titulo)}</b>${tx ? `<details class="rotroteiro"><summary>📄 Roteiro, legenda e cartão</summary>
        ${linha(/^react/.test(x.tipo) ? 'Vídeo:' : 'Questão:', tx.questao)}${tx.link ? `<p><b>Vídeo original:</b> <a href="${esc(tx.link)}" target="_blank" rel="noopener">abrir no Instagram ↗</a></p>` : ''}${linha('Como gravar:', tx.como)}<p>${esc(tx.fala)}</p>
        ${linha('Legenda:', tx.legenda)}${linha('Comentário fixado:', tx.fixado)}
        ${x.cartao ? `<img loading="lazy" src="${esc(BASE_R + x.cartao)}" alt="cartão">` : ''}</details>` : ''}
      <div class="rotbarra">${ETAPAS.map((n, k) => `<i class="${k <= ETAPAS.indexOf(e) ? 'on' : ''}"></i>`).join('')}</div>
      <div class="rotacoes"><em>${x.caneta && e === 'roteiro' ? '✍️ Pronta pra resolver' : ROTULO[e]}</em></div>`;
    const ac = div.querySelector('.rotacoes');
    const bt = (txt, cls, fn) => { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.onclick = () => fn(b); ac.append(b); return b; };
    const g = ['roteiro', 'gravado'].includes(e) ? paraGravar(s, x) : null;
    if (g) bt(e === 'gravado' ? '🎥 Regravar' : '🎥 Gravar meu vídeo', e === 'gravado' ? 'sec' : 'principal', () => { tela('gravar'); Gravar.abrir(g); });
    if (rs.length) bt(rs.length > 1 ? `📂 Abrir (${rs.length})` : '📂 Abrir', 'sec', () => {
      if (rs.length > 1) { tela('roteiros'); return; }
      tela('roteiros'); Roteiro.abrir(rs[0].id);
    });
    else if (x.roteiro && e !== 'postado') bt('🎙️ Gravar', 'sec', () => tela('gravar'));
    if (e === 'ideia' && x.gerar) bt('✨ Criar roteiro', 'principal', b => criar(x, b));
    if (x.caneta && e !== 'postado') bt(e === 'gravado' ? '✍️ Resolver de novo' : '✍️ Resolver com a caneta', e === 'gravado' ? 'sec' : 'principal', b => resolver(x, b));
    if (x.cartao && e !== 'postado') bt(/^react/.test(x.tipo) ? '🖼️ Print do vídeo' : '🖼️ Cartão', 'sec', () => window.open(BASE_R + x.cartao, '_blank'));
    if (tx && tx.legenda && e !== 'postado') bt('📋 Legenda', 'sec', async b => {
      try { await navigator.clipboard.writeText(tx.legenda); b.textContent = '✔️ Copiada'; } catch { prompt('Copie a legenda:', tx.legenda); }
    });
    if (e !== 'ideia') bt(e === 'postado' ? '↩︎' : '✅ Postei', e === 'postado' ? 'sec' : 'sec', () => {
      const p = lerLS('rotinaPostado', {}); if (p[x.id]) delete p[x.id]; else p[x.id] = Date.now(); gravarLS('rotinaPostado', p); desenhar();
    });
    return div;
  }

  /** ✍️ abre a lousa (Resolver com a caneta) com o card da questão do banco de ensino médio */
  let bancoEM = null;
  async function resolver(x, botao) {
    if (!window.Resolver) return alert('A lousa ainda está carregando. Tente de novo em 1 segundo.');
    try {
      if (!bancoEM) { const r = await fetch(BASE_R + 'em.json', {cache: 'no-cache'}); if (!r.ok) throw new Error(); bancoEM = await r.json(); }
    } catch { return alert('Não consegui abrir o banco de questões. Confira a internet.'); }
    const q = bancoEM.find(k => k.id === x.caneta.id);
    if (!q) return alert('Essa questão saiu do banco.');
    window.Resolver.abrir({id: q.id, img: `${BASE_R}cards/${q.id}.jpg`, titulo: `${q.tema} · ${q.id}`,
      gabarito: `Letra ${q.gab}\n` + window.Resolver.latexLegivel(q.res), aoFim: () => desenhar()});
  }
  function cabecalho(s) {
    const g = data(s.grava);
    const feitos = s.itens.filter(x => etapa(x) === 'postado').length;
    const h = document.createElement('div');
    h.className = 'rotsemana';
    h.innerHTML = `<small>Semana de ${fmt(mais(g, 1))} a ${fmt(mais(g, 7))}${s.aula ? (/^cap/.test(s.aula) ? ' · livro, ' : ' · aula ') + esc(s.aula) : ''}</small><b>${esc(s.tema)}</b>
      ${s.porque ? `<small>${esc(s.porque)}</small>` : ''}${s.itens.length ? `<div class="ebarra" style="margin-top:8px"><i style="width:${Math.round(100 * feitos / s.itens.length)}%"></i></div><small>${feitos} de ${s.itens.length} postados</small>` : ''}`;
    return h;
  }

  function vistaHoje(c) {
    const d = hoje0();
    const h3 = t => { const h = document.createElement('h3'); h.textContent = t; c.append(h); };
    h3(`📲 Postar hoje · ${DIAS[(d.getDay() + 6) % 7]}, ${fmt(d)}`);
    let achou = false;
    for (const s of semanas()) s.itens.filter(x => +diaPost(s, x) === +d).sort((a, b) => (a.hora || '').localeCompare(b.hora || '', 'pt', {numeric: true}))
      .forEach(x => { c.append(cartao(s, x, false)); achou = true; });
    if (!achou) c.insertAdjacentHTML('beforeend', '<p class="dica">Nada para postar hoje. A semana começa na segunda.</p>');
    const atual = semanas().find(s => d > data(s.grava) && d <= mais(data(s.grava), 7));
    const vem = atual ? atual.itens.filter(x => diaPost(atual, x) > d && etapa(x) !== 'postado') : [];
    if (vem.length) { h3('🔜 Próximos dias desta semana'); vem.forEach(x => c.append(cartao(atual, x))); }
    const prox = semanas().find(s => data(s.grava) >= d);
    if (prox && prox.itens.length) {
      const dg = data(prox.grava), falta = Math.round((dg - d) / 864e5);
      h3(falta === 0 ? '🎙️ Gravar hoje' : `🎙️ Próxima gravação · ${DIAS[(dg.getDay() + 6) % 7]}, ${fmt(dg)} (em ${falta} dia${falta > 1 ? 's' : ''})`);
      c.append(cabecalho(prox));
      const sem = prox.itens.filter(x => etapa(x) === 'ideia').length;
      if (sem) c.insertAdjacentHTML('beforeend', `<p class="dica">${sem} vídeo${sem > 1 ? 's' : ''} ainda sem roteiro: toque em <b>✨ Criar roteiro</b> e o app monta com o Gemini (de graça).</p>`);
      prox.itens.filter(x => ETAPAS.indexOf(etapa(x)) < 2).forEach(x => c.append(cartao(prox, x)));
    }
    const atr = [];
    for (const s of semanas()) s.itens.forEach(x => { if (diaPost(s, x) < d && etapa(x) !== 'postado') atr.push([s, x]); });
    if (atr.length) { h3('⏰ Ficou para trás'); atr.forEach(([s, x]) => c.append(cartao(s, x))); }
  }

  function vistaSemana(c) {
    const s = semanaDe(hoje0());
    if (!s) return;
    c.append(cabecalho(s));
    if (!s.itens.length) { c.insertAdjacentHTML('beforeend', '<p class="dica">O Claude ainda vai escolher as questões desta semana.</p>'); return; }
    s.itens.forEach(x => c.append(cartao(s, x)));
  }

  function vistaCalendario(c) {
    const d = hoje0(), atual = semanaDe(d);
    for (const s of semanas()) {
      const passou = mais(data(s.grava), 7) < d;
      const det = document.createElement('details');
      det.className = 'mais rotcal' + (passou ? ' passou' : '');
      const n = s.itens.length, feitos = s.itens.filter(x => etapa(x) === 'postado').length;
      det.innerHTML = `<summary><span>🎙️ ${DIAS[(data(s.grava).getDay() + 6) % 7]} ${fmt(data(s.grava))}</span> <b>${esc(s.tema)}</b> <small>${n ? `${feitos}/${n} postados` : 'a planejar'}</small></summary>`;
      det.append(cabecalho(s));
      s.itens.forEach(x => det.append(cartao(s, x)));
      if (!n) det.insertAdjacentHTML('beforeend', '<p class="dica">Questões ainda não escolhidas.</p>');
      if (s === atual) det.open = true;
      c.append(det);
    }
  }

  /** 📸 Instagram: ☑️ tarefas (o que fazer além de gravar) e 🕓 reels "se der tempo" (sem data), de plano.extras.instagram */
  function extrasInsta(c) {
    const ex = plano.extras && plano.extras.instagram;
    if (!ex) return;
    const feitas = lerLS('rotinaTarefas', {});
    if (ex.tarefas && ex.tarefas.length) {
      const det = document.createElement('details');
      det.className = 'mais rotcal'; det.open = vista !== 'calendario';
      const n = ex.tarefas.filter(t => feitas[t.id]).length;
      det.innerHTML = `<summary><span>☑️</span> <b>Tarefas do Instagram</b> <small>${n}/${ex.tarefas.length} feitas</small></summary>`;
      for (const t of ex.tarefas) {
        const l = document.createElement('label');
        l.className = 'rotitem' + (feitas[t.id] ? ' e-postado' : '');
        l.style.display = 'block';
        l.innerHTML = `<div class="rottopo"><span><input type="checkbox" ${feitas[t.id] ? 'checked' : ''}> ${feitas[t.id] ? 'Feito' : 'A fazer'}</span><span>🕒 ${esc(t.quando)}</span></div>
          <b>${esc(t.titulo)}</b><p style="margin:6px 0 0;font-weight:400">${esc(t.texto)}</p>`;
        l.querySelector('input').onchange = e => { const f = lerLS('rotinaTarefas', {}); if (e.target.checked) f[t.id] = Date.now(); else delete f[t.id]; gravarLS('rotinaTarefas', f); desenhar(); };
        det.append(l);
      }
      c.append(det);
    }
    if (ex.reels && ex.reels.length) {
      const d = hoje0(), s = {grava: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, itens: ex.reels};
      const det = document.createElement('details');
      det.className = 'mais rotcal';
      const n = ex.reels.filter(x => etapa(x) === 'postado').length;
      det.innerHTML = `<summary><span>🕓</span> <b>Se der tempo</b> <small>${n}/${ex.reels.length} postados · sem data</small></summary>
        <p class="dica">Reels prontos para quando sobrar tempo: reacts, pegadinhas, macete, meme. Grave em qualquer dia e marque ✅ Postei.</p>`;
      const GRUPOS = [['❓ React de quiz', x => x.tipo === 'react_quiz'], ['🎓 React de aula', x => x.tipo === 'react_aula'], ['🪤 Pegadinhas, macete e outros', x => !/^react/.test(x.tipo)]];
      for (const [nome, f] of GRUPOS) {
        const g = ex.reels.filter(f);
        if (!g.length) continue;
        det.insertAdjacentHTML('beforeend', `<h3 style="margin:14px 0 6px">${nome} <small>(${g.length})</small></h3>`);
        g.sort((a, b) => (etapa(a) === 'postado') - (etapa(b) === 'postado')).forEach(x => det.append(cartao(s, x, false)));
      }
      c.append(det);
    }
  }

  const EXPLICA = {
    enem: 'Toda semana: <b>4 questões do ENEM</b> (fácil → difícil), <b>1 curiosidade</b> e <b>1 aula resumida</b>, no assunto que mais cai.',
    concurso: 'Toda semana: <b>4 questões de concurso</b> (FGV, Cebraspe, Vunesp, Cesgranrio), <b>1 macete</b> e <b>1 aula resumida</b>, na ordem do módulo de concursos.',
    instagram: 'Concursos no Instagram: <b>desafio às 19h</b> e a <b>resposta às 12h do dia seguinte</b> (13 reels em 7 dias, e no último dia a “Matemática da vida”), mais 2 reacts às 9h (um ❓ de quiz e um 🎓 de aula). Os roteiros já estão prontos: pode gravar vários de uma vez. Em <b>📄 Roteiro</b> estão a fala, a legenda e o comentário fixado; o <b>🖼️ Cartão</b> (fundo transparente) vai por cima do vídeo no CapCut. A resposta sempre começa com o cartão na tela. Só reagimos a vídeos virais com resposta certa: <b>❓ React de quiz</b> (pergunta de rua, você responde) e <b>🎓 React de aula</b> (explicação viral, você elogia e complementa). O vídeo viral fica em cima (só o trecho da pergunta) e você embaixo; o link e o print do original estão no roteiro. Em <b>☑️ Tarefas</b> está o que fazer além de gravar, e em <b>🕓 Se der tempo</b> os reels extras, sem data.',
    caneta: 'Toda semana, de seg a sáb: <b>2 resoluções por dia</b> com a caneta (12h uma mais leve, 19h uma mais puxada), com as questões novas de ensino médio em card 9:16. Toque em <b>✍️ Resolver com a caneta</b>: abre a lousa já com a questão. Depois de gravar, poste e marque <b>✅ Postei</b>. Domingo livre.',
    logica: 'Toda semana, pelo livro de Raciocínio Lógico: <b>2 vídeos longos</b> no YouTube (ter = aula, sex = treino), <b>3 curtos gravados</b> (pegadinha, desafio, curiosidade) e <b>3 cortes</b> dos longos, um curto por dia de seg a sáb no Reels e no Shorts. Grava tudo no domingo.',
  };
  function abrirTrilha(t) { trilha = t; try { localStorage.setItem('rotinaTrilha', t); } catch {} desenhar(); }
  function desenhar() {
    const c = $('#rotconteudo');
    c.innerHTML = '';
    document.querySelectorAll('[data-rv]').forEach(b => b.classList.toggle('on', b.dataset.rv === vista));
    document.querySelectorAll('[data-rt]').forEach(b => b.classList.toggle('on', b.dataset.rt === trilha));
    if (!semanas().length) { c.insertAdjacentHTML('beforeend', '<p class="dica">O cronograma ainda não chegou. Abra com internet.</p>'); return; }
    ({hoje: vistaHoje, semana: vistaSemana, calendario: vistaCalendario})[vista](c);
    if (trilha === 'instagram') extrasInsta(c);
    c.insertAdjacentHTML('beforeend', `<p class="dica" style="margin-top:18px">${EXPLICA[trilha]}${['logica', 'instagram', 'caneta'].includes(trilha) ? '' : ' Grava no domingo e posta 1 por dia.'} Plano de ${plano.atualizado.split('-').reverse().join('/')}.</p>`);
  }

  async function mostrar() {
    document.querySelectorAll('[data-rv]').forEach(b => b.onclick = () => { vista = b.dataset.rv; try { localStorage.setItem('rotinaVista', vista); } catch {} desenhar(); });
    document.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => abrirTrilha(b.dataset.rt));
    if (!plano) $('#rotconteudo').innerHTML = '<p class="dica">Buscando o cronograma…</p>';
    await carregar();
    desenhar();
  }

  /** para a tela 🏠 Hoje: os vídeos de postar hoje em todas as trilhas e, no dia de gravar, quantos faltam */
  async function paraHoje() {
    await carregar();
    if (!plano || !plano.trilhas) throw new Error('sem cronograma');
    const d = hoje0(), videos = [], g = {n: 0, nomes: [], trilha: ''};
    for (const t of Object.keys(NOMES)) {
      let n = 0;
      for (const s of plano.trilhas[t] || []) {
        for (const x of s.itens) {
          const e = etapa(x);
          if (+diaPost(s, x) === +d) videos.push({trilha: t, nome: NOMES[t], titulo: x.titulo, hora: x.hora, feito: e === 'postado', etapa: ROTULO[e].replace(/^\S+\s/, '')});
          if (+data(s.grava) === +d && ETAPAS.indexOf(e) < 2) n++;
        }
      }
      if (n) { g.n += n; g.nomes.push(`${NOMES[t]} (${n})`); g.trilha = g.trilha || t; }
    }
    videos.sort((a, b) => (a.hora || '').localeCompare(b.hora || '', 'pt', {numeric: true}));
    return {videos, gravar: g.n ? g : null};
  }
  /** para os avisos: os vídeos de hoje e das próximas 2 semanas, [{dia: '2026-12-28', feito}] */
  async function agenda() {
    if (!plano) await carregar();
    const d = hoje0(), r = [];
    for (const t of Object.keys(NOMES)) for (const s of (plano && plano.trilhas && plano.trilhas[t]) || []) for (const x of s.itens) {
      const p = diaPost(s, x);
      if (p >= d && p < mais(d, 14)) r.push({dia: `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}-${String(p.getDate()).padStart(2, '0')}`, feito: etapa(x) === 'postado'});
    }
    return r;
  }
  /** abre a Rotina nesta trilha, em 📲 Hoje */
  function escolher(t) { trilha = t; vista = 'hoje'; try { localStorage.setItem('rotinaTrilha', t); localStorage.setItem('rotinaVista', vista); } catch {} }
  return {mostrar, paraHoje, agenda, escolher};
})();
