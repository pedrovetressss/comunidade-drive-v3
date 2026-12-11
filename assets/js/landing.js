// Landing pública da v3 (ARQUITETURA 3.13): lê os mesmos JSON do app, para os números e as capas nunca divergirem.
import { MARCA } from './marca.js?v=202612102053';
import { esc, ic, img, v640, src, $ } from './ui.js?v=202612102053';
import * as D from './dados.js?v=202612102053';

const pe = (t) => `<div class="item-pe"><span>${esc(t)}</span>${ic('arrow-right', 'p')}</div>`;
// O card leva ao cadastro e grava o destino (parte 3.1): depois de criar a conta, a pessoa cai no conteúdo que clicou (app.js)
const dest = (d) => (d ? ` data-destino="${esc(d)}"` : '');
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="app/#/"]');
  if (!a) return;
  try { if (a.dataset.destino) localStorage.setItem('drive-destino', JSON.stringify({ h: a.dataset.destino, em: Date.now() })); else localStorage.removeItem('drive-destino'); } catch { /* sem armazenamento */ }
});
const card = ({ capa, capa640, titulo, linha, meta = '', rodape = 'Ver no app', destino = '' }) => `<a class="card item" href="app/#/cadastro"${dest(destino)}>
  ${capa ? `<div class="midia">${img(capa, capa640 || v640(capa), '')}</div>` : ''}
  <div class="item-corpo"><h3>${esc(titulo)}</h3>${linha ? `<p>${esc(linha)}</p>` : ''}${meta}${pe(rodape)}</div></a>`;

async function montar() {
  // A logo já está no HTML (index.html), não é inserida por JS — o topo nunca fica vazio no mobile.
  const [{ jornadas: js }, pro, bib, neg, niv, pla, cas] = await Promise.all([D.jornadas(), D.projetos(), D.biblioteca(), D.negocios(), D.niveis(), D.planos(), D.casos()]);
  const eng = js.find((x) => x.curso);
  const jornadas = js.filter((x) => !x.curso);

  // Cada bloco mostra a coisa de verdade: a capa da jornada, o print do projeto, o mockup do guia, o card da ferramenta…
  const capaDe = (lista, id) => (lista.find((x) => x.id === id || x.slug === id) || lista[0])?.capa;
  // Os 4 primeiros são as jornadas 1, 2, 3 e 5 da planta (JARVIS, página, carrossel, vídeo); depois os blocos de antes, sem Guias
  const pagina = js.find((x) => x.id === 'pagina-de-vendas');
  const video = js.find((x) => x.id === 'video-e-motion');
  $('#lp-dentro').innerHTML = [
    ['app/#/cadastro', 'assets/midia/capas/jornadas/jarvis.webp', 'Crie seu JARVIS', 'Crie seu próprio Assistente Pessoal com IA estilo do HOMEM DE FERRO.', 'jarvis', '#/jornada/jarvis/1'],
    ['app/#/cadastro', pagina?.capa, 'Crie sua página de vendas', 'Diga como quer seu site e a IA monta em 30 segundos.', '', '#/ia/pagina'],
    ['app/#/cadastro', 'assets/midia/capas/guias/time-social-media-agentes-arte.webp', 'Carrosséis automáticos com IA', 'Um time de IA que monta seus carrosséis virais, você só aprova.', '', '#/ia/carrossel'],
    ['app/#/cadastro', video?.capa, video?.titulo, video?.subtitulo, '', '#/jornada/video-e-motion/1'],
    ['#jornadas', capaDe(jornadas, 'atendimento-whatsapp'), 'Jornadas, missões e brindes', 'Vender mais, atender no automático ou criar seu app, com o prompt de cada missão.'],
    ['#projetos', 'assets/midia/capas/telas/lp-projetos.webp', 'Projetos prontos pra vender', 'Aprenda a criar sistemas com IA e fature vendendo para clínicas e pequenos negócios.'],
    ['#negocios', neg.capa?.src, 'Negócios com IA', `${neg.modelos.length} maneiras de ganhar dinheiro usando IA`],
    ['#curso', eng.capa, 'Vire engenheiro de IA', 'Aprenda a criar assistentes e agentes de IA que funcionam de verdade.'],
    ['app/#/cadastro', bib.itens[0]?.midia, 'Biblioteca', `${bib.itens.length} ferramentas grátis que o Claude instala e usa por você.`, '', '#/biblioteca'],
    ['#niveis', niv.niveis[1]?.capa, 'Seu nível', 'Aprendiz, Praticante, Profissional, Especialista e Referência. Sobe a cada missão concluída.'],
  ].map(([h, c, t, l, k, d]) => `<a class="card item lp-bloco${k ? ` ${k}` : ''}" href="${h}"${dest(d)}>${c ? `<div class="midia">${img(c, /\/biblioteca\//.test(c) ? c : v640(c), '')}</div>` : ''}<div class="item-corpo"><h3>${t}</h3><p>${esc(l)}</p></div></a>`).join('');

  // "O que tem dentro" já mostra Jarvis, página, carrosséis e vídeo: esses 4 + grupo-de-ofertas (que fica só em Negócios com IA) saem de "Uma jornada para cada objetivo" para não repetir o card na LP.
  const foraDaJornada = ['jarvis', 'pagina-de-vendas', 'carrosseis', 'video-e-motion', 'grupo-de-ofertas'];
  $('#lp-jornadas').innerHTML = jornadas.filter((x) => !foraDaJornada.includes(x.id)).map((x) => card({ capa: x.capa, titulo: x.titulo, linha: x.subtitulo, destino: `#/jornada/${x.id}/1`,
    meta: `<div class="meta"><span>${ic('list-checks')}${D.missoesDe(x).length} missões</span></div>`, rodape: 'Começar' })).join('');

  // Projetos com vídeo primeiro: o vídeo é do próprio repositório e mostra o projeto rodando
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const comVideo = pro.itens.filter((x) => x.midia.some((mm) => mm.tipo === 'video'));
  const lista = [...comVideo, ...pro.itens.filter((x) => !comVideo.includes(x) && x.midia.length)].slice(0, 6);
  // o mesmo selo da Biblioteca: a soma das estrelas no GitHub das ferramentas
  const est = $('#lp-estrelas');
  if (est) { est.innerHTML = `${ic('star', 'p')}<span>Juntos, <b>+${Math.floor(bib.itens.reduce((t, x) => t + (x.estrelas || 0), 0) / 1e6)} milhões</b> de estrelas no GitHub</span>`; est.hidden = false; }
  $('#lp-projetos').innerHTML = lista.map((x) => {
    const v = x.midia.find((mm) => mm.tipo === 'video');
    const midia = v ? `<div class="midia"><video src="${src(v.src)}" poster="${src(v.poster)}" muted loop playsinline ${calmo ? 'controls' : 'autoplay'} preload="metadata" aria-label="${esc(v.legenda || x.titulo)}"></video></div>`
      : `<div class="midia">${img(x.capa, x.capa_640, '')}</div>`;
    return `<a class="card item" href="app/#/cadastro"${dest(`#/projetos/${x.slug}`)}>${midia}<div class="item-corpo"><h3>${esc(x.titulo)}</h3><p>${esc(x.linha)}</p>${pe('Ver no app')}</div></a>`;
  }).join('');

  $('#lp-negocios').innerHTML = [...neg.modelos].sort((a, b) => a.ordem - b.ordem).slice(0, 4).map((x) => card({ capa: x.capa, titulo: x.nome, linha: x.linha,
    rodape: 'Ver', destino: `#/negocios/${x.id}` })).join('');

  $('#lp-curso-arte').innerHTML = img(eng.capa, v640(eng.capa), eng.titulo);
  $('#lp-curso-linha').textContent = eng.subtitulo;
  $('#lp-curso-intro').textContent = eng.linha;
  $('#lp-ilhas').innerHTML = eng.ilhas.map((i) => `<li><b>${esc(i.titulo)}</b><span class="fraco">${i.pro ? ' · Pro' : ' · grátis'}</span></li>`).join('');

  $('#lp-niveis').innerHTML = niv.niveis.map((x) => `<div class="card degrau"><div class="midia">${img(x.capa, v640(x.capa), `Nível ${x.n}: ${x.nome}`)}</div>
    <b>${x.n} · ${esc(x.nome)}</b><small class="fraco">${esc(x.frase)}</small></div>`).join('');

  if (cas.casos.length) {
    $('#casos').hidden = false;
    $('#lp-casos').innerHTML = cas.casos.map((c) => `<article class="card pad"><h3>${esc(c.titulo || '')}</h3><p>${esc(c.resultado || '')}</p></article>`).join('');
  }

  $('#lp-planos-linha').textContent = pla.linha;
  // Pedido do Pedro: só "Ou libere tudo no Pro", sem o preço (o link para #planos continua no index.html)
  const o = pla.pro.opcoes;
  $('#lp-planos').innerHTML = `<div class="card plano"><h3>${esc(pla.free.nome)}</h3><p class="preco">${esc(pla.free.preco)}<small>${esc(pla.free.periodo)}</small></p>
      <ul>${pla.free.itens.map((x) => `<li>${ic('check', 'p')}<span>${esc(x)}</span></li>`).join('')}</ul>
      <a class="btn acao largo" href="app/#/cadastro">${esc(pla.free.botao)}</a></div>
    <div class="card plano"><h3>${esc(pla.pro.nome)}</h3><p class="mudo">${esc(pla.pro.resumo)}</p>
      <ul>${pla.pro.itens.map((x) => `<li>${ic('check', 'p')}<span>${x.texto ? `<b>${esc(x.titulo)}.</b> ${esc(x.texto)}` : esc(x.titulo)}</span></li>`).join('')}</ul>
      <div class="opcoes">${o.map((x) => `<div class="opcao ${x.destaque ? 'destaque' : ''}"><b>${esc(x.nome)}</b>${x.selo ? `<span class="selo-economia">${esc(x.selo)}</span>` : ''}
        <p class="preco">${esc(x.preco)}<small>${esc(x.periodo)}</small></p><p class="nota">${esc(x.nota)}</p>
        <a class="btn largo" href="${esc(x.checkout)}" target="_blank" rel="noopener" data-plano="${x.id}">${esc(x.botao)}${ic('external-link')}</a></div>`).join('')}</div>
      <p class="fraco">${esc(pla.pro.iguais)} Use no checkout o mesmo e-mail da sua conta: assim o Pro ativa nela.</p>
      <p>${ic('shield', 'p')} ${esc(pla.pro.garantia)}</p></div>`;

  const extras = [
    { p: 'Preciso saber programar?', r: 'Não. As jornadas usam o Claude, o ChatGPT ou o Gemini no plano grátis, e a Engenharia de IA começa do básico.' },
  ];
  $('#lp-perguntas').innerHTML = [...extras, ...pla.perguntas].map((x) => `<details><summary>${esc(x.p)}${ic('chevron-down')}</summary><p>${esc(x.r)}</p></details>`).join('');
  document.title = `${MARCA.nome} · IA no seu trabalho e no seu negócio`;
}
montar().catch((e) => { console.error(e); });

// Vídeo da LP: troca a capa pelo player só no clique (o arquivo de 24 MB não pesa no carregamento da página)
document.querySelector('.lp-video-capa')?.addEventListener('click', (e) => {
  const v = document.createElement('video');
  Object.assign(v, { src: 'assets/midia/video/drive-2-0-16x9.mp4', controls: true, autoplay: true, playsInline: true, poster: 'assets/midia/video/drive-2-0-capa.webp' });
  e.currentTarget.replaceWith(v); v.play().catch(() => {});
});
