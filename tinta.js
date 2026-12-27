/* Tinta do Estúdio (PC e tablet usam o mesmo arquivo): traço de caneta com pressão, marca-texto,
   formas (reta, seta, círculo/elipse, retângulo, triângulo, polígono, eixos) e reconhecimento de forma
   ao segurar a caneta parada no fim do traço (como nas Notas da Samsung). Coordenadas em 1920×1080. */
import {getStroke} from './vendor/perfect-freehand.mjs';

const cache = new Map(); // id → {k, path}
let nId = 0;
export const novoId = () => Math.random().toString(36).slice(2, 7) + (nId++).toString(36);

/* ---------- espessura: escala de 1 a 100 → pixels no quadro 1920×1080 ----------
   curva suave: os números baixos têm passos finos (1 ≈ 1,5 px · 25 ≈ 11 px · 50 ≈ 29 px · 100 = 80 px) */
export const ESP_PADRAO = 25;
export const espDe = n => +(1.5 + 78.5 * Math.pow(Math.min(100, Math.max(1, +n || ESP_PADRAO)) / 100, 1.5)).toFixed(2);
export const nivelDe = px => Math.min(100, Math.max(1, Math.round(100 * Math.pow(Math.max(0, (+px || 11) - 1.5) / 78.5, 1 / 1.5))));
export const espMarca = esp => Math.min(200, Math.max(10, esp * 4)); // marca-texto: 4× a caneta (10 a 200 px)

/* ---------- desenho ---------- */
function caminhoTinta(t) {
  // pressão só com caneta de verdade; mínimo 0,2 (algumas mesas mandam 0 no primeiro ponto e o traço nascia fiozinho)
  // a pressão passa por uma média móvel: a S Pen oscila um pouco e o traço ficava "tremido" na largura
  let pm = null;
  const pts = t.pts.map(p => {
    const v = t.pr ? Math.max(.2, Math.min(1, p[2] ?? .5)) : .5;
    pm = pm === null ? v : pm + (v - pm) * .35;
    return [p[0], p[1], pm];
  });
  // canetinha: largura = t.esp (igual ao ponto e às formas), sem afinar com a velocidade do mouse,
  // sem "rabicho" que aparecia de repente ao soltar, e o traço chega até a ponta (last) enquanto desenha.
  // smoothing/streamline mais altos = curva mais lisa (tira o serrilhado da mão), sem atrasar demais a ponta
  // tinteiro (Resolver): afina e engrossa com a pressão (ou com a velocidade, no mouse), como a caneta-tinteiro da Samsung
  // lápis (Resolver): fino, pouco afinado; a textura de grafite vem do preenchimento (padraoLapis)
  const op = t.tipo === 'tinteiro'
    ? {size: t.esp, thinning: .62, smoothing: .62, streamline: .45, simulatePressure: !t.pr}
    : t.tipo === 'lapis'
      ? {size: t.esp, thinning: t.pr ? .3 : 0, smoothing: .55, streamline: .4, simulatePressure: false}
      : {size: t.esp, thinning: t.pr ? .38 : 0, smoothing: .68, streamline: .48, simulatePressure: false};
  const o = getStroke(pts, {...op, last: true, start: {taper: 0, cap: true}, end: {taper: 0, cap: true}});
  const path = new Path2D();
  if (o.length < 3) return path;
  path.moveTo(o[0][0], o[0][1]);
  for (let i = 1; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length];
    path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  path.closePath();
  return path;
}
/* lápis: preenchimento com "grão" (pixels da cor com transparência aleatória), um por cor */
const graos = new Map();
function padraoLapis(cx, cor) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(cor || '');
  if (!m || typeof document === 'undefined') return cor;
  let g = graos.get(cor);
  if (!g) {
    g = document.createElement('canvas'); g.width = g.height = 48;
    const c = g.getContext('2d'), d = c.createImageData(48, 48), [r, gr, b] = [1, 2, 3].map(i => parseInt(m[i], 16));
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = r; d.data[i + 1] = gr; d.data[i + 2] = b;
      d.data[i + 3] = Math.random() < .2 ? 40 : 130 + Math.random() * 125;
    }
    c.putImageData(d, 0, 0); graos.set(cor, g);
  }
  return cx.createPattern(g, 'repeat') || cor;
}
function cabecaSeta(cx, a, b, esp) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.max(18, esp * 4.5);
  cx.beginPath();
  cx.moveTo(b[0] - l * Math.cos(ang - .45), b[1] - l * Math.sin(ang - .45));
  cx.lineTo(b[0], b[1]);
  cx.lineTo(b[0] - l * Math.cos(ang + .45), b[1] - l * Math.sin(ang + .45));
  cx.stroke();
}
/* matriz 2D [a,b,c,d,e,f]: x' = a·x + c·y + e, y' = b·x + d·y + f (mover/girar/escalar um traço já feito) */
export const IDENT = [1, 0, 0, 1, 0, 0];
export function mult(A, B) {
  return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
}
export const aplicar = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
export function matrizOk(m) { return Array.isArray(m) && m.length === 6 && m.every(v => Number.isFinite(+v)) ? m.map(Number) : null; }
/* pontos do traço já com a transformação (borracha, seleção) */
export function pontosReais(t) {
  const p = contorno(t);
  return t.m ? p.map(q => aplicar(t.m, q)) : p;
}
export function desenharTraco(cx, t) {
  cx.save();
  if (t.m) cx.transform(t.m[0], t.m[1], t.m[2], t.m[3], t.m[4], t.m[5]);
  if (t.tipo === 'imagem') { cx.imageSmoothingQuality = 'high'; cx.drawImage(t.im, t.x, t.y, t.w, t.h); cx.restore(); return; }
  cx.lineCap = cx.lineJoin = 'round';
  cx.strokeStyle = cx.fillStyle = t.cor;
  cx.lineWidth = t.esp;
  if (t.tipo === 'marca') cx.globalAlpha = .35;
  if (t.tipo === 'forma' && t.f) {
    const f = t.f;
    if (f.k === 'eixos') {
      const {x, y, w, h} = f, ox = x + w / 2, oy = y + h / 2;
      cx.beginPath(); cx.moveTo(x, oy); cx.lineTo(x + w, oy); cx.moveTo(ox, y + h); cx.lineTo(ox, y); cx.stroke();
      cabecaSeta(cx, [x, oy], [x + w, oy], t.esp); cabecaSeta(cx, [ox, y + h], [ox, y], t.esp);
      cx.font = `italic ${Math.round(24 + t.esp * 2)}px "Times New Roman", serif`;
      cx.fillText('x', x + w - 18, oy + 34 + t.esp); cx.fillText('y', ox + 14 + t.esp, y + 22);
    } else {
      const c = contorno(t);
      cx.beginPath();
      c.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]));
      if (f.k !== 'reta' && f.k !== 'seta' && f.k !== 'arco') cx.closePath();
      cx.stroke();
      if (f.k === 'seta') cabecaSeta(cx, f.a, f.b, t.esp);
    }
  } else if (t.pts.length === 1) {
    cx.beginPath(); cx.arc(t.pts[0][0], t.pts[0][1], t.esp / 2, 0, 7); cx.fill();
  } else if (t.tipo === 'marca') {
    cx.beginPath();
    t.pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]));
    cx.stroke();
  } else {
    const k = t.pts.length + '|' + t.esp + '|' + t.tipo;
    let c = t.id && cache.get(t.id);
    if (!c || c.k !== k) { c = {k, path: caminhoTinta(t)}; if (t.id) cache.set(t.id, c); }
    if (t.tipo === 'lapis') { cx.fillStyle = padraoLapis(cx, t.cor); cx.globalAlpha = .9; }
    cx.fill(c.path);
  }
  cx.restore();
}
export function limparCache() { if (cache.size > 3000) cache.clear(); }

/* pontos do traço (para a borracha e para desenhar formas) */
export function contorno(t) {
  if (t.tipo !== 'forma' || !t.f) return t.pts;
  const f = t.f;
  if (f.k === 'reta' || f.k === 'seta') return [f.a, f.b];
  if (f.k === 'elipse') {
    const r = [];
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; r.push([f.cx + f.rx * Math.cos(a), f.cy + f.ry * Math.sin(a)]); }
    return r;
  }
  if (f.k === 'arco') {
    const r = [], n = Math.max(12, Math.ceil(Math.abs(f.v) / (Math.PI * 2) * 64));
    for (let i = 0; i <= n; i++) { const a = f.a0 + f.v * i / n; r.push([f.cx + f.r * Math.cos(a), f.cy + f.r * Math.sin(a)]); }
    return r;
  }
  if (f.k === 'ret') return [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h], [f.x, f.y]];
  if (f.k === 'poli') return [...f.p, f.p[0]];
  if (f.k === 'eixos') return [[f.x, f.y + f.h / 2], [f.x + f.w, f.y + f.h / 2], [f.x + f.w / 2, f.y + f.h / 2], [f.x + f.w / 2, f.y], [f.x + f.w / 2, f.y + f.h]];
  return t.pts;
}

/* ---------- formas desenhadas pelo arrasto (ferramenta Formas) ---------- */
export function formaArrasto(k, a, b, igual) {
  let x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
  if (igual || k === 'circulo') { const m = Math.max(w, h); w = h = m; if (b[0] < a[0]) x = a[0] - m; if (b[1] < a[1]) y = a[1] - m; }
  if (k === 'reta' || k === 'seta') return {k, a: [...a], b: igual ? retaReta(a, b) : [...b]};
  if (k === 'circulo' || k === 'elipse') return {k: 'elipse', cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2};
  if (k === 'ret') return {k: 'ret', x, y, w, h};
  if (k === 'tri') return {k: 'poli', p: [[x + w / 2, y], [x + w, y + h], [x, y + h]]};
  if (k === 'eixos') return {k: 'eixos', x, y, w, h};
  return null;
}
function retaReta(a, b) { // trava em 0°, 45°, 90°
  const dx = b[0] - a[0], dy = b[1] - a[1], ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, r = Math.hypot(dx, dy);
  return [a[0] + r * Math.cos(ang), a[1] + r * Math.sin(ang)];
}

/* ---------- virar forma / voltar a ser traço (PC e tablet usam as mesmas regras) ----------
   t.base = espessura da caneta escolhida (a marca-texto usa 4× isso; ao virar forma volta para a da caneta) */
export const MEXEU_DESFAZ = 28; // depois de virar forma, se a caneta andar mais que isso, volta a ser traço normal
export function virarForma(t, f) {
  if (!t.antes) t.antes = {tipo: t.tipo, esp: t.esp, onde: t.pts[t.pts.length - 1]};
  t.tipo = 'forma'; t.f = f; t.formado = true;
  if (t.antes.tipo === 'marca') t.esp = t.base || t.esp / 4;
}
export function desfazerForma(t) {
  if (!t.antes) return false;
  t.tipo = t.antes.tipo; t.esp = t.antes.esp;
  delete t.f; delete t.antes; t.formado = false;
  return true;
}

/* ---------- reconhecimento: segurou parado no fim do traço ---------- */
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = distSeg(pts[i], a, b);
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [a, b];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}
function distSeg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function comprimento(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }

export function reconhecer(pts) {
  if (pts.length < 4) return null;
  const P = pts.map(p => [p[0], p[1]]);
  const L = comprimento(P);
  if (L < 40) return null;
  const a = P[0], b = P[P.length - 1];
  const reto = Math.hypot(b[0] - a[0], b[1] - a[1]);
  // reta: quase todo o caminho é a distância entre as pontas
  if (reto / L > .9) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), passo = Math.PI / 4;
    const perto = Math.round(ang / passo) * passo;
    const fim = Math.abs(ang - perto) < .1 ? [a[0] + reto * Math.cos(perto), a[1] + reto * Math.sin(perto)] : b;
    return {k: 'reta', a, b: fim};
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of P) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const w = x1 - x0, h = y1 - y0, diag = Math.hypot(w, h);
  const fechado = reto < Math.max(40, diag * .28);
  if (!fechado) {
    // seta "à mão": reta com um ganchinho no fim → seta
    const s = rdp(P, diag * .08);
    if (s.length >= 3 && s.length <= 4) {
      const corpo = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
      const resto = comprimento(s.slice(1));
      if (corpo > resto * 2.2) return {k: 'seta', a: s[0], b: s[1]};
    }
    return arco(P);
  }
  // fechado: círculo/elipse se for "redondo"; senão polígono pelos cantos
  let area = 0;
  for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; area += p[0] * q[1] - q[0] * p[1]; }
  area = Math.abs(area) / 2;
  const circ = 4 * Math.PI * area / (L * L);
  const s = rdp([...P, P[0]], diag * .09).slice(0, -1);
  const cantos = s.length;
  // quanto os pontos fogem da elipse que cabe na caixa (0 = elipse perfeita)
  const ecx = x0 + w / 2, ecy = y0 + h / 2;
  let fuga = 0;
  for (const p of P) fuga += (Math.hypot((p[0] - ecx) / (w / 2), (p[1] - ecy) / (h / 2)) - 1) ** 2;
  fuga = Math.sqrt(fuga / P.length);
  if (fuga < .05 || (cantos > 5 && circ > .7)) {
    const r = (w + h) / 4, quaseCirculo = Math.abs(w - h) / Math.max(w, h) < .18;
    const bola = fechouArco(P, w, h); if (bola) return bola;
    return quaseCirculo ? {k: 'elipse', cx: x0 + w / 2, cy: y0 + h / 2, rx: r, ry: r}
      : {k: 'elipse', cx: x0 + w / 2, cy: y0 + h / 2, rx: w / 2, ry: h / 2};
  }
  if (cantos === 3) return {k: 'poli', p: endireitar(s)};
  if (cantos === 4) {
    // retângulo "em pé": lados quase horizontais/verticais → usa a caixa
    const alinhado = s.every((p, i) => { const q = s[(i + 1) % 4]; const ang = Math.abs(Math.atan2(q[1] - p[1], q[0] - p[0])) % (Math.PI / 2); return ang < .22 || ang > Math.PI / 2 - .22; });
    if (!alinhado) return {k: 'poli', p: endireitar(s)};
    // quase quadrado (lados com até 12% de diferença) → quadrado de verdade
    if (Math.abs(w - h) / Math.max(w, h) < .12) { const l = (w + h) / 2; return {k: 'ret', x: x0 + (w - l) / 2, y: y0 + (h - l) / 2, w: l, h: l}; }
    return {k: 'ret', x: x0, y: y0, w, h};
  }
  if (cantos === 5) return {k: 'poli', p: endireitar(s)};
  return null;
}

/* lados quase horizontais/verticais ficam retinhos (base do triângulo, altura etc.) */
function endireitar(s) {
  const p = s.map(q => [q[0], q[1]]), TOL = 8 * Math.PI / 180;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ang = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]));
    if (ang < TOL || ang > Math.PI - TOL) { const y = (a[1] + b[1]) / 2; a[1] = b[1] = y; }
    else if (Math.abs(ang - Math.PI / 2) < TOL) { const x = (a[0] + b[0]) / 2; a[0] = b[0] = x; }
  }
  return p;
}
/* círculo que passa por todos os pontos (mínimos quadrados) → {cx, cy, r, erro relativo} */
function ajustarCirculo(P) {
  let mx = 0, my = 0;
  for (const p of P) { mx += p[0]; my += p[1]; }
  mx /= P.length; my /= P.length;
  let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const p of P) {
    const u = p[0] - mx, v = p[1] - my;
    suu += u * u; svv += v * v; suv += u * v; suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9) return null;
  const b1 = (suuu + suvv) / 2, b2 = (svvv + svuu) / 2;
  const uc = (b1 * svv - b2 * suv) / det, vc = (b2 * suu - b1 * suv) / det;
  const cx = uc + mx, cy = vc + my, r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / P.length);
  let e = 0;
  for (const p of P) e += (Math.hypot(p[0] - cx, p[1] - cy) - r) ** 2;
  return {cx, cy, r, erro: Math.sqrt(e / P.length) / r};
}
/* traço aberto e curvo como um pedaço de circunferência → arco (semicírculo, arco de ângulo…) */
function arco(P) {
  const c = ajustarCirculo(P);
  if (!c || c.erro > .07 || c.r < 25) return null;
  let v = 0, ant = Math.atan2(P[0][1] - c.cy, P[0][0] - c.cx);
  for (let i = 1; i < P.length; i++) {
    const a = Math.atan2(P[i][1] - c.cy, P[i][0] - c.cx);
    let d = a - ant; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    v += d; ant = a;
  }
  if (Math.abs(v) < Math.PI / 4) return null;                    // curvinha à toa: fica traço
  const a0 = Math.atan2(P[0][1] - c.cy, P[0][0] - c.cx);
  if (Math.abs(v) > Math.PI * 1.75) return {k: 'elipse', cx: c.cx, cy: c.cy, rx: c.r, ry: c.r}; // quase fechou: círculo
  return {k: 'arco', cx: c.cx, cy: c.cy, r: c.r, a0, v};
}
/* "bola" bem redonda → circunferência exata, com o centro e o raio do ajuste (melhor que a caixa) */
function fechouArco(P, w, h) {
  if (Math.abs(w - h) / Math.max(w, h) > .18) return null;
  const c = ajustarCirculo(P);
  return c && c.erro < .09 ? {k: 'elipse', cx: c.cx, cy: c.cy, rx: c.r, ry: c.r} : null;
}
