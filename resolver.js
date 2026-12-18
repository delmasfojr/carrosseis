/* ✍️ Resolver com a caneta (aba 📝 Questões): vídeo 9:16 de resolução feito no celular com a S Pen.
   Cena 1 (CHAMADA): câmera da frente em tela cheia + a questão num cartão embaixo ("bora resolver?").
   Cena 2 (LOUSA): a questão em cima (~30%) e a lousa quadriculada embaixo; só a caneta risca (dedo e palma não),
                   o botão da S Pen apaga. A câmera desliga; o microfone continua.
   Cena 3 (ENCERRAMENTO, opcional): a câmera volta em tela cheia, sem a questão, para a despedida.
   Na lousa, tocar na questão a amplia, e a S Pen risca em cima dela (sublinhar dados, circular a alternativa);
   esses riscos aparecem também na questão pequena e saem no vídeo.
   Uma gravação só (canvas 1080×1920 + microfone → MediaRecorder): sai um MP4 pronto para salvar/compartilhar.
   Dá para usar a lousa sem gravar (treino). O gabarito aparece só na tela, nunca no vídeo. */
import {desenharTraco, novoId, espDe} from './tinta.js';
import {videoComVozLimpa} from './som-limpo.js';

const W = 1080, H = 1920, NAVY = '#0F1B2D', LAR = '#FF7A00', CREME = '#FFF6E6';
let Q_H = 600;                         // onde a lousa começa na cena 2 (faixa do rosto + faixa da questão; 0 = lousa na tela toda)
let Q_CARD = 600;                      // altura da faixa quando a questão aparece: acompanha o card (até ~40% da tela)
let qVis = true;                       // questão visível em cima da lousa
const FAIXA = 540;                     // tela dividida: altura da faixa do rosto, em cima de tudo
const CORES = [NAVY, LAR, '#D62828'];
const TIPOS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4',
  'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const tipo = () => TIPOS.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
const CHAVE_FEITAS = 'questoesResolvidas';
/* microfone cru: com eco/ruído/ganho automático ligados o Android grava em "modo ligação" (voz abafada, robótica,
   sobe e desce). A limpeza boa vem depois, em som-limpo.js (a mesma do gravador). */
const CHAVE_SOM = 'resolverSom';
const SONS = [['original', 'Original'], ['leve', 'Leve'], ['medio', 'Médio'], ['normal', 'Forte']];
const MIC = {echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1};

export const resolvidas = () => { try { return new Set(JSON.parse(localStorage.getItem(CHAVE_FEITAS) || '[]')); } catch { return new Set(); } };
function marcarResolvida(id) { const s = resolvidas(); s.add(id); localStorage.setItem(CHAVE_FEITAS, JSON.stringify([...s])); }

/* gabarito das nossas listas vem em LaTeX: deixa legível na tela */
function latexLegivel(s) {
  let t = String(s || '');
  t = t.replace(/\\[dt]?frac\s*(\d)\s*(\d)/g, '$1/$2');
  for (let i = 0; i < 4; i++) t = t.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)');
  const SUP = {0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻'};
  t = t.replace(/\^\{?(-?\d+)\}?/g, (_, n) => [...n].map(c => SUP[c]).join('')).replace(/\\to\b/g, '→');
  return t.replace(/\\\\|\\ /g, '\n').replace(/\\(text|mathrm|textbf|mathbf|operatorname)\{([^{}]*)\}/g, '$2')
    .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)').replace(/\\cdot|\\times/g, '·').replace(/\\div/g, '÷')
    .replace(/\\le(q)?\b/g, '≤').replace(/\\ge(q)?\b/g, '≥').replace(/\\neq?\b/g, '≠').replace(/\\approx/g, '≈')
    .replace(/\\pi\b/g, 'π').replace(/\\infty/g, '∞').replace(/\\mathbb\s*\{?([NZQRC])\}?/g, '$1').replace(/\\in\b/g, '∈')
    .replace(/\\%/g, '%').replace(/\\,|\\;|\\!|~/g, ' ').replace(/\{,\}/g, ',').replace(/\\(left|right)/g, '')
    .replace(/\\[a-zA-Z]+/g, '').replace(/[{}$]/g, '').replace(/[ \t]+/g, ' ').trim();
}

const CSS = `
#resolver{position:fixed;inset:0;z-index:70;background:#111;color:#fff;display:flex;flex-direction:column;font-family:'Open Sans',system-ui,sans-serif;user-select:none;-webkit-user-select:none}
#resolver .rbar{display:flex;gap:8px;align-items:center;padding:8px 10px;flex:none;flex-wrap:wrap;justify-content:center}
#resolver .rbar.topo{justify-content:space-between;flex-wrap:nowrap}
#resolver .rtit{font-weight:700;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;text-align:center}
#resolver button{border:0;border-radius:10px;padding:9px 12px;font:700 14px 'Open Sans',sans-serif;background:#2a3446;color:#fff;cursor:pointer}
#resolver button.on{outline:3px solid ${LAR}}
#resolver button.grava{background:#D62828;min-width:120px}
#resolver button.lar{background:${LAR}}
#resolver [hidden]{display:none!important}
#resolver button:disabled{opacity:.35}
#resolver #rnum{font:700 14px 'Open Sans',sans-serif;min-width:34px;text-align:center}
#resolver .apagado{opacity:.35;pointer-events:none}
#resolver .cor{width:34px;height:34px;padding:0;border-radius:50%;border:3px solid #fff}
#resolver .palco{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative}
#resolver canvas{max-width:100%;max-height:100%;aspect-ratio:9/16;touch-action:none;background:${CREME};border-radius:6px}
#resolver .rec{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:#D62828;padding:3px 10px;border-radius:20px;font:700 13px sans-serif;pointer-events:none}
#resolver .gab,#rcamtela{position:absolute;left:12px;right:12px;top:12px;background:#fff;color:${NAVY};border-radius:12px;padding:12px 14px;font-size:15px;white-space:pre-wrap;box-shadow:0 6px 20px #0008;max-height:60%;overflow:auto}
#resolver .gab b{color:${LAR}}
#resolver .fim{position:absolute;inset:0;background:#000d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px}
#resolver .fim video{max-height:62%;max-width:100%;border-radius:8px;background:#000}
#resolver .fim .linha{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#resolver .fim p{color:#fff;margin:0;text-align:center;max-width:90%}
#resolver .fim .som-info{color:#fff;font-size:14px}
#resolver .fim button:disabled{opacity:.5}
#rcamtela{max-height:92%!important;text-align:center}
#rcamtela .qr svg{width:210px;height:210px;display:block;margin:8px auto}
#rcamtela .link{display:block;word-break:break-all;font-size:11px;opacity:.6;margin-bottom:6px}
#rcamtela #rcamest{display:block;margin:8px 0;color:${NAVY}}
#resolver .aviso{font-size:12px;opacity:.75;text-align:center;padding:0 10px 6px}
`;

let notas = [], camVid = null, ampliada = false, ultToque = 0, vz = 1, vx = 0, vy = 0, ui, cv, cx, fundo, fx, img, q, video, stream, rec, partes, cena, paginas, pag, atual, cor, esp, borracha, gravando, t0, laco, wake;
const $ = s => ui.querySelector(s);

/** abre a tela. dados = {id, img (url do recorte), titulo, gabarito (texto), aoFim()} */
export async function abrir(dados) {
  if (ui) return;
  q = dados;
  if (!document.getElementById('resolver-css')) {
    const st = document.createElement('style'); st.id = 'resolver-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  ui = document.createElement('div'); ui.id = 'resolver';
  ui.innerHTML = `
    <div class="rbar topo"><button id="rx">✕</button><div class="rtit"></div><button id="rgab">👁 Gabarito</button></div>
    <div class="palco"><canvas width="${W}" height="${H}"></canvas><div class="rec" hidden>● REC 0:00</div></div>
    <div class="rbar" id="rferr" hidden>
      ${CORES.map((c, i) => `<button class="cor${i ? '' : ' on'}" data-cor="${c}" style="background:${c}"></button>`).join('')}
      <button id="resp" title="espessura">✏️ média</button><button id="rborr">🧽</button><button id="rdesf">↶</button><button id="rzoom" title="voltar ao tamanho normal">🔍 1×</button><button id="rant">◀</button><span id="rnum">1/1</span><button id="rprox">▶</button><button id="rpag">📄 Nova</button><button id="rq" class="on" title="mostrar ou esconder a questão em cima da lousa">🙈 Esconder questão</button><button id="ramp" title="questão em tela cheia, para riscar nela">🔎 Questão grande</button>
    </div>
    <div class="rbar" id="rposi"><button data-pos="0">⬆️ Em cima</button><button data-pos="0.5">↕️ Meio</button><button data-pos="1">⬇️ Embaixo</button></div>
    <div class="rbar">
      <button id="rcam" title="usar outro celular como câmera">📱 Câmera</button>
      <button id="rrosto" hidden title="como o rosto aparece na lousa">👤 Bolinha</button>
      <button id="rlousa" class="lar">✍️ Ir para a lousa</button>
      <button id="rfim" hidden>🎥 Encerramento</button>
      <button id="rgrava" class="grava">⏺ Gravar</button>
    </div>
    <div class="aviso" id="raviso">Cena 1: faça a chamada olhando para a câmera. Arraste a questão com o dedo para onde quiser. Depois toque em “Ir para a lousa”.</div>`;
  document.body.appendChild(ui);
  $('.rtit').textContent = q.titulo || '';
  cv = ui.querySelector('canvas'); cx = cv.getContext('2d');
  fundo = document.createElement('canvas'); fundo.width = W; fundo.height = H; fx = fundo.getContext('2d');
  ampliada = false; qVis = true; notas = []; vz = 1; vx = vy = 0; paginas = [[]]; pag = 0; atual = null; cor = NAVY; esp = espDe(22); borracha = false; gravando = false; cena = 'chamada';
  video = document.createElement('video'); video.muted = true; video.playsInline = true;

  img = new Image(); img.crossOrigin = 'anonymous';
  await new Promise(ok => { img.onload = ok; img.onerror = ok; img.src = dados.img; });
  img = aparar(img);
  // faixa da questão do tamanho do recorte (questão curta = mais lousa), entre 300 e 640 px
  Q_CARD = img.naturalWidth ? Math.round(Math.min(760, Math.max(300, encaixe(img.naturalWidth, img.naturalHeight, W - 88, 680)[1] + 80))) : 300;
  medirTopo();

  $('#rx').onclick = fechar;
  $('#rgab').onclick = mostrarGabarito;
  $('#rlousa').onclick = irParaLousa;
  $('#rfim').onclick = irParaEncerramento;
  $('#ramp').onclick = () => ampliar(!ampliada);
  $('#rgrava').onclick = () => gravando ? parar() : gravar();
  ui.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => {
    cor = b.dataset.cor; borracha = false; ui.querySelectorAll('#rferr button').forEach(x => x.classList.remove('on')); b.classList.add('on');
  });
  const ESPS = [['fina', 12], ['média', 22], ['grossa', 38]];
  let ie = 1;
  $('#resp').onclick = () => { ie = (ie + 1) % 3; esp = espDe(ESPS[ie][1]); $('#resp').textContent = '✏️ ' + ESPS[ie][0]; };
  $('#rborr').onclick = () => { borracha = !borracha; $('#rborr').classList.toggle('on', borracha); };
  $('#rdesf').onclick = () => { (ampliada ? notas : paginas[pag]).pop(); redesenharFundo(); };
  // páginas: ◀ ▶ andam entre as páginas; "Nova" cria uma página logo depois da atual
  const irPag = n => { if (n < 0 || n >= paginas.length) return; pag = n; atual = null; redesenharFundo(); atualizarPag(); };
  $('#rant').onclick = () => irPag(pag - 1);
  $('#rprox').onclick = () => irPag(pag + 1);
  $('#rpag').onclick = () => { if (!paginas[pag].length) return; paginas.splice(pag + 1, 0, []); irPag(pag + 1); };
  atualizarPag();
  $('#rzoom').onclick = () => { vz = 1; vx = vy = 0; limitarVista(); redesenharFundo(); };
  // questão em cima da lousa: aparece ou some (sumindo, a lousa ocupa a tela toda; os traços ficam onde estão)
  $('#rq').onclick = () => {
    if (atual) return;
    qVis = !qVis; ampliar(false);
    $('#rq').textContent = qVis ? '🙈 Esconder questão' : '👁 Mostrar questão'; $('#rq').classList.toggle('on', qVis);
    medirTopo(); limitarVista(); redesenharFundo();
  };
  $('#rcam').onclick = abrirPareamento;
  $('#rrosto').onclick = () => {
    if (atual) return;
    const i = ROSTOS.findIndex(r => r[0] === rosto);
    rosto = ROSTOS[(i + 1) % ROSTOS.length][0]; localStorage.setItem(CHAVE_ROSTO, rosto);
    atualizarRosto(); medirTopo(); limitarVista(); redesenharFundo();
  };
  atualizarRosto();
  if (localStorage.getItem('resolver-codigo')) ligarPeerR();  // já pareou antes: o outro celular volta sozinho
  ui.querySelectorAll('[data-pos]').forEach(b => b.onclick = () => moverCartao(+b.dataset.pos));
  moverCartao(posCartao);
  ligarCaneta();
  redesenharFundo();
  laco = requestAnimationFrame(quadro);
  await ligarCamera();  // pode esperar a permissão: o quadro já está desenhando
}

async function ligarCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({  // com o outro celular ligado, aqui só o microfone
      video: remotoOk() ? false : {facingMode: 'user', width: {ideal: 1280}, height: {ideal: 720}, frameRate: {ideal: 30}},
      audio: MIC});
  } catch (e) {
    try { stream = await navigator.mediaDevices.getUserMedia({audio: MIC}); } catch { stream = null; }
    if (ui) $('#raviso').textContent = 'Não consegui abrir a câmera' + (stream ? '' : ' nem o microfone') + ': ' + e.message;
  }
  if (!ui) { stream?.getTracks().forEach(t => t.stop()); stream = null; return; }  // fechou antes de a câmera abrir
  if (stream && stream.getVideoTracks().length && cena === 'chamada') { video.srcObject = stream; await video.play().catch(() => {}); }
}
function desligarCamera() {
  camVid?.getTracks().forEach(t => t.stop()); camVid = null;
  if (stream) stream.getVideoTracks().forEach(t => { t.stop(); stream.removeTrack(t); });
  video.srcObject = null;
}
/* encerramento (ou a câmera do outro celular caiu na chamada): pede só o vídeo de novo (o microfone continua o mesmo) */
async function religarCamera() {
  if (remotoOk() || camVid || cena === 'lousa') return;
  try {
    camVid = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'user', width: {ideal: 1280}, height: {ideal: 720}, frameRate: {ideal: 30}}});
  } catch (e) { if (ui) $('#raviso').textContent = 'Não consegui abrir a câmera: ' + e.message; return; }
  if (!ui || cena === 'lousa' || remotoOk()) { camVid.getTracks().forEach(t => t.stop()); camVid = null; return; }
  video.srcObject = camVid; await video.play().catch(() => {});
}

/* ---------- câmera em outro celular (a mesma ponte PeerJS do Estúdio) ----------
   Este celular espera com um código fixo; o outro abre aparelho.html#r.código (QR code) e manda só o vídeo.
   O som continua no microfone deste (perto da boca, sem atraso). A ligação fica viva entre uma questão e outra. */
const STUN = [{urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']}, {urls: 'stun:stun.cloudflare.com:3478'}];
const CHAVE_ROSTO = 'resolverRosto';
const ROSTOS = [['bolinha', '👤 Bolinha'], ['dividida', '👤 Tela dividida'], ['nada', '👤 Sem rosto']];
let rosto = ROSTOS.some(r => r[0] === localStorage.getItem(CHAVE_ROSTO)) ? localStorage.getItem(CHAVE_ROSTO) : 'bolinha';
let peerR = null, camRemota = null, chamadaR = null, estadoR = '', bolinha = null;
const vidRemoto = document.createElement('video'); vidRemoto.muted = true; vidRemoto.playsInline = true;
const remotoOk = () => !!(camRemota && camRemota.getVideoTracks().some(t => t.readyState === 'live') && vidRemoto.videoWidth
  && (!chamadaR?.peerConnection || chamadaR.peerConnection.connectionState === 'connected'));
const codigoR = () => {
  let c = localStorage.getItem('resolver-codigo');
  if (!c) {
    const l = 'abcdefghjkmnpqrstuvwxyz23456789';
    c = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => l[b % l.length]).join('');
    localStorage.setItem('resolver-codigo', c);
  }
  return c;
};
const lerTurn = () => localStorage.getItem('estudio-turn') || '';
const b64 = v => btoa(encodeURIComponent(v)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const linkCamera = () => new URL('aparelho.html', location.href).href + '#r.' + codigoR() + (lerTurn() ? '~' + b64(lerTurn()) : '');
function carregarScript(src, pronto) {
  if (pronto()) return Promise.resolve(true);
  return new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(pronto()); s.onerror = () => ok(false); document.head.appendChild(s); });
}
function avisoR(t) {
  estadoR = t;
  const e = ui && $('#rcamest'); if (e) e.textContent = t;
}
async function ligarPeerR() {
  if (peerR && !peerR.destroyed) return;
  if (!(await carregarScript('vendor/peerjs.min.js', () => !!window.Peer))) return avisoR('Sem a biblioteca de conexão (sem internet?).');
  let ice = STUN;
  try {
    const v = lerTurn().trim();
    if (v) { let l = /^https:\/\//.test(v) ? await (await fetch(v)).json() : JSON.parse(v); if (l && !Array.isArray(l)) l = l.iceServers || [l]; if (Array.isArray(l)) ice = STUN.concat(l); }
  } catch {}
  if (peerR && !peerR.destroyed) return;
  peerR = new window.Peer('delmao-resolver-' + codigoR(), {debug: 0, config: {iceServers: ice}});
  avisoR('Ligando…');
  peerR.on('open', () => avisoR(remotoOk() ? '✅ Câmera do outro celular ligada.' : 'Esperando o outro celular… Leia o QR code com ele.'));
  peerR.on('error', e => avisoR(e.type === 'unavailable-id' ? 'O Resolver já está aberto em outra aba deste celular. Feche a outra.'
    : e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' ? 'Sem internet para parear. Confira o Wi-Fi.' : 'Conexão: ' + e.type));
  peerR.on('disconnected', () => setTimeout(() => peerR && !peerR.destroyed && peerR.reconnect(), 2000));
  peerR.on('connection', conn => conn.on('open', () => { try { conn.send({t: 'msg', texto: '✅ Câmera ligada no celular da caneta. Pode deixar este de pé, apontado para você.'}); } catch {} }));
  peerR.on('call', call => {
    call.answer();
    call.on('stream', s => {
      try { chamadaR && chamadaR !== call && chamadaR.close(); } catch {}
      chamadaR = call; camRemota = s; vidRemoto.srcObject = s;
      vidRemoto.play().catch(() => {});
      const pronto = () => {
        if (chamadaR !== call || !remotoOk()) return;
        avisoR('✅ Câmera do outro celular ligada.');
        if (!ui) return;
        if (camVid || video.srcObject) desligarCamera();  // a câmera da frente deste celular não precisa mais
        $('#rcamtela')?.remove();
        atualizarRosto(); medirTopo(); limitarVista(); redesenharFundo();
      };
      vidRemoto.videoWidth ? pronto() : vidRemoto.addEventListener('loadedmetadata', pronto, {once: true});
      // a rede caiu (ou o outro celular fechou): a imagem congelaria no vídeo, então o rosto some na hora;
      // se a rede voltar, ele volta
      const pc = call.peerConnection;
      pc?.addEventListener('connectionstatechange', () => {
        if (chamadaR !== call) return;
        if (pc.connectionState === 'connected') pronto();
        else if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
          if (pc.connectionState !== 'disconnected') { try { call.close(); } catch {} }
          caiuR(call);
        }
      });
    });
    call.on('close', () => { if (chamadaR === call) { chamadaR = null; camRemota = null; vidRemoto.srcObject = null; } caiuR(call); });
  });
}
function caiuR() {
  avisoR('A câmera do outro celular caiu. Ela tenta voltar sozinha.');
  if (!ui) return;
  atualizarRosto(); medirTopo(); limitarVista(); redesenharFundo();
  religarCamera();  // na chamada/encerramento, volta a câmera da frente deste celular
}
async function abrirPareamento() {
  if ($('#rcamtela')) return $('#rcamtela').remove();
  const d = document.createElement('div'); d.id = 'rcamtela';
  d.innerHTML = `<b>📱 Outro celular como câmera</b>
<div class="qr"></div><small class="link"></small>
No outro celular: leia o QR code, abra no Chrome e toque em “Usar como câmera”. Deixe-o de pé, apontado para você.
O som continua no microfone deste celular. Na lousa, o botão 👤 troca entre bolinha, tela dividida e sem rosto.
<b id="rcamest"></b>
<button id="rcamok" class="lar">OK</button>`;
  $('.palco').appendChild(d);
  d.querySelector('.link').textContent = linkCamera();
  d.querySelector('#rcamest').textContent = estadoR;
  d.querySelector('#rcamok').onclick = () => d.remove();
  if (await carregarScript('vendor/qrcode.js', () => !!window.qrcode)) {
    const qr = window.qrcode(0, 'M'); qr.addData(linkCamera()); qr.make();
    d.querySelector('.qr').innerHTML = qr.createSvgTag({cellSize: 5, margin: 2, scalable: true});
  }
  ligarPeerR();
}
function atualizarRosto() {
  const b = ui && $('#rrosto'); if (!b) return;
  b.hidden = !remotoOk() || cena === 'chamada' || cena === 'fim';
  b.textContent = ROSTOS.find(r => r[0] === rosto)[1];
  $('#rcam').classList.toggle('on', remotoOk());
}
const faixaRosto = () => cena === 'lousa' && rosto === 'dividida' && remotoOk() ? FAIXA : 0;
function medirTopo() { Q_H = faixaRosto() + (qVis ? Q_CARD : 0); }
/* bolinha do rosto: posição guardada (centro, 0–1); o dedo arrasta */
const RB = 170;
function geoBolinha() {
  if (!bolinha) { try { bolinha = JSON.parse(localStorage.getItem('resolverBolinha')); } catch {} bolinha ||= {x: (W - RB - 30) / W, y: (H - RB - 30) / H}; }
  return {x: Math.min(W - RB - 10, Math.max(RB + 10, bolinha.x * W)), y: Math.min(H - RB - 10, Math.max(RB + 10, bolinha.y * H))};
}
/* desenha o vídeo cobrindo o retângulo (corta o que sobra; rosto costuma ficar no terço de cima) */
function cobrir(c, v, x, y, w, h, altoY = .5) {
  const k = Math.max(w / v.videoWidth, h / v.videoHeight), vw = v.videoWidth * k, vh = v.videoHeight * k;
  c.drawImage(v, x + (w - vw) / 2, y + (h - vh) * altoY, vw, vh);
}
function desenharRosto(c, emBolinha) {
  if (!remotoOk() || rosto === 'nada') return;
  if (!emBolinha && rosto === 'dividida') {
    c.save(); c.beginPath(); c.rect(0, 0, W, FAIXA); c.clip();
    c.fillStyle = NAVY; c.fillRect(0, 0, W, FAIXA);
    cobrir(c, vidRemoto, 0, 0, W, FAIXA, .35);
    c.restore();
    c.fillStyle = LAR; c.fillRect(0, FAIXA - 6, W, 6);
    return;
  }
  const {x, y} = geoBolinha();
  c.save();
  c.shadowColor = '#0006'; c.shadowBlur = 24;
  c.beginPath(); c.arc(x, y, RB + 10, 0, Math.PI * 2); c.fillStyle = LAR; c.fill();
  c.shadowColor = 'transparent';
  c.beginPath(); c.arc(x, y, RB + 4, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
  c.beginPath(); c.arc(x, y, RB - 2, 0, Math.PI * 2); c.clip();
  c.fillStyle = NAVY; c.fillRect(x - RB, y - RB, RB * 2, RB * 2);
  cobrir(c, vidRemoto, x - RB, y - RB, RB * 2, RB * 2, .4);
  c.restore();
}
const naBolinha = p => { if (rosto === 'nada' || !remotoOk() || (rosto === 'dividida' && !ampliada)) return false; const g = geoBolinha(); return Math.hypot(p[0] - g.x, p[1] - g.y) < RB + 10; };

/* tira a margem branca do recorte (muitas questões têm alternativas curtas e sobra branco à direita):
   assim a questão aparece maior no vídeo. Devolve um canvas com naturalWidth/naturalHeight, como uma imagem. */
function aparar(im) {
  if (!im.naturalWidth) return im;
  const w = im.naturalWidth, h = im.naturalHeight, k = document.createElement('canvas');
  k.width = w; k.height = h;
  const g = k.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0);
  let d; try { d = g.getImageData(0, 0, w, h).data; } catch { return im; }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return im;
  const m = 14; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
  const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
  const cc = c.getContext('2d'); cc.fillStyle = '#fff'; cc.fillRect(0, 0, c.width, c.height);
  cc.drawImage(im, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  c.naturalWidth = c.width; c.naturalHeight = c.height;
  return c;
}

/* posição do cartão da questão na cena do rosto: 0 = colado em cima, 1 = colado embaixo (fica guardada) */
let posCartao = Math.min(1, Math.max(0, +(localStorage.getItem('resolverPos') ?? 1)));
function cartao() {
  const [iw, ih] = encaixe(img.naturalWidth || 1, img.naturalHeight || 1, W - 120, 620);
  const yMin = 140, yMax = H - ih - 80;              // etiqueta fica 100 px acima da imagem
  return {iw, ih, yMin, yMax, y: yMin + (yMax - yMin) * posCartao};
}
function moverCartao(v) {
  posCartao = Math.min(1, Math.max(0, v)); localStorage.setItem('resolverPos', posCartao.toFixed(3));
  ui.querySelectorAll('[data-pos]').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.pos - posCartao) < .02));
}

/* ---------- desenho do quadro ---------- */
function encaixe(iw, ih, w, h) { const k = Math.min(w / iw, h / ih, 2.2); return [iw * k, ih * k]; }
function retArred(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
function etiqueta(c, txt, x, y) {
  c.font = '700 34px "Open Sans", sans-serif';
  const w = c.measureText(txt).width + 40;
  c.fillStyle = NAVY; retArred(c, x, y, w, 56, 28); c.fill();
  c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(txt, x + 20, y + 29);
}
function desenharQuestao(c, x, y, w, h) {
  if (!img.naturalWidth) return;
  const [iw, ih] = encaixe(img.naturalWidth, img.naturalHeight, w, h);
  c.drawImage(img, x + (w - iw) / 2, y, iw, ih);
  riscosQuestao(c, x + (w - iw) / 2, y, iw, ih);
  return ih;
}
/* riscos feitos na questão grande: guardados numa régua fixa (largura da questão = UQ), então servem nos dois tamanhos.
   (A tinta tem medidas em pixels; por isso a régua tem o tamanho da questão grande, e não 0–1.) */
const UQ = 1000;
function geoAmp() {
  const [iw, ih] = encaixe(img.naturalWidth || 1, img.naturalHeight || 1, W - 80, H - 160);
  return {x0: (W - iw) / 2, y0: (H - ih) / 2, iw, ih};
}
function riscosQuestao(c, x0, y0, iw, ih, comAtual) {
  if (!notas.length && !comAtual) return;
  c.save();
  c.beginPath(); c.rect(x0 - 20, y0 - 20, iw + 40, ih + 40); c.clip();
  c.translate(x0, y0); c.scale(iw / UQ, iw / UQ);
  for (const t of notas) desenharTraco(c, t);
  if (comAtual && atual) desenharTraco(c, atual);
  c.restore();
}
function ampliar(v) {
  ampliada = !!v && !!img.naturalWidth;
  ultToque = performance.now();
  const b = ui && $('#ramp'); if (b) { b.textContent = ampliada ? '↩ Voltar à lousa' : '🔎 Questão grande'; b.classList.toggle('on', ampliada); }
  ui && ['#rant', '#rprox', '#rpag', '#rzoom', '#rq'].forEach(s => $(s).disabled = ampliada || (s === '#rant' && pag === 0) || (s === '#rprox' && pag === paginas.length - 1));
  if (!ampliada) redesenharFundo();
}
/* ---------- zoom da lousa (dois dedos): vz = aumento, (vx, vy) = canto da parte da página que aparece.
   O vídeo mostra o que aparece na tela. Os traços ficam guardados em coordenadas da página. */
const LH = () => H - Q_H;
function limitarVista() {
  vz = Math.min(4, Math.max(1, vz));
  vx = Math.min(W - W / vz, Math.max(0, vx)); vy = Math.min(LH() - LH() / vz, Math.max(0, vy));
  const b = ui && $('#rzoom'); if (b) b.textContent = '🔍 ' + (Math.round(vz * 10) / 10).toString().replace('.', ',') + '×';
}
function paraPagina(p) { return [p[0] / vz + vx, (p[1] - Q_H) / vz + vy + Q_H, p[2]]; }
function aplicarVista(c) {
  c.beginPath(); c.rect(0, Q_H, W, LH()); c.clip();
  c.translate(0, Q_H); c.scale(vz, vz); c.translate(-vx, -vy - Q_H);
}
/* cena 2: questão + lousa + traços já terminados (fica pronto num canvas de fundo; cada quadro só cola) */
function redesenharFundo() {
  const c = fx;
  c.fillStyle = CREME; c.fillRect(0, 0, W, H);
  // cartão da questão (se não estiver escondida), abaixo da faixa do rosto quando a tela é dividida
  const F = faixaRosto();
  if (qVis) {
    c.fillStyle = '#fff'; retArred(c, 24, F + 24, W - 48, Q_CARD - 40, 22); c.fill();
    c.strokeStyle = '#D9DDE3'; c.lineWidth = 2; c.stroke();
    desenharQuestao(c, 44, F + 44, W - 88, Q_CARD - 80);
  }
  // lousa quadriculada (com o zoom)
  c.save(); aplicarVista(c);
  c.fillStyle = '#fff'; c.fillRect(0, Q_H, W, H - Q_H);
  c.strokeStyle = '#E6F1FF'; c.lineWidth = 2;
  c.beginPath();
  for (let x = 40; x < W; x += 60) { c.moveTo(x, 0); c.lineTo(x, H); }
  for (let y = 40; y < H; y += 60) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
  for (const t of paginas[pag]) desenharTraco(c, t);
  c.restore();
  if (Q_H) { c.fillStyle = LAR; c.fillRect(0, Q_H - 6, W, 6); }
  if (paginas.length > 1) { c.font = '700 26px "Open Sans", sans-serif'; c.fillStyle = '#8892a0'; c.textAlign = 'right'; c.fillText(`página ${pag + 1}`, W - 24, H - 24); c.textAlign = 'left'; }
}
function quadro() {
  laco = requestAnimationFrame(quadro);
  if (cena === 'chamada' || cena === 'fim') {
    cx.fillStyle = NAVY; cx.fillRect(0, 0, W, H);
    if (remotoOk()) cobrir(cx, vidRemoto, 0, 0, W, H);  // câmera do outro celular (sem espelhar: texto ao fundo sai legível)
    else if (video.videoWidth) {  // câmera cobrindo a tela toda, espelhada (como selfie)
      const k = Math.max(W / video.videoWidth, H / video.videoHeight), vw = video.videoWidth * k, vh = video.videoHeight * k;
      cx.save(); cx.translate(W, 0); cx.scale(-1, 1); cx.drawImage(video, (W - vw) / 2, (H - vh) / 2, vw, vh); cx.restore();
    }
    // cartão com a questão onde o professor escolheu (arrastando ou pelos botões em cima/meio/embaixo)
    if (cena === 'chamada' && img.naturalWidth) {
      const {iw, ih, y} = cartao();
      cx.fillStyle = '#fff'; retArred(cx, 40, y - 30, W - 80, ih + 60, 26); cx.fill();
      cx.drawImage(img, (W - iw) / 2, y, iw, ih);
      etiqueta(cx, q.titulo || 'Bora resolver?', 60, y - 100);
    }
  } else if (ampliada) {  // questão em tela cheia (toque na questão): para ler com calma e riscar nela
    cx.fillStyle = CREME; cx.fillRect(0, 0, W, H);
    const {x0, y0, iw, ih} = geoAmp();
    cx.fillStyle = '#fff'; retArred(cx, 20, y0 - 30, W - 40, ih + 60, 24); cx.fill();
    cx.drawImage(img, x0, y0, iw, ih);
    riscosQuestao(cx, x0, y0, iw, ih, true);
    desenharRosto(cx, true);
  } else {
    cx.drawImage(fundo, 0, 0);
    if (atual) { cx.save(); aplicarVista(cx); desenharTraco(cx, atual); cx.restore(); }
    desenharRosto(cx, false);
  }
  if (gravando) {
    const s = Math.floor((performance.now() - t0) / 1000);
    $('.rec').textContent = `● REC ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
}

const eventos = e => { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; return l.length ? l : [e]; };
/* ---------- caneta: só pen (ou mouse, para testar no PC); dedo e palma não riscam ---------- */
function ponto(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height, e.pointerType === 'pen' ? (e.pressure || .5) : .5];
}
function apagarEm(p) {
  const raio = 30 / vz, antes = paginas[pag].length;
  paginas[pag] = paginas[pag].filter(t => !t.pts.some(a => Math.hypot(a[0] - p[0], a[1] - p[1]) < raio + t.esp / 2));
  if (paginas[pag].length !== antes) redesenharFundo();
}
function apagarNota(u) {
  const raio = 30 * UQ / geoAmp().iw;
  notas = notas.filter(t => !t.pts.some(a => Math.hypot(a[0] - u[0], a[1] - u[1]) < raio + t.esp / 2));
}
function ligarCaneta() {
  let apagando = false;
  let arrasto = null;  // {dy}: arrastando o cartão da questão na cena do rosto
  let arrastoB = null; // {dx, dy}: arrastando a bolinha do rosto na lousa
  cv.addEventListener('pointerdown', e => {
    if (cena === 'chamada' && img.naturalWidth) {
      const p = ponto(e), c = cartao();
      if (p[1] > c.y - 110 && p[1] < c.y + c.ih + 40) { e.preventDefault(); cv.setPointerCapture(e.pointerId); arrasto = {dy: p[1] - c.y}; }
      return;
    }
    if (cena !== 'lousa') return;
    const p = ponto(e);
    // dedo na bolinha do rosto: arrasta (a caneta continua riscando por baixo dela)
    if (e.pointerType !== 'pen' && naBolinha(p) && !atual) {
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      const g = geoBolinha(); arrastoB = {dx: p[0] - g.x, dy: p[1] - g.y}; return;
    }
    if (!ampliada && p[1] < faixaRosto()) return;  // faixa do rosto (tela dividida): nada acontece
    if (e.pointerType === 'touch' && !ampliada && p[1] >= Q_H) { dedoDesce(e); return; }
    // questão grande: a caneta risca nela; o dedo (um toque) volta para a lousa
    if (ampliada) {
      if (e.pointerType === 'touch') { if (performance.now() - ultToque > 400 && (e.width || 0) <= 45) ampliar(false); return; }
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      const {x0, y0, iw} = geoAmp(), u = k => [(k[0] - x0) * UQ / iw, (k[1] - y0) * UQ / iw, k[2]];
      apagando = borracha || (e.buttons & 2) || (e.buttons & 32);
      if (apagando) { apagarNota(u(p)); return; }
      atual = {id: novoId(), tipo: 'caneta', cor, esp: esp * UQ / iw, pr: e.pointerType === 'pen', pts: [u(p)], amp: u};
      return;
    }
    // tocar na questão pequena (dedo ou caneta) amplia
    if (p[1] < Q_H) {
      if (performance.now() - ultToque < 400) return;  // um toque só (alguns aparelhos mandam dois eventos)
      ampliar(true); return; }
    if (e.pointerType === 'touch') return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    // botão lateral da S Pen (barril = 2) ou ponta-borracha (32) apaga
    apagando = borracha || (e.buttons & 2) || (e.buttons & 32);
    canetaEm = performance.now(); dedos.clear(); pinca = null;
    if (apagando) { apagarEm(paraPagina(p)); return; }
    // com zoom, o traço fica mais fino na página (na tela parece do mesmo tamanho): dá para escrever miúdo
    atual = {id: novoId(), tipo: 'caneta', cor, esp: esp / vz, pr: e.pointerType === 'pen', pts: [paraPagina(p)]};
  });
  cv.addEventListener('pointermove', e => {
    if (arrasto) { const c = cartao(); moverCartao((ponto(e)[1] - arrasto.dy - c.yMin) / Math.max(1, c.yMax - c.yMin)); return; }
    if (arrastoB) { const p = ponto(e); bolinha = {x: (p[0] - arrastoB.dx) / W, y: (p[1] - arrastoB.dy) / H}; const g = geoBolinha(); bolinha = {x: g.x / W, y: g.y / H}; return; }
    if (e.pointerType === 'touch') { dedoMove(e); return; }
    if (atual || apagando) canetaEm = performance.now();
    if (apagando && e.buttons) {
      if (ampliada) { const {x0, y0, iw} = geoAmp(); eventos(e).forEach(k => { const p = ponto(k); apagarNota([(p[0] - x0) * UQ / iw, (p[1] - y0) * UQ / iw]); }); }
      else eventos(e).forEach(k => apagarEm(paraPagina(ponto(k))));
      return;
    }
    if (!atual) return;
    if (atual.amp) { for (const k of eventos(e)) atual.pts.push(atual.amp(ponto(k))); return; }
    for (const k of eventos(e)) {
      const p = ponto(k); p[1] = Math.max(Q_H + 4, p[1]); atual.pts.push(paraPagina(p));
    }
  });
  const soltar = e => {
    if (e && e.pointerType === 'touch') { dedos.delete(e.pointerId); if (dedos.size < 2) pinca = null; }
    apagando = false; arrasto = null;
    if (arrastoB) { arrastoB = null; localStorage.setItem('resolverBolinha', JSON.stringify(bolinha)); ultToque = performance.now(); }
    if (!atual) return;
    if (atual.amp) { delete atual.amp; notas.push(atual); atual = null; return; }
    paginas[pag].push(atual); atual = null; redesenharFundo();
  };
  cv.addEventListener('pointerup', soltar);
  cv.addEventListener('pointercancel', soltar);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  // no PC: rodinha do mouse dá zoom na lousa (para testar)
  cv.addEventListener('wheel', e => {
    if (cena !== 'lousa' || ampliada) return;
    const p = ponto(e); if (p[1] < Q_H) return;
    e.preventDefault(); zoomEm(p, vz * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
  }, {passive: false});
}
/* dois dedos: pinça = zoom, arrastar = mover a página. A palma (toque largo) e toques logo depois da caneta não contam. */
const dedos = new Map();
let pinca = null, canetaEm = 0;
function dedoDesce(e) {
  if (performance.now() - canetaEm < 600 || atual || (e.width || 0) > 45) return;
  dedos.set(e.pointerId, ponto(e));
  if (dedos.size === 2) {
    const [a, b] = [...dedos.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    pinca = {d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: vz, alvo: paraPagina(m)};
  }
}
function dedoMove(e) {
  if (!dedos.has(e.pointerId)) return;
  dedos.set(e.pointerId, ponto(e));
  if (!pinca || dedos.size !== 2) return;
  const [a, b] = [...dedos.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  vz = pinca.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinca.d;
  vz = Math.min(4, Math.max(1, vz));
  // o ponto da página que estava entre os dedos continua entre os dedos
  vx = pinca.alvo[0] - m[0] / vz; vy = pinca.alvo[1] - Q_H - (m[1] - Q_H) / vz;
  limitarVista(); redesenharFundo();
}
function zoomEm(p, z) {
  const alvo = paraPagina(p);
  vz = Math.min(4, Math.max(1, z));
  vx = alvo[0] - p[0] / vz; vy = alvo[1] - Q_H - (p[1] - Q_H) / vz;
  limitarVista(); redesenharFundo();
}

/* ---------- cenas e gravação ---------- */
function atualizarPag() {
  $('#rnum').textContent = `${pag + 1}/${paginas.length}`;
  $('#rant').disabled = pag === 0; $('#rprox').disabled = pag === paginas.length - 1;
}
function irParaLousa() {
  cena = 'lousa'; desligarCamera(); medirTopo(); limitarVista(); redesenharFundo(); atualizarRosto();
  $('#rlousa').hidden = true; $('#rposi').hidden = true; $('#rferr').hidden = false; $('#rfim').hidden = false;
  $('#raviso').textContent = 'Cena 2: só a S Pen risca (o dedo não). Botão da caneta = borracha. Toque na questão para ampliar e riscar nela; um toque com o dedo volta. Dois dedos = zoom na lousa. No fim, 🎥 Encerramento volta para a câmera.';
}
function irParaEncerramento() {
  if (atual) return;
  ampliar(false); cena = 'fim'; atualizarRosto();
  $('#rferr').hidden = true; $('#rfim').hidden = true;
  $('#rlousa').hidden = false; $('#rlousa').textContent = '✍️ Voltar à lousa';
  $('#raviso').textContent = 'Encerramento: só você na tela, sem a questão. Despeça-se e toque em ⏹ Parar.';
  religarCamera();
}
async function gravar() {
  if (!stream || !stream.getAudioTracks().length) {
    try { const a = await navigator.mediaDevices.getUserMedia({audio: MIC}); a.getAudioTracks().forEach(t => (stream ||= new MediaStream()).addTrack(t)); }
    catch (e) { return alert('Preciso do microfone para gravar: ' + e.message); }
  }
  const saida = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...stream.getAudioTracks()]);
  const mt = tipo();
  partes = [];
  rec = new MediaRecorder(saida, {...(mt ? {mimeType: mt} : {}), videoBitsPerSecond: 6e6, audioBitsPerSecond: 128000});
  rec.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
  rec.start(1000);
  gravando = true; t0 = performance.now();
  $('.rec').hidden = false; $('#rgrava').textContent = '⏹ Parar';
  try { wake = await navigator.wakeLock?.request('screen'); } catch {}
}
async function parar() {
  if (!rec) return;
  const fim = new Promise(ok => { rec.onstop = ok; });
  rec.stop(); await fim;
  gravando = false; $('.rec').hidden = true; $('#rgrava').textContent = '⏺ Gravar';
  try { await wake?.release(); } catch {} wake = null;
  const ext = (rec.mimeType || '').includes('mp4') ? 'mp4' : 'webm';
  const cru = new Blob(partes, {type: (rec.mimeType || 'video/webm').split(';')[0]});
  rec = null;
  marcarResolvida(q.id);
  const nome = `${(q.titulo || 'Questão').replace(/[\\/:*?"<>|·]+/g, '-').replace(/\s+/g, ' ').trim()} - resolução.${ext}`;
  const fim_ = document.createElement('div'); fim_.className = 'fim';
  $('.palco').appendChild(fim_);
  /* som: o professor escolhe ouvindo (fica guardado para a próxima). Cada versão é feita uma vez só. */
  const versoes = {original: Promise.resolve(cru)};
  const fazer = m => versoes[m] ||= videoComVozLimpa(cru, m);
  let modo = SONS.some(s => s[0] === localStorage.getItem(CHAVE_SOM)) ? localStorage.getItem(CHAVE_SOM) : 'medio';
  let blob = cru, url = '';
  async function mostrar(m) {
    fim_.querySelectorAll('[data-som]').forEach(b => { b.disabled = true; b.classList.toggle('lar', b.dataset.som === m); });
    const v = fim_.querySelector('video'), info = fim_.querySelector('.som-info');
    if (info) info.textContent = '🎙️ Preparando o som…';
    if (!v) fim_.innerHTML = '<b>🎙️ Preparando o som…</b><p>Uns segundos por minuto de vídeo.</p>';
    try { blob = await fazer(m); modo = m; localStorage.setItem(CHAVE_SOM, m); }
    catch (e) { console.warn('limpeza da voz:', e); delete versoes[m]; if (m !== 'original') return mostrar('original'); }
    if (!ui) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    desenharFim();
  }
  function desenharFim() {
    const nomeSom = SONS.find(s => s[0] === modo)[1];
    fim_.innerHTML = `<b>Vídeo pronto (${Math.round(blob.size / 1e6 * 10) / 10} MB)</b><video src="${url}" controls playsinline></video>
      <div class="som-info">Som: ${nomeSom}. Ouça e troque se quiser:</div>
      <div class="linha">${SONS.map(([m, n]) => `<button data-som="${m}" class="${m === modo ? 'lar' : ''}">${n}</button>`).join('')}</div>
      <div class="linha"><button id="rcomp" class="lar">📲 Compartilhar</button><a id="rbaixar" download="${nome}" href="${url}"><button>⬇️ Salvar</button></a></div>
      <div class="linha"><button id="rcont">✍️ Continuar na lousa</button><button id="rsair">Fechar</button></div>`;
    fim_.querySelectorAll('[data-som]').forEach(b => b.onclick = () => b.dataset.som !== modo && mostrar(b.dataset.som));
    fim_.querySelector('#rcomp').onclick = async () => {
      const arq = new File([blob], nome, {type: blob.type});
      if (navigator.canShare && navigator.canShare({files: [arq]})) { try { await navigator.share({files: [arq], title: nome}); } catch {} }
      else fim_.querySelector('#rbaixar').click();
    };
    fim_.querySelector('#rcont').onclick = () => fim_.remove();
    fim_.querySelector('#rsair').onclick = fechar;
  }
  await mostrar(modo);
}
function mostrarGabarito() {
  const ja = $('.gab');
  if (ja) return ja.remove();
  const d = document.createElement('div'); d.className = 'gab';
  d.innerHTML = '<b>Gabarito (só você vê; não sai no vídeo)</b>\n';
  d.appendChild(document.createTextNode(q.gabarito || 'Sem gabarito para esta questão.'));
  d.onclick = () => d.remove();
  $('.palco').appendChild(d);
}
function fechar() {
  if (gravando && !confirm('Parar e descartar a gravação?')) return;
  try { if (rec && rec.state !== 'inactive') rec.stop(); } catch {}
  try { wake?.release(); } catch {}
  cancelAnimationFrame(laco);
  if (stream) stream.getTracks().forEach(t => t.stop());
  camVid?.getTracks().forEach(t => t.stop()); camVid = null;
  stream = null; rec = null; gravando = false;
  ui.remove(); ui = null;
  if (q && q.aoFim) q.aoFim();
}

window.Resolver = {abrir, resolvidas, latexLegivel};
