// Negócios com IA: lista com filtro por tipo e a página de cada modelo; a faixa é o que o mercado cobra, com fonte e data.
import { esc, ic, img, v640, $$ } from '../ui.js?v=202612090437';
import * as D from '../dados.js?v=202612090437';
import * as F from './forbia.js?v=202612090437';
import { mapaEtapas, etapaFeita, ligarEtapas, navEtapas } from './jornada.js?v=202612090437';

export async function lista() {
  const r = await D.negocios();
  const contar = (id) => (id === 'todos' ? r.modelos.length : r.modelos.filter((m) => m.tipos.includes(id)).length);
  const modelos = [...r.modelos].sort((a, b) => a.ordem - b.ordem);
  return {
    titulo: r.titulo,
    html: `<header class="card largo" style="margin-bottom:24px"><div class="midia">${img(r.capa.src, r.capa.src_640, 'Negócios com IA', { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(r.titulo)}</h1><p class="subtitulo">${esc(r.intro)}</p></div></header>
      <div class="filtros" role="group" aria-label="Filtrar por tipo">${r.filtros.map((f, k) =>
        `<button type="button" class="filtro" data-filtro="${f.id}" aria-pressed="${k === 0}" ${contar(f.id) ? '' : 'disabled'}>${esc(f.nome)} <span class="fraco">${contar(f.id)}</span></button>`).join('')}</div>
      <div class="grade">${modelos.map((m) => `<div data-tipos="${m.tipos.join(' ')}">${F.card({
        href: `#/negocios/${m.id}`, capa: m.capa, capa640: v640(m.capa), titulo: m.nome, linha: m.linha, pe: 'Ver', salvar: { tipo: 'negocio', ref: m.id } })}</div>`).join('')}</div>`,
    montar: (el) => el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-filtro]');
      if (!f) return;
      $$('[data-filtro]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
      $$('[data-tipos]', el).forEach((x) => { x.hidden = f.dataset.filtro !== 'todos' && !x.dataset.tipos.split(' ').includes(f.dataset.filtro); });
    }),
  };
}

export async function modelo(id) {
  const [r, m, pro] = await Promise.all([D.negocios(), D.modeloNegocio(id), D.projetos()]);
  if (!m) return null;
  const j = m.jornada && await D.jornada(m.jornada);
  const projetos = m.projetos.map((s) => pro.itens.find((x) => x.slug === s)).filter(Boolean);
  const fonte = (f) => `<li>${esc(f.texto)}</li>`;
  return {
    titulo: m.nome,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/negocios', 'Negócios com IA'), titulo: m.nome, objetivo: m.linha, midia: img(m.capa, v640(m.capa), m.nome, { eager: true }),
        acoes: j ? `<a class="btn acao" href="#/jornada/${j.id}">${ic('map')}Ver a jornada</a>${F.botaoCopiarLink()}` : F.botaoCopiarLink() })}
      <div class="indice-movel"></div>
      ${F.bloco('quem', `<p>${esc(m.quem_paga)}</p>`, 'Para quem vender')}
      ${F.bloco('preco', `${m.faixa ? `<p class="faixa" style="font-size:1.125rem">${esc(m.faixa)}</p>` : ''}
        <ul class="fontes">${m.preco.map(fonte).join('')}</ul>`, 'Quanto se cobra')}
      ${F.bloco('cresce', `<p>${esc(m.por_que_cresce)}</p>`, 'Por que cresce em 2027')}
      ${F.bloco('etapas', mapaEtapas(`negocio:${m.id}`, blocosDe(m).map((b, k) => ({ n: b.id, titulo: b.titulo, href: `#/negocios/${m.id}/${b.id}`,
        capa: `assets/midia/capas/ilhas/neg-${m.id}-${b.id}.webp` })), `As etapas de ${m.nome}`), 'Do zero ao primeiro cliente')}
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}

// As 4 etapas do negócio, cada uma vira uma ilha: o que precisa, o primeiro cliente, a mensagem e os cuidados
function blocosDe(m) {
  return [
    { id: 'o-que-precisa', titulo: 'O que você precisa' },
    { id: 'primeiro-cliente', titulo: 'O primeiro cliente, em passos' },
    m.prompt && { id: 'prompt', titulo: 'A mensagem do primeiro contato' },
    m.cuidados?.length && { id: 'cuidados', titulo: 'Cuidados' },
  ].filter(Boolean);
}

export async function etapa(id, bloco) {
  const [m, pro] = await Promise.all([D.modeloNegocio(id), D.projetos()]);
  if (!m) return null;
  const bs = blocosDe(m), k = bs.findIndex((b) => b.id === bloco);
  if (k < 0) return null;
  const b = bs[k], ant = bs[k - 1], seg = bs[k + 1], mapa = `#/negocios/${m.id}`;
  const projetos = m.projetos.map((s) => pro.itens.find((x) => x.slug === s)).filter(Boolean);
  const corpo = {
    'o-que-precisa': () => `<ul>${m.o_que_precisa.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${projetos.length ? `<div class="grade" style="margin-top:16px">${projetos.map((p) => F.card({ href: `#/projetos/${p.slug}`, capa: p.capa, capa640: p.capa_640, titulo: p.titulo, linha: p.linha, pe: 'Ver', salvar: { tipo: 'projeto', ref: p.slug } })).join('')}</div>` : ''}`,
    'primeiro-cliente': () => `<ol class="passos-num">${m.primeiro_cliente.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`,
    prompt: () => F.prompt({ texto: m.prompt, resultado: 'A mensagem curta para mandar, pronta para ajustar os colchetes.', rotulo: 'Mensagem do primeiro contato, para a IA escrever' }),
    cuidados: () => `<ul>${m.cuidados.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`,
  }[b.id]();
  return {
    titulo: `${b.titulo} · ${m.nome}`,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar(mapa, `${m.nome} · etapa ${k + 1} de ${bs.length}`), titulo: b.titulo, objetivo: '',
        meta: [etapaFeita(`negocio:${m.id}`, b.id) ? F.metaItem('circle-check', 'Etapa feita') : ''], acoes: F.botaoCopiarLink() })}
      ${F.bloco('etapa', corpo, '')}
      ${navEtapas({ grupo: `negocio:${m.id}`, n: b.id, mapa,
        ant: ant && { href: `${mapa}/${ant.id}`, rotulo: ant.titulo }, seg: seg && { href: `${mapa}/${seg.id}`, rotulo: seg.titulo } })}
    </div></div>`,
    montar: (el) => ligarEtapas(el),
  };
}
