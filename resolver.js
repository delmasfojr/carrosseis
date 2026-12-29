/* ✍️ Resolver com a caneta (aba 📝 Questões): vídeo 9:16 de resolução feito no celular com a S Pen.
   Cena 1 (CHAMADA): câmera da frente em tela cheia + a questão num cartão embaixo ("bora resolver?").
   Cena 2 (LOUSA): a questão em cima (~30%) e a lousa quadriculada embaixo; só a caneta risca (dedo e palma não),
                   o botão da S Pen apaga. A câmera desliga; o microfone continua.
   Cena 3 (ENCERRAMENTO, opcional): a câmera volta em tela cheia, sem a questão, para a despedida.
   Na lousa, tocar na questão a amplia, e a S Pen risca em cima dela (sublinhar dados, circular a alternativa);
   esses riscos aparecem também na questão pequena e saem no vídeo.
   Uma gravação só (canvas 1080×1920 + microfone → MediaRecorder): sai um MP4 pronto para salvar/compartilhar.
   🙂 Eu na lousa: a câmera continua numa bolinha enquanto ele escreve (arrasta com o dedo; um toque muda o tamanho).
   Com dados.roteiro (aba Roteiros): sem questão obrigatória, a fala de cada bloco aparece acima do quadro (não sai no vídeo).
   Com dados.livre (aba Lousa): sem questão, gabarito nem roteiro; só câmera e lousa. aoGravar/aoSom guardam o vídeo na lista.
   📤 Drive: manda a gravação crua + o texto para a pasta "Delmão - Vídeos para editar" (o PC puxa com puxar_gravacoes.py).
   🖊️ Tablet: mesa.html vira mesa digitalizadora (mesa-celular.js); a gravação continua toda no celular.
   🖼️ Imagem: fotos da galeria ficam numa bandeja; na lousa viram objeto da página (laço), na câmera flutuam (arrasta e pinça).
   Dá para usar a lousa sem gravar (treino). O gabarito aparece só na tela, nunca no vídeo. */
import {desenharTraco, novoId, espDe, espMarca, reconhecer, virarForma, desfazerForma, MEXEU_DESFAZ, pontosReais, mult, aplicar, IDENT} from './tinta.js';
import {videoComVozLimpa} from './som-limpo.js';
import * as Mesa from './mesa-celular.js';
import * as Imagens from './imagens.js';

let W = 1080, H = 1920;  // em pé; deitado (YouTube) = 1920×1080, definido ao abrir
const NAVY = '#0F1B2D', LAR = '#FF7A00', CREME = '#FFF6E6';
let Q_H = 600;                         // altura da faixa da questão na cena 2 (0 = questão escondida: lousa na tela toda)
let Q_CARD = 600;                      // altura da faixa quando a questão aparece: acompanha o card (até ~40% da tela)
/* cores: as 6 do atalho (as últimas escolhidas, guardadas) + o banco 🎨 com todas */
const CORES_PADRAO = [NAVY, LAR, '#D62828', '#1E9E4A', '#1F6FEB', '#7B2CBF'];
const BANCO = [
  ['Escuras', ['#0F1B2D', '#000000', '#3D4451', '#6C757D', '#5C3B1E', '#7A1F1F']],
  ['Quentes', ['#FF7A00', '#FFB000', '#FFD60A', '#D62828', '#E63973', '#B5179E']],
  ['Frias', ['#1E9E4A', '#2EC4B6', '#06A3DA', '#1F6FEB', '#3A0CA3', '#7B2CBF']],
  ['Suaves', ['#94D82D', '#8FD3FE', '#FF8FAB', '#FFC6A5', '#C8B6FF', '#A0522D']]];
const CHAVE_ESP = 'resolverEsp', CHAVE_CORES = 'resolverCores', CHAVE_AUTO = 'resolverAutoForma';
/* ferramentas no estilo das Notas da Samsung: tipos de caneta (cada um guarda a sua espessura), borracha de traço
   ou de área (com tamanho), laço (mover, girar, aumentar, recolorir, copiar, apagar), desfazer/refazer e fundos */
const CANETAS = [['caneta', '🖊️', 'Caneta'], ['tinteiro', '✒️', 'Tinteiro'], ['lapis', '✏️', 'Lápis'], ['marca', '🖍️', 'Marca-texto']];
const FUNDOS = [['grade', '▦ Quadriculado'], ['pauta', '☰ Pautado'], ['pontos', '⠿ Pontilhado'], ['liso', '▢ Liso']];
const CHAVE_ESPS = 'resolverEspTipos', CHAVE_TIPO = 'resolverCaneta', CHAVE_BORR = 'resolverBorracha', CHAVE_FUNDO = 'resolverFundo';
/* efeitos do enunciado na chamada (saem no vídeo) e selo @ do encerramento */
const EFEITOS = [['deslizar', '⬆️ Deslizar'], ['zoom', '💥 Zoom'], ['surgir', '🌫️ Surgir'], ['pulsar', '💓 Pulsar']];
const EFEITOS_SELO = [['pular', '🦘 Pular'], ['deslizar', '➡️ Deslizar'], ['girar', '🌀 Girar'], ['brilho', '✨ Brilho'], ['digitar', '⌨️ Digitar']];
const CHAVE_EFQ = 'resolverEfeitoQ', CHAVE_SELO = 'resolverSelo', CHAVE_SELO_POS = 'resolverSeloPos', CHAVE_EFSELO = 'resolverEfeitoSelo';
const lerJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? {...d, ...v} : d; } catch { return d; } };
const coresAtalho = () => { try { const c = JSON.parse(localStorage.getItem(CHAVE_CORES)); if (Array.isArray(c) && c.length) return c.slice(0, 6); } catch {} return [...CORES_PADRAO]; };
/* câmera da frente: pede o sensor inteiro (4:3) e em alta. Em 16:9 o celular já corta as laterais da selfie,
   A imagem enche a tela (corta só o que sobra). */
// Tenta 4:3 obrigatório; se a câmera recusar, aceita o que vier.
const CAM_4X3 = {facingMode: 'user', width: {ideal: 1920}, height: {ideal: 1440}, aspectRatio: {exact: 4 / 3}, frameRate: {ideal: 30}};
const CAM_LIVRE = {facingMode: 'user', width: {ideal: 1920}, height: {ideal: 1440}, frameRate: {ideal: 30}};
const CAM_DEITADA = {facingMode: 'user', width: {ideal: 1920}, height: {ideal: 1080}, frameRate: {ideal: 30}};
/* ⚡ modo leve (tablet): câmera e vídeo menores e menos quadros desenhados, senão a câmera trava enquanto grava.
   O desenho continua todo nas medidas W×H; só o quadro que vira vídeo encolhe (ESC). A escolha é a mesma do Gravar Reels. */
let leve = false, ESC = 1, ultQuadro = 0;
const menor = v => leve ? {...v, width: {ideal: v.width.ideal * .75}, height: {ideal: v.height.ideal * .75}} : v;
function medirQuadro() {
  leve = Gravador.camLeve(); ESC = leve ? 2 / 3 : 1;
  cv.width = Math.round(W * ESC); cv.height = Math.round(H * ESC); cx.setTransform(ESC, 0, 0, ESC, 0, 0);
  const b = $('#rleve'); b.hidden = !Gravador.ehTablet; b.disabled = !!gravando;
  b.textContent = leve ? '⚡ Câmera leve' : '🎞 Qualidade máxima'; b.classList.toggle('on', leve);
}
async function trocarLeve() {
  if (gravando || ligando) return;
  Gravador.trocarLeve(); medirQuadro(); mesaSujo = true;
  if (!temCam()) return;
  desligarCamera(); await new Promise(r => setTimeout(r, 300));  // dá tempo de o aparelho soltar a câmera
  if (ui && (cena !== 'lousa' || bolha)) await religarCamera();
}
async function pedirCamera(comMic) {
  let erro;
  for (const v of [menor(deit ? CAM_DEITADA : CAM_4X3), menor(CAM_LIVRE), {facingMode: 'user'}]) {
    try { return await navigator.mediaDevices.getUserMedia({video: v, ...(comMic ? {audio: MIC} : {})}); }
    catch (e) { erro = e; if (e.name === 'NotAllowedError') break; }
  }
  throw erro;
}
const TIPOS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4',
  'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const tipo = () => TIPOS.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
const CHAVE_FEITAS = 'questoesResolvidas';
const CHAVE_ZOOM = 'resolverZoom', CHAVE_MESA = 'resolverMesa', CHAVE_BOLHA = 'resolverBolha', CHAVE_BOLHA_POS = 'resolverBolhaPos', PASTA_DRIVE = 'Delmão - Vídeos para editar';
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
#resolver.cheia .topo,#resolver.cheia #rposi,#resolver.cheia .acoes,#resolver.cheia .rfixa,#resolver.cheia .rextra,#resolver.cheia .aviso{display:none!important}
/* barra da lousa em 3 grupos fixos (escrever · cores · lousa): quebram por grupo, nunca botão por botão */
#resolver #rferr{gap:6px 14px;padding:6px 8px}
#resolver .rgrp{display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap}
#resolver #rg-escrever button{min-width:46px;min-height:44px;font-size:18px;padding:6px 10px}
#resolver #rg-escrever #resp{font-size:14px}
#resolver #rg-escrever #rcolar{font-size:14px}
#resolver #rg-lousa button{min-height:42px;padding:6px 11px}
#resolver #rcheia{font-size:18px;min-width:46px}
#resolver.cheia #rferr{padding:4px 6px 6px;gap:5px 12px}
#resolver.cheia #rcheia{font-size:14px}
#resolver:not(.cheia) #rg-parar{display:none!important}
#resolver #rg-parar:has(#rparar[hidden]){display:none}
#resolver .rmais{position:absolute;right:10px;bottom:10px;background:#1b2433;border-radius:16px;padding:12px 14px;box-shadow:0 8px 30px #000a;z-index:4;width:min(94%,320px);display:grid;gap:8px}
#resolver .rmais h4{margin:0 0 2px;font:700 12px 'Open Sans',sans-serif;opacity:.7;text-transform:uppercase}
#resolver .rmais>button{text-align:left;padding:12px;font-size:15px}
#resolver .rmais .linha{display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:4px}
#resolver .rmais .linha span{font-size:12px;opacity:.7}
#resolver #rmaisb.on{background:${LAR}}
@media (max-width:420px){#resolver .rgrp{gap:5px}#resolver .cor{width:32px;height:32px}#resolver #rg-lousa button{padding:6px 8px}#resolver #rant,#resolver #rprox{min-width:34px;padding:6px 4px}#resolver #rnum{min-width:28px}#resolver #rmaisb .rot{display:none}#resolver #rmaisb{min-width:44px;font-size:18px}}
@media (max-width:380px){#resolver #rg-lousa{gap:3px}#resolver #rg-lousa button{padding:6px 6px}#resolver #rmaisb,#resolver #rcheia{min-width:40px}#resolver.cheia #rferr{padding:4px 4px 6px}}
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
/* ajuda em uma linha só; um toque abre o texto inteiro (erro aparece sempre inteiro) */
#resolver .aviso{flex:none;font-size:12px;opacity:.75;text-align:center;padding:0 12px 6px;cursor:pointer}
#resolver .aviso:not(.aberto):not(.erro){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#resolver .aviso.erro{opacity:1;color:#FFB000}
#resolver canvas.sobre{position:absolute;pointer-events:none;background:none;border-radius:0;max-width:none;max-height:none;aspect-ratio:auto}
#resolver .selbar{position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;background:#1b2433;padding:6px;border-radius:14px;box-shadow:0 6px 20px #000a;z-index:3;max-width:96%;flex-wrap:wrap;justify-content:center}
#resolver .selbar span{font:700 12px 'Open Sans',sans-serif;opacity:.8;padding:0 4px;white-space:nowrap}
#resolver .selbar button{padding:7px 10px;font-size:13px}
#resolver .bandeja .fotos{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-height:34vh;overflow:auto}
#resolver .bandeja .fotos button{padding:4px;background:#fff;height:74px;display:flex;align-items:center;justify-content:center}
#resolver .bandeja .fotos canvas{max-width:100%;max-height:100%;aspect-ratio:auto;background:none;border-radius:4px;touch-action:auto}
#resolver .bandeja p{margin:0 0 8px;font-size:13px;opacity:.8}
#resolver .retoma{position:absolute;bottom:46px;left:50%;transform:translateX(-50%);z-index:4;background:${LAR};box-shadow:0 6px 20px #000a;white-space:nowrap}
#resolver .palco:has(.bandeja) .retoma{bottom:auto;top:12px}
#resolver:not(.cheia) #rimg2{display:none}
/* em volta da câmera: zoom colado na imagem → ajustes da cena → linha fixa (trocar de cena · gravar · pausar) */
#resolver .rzcam{flex:none;display:flex;align-items:center;justify-content:center;gap:10px;margin:0;padding:4px 14px 0;font:700 14px 'Open Sans',sans-serif;color:#fff}
#resolver .rzcam input{flex:1;width:auto;max-width:360px;min-width:0;height:28px;margin:0;padding:0;accent-color:${LAR}}
#resolver .rzcam span{min-width:42px;text-align:right}
#resolver .acoes{flex:none;display:block;margin:0}  /* a página tem um .acoes geral (grade com margem) */
#resolver #rposi{padding:6px 10px 2px}
#resolver .rseg{display:flex;gap:2px;background:#2a3446;border-radius:10px;padding:2px}
#resolver .rseg button{white-space:nowrap;padding:8px 10px;border-radius:8px;background:none;font-size:13px}
#resolver .rseg button.on{outline:0;background:${LAR}}
#resolver .rextra{padding:6px 10px 2px}
#resolver .rextra button{flex:0 1 auto;font-size:13px;padding:9px 10px;white-space:nowrap}
#resolver:has(#rposi[hidden]) .soq{display:none}
#resolver .rfixa{flex-wrap:nowrap;padding:6px 10px 8px}
#resolver .rfixa button{flex:1 1 0;max-width:200px;min-width:0;min-height:46px;padding:6px 8px;white-space:nowrap}
#resolver .rfixa .lar{flex-grow:1.35}
#resolver #rmesa{flex:none;white-space:nowrap}
#resolver #rgab{flex:none;white-space:nowrap}
@media (max-width:400px){#resolver #rmesa .rot{display:none}#resolver .rfixa{gap:6px}#resolver .rfixa button{font-size:13px;padding:6px 4px}#resolver .rseg button{padding:8px 8px}#resolver .rextra{gap:5px;padding:6px 6px 2px}#resolver .rextra button{font-size:12px;padding:9px 7px}}
#resolver .tipos .grade{grid-template-columns:repeat(2,1fr)}
#resolver .tipos .canetab{width:100%;padding:12px;font-size:15px;text-align:left}
#resolver .borr .seg2{display:flex;gap:6px;margin-bottom:12px}
#resolver .borr .seg2 button{flex:1;font-size:12px;padding:9px 6px}
#resolver #rtipo{font-size:18px;padding:6px 10px}
#resolver .rtele{flex:none;display:flex;gap:6px;align-items:stretch;padding:0 8px 6px}
#resolver .rtele .fala{flex:1;min-width:0;max-height:24vh;overflow:auto;background:#1b2433;border-radius:12px;padding:8px 12px;font-size:18px;line-height:1.35}
#resolver .rtele .fala small{display:block;font-size:12px;opacity:.75;margin-bottom:2px}
#resolver .rtele .fala small b{color:#FFB000}
#resolver .rtele button{min-width:44px;padding:6px}
#resolver .pareia{position:absolute;inset:0;z-index:6;background:#0b1422f5;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:8px;padding:14px;text-align:center;overflow:auto}
#resolver .pareia p{margin:0;max-width:420px;font-size:14px}
#resolver .pareia .qr{background:#fff;color:#000;border-radius:12px;width:min(52vmin,230px);flex:none}
#resolver .pareia .qr svg{display:block;width:100%;height:auto}
#resolver .pareia .cod{font:700 30px monospace;letter-spacing:6px;color:#FFB000}
/* deitado: quadro 16:9 à esquerda (com a fala em cima) e os botões numa coluna à direita */
#resolver.deit canvas:not(.sobre){aspect-ratio:16/9}
#resolver .rprinc,#resolver .rlado{display:flex;flex-direction:column;min-height:0;min-width:0}
#resolver .rprinc{flex:1}
#resolver .rlado{flex:none}
#resolver .gira{position:absolute;top:8px;left:50%;transform:translateX(-50%);background:${LAR};padding:8px 14px;border-radius:20px;font:700 14px 'Open Sans',sans-serif;white-space:nowrap;pointer-events:none;display:none}
@media (orientation:portrait) and (pointer:coarse){#resolver .gira{display:block}}
@media (orientation:landscape){
#resolver.deit{flex-direction:row}
#resolver.deit .rlado{width:240px;overflow-y:auto;scrollbar-width:thin}
#resolver.deit .rtele{padding:6px}
#resolver.deit .rtele .fala{max-height:26vh;font-size:16px;padding:6px 10px}
#resolver.deit .rlado .rbar{padding:4px 6px;gap:5px}
#resolver.deit .rlado #rferr{padding:4px 6px;gap:5px}
#resolver.deit .rlado .rgrp{gap:4px}
#resolver.deit .rlado #rg-escrever button,#resolver.deit .rlado #rg-lousa button{min-width:38px;min-height:36px;padding:4px 6px;font-size:14px}
#resolver.deit .rlado .cor{width:26px;height:26px}
#resolver.deit .rlado #rcores{gap:4px}
#resolver.deit .rlado #rg-escrever button{min-width:32px;padding:4px 3px}
#resolver.deit .rlado #rg-escrever #resp{min-width:44px;gap:4px}
#resolver.deit .rlado #rbanco{padding:6px}
#resolver.deit .rlado .rfixa button,#resolver.deit .rlado .rextra button{padding:8px 6px;font-size:13px;min-width:0}
#resolver.deit .rlado #rmesa .rot,#resolver.deit .rlado .rtit{display:none}
#resolver.deit .rlado .rfixa{flex-wrap:wrap}
#resolver.deit .rlado .rfixa button{min-height:40px;max-width:none}
#resolver.deit .rlado .rfixa .lar{flex:1 0 100%}
#resolver.deit .rlado .rextra button{flex:1 1 auto}
#resolver.deit .rlado #rmaisb .rot{display:none}
#resolver.deit .fim{z-index:5;overflow:auto;justify-content:safe center;gap:6px;padding:8px}
#resolver.deit .fim video{max-height:42%;flex-shrink:0}
}
`;

let espN = 22, autoForma = false, seguraTimer = null;
let ferr = 'caneta', espsTipos = {}, modoLaco = false, sel = null, gesto = null, clip = null, pend = null, bModo = 'traco', bTam = 30, fundoTipo = 'grade';
let hist = {desf: [], ref: []}, ov, ox, ovSujo = false, teclas = null;
let efQ = 'deslizar', qDe = 0, qAlvo = 1, qT0 = 0, seloOn = true, seloPos = {x: .5, y: .86}, seloT0 = 0, mascoteSelo = null, efSelo = 'pular';
let notas = [], camVid = null, ampliada = false, ultToque = 0, vz = 1, vx = 0, vy = 0, ui, cv, cx, fundo, fx, img, q, video, stream, rec, partes, cena, paginas, pag, atual, cor, esp, borracha, gravando, t0, laco, wake;
let mesaOn = false, mesaSujo = true, mesaVisto = 0, mesaUlt = 0, mesaEst = 0, mesaCv = null, mesaFeita = false;
let deit = false, livre = false, rot = null, rotI = 0, bolha = false, bolhaPos = {x: .84, y: .16, r: 150}, ligando = false, pausado = false, tPausa = 0;
/* 🖼️ bandeja = imagens escolhidas nesta gravação; flut = a que flutua na câmera {im, de, alvo, t0} */
let bandeja = [], flut = null, flutPos = null, camada = null, pausaImg = false;
let zoomDig = 1;  // 🔍 zoom digital da câmera: só quando o aparelho não oferece o da própria câmera
let ehCard = false;  // a questão é um card pronto (com moldura própria): sem a placa branca por trás
const $ = s => ui.querySelector(s);

const modoBolha = () => rot ? 'Roteiro' : livre ? 'Livre' : '';  // cada modo lembra se a bolinha estava ligada
/** abre a tela. dados = {id, img (url do recorte), titulo, gabarito (texto), livre, aoGravar(blob, nome, segundos), aoSom(blob), aoFim()} */
export async function abrir(dados) {
  if (ui) return;
  q = dados;
  deit = !!dados.deitado; [W, H] = deit ? [1920, 1080] : [1080, 1920];
  rot = dados.roteiro || null; livre = !!dados.livre && !rot; rotI = 0; pausado = false;
  const bv = localStorage.getItem(CHAVE_BOLHA + modoBolha()); bolha = rot || livre ? bv !== '0' : bv === '1';
  bolhaPos = lerJSON(CHAVE_BOLHA_POS + (deit ? 'Deitado' : ''), deit ? {x: .9, y: .2, r: 150} : {x: .84, y: .16, r: 150});
  // card pronto (concursos, questões novas): já tem moldura própria, então vai sem a placa branca por trás
  ehCard = /\/(concq|cards)\//.test(dados.img || '');
  if (!document.getElementById('resolver-css')) {
    const st = document.createElement('style'); st.id = 'resolver-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  ui = document.createElement('div'); ui.id = 'resolver';
  ui.innerHTML = `
    <div class="rbar topo"><button id="rx">✕</button><div class="rtit"></div><button id="rmesa" title="usar o tablet como mesa digitalizadora: ele escreve, o celular grava">🖊️<span class="rot"> Tablet</span></button><button id="rgab">👁 Gabarito</button></div>
    <div class="rtele" id="rtele" hidden><button id="rtant">◀</button><div class="fala"><small></small><span></span></div><button id="rtprox" class="lar">▶</button></div>
    <div class="palco"><canvas width="${W}" height="${H}"></canvas><div class="rec" hidden>● REC 0:00</div>
      <div class="rmais" id="rmais" hidden><h4>Mais opções da lousa</h4>
        <button id="rq" class="on" title="mostrar ou esconder a questão em cima da lousa">🙈 Esconder questão</button>
        <button id="rfundo" title="fundo da lousa"></button>
        <button id="rauto" title="ligado: todo desenho grande vira forma ao soltar a caneta. Desligado: segure a caneta parada no fim do traço">📐 Formas: segurar</button>
        <div class="linha"><span>Dica: dois dedos dão zoom na lousa.</span><button id="rmfecha">Fechar</button></div></div></div>
    <div class="rbar" id="rferr" hidden>
      <div class="rgrp" id="rg-parar"><button id="rpausa2" hidden>⏸</button><button id="rparar" class="grava" hidden>⏹ Parar</button></div>
      <div class="rgrp" id="rg-escrever"><button id="rtipo" title="tipo de caneta (toque de novo para trocar)">🖊️</button><button id="rborr" title="borracha (toque de novo: tipo e tamanho)">🧽</button><button id="rlaco" title="laço: selecionar para mover, girar, aumentar, trocar a cor, copiar ou apagar">➰</button><button id="resp" title="espessura da caneta"><i class="bol"></i><span></span></button><button id="rcolar" title="colar o que foi copiado" hidden>📌 Colar</button><button id="rdesf" title="desfazer">↶</button><button id="rrefaz" title="refazer">↷</button></div>
      <div class="rgrp" id="rg-cores"><span id="rcores"></span><button id="rbanco" title="banco de cores">🎨</button><button id="rimg2" title="colocar uma imagem da galeria">🖼️</button></div>
      <div class="rgrp" id="rg-lousa"><button id="rant">◀</button><span id="rnum">1/1</span><button id="rprox">▶</button><button id="rpag" title="nova página">📄＋</button><button id="ramp" title="questão em tela cheia, para riscar nela">🔎 Questão</button><button id="rzoom" title="voltar ao tamanho normal" hidden>🔍 1×</button><button id="rmaisb" title="mais opções da lousa">⋯<span class="rot"> Mais</span></button><button id="rcheia" title="esconde as barras e aumenta a lousa">⛶</button></div>
    </div>
    <label class="rzcam" id="rzcam" hidden>🔍 <input type="range" aria-label="Zoom da câmera"><span></span></label>
    <div class="rbar" id="rposi"><div class="rseg"><button data-pos="0">Em cima</button><button data-pos="0.5">Meio</button><button data-pos="1">Embaixo</button></div><div class="rseg"><button id="rtmenos" title="diminuir o cartão da questão (ou faça pinça com dois dedos)">−</button><button id="rtam" title="voltar ao tamanho normal">100%</button><button id="rtmais" title="aumentar o cartão da questão (ou faça pinça com dois dedos)">+</button></div></div>
    <div class="acoes">
      <div class="rbar rextra">
        <button class="soq" id="rqvis" title="a questão entra ou sai com o efeito escolhido (sai no vídeo)">🙈 Tirar questão</button><button class="soq" id="refeito" title="efeito da questão (toque para trocar e ver)"></button>
        <button id="rselo" hidden title="selo @DELMAOSIMPLIFICA no encerramento (arraste com o dedo para onde quiser)">🏷️ @ na tela</button><button id="refselo" hidden title="efeito do @ (toque para trocar e ver)"></button>
        <button id="rbolha" hidden title="a sua câmera numa bolinha em cima da lousa (arraste com o dedo; um toque muda o tamanho)"></button>
        <button id="rleve" hidden title="leve: não trava no tablet. Máxima: imagem mais nítida, mas pode travar"></button>
        <button id="rimg" title="colocar uma imagem da galeria no vídeo">🖼️ Imagem</button><button id="rimgtira" class="on" hidden>🙈 Tirar imagem</button>
      </div>
      <div class="rbar rfixa">
        <button id="rlousa" class="lar">✍️ Ir para a lousa</button><button id="rfim" class="lar" hidden>🎥 Encerramento</button>
        <button id="rgrava" class="grava">⏺ Gravar</button>
        <button id="rpausa" hidden>⏸ Pausar</button>
      </div>
    </div>
    <div class="aviso" id="raviso">ⓘ Cena 1: faça a chamada olhando para a câmera. Arraste a questão com o dedo para onde quiser. Depois toque em “Ir para a lousa”.</div>`;
  document.body.appendChild(ui);
  if (deit) {
    ui.classList.add('deit');
    const pr = document.createElement('div'), la = document.createElement('div'); pr.className = 'rprinc'; la.className = 'rlado';
    pr.append($('.rtele'), $('.palco')); la.append($('.topo'), $('.rfixa'), $('#rzcam'), $('#rposi'), $('.rextra'), $('#rferr'), $('.aviso')); $('.acoes').remove(); ui.append(pr, la);  // Parar e Pausar sempre à vista, no mesmo lugar em toda cena
    const g = document.createElement('div'); g.className = 'gira'; g.textContent = '🔄 Deite o celular para gravar'; $('.palco').appendChild(g);
    // tela cheia + trava deitada (Android); se o aparelho não deixar, é só virar o celular
    deitarTela();
  }
  $('.rtit').textContent = q.titulo || '';
  cv = ui.querySelector('canvas'); cx = cv.getContext('2d');
  fundo = document.createElement('canvas'); fundo.width = W; fundo.height = H; fx = fundo.getContext('2d');
  ampliada = false; notas = []; vz = 1; vx = vy = 0; paginas = [[]]; pag = 0; atual = null; cor = NAVY; esp = espDe(22); borracha = false; gravando = false; cena = 'chamada';
  medirQuadro(); $('#rleve').onclick = trocarLeve;
  video = document.createElement('video'); video.muted = true; video.playsInline = true;

  img = new Image(); img.crossOrigin = 'anonymous';
  if (dados.img) await new Promise(ok => { img.onload = ok; img.onerror = ok; img.src = dados.img; });
  img = aparar(img);
  // faixa da questão do tamanho do recorte (questão curta = mais lousa), entre 300 e 640 px
  Q_CARD = Q_H = img.naturalWidth ? Math.round(Math.min(760, Math.max(300, encaixe(img.naturalWidth, img.naturalHeight, W - 88, 680)[1] + 80))) : 300;

  if (deit) Q_CARD = Q_H = Math.min(Q_CARD, 400);  // tela baixa: a questão ocupa menos (o toque amplia)
  if ((rot || livre) && !img.naturalWidth) Q_H = 0;  // sem questão: a lousa ocupa a tela toda

  $('#rx').onclick = fechar; $('#raviso').onclick = () => $('#raviso').classList.toggle('aberto');
  $('#rgab').onclick = mostrarGabarito;
  if (rot) prepararRoteiro();
  if (livre) prepararLivre();
  $('#rbolha').onclick = () => {
    bolha = !bolha; localStorage.setItem(CHAVE_BOLHA + modoBolha(), bolha ? '1' : '0'); mostrarBolha();
    if (bolha) religarCamera(); else if (cena === 'lousa') desligarCamera();
  };
  mostrarBolha();
  $('#rpausa').onclick = $('#rpausa2').onclick = pausar;
  mesaOn = false; mesaSujo = true; $('#rmesa').onclick = janelaMesa;
  if (localStorage.getItem(CHAVE_MESA) === '1') ligarMesa();  // já usou o tablet antes: ele volta sozinho
  zoomDig = 1; bandeja = []; flut = null; pausaImg = false; dedosF.clear(); pegaF = null;
  flutPos = deit ? {x: .77, y: .5, k: 1} : img.naturalWidth && posCartao > .4 ? {x: .5, y: .2, k: .7} : {x: .5, y: .74, k: 1};  // não nasce em cima da questão
  $('#rimg').onclick = $('#rimg2').onclick = botaoImagem; $('#rimgtira').onclick = () => flutuar(null);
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
  // tipos de caneta: cada um guarda a sua espessura (a "caneta" continua usando a chave antiga)
  espsTipos = lerJSON(CHAVE_ESPS, {caneta: Math.min(100, Math.max(1, +localStorage.getItem(CHAVE_ESP) || 22)), tinteiro: 22, lapis: 12, marca: 30});
  ferr = CANETAS.some(c => c[0] === localStorage.getItem(CHAVE_TIPO)) ? localStorage.getItem(CHAVE_TIPO) : 'caneta';
  espN = espsTipos[ferr]; esp = espDe(espN);
  const bp = lerJSON(CHAVE_BORR, {modo: 'traco', tam: 30}); bModo = bp.modo === 'area' ? 'area' : 'traco'; bTam = Math.min(120, Math.max(10, +bp.tam || 30));
  fundoTipo = FUNDOS.some(f => f[0] === localStorage.getItem(CHAVE_FUNDO)) ? localStorage.getItem(CHAVE_FUNDO) : 'grade';
  modoLaco = false; sel = null; gesto = null; pend = null; hist = {desf: [], ref: []};
  $('#resp').onclick = abrirEspessura;
  // como nas Notas da Samsung: 1º toque escolhe a ferramenta; tocar de novo nela abre as opções
  $('#rtipo').onclick = () => (borracha || modoLaco) ? definirModo('tinta') : abrirTipos();
  $('#rborr').onclick = () => borracha ? abrirBorracha() : definirModo('borracha');
  $('#rlaco').onclick = () => definirModo(modoLaco ? 'tinta' : 'laco');
  $('#rcolar').onclick = colar;
  $('#rmaisb').onclick = () => { const ab = $('#rmais').hidden; fecharJanelas(); if (ab) { $('#rmais').hidden = false; $('#rmaisb').classList.add('on'); } };
  $('#rmfecha').onclick = fecharMais;
  $('#rdesf').onclick = desfazer;
  $('#rrefaz').onclick = refazer;
  $('#rfundo').onclick = () => {
    fundoTipo = FUNDOS[(FUNDOS.findIndex(f => f[0] === fundoTipo) + 1) % FUNDOS.length][0];
    localStorage.setItem(CHAVE_FUNDO, fundoTipo); mostrarFundo(); redesenharFundo();
  };
  definirModo('tinta'); mostrarFundo(); botoesHist();
  // atalhos no PC (para testar): Ctrl+Z desfaz, Ctrl+Y ou Ctrl+Shift+Z refaz
  teclas = e => {
    if (!ui || cena !== 'lousa' || !(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); desfazer(); }
    else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); refazer(); }
  };
  document.addEventListener('keydown', teclas);
  // camada da seleção por cima do quadro: alças e laço aparecem na tela, mas NÃO saem no vídeo
  ov = document.createElement('canvas'); ov.width = W; ov.height = H; ov.className = 'sobre'; ov.style.width = ov.style.height = '0px'; ox = ov.getContext('2d');
  $('.palco').appendChild(ov);
  const sb = document.createElement('div'); sb.className = 'selbar'; sb.hidden = true;
  sb.innerHTML = '<span></span><button data-s="copiar">📋 Copiar</button><button data-s="dup">⧉ Duplicar</button><button data-s="apagar">🗑️ Apagar</button><button data-s="ok" class="lar">✔ Pronto</button>';
  sb.querySelector('[data-s=copiar]').onclick = copiarSel;
  sb.querySelector('[data-s=dup]').onclick = duplicarSel;
  sb.querySelector('[data-s=apagar]').onclick = apagarSel;
  sb.querySelector('[data-s=ok]').onclick = prontoSel;
  $('.palco').appendChild(sb);
  // páginas: ◀ ▶ andam entre as páginas; "Nova" cria uma página logo depois da atual
  $('#rant').onclick = () => irPag(pag - 1);
  $('#rprox').onclick = () => irPag(pag + 1);
  $('#rpag').onclick = () => {
    if (!paginas[pag].length) return;
    paginas.splice(pag + 1, 0, []);
    for (const e of [...hist.desf, ...hist.ref]) if (typeof e.alvo === 'number' && e.alvo > pag) e.alvo++;  // o histórico acompanha
    irPag(pag + 1);
  };
  atualizarPag();
  $('#rzoom').onclick = () => { vz = 1; vx = vy = 0; limitarVista(); redesenharFundo(); };
  // questão em cima da lousa: aparece ou some (sumindo, a lousa ocupa a tela toda; os traços ficam onde estão)
  $('#rq').onclick = () => {
    if (atual) return;
    limparSel();
    Q_H = Q_H ? 0 : Q_CARD; ampliar(false);
    $('#rq').textContent = Q_H ? '🙈 Esconder questão' : '👁 Mostrar questão'; $('#rq').classList.toggle('on', !!Q_H);
    limitarVista(); redesenharFundo();
  };
  ui.querySelectorAll('[data-pos]').forEach(b => b.onclick = () => moverCartao(+b.dataset.pos));
  // tamanho do cartão: ➖/➕ de 10 em 10%; o número volta para 100%. A posição (em cima/meio/embaixo) se mantém.
  $('#rtmenos').onclick = () => tamanhoCartao(tamCartao - .1);
  $('#rtmais').onclick = () => tamanhoCartao(tamCartao + .1);
  $('#rtam').onclick = () => tamanhoCartao(1);
  tamanhoCartao(tamCartao);
  // efeito do enunciado na chamada: entra ao abrir, sai/volta no botão, e entra de novo ao começar a gravar
  efQ = EFEITOS.some(f => f[0] === localStorage.getItem(CHAVE_EFQ)) ? localStorage.getItem(CHAVE_EFQ) : 'deslizar';
  mostrarEfeito(); animarQuestao(true, 0, 400);
  $('#rqvis').onclick = () => animarQuestao(qAlvo < 1);
  $('#refeito').onclick = () => {
    efQ = EFEITOS[(EFEITOS.findIndex(f => f[0] === efQ) + 1) % EFEITOS.length][0];
    localStorage.setItem(CHAVE_EFQ, efQ); mostrarEfeito(); animarQuestao(true, 0);  // mostra o efeito novo
  };
  // selo @ do encerramento: ligado ou não, e onde fica (guardados)
  const chSelo = CHAVE_SELO + (livre ? 'Livre' : '');
  seloOn = localStorage.getItem(chSelo) !== '0';
  try { const s = JSON.parse(localStorage.getItem(CHAVE_SELO_POS)); if (s && Number.isFinite(s.x) && Number.isFinite(s.y)) seloPos = s; } catch {}
  efSelo = EFEITOS_SELO.some(f => f[0] === localStorage.getItem(CHAVE_EFSELO)) ? localStorage.getItem(CHAVE_EFSELO) : 'pular';
  if (rot) seloOn = false;  // no roteiro a câmera volta várias vezes: o @ só entra se ele pedir
  $('#refselo').onclick = () => {
    efSelo = EFEITOS_SELO[(EFEITOS_SELO.findIndex(f => f[0] === efSelo) + 1) % EFEITOS_SELO.length][0];
    localStorage.setItem(CHAVE_EFSELO, efSelo); seloT0 = performance.now(); mostrarSelo();  // já mostra o efeito novo
  };
  mostrarSelo(); document.fonts?.load('58px Anton').catch(() => {});
  $('#rselo').onclick = () => { seloOn = !seloOn; if (!rot) localStorage.setItem(chSelo, seloOn ? '1' : '0'); seloT0 = performance.now(); mostrarSelo(); };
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
    if (ui) avisar('Não consegui abrir a câmera' + (stream ? '' : ' nem o microfone') + ': ' + e.message, true);
  }
  if (!ui) { stream?.getTracks().forEach(t => t.stop()); stream = null; return; }  // fechou antes de a câmera abrir
  if (stream && stream.getVideoTracks().length && (cena !== 'lousa' || bolha)) {
    video.srcObject = stream; await video.play().catch(() => {}); await zoomCamera();
  }
}
/* a ajuda embaixo dos botões: uma linha, e um toque abre o resto */
function avisar(t, erro = false) { const a = $('#raviso'); a.textContent = erro ? t : 'ⓘ ' + t; a.className = 'aviso' + (erro ? ' erro' : ''); }
function desligarCamera() {
  camVid?.getTracks().forEach(t => t.stop()); camVid = null;
  if (stream) stream.getVideoTracks().forEach(t => { t.stop(); stream.removeTrack(t); });
  video.srcObject = null;
}
/* encerramento: pede só o vídeo de novo (o microfone que está gravando continua o mesmo) */
const temCam = () => !!video?.srcObject && video.srcObject.getVideoTracks().some(t => t.readyState === 'live');
async function religarCamera() {
  if (temCam() || ligando) return;
  ligando = true;
  try {
    camVid = await pedirCamera(false);
  } catch (e) { if (ui) avisar('Não consegui abrir a câmera: ' + e.message, true); return; }
  finally { ligando = false; }
  if (!ui || (cena === 'lousa' && !bolha)) { camVid.getTracks().forEach(t => t.stop()); camVid = null; return; }
  video.srcObject = camVid; await video.play().catch(() => {}); await zoomCamera();
}
/* 🔍 zoom da câmera, igual ao da gravação de macetes: abre no guardado ou no mais aberto. A câmera reabre ao voltar da
   lousa, então o zoom é aplicado de novo a cada abertura (vale também para a bolinha). A barra não sai no vídeo. */
async function zoomCamera() {
  const t = video.srcObject?.getVideoTracks()[0]; if (!ui || !t) return;
  let z = null; try { z = t.getCapabilities?.().zoom; } catch {}
  const proprio = !!z && z.max > z.min;
  if (!proprio) z = {min: 1, max: 3, step: .1};
  const r = $('#rzcam input'), mostra = () => { $('#rzcam span').textContent = (+r.value).toFixed(1).replace('.', ',') + '×'; };
  const aplicar = v => { if (proprio) { zoomDig = 1; return t.applyConstraints({advanced: [{zoom: +v}]}).catch(() => {}); } zoomDig = +v; };
  r.min = z.min; r.max = z.max; r.step = z.step || .1;
  const g = parseFloat(localStorage.getItem(CHAVE_ZOOM));
  r.value = Number.isFinite(g) ? Math.min(z.max, Math.max(z.min, g)) : z.min;
  r.oninput = () => { aplicar(r.value); localStorage.setItem(CHAVE_ZOOM, r.value); mostra(); };
  mostra(); mostrarZoom(); await aplicar(r.value);
}
function mostrarZoom() { if (ui) $('#rzcam').hidden = cena === 'lousa' || !temCam(); }

/* ---------- 🙂 bolinha: a câmera em cima da lousa ---------- */
function geoBolha() {
  const r = bolhaPos.r;
  return {r, x: Math.min(W - r - 20, Math.max(r + 20, bolhaPos.x * W)), y: Math.min(H - r - 20, Math.max(r + 20, bolhaPos.y * H))};
}
function desenharBolha(c) {
  if (!bolha || !video.videoWidth || !temCam()) return;
  const {x, y, r} = geoBolha(), vw = video.videoWidth, vh = video.videoHeight, l = Math.min(vw, vh) / zoomDig;
  c.save();
  c.translate(x, y); c.beginPath(); c.arc(0, 0, r, 0, 7); c.save(); c.clip(); c.scale(-1, 1);  // espelhada, como a tela cheia
  c.drawImage(video, (vw - l) / 2, (vh - l) * .35, l, l, -r, -r, 2 * r, 2 * r);
  c.restore(); c.lineWidth = 8; c.strokeStyle = LAR; c.stroke();
  c.restore();
}
function mostrarBolha() { const b = $('#rbolha'); b.textContent = bolha ? '🙂 Tirar minha câmera' : '🙂 Eu na lousa'; b.classList.toggle('on', bolha); }

/* ---------- 🖊️ tablet como mesa: ele manda a caneta e os botões; aqui viram os mesmos eventos da S Pen ---------- */
const mesaApi = {
  situacao(t, ok) {
    if (!ui) return;
    $('#rmesa').innerHTML = '🖊️<span class="rot"> Tablet</span>' + (ok ? ' ✓' : ''); $('#rmesa').classList.toggle('on', ok);
    const s = $('.pareia .sit'); if (s) s.textContent = t;
    if (ok) localStorage.setItem(CHAVE_MESA, '1');
  },
  chegou() { mesaVisto = 0; mesaSujo = true; mesaUlt = 0; mesaEst = 0; soltarRemotos(); const j = ui && $('.pareia'); if (j) setTimeout(() => j.remove(), 900); },
  saiu() { soltarRemotos(); },
  caneta(d) {
    if (!ui || $('.fim')) return;
    const id = 1000 + d.id, tipo = {d: 'pointerdown', m: 'pointermove', u: 'pointerup'}[d.k];
    if (d.k === 'd') remotos.set(id, d.dedo); else if (!remotos.has(id)) return;
    if (d.k === 'u') remotos.delete(id);
    for (const p of d.pts) dispararRemoto(tipo, id, d.dedo, d.b, p);
    if (d.k === 'u' && !d.dedo) mesaVisto = d.n;
  },
  comando(c, v) {
    if (!ui) return;
    if ($('.fim')) { if (c === 'continuar') $('#rcont')?.click(); return; }
    if (atual || gesto) return;
    const lousa = cena === 'lousa';
    if (c === 'gravar') $('#rgrava').click();
    else if (c === 'pausar') pausar();
    else if (c === 'cena') { if (v === 'lousa' && !lousa) irParaLousa(); else if (v === 'camera' && lousa) irParaEncerramento(); }
    else if (c === 'fala') { if (rot) mostrarFala(rotI + (v < 0 ? -1 : 1)); }
    else if (!lousa) return;
    else if (c === 'ferr') { if (CANETAS.some(x => x[0] === v)) usarCaneta(v); }
    else if (c === 'cor') { if (/^#[0-9a-f]{6}$/i.test(v)) escolherCor(v); }
    else if (c === 'esp') usarEsp(+v || 22);
    else if (c === 'borracha') definirModo(borracha ? 'tinta' : 'borracha');
    else if (c === 'laco') { if (!ampliada) definirModo(modoLaco ? 'tinta' : 'laco'); }
    else if (c === 'desfazer') desfazer();
    else if (c === 'refazer') refazer();
    else if (c === 'duplicar') duplicarSel();
    else if (c === 'apagarSel') apagarSel();
    else if (c === 'soltarSel') prontoSel();
    else if (c === 'ampliar') ampliar(!ampliada);
    else if (c === 'bolha') $('#rbolha').click();
    else if (ampliada) return;
    else if (c === 'pag') irPag(pag + (v < 0 ? -1 : 1));
    else if (c === 'nova') $('#rpag').click();
    else if (c === 'zoom1') $('#rzoom').click();
    mesaSujo = true;
  },
};
const remotos = new Map();  // ponteiros do tablet que estão encostados
function dispararRemoto(tipo, id, dedo, b, p) {
  const e = new PointerEvent(tipo, {pointerId: id, pointerType: dedo ? 'touch' : 'pen', buttons: tipo === 'pointerup' ? 0 : b || 1, width: 10, cancelable: true});
  e.remoto = p; cv.dispatchEvent(e);
}
/* a conexão caiu no meio do traço: termina o que estava encostado */
function soltarRemotos() { for (const [id, dedo] of remotos) if (ui) dispararRemoto('pointerup', id, dedo, 0, [0, 0, .5]); remotos.clear(); }
function ligarMesa() { mesaOn = true; Mesa.ligar(mesaApi); }
function janelaMesa() {
  const ja = $('.pareia'); if (ja) return ja.remove();
  const d = document.createElement('div'); d.className = 'pareia';
  d.innerHTML = `<b>🖊️ Tablet como mesa digitalizadora</b><p>Aponte a câmera do tablet para o código. Os dois no mesmo Wi-Fi. O vídeo é gravado aqui no celular.</p>
    <div class="qr"></div><p>Ou abra o app no tablet, ⚙️ › <b>Usar como mesa</b>, e digite:</p><div class="cod"></div><p class="sit"></p><button>Fechar</button>`;
  d.querySelector('.cod').textContent = Mesa.codigo(); d.querySelector('button').onclick = () => d.remove();
  ui.appendChild(d); ligarMesa();
  Mesa.desenharQR(d.querySelector('.qr')).catch(() => { d.querySelector('.qr').textContent = 'Use o código abaixo.'; });
}
function estadoMesa() {
  const b = rot && rot.blocos[rotI];
  return {W, H, QH: Q_H, cena, ampliada, gravando, pausado, tempo: gravando ? Math.floor(((pausado ? tPausa : performance.now()) - t0) / 1000) : 0,
    modo: borracha ? 'borracha' : modoLaco ? 'laco' : 'tinta', ferr, cor, espN, esp: ferr === 'marca' ? espMarca(esp) : esp, base: esp, cores: coresAtalho(),
    pag: pag + 1, npag: paginas.length, desf: !!hist.desf.length, refaz: !!hist.ref.length, sel: !!sel, zoom: vz, bolha, questao: !!img.naturalWidth,
    formado: !!atual?.formado, fim: !!$('.fim'), fala: b ? {i: rotI + 1, n: rot.blocos.length, cena: NOME_CENA[b.cena] || '', quadro: b.quadro || '', txt: b.fala || ''} : null};
}
/* imagem da lousa para o tablet: só quando algo mudou, nunca no meio de um traço (lá o traço já aparece na hora) */
function atualizarMesa() {
  if (!Mesa.ligada()) return;
  const t = performance.now();
  if (t - mesaEst > 100) { mesaEst = t; Mesa.estado(estadoMesa()); }
  if (t - mesaUlt < 120 || mesaFeita || !Mesa.podeImagem() || (atual && !atual.formado)) return;
  if (!mesaSujo && !sel && !gesto && (cena === 'lousa' || t - mesaUlt < 1000)) return;
  mesaSujo = false; mesaUlt = t; mesaFeita = true;
  if (!mesaCv) mesaCv = document.createElement('canvas');
  if (mesaCv.width !== W || mesaCv.height !== H) { mesaCv.width = W; mesaCv.height = H; }
  const c = mesaCv.getContext('2d'), visto = mesaVisto;
  c.drawImage(cv, 0, 0, W, H); if (ovSujo) c.drawImage(ov, 0, 0);
  mesaCv.toBlob(async b => { try { if (b) Mesa.imagem(await b.arrayBuffer(), visto); } finally { mesaFeita = false; } }, 'image/jpeg', .82);
}

/* ---------- roteiro na tela (fora do canvas: não sai no vídeo) ---------- */
const NOME_CENA = {camera: '🎥 olhando para a câmera', quadro: '✍️ na lousa', tela: '✍️ na lousa'};
const semQuestao = () => { for (const s of ['#rposi', '#ramp', '#rq']) $(s).hidden = true; };
function prepararLivre() {
  $('#rgab').hidden = true; $('#rfim').textContent = '🎥 Só eu na tela'; semQuestao();
  avisar('Fale olhando para a câmera e toque em “Ir para a lousa” quando quiser escrever. Dá para trocar entre câmera e lousa sem parar de gravar.');
}
function prepararRoteiro() {
  $('#rtele').hidden = false;
  $('#rgab').textContent = '📜 Roteiro'; $('#rgab').classList.add('on');
  $('#rgab').onclick = () => { const t = $('#rtele'); t.hidden = !t.hidden; $('#rgab').classList.toggle('on', !t.hidden); };
  $('#rtant').onclick = () => mostrarFala(rotI - 1);
  $('#rtprox').onclick = () => mostrarFala(rotI + 1);
  $('#rfim').textContent = '🎥 Só eu na tela';
  if (!img.naturalWidth) semQuestao();
  avisar('Fale olhando para a câmera. ▶ passa para a próxima fala. Troque entre câmera e lousa quando quiser, sem parar de gravar. Errou? Pause ou repita a frase inteira: o corte sai na edição.');
  mostrarFala(0);
}
function mostrarFala(n) {
  rotI = Math.min(rot.blocos.length - 1, Math.max(0, n));
  const b = rot.blocos[rotI], s = $('#rtele small');
  s.textContent = `${rotI + 1}/${rot.blocos.length} · ${NOME_CENA[b.cena] || ''}`;
  if (b.quadro) { const e = document.createElement('b'); e.textContent = ' · escreva: ' + b.quadro; s.appendChild(e); }
  $('#rtele .fala span').textContent = b.fala || ''; $('#rtele .fala').scrollTop = 0;
  $('#rtant').disabled = rotI === 0; $('#rtprox').disabled = rotI === rot.blocos.length - 1;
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
/* tamanho do cartão: 1 = o normal; vai de 50% a 180% (também fica guardado) */
const TAM_MIN = .5, TAM_MAX = 1.8;
let tamCartao = Math.min(TAM_MAX, Math.max(TAM_MIN, +(localStorage.getItem('resolverTam') ?? 1) || 1));
function cartao() {
  // maior que o normal: a largura pode ir até quase a borda, e a altura nunca passa da tela (título em cima, folga embaixo)
  const [iw, ih] = encaixe(img.naturalWidth || 1, img.naturalHeight || 1, Math.min(W - 60, (W - 120) * tamCartao), Math.min(H - 320, 620 * tamCartao));
  const yMin = 140, yMax = H - ih - 80;              // etiqueta fica 100 px acima da imagem
  return {iw, ih, yMin, yMax, y: yMin + (yMax - yMin) * posCartao};
}
function tamanhoCartao(v) {
  tamCartao = Math.round(Math.min(TAM_MAX, Math.max(TAM_MIN, v)) * 100) / 100; localStorage.setItem('resolverTam', tamCartao);
  const b = ui && $('#rtam'); if (b) { b.textContent = Math.round(tamCartao * 100) + '%'; b.classList.toggle('on', tamCartao !== 1); }
  if (ui) { $('#rtmenos').disabled = tamCartao <= TAM_MIN; $('#rtmais').disabled = tamCartao >= TAM_MAX; }
}
function moverCartao(v) {
  posCartao = Math.min(1, Math.max(0, v)); localStorage.setItem('resolverPos', posCartao.toFixed(3));
  ui.querySelectorAll('[data-pos]').forEach(b => b.classList.toggle('on', Math.abs(+b.dataset.pos - posCartao) < .02));
}

/* ---------- efeito do enunciado na chamada ----------
   qDe → qAlvo (0 = fora, 1 = na tela) em ~0,65 s, começando em qT0. O desenho usa o progresso p com a curva do efeito. */
const DUR_Q = 650;
const suave = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const saida = t => 1 - (1 - t) ** 3;
const mola = t => { const c = 1.70158, d = c + 1; return 1 + d * (t - 1) ** 3 + c * (t - 1) ** 2; };  // passa um pouco e volta
function progQ() {
  const t = Math.min(1, Math.max(0, (performance.now() - qT0) / DUR_Q));
  return qDe + (qAlvo - qDe) * t;
}
function animarQuestao(mostrar, de, atraso = 0) {
  qDe = de ?? progQ(); qAlvo = mostrar ? 1 : 0; qT0 = performance.now() + atraso;
  const b = ui && $('#rqvis'); if (b) { b.textContent = mostrar ? '🙈 Tirar questão' : '👁 Mostrar questão'; b.classList.toggle('on', mostrar); }
}
function mostrarEfeito() { $('#refeito').textContent = '✨ ' + EFEITOS.find(f => f[0] === efQ)[1]; }
/* desenha o cartão da questão com o efeito: p = 0 (fora) … 1 (no lugar) */
function cartaoComEfeito(c) {
  const p = progQ();
  if (p <= .001) return;
  const {iw, ih, y} = cartao(), topo = y - 100, alto = ih + 160, mx = W / 2, my = topo + alto / 2;
  c.save();
  if (efQ === 'deslizar') {
    c.globalAlpha = Math.min(1, p * 1.6); c.translate(0, (1 - saida(p)) * (H - topo + 40));
  } else if (efQ === 'surgir') {
    c.globalAlpha = suave(p); c.translate(0, (1 - suave(p)) * 40);
  } else {  // zoom e pulsar: cresce do centro do cartão, com uma molinha no fim
    const k = .25 + .75 * (qAlvo ? mola(p) : saida(p));
    let pulso = 1;
    if (efQ === 'pulsar' && p >= .999) pulso = 1 + .022 * Math.sin((performance.now() - qT0 - DUR_Q) / 1600 * Math.PI * 2);
    c.globalAlpha = Math.min(1, p * 1.4);
    c.translate(mx, my); c.scale(k * pulso, k * pulso); c.translate(-mx, -my);
  }
  if (!ehCard) { const pw = Math.min(W - 20, Math.max(iw + 40, (W - 80) * Math.min(1, tamCartao))); c.fillStyle = '#fff'; retArred(c, (W - pw) / 2, y - 30, pw, ih + 60, 26); c.fill(); }
  c.drawImage(img, (W - iw) / 2, y, iw, ih);
  etiqueta(c, q.titulo || 'Bora resolver?', 60, y - 100);
  c.restore();
}

/* ---------- selo @DELMAOSIMPLIFICA no encerramento: aparece com um "pulo" e balança de leve; arrasta com o dedo ---------- */
function geoSelo(c) {
  c.font = '58px Anton, Impact, sans-serif';
  const tw = c.measureText('@DELMAOSIMPLIFICA').width, w = tw + 230, h = 150;
  const x = Math.min(W - w / 2 - 20, Math.max(w / 2 + 20, seloPos.x * W)), y = Math.min(H - h / 2 - 30, Math.max(h / 2 + 60, seloPos.y * H));
  return {x, y, w, h};
}
function desenharSelo(c) {
  if (!seloOn) return;
  const t = (performance.now() - seloT0) / 1000;
  if (t <= 0) return;
  if (!mascoteSelo) { mascoteSelo = new Image(); mascoteSelo.src = 'mascote/joinha.webp'; }
  const {x, y, w, h} = geoSelo(c);
  let k = 1, dx = 0, dy = 0, ang = -.025, alfa = 1, letras = 99, brilho = -1;
  if (efSelo === 'pular') {        // "pula" na tela e fica balançando
    k = t < .6 ? Math.max(0, mola(t / .6)) : 1; dy = t < .6 ? 0 : Math.sin((t - .6) * 2.4) * 6;
  } else if (efSelo === 'deslizar') {  // entra pela lateral mais perto
    const p = Math.min(1, t / .7), lado = x < W / 2 ? -1 : 1;
    dx = (1 - saida(p)) * lado * (W / 2 + w); alfa = Math.min(1, p * 2);
  } else if (efSelo === 'girar') {     // gira e cresce até parar no lugar
    const p = Math.min(1, t / .8);
    k = saida(p); ang = -.025 - (1 - saida(p)) * Math.PI * 2;
  } else if (efSelo === 'brilho') {    // aparece e um brilho passa por ele de tempos em tempos
    alfa = Math.min(1, t / .5); k = .9 + .1 * saida(Math.min(1, t / .5));
    const ciclo = (t - .5) % 2.6; if (t > .5 && ciclo < .9) brilho = ciclo / .9;
  } else if (efSelo === 'digitar') {   // o selo abre e o @ vai sendo "digitado"
    k = t < .35 ? saida(t / .35) : 1; letras = Math.max(0, Math.floor((t - .4) * 16));
  }
  if (k <= .001 || alfa <= 0) return;
  c.save();
  c.globalAlpha = alfa;
  c.translate(x + dx, y + dy); c.scale(k, k); c.rotate(ang);
  c.shadowColor = '#0008'; c.shadowBlur = 24; c.shadowOffsetY = 8;
  c.fillStyle = NAVY; retArred(c, -w / 2, -h / 2, w, h, h / 2); c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = 7; c.strokeStyle = LAR; c.stroke();
  if (brilho >= 0) {  // faixa de luz diagonal correndo da esquerda para a direita, só dentro do selo
    c.save(); retArred(c, -w / 2, -h / 2, w, h, h / 2); c.clip();
    const bx = -w / 2 - 200 + (w + 400) * brilho, gr = c.createLinearGradient(bx - 90, 0, bx + 90, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.transform(1, 0, -.4, 1, 0, 0); c.fillRect(bx - 90 - 100, -h, 380, h * 2);
    c.restore();
  }
  // mascote "saindo" do selo, à esquerda
  if (mascoteSelo.complete && mascoteSelo.naturalWidth) {
    const mh = h * 1.45, mw = mh * mascoteSelo.naturalWidth / mascoteSelo.naturalHeight;
    c.drawImage(mascoteSelo, -w / 2 + 10, h / 2 - mh, mw, mh);
  }
  c.textBaseline = 'middle'; c.textAlign = 'left';
  c.font = '30px Anton, Impact, sans-serif'; c.fillStyle = LAR; c.fillText(livre ? 'SIGA PARA MAIS AULAS' : 'SIGA PARA MAIS RESOLUÇÕES', -w / 2 + 190, -h / 2 + 38);
  const arroba = '@DELMAOSIMPLIFICA', vis = arroba.slice(0, letras);
  c.font = '58px Anton, Impact, sans-serif'; c.fillStyle = '#fff'; c.fillText(vis, -w / 2 + 190, 18);
  // cursor piscando enquanto "digita" (e um pouquinho depois)
  if (efSelo === 'digitar' && t < .4 + arroba.length / 16 + 1.5 && Math.floor(t * 3) % 2 === 0) {
    c.fillStyle = LAR; c.fillRect(-w / 2 + 194 + c.measureText(vis).width, -10, 6, 56);
  }
  c.restore();
}
function mostrarSelo() {
  const b = $('#rselo'); b.textContent = seloOn ? '🏷️ Tirar o @' : '🏷️ @ na tela'; b.classList.toggle('on', seloOn);
  const e = $('#refselo'); e.textContent = '✨ ' + EFEITOS_SELO.find(f => f[0] === efSelo)[1]; e.hidden = $('#rselo').hidden || !seloOn;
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
  desenharLista(c, notas);
  if (comAtual && atual) desenharTraco(c, atual);
  c.restore();
}
function ampliar(v) {
  ampliada = !!v && !!img.naturalWidth;
  ultToque = performance.now(); mesaSujo = true;
  const b = ui && $('#ramp'); if (b) { b.textContent = ampliada ? '↩ Voltar à lousa' : '🔎 Questão'; b.classList.toggle('on', ampliada); }
  // o laço e o fundo são da lousa; na questão grande ficam desligados
  if (ampliada) { limparSel(true); if (modoLaco) definirModo('tinta'); }
  ui && ['#rant', '#rprox', '#rpag', '#rzoom', '#rq', '#rlaco', '#rfundo', '#rcolar'].forEach(s => $(s).disabled = ampliada || (s === '#rant' && pag === 0) || (s === '#rprox' && pag === paginas.length - 1));
  if (!ampliada) redesenharFundo();
}
/* ---------- zoom da lousa (dois dedos): vz = aumento, (vx, vy) = canto da parte da página que aparece.
   O vídeo mostra o que aparece na tela. Os traços ficam guardados em coordenadas da página. */
const LH = () => H - Q_H;
function limitarVista() {
  vz = Math.min(4, Math.max(1, vz));
  vx = Math.min(W - W / vz, Math.max(0, vx)); vy = Math.min(LH() - LH() / vz, Math.max(0, vy));
  const b = ui && $('#rzoom'); if (b) { b.textContent = '🔍 ' + (Math.round(vz * 10) / 10).toString().replace('.', ',') + '× ↺'; b.hidden = vz < 1.01; }
}
function paraPagina(p) { return [p[0] / vz + vx, (p[1] - Q_H) / vz + vy + Q_H, p[2]]; }
function aplicarVista(c) {
  c.beginPath(); c.rect(0, Q_H, W, LH()); c.clip();
  c.translate(0, Q_H); c.scale(vz, vz); c.translate(-vx, -vy - Q_H);
}
function desenharPauta(c) {
  if (fundoTipo === 'liso') return;
  if (fundoTipo === 'pontos') {
    c.fillStyle = '#B4C6DC';
    for (let x = 40; x < W; x += 60) for (let y = 40; y < H; y += 60) { c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); }
    return;
  }
  c.lineWidth = 2; c.beginPath();
  if (fundoTipo === 'pauta') {  // caderno: linhas azuis e a margem vermelha
    c.strokeStyle = '#C9DDF5';
    for (let y = 40; y < H; y += 60) { c.moveTo(0, y); c.lineTo(W, y); }
    c.stroke();
    c.strokeStyle = '#F2A7A7'; c.beginPath(); c.moveTo(110, 0); c.lineTo(110, H); c.stroke();
    return;
  }
  c.strokeStyle = '#E6F1FF';
  for (let x = 40; x < W; x += 60) { c.moveTo(x, 0); c.lineTo(x, H); }
  for (let y = 40; y < H; y += 60) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
}
const ehImg = t => t.tipo === 'imagem';
const imgsSel = () => sel ? paginas[pag].filter(t => ehImg(t) && sel.ids.has(t.id)) : [];
/* a imagem fica sempre por baixo de toda a tinta: dá para escrever em cima dela */
function desenharImagens(c, l) { for (const t of l) if (ehImg(t)) desenharTraco(c, t); }
function desenharRiscos(c, l) {
  for (const t of l) if (t.tipo === 'marca') desenharTraco(c, t);
  for (const t of l) if (t.tipo !== 'marca' && !ehImg(t)) desenharTraco(c, t);
}
/* marca-texto vai por baixo da escrita (como nas Notas da Samsung): grifar não apaga o que já está escrito */
function desenharLista(c, l) {
  desenharImagens(c, l); desenharRiscos(c, l);
}
/* cena 2: questão + lousa + traços já terminados (fica pronto num canvas de fundo; cada quadro só cola) */
function redesenharFundo() {
  const c = fx; mesaSujo = true;
  c.fillStyle = CREME; c.fillRect(0, 0, W, H);
  // cartão da questão (se não estiver escondida)
  if (Q_H) {
    if (!ehCard) { c.fillStyle = '#fff'; retArred(c, 24, 24, W - 48, Q_H - 40, 22); c.fill(); c.strokeStyle = '#D9DDE3'; c.lineWidth = 2; c.stroke(); }
    desenharQuestao(c, 44, 44, W - 88, Q_H - 80);
  }
  // lousa (com o zoom): quadriculada, pautada, pontilhada ou lisa
  c.save(); aplicarVista(c);
  c.fillStyle = '#fff'; c.fillRect(0, Q_H, W, H - Q_H);
  desenharPauta(c);
  // os traços selecionados pelo laço saem do fundo: são desenhados a cada quadro, no lugar para onde estão indo
  const parados = sel ? paginas[pag].filter(t => !sel.ids.has(t.id)) : paginas[pag];
  if (imgsSel().length) {  // imagem selecionada: a tinta parada vai numa camada à parte, para continuar por cima dela
    desenharImagens(c, parados);
    if (!camada) camada = document.createElement('canvas');
    camada.width = W; camada.height = H;  // também limpa
    const k = camada.getContext('2d'); aplicarVista(k); desenharRiscos(k, parados);
  } else { camada = null; desenharLista(c, parados); }
  c.restore();
  if (Q_H) { c.fillStyle = LAR; c.fillRect(0, Q_H - 6, W, 6); }
  if (paginas.length > 1) { c.font = '700 26px "Open Sans", sans-serif'; c.fillStyle = '#8892a0'; c.textAlign = 'right'; c.fillText(`página ${pag + 1}`, W - 24, H - 24); c.textAlign = 'left'; }
}
function quadro() {
  laco = requestAnimationFrame(quadro);
  if (leve) {  // tela de 120 Hz desenharia 120 vezes por segundo; o vídeo sai em 30. Na lousa fica em 60, para a caneta não atrasar
    const t = performance.now(); if (t - ultQuadro < (cena === 'lousa' ? 12 : 28)) return; ultQuadro = t;
  }
  if (cena === 'chamada' || cena === 'fim') {
    cx.fillStyle = NAVY; cx.fillRect(0, 0, W, H);
    if (video.videoWidth) {  // câmera cobrindo a tela toda, espelhada (como selfie)
      // a câmera enche a tela. Se a imagem for mais baixa que a tela, fica colada em cima,
      // e a sobra embaixo é uma faixa navy lisa com o @ (é onde o cartão da questão fica na chamada)
      const {k} = escalaCam(), vw = video.videoWidth * k, vh = video.videoHeight * k;
      const y = vh < H - 1 ? 0 : (H - vh) / 2;
      cx.save(); cx.translate(W, 0); cx.scale(-1, 1);
      cx.imageSmoothingQuality = leve ? 'low' : 'high';
      cx.drawImage(video, (W - vw) / 2, y, vw, vh); cx.restore();
      if (vh < H - 120) {
        cx.fillStyle = LAR; cx.fillRect(0, vh, W, 6);
        if ((cena === 'fim' && !seloOn) || (cena === 'chamada' && !img.naturalWidth)) {
          cx.font = '700 46px "Open Sans", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
          cx.fillStyle = '#fff'; cx.fillText('@DELMAOSIMPLIFICA', W / 2, vh + (H - vh) / 2); cx.textAlign = 'left';
        }
      }
    }
    // cartão com a questão onde o professor escolheu (arrastando ou pelos botões em cima/meio/embaixo)
    if (cena === 'chamada' && img.naturalWidth) cartaoComEfeito(cx);
    desenharFlut(cx);
    if (cena === 'fim') desenharSelo(cx);
  } else if (ampliada) {  // questão em tela cheia (toque na questão): para ler com calma e riscar nela
    cx.fillStyle = CREME; cx.fillRect(0, 0, W, H);
    const {x0, y0, iw, ih} = geoAmp();
    if (!ehCard) { cx.fillStyle = '#fff'; retArred(cx, 20, y0 - 30, W - 40, ih + 60, 24); cx.fill(); }
    cx.drawImage(img, x0, y0, iw, ih);
    riscosQuestao(cx, x0, y0, iw, ih, true);
  } else {
    cx.drawImage(fundo, 0, 0);
    if (atual || sel) {
      cx.save(); aplicarVista(cx);
      if (sel) {
        const l = paginas[pag].filter(t => sel.ids.has(t.id)).map(emSel);
        desenharImagens(cx, l);
        if (camada) { cx.save(); cx.setTransform(ESC, 0, 0, ESC, 0, 0); cx.drawImage(camada, 0, 0); cx.restore(); }
        desenharRiscos(cx, l);
      }
      if (atual) desenharTraco(cx, atual);
      cx.restore();
    }
  }
  if (cena === 'lousa') desenharBolha(cx);
  desenharSobre();
  if (mesaOn) atualizarMesa();
  if (gravando) {
    const s = Math.floor(((pausado ? tPausa : performance.now()) - t0) / 1000);
    $('.rec').textContent = `${pausado ? '⏸ PAUSADO' : '● REC'} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
}

const eventos = e => { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; return l.length ? l : [e]; };
/* ---------- caneta: só pen (ou mouse, para testar no PC); dedo e palma não riscam ---------- */
const capturar = e => { if (!e.remoto) cv.setPointerCapture(e.pointerId); };
function ponto(e) {
  if (e.remoto) return e.remoto;  // veio do tablet (mesa.html): já está nas medidas do quadro
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height, e.pointerType === 'pen' ? (e.pressure || .5) : .5];
}
/* borracha: "traço" apaga o traço inteiro que ela encosta; "área" apaga só o pedaço por onde ela passa (o resto vira
   traços separados). Tamanho bTam em pixels do quadro (com zoom, apaga mais fino na página). */
function apagarEm(p) {
  const n = apagarLista(paginas[pag], p, bTam / vz);
  if (n !== paginas[pag]) { paginas[pag] = n; if (pend) pend.mudou = true; redesenharFundo(); }
}
function apagarNota(u) {
  const n = apagarLista(notas, u, bTam * UQ / geoAmp().iw);
  if (n !== notas) { notas = n; if (pend) pend.mudou = true; }
}
function apagarLista(l, p, raio) {
  let mudou = false;
  const n = bModo === 'area'
    ? l.flatMap(t => { if (!toca(t, p, raio)) return [t]; mudou = true; return cortarTraco(t, p, raio); })
    : l.filter(t => toca(t, p, raio) ? (mudou = true, false) : true);
  return mudou ? n : l;
}
const escalaDe = t => t.m ? Math.sqrt(Math.abs(t.m[0] * t.m[3] - t.m[1] * t.m[2])) : 1;
/* pontos a cada ~6 px (os lados de uma forma são só as pontas; a borracha precisa de pontos no meio) */
function densificar(pts, passo = 6) {
  const r = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo);
    for (let k = 1; k < n; k++) r.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n]);
    r.push(b);
  }
  return r;
}
/* tira do traço os pontos dentro da borracha; cada pedaço que sobra vira um traço (já no lugar, sem matriz) */
function cortarTraco(t, p, raio) {
  const k = escalaDe(t), esp = t.esp * k, forma = t.tipo === 'forma';
  const reais = forma ? pontosReais(t).map(q => [q[0], q[1], .5])
    : t.pts.map(q => { const a = t.m ? aplicar(t.m, q) : q; return [a[0], a[1], q[2] ?? .5]; });
  const pts = densificar(reais), lim = raio + esp / 2, pedacos = [];
  let cur = [];
  for (const q of pts) {
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < lim) { if (cur.length > 1) pedacos.push(cur); cur = []; }
    else cur.push(q);
  }
  if (cur.length > 1) pedacos.push(cur);
  return pedacos.map(pts => ({id: novoId(), tipo: forma ? 'caneta' : t.tipo, cor: t.cor, esp, base: (t.base || t.esp) * k, pr: forma ? false : t.pr, pts}));
}
/* a borracha encosta no traço? (formas usam o contorno, e cada lado conta inteiro, não só as pontas) */
function toca(t, p, raio) {
  if (ehImg(t)) return false;  // a borracha só apaga tinta; imagem sai pelo laço (🗑️) ou pelo desfazer
  const c = pontosReais(t), lim = raio + t.esp * escalaDe(t) / 2;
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
  const dedosQ = new Map(); let pincaQ = null;  // pinça com dois dedos na chamada: aumenta/diminui o cartão
  const fimDedoQ = e => { dedosQ.delete(e.pointerId); if (dedosQ.size < 2) pincaQ = null; };
  cv.addEventListener('pointerup', fimDedoQ); cv.addEventListener('pointercancel', fimDedoQ);
  cv.addEventListener('pointerdown', e => {
    if (cena !== 'lousa' && flutDesce(e)) return;
    if (cena === 'chamada' && img.naturalWidth) {
      const p = ponto(e), c = cartao();
      dedosQ.set(e.pointerId, p);
      if (dedosQ.size === 2 && progQ() > .5) {
        const [a, b] = [...dedosQ.values()];
        arrasto = null; pincaQ = {d: Math.max(30, Math.hypot(a[0] - b[0], a[1] - b[1])), tam: tamCartao};
        e.preventDefault(); capturar(e); return;
      }
      if (progQ() > .5 && p[1] > c.y - 110 && p[1] < c.y + c.ih + 40) { e.preventDefault(); capturar(e); arrasto = {dy: p[1] - c.y}; }
      return;
    }
    // encerramento: o selo @ vai para onde o dedo (ou a caneta) arrastar
    if (cena === 'fim') {
      if (!seloOn) return;
      const p = ponto(e), g = geoSelo(cx);
      if (Math.abs(p[0] - g.x) < g.w / 2 + 30 && Math.abs(p[1] - g.y) < g.h / 2 + 40) {
        e.preventDefault(); capturar(e); arrasto = {selo: [p[0] - g.x, p[1] - g.y]};
      }
      return;
    }
    if (cena !== 'lousa') return;
    fecharJanelas();
    const p = ponto(e);
    // dedo na bolinha da câmera: arrasta; um toque muda o tamanho (a palma, junto da caneta, não conta)
    if (e.pointerType === 'touch' && bolha && temCam() && !atual && (e.width || 0) <= 45 && performance.now() - canetaEm >= 600) {
      const g = geoBolha();
      if (Math.hypot(p[0] - g.x, p[1] - g.y) < g.r) { e.preventDefault(); capturar(e); arrasto = {bolha: [p[0] - g.x, p[1] - g.y], p0: p, mexeu: false}; return; }
    }
    if (e.pointerType === 'touch' && !ampliada && p[1] >= Q_H) {
      if (dedoNaImagem(e, p)) { e.preventDefault(); capturar(e); return; }
      dedoDesce(e); return;
    }
    // questão grande: a caneta risca nela; o dedo (um toque) volta para a lousa
    if (ampliada) {
      if (e.pointerType === 'touch') { if (performance.now() - ultToque > 400 && (e.width || 0) <= 45) ampliar(false); return; }
      e.preventDefault(); capturar(e);
      const {x0, y0, iw} = geoAmp(), u = k => [(k[0] - x0) * UQ / iw, (k[1] - y0) * UQ / iw, k[2]];
      apagando = borracha || (e.buttons & 2) || (e.buttons & 32);
      if (apagando) { pend = {alvo: 'n', antes: foto('n'), mudou: false}; apagarNota(u(p)); return; }
      atual = novoTraco(u(p), UQ / iw, e); atual.amp = u;
      armarForma(atual);
      return;
    }
    // tocar na questão pequena (dedo ou caneta) amplia
    if (p[1] < Q_H) {
      if (performance.now() - ultToque < 400) return;  // um toque só (alguns aparelhos mandam dois eventos)
      ampliar(true); return; }
    if (e.pointerType === 'touch') return;
    if (gesto?.toque) { soltarSel(); gesto = null; }  // a caneta chegou: o que o dedo movia fica onde está
    e.preventDefault(); capturar(e);
    // botão lateral da S Pen (barril = 2) ou ponta-borracha (32) apaga
    apagando = borracha || (e.buttons & 2) || (e.buttons & 32);
    canetaEm = performance.now(); dedos.clear(); pinca = null;
    if (apagando) { limparSel(); pend = {alvo: pag, antes: foto(pag), mudou: false}; apagarEm(paraPagina(p)); return; }
    if (modoLaco) { gesto = iniciarSel(paraPagina(p)); return; }
    limparSel();
    // com zoom, o traço fica mais fino na página (na tela parece do mesmo tamanho): dá para escrever miúdo
    atual = novoTraco(paraPagina(p), 1 / vz, e);
    armarForma(atual);
  });
  cv.addEventListener('pointermove', e => {
    if (flutMove(e)) return;
    if (gesto?.toque && gesto.toque.has(e.pointerId)) { moverImagem(e); return; }
    if (arrasto?.selo) { const p = ponto(e); seloPos = {x: (p[0] - arrasto.selo[0]) / W, y: (p[1] - arrasto.selo[1]) / H}; return; }
    if (arrasto?.bolha) {
      const p = ponto(e);
      if (Math.hypot(p[0] - arrasto.p0[0], p[1] - arrasto.p0[1]) > 15) arrasto.mexeu = true;
      if (arrasto.mexeu) Object.assign(bolhaPos, {x: (p[0] - arrasto.bolha[0]) / W, y: (p[1] - arrasto.bolha[1]) / H});
      return;
    }
    if (pincaQ && dedosQ.has(e.pointerId)) {
      dedosQ.set(e.pointerId, ponto(e));
      const [a, b] = [...dedosQ.values()];
      tamanhoCartao(pincaQ.tam * Math.hypot(a[0] - b[0], a[1] - b[1]) / pincaQ.d); return;
    }
    if (arrasto) { const c = cartao(); moverCartao((ponto(e)[1] - arrasto.dy - c.yMin) / Math.max(1, c.yMax - c.yMin)); return; }
    if (e.pointerType === 'touch') { dedoMove(e); return; }
    if (atual || apagando) canetaEm = performance.now();
    if (apagando && e.buttons) {
      if (ampliada) { const {x0, y0, iw} = geoAmp(); eventos(e).forEach(k => { const p = ponto(k); apagarNota([(p[0] - x0) * UQ / iw, (p[1] - y0) * UQ / iw]); }); }
      else eventos(e).forEach(k => apagarEm(paraPagina(ponto(k))));
      return;
    }
    if (gesto && e.buttons) {
      for (const k of eventos(e)) { const p = ponto(k); p[1] = Math.max(Q_H + 4, p[1]); arrastarSel(paraPagina(p)); }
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
    mesaSujo = true;
    if (e && flutSobe(e)) return;
    if (gesto?.toque && e && !gesto.toque.has(e.pointerId)) return;  // outro dedo (palma) não solta a imagem
    if (e && e.pointerType === 'touch') { dedos.delete(e.pointerId); if (dedos.size < 2) pinca = null; }
    if (arrasto?.selo) {  // guarda já "encaixado" na tela (o desenho limita às bordas)
      const g = geoSelo(cx); seloPos = {x: g.x / W, y: g.y / H}; localStorage.setItem(CHAVE_SELO_POS, JSON.stringify(seloPos));
    }
    if (arrasto?.bolha) {
      if (!arrasto.mexeu) bolhaPos.r = bolhaPos.r >= 300 ? 150 : bolhaPos.r + 75;
      const g = geoBolha(); bolhaPos = {x: g.x / W, y: g.y / H, r: g.r}; localStorage.setItem(CHAVE_BOLHA_POS + (deit ? 'Deitado' : ''), JSON.stringify(bolhaPos));
    }
    apagando = false; arrasto = null;
    if (pend) { if (pend.mudou) guardar(pend.alvo, pend.antes); pend = null; }
    if (gesto) { soltarSel(); gesto = null; return; }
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
    if (atual.amp) { delete atual.amp; registrar('n'); notas.push(atual); atual = null; return; }
    registrar(pag); paginas[pag].push(atual); atual = null; redesenharFundo();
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
    if (f) { virarForma(t, f); mesaSujo = true; if (navigator.vibrate) navigator.vibrate(15); }
  }, 550);
}

/* traço novo com a caneta escolhida. k = escala da página (1/zoom na lousa; régua UQ na questão grande) */
function novoTraco(pt, k, e) {
  const base = esp * k;
  return {id: novoId(), tipo: ferr, cor, esp: ferr === 'marca' ? espMarca(esp) * k : base, base, pr: e.pointerType === 'pen', pts: [pt], esc: k};
}

/* ---------- desfazer / refazer: cada passo guarda como a página (ou os riscos da questão, 'n') estava antes ---------- */
const listaDe = a => a === 'n' ? notas : paginas[a];
const foto = a => listaDe(a).map(t => ({...t}));
function definirLista(a, l) { if (a === 'n') notas = l; else paginas[a] = l; }
function guardar(alvo, antes) {
  hist.desf.push({alvo, antes});
  if (hist.desf.length > 300) hist.desf.shift();
  hist.ref = []; botoesHist();
}
const registrar = alvo => guardar(alvo, foto(alvo));
function voltarPasso(de, para) {
  if (atual || gesto) return;
  const e = de.pop(); if (!e) return;
  limparSel(true);
  para.push({alvo: e.alvo, antes: foto(e.alvo)});
  definirLista(e.alvo, e.antes);
  // mostra onde o passo aconteceu (outra página ou a questão grande)
  if (e.alvo === 'n') { if (!ampliada) ampliar(true); }
  else { if (ampliada) ampliar(false); if (e.alvo !== pag) irPag(e.alvo); }
  redesenharFundo(); botoesHist();
}
const desfazer = () => voltarPasso(hist.desf, hist.ref);
const refazer = () => voltarPasso(hist.ref, hist.desf);
function botoesHist() { if (!ui) return; $('#rdesf').disabled = !hist.desf.length; $('#rrefaz').disabled = !hist.ref.length; }
function irPag(n) {
  if (n < 0 || n >= paginas.length) return;
  limparSel(true); pag = n; atual = null; redesenharFundo(); atualizarPag();
}

/* ---------- ferramentas: caneta (com tipo) · borracha · laço ---------- */
function definirModo(m) {
  borracha = m === 'borracha';
  if (m !== 'laco') limparSel();
  modoLaco = m === 'laco';
  $('#rborr').classList.toggle('on', borracha);
  $('#rlaco').classList.toggle('on', modoLaco);
  $('#rtipo').classList.toggle('on', m === 'tinta');
  $('#rtipo').textContent = CANETAS.find(c => c[0] === ferr)[1];
  $('#rcolar').hidden = !clip || !clip.length;
  marcarCor();
}
function fecharJanelas() { ui.querySelectorAll('.banco, .espessura').forEach(d => d.remove()); fecharMais(); }
function fecharMais() { const m = ui && $('#rmais'); if (m) { m.hidden = true; $('#rmaisb').classList.remove('on'); } }
function usarCaneta(k) {
  ferr = k; localStorage.setItem(CHAVE_TIPO, ferr);
  espN = espsTipos[ferr]; esp = espDe(espN);
  definirModo('tinta');
}
function abrirTipos() {
  const ja = $('.tipos'); fecharJanelas(); if (ja) return;
  const d = document.createElement('div'); d.className = 'banco tipos';
  d.innerHTML = '<h4>Tipo de caneta</h4><div class="grade">' +
    CANETAS.map(([k, ic, n]) => `<button class="canetab${k === ferr ? ' on' : ''}" data-k="${k}">${ic} ${n}</button>`).join('') +
    '</div><div class="linha"><span style="font-size:12px;opacity:.7">Cada caneta guarda a sua espessura.</span><button id="rtfecha">Fechar</button></div>';
  d.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    usarCaneta(b.dataset.k); d.remove();
  });
  d.querySelector('#rtfecha').onclick = () => d.remove();
  $('.palco').appendChild(d);
}
function abrirBorracha() {
  const ja = $('.borr'); fecharJanelas(); if (ja) return;
  const d = document.createElement('div'); d.className = 'espessura borr';
  d.innerHTML = `<div class="topo"><span>Borracha</span></div>
    <div class="seg2"><button data-bm="traco">Apaga o traço inteiro</button><button data-bm="area">Apaga só onde passa</button></div>
    <div class="topo"><span>Tamanho</span><b></b></div>
    <input type="range" min="10" max="120" step="1" value="${bTam}">
    <div class="rapidas"><button id="rlimpa">🗑️ Limpar ${ampliada ? 'os riscos da questão' : 'a página'}</button><button id="rok" class="lar">OK</button></div>`;
  const salvar = () => localStorage.setItem(CHAVE_BORR, JSON.stringify({modo: bModo, tam: bTam}));
  const pinta = () => {
    d.querySelectorAll('[data-bm]').forEach(b => b.classList.toggle('lar', b.dataset.bm === bModo));
    d.querySelector('.topo b').textContent = bTam;
  };
  d.querySelectorAll('[data-bm]').forEach(b => b.onclick = () => { bModo = b.dataset.bm; salvar(); pinta(); });
  const r = d.querySelector('input'); r.oninput = () => { bTam = +r.value; salvar(); pinta(); };
  d.querySelector('#rlimpa').onclick = () => {
    const a = ampliada ? 'n' : pag;
    if (listaDe(a).length) { limparSel(true); registrar(a); definirLista(a, []); redesenharFundo(); }
    d.remove();
  };
  d.querySelector('#rok').onclick = () => d.remove();
  $('.palco').appendChild(d); pinta();
}
function mostrarFundo() { $('#rfundo').textContent = FUNDOS.find(f => f[0] === fundoTipo)[1]; }

/* ---------- laço (como nas Notas da Samsung): contorna os traços → mover (arrastar por dentro), girar (⟳),
   aumentar/diminuir (⤡), trocar a cor (toque numa cor), copiar/colar, duplicar e apagar.
   A seleção mora em coordenadas da página. As alças e o tracejado ficam numa camada que NÃO entra no vídeo. ---------- */
function dentro(p, poli) {
  let d = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const [xi, yi] = poli[i], [xj, yj] = poli[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) d = !d;
  }
  return d;
}
function caixaDe(ids) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const t of paginas[pag]) if (ids.has(t.id)) {
    const r = t.esp * escalaDe(t) / 2;
    for (const p of pontosReais(t)) { x0 = Math.min(x0, p[0] - r); y0 = Math.min(y0, p[1] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); }
  }
  return x0 === Infinity ? null : [x0 - 14, y0 - 14, x1 + 14, y1 + 14];
}
function selecionar(ids) {
  const base = ids.size && caixaDe(ids);
  sel = base ? {ids, base, acc: IDENT, m: IDENT} : null;
  mostrarSelbar(); redesenharFundo();
}
function selecionarLaco(poli) {
  if (poli.length < 3) {  // um toque em cima de uma imagem já a seleciona
    const t = paginas[pag].filter(t => ehImg(t) && dentro(poli[0], cantosImg(t))).pop();
    return selecionar(new Set(t ? [t.id] : []));
  }
  const ids = new Set();
  for (const t of paginas[pag]) {
    const p = pontosReais(t), passo = Math.max(1, Math.floor(p.length / 40));
    let n = 0, k = 0;
    for (let i = 0; i < p.length; i += passo) { n++; if (dentro(p[i], poli)) k++; }
    if (n && k / n >= .5) ids.add(t.id);  // metade do traço dentro do laço já conta
  }
  selecionar(ids);
}
const emSel = t => sel && sel.m !== IDENT ? {...t, m: mult(sel.m, t.m || IDENT)} : t;
function cantosSel() {
  const [x0, y0, x1, y1] = sel.base, M = mult(sel.m, sel.acc);
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => aplicar(M, p));
}
function alcasSel() {
  const c = cantosSel(), topo = [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2];
  const lado = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) || 1;
  const nx = (c[1][1] - c[0][1]) / lado, ny = (c[0][0] - c[1][0]) / lado;  // perpendicular, para "cima"
  return {c, topo, girar: [topo[0] + nx * 80 / vz, topo[1] + ny * 80 / vz], escala: c[2], centro: [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2]};
}
function iniciarSel(p) {
  const g = iniciarSelEm(p); if (g) return g;
  limparSel();
  return {laco: [p]};
}
function iniciarSelEm(p) {
  if (sel) {
    const a = alcasSel(), perto = (q, r) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r / vz;
    if (perto(a.girar, 60)) return {arraste: 'girar', p0: p, centro: a.centro};
    if (perto(a.escala, 55)) return {arraste: 'escala', p0: p, centro: a.centro};
    if (dentro(p, a.c)) return {arraste: 'mover', p0: p};
  }
  return null;
}
function arrastarSel(p) {
  const g = gesto;
  if (g.laco) { const u = g.laco[g.laco.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) > 4 / vz) g.laco.push(p); return; }
  if (!sel) return;
  if (g.arraste === 'mover') { sel.m = [1, 0, 0, 1, p[0] - g.p0[0], p[1] - g.p0[1]]; return; }
  const [cx0, cy0] = g.centro;
  let ang = 0, k = 1;
  if (g.arraste === 'girar') {
    ang = Math.atan2(p[1] - cy0, p[0] - cx0) - Math.atan2(g.p0[1] - cy0, g.p0[0] - cx0);
    const passo = Math.PI / 12, perto = Math.round(ang / passo) * passo;  // gruda em múltiplos de 15°
    if (Math.abs(ang - perto) < .05) ang = perto;
  } else {
    k = Math.max(.15, Math.min(8, Math.hypot(p[0] - cx0, p[1] - cy0) / Math.max(10, Math.hypot(g.p0[0] - cx0, g.p0[1] - cy0))));
  }
  const a = k * Math.cos(ang), b = k * Math.sin(ang);
  sel.m = [a, b, -b, a, cx0 - (a * cx0 - b * cy0), cy0 - (b * cx0 + a * cy0)];
}
function soltarSel() {
  const g = gesto;
  if (g.laco) return selecionarLaco(g.laco);
  if (!sel || sel.m === IDENT) return;
  registrar(pag);
  const m = sel.m;
  paginas[pag] = paginas[pag].map(t => sel.ids.has(t.id) ? {...t, m: mult(m, t.m || IDENT)} : t);
  sel.acc = mult(m, sel.acc); sel.m = IDENT;
}
function limparSel(sem) {
  if (!sel) return;
  sel = null; mostrarSelbar();
  if (!sem) redesenharFundo();
}
function mostrarSelbar() {
  const b = ui && $('.selbar'); if (!b) return;
  b.hidden = !sel;
  const ni = imgsSel().length;
  if (sel && ni === sel.ids.size) b.querySelector('span').textContent = '🖼️ Arraste · dois dedos ou ⤡ mudam o tamanho';
  else if (sel) b.querySelector('span').textContent = sel.ids.size === 1 ? '1 traço · toque numa cor para pintar' : `${sel.ids.size} traços · toque numa cor para pintar`;
}
const copias = l => l.map(t => ({...t, id: novoId()}));
function copiarSel() {
  if (!sel) return;
  clip = paginas[pag].filter(t => sel.ids.has(t.id)).map(t => ({...t}));
  $('#rcolar').hidden = false;
  const s = $('.selbar span'); s.textContent = '📋 Copiado! Use 📌 Colar (pode ser em outra página)';
}
function colarLista(l) {
  registrar(pag);
  paginas[pag].push(...l);
  if (!modoLaco) definirModo('laco');
  selecionar(new Set(l.map(t => t.id)));
}
function duplicarSel() {
  if (!sel) return;
  const d = 40 / vz, l = copias(paginas[pag].filter(t => sel.ids.has(t.id))).map(t => ({...t, m: mult([1, 0, 0, 1, d, d], t.m || IDENT)}));
  colarLista(l);
}
function colar() {
  if (!clip || !clip.length || ampliada) return;
  // colando na mesma página, por cima do original, desloca um pouco para dar para ver
  const ids = new Set(paginas[pag].map(t => t.id)), d = clip.some(t => ids.has(t.id)) ? 40 / vz : 0;
  colarLista(copias(clip).map(t => d ? {...t, m: mult([1, 0, 0, 1, d, d], t.m || IDENT)} : t));
}
function apagarSel() {
  if (!sel) return;
  registrar(pag);
  paginas[pag] = paginas[pag].filter(t => !sel.ids.has(t.id));
  limparSel();
}
/* camada de cima (só na tela): tracejado do laço, caixa da seleção e alças */
function desenharSobre() {
  if (!ov) return;
  if (ov.style.width !== cv.offsetWidth + 'px' || ov.style.left !== cv.offsetLeft + 'px' || ov.style.top !== cv.offsetTop + 'px') {
    Object.assign(ov.style, {left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: cv.offsetWidth + 'px', height: cv.offsetHeight + 'px'});
  }
  const precisa = cena === 'lousa' && !ampliada && (sel || gesto?.laco);
  if (!precisa) { if (ovSujo) { ox.clearRect(0, 0, W, H); ovSujo = false; } return; }
  ox.clearRect(0, 0, W, H); ovSujo = true;
  ox.save(); aplicarVista(ox);
  const lw = 4 / vz;
  ox.strokeStyle = '#1F6FEB'; ox.lineWidth = lw; ox.setLineDash([14 / vz, 10 / vz]);
  if (gesto?.laco) {
    ox.beginPath(); gesto.laco.forEach((p, i) => i ? ox.lineTo(p[0], p[1]) : ox.moveTo(p[0], p[1])); ox.stroke();
  }
  if (sel) {
    const a = alcasSel(), r = 24 / vz;
    ox.beginPath(); a.c.forEach((p, i) => i ? ox.lineTo(p[0], p[1]) : ox.moveTo(p[0], p[1])); ox.closePath(); ox.stroke();
    ox.setLineDash([]);
    ox.beginPath(); ox.moveTo(a.topo[0], a.topo[1]); ox.lineTo(a.girar[0], a.girar[1]); ox.stroke();
    ox.fillStyle = '#fff';
    ox.beginPath(); ox.arc(a.girar[0], a.girar[1], r, 0, 7); ox.fill(); ox.stroke();
    ox.beginPath(); ox.rect(a.escala[0] - r, a.escala[1] - r, 2 * r, 2 * r); ox.fill(); ox.stroke();
    ox.fillStyle = '#1F6FEB'; ox.font = `bold ${Math.round(30 / vz)}px sans-serif`; ox.textAlign = 'center'; ox.textBaseline = 'middle';
    ox.fillText('⟳', a.girar[0], a.girar[1] + 1 / vz); ox.fillText('⤡', a.escala[0], a.escala[1] + 1 / vz);
  }
  ox.restore();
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
  cor = c;
  if (sel && imgsSel().length === sel.ids.size) definirModo('tinta');  // só imagem selecionada: quer escrever
  else if (sel) {  // com algo selecionado pelo laço, a cor pinta a seleção (e o laço continua ligado)
    registrar(pag);
    paginas[pag] = paginas[pag].map(t => sel.ids.has(t.id) ? {...t, cor: c} : t);
  } else if (borracha || modoLaco) definirModo('tinta');
  if (doBanco) {  // cor nova entra no atalho (as 6 últimas)
    const l = coresAtalho().filter(x => x.toLowerCase() !== c.toLowerCase());
    if (l.length === coresAtalho().length) { l.unshift(c); localStorage.setItem(CHAVE_CORES, JSON.stringify(l.slice(0, 6))); pintarCores(); }
  }
  marcarCor();
}
function abrirBanco() {
  const ja = $('.banco:not(.tipos)'); fecharJanelas(); if (ja) return;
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
function usarEsp(n) {
  espN = Math.min(100, Math.max(1, Math.round(n))); esp = espDe(espN);
  espsTipos[ferr] = espN; localStorage.setItem(CHAVE_ESPS, JSON.stringify(espsTipos));
  if (ferr === 'caneta') localStorage.setItem(CHAVE_ESP, espN);
  mostrarEsp();
}
function abrirEspessura() {
  const ja = $('.espessura:not(.borr)'); fecharJanelas(); if (ja) return;
  const d = document.createElement('div'); d.className = 'espessura';
  const [, ic, nome] = CANETAS.find(c => c[0] === ferr);
  d.innerHTML = `<div class="topo"><span>Espessura: ${ic} ${nome}</span><b></b></div><div class="previa"><i></i></div>
    <input type="range" min="1" max="100" step="1" value="${espN}">
    <div class="rapidas">${[[6, 'Fininha'], [14, 'Fina'], [22, 'Média'], [34, 'Grossa'], [55, 'Pincel']].map(([n, t]) => `<button data-n="${n}">${t}</button>`).join('')}<button id="rok" class="lar">OK</button></div>`;
  const r = d.querySelector('input');
  const pinta = () => {
    // prévia no tamanho em que o traço aparece na tela (o canvas de 1080 px é mostrado menor)
    const k = cv.getBoundingClientRect().width / W, px = Math.max(2, (ferr === 'marca' ? espMarca(esp) : esp) * k * (ampliada ? 1 : vz));
    const i = d.querySelector('.previa i'); i.style.height = px + 'px'; i.style.background = cor; i.style.opacity = ferr === 'marca' ? .35 : 1;
    d.querySelector('.topo b').textContent = espN; r.style.setProperty('--c', cor);
  };
  const muda = n => { usarEsp(n); r.value = espN; pinta(); };
  r.oninput = () => muda(+r.value);
  d.querySelectorAll('[data-n]').forEach(b => b.onclick = () => muda(+b.dataset.n));
  d.querySelector('#rok').onclick = () => d.remove();
  $('.palco').appendChild(d); pinta();
}
function mostrarAuto() { const b = $('#rauto'); b.textContent = autoForma ? '📐 Formas: auto' : '📐 Formas: segurar'; b.classList.toggle('on', autoForma); }
function escalaCam() {
  const vw = video.videoWidth || 1, vh = video.videoHeight || 1;
  return {k: Math.max(W / vw, H / vh) * zoomDig};  // enche a tela
}
/* ---------- tela cheia: só a lousa e uma barra fina de ferramentas ---------- */
function telaCheia(v) {
  if (!ui) return;
  ui.classList.toggle('cheia', !!v);
  $('#rcheia').textContent = v ? 'Sair' : '⛶';
  $('#rcheia').title = v ? 'sair da tela cheia' : 'tela cheia: esconde o resto e aumenta a lousa';
  try {
    if (v && !document.fullscreenElement) ui.requestFullscreen?.({navigationUI: 'hide'})?.catch(() => {});
    if (!v && !deit && document.fullscreenElement) document.exitFullscreen().catch(() => {});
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

/* ---------- 🖼️ imagens da galeria ---------- */
function botaoImagem() {
  if (atual || gesto) return;
  if (!bandeja.length) return escolherImagens();
  abrirBandeja();
}
/* a galeria cobre o app e o celular pode congelar câmera e lousa: gravando, pausa antes de abrir */
function escolherImagens() {
  fecharJanelas();
  if (gravando && !pausado) { pausar(); pausaImg = true; mostrarPausa(); }
  const i = document.createElement('input'), dona = ui; i.type = 'file'; i.accept = 'image/*'; i.multiple = true;
  i.onchange = async () => {
    const novas = [], falhou = [];
    for (const f of i.files) { try { novas.push(await Imagens.carregar(f)); } catch (e) { console.warn('imagem:', e); falhou.push(f.name); } }
    if (ui !== dona) return;  // fechou a tela enquanto carregava
    bandeja.push(...novas); voltouDaGaleria();
    if (novas.length === 1) usarImagem(novas[0]); else if (novas.length) abrirBandeja();
    if (falhou.length) alert('Não consegui abrir: ' + falhou.join(', ') + '. Tente uma foto JPG ou PNG, ou um print dela.');
  };
  i.oncancel = () => { if (ui === dona) voltouDaGaleria(); };
  i.click();
}
/* na volta da galeria a câmera pode ter parado */
function voltouDaGaleria() {
  if (cena !== 'lousa' || bolha) { if (temCam()) video.play().catch(() => {}); else religarCamera(); }
  const mic = stream?.getAudioTracks()[0];
  if (gravando && mic && mic.readyState === 'ended') alert('O celular desligou o microfone enquanto a galeria estava aberta. Toque em Parar para guardar o que já gravou e comece outra gravação.');
}
function abrirBandeja() {
  const ja = $('.bandeja'); fecharJanelas(); if (ja) return;
  const d = document.createElement('div'); d.className = 'banco bandeja';
  d.innerHTML = `<h4>Imagens desta gravação</h4><p>${cena === 'lousa' ? 'Toque para colocar na lousa.' : 'Toque para mostrar ao seu lado.'}</p><div class="fotos"></div>
    <div class="linha"><button class="lar" data-b="mais">➕ Da galeria</button><button data-b="fecha">Fechar</button></div>`;
  for (const im of bandeja) {
    const b = document.createElement('button'), m = document.createElement('canvas'), [w, h] = Imagens.caber(im.width, im.height, 160, 160, 1);
    m.width = Math.max(1, w); m.height = Math.max(1, h); m.getContext('2d').drawImage(im, 0, 0, m.width, m.height);
    b.appendChild(m); b.onclick = () => { d.remove(); usarImagem(im); }; d.querySelector('.fotos').appendChild(b);
  }
  d.querySelector('[data-b=mais]').onclick = escolherImagens; d.querySelector('[data-b=fecha]').onclick = () => d.remove();
  $('.palco').appendChild(d);
}
function usarImagem(im) {
  if (cena !== 'lousa') return flutuar(im);
  if (atual || gesto) return;
  if (ampliada) ampliar(false);
  // no meio da parte da página que está aparecendo
  const [x, y] = paraPagina([W / 2, Q_H + LH() / 2]);
  colarLista([Imagens.objeto(im, novoId(), x, y, W * .7 / vz, LH() * .5 / vz)]);
}
const cantosImg = t => [[t.x, t.y], [t.x + t.w, t.y], [t.x + t.w, t.y + t.h], [t.x, t.y + t.h]].map(p => t.m ? aplicar(t.m, p) : p);
const prontoSel = () => sel && imgsSel().length === sel.ids.size ? definirModo('tinta') : limparSel();
/* imagem selecionada também obedece ao dedo: um arrasta (ou puxa ⟳ e ⤡), dois mudam o tamanho */
function dedoNaImagem(e, p) {
  if (!imgsSel().length || atual || dedos.size || (e.width || 0) > 45 || performance.now() - canetaEm < 600) return false;
  const pp = paraPagina(p);
  if (gesto) {
    if (!gesto.toque || gesto.toque.size !== 1) return false;
    gesto.toque.set(e.pointerId, pp);
    const [a, b] = [...gesto.toque.values()];
    gesto = {toque: gesto.toque, arraste: 'pinca', d: Math.max(20 / vz, Math.hypot(a[0] - b[0], a[1] - b[1])), meio: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m0: sel.m};
    return true;
  }
  const g = iniciarSelEm(pp); if (!g) return false;
  gesto = {...g, toque: new Map([[e.pointerId, pp]])};
  return true;
}
function moverImagem(e) {
  const pp = paraPagina(ponto(e)); gesto.toque.set(e.pointerId, pp);
  if (gesto.arraste !== 'pinca') return arrastarSel(pp);
  const [a, b] = [...gesto.toque.values()], [mx, my] = gesto.meio;
  const k = Math.max(.15, Math.min(8, Math.hypot(a[0] - b[0], a[1] - b[1]) / gesto.d));
  sel.m = mult([k, 0, 0, k, (a[0] + b[0]) / 2 - k * mx, (a[1] + b[1]) / 2 - k * my], gesto.m0);
}
/* na câmera: entra e sai com um zoom curto */
const DUR_F = 350, dedosF = new Map();
let pegaF = null;  // {x, y, d, pos}: como estava quando os dedos encostaram
function progF() { return flut ? flut.de + (flut.alvo - flut.de) * Math.min(1, (performance.now() - flut.t0) / DUR_F) : 0; }
function flutuar(im) {
  if (im) flut = {im, de: 0, alvo: 1, t0: performance.now()};
  else if (flut) { flut = {...flut, de: progF(), alvo: 0, t0: performance.now()}; dedosF.clear(); pegaF = null; }
  mostrarFlut();
}
function mostrarFlut() { if (ui) $('#rimgtira').hidden = !flut || !flut.alvo; }
function desenharFlut(c) {
  if (!flut) return;
  const p = progF();
  if (!flut.alvo && p <= .001) { flut = null; return; }
  const g = Imagens.geoFlut(flut.im, flutPos, W, H), k = .6 + .4 * (flut.alvo ? mola(p) : saida(p));
  c.save(); c.globalAlpha = Math.min(1, p * 1.5); c.translate(g.x, g.y); c.scale(k, k);
  c.fillStyle = '#fff'; retArred(c, -g.w / 2 - g.b, -g.h / 2 - g.b, g.w + 2 * g.b, g.h + 2 * g.b, 24); c.fill();
  c.imageSmoothingQuality = 'high'; c.drawImage(flut.im, -g.w / 2, -g.h / 2, g.w, g.h);
  c.restore();
}
function pegarFlut() {
  const l = [...dedosF.values()], g = Imagens.geoFlut(flut.im, flutPos, W, H);
  flutPos = {x: g.x / W, y: g.y / H, k: g.k};
  pegaF = {...meioF(l), pos: flutPos};
}
const meioF = l => l.length > 1 ? {x: (l[0][0] + l[1][0]) / 2, y: (l[0][1] + l[1][1]) / 2, d: Math.max(30, Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]))} : {x: l[0][0], y: l[0][1], d: 0};
function flutDesce(e) {
  if (!flut || !flut.alvo || dedosF.size > 1) return false;
  const p = ponto(e), g = Imagens.geoFlut(flut.im, flutPos, W, H);
  if (!dedosF.size && (Math.abs(p[0] - g.x) > g.w / 2 + 30 || Math.abs(p[1] - g.y) > g.h / 2 + 30)) return false;
  e.preventDefault(); capturar(e); dedosF.set(e.pointerId, p); pegarFlut();
  return true;
}
function flutMove(e) {
  if (!flut || !pegaF || !dedosF.has(e.pointerId)) return false;
  dedosF.set(e.pointerId, ponto(e));
  const m = meioF([...dedosF.values()]), o = pegaF;
  flutPos = {x: o.pos.x + (m.x - o.x) / W, y: o.pos.y + (m.y - o.y) / H, k: o.d ? Math.min(Imagens.K_MAX, Math.max(Imagens.K_MIN, o.pos.k * m.d / o.d)) : o.pos.k};
  return true;
}
function flutSobe(e) {
  if (!dedosF.delete(e.pointerId)) return false;
  if (dedosF.size && flut) pegarFlut(); else pegaF = null;
  return true;
}

/* ---------- cenas e gravação ---------- */
function atualizarPag() {
  $('#rnum').textContent = `${pag + 1}/${paginas.length}`;
  $('#rant').disabled = pag === 0; $('#rprox').disabled = pag === paginas.length - 1;
}
function irParaLousa() {
  flut = null; dedosF.clear(); pegaF = null; mostrarFlut(); fecharJanelas();
  cena = 'lousa'; if (bolha) religarCamera(); else desligarCamera();
  mostrarZoom(); redesenharFundo(); $('#rbolha').hidden = false;
  $('#rlousa').hidden = true; $('#rposi').hidden = true; $('#rselo').hidden = true; $('#refselo').hidden = true; $('#rferr').hidden = false; $('#rfim').hidden = false;
  avisar('Cena 2: só a S Pen risca (o dedo não). Botão da caneta = borracha. Toque na questão para ampliar e riscar nela; um toque com o dedo volta. Dois dedos = zoom na lousa. Desenhe uma forma e segure a caneta parada no fim: ela vira círculo, reta, triângulo… 🖊️ troca a caneta (tinteiro, lápis, marca-texto); 🧽 tocado de novo escolhe a borracha; ➰ seleciona para mover, girar e aumentar. No fim, 🎥 Encerramento volta para a câmera.');
  if (rot || livre) avisar('Só a S Pen risca. Dedo: arrasta a sua câmera (um toque muda o tamanho) e dois dedos dão zoom na lousa. “Só eu na tela” volta para a câmera; a gravação continua.');
}
function irParaEncerramento() {
  if (atual) return;
  ampliar(false); limparSel(); telaCheia(false); fecharJanelas(); cena = 'fim'; $('#rbolha').hidden = true;
  $('#rferr').hidden = true; $('#rfim').hidden = true; $('#rselo').hidden = false; mostrarSelo(); mostrarZoom();
  seloT0 = performance.now() + 700;  // o selo "pula" na tela logo depois que a câmera volta
  $('#rlousa').hidden = false; $('#rlousa').textContent = '✍️ Voltar à lousa';
  avisar('Encerramento: só você na tela, sem a questão. O selo @ aparece sozinho: arraste-o com o dedo para onde quiser (🏷️ tira ou põe). Despeça-se e toque em ⏹ Parar.');
  if (rot || livre) avisar('Só você na tela. Toque em “Voltar à lousa” para escrever de novo. 🏷️ põe ou tira o @ da tela.');
  religarCamera();
}
/* pausa: o trecho parado não entra no vídeo */
function pausar() {
  if (!rec || !gravando) return;
  if (pausado) { rec.resume(); t0 += performance.now() - tPausa; } else { rec.pause(); tPausa = performance.now(); }
  pausado = !pausado; mostrarPausa();
  if (!pausado && deit && !document.fullscreenElement) deitarTela();  // a galeria pode ter tirado da tela cheia
}
function deitarTela() { try { ui.requestFullscreen?.({navigationUI: 'hide'})?.then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch {} }
function mostrarPausa() {
  if (!pausado) pausaImg = false;
  $('.retoma')?.remove();
  if (pausaImg) {  // pausou sozinho para abrir a galeria: o botão de continuar fica em cima do quadro, em qualquer cena
    const b = document.createElement('button'); b.className = 'retoma'; b.textContent = '▶ Continuar a gravação'; b.onclick = pausar; $('.palco').appendChild(b);
  }
  $('#rpausa').hidden = $('#rpausa2').hidden = !gravando; $('#rleve').disabled = gravando;
  $('#rpausa').textContent = pausado ? '▶ Continuar' : '⏸ Pausar'; $('#rpausa2').textContent = pausado ? '▶' : '⏸';
}
/* manda a gravação crua (e o texto) pelo compartilhar do celular; o Claude edita a partir da pasta do Drive */
async function mandarDrive(blob, nome, texto) {
  const video = new File([blob], nome, {type: blob.type}), files = [video];
  if (texto) files.push(new File([texto], nome.replace(/\.\w+$/, '') + ' - ROTEIRO.txt', {type: 'text/plain'}));
  const pode = f => !!(navigator.canShare && navigator.canShare({files: f}));
  const vai = pode(files) ? files : pode([video]) ? [video] : null;
  if (!vai) { alert(`Este navegador não compartilha vídeo. Salve o arquivo e coloque na pasta "${PASTA_DRIVE}" do Drive.`); return false; }
  try { await navigator.share({files: vai}); }
  catch (e) { if (e.name !== 'AbortError') alert('Não deu para compartilhar: ' + e.message + '\nSalve o vídeo e suba pelo app do Drive.'); return false; }
  alert(`Se escolheu o Drive, confira se foi para a pasta "${PASTA_DRIVE}". Quando terminar de subir, avise o Claude: "gravei, edita".`);
  return true;
}
async function gravar() {
  if (!stream || !stream.getAudioTracks().length) {
    try { const a = await navigator.mediaDevices.getUserMedia({audio: MIC}); a.getAudioTracks().forEach(t => (stream ||= new MediaStream()).addTrack(t)); }
    catch (e) { return alert('Preciso do microfone para gravar: ' + e.message); }
  }
  const saida = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...stream.getAudioTracks()]);
  const mt = tipo();
  partes = [];
  rec = new MediaRecorder(saida, {...(mt ? {mimeType: mt} : {}), videoBitsPerSecond: leve ? 4.5e6 : 6e6, audioBitsPerSecond: 128000});
  rec.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
  rec.start(1000);
  gravando = true; pausado = false; t0 = performance.now(); mostrarPausa();
  // gravando a chamada: o vídeo começa só com você, e a questão entra com o efeito meio segundo depois
  if (cena === 'chamada' && img.naturalWidth && qAlvo) animarQuestao(true, 0, 600);
  if (cena === 'fim' && seloOn) seloT0 = performance.now() + 500;
  $('.rec').hidden = false; $('#rgrava').textContent = '⏹ Parar'; $('#rparar').hidden = false;
  try { wake = await navigator.wakeLock?.request('screen'); } catch {}
}
async function parar() {
  if (!rec) return;
  const segundos = Math.round(((pausado ? tPausa : performance.now()) - t0) / 1000);
  const fim = new Promise(ok => { rec.onstop = ok; });
  rec.stop(); await fim;
  gravando = pausado = false; mostrarPausa(); $('.rec').hidden = true; $('#rgrava').textContent = '⏺ Gravar'; $('#rparar').hidden = true;
  try { await wake?.release(); } catch {} wake = null;
  const ext = (rec.mimeType || '').includes('mp4') ? 'mp4' : 'webm';
  const cru = new Blob(partes, {type: (rec.mimeType || 'video/webm').split(';')[0]});
  rec = null;
  if (!rot && !livre) marcarResolvida(q.id);
  const base = `${(q.titulo || (livre ? 'Lousa' : 'Questão')).replace(/[\\/:*?"<>|·]+/g, '-').replace(/\s+/g, ' ').trim()}`;
  const nome = `${base} - ${rot || livre ? 'GRAVAÇÃO' : 'resolução'}.${ext}`;
  if (q.aoGravar) q.aoGravar(cru, nome, segundos);
  const fim_ = document.createElement('div'); fim_.className = 'fim';
  (deit ? ui : $('.palco')).appendChild(fim_);  // deitado: o quadro é baixo, a tela final usa a tela toda
  /* som: o professor escolhe ouvindo (fica guardado para a próxima). Cada versão é feita uma vez só. */
  const versoes = {original: Promise.resolve(cru)};
  const fazer = m => versoes[m] ||= videoComVozLimpa(cru, m);
  let modo = SONS.some(s => s[0] === localStorage.getItem(CHAVE_SOM)) ? localStorage.getItem(CHAVE_SOM) : 'medio';
  if (rot) modo = 'original';  // vai para a edição: a voz é limpa no PC (e vídeo longo demoraria no celular)
  if (livre && segundos > 180) modo = 'original';  // vídeo longo: mostra logo; limpar a voz fica a um toque
  let blob = cru, url = '';
  async function mostrar(m) {
    fim_.querySelectorAll('[data-som]').forEach(b => { b.disabled = true; b.classList.toggle('lar', b.dataset.som === m); });
    const v = fim_.querySelector('video'), info = fim_.querySelector('.som-info');
    if (info) info.textContent = '🎙️ Preparando o som…';
    if (!v) fim_.innerHTML = '<b>🎙️ Preparando o som…</b><p>Uns segundos por minuto de vídeo.</p>';
    try { blob = await fazer(m); modo = m; if (!rot) localStorage.setItem(CHAVE_SOM, m); }
    catch (e) { console.warn('limpeza da voz:', e); delete versoes[m]; if (m !== 'original') return mostrar('original'); }
    if (!ui) return;
    if (q.aoSom) q.aoSom(blob);  // a lista guarda a versão com o som escolhido
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    desenharFim();
  }
  function desenharFim() {
    const nomeSom = SONS.find(s => s[0] === modo)[1];
    fim_.innerHTML = `<b>Vídeo pronto (${Math.round(blob.size / 1e6 * 10) / 10} MB)</b><video src="${url}" controls playsinline></video>
      <div class="som-info">Som: ${nomeSom}. Ouça e troque se quiser:</div>
      <div class="linha">${SONS.map(([m, n]) => `<button data-som="${m}" class="${m === modo ? 'lar' : ''}">${n}</button>`).join('')}</div>
      <div class="linha"><button id="rdrive" class="lar">📤 Mandar para o Claude editar (Drive)</button></div>
      <div class="linha"><button id="rcomp">📲 Compartilhar</button><a id="rbaixar" download="${nome}" href="${url}"><button>⬇️ Salvar</button></a></div>
      <div class="linha"><button id="rcont">✍️ Continuar na lousa</button><button id="rsair">Fechar</button></div>`;
    fim_.querySelectorAll('[data-som]').forEach(b => b.onclick = () => b.dataset.som !== modo && mostrar(b.dataset.som));
    fim_.querySelector('#rdrive').onclick = () => mandarDrive(cru, `${base} - GRAVAÇÃO.${ext}`, rot ? rot.texto : livre ? '' : `${q.titulo || 'Questão'}\n\nGABARITO:\n${q.gabarito || 'sem gabarito'}`);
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
  if (teclas) document.removeEventListener('keydown', teclas);
  teclas = null; sel = null; gesto = null; ov = ox = null;
  try { if (deit) screen.orientation?.unlock?.(); } catch {}
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (mesaOn) { mesaOn = false; remotos.clear(); Mesa.soltar(); }
  if (stream) stream.getTracks().forEach(t => t.stop());
  camVid?.getTracks().forEach(t => t.stop()); camVid = null;
  stream = null; rec = null; gravando = false;
  bandeja = []; flut = null; camada = null; pausaImg = false;
  if (clip?.some(ehImg)) clip = null;  // não segura foto na memória depois de fechar
  ui.remove(); ui = null;
  if (q && q.aoFim) q.aoFim();
}

window.Resolver = {abrir, mandarDrive, resolvidas, latexLegivel};
