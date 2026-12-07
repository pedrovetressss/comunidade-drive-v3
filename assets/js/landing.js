// Landing pública da v3 (ARQUITETURA 3.13): lê os mesmos JSON do app, para os números e as capas nunca divergirem.
import { MARCA, logoImg } from './marca.js?v=202612071157';
import { esc, ic, img, v640, src, $ } from './ui.js?v=202612071157';
import * as D from './dados.js?v=202612071157';

const pe = (t) => `<div class="item-pe"><span>${esc(t)}</span>${ic('arrow-right', 'p')}</div>`;
const card = ({ capa, capa640, titulo, linha, meta = '', rodape = 'Ver no app' }) => `<a class="card item" href="app/#/cadastro">
  ${capa ? `<div class="midia">${img(capa, capa640 || v640(capa), '')}</div>` : ''}
  <div class="item-corpo"><h3>${esc(titulo)}</h3>${linha ? `<p>${esc(linha)}</p>` : ''}${meta}${pe(rodape)}</div></a>`;

async function montar() {
  $('#lp-marca').insertAdjacentHTML('afterbegin', logoImg(36));
  const [m, eng, pro, gui, bib, ren, apr, niv, pla, cas] = await Promise.all([D.mapas(), D.engenharia(), D.projetos(), D.guias(), D.biblioteca(), D.renda(), D.aprenda(), D.niveis(), D.planos(), D.casos()]);
  const mapas = m.mapas.filter((x) => x.etapas);
  const nEtapas = mapas.reduce((a, x) => a + x.etapas.length, 0);

  // Cada bloco mostra a coisa de verdade: a capa do mapa, o print do projeto, o mockup do guia, o card da ferramenta…
  const capaDe = (lista, id) => (lista.find((x) => x.id === id || x.slug === id) || lista[0])?.capa;
  // Pedido do Pedro: os 4 temas mais procurados primeiro, depois os blocos de antes, na mesma ordem
  const capaProj = pro.itens.find((x) => x.slug === 'chicote');
  const capaSocial = gui.guias.find((x) => x.slug === 'time-social-media-agentes');
  const capaConteudo = m.mapas.find((x) => x.id === 'conteudo-que-traz-cliente');
  $('#lp-dentro').innerHTML = [
    ['app/#/cadastro', 'assets/midia/capas/telas/inicio-jarvis.webp', 'Jarvis do Homem de Ferro', 'Seu assistente JARVIS com IA estilo Homem de Ferro, de graça.', 'jarvis'],
    ['app/#/cadastro', capaProj?.capa, 'Páginas de vendas', 'LP de conversão, cardápio digital e página de serviço.'],
    ['app/#/cadastro', capaSocial?.capa, 'Carrosséis automáticos', 'Agentes deixam seu carrossel pronto toda manhã.'],
    ['app/#/cadastro', capaConteudo?.capa, 'Posts e anúncios virais', 'Ganchos que já funcionam e anúncios para testar.'],
    ['#mapas', capaDe(mapas, 'atendimento-automatico'), 'Mapas', `${mapas.length} mapas e ${nEtapas} etapas de até 20 minutos, cada uma com um resultado pronto no fim.`],
    ['#projetos', 'assets/midia/capas/telas/lp-projetos.webp', 'Projetos prontos', `${pro.itens.length} sistemas abertos com o prompt de instalação e o que conferir em cada passo.`],
    ['app/#/cadastro', capaDe(gui.guias, 'automatizar-qualquer-processo'), 'Guias', `${gui.guias.length} tarefas avulsas, com o prompt dentro do passo.`],
    ['#aprenda', apr.midia_topo?.src, 'Aprenda em 1 min', `${apr.cards.length} insights: o pedido ruim, o bom e por que funciona.`],
    ['#renda', ren.capa?.src, 'Renda com IA', `${ren.modelos.length} serviços que negócios já pagam, com a faixa de preço e a fonte.`],
    ['#curso', eng.capa, 'Engenharia de IA', `${eng.totais.etapas} etapas em 7 fases. Cada fase abre quando você chega ao nível dela.`],
    ['app/#/cadastro', bib.itens[0]?.midia, 'Biblioteca', `${bib.itens.length} ferramentas abertas, cada uma com o prompt de primeiro uso.`],
    ['#niveis', niv.niveis[1]?.capa, 'Seu nível', 'Aprendiz, Praticante, Profissional, Especialista e Referência. Sobe a cada etapa concluída.'],
  ].map(([h, c, t, l, k]) => `<a class="card item lp-bloco${k ? ` ${k}` : ''}" href="${h}">${c ? `<div class="midia">${img(c, /\/biblioteca\//.test(c) ? c : v640(c), '')}</div>` : ''}<div class="item-corpo"><h3>${t}</h3><p>${esc(l)}</p></div></a>`).join('');

  $('#lp-mapas').innerHTML = mapas.map((x) => card({ capa: x.capa, titulo: x.titulo, linha: x.resultado,
    meta: `<div class="meta"><span>${ic('list-checks')}${x.etapas.length} etapas</span>${x.tempo_total ? `<span>${ic('clock')}${esc(x.tempo_total)}</span>` : ''}</div>`, rodape: 'Começar' })).join('');

  // Projetos com vídeo primeiro: o vídeo é do próprio repositório e mostra o projeto rodando
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const comVideo = pro.itens.filter((x) => x.midia.some((mm) => mm.tipo === 'video'));
  const lista = [...comVideo, ...pro.itens.filter((x) => !comVideo.includes(x) && x.midia.length)].slice(0, 6);
  $('#lp-projetos').innerHTML = lista.map((x) => {
    const v = x.midia.find((mm) => mm.tipo === 'video');
    const midia = v ? `<div class="midia"><video src="${src(v.src)}" poster="${src(v.poster)}" muted loop playsinline ${calmo ? 'controls' : 'autoplay'} preload="metadata" aria-label="${esc(v.legenda || x.titulo)}"></video></div>`
      : `<div class="midia">${img(x.capa, x.capa_640, '')}</div>`;
    return `<a class="card item" href="app/#/cadastro">${midia}<div class="item-corpo"><h3>${esc(x.titulo)}</h3><p>${esc(x.o_que_faz)}</p>
      <p class="fraco" style="-webkit-line-clamp:1">Quem usa: ${esc(x.quem_usa.slice(0, 3).join(', '))}</p>${pe('Ver no app')}</div></a>`;
  }).join('');

  $('#lp-aprenda-frase').textContent = apr.frase;

  $('#lp-renda').innerHTML = [...ren.modelos].sort((a, b) => a.ordem - b.ordem).slice(0, 4).map((x) => card({ capa: x.capa, titulo: x.nome, linha: x.quem_paga,
    meta: x.faixa ? `<span class="faixa">${esc(x.faixa)}</span>` : '', rodape: 'Ver' })).join('');

  $('#lp-curso-arte').innerHTML = img(eng.capa, v640(eng.capa), eng.titulo);
  $('#lp-curso-linha').textContent = eng.linha;
  $('#lp-curso-intro').textContent = eng.intro;
  $('#lp-fases').innerHTML = eng.fases.map((f) => `<li><b>${esc(f.nome)}</b><span class="fraco"> · abre no nível ${f.abre_no_nivel} (${esc(f.nome_do_nivel)})</span></li>`).join('');

  $('#lp-niveis').innerHTML = niv.niveis.map((x) => `<div class="card degrau"><div class="midia">${img(x.capa, v640(x.capa), `Nível ${x.n}: ${x.nome}`)}</div>
    <b>${x.n} · ${esc(x.nome)}</b><small class="fraco">${esc(x.frase)}</small><small><b>Para chegar:</b> ${esc(D.provaDe(niv, x))}</small></div>`).join('');

  if (cas.casos.length) {
    $('#casos').hidden = false;
    $('#lp-casos').innerHTML = cas.casos.map((c) => `<article class="card pad"><h3>${esc(c.titulo || '')}</h3><p>${esc(c.resultado || '')}</p></article>`).join('');
  }

  $('#lp-planos-linha').textContent = pla.linha;
  if (pla.a_partir && $('#lp-a-partir')) $('#lp-a-partir').textContent = `Ou libere tudo no Pro a partir de ${pla.a_partir} por mês`;
  const o = pla.pro.opcoes;
  $('#lp-planos').innerHTML = `<div class="card plano"><h3>${esc(pla.free.nome)}</h3><p class="preco">${esc(pla.free.preco)}<small>${esc(pla.free.periodo)}</small></p>
      <ul>${pla.free.itens.map((x) => `<li>${ic('check', 'p')}<span>${esc(x)}</span></li>`).join('')}</ul>
      <a class="btn acao largo" href="app/#/cadastro">${esc(pla.free.botao)}</a></div>
    <div class="card plano"><h3>${esc(pla.pro.nome)}</h3><p class="mudo">${esc(pla.pro.resumo)}</p>
      <ul>${pla.pro.itens.map((x) => `<li>${ic('check', 'p')}<span><b>${esc(x.titulo)}.</b> ${esc(x.texto)}</span></li>`).join('')}</ul>
      <div class="opcoes">${o.map((x) => `<div class="opcao ${x.destaque ? 'destaque' : ''}"><b>${esc(x.nome)}</b>${x.selo ? `<span class="selo-economia">${esc(x.selo)}</span>` : ''}
        <p class="preco">${esc(x.preco)}<small>${esc(x.periodo)}</small></p><p class="nota">${esc(x.nota)}</p>
        <a class="btn largo" href="${esc(x.checkout)}" target="_blank" rel="noopener" data-plano="${x.id}">${esc(x.botao)}${ic('external-link')}</a></div>`).join('')}</div>
      <p class="fraco">${esc(pla.pro.iguais)} ${esc(pla.pro.taxa_checkout)} Use no checkout o mesmo e-mail da sua conta: o Pro liga nele.</p>
      <p>${ic('shield', 'p')} ${esc(pla.pro.garantia)}</p></div>`;

  const extras = [
    { p: 'Preciso saber programar?', r: 'Não. Os mapas de negócio usam o Claude, o ChatGPT ou o Gemini no plano grátis. Só o Mapa de Engenharia de IA pede noções de programação, e a etapa 0 dele ensina o básico.' },
    { p: 'Quanto tempo leva?', r: 'Cada etapa leva até 20 minutos e termina com um resultado pronto. Um mapa inteiro leva de 1 a 3 horas de mão na massa, no seu ritmo.' },
    { p: 'Vocês prometem renda?', r: 'Não. Renda com IA mostra o que o mercado cobra hoje por cada serviço, com fonte e data. Quanto você ganha depende do que você faz.' },
  ];
  $('#lp-perguntas').innerHTML = [...extras, ...pla.perguntas].map((x) => `<details><summary>${esc(x.p)}${ic('chevron-down')}</summary><p>${esc(x.r)}</p></details>`).join('');
  document.title = `${MARCA.nome} · IA no seu trabalho e no seu negócio`;
}
montar().catch((e) => { console.error(e); });
