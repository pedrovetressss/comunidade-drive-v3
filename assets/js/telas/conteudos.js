// Projetos prontos, Guias e Biblioteca: listas e páginas (ARQUITETURA 3.7, 3.8 e 3.14).
import { esc, ic, img, video, v640, $, $$, plural } from '../ui.js?v=202612081722';
import * as C from '../conta.js?v=202612081722';
import * as D from '../dados.js?v=202612081722';
import * as F from './forbia.js?v=202612081722';

const n = (x) => new Intl.NumberFormat('pt-BR').format(x);

// Filtros de lista (botões com contagem; o que dá 0 fica desligado)
function filtrosHTML(rotulo, opcoes, contar) {
  // muitas opções viram uma lista de escolha, para os filtros não empurrarem os cards para baixo
  if (opcoes.length > 6) {
    return `<label class="filtro-lista"><span>${esc(rotulo)}</span><select data-filtro-lista>${['Todos', ...opcoes].map((f) =>
      `<option value="${esc(f)}">${esc(f)} (${contar(f)})</option>`).join('')}</select></label>`;
  }
  return `<div class="filtros" role="group" aria-label="${esc(rotulo)}">${['Todos', ...opcoes].map((f, k) =>
    `<button type="button" class="filtro" data-filtro="${esc(f)}" aria-pressed="${k === 0}" ${contar(f) ? '' : 'disabled'}>${esc(f)} <span class="fraco">${contar(f)}</span></button>`).join('')}</div>`;
}
function ligarFiltros(el, campo = 'grupo') {
  const busca = $('#busca', el);
  let atual = 'Todos';
  const aplicar = () => {
    const q = (busca?.value || '').trim().toLowerCase();
    let vis = 0;
    $$(`[data-${campo}]`, el).forEach((x) => {
      const ok = (atual === 'Todos' || x.dataset[campo].split('|').includes(atual)) && (!q || x.textContent.toLowerCase().includes(q));
      x.hidden = !ok; if (ok) vis += 1;
    });
    const v = $('#nada', el); if (v) v.hidden = vis > 0;
  };
  el.addEventListener('click', (e) => {
    const f = e.target.closest('[data-filtro]');
    if (!f) return;
    atual = f.dataset.filtro;
    $$('[data-filtro]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
    aplicar();
  });
  el.addEventListener('change', (e) => {
    if (!e.target.matches('[data-filtro-lista]')) return;
    atual = e.target.value; aplicar();
  });
  busca?.addEventListener('input', aplicar);
}
const nada = () => `<div class="card vazio" id="nada" hidden>${ic('search', 'g')}<h2>Nada com esse filtro</h2><p>Tente outra palavra ou volte para Todos.</p></div>`;

// ---------- Projetos prontos ----------
export async function projetos() {
  const p = await D.projetos();
  const niveisP = ['Aprendiz', 'Praticante', 'Profissional'].filter((nv) => p.itens.some((x) => x.nivel === nv));
  return {
    titulo: p.titulo,
    html: `<header class="cab"><h1>${esc(p.titulo)}</h1><p>${esc(p.linha)}</p></header>
      ${filtrosHTML('Filtrar por nível', niveisP, (f) => (f === 'Todos' ? p.itens.length : p.itens.filter((x) => x.nivel === f).length))}
      <div class="grade">${p.itens.map((x) => `<div data-grupo="${esc(x.nivel)}">${F.card({
        href: `#/projetos/${x.slug}`, capa: x.capa, capa640: x.capa_640, titulo: x.titulo, linha: x.linha,
        meta: [F.metaItem('gauge', x.nivel)], pe: 'Ver', feito: C.feito('projeto', x.slug), salvar: { tipo: 'projeto', ref: x.slug } })}</div>`).join('')}</div>${nada()}`,
    montar: (el) => ligarFiltros(el),
  };
}

export async function projeto(slug) {
  const [p, todos] = await Promise.all([D.projeto(slug), D.projetos()]);
  if (!p) return null;
  C.lembrar('ultimo', { href: `#/projetos/${p.slug}`, titulo: p.titulo, de: 'Projetos prontos' });
  const fechado = await F.abrirDireto('projeto', p.slug, { pro: p.pro && !C.liberado('projeto', p.slug) });
  const m0 = p.midia.find((x) => x.tipo === 'video') || p.midia[0];
  const midia = m0?.tipo === 'video' ? video(m0) : img(m0?.src || p.capa, m0?.src_640 || p.capa_640, m0?.legenda || p.titulo, { eager: true });
  const galeria = p.midia.length > 1 ? `<div class="grade dois">${p.midia.slice(1).map((x) => `<figure style="margin:0"><div class="midia">${x.tipo === 'video' ? video(x) : img(x.src, x.src_640, x.legenda)}</div><figcaption class="legenda">${esc(x.legenda || '')}</figcaption></figure>`).join('')}</div>` : '';
  const dt = p.detalhes_tecnicos || {};
  const passos = `<ol class="passos">${p.passos.map((s) => `<li class="passo"><span class="passo-n">${s.n}</span><div class="passo-txt">
      <h3>${esc(s.titulo)}</h3>${F.cmd(s.acao)}${F.comoSaber(s.como_saber)}</div></li>`).join('')}</ol>
    ${F.deuCerto({ tipo: 'projeto', ref: p.slug, titulo: p.titulo })}`;
  const acaoLimao = fechado ? ''
    : `<button class="btn acao" data-copiar="#pp-${esc(p.slug)}">${ic('copy')}${esc(p.primeiro_passo.rotulo)}</button>`;
  return {
    titulo: p.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">${F.avisoLimite('projeto', p.slug, fechado)}
      ${F.capa({ voltarHTML: F.voltar('#/projetos', 'Projetos prontos'), titulo: p.titulo, objetivo: p.o_que_faz, midia,
        meta: [F.metaItem('gauge', p.nivel), C.feito('projeto', p.slug) ? F.metaItem('circle-check', 'Você já usou') : ''],
        acoes: `${acaoLimao}${p.acao.filter((a) => a.tipo === 'link' && !F.ehGithub(a)).map((a) => F.botaoAcao(a)).join('')}${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      ${m0?.legenda ? `<p class="legenda">${esc(m0.legenda)}</p>` : ''}
      <div class="indice-movel"></div>
      ${F.bloco('faz_por_voce', `<p>${esc(p.cenario)}</p>
        <p><b>Quem usa:</b> ${p.quem_usa.map(esc).join(', ')}.</p>
        <p><b>O que você ganha:</b> ${esc(p.ganho)}${p.negocio?.link ? ` <a href="${p.negocio.link}">Ver em Negócios com IA: ${esc(p.negocio.nome)}</a>` : ''}</p>${galeria}`, 'O que faz por você')}
      ${F.bloco('prompt_pronto', fechado ? F.porta(fechado) : `<p class="mudo">${esc(todos.como_usar)}</p>
        <div id="pp-wrap">${F.prompt({ grande: true, texto: p.primeiro_passo.prompt, resultado: p.primeiro_passo.resultado, rotulo: 'Prompt de instalação para o Claude Code, o Codex ou o Cursor' }).replace(/<pre id="[^"]+">/, `<pre id="pp-${esc(p.slug)}">`)}</div>`, 'Prompt de instalação')}
      ${F.resumo({ precisa: `<p>${esc(p.precisa)}</p>`, testes: p.primeiros_testes })}
      ${fechado ? '' : F.bloco('passo_a_passo', passos)}
      ${F.praticas(p.cuidados, 'Cuidados')}
      ${F.recolhe('Detalhes técnicos', `<dl class="precisa">
        ${[['Nome do repositório', dt.codinome], ['Autor', dt.autor], ['Licença', dt.licenca ? `${dt.licenca} (copyright do autor; mantenha o aviso de licença ao usar)` : ''], ['Stack', dt.stack], ['Linguagem', dt.linguagem], ['Atualizado', dt.atualizado]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
        ${dt.repositorio ? `<div><dt>GitHub</dt><dd><a href="${esc(dt.repositorio)}" target="_blank" rel="noopener">${esc(dt.repositorio)}</a></dd></div>` : ''}</dl>
        ${dt.clone ? F.cmd(dt.clone) : ''}`)}
      ${F.aviso()}
      ${F.linksFinais(p.acao.filter((a) => a.tipo === 'link' && F.ehGithub(a)))}
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}

// ---------- Guias ----------
export async function guias() {
  const g = await D.guias();
  const niveis = ['Aprendiz', 'Praticante', 'Profissional'].filter((x) => g.guias.some((y) => y.nivel === x));
  return {
    titulo: g.titulo,
    html: `<header class="cab"><h1>${esc(g.titulo)}</h1><p>${esc(g.linha)}</p></header>
      ${filtrosHTML('Filtrar por nível', niveis, (f) => (f === 'Todos' ? g.guias.length : g.guias.filter((x) => x.nivel === f).length))}
      <div class="grade">${g.guias.map((x) => `<div data-grupo="${esc(x.nivel)}">${F.card({
        href: `#/guias/${x.slug}`, capa: x.capa, capa640: x.capa_640, titulo: x.titulo, linha: x.ganho,
        meta: [F.metaItem('gauge', x.nivel)], pe: 'Abrir', feito: C.feito('guia', x.slug), salvar: { tipo: 'guia', ref: x.slug } })}</div>`).join('')}</div>${nada()}`,
    montar: (el) => ligarFiltros(el),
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
  const rel = await F.relacionados({ biblioteca: g.biblioteca, projetos: g.projetos });
  // Sem seção "Guias" (planta 1.4): o guia volta para a jornada que o mostra ou para a Biblioteca
  const pai = (await D.jornadas()).jornadas.find((j) => (j.guias || []).includes(g.slug) || j.ilhas.some((i) => i.antes?.href === `#/guias/${g.slug}`));
  const antes = (g.antes_de_comecar || []).map((a) => `${a.titulo ? `<h3>${esc(a.titulo)}</h3>` : ''}${F.mdTexto(a.md)}`).join('');
  const depois = (g.depois || []).map((a) => `${a.titulo ? `<h3>${esc(a.titulo)}</h3>` : ''}${F.mdTexto(a.md)}`).join('');
  return {
    titulo: g.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">${F.avisoLimite('guia', g.slug, fechado)}
      ${F.capa({ voltarHTML: pai ? F.voltar(`#/jornada/${pai.id}`, 'Jornada') : F.voltar('#/biblioteca', 'Biblioteca'), titulo: g.titulo, objetivo: g.objetivo, midia: img(g.capa, g.capa_640, g.titulo, { eager: true }),
        meta: [F.metaItem('gauge', g.nivel), C.feito('guia', g.slug) ? F.metaItem('circle-check', 'Concluído') : ''],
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
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}

// ---------- Biblioteca ----------
export async function biblioteca() {
  const b = await D.biblioteca();
  const cats = Object.keys(b.categorias);
  return {
    titulo: b.titulo,
    html: `<header class="cab"><h1>${esc(b.titulo)}</h1><p>${esc(b.linha.replace('{n}', b.itens.length))}</p></header>
      <label class="busca">${ic('search')}<span class="sr">Buscar</span><input type="search" id="busca" placeholder="Buscar pelo nome ou pelo que faz"></label>
      ${filtrosHTML('Categoria', cats, (f) => (f === 'Todos' ? b.itens.length : b.categorias[f] || 0))}
      <div class="grade">${b.itens.map((x) => `<div data-grupo="${esc(x.categoria)}">${F.card({
        href: x.href || `#/biblioteca/${x.slug}`, capa: x.midia, capa640: x.midia_640, titulo: x.nome_curto || x.nome, linha: x.o_que_e,
        meta: [F.metaItem('gauge', x.nivel), F.metaItem('layout-grid', x.categoria)], pe: 'Ver', salvar: { tipo: 'ferramenta', ref: x.slug } })}</div>`).join('')}</div>${nada()}`,
    montar: (el) => ligarFiltros(el),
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
    if (p.acao?.tipo === 'link') acao = `<a class="btn pequeno" href="${esc(p.acao.url)}" target="_blank" rel="noopener">${ic('external-link')}Abrir</a>`;
    if (p.acao?.tipo === 'copiar_prompt') acao = `<button class="btn pequeno" data-copiar="#${idp}">${ic('copy')}Copiar</button>`;
    return `<li class="passo"><span class="passo-n">${p.n}</span><div class="passo-txt"><h3>${esc(p.titulo)}</h3>${p.texto ? `<p>${F.mdl(p.texto)}</p>` : ''}
      ${acao ? `<div class="acoes">${acao}</div>` : ''}${F.comoSaber(p.como_saber)}</div></li>`;
  }).join('')}</ol>`;
  return {
    titulo: f.nome_curto || f.nome,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/biblioteca', 'Biblioteca'), titulo: f.nome_curto || f.nome, objetivo: f.o_que_e,
        midia: img(f.midia, f.midia_640, `Print de ${f.nome}`, { eager: true }),
        meta: [F.metaItem('gauge', f.nivel), F.metaItem('layout-grid', f.categoria)],
        acoes: `<button class="btn acao" data-copiar="#${idp}">${ic('copy')}Copiar</button>${botoes.filter((a) => !F.ehGithub(a)).map((a) => F.botaoAcao(a)).join('')}` })}
      <div class="indice-movel"></div>
      ${F.bloco('faz_por_voce', `<p><b>Como a comunidade usa:</b> ${esc(f.como_a_comunidade_usa)}</p>`, 'O que faz')}
      ${F.bloco('prompt_pronto', F.prompt({ grande: true, texto: f.prompt_primeiro_uso, resultado: 'Um resumo do que a ferramenta faz e do que você precisa, e a instalação passo a passo, parando antes de qualquer custo.' }).replace(/<pre id="[^"]+">/, `<pre id="${idp}">`), 'Prompt de primeiro uso')}
      ${F.bloco('passo_a_passo', passos)}
      ${F.bloco('precisa', `<dl class="precisa">${[['Licença', f.licenca], ['Uso comercial', f.uso_comercial === 'sim' ? 'Permitido pela licença' : f.uso_comercial === 'nao' ? 'Não permitido pela licença' : 'Confira a licença'], ['Linguagem', f.linguagem], ['Atualizado', f.ultima_atualizacao], ['No GitHub', f.estrelas ? `${n(f.estrelas)} estrelas` : '']].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`, 'Detalhes')}
      ${F.linksFinais(botoes.filter(F.ehGithub))}
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}
