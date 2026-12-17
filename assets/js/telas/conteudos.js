// Projetos prontos, Guias e Biblioteca: listas e páginas (ARQUITETURA 3.7, 3.8 e 3.14).
import { esc, enderecoSeguro, ic, img, video, v640 } from '../ui.js?v=202612170508';
import * as C from '../conta.js?v=202612170508';
import * as D from '../dados.js?v=202612170508';
import * as F from './forbia.js?v=202612170508';
import { cssDaTela } from '../ui.js?v=202612170508';
import { mapaEtapas, etapaFeita, ligarEtapas, navEtapas, listaEtapas, proximaEtapa } from './jornada.js?v=202612170508';
import { abasNegocios } from './abas-negocios.js?v=202612170508';
import { buscaHTML, filtrosHTML, ligarLista, nadaHTML, paginasHTML } from './lista.js?v=202612170508';
import { textoBiblioteca } from '../busca.js?v=202612170508';
await cssDaTela(import.meta.url);

const n = (x) => new Intl.NumberFormat('pt-BR').format(x);


// ---------- Projetos prontos ----------
export async function projetos() {
  const p = await D.projetos();
  return {
    titulo: p.titulo,
    html: `${abasNegocios('projetos')}
      <header class="card largo explicacao"><div class="midia">${img('assets/midia/capas/telas/projetos-prontos.webp', 'assets/midia/capas/telas/projetos-prontos-640.webp', 'Robô Drive montando um sistema pronto', { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(p.titulo)}</h1><p class="subtitulo">${esc(p.linha)}</p></div></header>
      <div class="grade">${p.itens.map((x) => `<div>${F.card({
        href: `#/projetos/${x.slug}`, capa: x.capa, capa640: x.capa_640, titulo: x.titulo, linha: x.linha,
        pe: 'Ver', feito: C.feito('projeto', x.slug), salvar: { tipo: 'projeto', ref: x.slug } })}</div>`).join('')}</div>`,
  };
}

// O projeto abre nas ilhas: cada etapa é uma ilha e a lista das etapas fica embaixo; a apresentação
// (o que faz, o prompt de instalação, o que precisa, cuidados e detalhes técnicos) fica dentro da ilha 1
const etapasDo = (p) => p.passos.map((x) => ({ n: x.n, titulo: x.titulo, saber: x.como_saber, href: `#/projetos/${p.slug}/${x.n}`,
  capa: `assets/midia/capas/ilhas/proj-${p.slug}-${x.n}.webp` }));

export async function projeto(slug) {
  const p = await D.projeto(slug);
  if (!p) return null;
  C.lembrar('ultimo', { href: `#/projetos/${p.slug}`, titulo: p.titulo, de: 'Projetos prontos' });
  const fechado = await F.abrirDireto('projeto', p.slug, { pro: p.pro && !C.liberado('projeto', p.slug) });
  const grupo = `projeto:${p.slug}`, etapas = etapasDo(p), prox = proximaEtapa(grupo, etapas);
  const feitas = etapas.filter((x) => etapaFeita(grupo, x.n)).length;
  return {
    titulo: p.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">${F.avisoLimite(fechado)}
      ${F.capa({ voltarHTML: F.voltar('#/projetos', 'Projetos prontos'), titulo: p.titulo, objetivo: p.o_que_faz,
        meta: [F.metaItem('list-checks', `${etapas.length} etapas`), feitas ? F.metaItem('circle-check', `${feitas} de ${etapas.length} feitas`) : '',
          C.feito('projeto', p.slug) ? F.metaItem('circle-check', 'Você já usou') : ''],
        acoes: `<a class="btn acao" href="${(prox || etapas[0]).href}">${feitas ? (prox ? `Continuar na etapa ${etapas.indexOf(prox) + 1}` : 'Rever a etapa 1') : 'Começar'}${ic('arrow-right')}</a>${F.botaoCopiarLink()}` })}
      ${mapaEtapas(grupo, etapas, `As etapas de ${p.titulo}`)}
      ${F.bloco('passo_a_passo', listaEtapas(grupo, etapas), 'As etapas')}
      ${F.aviso()}
    </div></div>`,
  };
}

// Uma etapa do projeto, aberta pela ilha; a etapa 1 traz também a apresentação do projeto
export async function projetoEtapa(slug, n) {
  const [p, todos] = await Promise.all([D.projeto(slug), D.projetos()]);
  const k = p ? p.passos.findIndex((x) => x.n === n) : -1;
  if (k < 0) return null;
  const s = p.passos[k], ant = p.passos[k - 1], seg = p.passos[k + 1], ultima = !seg, primeira = k === 0;
  const mapa = `#/projetos/${p.slug}`, aqui = `${mapa}/${s.n}`;
  C.lembrar('ultimo', { href: aqui, titulo: `${p.titulo}: ${s.titulo}`, de: 'Projetos prontos' });
  const fechado = await F.abrirDireto('projeto', p.slug, { pro: p.pro && !C.liberado('projeto', p.slug) });
  const corpo = `<ol class="passos"><li class="passo"><span class="passo-n">${s.n}</span><div class="passo-txt">
      ${s.acao ? F.cmd(s.acao) : `<p>${F.mdl(s.texto)}</p>`}${F.comoSaber(s.como_saber)}</div></li></ol>
    ${ultima ? F.deuCerto({ tipo: 'projeto', ref: p.slug, titulo: p.titulo }) : ''}`;
  let apresentacao = '', fim = '';
  if (primeira) {
    const m0 = p.midia.find((x) => x.tipo === 'video') || p.midia[0];
    const midia = m0?.tipo === 'video' ? video(m0) : img(m0?.src || p.capa, m0?.src_640 || p.capa_640, m0?.legenda || p.titulo, { eager: true });
    const galeria = p.midia.length > 1 ? `<div class="grade dois">${p.midia.slice(1).map((x) => `<figure style="margin:0"><div class="midia">${x.tipo === 'video' ? video(x) : img(x.src, x.src_640, x.legenda)}</div><figcaption class="legenda">${esc(x.legenda || '')}</figcaption></figure>`).join('')}</div>` : '';
    const dt = p.detalhes_tecnicos || {};
    apresentacao = `<div class="midia">${midia}</div>${m0?.legenda ? `<p class="legenda">${esc(m0.legenda)}</p>` : ''}
      ${F.bloco('faz_por_voce', `<p>${esc(p.cenario)}</p>
        <p><b>Quem usa:</b> ${p.quem_usa.map(esc).join(', ')}.</p>
        <p><b>O que você ganha:</b> ${esc(p.ganho)}${p.negocio?.link ? ` <a href="${esc(enderecoSeguro(p.negocio.link))}">Ver em Negócios com IA: ${esc(p.negocio.nome)}</a>` : ''}</p>${galeria}`, 'O que faz por você')}
      ${fechado ? '' : F.bloco('prompt_pronto', `<p class="mudo">${esc(todos.como_usar)}</p>
        <div id="pp-wrap">${F.prompt({ grande: true, texto: p.primeiro_passo.prompt, resultado: p.primeiro_passo.resultado, rotulo: 'Prompt de instalação para o Claude Code, o Codex ou o Cursor' }).replace(/<pre id="[^"]+">/, `<pre id="pp-${esc(p.slug)}">`)}</div>`, 'Prompt de instalação')}
      ${F.resumo({ precisa: `<p>${esc(p.precisa)}</p>`, testes: p.primeiros_testes })}`;
    fim = `${F.praticas(p.cuidados, 'Cuidados')}
      ${F.recolhe('Detalhes técnicos', `<dl class="precisa">
        ${[['Nome do repositório', dt.codinome], ['Autor', dt.autor], ['Stack', dt.stack], ['Linguagem', dt.linguagem], ['Atualizado', dt.atualizado]].filter(([, v]) => v).map(([k2, v]) => `<div><dt>${k2}</dt><dd>${esc(v)}</dd></div>`).join('')}
        ${dt.repositorio ? `<div><dt>GitHub</dt><dd><a href="${esc(enderecoSeguro(dt.repositorio))}" target="_blank" rel="noopener">${esc(dt.repositorio)}</a></dd></div>` : ''}</dl>
        ${dt.clone ? F.cmd(dt.clone) : ''}`)}
      ${F.linksFinais(p.acao.filter((a) => a.tipo === 'link' && F.ehGithub(a)))}`;
  }
  const acoes = primeira ? `${fechado ? '' : `<button class="btn acao" data-copiar="#pp-${esc(p.slug)}">${ic('copy')}${esc(p.primeiro_passo.rotulo)}</button>`}${p.acao.filter((a) => a.tipo === 'link' && !F.ehGithub(a)).map((a) => F.botaoAcao(a)).join('')}${F.botaoCopiarLink()}` : F.botaoCopiarLink();
  return {
    titulo: `${s.titulo} · ${p.titulo}`,
    html: `<div class="pagina"><div class="pagina-corpo">${F.avisoLimite(fechado)}
      ${F.capa({ voltarHTML: F.voltar(mapa, `${p.titulo} · etapa ${k + 1} de ${p.passos.length}`), titulo: s.titulo, objetivo: primeira ? p.o_que_faz : '',
        meta: [etapaFeita(`projeto:${p.slug}`, s.n) ? F.metaItem('circle-check', 'Etapa feita') : ''], acoes })}
      ${apresentacao}
      ${F.bloco('passo_a_passo', fechado ? F.porta(fechado) : corpo, primeira ? 'Etapa 1: o que fazer' : 'O que fazer')}
      ${fim}
      ${navEtapas({ grupo: `projeto:${p.slug}`, n: s.n, mapa, fechado,
        ant: ant && { href: `${mapa}/${ant.n}`, rotulo: `Etapa ${k}` }, seg: seg && { href: `${mapa}/${seg.n}`, rotulo: `Etapa ${k + 2}` } })}
      ${primeira ? '' : F.aviso()}
    </div></div>`,
    montar: (el, sinal) => ligarEtapas(el, sinal),
  };
}

// ---------- Guias ----------
export async function guias() {
  const g = await D.guias();
  return {
    titulo: g.titulo,
    html: `<header class="cab"><h1>${esc(g.titulo)}</h1><p>${esc(g.linha)}</p></header>
      <div class="grade">${g.guias.map((x) => `<div>${F.card({
        href: `#/guias/${x.slug}`, capa: x.capa, capa640: x.capa_640, titulo: x.titulo, linha: x.ganho,
        pe: 'Abrir', feito: C.feito('guia', x.slug), salvar: { tipo: 'guia', ref: x.slug } })}</div>`).join('')}</div>`,
  };
}

export async function guia(slug) {
  const g = await D.guia(slug);
  if (!g) return null;
  C.lembrar('ultimo', { href: `#/guias/${g.slug}`, titulo: g.titulo, de: 'Guias' });
  const s = new Set(g.secoes);
  const fechado = await F.abrirDireto('guia', g.slug, { pro: g.pro && !C.liberado('guia', g.slug) });
  const passoPP = g.prompt_pronto && g.passos.find((p) => p.n === g.prompt_pronto.passo);
  const pp = passoPP?.prompts?.[0]?.texto;
  const passos = `<ol class="passos">${g.passos.map((p) => `<li class="passo"><span class="passo-n">${p.n}</span><div class="passo-txt">
      <h3>${esc(p.titulo)}</h3><div class="texto-md">${F.mdTexto(p.texto)}</div>${p.comando ? F.cmd(p.comando) : ''}
      ${(p.prompts || []).map((x) => (s.has('prompt_pronto') && pp && p.n === g.prompt_pronto?.passo && x === p.prompts[0] ? F.promptRef(x.texto) : F.prompt({ texto: x.texto, rotulo: x.titulo || undefined }))).join('')}
      ${F.comoSaber(p.como_saber)}</div></li>`).join('')}</ol>
    ${F.deuCerto({ tipo: 'guia', ref: g.slug, titulo: g.titulo })}`;
  // Os relacionados baixam 3 JSONs e a busca do pai baixa jornadas.json: começam juntos, em vez de um depois do outro.
  const [rel, js] = await Promise.all([F.relacionados({ biblioteca: g.biblioteca, projetos: g.projetos }), D.jornadas()]);
  // Sem seção "Guias" (planta 1.4): o guia volta para a jornada que o mostra ou para a Biblioteca
  const pai = js.jornadas.find((j) => (j.guias || []).includes(g.slug) || j.ilhas.some((i) => i.antes?.href === `#/guias/${g.slug}`));
  const antes = (g.antes_de_comecar || []).map((a) => `${a.titulo ? `<h3>${esc(a.titulo)}</h3>` : ''}${F.mdTexto(a.md)}`).join('');
  const depois = (g.depois || []).map((a) => `${a.titulo ? `<h3>${esc(a.titulo)}</h3>` : ''}${F.mdTexto(a.md)}`).join('');
  return {
    titulo: g.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">${F.avisoLimite(fechado)}
      ${F.capa({ voltarHTML: pai ? F.voltar(`#/jornada/${pai.id}`, 'Jornada') : F.voltar('#/biblioteca', 'Biblioteca'), titulo: g.titulo, objetivo: g.objetivo, midia: img(g.capa, g.capa_640, g.titulo, { eager: true }),
        meta: [C.feito('guia', g.slug) ? F.metaItem('circle-check', 'Concluído') : ''],
        acoes: `${pp && !fechado ? `<button class="btn" data-copiar="${esc(pp)}">${ic('copy')}${esc(g.acao?.rotulo || 'Copiar')}</button>` : ''}${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      ${g.primeiro_resultado ? `<p class="card pad" style="margin-top:16px">${ic('flag', 'p')} <b>Primeiro resultado:</b> ${esc(g.primeiro_resultado)}</p>` : ''}
      <div class="indice-movel"></div>
      ${s.has('demo') && g.demo?.length ? F.bloco('demo', F.demo(g.demo)) : ''}
      ${s.has('prompt_pronto') && pp && !fechado ? F.bloco('prompt_pronto', F.prompt({ grande: true, texto: pp, resultado: g.prompt_pronto.resultado_esperado })) : ''}
      ${F.resumo({ faz: g.faz_por_voce, naoFaz: g.nao_faz, precisa: F.precisaDL(g.precisa), testes: g.primeiros_testes })}
      ${antes ? F.recolhe('Entenda em 1 min', antes) : ''}
      ${F.bloco('passo_a_passo', fechado ? F.porta(fechado) : passos)}
      ${s.has('resultado_esperado') && g.resultado_esperado ? F.bloco('resultado_esperado', `<p>${F.mdl(g.resultado_esperado)}</p>`) : ''}
      ${F.praticas(g.boas_praticas_md, g.boas_praticas_titulo || 'Boas práticas')}
      ${depois || rel ? F.bloco('depois', `<div class="texto-md">${depois}</div>${rel}`) : ''}
      ${F.aviso()}
    </div></div>`,
    montar: (el, sinal) => F.montarIndice(el, sinal),
  };
}

// ---------- Biblioteca ----------
// Título do card e da página é o nome fácil da ferramenta; a frase (nome_curto) vira a linha
// do card e o o_que_e segue como descrição na página da ferramenta. Para repositório, o nome
// é a parte depois da barra, humanizada; as exceções cobrem sigla, marca colada, título que
// se repetiria (vários "Skills", dois "Manim"/"OpenBot") e site/guia sem barra.
const TITULOS_BIBLIOTECA = {
  'guia-grok-bot': 'Grok Bot',
  'guia-muse': 'Muse',
  'guia-nota-fiscal-automatica': 'Nota Fiscal Automática',
  'guia-raspagem-web-para-ia': 'Raspagem Web para IA',
  'modelcontextprotocol-ext-apps': 'MCP Apps',
  'typesafe-ai-skills': 'Skills da TypeSafe',
  'ibelick-skills': 'Skills do ibelick',
  'emilkowalski-skills': 'Skills do Emil Kowalski',
  'phaserjs-skills': 'Skills do Phaser',
  'mattpocock-skills': 'Skills do Matt Pocock',
  'anthropics-skills': 'Skills da Anthropic',
  '3b1b-manim': 'Manim',
  'manimcommunity-manim': 'Manim Community',
  'copilotkit-openbot': 'OpenBot do CopilotKit',
  'nightly-labs-openbot': 'OpenBot do nightly-labs',
  'voltagent-awesome-design-md': 'Awesome Design.md',
  'saifyxpro-ui-ux-design-pro-skill': 'UI/UX Design Pro Skill',
  'nextlevelbuilder-ui-ux-pro-max-skill': 'UI/UX Pro Max Skill',
  'mvanhorn-last30days-skill': 'Last 30 Days Skill',
  'vps-gratis-na-oracle': 'Oracle Cloud',
  'code-mode-para-mcp': 'Code Mode para MCP',
};
const PALAVRAS_BIBLIOTECA = {
  mcp: 'MCP', cli: 'CLI', ui: 'UI', ux: 'UX', ia: 'IA', ai: 'AI', sdk: 'SDK', api: 'API',
  tts: 'TTS', svg: 'SVG', gsap: 'GSAP', ecc: 'ECC', json: 'JSON', md: 'MD', ppt: 'PPT',
  gsd: 'GSD', bmad: 'BMAD', adhd: 'ADHD', ugc: 'UGC', vps: 'VPS', tm: 'TM', jev: 'JEV',
  a2ui: 'A2UI', gbrain: 'GBrain', openclaw: 'OpenClaw', openbot: 'OpenBot',
  opencode: 'OpenCode', openjarvis: 'OpenJarvis', grokbot: 'GrokBot', agentcall: 'AgentCall',
  magicui: 'Magic UI', animateicons: 'Animate Icons', myagents: 'My Agents',
  marketingskills: 'Marketing Skills', hyperframes: 'HyperFrames', langgraph: 'LangGraph',
  genoffice: 'GenOffice', zeroprep: 'ZeroPrep', markitdown: 'MarkItDown', crawl4ai: 'Crawl4AI',
  genai: 'GenAI', xyflow: 'XYFlow', shadcn: 'shadcn', vibeconf: 'VibeConf', textbee: 'TextBee',
  gstack: 'GStack', comfyui: 'ComfyUI', voicestudio: 'VoiceStudio', kittentts: 'KittenTTS',
  adapttable: 'AdaptTable', method: 'Method',
};
const tituloBiblioteca = (x) => TITULOS_BIBLIOTECA[x.slug] || (x.nome.includes('/')
  ? x.nome.split('/').pop().split(/[-_]+/).filter(Boolean)
    .map((p) => PALAVRAS_BIBLIOTECA[p.toLowerCase()] || (/[A-Z]/.test(p) ? p : p[0].toUpperCase() + p.slice(1)))
    .join(' ')
  : x.nome);

export async function biblioteca() {
  const b = await D.biblioteca();
  const cats = Object.keys(b.categorias);
  // Os cards ficam como texto pronto numa lista; o montar desenha só a página atual (12) na grade.
  // Antes, os 134 cards eram montados de uma vez no HTML e a "paginação" só escondia os outros com hidden.
  const cards = b.itens.map((x) => ({
    grupo: x.categoria,
    texto: textoBiblioteca(x),
    html: `<div data-grupo="${esc(x.categoria)}">${F.card({
      href: x.href || `#/biblioteca/${x.slug}`, capa: x.midia, capa640: x.midia_640, titulo: tituloBiblioteca(x), linha: x.nome_curto || x.o_que_e,
      meta: [F.metaItem('layout-grid', x.categoria)], pe: 'Ver', salvar: { tipo: 'ferramenta', ref: x.slug } })}</div>`,
  }));
  return {
    titulo: b.titulo,
    html: `${abasNegocios('biblioteca')}
      <header class="card largo explicacao"><div class="midia">${img('assets/midia/capas/telas/biblioteca.webp', 'assets/midia/capas/telas/biblioteca-640.webp', 'Robô Drive diante de prateleiras de ferramentas de IA', { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(b.titulo)}</h1><p class="subtitulo">${esc(b.linha.replace('{n}', b.itens.length))}</p></div></header>
      ${buscaHTML()}
      <div class="cab-linha">${filtrosHTML('Categoria', cats, (f) => (f === 'Todos' ? b.itens.length : b.categorias[f] || 0))}
      <p class="cab-estrelas">${ic('star', 'p')}<span>Juntos, <b>+${Math.floor(b.itens.reduce((t, x) => t + (x.estrelas || 0), 0) / 1e6)} milhões</b> de estrelas no GitHub</span></p></div>
      <div class="grade"></div>${nadaHTML()}
      ${paginasHTML()}`,
    montar: (el) => ligarLista(el, { porPagina: 12, lista: cards }),
  };
}

export async function ferramenta(slug) {
  const b = await D.biblioteca();
  const f = b.itens.find((x) => x.slug === slug);
  if (!f) return null;
  if (f.href) { location.replace(f.href); return null; } // guia na Biblioteca: abre a página do guia
  const idp = `pu-${f.slug}`;
  // botões da ferramenta sem repetir o mesmo link; o GitHub vai discreto para o fim da página
  const botoes = [f.acao, f.acao_2].filter((a, k, l) => a?.url && l.findIndex((b) => b?.url === a.url) === k);
  const passos = `<ol class="passos">${f.passos.map((p) => {
    let acao = '';
    if (p.acao?.tipo === 'link') acao = `<a class="btn pequeno" href="${esc(enderecoSeguro(p.acao.url))}" target="_blank" rel="noopener">${ic('external-link')}Abrir</a>`;
    if (p.acao?.tipo === 'copiar_prompt') acao = `<button class="btn pequeno" data-copiar="#${idp}">${ic('copy')}Copiar</button>`;
    return `<li class="passo"><span class="passo-n">${p.n}</span><div class="passo-txt"><h3>${esc(p.titulo)}</h3>${p.texto ? `<p>${F.mdl(p.texto)}</p>` : ''}
      ${acao ? `<div class="acoes">${acao}</div>` : ''}${F.comoSaber(p.como_saber)}</div></li>`;
  }).join('')}</ol>`;
  return {
    titulo: tituloBiblioteca(f),
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/biblioteca', 'Biblioteca'), titulo: tituloBiblioteca(f), objetivo: f.o_que_e,
        midia: img(f.midia, f.midia_640, `Capa de ${tituloBiblioteca(f)}`, { eager: true }),
        meta: [F.metaItem('layout-grid', f.categoria)],
        acoes: `<button class="btn acao" data-copiar="#${idp}">${ic('copy')}Copiar</button>${botoes.filter((a) => !F.ehGithub(a)).map((a) => F.botaoAcao(a)).join('')}` })}
      <div class="indice-movel"></div>
      ${F.bloco('faz_por_voce', `<p><b>Como a comunidade usa:</b> ${esc(f.como_a_comunidade_usa)}</p>`, 'O que faz')}
      ${F.bloco('prompt_pronto', F.prompt({ grande: true, texto: f.prompt_primeiro_uso, rotulo: f.tipo === 'repositorio' ? 'Prompt para colar no Claude Code' : 'Prompt para colar no Claude', resultado: 'Um resumo do que a ferramenta faz e do que você precisa, e a instalação passo a passo, parando antes de qualquer custo.' }).replace(/<pre id="[^"]+">/, `<pre id="${idp}">`), f.tipo === 'repositorio' ? 'Prompt para instalar e usar' : 'Prompt para usar')}
      ${F.bloco('passo_a_passo', passos)}
      ${F.bloco('precisa', `<dl class="precisa">${[['Linguagem', f.linguagem], ['Atualizado', f.ultima_atualizacao], ['No GitHub', f.estrelas ? `${n(f.estrelas)} estrelas` : '']].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`, 'Detalhes')}
      ${F.linksFinais(botoes.filter(F.ehGithub))}
    </div></div>`,
    montar: (el, sinal) => F.montarIndice(el, sinal),
  };
}
