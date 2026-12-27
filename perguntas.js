/* ❓ BANCO DE PERGUNTAS — de onde saem os vídeos de "resposta": o público, e não um vídeo do YouTube.
   1. O professor diz com quem fala. 2. O Gemini lista dores e desejos dessas pessoas (dá para tirar e acrescentar).
   3. O Gemini transforma tudo em perguntas; cada uma vira um roteiro (Roteiro.gerarPergunta) e fica marcada quando é gravada.
   Tudo fica em localStorage 'perguntas' (entra na cópia de segurança). */
const Perguntas = (() => {
  const GUARDA = 'perguntas', POR_VEZ = 20;
  const PUBLICO = 'Sou professor de matemática. Falo com gente comum, de qualquer idade, que trava na matemática: '
    + 'quem voltou a estudar, quem vai fazer prova, pais que ajudam os filhos na lição e quem usa conta no dia a dia (compras, salário, dívida).';

  /* ---------------------------------------------------------------- contas (testadas em testes/perguntas.test.js) */
  const vazio = () => ({publico: PUBLICO, ideias: [], perguntas: []});
  const chaveDe = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9%+×÷=/-]+/g, ' ').trim();
  const limpo = t => String(t ?? '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
  const tipoDe = t => t === 'desejo' ? 'desejo' : 'dor';
  let conta = 0;
  const novoId = () => `${Date.now().toString(36)}-${(conta++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  /** acrescenta na lista só o que ainda não existe (ignora acento, maiúscula e pontuação); devolve quantos entraram */
  function juntar(lista, novos) {
    const tem = new Set(lista.map(x => chaveDe(x.texto)));
    let n = 0;
    for (const x of novos || []) {
      const texto = limpo(x && x.texto), k = chaveDe(texto);
      if (!k || tem.has(k)) continue;
      tem.add(k); n++;
      lista.push({...x, id: novoId(), texto, tipo: tipoDe(x.tipo)});
    }
    return n;
  }
  /** as que faltam gravar primeiro; as gravadas no fim, ou fora */
  function filtrar(perguntas, tipo, esconder) {
    const f = perguntas.filter(p => !tipo || p.tipo === tipo);
    return [...f.filter(p => !p.gravada), ...(esconder ? [] : f.filter(p => p.gravada))];
  }
  function arrumar(x) {
    const s = vazio();
    if (!x || typeof x !== 'object') return s;
    if (typeof x.publico === 'string' && x.publico.trim()) s.publico = x.publico;
    for (const k of ['ideias', 'perguntas']) if (Array.isArray(x[k])) s[k] = x[k].filter(i => i && i.id && i.texto);
    return s;
  }

  /* ---------------------------------------------------------------- guardar */
  const ler = () => { try { return arrumar(JSON.parse(localStorage.getItem(GUARDA))); } catch { return vazio(); } };
  function mudar(f) {  // lê de novo antes de gravar: a IA demora, e o professor pode ter mexido na lista nesse meio-tempo
    const s = ler(), r = f(s);
    try { localStorage.setItem(GUARDA, JSON.stringify(s)); } catch { alert('Não coube neste aparelho. Apague perguntas ou vídeos antigos e tente de novo.'); }
    return r;
  }
  const marcar = (id, sim) => mudar(s => { const p = s.perguntas.find(x => x.id === id); if (p) p.gravada = sim ? new Date().toISOString() : null; });

  /* ---------------------------------------------------------------- pedidos ao Gemini */
  const REGRAS = `
- Escreva em português do Brasil correto, do jeito que essas pessoas FALAM: simples e concreto. Nada de tom de livro, anúncio ou coach.
- Seja específico ("não sei quando a conta é de mais ou de vezes"), nunca genérico ("tenho dificuldade em matemática").
- Varie as pessoas, os assuntos e as situações. Não repita a mesma ideia com outras palavras.
- Não invente número, pesquisa, prova nem notícia. Não use asteriscos nem numeração.`;
  const emLista = l => l.map(x => `- (${x.tipo}) ${x.texto}`).join('\n');
  async function pedir(prompt, campos) {
    const S = {type: 'STRING'}, item = {type: 'OBJECT', properties: {tipo: {type: 'STRING', enum: ['dor', 'desejo']}, ...Object.fromEntries(campos.map(c => [c, S]))}, required: ['tipo', ...campos]};
    const r = await chamarGemini(JSON.stringify({contents: [{parts: [{text: prompt}]}],
      generationConfig: {responseMimeType: 'application/json', temperature: 0.9,
        responseSchema: {type: 'OBJECT', properties: {itens: {type: 'ARRAY', items: item}}, required: ['itens']}}}), aviso);
    if (!r || !Array.isArray(r.itens)) throw new Error('A resposta veio sem a lista. Tente de novo.');
    return r.itens;
  }
  const promptIdeias = s => `Você ajuda um professor de matemática a entender o público dos vídeos curtos dele.
QUEM É O PÚBLICO, nas palavras do professor:
"""${s.publico}"""
Liste as 20 principais DORES (o que trava, envergonha, faz perder tempo, dinheiro ou prova) e os 20 principais DESEJOS
(o que querem conseguir fazer) desse público em relação à matemática. Total: 40 itens.
- texto: uma frase curta em primeira pessoa, até 90 caracteres.${REGRAS}${s.ideias.length ? `\nJÁ ESTÃO NA LISTA (traga outras, diferentes destas):\n${emLista(s.ideias)}` : ''}`;
  const promptPerguntas = s => `Você ajuda um professor de matemática a escolher assuntos de vídeos curtos.
QUEM É O PÚBLICO, nas palavras do professor:
"""${s.publico}"""
DORES E DESEJOS desse público:
${emLista(s.ideias)}
Crie 100 PERGUNTAS que essas pessoas fariam ao professor, cobrindo TODAS as dores e desejos acima.
- texto: a pergunta como a pessoa diria, terminando em "?", até 100 caracteres. Cada uma tem de caber numa resposta de 30 a 60 segundos.
- tipo e ideia: a dor ou o desejo de onde ela saiu (ideia = o texto copiado da lista acima).
- Misture: "por que" (o motivo de uma regra), "como" (fazer uma conta), dúvida que dá vergonha, situação do dia a dia,
  e objeção ("não é tarde pra eu aprender?"). Pelo menos 70 têm de ter matemática de verdade na resposta.
- Se a pergunta trouxer uma conta, ela tem de estar certa e completa.${REGRAS}${s.perguntas.length ? `\nJÁ ESTÃO NO BANCO (não repita nem parafraseie):\n${s.perguntas.map(p => '- ' + p.texto).join('\n')}` : ''}`;

  let ocupado = false, mostrando = POR_VEZ, recolher = false;  // recolher: as etapas já feitas voltam fechadas
  async function comIA(texto, f) {
    if (ocupado) return;
    if (!chave()) { tela('config'); return alert('Primeiro cole a sua chave do Gemini.'); }
    ocupado = true; desenhar(); aviso(texto);
    try { const msg = await f(); recolher = true; aviso(''); if (msg) alert(msg); }
    catch (e) { aviso(''); alert('Deu erro: ' + e.message); }
    finally { ocupado = false; desenhar(); }
  }
  const criarIdeias = () => comIA('Pensando nas dores e nos desejos…', async () => {
    const itens = await pedir(promptIdeias(ler()), ['texto']);
    const n = mudar(s => juntar(s.ideias, itens));
    return n ? `Pronto! ${n} dores e desejos novos. Tire os que não têm a ver com o seu público antes de criar as perguntas.` : 'Não veio nada novo desta vez. Tente de novo.';
  });
  const criarPerguntas = () => comIA('Criando as perguntas…', async () => {
    const itens = await pedir(promptPerguntas(ler()), ['texto', 'ideia']);
    const n = mudar(s => juntar(s.perguntas, itens.map(x => ({texto: x.texto, tipo: x.tipo, ideia: limpo(x.ideia)}))));
    return n ? `Pronto! ${n} perguntas novas no banco.` : 'Não veio nenhuma pergunta nova. Tente de novo.';
  });
  async function fazerRoteiro(id) {
    const p = ler().perguntas.find(x => x.id === id);
    if (!p || ocupado) return;
    if (p.roteiro && (await Roteiro.todos()).some(r => r.id === p.roteiro)) return Roteiro.abrir(p.roteiro);
    let novo = null;
    await comIA('Escrevendo o roteiro…', async () => {
      novo = await Roteiro.gerarPergunta(p);
      mudar(s => { const x = s.perguntas.find(y => y.id === id); if (x) x.roteiro = novo; });
    });
    if (novo) Roteiro.abrir(novo);
  }

  /* ---------------------------------------------------------------- tela */
  const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch { return ''; } };
  const NOME = {dor: '😣 Dor', desejo: '✨ Desejo'};
  async function mostrar() { mostrando = POR_VEZ; recolher = true; await desenhar(); }
  const refiltrar = () => { mostrando = POR_VEZ; desenhar(); };
  async function desenhar() {
    const c = $('#pergconteudo'); if (!c) return;
    const prontos = new Set((await Roteiro.todos().catch(() => [])).map(r => r.id));
    const s = ler(), tipo = NOME[pref('pergTipo')] ? pref('pergTipo') : '', esconder = pref('pergEsconder') === '1';
    const lista = filtrar(s.perguntas, tipo, esconder), feitas = s.perguntas.filter(p => p.gravada).length, trava = ocupado ? 'disabled' : '';
    const aberto = id => { const d = c.querySelector('#' + id); return d && !recolher ? d.open : null; };
    const abrePub = aberto('pergpubw') ?? !s.ideias.length, abreIde = aberto('pergidew') ?? !s.perguntas.length;
    recolher = false;
    const ideias = t => { const l = s.ideias.filter(i => i.tipo === t);
      return `<h4 class="pergtit">${t === 'dor' ? '😣 Dores' : '✨ Desejos'} (${l.length})</h4>` + (l.length ? `<ul class="pergideias">${l.map(i =>
        `<li><span>${esc(i.texto)}</span><button data-ix="${esc(i.id)}" aria-label="Tirar: ${esc(i.texto)}">✕</button></li>`).join('')}</ul>` : '<small>Nada ainda.</small>'); };
    c.innerHTML = `
      <details class="mais" id="pergpubw" ${abrePub ? 'open' : ''}><summary>1. Com quem você fala</summary>
        <label for="pergpub">Descreva o seu público</label>
        <textarea id="pergpub" rows="5" maxlength="1500">${esc(s.publico)}</textarea></details>
      <details class="mais" id="pergidew" ${abreIde ? 'open' : ''}><summary>2. Dores e desejos (${s.ideias.length})</summary>
        <button id="pergia" class="${s.ideias.length ? 'sec' : 'principal'} perglargo" ${trava}>${s.ideias.length ? 'Achar mais dores e desejos' : '🔎 Achar dores e desejos'}</button>
        ${ideias('dor')}${ideias('desejo')}
        <label for="pergnovaideia">Acrescentar uma</label>
        <input type="text" id="pergnovaideia" maxlength="140" autocomplete="off" placeholder="Ex.: Travo quando a conta tem fração">
        <div class="pergdois"><button class="sec" data-in="dor">+ Dor</button><button class="sec" data-in="desejo">+ Desejo</button></div></details>
      <button id="pergcriar" class="${s.perguntas.length ? 'sec' : 'principal'} perglargo" ${!s.ideias.length || ocupado ? 'disabled' : ''}>${s.perguntas.length ? 'Criar mais 100 perguntas' : '❓ Criar 100 perguntas'}</button>
      ${s.ideias.length ? '' : '<p class="dica">Comece pelas dores e desejos: é deles que saem as perguntas.</p>'}
      <label for="pergnova">Escrever uma pergunta minha</label>
      <div class="perglinha"><input type="text" id="pergnova" maxlength="200" autocomplete="off" placeholder="Ex.: Por que menos com menos dá mais?"><button id="pergmais" class="sec">Guardar</button></div>
      ${s.perguntas.length ? `<h3 class="pergtit">Perguntas</h3>
      <div class="seg" id="pergtipo">${[['', 'Todas'], ['dor', 'Dores'], ['desejo', 'Desejos']].map(([k, n]) => `<button data-pt="${k}" class="${k === tipo ? 'on' : ''}">${n}</button>`).join('')}</div>
      <label class="check"><input id="pergesc" type="checkbox" ${esconder ? 'checked' : ''}> <span>Esconder as que já gravei</span></label>
      <p class="dica">${s.perguntas.length} no banco · ${feitas} já gravada${feitas === 1 ? '' : 's'}.</p>` : ''}
      ${s.perguntas.length && !lista.length ? '<p class="dica">Nenhuma pergunta neste filtro.</p>' : ''}
      ${lista.slice(0, mostrando).map(p => { const id = esc(p.id); return `<div class="mcard ${p.gravada ? 'usado' : ''}">
        <span class="mass">${NOME[p.tipo]}</span>${p.gravada ? ' <small>· já gravada ✓</small>' : ''}
        <h4>${esc(p.texto)}</h4>${p.ideia ? `<small>${esc(p.ideia)}</small>` : ''}
        <div class="macoes"><button class="principal" data-pr="${id}" ${trava}>${prontos.has(p.roteiro) ? '📝 Abrir o roteiro' : '🎬 Fazer roteiro'}</button>
          <button class="sec" data-pg="${id}">${p.gravada ? '↩️ Desmarcar' : '✓ Já gravei'}</button>
          <div class="pergdois" style="margin:0"><button class="sec" data-pe="${id}" aria-label="Corrigir a pergunta">✏️</button><button class="sec" data-px="${id}" aria-label="Apagar a pergunta">🗑️</button></div></div></div>`; }).join('')}
      ${lista.length > mostrando ? `<button id="pergver" class="sec perglargo">Mostrar mais (${lista.length - mostrando})</button>` : ''}`;
    const cada = (sel, f) => c.querySelectorAll(sel).forEach(b => b.onclick = () => f(b));
    $('#pergpub').onchange = () => mudar(x => { x.publico = $('#pergpub').value.trim() || PUBLICO; });
    $('#pergia').onclick = criarIdeias;
    $('#pergcriar').onclick = criarPerguntas;
    cada('[data-ix]', b => { mudar(x => { x.ideias = x.ideias.filter(i => i.id !== b.dataset.ix); }); desenhar(); });
    cada('[data-in]', b => {
      const t = $('#pergnovaideia').value; if (!limpo(t)) return $('#pergnovaideia').focus();
      if (!mudar(x => juntar(x.ideias, [{texto: t, tipo: b.dataset.in}]))) return alert('Essa já está na lista.');
      desenhar();
    });
    const guardarNova = () => {
      const t = $('#pergnova').value; if (!limpo(t)) return $('#pergnova').focus();
      // a que ele escreveu entra na frente, para não sumir no fim de uma lista de cem
      if (!mudar(x => { const l = []; if (x.perguntas.some(p => chaveDe(p.texto) === chaveDe(t))) return 0; const n = juntar(l, [{texto: t, tipo: tipo || 'dor'}]); x.perguntas.unshift(...l); return n; })) return alert('Essa pergunta já está no banco.');
      desenhar();
    };
    $('#pergmais').onclick = guardarNova;
    $('#pergnova').onkeydown = e => { if (e.key === 'Enter') guardarNova(); };
    cada('[data-pt]', b => { pref('pergTipo', b.dataset.pt); refiltrar(); });
    if ($('#pergesc')) $('#pergesc').onchange = () => { pref('pergEsconder', $('#pergesc').checked ? '1' : ''); refiltrar(); };
    if ($('#pergver')) $('#pergver').onclick = () => { mostrando += POR_VEZ; desenhar(); };
    cada('[data-pr]', b => fazerRoteiro(b.dataset.pr));
    cada('[data-pg]', b => { const p = ler().perguntas.find(x => x.id === b.dataset.pg); marcar(b.dataset.pg, !(p && p.gravada)); desenhar(); });
    cada('[data-pe]', b => {
      const p = ler().perguntas.find(x => x.id === b.dataset.pe), t = p && limpo(prompt('Corrigir a pergunta:', p.texto));
      if (!t || t === p.texto) return;
      mudar(x => { const y = x.perguntas.find(z => z.id === p.id); if (y) { y.texto = t; delete y.roteiro; } }); desenhar();  // o roteiro antigo respondia outra pergunta
    });
    cada('[data-px]', b => {
      if (!confirm('Apagar esta pergunta do banco? (o roteiro dela, se existir, fica)')) return;
      mudar(x => { x.perguntas = x.perguntas.filter(p => p.id !== b.dataset.px); }); desenhar();
    });
  }
  return {mostrar, marcar, contas: {juntar, filtrar, arrumar, chaveDe}};
})();
