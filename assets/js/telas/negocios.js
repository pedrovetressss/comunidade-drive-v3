// Negócios com IA: lista com filtro por tipo e a página de cada modelo; a faixa é o que o mercado cobra, com fonte e data.
import { esc, ic, img, v640, $$, cssDaTela } from '../ui.js?v=202612141400';
import * as D from '../dados.js?v=202612141400';
import * as F from './forbia.js?v=202612141400';
import { mapaEtapas, etapaFeita, ligarEtapas, navEtapas, listaEtapas, proximaEtapa, cardJornada, jornadasAgrupadas, jornadaDestaque } from './jornada.js?v=202612141400';
await cssDaTela(import.meta.url);

export async function lista() {
  // Projetos, Aprenda em 1 min, biblioteca e os cards das jornadas moram aqui, organizados como
  // seções (pedido do Pedro, 14/12). As seções são complemento: se um JSON delas falhar, a lista
  // de modelos abre mesmo assim, sem aquela seção
  const [r, pro, apr, bib, jor] = await Promise.all([D.negocios(), D.projetos().catch(() => null), D.aprenda().catch(() => null), D.biblioteca().catch(() => null), D.jornadas().catch(() => null)]);
  // Os cards das jornadas, nos mesmos grupos e na mesma ordem do mapa da Season
  const destaque = jor && jornadaDestaque(jor.jornadas);
  const jornadas = jor ? `<section class="secao jornadas-negocios" id="negocios-jornadas"><h2>Jornadas</h2>
      <p class="mudo">As jornadas completas, na mesma ordem do mapa da Season. Toque numa para ver as ilhas e as missões dela.</p>
      ${jornadasAgrupadas(jor.jornadas).map((g) => `<h3 class="grupo-jornadas">${esc(g.nome)}</h3>
        <div class="grade">${g.jornadas.map((x) => cardJornada(x, x === destaque ? (x.id === 'claude-do-zero' ? 'Primeiro passo' : 'Sua jornada') : '', 4)).join('')}</div>`).join('')}
    </section>` : '';
  const secoes = [
    pro && { id: 'negocios-projetos', href: '#/projetos', icone: 'package', titulo: pro.titulo, linha: pro.linha, meta: `${pro.itens.length} projetos prontos` },
    apr && { id: 'negocios-aprenda', href: '#/1-minuto', icone: 'timer', titulo: apr.titulo, linha: apr.frase, meta: `${apr.cards.length} cards rápidos` },
    bib && { id: 'negocios-biblioteca', href: '#/biblioteca', icone: 'library', titulo: bib.titulo, linha: bib.linha.replace('{n}', bib.itens.length), meta: `${bib.itens.length} ferramentas` },
  ].filter(Boolean);
  // Acesso rápido no topo (pedido do Pedro, 14/12): as opções atuais de Negócios à mão logo na
  // abertura, rolando até a seção na própria tela, sem mudar rota nenhuma. Só entra opção cuja
  // seção existe (se um JSON complementar falhar, o atalho dele some junto com a seção).
  const acessoRapido = [
    { ir: 'negocios-modelos', icone: 'briefcase', nome: 'Modelos' },
    jor && { ir: 'negocios-jornadas', icone: 'trophy', nome: 'Jornadas' },
    pro && { ir: 'negocios-projetos', icone: 'package', nome: pro.titulo },
    apr && { ir: 'negocios-aprenda', icone: 'timer', nome: apr.titulo },
    bib && { ir: 'negocios-biblioteca', icone: 'library', nome: bib.titulo },
  ].filter(Boolean);
  const contar = (id) => (id === 'todos' ? r.modelos.length : r.modelos.filter((m) => m.tipos.includes(id)).length);
  const modelos = [...r.modelos].sort((a, b) => a.ordem - b.ordem);
  return {
    titulo: r.titulo,
    html: `<header class="card largo explicacao"><div class="midia">${img(r.capa.src, r.capa.src_640, 'Negócios com IA', { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(r.titulo)}</h1><p class="subtitulo">${esc(r.intro)}</p></div></header>
      <nav class="acesso-rapido-negocios" aria-label="${esc(r.titulo)}">${acessoRapido.map((a) =>
        `<button type="button" data-ir="${a.ir}">${ic(a.icone)}<span>${esc(a.nome)}</span></button>`).join('')}</nav>
      <section id="negocios-modelos" aria-label="Modelos">
      <h2 class="titulo-secao-negocios">Modelos</h2>
      <div class="filtros" role="group" aria-label="Filtrar por tipo">${r.filtros.map((f, k) =>
        `<button type="button" class="filtro" data-filtro="${f.id}" aria-pressed="${k === 0}" ${contar(f.id) ? '' : 'disabled'}>${esc(f.nome)} <span class="fraco">${contar(f.id)}</span></button>`).join('')}</div>
      <div class="grade">${modelos.map((m) => `<div data-tipos="${m.tipos.join(' ')}">${F.card({
        href: `#/negocios/${m.id}`, capa: m.capa, capa640: v640(m.capa), titulo: m.nome, linha: m.linha, pe: 'Ver', salvar: { tipo: 'negocio', ref: m.id } })}</div>`).join('')}</div>
      </section>
      ${jornadas}
      ${secoes.length ? `<section class="secao secoes-negocios"><h2>Para pôr em prática</h2>
        <div class="grade">${secoes.map((s) => `<a class="card pad secao-negocio" id="${s.id}" href="${s.href}">
          <span class="secao-negocio-ic">${ic(s.icone, 'g')}</span>
          <span class="secao-negocio-txt"><b>${esc(s.titulo)}</b><small>${esc(s.linha)}</small>
          <span class="item-pe">${esc(s.meta)} ${ic('arrow-right', 'p')}</span></span></a>`).join('')}</div></section>` : ''}`,
    montar: (el) => {
      // Seção atual óbvia no acesso rápido: destaca o botão da seção que está na tela,
      // conferindo a posição ao rolar (sem sensor de animação, lição do Safari)
      const botoes = $$('[data-ir]', el);
      const marcarAtual = () => {
        if (!botoes[0]?.isConnected) { removeEventListener('scroll', marcarAtual); return; }
        let atual = botoes[0];
        for (const b of botoes) {
          const alvo = el.querySelector(`#${b.dataset.ir}`);
          if (alvo && alvo.getBoundingClientRect().top <= innerHeight * 0.4) atual = b;
        }
        botoes.forEach((b) => b === atual ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
      };
      addEventListener('scroll', marcarAtual, { passive: true });
      marcarAtual();
      el.addEventListener('click', (e) => {
      // Acesso rápido: rola até a seção na própria tela (âncora sem trocar o hash, para a
      // rota #/negocios continuar a mesma); com movimento reduzido, vai direto, sem animar
      const ir = e.target.closest('[data-ir]');
      if (ir) {
        const alvo = el.querySelector(`#${ir.dataset.ir}`);
        if (alvo) alvo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      const f = e.target.closest('[data-filtro]');
      if (!f) return;
      $$('[data-filtro]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
      $$('[data-tipos]', el).forEach((x) => { x.hidden = f.dataset.filtro !== 'todos' && !x.dataset.tipos.split(' ').includes(f.dataset.filtro); });
      });
    },
  };
}

// O negócio abre nas ilhas: as 4 etapas (o que precisa, o primeiro cliente, a mensagem e os cuidados) e a lista embaixo;
// "Para quem vender", "Quanto se cobra" e "Por que cresce" ficam dentro da ilha 1
const etapasDoNegocio = (m) => blocosDe(m).map((b) => ({ n: b.id, titulo: b.titulo, href: `#/negocios/${m.id}/${b.id}`,
  capa: `assets/midia/capas/ilhas/neg-${m.id}-${b.id}.webp` }));

export async function modelo(id) {
  const m = await D.modeloNegocio(id);
  if (!m) return null;
  const j = m.jornada && await D.jornada(m.jornada);
  const grupo = `negocio:${m.id}`, etapas = etapasDoNegocio(m), prox = proximaEtapa(grupo, etapas);
  const feitas = etapas.filter((x) => etapaFeita(grupo, x.n)).length;
  return {
    titulo: m.nome,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/negocios', 'Negócios com IA'), titulo: m.nome, objetivo: m.linha,
        meta: [F.metaItem('list-checks', `${etapas.length} etapas`), feitas ? F.metaItem('circle-check', `${feitas} de ${etapas.length} feitas`) : ''],
        acoes: `<a class="btn acao" href="${(prox || etapas[0]).href}">${feitas ? (prox ? 'Continuar' : 'Rever a etapa 1') : 'Começar'}${ic('arrow-right')}</a>${j ? `<a class="btn fantasma" href="#/jornada/${j.id}">${ic('map')}Ver a jornada</a>` : ''}${F.botaoCopiarLink()}` })}
      ${mapaEtapas(grupo, etapas, `As etapas de ${m.nome}`)}
      ${F.bloco('passo_a_passo', listaEtapas(grupo, etapas), 'As etapas')}
    </div></div>`,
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
    'o-que-precisa': () => `${F.bloco('quem', `<p>${esc(m.quem_paga)}</p>`, 'Para quem vender')}
      ${F.bloco('preco', `${m.faixa ? `<p class="faixa" style="font-size:1.125rem">${esc(m.faixa)}</p>` : ''}
        <ul class="fontes">${m.preco.map((f) => `<li>${esc(f.texto)}</li>`).join('')}</ul>`, 'Quanto se cobra')}
      ${F.bloco('cresce', `<p>${esc(m.por_que_cresce)}</p>`, 'Por que cresce em 2027')}
      <h2>O que você precisa</h2><ul>${m.o_que_precisa.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${projetos.length ? `<div class="grade" style="margin-top:16px">${projetos.map((p) => F.card({ href: `#/projetos/${p.slug}`, capa: p.capa, capa640: p.capa_640, titulo: p.titulo, linha: p.linha, pe: 'Ver', salvar: { tipo: 'projeto', ref: p.slug } })).join('')}</div>` : ''}`,
    'primeiro-cliente': () => `<ol class="passos-num">${m.primeiro_cliente.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`,
    prompt: () => F.prompt({ texto: m.prompt, resultado: 'A mensagem curta para mandar, pronta para ajustar os colchetes.', rotulo: 'Mensagem do primeiro contato, para a IA escrever' }),
    cuidados: () => `<ul>${m.cuidados.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`,
  }[b.id]();
  return {
    titulo: `${b.titulo} · ${m.nome}`,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar(mapa, `${m.nome} · etapa ${k + 1} de ${bs.length}`), titulo: b.titulo, objetivo: k ? '' : m.linha,
        meta: [etapaFeita(`negocio:${m.id}`, b.id) ? F.metaItem('circle-check', 'Etapa feita') : ''], acoes: F.botaoCopiarLink() })}
      ${F.bloco('etapa', corpo, '')}
      ${navEtapas({ grupo: `negocio:${m.id}`, n: b.id, mapa,
        ant: ant && { href: `${mapa}/${ant.id}`, rotulo: ant.titulo }, seg: seg && { href: `${mapa}/${seg.id}`, rotulo: seg.titulo } })}
    </div></div>`,
    montar: (el) => ligarEtapas(el),
  };
}
