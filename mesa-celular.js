/* 🖊️ Tablet como mesa digitalizadora da lousa (lado do CELULAR). Quem grava é sempre o celular: o tablet (mesa.html) só manda
   a caneta e os botões, e recebe de volta a imagem da lousa. O "aperto de mão" passa pelo servidor gratuito do PeerJS;
   os traços vão direto de um aparelho para o outro, pelo Wi-Fi (WebRTC).
   A conexão fica viva entre uma gravação e outra (só troca a api), para o tablet não ter de conectar de novo. */
const ICE = [{urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']}, {urls: 'stun:stun.cloudflare.com:3478'}];
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789', CHAVE = 'mesaCodigo';
let api = null, peer = null, conn = null, livre = true, envio = 0, sinal = 0, ultEstado = '', situacao = 'Preparando…', refaz = null;

export const codigo = () => {
  let c = localStorage.getItem(CHAVE);
  if (!c) { c = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => LETRAS[b % LETRAS.length]).join(''); localStorage.setItem(CHAVE, c); }
  return c;
};
export const link = () => new URL('mesa.html', location.href).href.split('#')[0] + '#' + codigo();
const script = src => new Promise((ok, erro) => {
  const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => erro(new Error('sem internet?')); document.head.appendChild(s);
});
function avisar(t) { situacao = t; api?.situacao(t, ligada()); }
export const ligada = () => !!(conn && conn.open);

export async function ligar(a) {
  api = a; ultEstado = ''; livre = true;
  avisar(ligada() ? '✅ Tablet conectado' : situacao);
  if (ligada()) { mandar({t: 'volta'}); return; }
  if (!peer || peer.destroyed) await abrirPeer();
}
/** fechou a lousa: o tablet fica esperando a próxima */
export function soltar() { api = null; mandar({t: 'espera'}); }

async function abrirPeer() {
  clearTimeout(refaz);
  try { if (!window.Peer) await script('vendor/peerjs.min.js'); }
  catch (e) { avisar('⚠️ Não carreguei a conexão (' + e.message + ')'); return; }
  if (peer && !peer.destroyed) return;
  const p = peer = new window.Peer('delmao-lousa-' + codigo(), {debug: 0, config: {iceServers: ICE}});
  const denovo = ms => { clearTimeout(refaz); refaz = setTimeout(() => { if (peer === p) { try { p.destroy(); } catch {} abrirPeer(); } }, ms); };
  p.on('open', () => { if (!ligada()) avisar('Esperando o tablet…'); });
  p.on('error', e => {
    if (e.type === 'peer-unavailable' || ligada()) return;
    avisar(e.type === 'unavailable-id' ? 'Outra aba do app está usando a conexão. Tentando de novo…' : '⚠️ Sem conexão com a internet. Tentando de novo…');
    denovo(4000);
  });
  p.on('disconnected', () => setTimeout(() => { if (peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 2000));
  p.on('connection', c => {
    c.on('open', () => {
      if (conn && conn !== c) { try { conn.close(); } catch {} }  // vale o último tablet que conectou
      conn = c; livre = true; ultEstado = ''; sinal = performance.now();
      avisar('✅ Tablet conectado'); api ? api.chegou() : mandar({t: 'espera'});
    });
    c.on('data', d => { if (c === conn) receber(d); });
    const saiu = () => { if (c === conn) { conn = null; api?.saiu(); avisar('O tablet saiu. Esperando ele voltar…'); } };
    c.on('close', saiu); c.on('error', saiu);
  });
}
setInterval(() => { if (ligada() && performance.now() - sinal > 9000) { const c = conn; try { c.close(); } catch {} if (conn === c) { conn = null; api?.saiu(); avisar('O tablet saiu. Esperando ele voltar…'); } } }, 3000);

function mandar(d) { if (ligada()) try { conn.send(d); } catch {} }
const num = (v, a, b) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a; };
function receber(d) {
  if (!d || typeof d !== 'object') return;
  sinal = performance.now();
  if (d.t === 'ping') return mandar({t: 'pong'});
  if (d.t === 'ok') { livre = true; return; }
  if (!api) return;
  if (d.t === 'oi') { livre = true; ultEstado = ''; api.chegou(); }
  else if (d.t === 'p' && ['d', 'm', 'u'].includes(d.k) && Array.isArray(d.pts)) {
    api.caneta({k: d.k, id: num(d.id, 0, 99), n: num(d.n, 0, 1e9), b: num(d.b, 0, 63) | 0, dedo: !!d.dedo,
      pts: d.pts.slice(0, 400).map(p => [num(p && p[0], -200, 4000), num(p && p[1], -200, 4000), num(p && p[2], 0, 1)])});
  } else if (d.t === 'c') api.comando(String(d.c), d.v);
}

/** só manda outra imagem depois que o tablet mostrou a anterior: rede lenta não acumula atraso */
export const podeImagem = () => ligada() && (livre || performance.now() - envio > 2500);
export function imagem(buf, visto) { livre = false; envio = performance.now(); mandar({t: 'img', img: buf, v: visto}); }
export function estado(e) { const j = JSON.stringify(e); if (j !== ultEstado) { ultEstado = j; mandar({t: 'est', e}); } }
export async function desenharQR(el) {
  if (!window.qrcode) await script('vendor/qrcode.js');
  const q = window.qrcode(0, 'M'); q.addData(link()); q.make();
  el.innerHTML = q.createSvgTag({cellSize: 6, margin: 2, scalable: true});
}
