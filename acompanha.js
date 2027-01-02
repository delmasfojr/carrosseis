/* 📏 ACOMPANHAMENTO — a parte "Minha semana" da aba Dieta: cintura, sono e cargas por semana, o peso esperado ao lado do real e um resumo para colar no Claude.
 * O peso vem da aba Peso. Fica neste aparelho, em alimentacao.dieta (localStorage): semanas: {'2027-01-09': {cintura: cm, sono: h, cargas, obs}}, metas: {'2027-01-09': [de, até]}. Entra na cópia de segurança.
 * Este arquivo é publicado junto com o aplicativo: não coloque aqui peso, medidas nem metas. As metas são coladas por ele no app.
 */
const Acompanha = (() => {
  const INICIO = '2027-01-02', FIMS = ['2027-01-09', '2027-01-16', '2027-01-23', '2027-01-30', '2027-02-06', '2027-02-13', '2027-02-20', '2027-02-27'];  // semanas de domingo a sábado; a primeira começa no dia 02/01
  const FIM_DEFICIT = '2027-02-13', MIN_PESAGENS = 4, CARGAS = ['subiram', 'iguais', 'caíram'];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const num = (n, casas = 1) => n.toLocaleString('pt-BR', {maximumFractionDigits: casas});
  const br = d => d.split('-').reverse().slice(0, 2).join('/');
  const r2 = n => Math.round(n * 100) / 100;
  const C = () => Alimentacao.contas;
  const semanaDe = hoje => FIMS.find(f => hoje <= f) || FIMS[FIMS.length - 1];
  function inicioDe(fim) { const [a, m, d] = fim.split('-').map(Number); return fim === FIMS[0] ? INICIO : C().iso(new Date(a, m - 1, d - 6)); }
  const faixa = m => m ? m[0] === m[1] ? num(m[0]) : `${num(m[0])} a ${num(m[1])}` : '';

  /** tudo o que se sabe de uma semana: pesagens, média, comida anotada e o que ele preencheu */
  function semana(st, fim, hoje) {
    const ini = inicioDe(fim), ps = C().pesos(st).filter(p => p[0] >= ini && p[0] <= fim), dt = st.dieta || {};
    const dias = C().periodo(st, fim, fim === FIMS[0] ? 8 : 7), md = C().medias(dias, hoje);
    return {fim, ini, pesos: ps, media: ps.length ? ps.reduce((s, p) => s + p[1], 0) / ps.length : null, acabou: hoje > fim, meta: (dt.metas || {})[fim] || null, comida: md, ...((dt.semanas || {})[fim] || {})};
  }
  const todas = (st, hoje) => FIMS.map(f => semana(st, f, hoje));

  /** o que as regras do plano mandam fazer na semana k. Peso só entra com a semana terminada e pelo menos 4 pesagens em cada semana comparada */
  function alertas(l, k) {
    const s = l[k], a = [], vale = x => x && x.acabou && x.pesos.length >= MIN_PESAGENS, ant = l[k - 1], ant2 = l[k - 2], caiu = s.cargas === 'caíram';
    if (vale(s) && vale(ant) && r2(ant.media - s.media) > 0.7) a.push('O peso médio caiu mais de 0,7 kg na semana. O plano manda somar 150 a 250 kcal de carboidrato por dia.');
    if (caiu) a.push('Se as cargas caíram em 2 treinos seguidos do mesmo movimento, o plano manda somar 150 a 250 kcal e reduzir o volume por uma semana.');
    // força vence a balança: com as cargas caindo, ou fora do déficit, não sugere cortar comida
    if (!caiu && s.fim <= FIM_DEFICIT && vale(s) && vale(ant) && vale(ant2) && Math.abs(r2(ant2.media - s.media)) < 0.3 && s.cintura && ant2.cintura && Math.abs(s.cintura - ant2.cintura) < 1)
      a.push('Peso e cintura estão parados há 2 semanas. O plano manda tirar 150 a 200 kcal de arroz ou gordura, nunca de proteína.');
    if (s.sono && s.sono < 5) a.push('Sono médio abaixo de 5 horas. Depois de uma noite assim, faça 20 a 30% menos séries e não busque recorde.');
    return a;
  }

  /** lê "09/01 = 80,5" ou "20/02 = 80 a 81", uma semana por linha; só aceita as datas do plano */
  function lerMetas(txt) {
    const metas = {}, erros = [];
    for (const linha of String(txt).split(/[\n;]/).map(x => x.trim()).filter(Boolean)) {
      const m = linha.match(/^(\d{1,2})\/(\d{1,2})\s*[=:]\s*(\d+(?:[.,]\d+)?)(?:\s*(?:a|-|–)\s*(\d+(?:[.,]\d+)?))?\s*(?:kg)?$/i);
      const f = m && FIMS.find(x => x.endsWith(`-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`)), de = m && C().lerNum(m[3]), ate = m && (m[4] ? C().lerNum(m[4]) : de);
      if (!f || !(de >= 20 && ate <= 400 && de <= ate)) erros.push(linha); else metas[f] = [de, ate];
    }
    return {metas, erros};
  }

  /** texto para colar na conversa com o Claude */
  function resumo(st, hoje) {
    const l = todas(st, hoje).filter(s => s.ini <= hoje), r = [`Meu acompanhamento da dieta e do treino, em ${br(hoje)}. Me dê um parecer: o que está funcionando e o que ajustar.`];
    if (!l.length) r.push('O plano ainda não começou.');
    l.forEach((s, k) => {
      const c = s.comida, nada = 'não anotado';
      r.push('', `Semana até ${br(s.fim)}${s.acabou ? '' : ' (em andamento)'}`,
        `- Peso médio: ${s.media === null ? nada : `${num(s.media, 2)} kg em ${s.pesos.length} ${s.pesos.length === 1 ? 'pesagem' : 'pesagens'} (${s.pesos.map(p => `${br(p[0])}: ${num(p[1])}`).join('; ')})`}${s.meta ? `. Esperado: ${faixa(s.meta)} kg` : ''}`,
        `- Cintura: ${s.cintura ? `${num(s.cintura)} cm` : nada}`, `- Sono médio: ${s.sono ? `${num(s.sono)} h` : nada}`, `- Cargas: ${s.cargas || nada}`,
        `- Comida: ${c.kcal === null ? nada : `média de ${num(c.kcal, 0)} kcal${c.mac ? `, ${num(c.mac[0], 0)} g de proteína, ${num(c.mac[1], 0)} g de carboidrato e ${num(c.mac[2], 0)} g de gordura` : ''}, em ${c.dias} ${c.dias === 1 ? 'dia anotado' : 'dias anotados'} (podem estar incompletos)`}`);
      if (s.obs) r.push(`- Observação: ${s.obs}`);
      alertas(l, k).forEach(a => r.push(`- Alerta do app: ${a}`));
    });
    return r.join('\n');
  }

  let sel = null;
  function desenhar(c, topo, ligar, aviso = '', avisoMeta = '') {
    const st = Alimentacao.estado(), hoje = C().iso(new Date()), l = todas(st, hoje), atual = semanaDe(hoje), fim = sel || atual, k = FIMS.indexOf(fim), s = l[k], q = x => c.querySelector(x), al = alertas(l, k), dt = st.dieta || {};
    const salvar = (mudou, ...msg) => { st.dieta = {...dt, ...mudou}; if (Alimentacao.gravar(st)) desenhar(c, topo, ligar, ...msg); };
    const dif = s.media !== null && s.meta ? r2(s.media < s.meta[0] ? s.media - s.meta[0] : s.media > s.meta[1] ? s.media - s.meta[1] : 0) : null;
    const faltam = MIN_PESAGENS - s.pesos.length, valor = n => n ? String(n).replace('.', ',') : '';
    c.innerHTML = `${topo}
      <label for="acsemana">Semana</label><select id="acsemana">${l.filter(x => x.ini <= hoje || x.fim === atual).map(x => `<option value="${x.fim}"${x.fim === fim ? ' selected' : ''}>${br(x.ini)} a ${br(x.fim)}${x.fim === atual ? ' (atual)' : ''}</option>`).join('')}</select>
      <div class="leicaixa"><b>⚖️ ${s.media === null ? 'Nenhum peso nesta semana' : `Peso médio: ${num(s.media)} kg`}</b>
        <small>${s.pesos.length} ${s.pesos.length === 1 ? 'pesagem' : 'pesagens'}${faltam > 0 ? `. ${s.acabou ? 'Foram menos de 4, então a média é pouco confiável' : `Faltam ${faltam} para a média ficar confiável`}` : ''}.${s.meta ? ` Esperado: ${faixa(s.meta)} kg${dif === null ? '' : Math.abs(dif) < 0.05 ? ' (dentro)' : ` (você está ${num(Math.abs(dif))} kg ${dif > 0 ? 'acima' : 'abaixo'})`}.` : ''}</small>
        <button class="sec acpeso" id="acpeso">Anotar o peso de hoje</button></div>
      ${al.map(a => `<p class="dica acalerta">⚠️ ${a}</p>`).join('')}
      <form id="acform" class="leicaixa" novalidate><b>📏 Medidas da semana</b>
        <label for="accintura">Cintura (cm), na altura do umbigo</label><input id="accintura" type="text" inputmode="decimal" maxlength="5" autocomplete="off" value="${valor(s.cintura)}">
        <label for="acsono">Sono médio por noite (horas)</label><input id="acsono" type="text" inputmode="decimal" maxlength="4" placeholder="Ex.: 6,5" autocomplete="off" value="${valor(s.sono)}">
        <label for="accargas">Cargas no treino</label><select id="accargas"><option value="">Ainda não sei</option>${CARGAS.map(x => `<option${x === s.cargas ? ' selected' : ''}>${x}</option>`).join('')}</select>
        <label for="acobs">Observações (opcional)</label><textarea id="acobs" maxlength="500" rows="3" placeholder="Treino, fome, disposição…">${esc(s.obs || '')}</textarea>
        <button class="principal">Salvar semana</button></form>
      <p id="acaviso" class="dinaviso" role="status">${esc(aviso)}</p>
      <div class="leicaixa"><b>📅 Até a prova</b><div class="acrola"><table class="actab"><thead><tr><th>Até</th><th>Esperado</th><th>Peso</th><th>Cintura</th><th>Sono</th><th>Cargas</th></tr></thead><tbody>${l.map(x => `<tr${x.fim === atual ? ' class="on"' : ''}><td>${br(x.fim)}</td><td>${faixa(x.meta) || '–'}</td><td><strong>${x.media === null ? '–' : num(x.media)}</strong></td><td>${x.cintura ? num(x.cintura) : '–'}</td><td>${x.sono ? num(x.sono) : '–'}</td><td>${x.cargas || '–'}</td></tr>`).join('')}</tbody></table></div></div>
      <button class="principal" id="accopiar">📋 Copiar resumo para o Claude</button><p id="accopiado" class="dinaviso" role="status"></p><textarea id="actexto" rows="8" readonly hidden aria-label="Resumo para copiar"></textarea>
      <details class="mais" id="acmetas"${dt.metas ? '' : ' open'}><summary>🎯 Peso esperado por semana</summary><form id="acmetaform"><label for="acmetatxt">Uma semana por linha</label><textarea id="acmetatxt" rows="8" placeholder="09/01 = 80,5&#10;20/02 = 80 a 81">${FIMS.filter(f => (dt.metas || {})[f]).map(f => `${br(f)} = ${faixa(dt.metas[f])}`).join('\n')}</textarea><button class="principal">Salvar metas</button></form></details><p id="acmetaaviso" class="dinaviso" role="status">${esc(avisoMeta)}</p>
      <p class="dica">Decida pela média da semana e pelas cargas, nunca por um dia de balança. Tontura, palpitação ou queda forte de rendimento: pare o déficit e procure um médico.</p>`;
    ligar(c);
    const avisar = t => { q('#acaviso').textContent = t; };
    q('#acsemana').onchange = e => { sel = e.target.value === atual ? null : e.target.value; desenhar(c, topo, ligar); };
    q('#acpeso').onclick = () => tela('alimpeso');
    q('#acform').onsubmit = e => {
      e.preventDefault(); const ct = q('#accintura').value.trim(), so = q('#acsono').value.trim(), cintura = C().lerNum(ct), sono = C().lerNum(so), cargas = q('#accargas').value, obs = q('#acobs').value.trim();
      if (ct && !(cintura >= 40 && cintura <= 250)) return avisar('Confira a cintura, em centímetros.');
      if (so && !(sono > 0 && sono <= 16)) return avisar('Confira o sono, em horas. Exemplo: 6,5');
      salvar({semanas: {...dt.semanas, [fim]: {...(ct ? {cintura} : {}), ...(so ? {sono} : {}), ...(cargas ? {cargas} : {}), ...(obs ? {obs} : {})}}}, 'Semana salva.');
    };
    q('#acmetaform').onsubmit = e => {
      e.preventDefault(); const {metas, erros} = lerMetas(q('#acmetatxt').value);
      if (erros.length) { q('#acmetaaviso').textContent = `Não entendi esta linha: ${erros[0]}`; return; }
      salvar({metas: Object.keys(metas).length ? metas : undefined}, '', 'Metas salvas.');
    };
    q('#accopiar').onclick = async () => {
      const t = resumo(st, hoje);
      try { await navigator.clipboard.writeText(t); q('#accopiado').textContent = 'Copiado. Agora cole na conversa com o Claude.'; }
      catch { const x = q('#actexto'); x.hidden = false; x.value = t; x.focus(); x.select(); q('#accopiado').textContent = 'Selecione o texto abaixo e copie.'; }
    };
  }
  return {desenhar, abrir: () => { sel = null; }, contas: {FIMS, semanaDe, inicioDe, semana, todas, alertas, lerMetas, resumo}};
})();
