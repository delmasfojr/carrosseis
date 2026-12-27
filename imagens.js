/* 🖼️ Imagens da galeria na tela de gravação (resolver.js): carregar e medir.
   Na lousa a imagem é um objeto da página (tipo 'imagem', desenhado por tinta.js); na câmera ela flutua numa placa branca.
   Nada sai do aparelho: a imagem só existe na memória enquanto a tela está aberta. */
export const LADO_MAX = 2000;  // foto de 50 MP não cabe na memória do celular; no vídeo de 1080×1920 isto já sobra
/** tamanho que cabe em w × h sem deformar (cresce no máximo `maior` vezes) */
export function caber(iw, ih, w, h, maior = 4) { const k = Math.min(w / iw, h / ih, maior); return [iw * k, ih * k]; }

/** arquivo da galeria → canvas já reduzido (a rotação da foto vem certa pelo <img>) */
export async function carregar(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const im = new Image(); im.src = url; await im.decode();
    if (!im.naturalWidth) throw new Error('imagem sem tamanho');
    const [w, h] = caber(im.naturalWidth, im.naturalHeight, LADO_MAX, LADO_MAX, 1), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

/** objeto da lousa, centrado em (cx, cy), cabendo em w × h. pts = contorno + miolo: é o que o laço usa para saber se pegou */
export function objeto(im, id, cx, cy, w, h) {
  const [iw, ih] = caber(im.width, im.height, w, h), x = cx - iw / 2, y = cy - ih / 2, pts = [];
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) pts.push([x + iw * i / 4, y + ih * j / 4]);
  return {id, tipo: 'imagem', im, x, y, w: iw, h: ih, esp: 0, pts};
}

/** imagem flutuante: pos = {x, y (centro, 0 a 1), k (tamanho)} → placa em pixels, sempre com um bom pedaço na tela */
export const K_MIN = .3, K_MAX = 2.4;
export function geoFlut(im, pos, W, H) {
  const [w0, h0] = W > H ? caber(im.width, im.height, W * .38, H * .62) : caber(im.width, im.height, W * .8, H * .34);
  const k = Math.min(K_MAX, Math.max(K_MIN, pos.k)), w = w0 * k, h = h0 * k, b = 16;
  const lim = (v, t, T) => { const f = Math.min(t / 2 + b, T / 4); return Math.min(T - f, Math.max(f, v)); };
  return {x: lim(pos.x * W, w, W), y: lim(pos.y * H, h, H), w, h, b, k};
}
