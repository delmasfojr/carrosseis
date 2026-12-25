/* 🖊️ Mesa do Delmão (lado do TABLET): manda a caneta para a lousa do celular (resolver.js) e mostra a lousa de volta.
   O traço aparece aqui na hora ("eco"); quando chega a imagem do celular que já tem esse traço, o eco sai. Nada é gravado aqui. */
import {desenharTraco} from './tinta.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const ICE = [{urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302']}, {urls: 'stun:stun.cloudflare.com:3478'}];
const base = $('#base'), eco = $('#eco'), bx = base.getContext('2d'), ex = eco.getContext('2d', {desynchronized: true});
let codigo = '', peer = null, conn = null, ultimo = 0, est = null, W = 1080, H = 1920, querendo = false, tenta = null;
let n = 0, ecos = [], atual = null, fila = [], canetaEm = -1e9, dedo = localStorage.getItem('mesaDedo') === '1', redesenhar = true, trava = null, mexendoEsp = 0;
const dedos = new Set();

/* ---------- conexão ---------- */
const limpa = c => String(c || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6);
const mandar = d => { if (conn && conn.open) try { conn.send(d); } catch {} };
const cmd = (c, v) => mandar({t: 'c', c, v});
function sit(t) { $('#sit').textContent = t; if (!$('#mesa').hidden) aviso(t); }
function aviso(t) { $('#aviso').textContent = t || ''; $('#aviso').hidden = !t; }
function entrar(c) {
  codigo = limpa(c);
  if (codigo.length !== 6) return sit('O código tem 6 letras ou números.');
  localStorage.setItem('mesaCodigoTablet', codigo); $('#cod').value = codigo;
  querendo = true; sit('Procurando o celular…'); ligar();
}
function ligar() {
  clearTimeout(tenta);
  if (!querendo || (conn && conn.open)) return;
  if (!window.Peer) return sit('Sem internet para começar a conexão.');
  try { peer?.destroy(); } catch {}
  conn = null;
  const p = peer = new window.Peer({debug: 0, config: {iceServers: ICE}});
  tenta = setTimeout(() => { if (peer === p && !(conn && conn.open)) { sit('Não achei o celular ainda. Os dois estão no mesmo Wi-Fi, com a lousa aberta no celular? Tentando de novo…'); ligar(); } }, 9000);
  p.on('open', () => {
    const c = p.connect('delmao-lousa-' + codigo, {reliable: true});
    c.on('open', () => {
      if (peer !== p) return;
      clearTimeout(tenta); conn = c; ultimo = performance.now(); n = 0; ecos = []; atual = null; fila = []; redesenhar = true;
      $('#entrar').hidden = true; $('#mesa').hidden = false; aviso(''); mandar({t: 'oi'}); ajustar(); acordado();
    });
    c.on('data', d => { if (c === conn) receber(d); });
    c.on('close', () => { if (c === conn) caiu(); });
  });
  p.on('error', e => { if (peer === p && !(conn && conn.open) && e.type !== 'peer-unavailable') sit('Sem conexão. Tentando de novo…'); });
}
function caiu() { conn = null; if (!querendo) return; sit('A conexão caiu. Voltando…'); clearTimeout(tenta); tenta = setTimeout(ligar, 1200); }
setInterval(() => {
  if (!conn) return;
  if (performance.now() - ultimo > 7000) { const c = conn; caiu(); try { c.close(); } catch {} } else mandar({t: 'ping'});
}, 2000);
async function acordado() { try { trava = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && conn) acordado(); });

async function receber(d) {
  ultimo = performance.now();
  if (d.t === 'est') { est = d.e; mostrar(); }
  else if (d.t === 'volta') mandar({t: 'oi'});
  else if (d.t === 'espera') { est = null; ecos = []; atual = null; redesenhar = true; aviso('Conectado. Abra a lousa no celular para começar.'); }
  else if (d.t === 'img') {
    try {
      const b = await createImageBitmap(new Blob([d.img], {type: 'image/jpeg'}));
      if (b.width !== W || b.height !== H) { W = b.width; H = b.height; }
      if (base.width !== W || base.height !== H) { base.width = eco.width = W; base.height = eco.height = H; ajustar(); }
      bx.drawImage(b, 0, 0); b.close();
      ecos = ecos.filter(t => !t.fim || t.n > d.v); redesenhar = true;
    } catch (e) { console.warn('imagem', e); }
    mandar({t: 'ok'});
  }
}

/* ---------- botões (o celular manda; aqui só espelha) ---------- */
function mostrar() {
  const e = est; if (!e) return;
  const lousa = e.cena === 'lousa';
  aviso(e.fim ? 'Gravação parada. Veja o vídeo no celular.' : lousa ? '' : '🎥 Só você na tela. Toque em ✍️ Lousa para escrever.');
  $('#gravar').textContent = e.fim ? '✍️ Continuar' : e.gravando ? '⏹ Parar' : '⏺ Gravar'; $('#gravar').dataset.c = e.fim ? 'continuar' : 'gravar';
  $('#pausar').hidden = !e.gravando; $('#pausar').textContent = e.pausado ? '▶' : '⏸';
  $('#tempo').textContent = e.gravando ? (e.pausado ? '⏸ ' : '● ') + Math.floor(e.tempo / 60) + ':' + String(e.tempo % 60).padStart(2, '0') : '';
  $('#cena').textContent = lousa ? '🎥 Só eu' : '✍️ Lousa'; $('#cena').classList.toggle('lar', !lousa);
  $('#bolha').hidden = !lousa; $('#bolha').classList.toggle('on', e.bolha);
  $('#questao').hidden = !lousa || !e.questao; $('#questao').textContent = e.ampliada ? '↩ Lousa' : '🔎 Questão';
  $$('[data-tipo]').forEach(b => b.classList.toggle('on', e.modo === 'tinta' && b.dataset.tipo === e.ferr));
  $('#borracha').classList.toggle('on', e.modo === 'borracha'); $('#laco').classList.toggle('on', e.modo === 'laco'); $('#laco').disabled = e.ampliada;
  $('#desf').disabled = !e.desf; $('#refaz').disabled = !e.refaz; $('#selo').hidden = !e.sel;
  const cs = $('#cores'), j = e.cores.join();
  if (cs.dataset.j !== j) {
    cs.dataset.j = j; cs.innerHTML = '';
    for (const c of e.cores) { const b = document.createElement('button'); b.className = 'cor'; b.style.background = c; b.dataset.cor = c; b.onclick = () => cmd('cor', c); cs.append(b); }
  }
  $$('#cores .cor').forEach(b => b.classList.toggle('on', b.dataset.cor.toLowerCase() === e.cor.toLowerCase()));
  if (performance.now() - mexendoEsp > 600) $('#esp').value = e.espN;
  $('#espn').textContent = e.espN;
  $('#pg').textContent = `${e.pag}/${e.npag}`; $('#pant').disabled = e.pag <= 1 || e.ampliada; $('#pprox').disabled = e.pag >= e.npag || e.ampliada;
  $('#zoom').hidden = e.zoom < 1.01;
  const f = $('#fala'), tinha = f.hidden; f.hidden = !e.fala;
  if (e.fala) {
    f.querySelector('small').textContent = `${e.fala.i}/${e.fala.n} · ${e.fala.cena}` + (e.fala.quadro ? ` · escreva: ${e.fala.quadro}` : '');
    const s = f.querySelector('span'); if (s.textContent !== e.fala.txt) { s.textContent = e.fala.txt; s.parentElement.scrollTop = 0; }
  }
  if (tinha !== f.hidden || W !== e.W || H !== e.H) ajustar();
  redesenhar = true;
}
$$('[data-c]').forEach(b => b.onclick = () => cmd(b.dataset.c, b.dataset.v ? +b.dataset.v : undefined));
$$('[data-tipo]').forEach(b => b.onclick = () => cmd('ferr', b.dataset.tipo));
$('#cena').onclick = () => cmd('cena', est?.cena === 'lousa' ? 'camera' : 'lousa');
$('#esp').oninput = e => { mexendoEsp = performance.now(); cmd('esp', +e.target.value); };
const pintarDedo = () => $('#dedo').classList.toggle('on', dedo);
$('#dedo').onclick = () => { dedo = !dedo; localStorage.setItem('mesaDedo', dedo ? '1' : '0'); pintarDedo(); }; pintarDedo();
$('#cheia').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.({navigationUI: 'hide'}).catch(() => {});
$('#sair').onclick = () => { querendo = false; clearTimeout(tenta); try { peer?.destroy(); } catch {} conn = null; $('#mesa').hidden = true; $('#entrar').hidden = false; sit(''); };
$('#conectar').onclick = () => entrar($('#cod').value);
$('#cod').onkeydown = e => { if (e.key === 'Enter') entrar(e.target.value); };

/* ---------- caneta ---------- */
function ajustar() {
  const p = $('#palco').getBoundingClientRect(), k = Math.min(p.width / W, p.height / H), w = W * k, h = H * k;
  for (const c of [base, eco]) Object.assign(c.style, {width: w + 'px', height: h + 'px', left: (p.width - w) / 2 + 'px', top: (p.height - h) / 2 + 'px'});
}
new ResizeObserver(ajustar).observe($('#palco'));
const r1 = v => Math.round(v * 10) / 10;
function ponto(e) {
  const r = eco.getBoundingClientRect();
  return [r1((e.clientX - r.left) * W / r.width), r1((e.clientY - r.top) * H / r.height), e.pointerType === 'pen' ? Math.round((e.pressure || .5) * 100) / 100 : .5];
}
const ehCaneta = e => e.pointerType !== 'touch' || dedo;
function despejar() {  // os pontos vão em pacotes, um por quadro da tela
  if (!fila.length) return;
  const porId = new Map();
  for (const [id, toque, b, p] of fila) { if (!porId.has(id)) porId.set(id, {toque, b, pts: []}); porId.get(id).pts.push(p); }
  fila = [];
  for (const [id, x] of porId) mandar({t: 'p', k: 'm', id, dedo: x.toque, b: x.b, n, pts: x.pts});
}
eco.addEventListener('pointerdown', e => {
  if (!conn || !est) return;
  e.preventDefault();
  const p = ponto(e);
  if (!ehCaneta(e)) {  // dedo: zoom com dois dedos, arrastar a bolinha; a palma não conta
    if (atual || performance.now() - canetaEm < 600 || (e.width || 0) > 45) return;
    dedos.add(e.pointerId); eco.setPointerCapture(e.pointerId);
    return mandar({t: 'p', k: 'd', id: 10 + e.pointerId % 80, dedo: true, b: 1, n, pts: [p]});
  }
  if (atual) return;
  for (const id of dedos) mandar({t: 'p', k: 'u', id: 10 + id % 80, dedo: true, b: 0, n, pts: [p]});
  dedos.clear();
  eco.setPointerCapture(e.pointerId); canetaEm = performance.now(); n++;
  const b = e.pointerType === 'touch' ? 1 : e.buttons, risca = est.cena === 'lousa' && est.modo === 'tinta' && !(b & 34) && (est.ampliada || p[1] >= est.QH);
  atual = {pid: e.pointerId, n, fim: false, b, tr: risca ? {tipo: est.ferr, cor: est.cor, esp: est.esp, base: est.base, pr: true, pts: [p]} : null};
  if (risca) { ecos.push(atual); redesenhar = true; }
  mandar({t: 'p', k: 'd', id: 1, dedo: false, b, n, pts: [p]});
});
eco.addEventListener('pointermove', e => {
  const l = e.getCoalescedEvents ? e.getCoalescedEvents() : [], evs = l.length ? l : [e];
  if (atual && e.pointerId === atual.pid) {
    canetaEm = performance.now();
    for (const x of evs) { const p = ponto(x); fila.push([1, false, atual.b, p]); if (atual.tr) atual.tr.pts.push(est.ampliada ? p : [p[0], Math.max(est.QH + 4, p[1]), p[2]]); }
    redesenhar = true;
  } else if (dedos.has(e.pointerId)) fila.push([10 + e.pointerId % 80, true, 1, ponto(e)]);
});
const subiu = e => {
  if (atual && e.pointerId === atual.pid) {
    despejar(); canetaEm = performance.now(); mandar({t: 'p', k: 'u', id: 1, dedo: false, b: 0, n: atual.n, pts: [ponto(e)]});
    atual.fim = true; atual = null;
  } else if (dedos.delete(e.pointerId)) { despejar(); mandar({t: 'p', k: 'u', id: 10 + e.pointerId % 80, dedo: true, b: 0, n, pts: [ponto(e)]}); }
};
eco.addEventListener('pointerup', subiu); eco.addEventListener('pointercancel', subiu);
document.addEventListener('contextmenu', e => e.preventDefault());

function quadro() {
  requestAnimationFrame(quadro);
  despejar();
  if (!redesenhar) return;
  redesenhar = false;
  ex.clearRect(0, 0, eco.width, eco.height);
  // virou forma (segurou parado): quem mostra é a imagem do celular
  for (const t of ecos) if (t.tr && !(t === atual && est?.formado)) desenharTraco(ex, t.tr);
}
quadro();

const inicial = limpa(location.hash.slice(1)) || localStorage.getItem('mesaCodigoTablet') || '';
if (inicial) entrar(inicial);
window.addEventListener('hashchange', () => { const c = limpa(location.hash.slice(1)); if (c && c !== codigo) { conn = null; entrar(c); } });
