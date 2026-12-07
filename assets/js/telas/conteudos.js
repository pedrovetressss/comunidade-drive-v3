// Projetos prontos, Guias e Biblioteca: listas e páginas (ARQUITETURA 3.7, 3.8 e 3.14).
import { esc, ic, img, video, v640, $, $$, plural } from '../ui.js';
import * as C from '../conta.js';
import * as D from '../dados.js';
import * as F from './forbia.js';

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
      <p class="card pad mudo" style="margin-bottom:20px">${ic('info', 'p')} ${esc(p.como_usar)}</p>
      ${filtrosHTML('Filtrar por nível', niveisP, (f) => (f === 'Todos' ? p.itens.length : p.itens.filter((x) => x.nivel === f).length))}
      <div class="grade">${p.itens.map((x) => `<div data-grupo="${esc(x.nivel)}">${F.card({
        href: `#/projetos/${x.slug}`, capa: x.capa, capa640: x.capa_640, titulo: x.titulo, linha: x.o_que_faz,
        meta: [F.metaItem('clock', x.tempo), F.metaItem('gauge', x.nivel)], pe: 'Ver o projeto', feito: C.feito('projeto', x.slug) })}</div>`).join('')}</div>${nada()}`,
    montar: (el) => ligarFiltros(el),
  };
}

export async function projeto(slug) {
  const [p, todos] = await Promise.all([D.projeto(slug), D.projetos()]);
  if (!p) return null;
  C.lembrar('ultimo', { href: `#/projetos/${p.slug}`, titulo: p.titulo, mapa: 'Projetos prontos' });
  const fechado = F.precisaAbrir('projeto', p.slug);
  const m0 = p.midia.find((x) => x.tipo === 'video') || p.midia[0];
  const midia = m0?.tipo === 'video' ? video(m0) : img(m0?.src || p.capa, m0?.src_640 || p.capa_640, m0?.legenda || p.titulo, { eager: true });
  const galeria = p.midia.length > 1 ? `<div class="grade dois">${p.midia.slice(1).map((x) => `<figure style="margin:0"><div class="midia">${x.tipo === 'video' ? video(x) : img(x.src, x.src_640, x.legenda)}</div><figcaption class="legenda">${esc(x.legenda || '')}</figcaption></figure>`).join('')}</div>` : '';
  const dt = p.detalhes_tecnicos || {};
  const passos = `<ol class="passos">${p.passos.map((s) => `<li class="passo"><span class="passo-n">${s.n}</span><div class="passo-txt">
      <h3>${esc(s.titulo)}</h3>${F.cmd(s.acao)}${F.comoSaber(s.como_saber)}</div></li>`).join('')}</ol>
    ${F.deuCerto({ tipo: 'projeto', ref: p.slug, titulo: p.titulo })}`;
  const acaoLimao = fechado
    ? `<button class="btn acao" data-abrir-tipo="projeto" data-abrir-ref="${esc(p.slug)}">${ic('lock-open')}Abrir o passo a passo · usa 1 de ${C.E.acessos.limite || 3} de hoje</button>`
    : `<button class="btn acao" data-copiar="#pp-${esc(p.slug)}">${ic('copy')}${esc(p.primeiro_passo.rotulo)}</button>`;
  return {
    titulo: p.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/projetos', 'Projetos prontos'), titulo: p.titulo, objetivo: p.o_que_faz, midia,
        meta: [F.metaItem('clock', p.tempo), F.metaItem('gauge', p.nivel), C.feito('projeto', p.slug) ? F.metaItem('circle-check', 'Você já usou') : ''],
        acoes: `${acaoLimao}${p.acao.filter((a) => a.tipo === 'link').map((a) => F.botaoAcao(a)).join('')}${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      ${m0?.legenda ? `<p class="legenda">${esc(m0.legenda)}</p>` : ''}
      <div class="indice-movel"></div>
      ${F.bloco('faz_por_voce', `<p>${esc(p.cenario)}</p>
        <p><b>Quem usa:</b> ${p.quem_usa.map(esc).join(', ')}.</p>
        <p><b>O que você ganha:</b> ${esc(p.ganho)}${p.renda?.link ? ` <a href="${p.renda.link}">Ver em Renda com IA: ${esc(p.renda.nome)}</a>` : ''}</p>${galeria}`, 'O que faz por você')}
      ${F.bloco('prompt_pronto', fechado ? F.porta('projeto', p.slug) : `<p class="mudo">${esc(todos.como_usar)}</p>
        <div id="pp-wrap">${F.prompt({ texto: p.primeiro_passo.prompt, resultado: p.primeiro_passo.resultado, rotulo: 'Prompt de instalação para o Claude Code, o Codex ou o Cursor' }).replace(/<pre id="[^"]+">/, `<pre id="pp-${esc(p.slug)}">`)}</div>`, 'Prompt de instalação')}
      ${F.bloco('precisa', F.trio({ precisa: `<p>${esc(p.precisa)}</p>`, testes: p.primeiros_testes }), 'O que você precisa')}
      ${fechado ? '' : F.bloco('passo_a_passo', passos)}
      ${p.cuidados?.length ? F.bloco('boas_praticas', `<ul>${p.cuidados.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}
      ${fechado ? '' : F.bloco('entrega', await F.formEntrega({ refTipo: 'projeto', ref: p.slug, pedido: 'Usou este projeto? Registre o que você pôs para rodar: conta para o seu nível.', tipo: 'roda_sozinho' }), 'Usei isso')}
      ${F.recolhe('Detalhes técnicos', `<dl class="precisa">
        ${[['Nome do repositório', dt.codinome], ['Autor', dt.autor], ['Licença', dt.licenca ? `${dt.licenca} (copyright do autor; mantenha o aviso de licença ao usar)` : ''], ['Stack', dt.stack], ['Linguagem', dt.linguagem], ['Atualizado', dt.atualizado]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}
        ${dt.repositorio ? `<div><dt>GitHub</dt><dd><a href="${esc(dt.repositorio)}" target="_blank" rel="noopener">${esc(dt.repositorio)}</a></dd></div>` : ''}</dl>
        ${dt.clone ? F.cmd(dt.clone) : ''}`)}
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
        meta: [F.metaItem('clock', x.tempo), F.metaItem('gauge', x.nivel)], pe: 'Abrir o guia', feito: C.feito('guia', x.slug) })}</div>`).join('')}</div>${nada()}`,
    montar: (el) => ligarFiltros(el),
  };
}

export async function guia(slug) {
  const g = await D.guia(slug);
  if (!g) return null;
  C.lembrar('ultimo', { href: `#/guias/${g.slug}`, titulo: g.titulo, mapa: 'Guias' });
  const s = new Set(g.secoes);
  const fechado = F.precisaAbrir('guia', g.slug);
  const passoPP = g.prompt_pronto && g.passos.find((p) => p.n === g.prompt_pronto.passo);
  const pp = passoPP?.prompts?.[0]?.texto;
  const passos = `<ol class="passos">${g.passos.map((p) => `<li class="passo"><span class="passo-n">${p.n}</span><div class="passo-txt">
      <h3>${esc(p.titulo)}</h3><div class="texto-md">${F.mdTexto(p.texto)}</div>
      ${(p.prompts || []).map((x) => (s.has('prompt_pronto') && pp && p.n === g.prompt_pronto?.passo && x === p.prompts[0] ? F.promptRef(x.texto) : F.prompt({ texto: x.texto, rotulo: x.titulo || undefined }))).join('')}
      ${F.comoSaber(p.como_saber)}</div></li>`).join('')}</ol>
    ${F.deuCerto({ tipo: 'guia', ref: g.slug, titulo: g.titulo })}`;
  const rel = await F.relacionados({ biblioteca: g.biblioteca, projetos: g.projetos });
  const antes = (g.antes_de_comecar || []).map((a) => `${a.titulo ? `<h3>${esc(a.titulo)}</h3>` : ''}${F.mdTexto(a.md)}`).join('');
  const depois = (g.depois || []).map((a) => `${a.titulo ? `<h3>${esc(a.titulo)}</h3>` : ''}${F.mdTexto(a.md)}`).join('');
  return {
    titulo: g.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/guias', 'Guias'), titulo: g.titulo, objetivo: g.objetivo, midia: img(g.capa, g.capa_640, g.titulo, { eager: true }),
        meta: [F.metaItem('clock', g.tempo), F.metaItem('gauge', g.nivel), C.feito('guia', g.slug) ? F.metaItem('circle-check', 'Concluído') : ''],
        acoes: `${pp && !fechado ? `<button class="btn" data-copiar="${esc(pp)}">${ic('copy')}${esc(g.acao?.rotulo || 'Copiar o prompt')}</button>` : ''}${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      ${g.primeiro_resultado ? `<p class="card pad" style="margin-top:16px">${ic('flag', 'p')} <b>Primeiro resultado:</b> ${esc(g.primeiro_resultado)}</p>` : ''}
      <div class="indice-movel"></div>
      ${s.has('demo') && g.demo?.length ? F.bloco('demo', F.demo(g.demo)) : ''}
      ${s.has('prompt_pronto') && pp && !fechado ? F.bloco('prompt_pronto', F.prompt({ texto: pp, resultado: g.prompt_pronto.resultado_esperado })) : ''}
      ${F.bloco('faz_por_voce', F.trio({ faz: g.faz_por_voce, naoFaz: g.nao_faz, precisa: F.precisaDL(g.precisa), testes: g.primeiros_testes }))}
      ${antes ? F.recolhe('Entenda em 1 min', antes) : ''}
      ${F.bloco('passo_a_passo', fechado ? F.porta('guia', g.slug) : passos)}
      ${s.has('resultado_esperado') && g.resultado_esperado ? F.bloco('resultado_esperado', `<p>${F.mdl(g.resultado_esperado)}</p>`) : ''}
      ${g.boas_praticas_md ? F.bloco('boas_praticas', `<div class="texto-md">${F.mdTexto(g.boas_praticas_md)}</div>`, g.boas_praticas_titulo || 'Cuidados') : ''}
      ${fechado ? '' : F.bloco('entrega', await F.formEntrega({ refTipo: 'guia', ref: g.slug, pedido: 'Usou este guia? Registre o que você fez: conta para o seu nível.' }), 'Usei isso')}
      ${depois || rel ? F.recolhe('Para ir além', `${depois}${rel}`) : ''}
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
    html: `<header class="cab"><h1>${esc(b.titulo)}</h1><p>${esc(b.linha)} ${plural(b.itens.length, 'ferramenta', 'ferramentas')}.</p></header>
      <label class="busca">${ic('search')}<span class="sr">Buscar</span><input type="search" id="busca" placeholder="Buscar pelo nome ou pelo que faz"></label>
      ${filtrosHTML('Categoria', cats, (f) => (f === 'Todos' ? b.itens.length : b.categorias[f] || 0))}
      <div class="grade">${b.itens.map((x) => `<div data-grupo="${esc(x.categoria)}">${F.card({
        href: `#/biblioteca/${x.slug}`, capa: x.midia, capa640: x.midia_640, titulo: x.nome_curto || x.nome, linha: x.o_que_e,
        meta: [F.metaItem('gauge', x.nivel), F.metaItem('layout-grid', x.categoria)], pe: 'Ver a ferramenta' })}</div>`).join('')}</div>${nada()}`,
    montar: (el) => ligarFiltros(el),
  };
}

export async function ferramenta(slug) {
  const b = await D.biblioteca();
  const f = b.itens.find((x) => x.slug === slug);
  if (!f) return null;
  const idp = `pu-${f.slug}`;
  const passos = `<ol class="passos">${f.passos.map((p) => {
    let acao = '';
    if (p.acao?.tipo === 'link') acao = `<a class="btn pequeno" href="${esc(p.acao.url)}" target="_blank" rel="noopener">${ic('external-link')}Abrir</a>`;
    if (p.acao?.tipo === 'copiar_prompt') acao = `<button class="btn pequeno" data-copiar="#${idp}">${ic('copy')}Copiar o prompt</button>`;
    return `<li class="passo"><span class="passo-n">${p.n}</span><div class="passo-txt"><h3>${esc(p.titulo)}</h3>${p.texto ? `<p>${F.mdl(p.texto)}</p>` : ''}
      ${acao ? `<div class="acoes">${acao}</div>` : ''}${F.comoSaber(p.como_saber)}</div></li>`;
  }).join('')}</ol>`;
  return {
    titulo: f.nome_curto || f.nome,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/biblioteca', 'Biblioteca'), titulo: f.nome_curto || f.nome, objetivo: f.o_que_e,
        midia: img(f.midia, f.midia_640, `Print de ${f.nome}`, { eager: true }),
        meta: [F.metaItem('gauge', f.nivel), F.metaItem('layout-grid', f.categoria)],
        acoes: `<button class="btn acao" data-copiar="#${idp}">${ic('copy')}Copiar o prompt de primeiro uso</button>${F.botaoAcao(f.acao)}${f.acao_2?.url && f.acao_2.url !== f.acao?.url ? F.botaoAcao(f.acao_2, 'btn fantasma') : ''}` })}
      <div class="indice-movel"></div>
      ${F.bloco('faz_por_voce', `<p>${esc(f.o_que_e)}</p><p><b>Como a comunidade usa:</b> ${esc(f.como_a_comunidade_usa)}</p>`, 'O que faz')}
      ${F.bloco('prompt_pronto', F.prompt({ texto: f.prompt_primeiro_uso, resultado: 'Um resumo do que a ferramenta faz e do que você precisa, e a instalação passo a passo, parando antes de qualquer custo.' }).replace(/<pre id="[^"]+">/, `<pre id="${idp}">`), 'Prompt de primeiro uso')}
      ${F.bloco('passo_a_passo', passos)}
      ${F.bloco('precisa', `<dl class="precisa">${[['Licença', f.licenca], ['Uso comercial', f.uso_comercial === 'sim' ? 'Permitido pela licença' : f.uso_comercial === 'nao' ? 'Não permitido pela licença' : 'Confira a licença'], ['Linguagem', f.linguagem], ['Atualizado', f.ultima_atualizacao], ['No GitHub', f.estrelas ? `${n(f.estrelas)} estrelas` : '']].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`, 'Detalhes')}
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}
