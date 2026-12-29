/* 📊 GRÁFICOS — barras por dia ou por mês, usadas na Alimentação e no Dinheiro. Só desenha: quem chama traz os números prontos. */
const Graficos = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  /** marcas redondas do eixo, de 0 até cobrir o maior valor */
  function marcas(max) {
    if (!(max > 0)) return [0, 1];
    const b = max / 3, p = 10 ** Math.floor(Math.log10(b)), passo = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= b * 0.999), r = [];
    for (let k = 0; ; k++) { r.push(Math.round(k * passo * 1e6) / 1e6); if (k * passo >= max * 0.999) return r; }
  }
  const eixo = v => v >= 10000 ? `${(v / 1000).toLocaleString('pt-BR', {maximumFractionDigits: 1})} mil` : v.toLocaleString('pt-BR', {maximumFractionDigits: 1});
  const legenda = nomes => `<div class="grafleg">${nomes.map(([n, cor]) => `<span><i style="background:${cor}"></i>${esc(n)}</span>`).join('')}</div>`;
  /** dados: [{eixo: texto embaixo (ou ''), titulo: leitura completa, v: [um valor por série], fraco?: período ainda incompleto}]
   *  series: [[nome, cor]]; pilha: empilha as séries em vez de pôr lado a lado; sel: índice marcado */
  function barras({dados, series, pilha = false, sel = -1, alt = ''}) {
    const L = 320, A = 160, esq = 40, topo = 8, base = A - 20, alto = base - topo, vao = (L - esq) / dados.length;
    const ms = marcas(Math.max(...dados.map(d => pilha ? d.v.reduce((s, x) => s + x, 0) : Math.max(...d.v)))), max = ms[ms.length - 1], H = v => alto * v / max;
    const n = pilha ? 1 : series.length, larg = Math.min(24, (vao * 0.76 - 2 * (n - 1)) / n), bloco = n * larg + 2 * (n - 1);
    const barra = (x, y, h, cor, redonda) => { if (h <= 0) return ''; const r = redonda ? Math.min(4, larg / 2, h) : 0; return `<path fill="${cor}" d="M${x.toFixed(1)} ${(y + h).toFixed(1)}V${(y + r).toFixed(1)}q0 ${-r} ${r} ${-r}h${(larg - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}V${(y + h).toFixed(1)}z"/>`; };
    const coluna = (d, i) => {
      const x0 = esq + vao * i + (vao - bloco) / 2; let y = base;
      const ult = d.v.reduce((u, v, k) => v > 0 ? k : u, -1);
      return d.v.map((v, k) => { if (!pilha) return barra(x0 + k * (larg + 2), base - H(v), H(v), series[k][1], true); const h = H(v); y -= h; const gap = k === ult || h < 4 ? 0 : 2; return barra(x0, y + gap, h - gap, series[k][1], k === ult); }).join('');
    };
    return `${series.length > 1 ? legenda(series) : ''}<svg class="graf" viewBox="0 0 ${L} ${A}" role="group" aria-label="${esc(alt)}">
      ${ms.map(m => `<line x1="${esq}" x2="${L}" y1="${base - H(m)}" y2="${base - H(m)}"/><text x="${esq - 5}" y="${base - H(m) + 3.5}" text-anchor="end">${eixo(m)}</text>`).join('')}
      ${dados.map((d, i) => `<g data-col="${i}" role="button" tabindex="0" aria-label="${esc(d.titulo)}"${i === sel ? ' class="on" aria-pressed="true"' : ''}><title>${esc(d.titulo)}</title><rect class="grafalvo" x="${esq + vao * i}" y="${topo}" width="${vao}" height="${A - topo}" rx="4"/><g${d.fraco ? ' opacity=".5"' : ''}>${coluna(d, i)}</g>${d.eixo ? `<text ${vao < 28 && i === dados.length - 1 ? `x="${L}" text-anchor="end"` : `x="${esq + vao * (i + 0.5)}" text-anchor="middle"`} y="${A - 6}">${esc(d.eixo)}</text>` : ''}</g>`).join('')}</svg>`;
  }
  /** toque, clique ou Enter numa coluna */
  function ligar(raiz, fn) {
    raiz.querySelectorAll('[data-col]').forEach(g => { const vai = () => fn(Number(g.dataset.col)); g.onclick = vai; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); vai(); } }; });
  }
  return {barras, ligar, marcas};
})();
if (typeof module !== 'undefined') module.exports = Graficos;
