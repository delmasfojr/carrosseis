/* ✍️ Resolver com a caneta (aba 📝 Questões): vídeo 9:16 de resolução feito no celular com a S Pen.
   Cena 1 (CHAMADA): câmera da frente em tela cheia + a questão num cartão embaixo ("bora resolver?").
   Cena 2 (LOUSA): a questão em cima (~30%) e a lousa quadriculada embaixo; só a caneta risca (dedo e palma não),
                   o botão da S Pen apaga. A câmera desliga; o microfone continua.
   Cena 3 (ENCERRAMENTO, opcional): a câmera volta em tela cheia, sem a questão, para a despedida.
   Na lousa, tocar na questão a amplia, e a S Pen risca em cima dela (sublinhar dados, circular a alternativa);
   esses riscos aparecem também na questão pequena e saem no vídeo.
   Uma gravação só (canvas 1080×1920 + microfone → MediaRecorder): sai um MP4 pronto para salvar/compartilhar.
   Dá para usar a lousa sem gravar (treino). O gabarito aparece só na tela, nunca no vídeo. */
import {desenharTraco, novoId, espDe, reconhecer, virarForma, desfazerForma, MEXEU_DESFAZ, contorno} from './tinta.js';
import {videoComVozLimpa} from './som-limpo.js';

const W = 1080, H = 1920, NAVY = '#0F1B2D', LAR = '#FF7A00', CREME = '#FFF6E6';
let Q_H = 600;                         // altura da faixa da questão na cena 2 (0 = questão escondida: lousa na tela toda)
let Q_CARD = 600;                      // altura da faixa quando a questão aparece: acompanha o card (até ~40% da tela)
/* cores: as 6 do atalho (as últimas escolhidas, guardadas) + o banco 🎨 com todas */
const CORES_PADRAO = [NAVY, LAR, '#D62828', '#1E9E4A', '#1F6FEB', '#7B2CBF'];
const BANCO = [
  ['Escuras', ['#0F1B2D', '#000000', '#3D4451', '#6C757D', '#5C3B1E', '#7A1F1F']],
  ['Quentes', ['#FF7A00', '#FFB000', '#FFD60A', '#D62828', '#E63973', '#B5179E']],
  ['Frias', ['#1E9E4A', '#2EC4B6', '#06A3DA', '#1F6FEB', '#3A0CA3', '#7B2CBF']],
  ['Suaves', ['#94D82D', '#8FD3FE', '#FF8FAB', '#FFC6A5', '#C8B6FF', '#A0522D']]];
const CHAVE_ESP = 'resolverEsp', CHAVE_CORES = 'resolverCores', CHAVE_AUTO = 'resolverAutoForma', CHAVE_CAMZ = 'resolverCamAbre';
const coresAtalho = () => { try { const c = JSON.parse(localStorage.getItem(CHAVE_CORES)); if (Array.isArray(c) && c.length) return c.slice(0, 6); } catch {} return [...CORES_PADRAO]; };
/* câmera da frente: pede o sensor inteiro (4:3) e em alta. Em 16:9 o celular já corta as laterais da selfie,
   e aí "afastar" só encolhia a mesma imagem. 0 = enche a tela; 1 = imagem inteira na largura (mostra mais de você). */
// zoom: true = pede ao Chrome o zoom da própria câmera (sem isso ele nem aparece em getCapabilities).
// Tenta 4:3 obrigatório; se a câmera recusar, aceita o que vier.
const CAM_4X3 = {facingMode: 'user', width: {ideal: 1920}, height: {ideal: 1440}, aspectRatio: {exact: 4 / 3}, frameRate: {ideal: 30}, zoom: true};
const CAM_LIVRE = {facingMode: 'user', width: {ideal: 1920}, height: {ideal: 1440}, frameRate: {ideal: 30}, zoom: true};
async function pedirCamera(comMic) {
  let erro;
  for (const v of [CAM_4X3, CAM_LIVRE, {facingMode: 'user'}]) {
    try { return await navigator.mediaDevices.getUserMedia({video: v, ...(comMic ? {audio: MIC} : {})}); }
    catch (e) { erro = e; if (e.name === 'NotAllowedError') break; }
  }
  throw erro;
}
let zCam = null;  // zoom da própria câmera: {tr, min, max, base} (base = como ela abre)
const ZOOMS_CAM = [0, .5, 1], NOMES_CAM = ['normal', 'aberta', 'máxima'];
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
#resolver .cor{width:34px;height:34px;padding:0;border-radius:50%;border:3px solid #fff;flex:none}
#resolver .cor.on{outline:3px solid ${LAR};outline-offset:2px}
#resolver #rcores{display:flex;gap:6px}
#resolver #resp{display:flex;align-items:center;gap:6px;min-width:64px;justify-content:center}
#resolver #resp .bol{display:block;border-radius:50%;background:#fff;flex:none}
#resolver .espessura{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:#1b2433;border-radius:16px;padding:12px 16px 14px;box-shadow:0 8px 30px #000a;z-index:3;width:min(94%,380px)}
#resolver .espessura .topo{display:flex;justify-content:space-between;align-items:center;font:700 13px 'Open Sans',sans-serif;margin-bottom:6px}
#resolver .espessura .previa{height:84px;background:#fff;border-radius:12px;display:flex;align-items:center;justify-content:center;margin-bottom:12px}
#resolver .espessura .previa i{display:block;border-radius:999px;width:70%}
#resolver .espessura input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:34px;background:transparent;margin:0}
#resolver .espessura input[type=range]::-webkit-slider-runnable-track{height:16px;background:linear-gradient(to top left,#8b98ad 50%,transparent 51%) bottom/100% 100% no-repeat}
#resolver .espessura input[type=range]::-moz-range-track{height:12px;border-radius:6px;background:#5b6880}
#resolver .espessura input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:32px;height:32px;margin-top:-8px;border-radius:50%;background:var(--c,#FF7A00);border:4px solid #fff;box-shadow:0 2px 8px #000a}
#resolver .espessura input[type=range]::-moz-range-thumb{width:26px;height:26px;border-radius:50%;background:var(--c,#FF7A00);border:4px solid #fff}
#resolver .espessura .rapidas{display:flex;justify-content:space-between;margin-top:8px}
#resolver .espessura .rapidas button{padding:6px 10px;font-size:12px}
#resolver .banco{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:#1b2433;border-radius:16px;padding:12px 14px;box-shadow:0 8px 30px #000a;z-index:3;width:min(94%,380px)}
#resolver .banco h4{margin:6px 0 4px;font:700 12px 'Open Sans',sans-serif;opacity:.7;text-transform:uppercase}
#resolver .banco .grade{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;justify-items:center}
#resolver .banco .cor{width:40px;height:40px}
#resolver .banco .linha{display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:12px}
#resolver .banco input[type=color]{width:54px;height:38px;border:0;padding:0;background:none}
#resolver.cheia .topo,#resolver.cheia #rposi,#resolver.cheia .acoes,#resolver.cheia .aviso{display:none!important}
#resolver.cheia #rferr{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;padding:4px 6px;gap:5px}
#resolver.cheia #rferr button{padding:6px 9px;font-size:12px;flex:none}
#resolver.cheia #rferr .cor{width:28px;height:28px}
#resolver:not(.cheia) #rparar{display:none!important}
#resolver.cheia #rcheia{order:-2}
#resolver.cheia #rparar{order:-3}
#resolver .palco{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative}
#resolver canvas{max-width:100%;max-height:100%;aspect-ratio:9/16;touch-action:none;background:${CREME};border-radius:6px}
#resolver .rec{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:#D62828;padding:3px 10px;border-radius:20px;font:700 13px sans-serif;pointer-events:none}
#resolver .gab{position:absolute;left:12px;right:12px;top:12px;background:#fff;color:${NAVY};border-radius:12px;padding:12px 14px;font-size:15px;white-space:pre-wrap;box-shadow:0 6px 20px #0008;max-height:60%;overflow:auto}
#resolver .gab b{color:${LAR}}
#resolver .fim{position:absolute;inset:0;background:#000d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px}
#resolver .fim video{max-height:62%;max-width:100%;border-radius:8px;background:#000}
#resolver .fim .linha{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#resolver .fim p{color:#fff;margin:0;text-align:center;max-width:90%}
#resolver .fim .som-info{color:#fff;font-size:14px}
#resolver .fim button:disabled{opacity:.5}
#resolver .aviso{font-size:12px;opacity:.75;text-align:center;padding:0 10px 6px}
`;

let espN = 22, autoForma = false, camZ = 0, seguraTimer = null;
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
      <button id="rparar" class="grava" hidden>⏹ Parar</button><span id="rcores"></span><button id="rbanco" title="banco de cores">🎨</button>
      <button id="resp" title="espessura da caneta"><i class="bol"></i><span></span></button><button id="rborr">🧽</button><button id="rdesf">↶</button><button id="rzoom" title="voltar ao tamanho normal">🔍 1×</button><button id="rant">◀</button><span id="rnum">1/1</span><button id="rprox">▶</button><button id="rpag">📄 Nova</button><button id="rq" class="on" title="mostrar ou esconder a questão em cima da lousa">🙈 Esconder questão</button><button id="ramp" title="questão em tela cheia, para riscar nela">🔎 Questão grande</button><button id="rauto" title="ligado: todo desenho grande vira forma ao soltar a caneta. Desligado: segure a caneta parada no fim do traço">📐 Formas: segurar</button><button id="rcheia" title="esconde as barras e aumenta a lousa">⛶ Tela cheia</button>
    </div>
    <div class="rbar" id="rposi"><button data-pos="0">⬆️ Em cima</button><button data-pos="0.5">↕️ Meio</button><button data-pos="1">⬇️ Embaixo</button></div>
    <div class="rbar acoes">
      <button id="rcamz" title="afastar a câmera da frente (aparece mais de você)">🔭 Câmera 1×</button>
      <button id="rlousa" class="lar">✍️ Ir para a lousa</button>
      <button id="rfim" hidden>🎥 Encerramento</button>
      <button id="rgrava" class="grava">⏺ Gravar</button>
    </div>
    <div class="aviso" id="raviso">Cena 1: faça a chamada olhando para a câmera. Arraste a questão com o dedo para onde quiser. Depois toque em “Ir para a lousa”.</div>`;
  document.body.appendChild(ui);
  $('.rtit').textContent = q.titulo || '';
  cv = ui.querySelector('canvas'); cx = cv.getContext('2d');
  fundo = document.createElement('canvas'); fundo.width = W; fundo.height = H; fx = fundo.getContext('2d');
  ampliada = false; notas = []; vz = 1; vx = vy = 0; paginas = [[]]; pag = 0; atual = null; cor = NAVY; esp = espDe(22); borracha = false; gravando = false; cena = 'chamada';
  video = document.createElement('video'); video.muted = true; video.playsInline = true;

  img = new Image(); img.crossOrigin = 'anonymous';
  await new Promise(ok => { img.onload = ok; img.onerror = ok; img.src = dados.img; });
  img = aparar(img);
  // faixa da questão do tamanho do recorte (questão curta = mais lousa), entre 300 e 640 px
  Q_CARD = Q_H = img.naturalWidth ? Math.round(Math.min(760, Math.max(300, encaixe(img.naturalWidth, img.naturalHeight, W - 88, 680)[1] + 80))) : 300;

  $('#rx').onclick = fechar;
  $('#rgab').onclick = mostrarGabarito;
  $('#rlousa').onclick = irParaLousa;
  $('#rfim').onclick = irParaEncerramento;
  $('#ramp').onclick = () => ampliar(!ampliada);
  $('#rgrava').onclick = () => gravando ? parar() : gravar();
  pintarCores();
  $('#rbanco').onclick = abrirBanco;
  autoForma = localStorage.getItem(CHAVE_AUTO) === '1'; mostrarAuto();
  $('#rauto').onclick = () => { autoForma = !autoForma; localStorage.setItem(CHAVE_AUTO, autoForma ? '1' : '0'); mostrarAuto(); };
  $('#rcheia').onclick = () => telaCheia(!ui.classList.contains('cheia'));
  $('#rparar').onclick = () => { telaCheia(false); parar(); };
  camZ = ZOOMS_CAM.includes(+localStorage.getItem(CHAVE_CAMZ)) ? +localStorage.getItem(CHAVE_CAMZ) : 0; mostrarCamZ();
  $('#rcamz').onclick = () => { camZ = ZOOMS_CAM[(ZOOMS_CAM.indexOf(camZ) + 1) % ZOOMS_CAM.length]; localStorage.setItem(CHAVE_CAMZ, camZ); aplicarZoomCam(); };
  espN = Math.min(100, Math.max(1, +localStorage.getItem(CHAVE_ESP) || 22)); esp = espDe(espN); mostrarEsp();
  $('#resp').onclick = abrirEspessura;
  $('#rborr').onclick = () => { borracha = !borracha; $('#rborr').classList.toggle('on', borracha); marcarCor(); };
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
    Q_H = Q_H ? 0 : Q_CARD; ampliar(false);
    $('#rq').textContent = Q_H ? '🙈 Esconder questão' : '👁 Mostrar questão'; $('#rq').classList.toggle('on', !!Q_H);
    limitarVista(); redesenharFundo();
  };
  ui.querySelectorAll('[data-pos]').forEach(b => b.onclick = () => moverCartao(+b.dataset.pos));
  moverCartao(posCartao);
  ligarCaneta();
  document.addEventListener('fullscreenchange', saiuDaTelaCheia);
  redesenharFundo();
  laco = requestAnimationFrame(quadro);
  await ligarCamera();  // pode esperar a permissão: o quadro já está desenhando
}

async function ligarCamera() {
  try {
    stream = await pedirCamera(true);
  } catch (e) {
    try { stream = await navigator.mediaDevices.getUserMedia({audio: MIC}); } catch { stream = null; }
    if (ui) $('#raviso').textContent = 'Não consegui abrir a câmera' + (stream ? '' : ' nem o microfone') + ': ' + e.message;
  }
  if (!ui) { stream?.getTracks().forEach(t => t.stop()); stream = null; return; }  // fechou antes de a câmera abrir
  if (stream) stream.getVideoTracks().forEach(prepararZoom);
  if (stream && stream.getVideoTracks().length && cena === 'chamada') {
    video.srcObject = stream; await video.play().catch(() => {});
    mostrarCamZ();  // agora se sabe o tamanho real: avisa se a câmera não abre mais
  }
}
function desligarCamera() {
  camVid?.getTracks().forEach(t => t.stop()); camVid = null;
  if (stream) stream.getVideoTracks().forEach(t => { t.stop(); stream.removeTrack(t); });
  video.srcObject = null;
}
/* encerramento: pede só o vídeo de novo (o microfone que está gravando continua o mesmo) */
async function religarCamera() {
  try {
    camVid = await pedirCamera(false);
  } catch (e) { if (ui) $('#raviso').textContent = 'Não consegui abrir a câmera: ' + e.message; return; }
  if (!ui || cena !== 'fim') { camVid.getTracks().forEach(t => t.stop()); camVid = null; return; }
  camVid.getVideoTracks().forEach(prepararZoom);
  video.srcObject = camVid; await video.play().catch(() => {});
}
/* zoom da própria câmera (ex.: selfie larga da Samsung): "normal" = como ela abre; "máxima" = o mínimo que ela deixa */
function prepararZoom(tr) {
  zCam = null;
  try {
    const z = tr.getCapabilities?.().zoom, base = tr.getSettings?.().zoom;
    if (z && z.min != null) zCam = {tr, min: z.min, max: z.max, base: base ?? Math.max(1, z.min)};
  } catch {}
  aplicarZoomCam();
  video.addEventListener('loadedmetadata', mostrarCamZ, {once: true});
}
function aplicarZoomCam() {
  if (!zCam || zCam.tr.readyState !== 'live' || zCam.min >= zCam.base - .01) return mostrarCamZ();
  const z = +(zCam.base + (zCam.min - zCam.base) * camZ).toFixed(2);
  zCam.tr.applyConstraints({advanced: [{zoom: z}]}).catch(() => {}).finally(() => setTimeout(mostrarCamZ, 300));
}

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
  // cartão da questão (se não estiver escondida)
  if (Q_H) {
    c.fillStyle = '#fff'; retArred(c, 24, 24, W - 48, Q_H - 40, 22); c.fill();
    c.strokeStyle = '#D9DDE3'; c.lineWidth = 2; c.stroke();
    desenharQuestao(c, 44, 44, W - 88, Q_H - 80);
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
    if (video.videoWidth) {  // câmera cobrindo a tela toda, espelhada (como selfie)
      // camZ abre o ângulo: vai de "enche a tela" até "imagem inteira na largura". A câmera fica colada em cima,
      // e a sobra embaixo é uma faixa navy lisa com o @ (é onde o cartão da questão fica na chamada)
      const {k} = escalaCam(), vw = video.videoWidth * k, vh = video.videoHeight * k;
      const y = vh < H - 1 ? 0 : (H - vh) / 2;
      cx.save(); cx.translate(W, 0); cx.scale(-1, 1);
      cx.imageSmoothingQuality = 'high';
      cx.drawImage(video, (W - vw) / 2, y, vw, vh); cx.restore();
      if (vh < H - 120) {
        cx.fillStyle = LAR; cx.fillRect(0, vh, W, 6);
        if (cena === 'fim' || !img.naturalWidth) {
          cx.font = '700 46px "Open Sans", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
          cx.fillStyle = '#fff'; cx.fillText('@DELMAOSIMPLIFICA', W / 2, vh + (H - vh) / 2); cx.textAlign = 'left';
        }
      }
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
  } else {
    cx.drawImage(fundo, 0, 0);
    if (atual) { cx.save(); aplicarVista(cx); desenharTraco(cx, atual); cx.restore(); }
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
  paginas[pag] = paginas[pag].filter(t => !toca(t, p, raio));
  if (paginas[pag].length !== antes) redesenharFundo();
}
function apagarNota(u) {
  const raio = 30 * UQ / geoAmp().iw;
  notas = notas.filter(t => !toca(t, u, raio));
}
/* a borracha encosta no traço? (formas usam o contorno, e cada lado conta inteiro, não só as pontas) */
function toca(t, p, raio) {
  const c = contorno(t), lim = raio + t.esp / 2;
  if (c.length === 1) return Math.hypot(c[0][0] - p[0], c[0][1] - p[1]) < lim;
  for (let i = 1; i < c.length; i++) {
    const a = c[i - 1], b = c[i], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const k = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
    if (Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy) < lim) return true;
  }
  return false;
}
function ligarCaneta() {
  let apagando = false;
  let arrasto = null;  // {dy}: arrastando o cartão da questão na cena do rosto
  cv.addEventListener('pointerdown', e => {
    if (cena === 'chamada' && img.naturalWidth) {
      const p = ponto(e), c = cartao();
      if (p[1] > c.y - 110 && p[1] < c.y + c.ih + 40) { e.preventDefault(); cv.setPointerCapture(e.pointerId); arrasto = {dy: p[1] - c.y}; }
      return;
    }
    if (cena !== 'lousa') return;
    $('.banco')?.remove(); $('.espessura')?.remove();
    const p = ponto(e);
    if (e.pointerType === 'touch' && !ampliada && p[1] >= Q_H) { dedoDesce(e); return; }
    // questão grande: a caneta risca nela; o dedo (um toque) volta para a lousa
    if (ampliada) {
      if (e.pointerType === 'touch') { if (performance.now() - ultToque > 400 && (e.width || 0) <= 45) ampliar(false); return; }
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      const {x0, y0, iw} = geoAmp(), u = k => [(k[0] - x0) * UQ / iw, (k[1] - y0) * UQ / iw, k[2]];
      apagando = borracha || (e.buttons & 2) || (e.buttons & 32);
      if (apagando) { apagarNota(u(p)); return; }
      atual = {id: novoId(), tipo: 'caneta', cor, esp: esp * UQ / iw, base: esp * UQ / iw, pr: e.pointerType === 'pen', pts: [u(p)], amp: u, esc: UQ / iw};
      armarForma(atual);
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
    atual = {id: novoId(), tipo: 'caneta', cor, esp: esp / vz, base: esp / vz, pr: e.pointerType === 'pen', pts: [paraPagina(p)], esc: 1 / vz};
    armarForma(atual);
  });
  cv.addEventListener('pointermove', e => {
    if (arrasto) { const c = cartao(); moverCartao((ponto(e)[1] - arrasto.dy - c.yMin) / Math.max(1, c.yMax - c.yMin)); return; }
    if (e.pointerType === 'touch') { dedoMove(e); return; }
    if (atual || apagando) canetaEm = performance.now();
    if (apagando && e.buttons) {
      if (ampliada) { const {x0, y0, iw} = geoAmp(); eventos(e).forEach(k => { const p = ponto(k); apagarNota([(p[0] - x0) * UQ / iw, (p[1] - y0) * UQ / iw]); }); }
      else eventos(e).forEach(k => apagarEm(paraPagina(ponto(k))));
      return;
    }
    if (!atual) return;
    for (const k of eventos(e)) {
      let p = ponto(k);
      if (atual.amp) p = atual.amp(p); else { p[1] = Math.max(Q_H + 4, p[1]); p = paraPagina(p); }
      empurrar(atual, p);
    }
  });
  const soltar = e => {
    if (e && e.pointerType === 'touch') { dedos.delete(e.pointerId); if (dedos.size < 2) pinca = null; }
    apagando = false; arrasto = null;
    if (!atual) return;
    clearTimeout(seguraTimer);
    // modo "📐 Formas: auto": desenho grande vira forma ao soltar (letras e números pequenos continuam traço)
    if (autoForma && !atual.formado && atual.pts.length > 3) {
      const xs = atual.pts.map(q => q[0]), ys = atual.pts.map(q => q[1]);
      const tam = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / atual.esc;
      const f = tam >= 110 && reconhecer(atual.pts);
      if (f) virarForma(atual, f);
    }
    delete atual.antes; delete atual.esc;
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
/* ponto novo no traço. Parou a caneta no fim (~0,5 s) → vira forma (como nas Notas da Samsung);
   se a caneta voltar a andar depois disso, volta a ser traço comum. */
function empurrar(t, p) {
  if (t.formado) {
    const o = t.antes.onde;
    if (Math.hypot(p[0] - o[0], p[1] - o[1]) < MEXEU_DESFAZ * t.esc) return;
    desfazerForma(t);
  }
  const u = t.pts[t.pts.length - 1], d = Math.hypot(p[0] - u[0], p[1] - u[1]) / t.esc;
  if (d < 1.2) return;      // pontinhos colados só fazem o traço tremer
  t.pts.push(p);
  if (d > 3) armarForma(t);
}
function armarForma(t) {
  clearTimeout(seguraTimer);
  if (!t || t.formado) return;
  seguraTimer = setTimeout(() => {
    if (atual !== t || t.pts.length < 4) return;
    const f = reconhecer(t.pts);
    if (f) { virarForma(t, f); if (navigator.vibrate) navigator.vibrate(15); }
  }, 550);
}

/* ---------- cores ---------- */
function pintarCores() {
  $('#rcores').innerHTML = coresAtalho().map(c => `<button class="cor" data-cor="${c}" style="background:${c}" title="${c}"></button>`).join('');
  $('#rcores').querySelectorAll('[data-cor]').forEach(b => b.onclick = () => escolherCor(b.dataset.cor));
  marcarCor();
}
function marcarCor() {
  if ($('#resp .bol')) mostrarEsp();
  ui.querySelectorAll('.cor').forEach(b => b.classList.toggle('on', !borracha && b.dataset.cor?.toLowerCase() === cor.toLowerCase()));
}
function escolherCor(c, doBanco) {
  cor = c; borracha = false; $('#rborr').classList.remove('on');
  if (doBanco) {  // cor nova entra no atalho (as 6 últimas)
    const l = coresAtalho().filter(x => x.toLowerCase() !== c.toLowerCase());
    if (l.length === coresAtalho().length) { l.unshift(c); localStorage.setItem(CHAVE_CORES, JSON.stringify(l.slice(0, 6))); pintarCores(); }
  }
  marcarCor();
}
function abrirBanco() {
  const ja = $('.banco'); if (ja) return ja.remove();
  $('.espessura')?.remove();
  const d = document.createElement('div'); d.className = 'banco';
  d.innerHTML = BANCO.map(([n, cs]) => `<h4>${n}</h4><div class="grade">${cs.map(c => `<button class="cor" data-cor="${c}" style="background:${c}"></button>`).join('')}</div>`).join('') +
    `<div class="linha"><label>Outra cor: <input type="color" value="${cor}"></label><button id="rbfecha">Fechar</button></div>`;
  d.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => { escolherCor(b.dataset.cor, true); d.remove(); });
  d.querySelector('input').onchange = e => { escolherCor(e.target.value.toUpperCase(), true); d.remove(); };
  d.querySelector('#rbfecha').onclick = () => d.remove();
  $('.palco').appendChild(d); marcarCor();
}
/* ---------- espessura: bolinha deslizando na barra (1 a 100, mesma escala do Estúdio) ---------- */
function mostrarEsp() {
  const b = $('#resp'), d = Math.max(4, Math.min(22, 3 + espN * .22));
  const bol = b.querySelector('.bol'); bol.style.width = bol.style.height = d + 'px'; bol.style.background = borracha ? '#fff' : cor;
  b.querySelector('span').textContent = espN;
}
function abrirEspessura() {
  const ja = $('.espessura'); if (ja) return ja.remove();
  $('.banco')?.remove();
  const d = document.createElement('div'); d.className = 'espessura';
  d.innerHTML = `<div class="topo"><span>Espessura da caneta</span><b></b></div><div class="previa"><i></i></div>
    <input type="range" min="1" max="100" step="1" value="${espN}">
    <div class="rapidas">${[[6, 'Fininha'], [14, 'Fina'], [22, 'Média'], [34, 'Grossa'], [55, 'Pincel']].map(([n, t]) => `<button data-n="${n}">${t}</button>`).join('')}<button id="rok" class="lar">OK</button></div>`;
  const r = d.querySelector('input');
  const pinta = () => {
    // prévia no tamanho em que o traço aparece na tela (o canvas de 1080 px é mostrado menor)
    const k = cv.getBoundingClientRect().width / W, px = Math.max(2, esp * k * (ampliada ? 1 : vz));
    const i = d.querySelector('.previa i'); i.style.height = px + 'px'; i.style.background = cor;
    d.querySelector('.topo b').textContent = espN; r.style.setProperty('--c', cor);
  };
  const muda = n => { espN = Math.min(100, Math.max(1, Math.round(n))); esp = espDe(espN); r.value = espN; localStorage.setItem(CHAVE_ESP, espN); mostrarEsp(); pinta(); };
  r.oninput = () => muda(+r.value);
  d.querySelectorAll('[data-n]').forEach(b => b.onclick = () => muda(+b.dataset.n));
  d.querySelector('#rok').onclick = () => d.remove();
  $('.palco').appendChild(d); pinta();
}
function mostrarAuto() { const b = $('#rauto'); b.textContent = autoForma ? '📐 Formas: auto' : '📐 Formas: segurar'; b.classList.toggle('on', autoForma); }
function escalaCam() {
  const vw = video.videoWidth || 1, vh = video.videoHeight || 1;
  const kc = Math.max(W / vw, H / vh), kl = Math.min(kc, W / vw);  // kl: largura inteira (sem cortar as laterais)
  return {k: kc + (kl - kc) * camZ, kc, kl};
}
function mostrarCamZ() {
  if (!ui) return;
  const {kc, kl} = escalaCam(), semImagem = video.videoWidth && kl >= kc - .001;
  const semZoom = !zCam || zCam.min >= zCam.base - .01, sem = semImagem && semZoom;
  $('#rcamz').textContent = '🔭 Câmera ' + NOMES_CAM[ZOOMS_CAM.indexOf(camZ)] + (sem && camZ ? ' (no limite)' : '');
  $('#rcamz').classList.toggle('on', camZ !== 0);
  // diagnóstico: se o zoom não abrir no celular, uma foto desta linha diz o porquê
  let info = $('#rinfo');
  if (!info) { info = document.createElement('div'); info.id = 'rinfo'; info.className = 'aviso'; $('#raviso').after(info); }
  const st = zCam?.tr.getSettings?.() || {};
  info.hidden = cena === 'lousa';
  info.textContent = video.videoWidth ? `Câmera: ${video.videoWidth}×${video.videoHeight}` +
    (zCam ? ` · zoom da câmera ${zCam.min}–${zCam.max}, abriu em ${zCam.base}, agora ${st.zoom ?? '?'}` : ' · a câmera não oferece zoom') +
    (semImagem ? ' · imagem sem sobra nas laterais' : ' · imagem com sobra nas laterais') : '';
}

/* ---------- tela cheia: só a lousa e uma barra fina de ferramentas ---------- */
function telaCheia(v) {
  if (!ui) return;
  ui.classList.toggle('cheia', !!v);
  $('#rcheia').textContent = v ? '↙ Sair' : '⛶ Tela cheia';
  try {
    if (v && !document.fullscreenElement) ui.requestFullscreen?.({navigationUI: 'hide'})?.catch(() => {});
    if (!v && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch {}
}
function saiuDaTelaCheia() { if (ui && !document.fullscreenElement && ui.classList.contains('cheia')) telaCheia(false); }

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
  cena = 'lousa'; desligarCamera(); redesenharFundo();
  $('#rlousa').hidden = true; $('#rposi').hidden = true; $('#rferr').hidden = false; $('#rfim').hidden = false; $('#rcamz').hidden = true; if ($('#rinfo')) $('#rinfo').hidden = true;
  $('#raviso').textContent = 'Cena 2: só a S Pen risca (o dedo não). Botão da caneta = borracha. Toque na questão para ampliar e riscar nela; um toque com o dedo volta. Dois dedos = zoom na lousa. Desenhe uma forma e segure a caneta parada no fim: ela vira círculo, reta, triângulo… No fim, 🎥 Encerramento volta para a câmera.';
}
function irParaEncerramento() {
  if (atual) return;
  ampliar(false); telaCheia(false); cena = 'fim';
  $('#rferr').hidden = true; $('#rfim').hidden = true; $('#rcamz').hidden = false;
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
  $('.rec').hidden = false; $('#rgrava').textContent = '⏹ Parar'; $('#rparar').hidden = false;
  try { wake = await navigator.wakeLock?.request('screen'); } catch {}
}
async function parar() {
  if (!rec) return;
  const fim = new Promise(ok => { rec.onstop = ok; });
  rec.stop(); await fim;
  gravando = false; $('.rec').hidden = true; $('#rgrava').textContent = '⏺ Gravar'; $('#rparar').hidden = true;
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
  cancelAnimationFrame(laco); clearTimeout(seguraTimer);
  document.removeEventListener('fullscreenchange', saiuDaTelaCheia);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (stream) stream.getTracks().forEach(t => t.stop());
  camVid?.getTracks().forEach(t => t.stop()); camVid = null;
  stream = null; rec = null; gravando = false;
  ui.remove(); ui = null;
  if (q && q.aoFim) q.aoFim();
}

window.Resolver = {abrir, resolvidas, latexLegivel};
