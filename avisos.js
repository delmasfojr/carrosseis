/* 🔔 AVISOS — a tela de horários e a ligação com o servidor de avisos (../avisos-servidor).
 * Neste aparelho: localStorage 'avisos' = {id, ligado, pendente, lista: [{id, tipo, hora, dias, on}]}.
 * Para o servidor vão só os horários, o fuso e o endereço de envio; o texto é montado aqui (avisos-texto.js).
 */
const Avisos = (() => {
  const SERVIDOR = '', CHAVE_PUBLICA = '';  // endereço da função "avisos" e chave VAPID pública (as duas são públicas por natureza)
  const CHAVE = 'avisos', MAX = 5, $ = s => document.querySelector(s), TODOS = [0, 1, 2, 3, 4, 5, 6], DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const PADRAO = () => [['resumo', '08:00', TODOS], ['trabalho', '09:30', [1, 2, 3, 4, 5]], ['leitura', '12:30', TODOS], ['estudo', '18:30', [1, 2, 3, 4, 5, 6]], ['fechar', '21:00', TODOS]].map(([tipo, hora, dias], i) => ({id: 'a' + i, tipo, hora, dias, on: true}));
  function ler() { try { const s = JSON.parse(localStorage.getItem(CHAVE)); if (s && Array.isArray(s.lista)) return s; } catch {} return {id: null, ligado: false, pendente: false, lista: PADRAO()}; }
  const gravar = st => { try { localStorage.setItem(CHAVE, JSON.stringify(st)); return true; } catch { return false; } };
  const min = h => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
  /** motivo para não aceitar a lista, ou '' */
  function erroNa(lista) {
    const on = lista.filter(a => a.on);
    if (lista.length > MAX) return `São no máximo ${MAX} avisos por dia.`;
    if (lista.some(a => !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.hora))) return 'Confira os horários.';
    if (on.some(a => !a.dias.length)) return 'Escolha pelo menos um dia em cada aviso ligado.';
    for (const a of on) for (const b of on) if (a !== b && a.dias.some(d => b.dias.includes(d)) && Math.abs(min(a.hora) - min(b.hora)) < 35) return 'Deixe pelo menos 35 minutos entre um aviso e outro.';
    return '';
  }

  /* ---------------------------------------------------------------- retrato do dia para o sw.js */
  async function estado() {
    const pegar = async f => { try { return await f(); } catch { return null; } };
    const [est, rot] = await Promise.all([pegar(() => Estudo.paraHoje()), pegar(() => Rotina.agenda())]), t = est && est.proximas[0], w = Trabalho.paraHoje(), st = ler();
    return {dia: AvisosTexto.iso(new Date()), id: st.id, servidor: SERVIDOR, avisos: st.lista, trabalho: {total: w.total, feitas: w.feitas, dias: w.dias}, agua: Alimentacao.paraHoje(), leitura: Leitura.paraHoje(),
      estudo: t ? {titulo: t.curto || t.txt, nome: t.nome, feito: est.hoje.length > 0 && est.hoje.every(x => x.feito)} : null, contas: Dinheiro.paraAvisos(), videos: rot || []};
  }
  const cache = () => caches.open('avisos');
  async function lerEstado() { const r = await (await cache()).match('estado'); return r ? r.json() : {}; }
  async function fotografar(extra = {}) {
    if (!ler().ligado) return;
    const antes = await lerEstado(), novo = {...await estado(), ...(antes.adiado ? {adiado: antes.adiado} : {}), ...(antes.teste ? {teste: antes.teste} : {}), ...extra};
    await (await cache()).put('estado', new Response(JSON.stringify(novo)));
  }
  let timer = 0;
  const logo = () => { clearTimeout(timer); timer = setTimeout(() => fotografar().catch(() => {}), 1200); };

  /* ---------------------------------------------------------------- servidor */
  async function pedir(corpo) {
    let r; try { r = await fetch(SERVIDOR, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(corpo)}); } catch { throw new Error('Sem internet agora.'); }
    if (!r.ok) { const e = new Error(r.status === 403 ? 'O código não confere.' : r.status === 404 ? 'Este celular não está mais cadastrado. Ligue de novo.' : 'O servidor de avisos não respondeu direito. Tente daqui a pouco.'); e.status = r.status; throw e; }
  }
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function enviar(st, codigo) {
    const sw = await navigator.serviceWorker.ready;
    const sub = await sw.pushManager.getSubscription() || await sw.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: bytes(CHAVE_PUBLICA)});
    await pedir({acao: 'salvar', id: st.id, codigo, endpoint: sub.endpoint, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone, avisos: st.lista.filter(a => a.on).map(({id, hora, dias}) => ({id, hora, dias}))});
  }
  const temPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  async function ligar(codigo) {
    if (await Notification.requestPermission() !== 'granted') throw new Error('O celular não deu permissão. Libere as notificações deste site nas configurações do navegador e tente de novo.');
    const st = ler(); st.id = st.id || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    await enviar(st, codigo); Object.assign(st, {ligado: true, pendente: false}); gravar(st); await fotografar();
  }
  async function desligar() {
    const st = ler();
    try { await pedir({acao: 'apagar', id: st.id}); } catch (e) { if (e.status !== 404) throw e; }
    const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) await s.unsubscribe();
    await caches.delete('avisos'); Object.assign(st, {ligado: false, pendente: false, id: null}); gravar(st);
  }

  /* ---------------------------------------------------------------- tela */
  function desenhar(c, msg = '') {
    const st = ler(), pronto = SERVIDOR && temPush();
    const salvar = async (t) => {
      const e = erroNa(st.lista); if (e) return avisar(e);
      if (st.ligado) st.pendente = true; gravar(st); logo(); if (!st.ligado) return desenhar(c, t);
      try { await enviar(st); st.pendente = false; gravar(st); desenhar(c, t); } catch (er) { desenhar(c, `Guardei aqui, mas falta mandar ao servidor: ${er.message} Tento de novo quando você abrir o aplicativo.`); }
    };
    const avisar = t => { const a = c.querySelector('#avmsg'); a.textContent = t; a.scrollIntoView({block: 'center'}); };
    c.innerHTML = `<div class="dincaixa">${st.ligado ? '<b>🔔 Avisos ligados neste celular</b><div class="dinacoes"><button id="avteste">Mandar um teste</button><button id="avdesliga">Desligar avisos</button></div>'
        : pronto ? '<b>🔕 Avisos desligados neste celular</b><form id="avliga" novalidate><label for="avcod">Código de ativação</label><input id="avcod" type="text" autocomplete="off" autocapitalize="none"><button class="principal">Ligar avisos</button></form>'
        : SERVIDOR ? '<b>Este navegador não recebe avisos</b><small>Abra pelo ícone do aplicativo na tela inicial do celular. No iPhone, só funciona depois de "Adicionar à Tela de Início".</small>' : '<b>🔕 Quase pronto</b><small>Falta ligar o servidor que manda os avisos. Você já pode deixar os horários do seu jeito.</small>'}</div>
      <p class="dinaviso" id="avmsg" role="status">${esc(msg)}</p>
      <h3>Meus horários <small>${(n => `${n} ${n === 1 ? 'ligado' : 'ligados'}`)(st.lista.filter(a => a.on).length)}</small></h3>
      ${st.lista.map((a, i) => `<div class="dincaixa avitem${a.on ? '' : ' off'}" data-i="${i}"><div class="dinlinha"><label class="check"><input type="checkbox" data-on${a.on ? ' checked' : ''} aria-label="Ligar este aviso"></label><input type="time" value="${esc(a.hora)}" aria-label="Horário"><button data-x aria-label="Excluir este aviso">✕</button></div>
        <select aria-label="Sobre o quê">${Object.entries(AvisosTexto.TIPOS).map(([k, n]) => `<option value="${k}"${k === a.tipo ? ' selected' : ''}>${n}</option>`).join('')}</select>
        <div class="chips">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button class="chip${a.dias.includes(d) ? ' on' : ''}" data-d="${d}" aria-pressed="${a.dias.includes(d)}">${DIAS[d]}</button>`).join('')}</div></div>`).join('')}
      ${st.lista.length < MAX ? '<button class="sec" id="avmais">＋ Outro horário</button>' : ''}
      <button class="principal" id="avsalvar">Salvar horários</button>
      ${dicaPe()}`;
    const linha = b => st.lista[b.closest('.avitem').dataset.i];
    c.querySelectorAll('[data-on]').forEach(b => b.onchange = () => { linha(b).on = b.checked; b.closest('.avitem').classList.toggle('off', !b.checked); });
    c.querySelectorAll('input[type=time]').forEach(b => b.onchange = () => { linha(b).hora = b.value; });
    c.querySelectorAll('.avitem select').forEach(b => b.onchange = () => { linha(b).tipo = b.value; });
    c.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const a = linha(b), d = Number(b.dataset.d), tem = a.dias.includes(d); a.dias = tem ? a.dias.filter(x => x !== d) : [...a.dias, d]; b.classList.toggle('on', !tem); b.setAttribute('aria-pressed', !tem); });
    c.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (!confirm('Excluir este aviso?')) return; st.lista.splice(b.closest('.avitem').dataset.i, 1); salvar('Aviso excluído.'); });
    c.querySelector('#avsalvar').onclick = () => salvar('Horários salvos.');
    const on = (id, f) => { const b = c.querySelector(id); if (b) b.onclick = f; };
    on('#avmais', () => { st.lista.push({id: 'a' + Date.now().toString(36), tipo: 'agua', hora: '15:30', dias: [...TODOS], on: true}); salvar('Aviso criado. Ajuste o horário e salve.'); });
    on('#avteste', async () => { avisar('Mandando…'); try { await fotografar({teste: Date.now()}); await pedir({acao: 'testar', id: st.id}); avisar('Mandei. O aviso deve chegar em alguns segundos.'); } catch (e) { avisar(e.message); } });
    on('#avdesliga', async () => { if (!confirm('Desligar os avisos neste celular?')) return; try { await desligar(); desenhar(c, 'Avisos desligados.'); } catch (e) { avisar(e.message); } });
    const f = c.querySelector('#avliga');
    if (f) f.onsubmit = async e => { e.preventDefault(); const cod = c.querySelector('#avcod').value.trim(); if (!cod) return avisar('Digite o código de ativação.'); const er = erroNa(st.lista); if (er) return avisar(er); gravar(st); avisar('Ligando…'); try { await ligar(cod); desenhar(c, 'Avisos ligados. Mande um teste para conferir.'); } catch (x) { avisar(x.message); } };
  }
  const dicaPe = () => '<p class="dica">Se você já fez o que o aviso ia lembrar, ele sugere outra coisa que falta ou só diz que está tudo em dia, sem som. No aviso há o botão <b>Adiar 30 min</b>. O horário pode atrasar alguns minutos.</p>';

  function iniciar() {
    const st = ler();
    navigator.serviceWorker?.addEventListener('message', e => { if (e.data && e.data.ir) abrir(e.data.ir); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && ler().ligado) fotografar().catch(() => {}); });
    ['click', 'change', 'submit'].forEach(t => document.addEventListener(t, () => { if (ler().ligado) logo(); }));
    if (!st.ligado || !SERVIDOR) return;
    logo();
    // o endereço de envio pode mudar e uma mudança de horário pode não ter chegado: confirma ao abrir
    enviar(st).then(() => { const x = ler(); x.pendente = false; gravar(x); }).catch(e => { if (e.status === 403) { const x = ler(); x.ligado = false; gravar(x); } });
  }
  /** só abre telas que os avisos conhecem */
  function abrir(ir) { if (['hoje', 'trabalho', 'leitura', 'estudo', 'alimentacao', 'alimagua', 'dincontas', 'dinresumo', 'rotina'].includes(ir)) tela(ir); }
  function aoAbrir() { const m = location.hash.match(/^#ir=(\w+)$/); if (!m) return false; history.replaceState(null, '', location.pathname); abrir(m[1]); return true; }
  return {pronto: !!SERVIDOR, desenhar, iniciar, aoAbrir, contas: {erroNa, PADRAO}};
})();
