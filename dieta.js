/* 🥗 DIETA — o plano do dia, com um botão que anota a refeição inteira em Refeições.
 * As calorias e os macros saem da tabela alimentos.js. As trocas escolhidas ficam em alimentacao.dieta (localStorage), e entram na cópia de segurança.
 * Este arquivo é publicado junto com o aplicativo: não coloque aqui peso, medidas nem dados de saúde.
 */
const Dieta = (() => {
  const FIM_DEFICIT = '2027-02-13', PROVA = '2027-02-27', FIM_SOJA = '2027-02-23';
  const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const num = n => n.toLocaleString('pt-BR', {maximumFractionDigits: 0});
  /* item: [alimento da tabela, gramas, o que aparece na tela, medida da tabela (se não for em gramas), quantas] */
  const PAO = n => ['Pão francês', 50 * n, n === 1 ? '1 pão francês' : `${n} pães franceses`, 'unidade', n];
  const BANANA = n => ['Banana prata', 75 * n, n === 1 ? '1 banana' : `${n} bananas`, 'unidade média', n];
  const g = (nome, gramas, texto) => [nome, gramas, `${gramas} g de ${texto}`];
  const PRINCIPAL = [
    ['carne', 'Carne bovina magra', [g('Bife de patinho', 190, 'carne bovina magra')]],
    ['frango', 'Frango', [g('Frango grelhado', 190, 'frango')]],
    ['peixe', 'Peixe branco', [g('Tilápia grelhada', 250, 'peixe branco')]],
    ['soja25', 'Carne + soja (1ª semana)', [g('Bife de patinho', 150, 'carne bovina magra'), g('Proteína de soja seca', 25, 'soja, pesada seca')]],
    ['soja50', 'Carne + soja', [g('Bife de patinho', 115, 'carne bovina magra'), g('Proteína de soja seca', 50, 'soja, pesada seca')]],
    ['frangosoja', 'Frango + soja', [g('Frango grelhado', 110, 'frango'), g('Proteína de soja seca', 50, 'soja, pesada seca')]],
  ];
  /* 🍔 Sexta do hambúrguer: troca o jantar inteiro. A pasta de amendoim sai de segunda a quinta, enquanto durar o déficit, para caber. */
  const ULTIMA_SEXTA = '2027-02-19', SEM_PASTA = ['2027-01-04', '2027-02-11'];  // em 26/02, véspera da prova, não tem
  const HAMBURGUER = ['hamburguer', 'Hambúrguer com batata', [['Hambúrguer caseiro (peso cru)', 180, '1 hambúrguer de 180 g (peso cru)', 'unidade', 1], g('Queijo muçarela', 30, 'queijo (1 fatia)'), ['Pão brioche', 70, '1 pão brioche', 'unidade', 1], ['Maionese', 15, '1 colher de sopa rasa de maionese', 'colher de sopa rasa', 1], g('Batata congelada na airfryer (peso congelada)', 310, 'batata, pesada congelada')]];
  const diaSemana = d => { const [a, m, x] = d.split('-').map(Number); return new Date(a, m - 1, x).getDay(); };  // pela data local: new Date('AAAA-MM-DD') usa UTC e erra o dia no Brasil
  const ligado = dieta => dieta.hamburguer !== false;
  const sextaBurger = (d, dieta = {}) => ligado(dieta) && diaSemana(d) === 5 && d <= ULTIMA_SEXTA;
  const semPasta = (d, dieta = {}) => ligado(dieta) && diaSemana(d) >= 1 && diaSemana(d) <= 4 && d >= SEM_PASTA[0] && d <= SEM_PASTA[1];
  const temSoja = id => /soja/.test(id || '');
  const fase = d => d <= FIM_DEFICIT ? 1 : d <= PROVA ? 2 : 3;  // 1 = déficit, 2 = manutenção até a prova, 3 = depois dela

  /** as três refeições do dia d (sem lanche pré-treino: o treino não tem hora marcada), já com as trocas escolhidas. dieta = alimentacao.dieta: {hamburguer, sexta: {dia: opção do jantar só daquela sexta}} */
  function plano(d, troca = {}, dieta = {}) {
    const mais = fase(d) > 1 ? 1 : 0, usadas = {}, burger = sextaBurger(d, dieta), magro = semPasta(d, dieta);
    const op = (ref, lista, quer = troca[ref]) => {
      const l = lista.filter(o => !temSoja(o[0]) || (d <= FIM_SOJA && !(ref === 'jantar' && temSoja(usadas.almoco))));  // soja em uma refeição por dia, e não perto da prova
      const o = l.find(x => x[0] === quer) || l.find(x => x !== HAMBURGUER); usadas[ref] = o[0]; return {opcoes: l.map(x => [x[0], x[1]]), escolha: o[0], itens: o[2]};
    };
    const arroz = g('Arroz branco', 200 + 100 * mais, 'arroz'), feijao = g('Feijão carioca', 100, 'feijão'), azeite = ['Azeite de oliva', 5, '1 colher de chá cheia de azeite (5 ml)'];
    const a = op('almoco', PRINCIPAL), j = burger ? op('jantar', [HAMBURGUER, ...PRINCIPAL], (dieta.sexta || {})[d] || 'hamburguer') : op('jantar', PRINCIPAL), comeBurger = j.escolha === 'hamburguer';
    return [
      {id: 'cafe', icone: '☕', tipo: 'Café da manhã', nome: 'Café da manhã', nota: 'Já vale como pré-treino. Se for treinar logo depois, coma só 1 pão, 1 banana e o café com leite, e deixe o resto para depois do treino.', aviso: magro ? 'Sem pasta de amendoim de segunda a quinta, para caber o hambúrguer de sexta.' : '', itens: [PAO(2 + mais), ['Ovo cozido', 150, '3 ovos', 'unidade', 3], g('Queijo muçarela', 25, 'queijo (1 fatia)'), ...(magro ? [] : [g('Pasta de amendoim', 19, 'pasta de amendoim')]), ['Café com leite sem açúcar', 155, '1 copo de café com leite', 'copo americano', 1], BANANA(2 + mais)]},
      {id: 'almoco', icone: '🍛', tipo: 'Almoço', nome: 'Almoço', verdura: true, ...a, itens: [arroz, feijao, ...a.itens, azeite]},
      {id: 'jantar', icone: '🍽️', tipo: 'Jantar', nome: 'Jantar', verdura: true, opcional: comeBurger, ...j, itens: comeBurger ? j.itens : [arroz, feijao, ...j.itens, azeite, ['Maçã', 135, '1 fruta (maçã média)', 'unidade média', 1]]},
    ];
  }
  const r1 = n => Math.round(n * 10) / 10;
  /** calorias, macros e o texto no mesmo formato de Refeições, para a Evolução reconhecer */
  function contar([nome, gramas, , medida, n]) {
    const a = ALIMENTOS.find(x => x[0] === nome), C = Alimentacao.contas;
    return {txt: medida ? `${nome}, ${n} × ${medida}` : `${nome}, ${gramas} g ou ml`, kcal: C.calorias(a[1], gramas), mac: C.macros(a[5], gramas)};
  }
  const total = itens => itens.map(contar).reduce((s, x) => ({kcal: s.kcal + x.kcal, mac: s.mac.map((m, k) => r1(m + x.mac[k]))}), {kcal: 0, mac: [0, 0, 0]});
  const feita = (st, d, id) => ((st.dias[d] || {}).ref || []).some(r => r.dieta === id);
  function anotar(st, d, r, agora = new Date()) {
    if (feita(st, d, r.id)) return;
    const usados = new Set(((st.dias[d] || {}).ref || []).map(x => x.id)); let t = +agora;
    for (const i of r.itens) { while (usados.has(t)) t++; usados.add(t); const x = contar(i); Alimentacao.contas.comer(st, d, r.tipo, x.txt, new Date(t), x.kcal, x.mac); const l = st.dias[d].ref; l[l.length - 1].dieta = r.id; }
  }
  function desfazer(st, d, id) { const x = st.dias[d]; if (x) st.dias[d] = {...x, ref: x.ref.filter(r => r.dieta !== id)}; }

  const TITULO = {1: 'Até 13/02: déficit moderado', 2: 'De 14/02 a 27/02: manutenção até a prova', 3: 'O plano foi até 27/02'};
  const NOTA = {1: 'Não pule refeição para compensar. Se as cargas caírem em dois treinos seguidos, coma mais carboidrato.', 2: 'Arroz, pão e banana já vêm aumentados. Nada novo na semana da prova e sem cortar água.', 3: 'As porções continuam nas de manutenção. Ajuste o plano antes de começar outra fase.'};
  let modo = 'cardapio';
  const topo = () => `<div class="seg">${[['cardapio', 'Cardápio'], ['semana', 'Minha semana']].map(([m, t]) => `<button data-modo="${m}" class="${m === modo ? 'on' : ''}" aria-pressed="${m === modo}">${t}</button>`).join('')}</div>`;
  const ligar = c => c.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => { modo = b.dataset.modo; Acompanha.abrir(); desenhar(c); });
  function desenhar(c, aviso = '') {
    if (modo === 'semana') return Acompanha.desenhar(c, topo(), ligar);
    const st = Alimentacao.estado(), d = Alimentacao.contas.iso(new Date()), dieta = st.dieta || {}, troca = dieta.troca || {}, l = plano(d, troca, dieta), f = fase(d);
    const t = total(l.flatMap(r => r.itens)), ref = (st.dias[d] || {ref: []}).ref, hoje = Alimentacao.contas.soma(ref), mac = Alimentacao.contas.somaMac(ref, st.meus);
    const salvar = msg => { if (Alimentacao.gravar(st)) desenhar(c, msg); };
    c.innerHTML = `${topo()}<div class="leicaixa"><b>${TITULO[f]}</b><small>Plano do dia: ${num(t.kcal)} kcal</small>${Alimentacao.quadroMac(t.mac.map(Math.round))}
        <small class="dietahoje">Anotado hoje: ${num(hoje.kcal)} kcal · ${num(mac.mac[0])} g de proteína</small><div class="ebarra"><i style="width:${Math.min(100, 100 * hoje.kcal / t.kcal)}%"></i></div></div>
      <p id="dietaaviso" role="status">${esc(aviso)}</p>
      ${l.map(r => { const s = total(r.itens), ok = feita(st, d, r.id); return `<div class="leicaixa dietaref${ok ? ' ok' : ''}"><b>${r.icone} ${r.nome} <small>${num(s.kcal)} kcal · ${num(s.mac[0])} g de proteína</small></b>
        <ul>${r.itens.map(i => `<li>${esc(i[2])}</li>`).join('')}${r.verdura ? `<li>${r.opcional ? 'Verdura, se quiser' : 'Verdura à vontade'} <small>(não entra na conta)</small></li>` : ''}</ul>
        ${r.aviso ? `<p class="dica">${r.aviso}</p>` : ''}
        ${r.nota && !ok ? `<p class="dica">${r.nota}</p>` : ''}
        ${r.opcoes && !ok ? `<label for="troca-${r.id}">Proteína</label><select id="troca-${r.id}" data-troca="${r.id}">${r.opcoes.map(o => `<option value="${o[0]}"${o[0] === r.escolha ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>` : ''}
        ${temSoja(r.escolha) ? '<p class="dica">Hidrate a soja em água quente por 10 a 15 minutos e esprema bem. Não use se tiver alergia a soja. Se toma remédio para tireoide, fale antes com o médico.</p>' : ''}
        ${ok ? `<div class="dietafeita"><span>✓ Anotada</span><button class="sec" data-desfaz="${r.id}">Desfazer</button></div>` : `<button class="principal" data-comi="${r.id}">Comi esta refeição</button>`}</div>`; }).join('')}
      ${d <= ULTIMA_SEXTA ? `<label class="leicaixa check"><input type="checkbox" id="dietaburger"${ligado(dieta) ? ' checked' : ''}> <span>🍔 Hambúrguer na sexta</span></label>` : ''}
      <p class="dica">${NOTA[f]} Arroz, feijão, carnes e peixe são pesados já cozidos${l[2].opcional ? '; o hambúrguer, cru, e a batata, ainda congelada' : ''}. Mais de 4 horas sem comer antes do treino? Guarde 1 banana do café e coma de 15 a 30 minutos antes. Comeu algo diferente? Anote em Refeições. Os números são estimativas e não substituem um nutricionista.</p>`;
    ligar(c);
    const de = id => l.find(r => r.id === id);
    c.querySelectorAll('[data-comi]').forEach(b => b.onclick = () => { const r = de(b.dataset.comi); anotar(st, d, r); salvar(`${r.nome}: anotado.`); });
    c.querySelectorAll('[data-desfaz]').forEach(b => b.onclick = () => { desfazer(st, d, b.dataset.desfaz); salvar('Anotação desfeita.'); });
    c.querySelectorAll('[data-troca]').forEach(s => s.onchange = () => {
      if (s.dataset.troca === 'jantar' && sextaBurger(d, dieta)) { st.dieta = {...dieta, sexta: {[d]: s.value}}; return salvar('Troca salva só para esta sexta.'); }
      st.dieta = {...st.dieta, troca: {...troca, [s.dataset.troca]: s.value}}; salvar('Troca salva. Ela vale também para os próximos dias.');
    });
    const b = c.querySelector('#dietaburger');
    if (b) b.onchange = () => { st.dieta = {...dieta, hamburguer: b.checked}; salvar(`Hambúrguer na sexta ${b.checked ? 'ligado' : 'desligado'}.${ref.some(r => r.dieta) ? ' Se já marcou uma refeição que mudou, toque em Desfazer e marque de novo.' : ''}`); };
  }
  return {desenhar, contas: {plano, total, contar, anotar, desfazer, feita, fase}};
})();
