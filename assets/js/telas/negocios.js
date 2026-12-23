// Negócios com IA: lista com filtro por tipo e a página de cada modelo; a faixa é o que o mercado cobra, com fonte e data.
import { esc, ic, img, v640, cssDaTela } from '../ui.js?v=202612233200';
import * as D from '../dados.js?v=202612233200';
import * as C from '../conta.js?v=202612233200';
import * as F from './forbia.js?v=202612233200';
import { mapaEtapas, etapaFeita, ligarEtapas, navEtapas, listaEtapas, proximaEtapa } from './jornada.js?v=202612233200';
import { abasNegocios } from './abas-negocios.js?v=202612233200';
import { filtrosHTML, ligarLista, nadaHTML, paginasHTML } from './lista.js?v=202612233200';
import { fluxoGrupo4HTML, montarGrupo4 } from './grupo4.js?v=202612233200';
await cssDaTela(import.meta.url);

export async function lista() {
  // Primeira aba da área Negócios: só Negócios com IA — explicação e os modelos organizados
  // igual às categorias da Biblioteca: lista de escolha "Categoria", grade paginada (12) e o
  // mesmo card, com o tipo no lugar da categoria. Sem barra de busca aqui (pedido do Pedro);
  // a busca continua na Biblioteca. Projetos, Aprenda em 1 min e biblioteca nas abas próprias; Jornada vive no menu próprio.
  const r = await D.negocios();
  const nomeTipo = Object.fromEntries(r.filtros.map((f) => [f.id, f.nome]));
  const tipos = r.filtros.filter((f) => f.id !== 'todos');
  const contar = (nome) => (nome === 'Todos' ? r.modelos.length
    : r.modelos.filter((m) => m.tipos.some((t) => nomeTipo[t] === nome)).length);
  const modelos = [...r.modelos].sort((a, b) => a.ordem - b.ordem);
  const cards = modelos.map((m) => ({
    grupo: m.tipos.map((t) => nomeTipo[t]).join('|'),
    texto: '',
    html: `<div data-grupo="${esc(m.tipos.map((t) => nomeTipo[t]).join('|'))}">${F.card({
      href: `#/negocios/${m.id}`, capa: m.capa, capa640: v640(m.capa), titulo: m.nome, linha: m.linha,
      meta: [m.presente ? F.metaItem('gift', 'Presente do baú') : '', m.faixa ? F.metaItem('wallet', m.faixa) : '', F.metaItem('layout-grid', m.tipos.map((t) => nomeTipo[t]).join(' · '))], pe: 'Ver', salvar: { tipo: 'negocio', ref: m.id } })}</div>`,
  }));
  return {
    titulo: r.titulo,
    html: `${abasNegocios('negocios')}
      <header class="card largo explicacao"><div class="midia">${img(r.capa.src, r.capa.src_640, 'Negócios com IA', { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(r.titulo)}</h1><p class="subtitulo">${esc(r.intro)}</p></div></header>
      <section aria-label="Modelos">
      <div class="cab-linha">${filtrosHTML('Categoria', tipos.map((f) => f.nome), contar, { sempreLista: true })}</div>
      <div class="grade"></div>${nadaHTML()}
      ${paginasHTML()}
      </section>`,
    montar: (el) => ligarLista(el, { porPagina: 12, lista: cards }),
  };
}

// O negócio abre nas ilhas: as 4 etapas (o que precisa, o primeiro cliente, a mensagem e os cuidados) e a lista embaixo;
// "Para quem vender", "Quanto se cobra" e "Por que cresce" ficam dentro da ilha 1
const etapasDoNegocio = (m) => blocosDe(m).map((b) => ({ n: b.id, titulo: b.titulo, href: `#/negocios/${m.id}/${b.id}`,
  capa: `assets/midia/capas/ilhas/neg-${m.id}-${b.id}.webp` }));

export async function modelo(id) {
  const vitrine = await D.modeloNegocio(id);
  if (!vitrine) return null;
  const r = await C.conteudoFechado('negocio', vitrine.id);
  const m = { ...vitrine, ...(r?.permitido ? (r.conteudo || {}) : {}) };
  const servidor4 = r?.permitido && (m.primeiro_cliente || m.prompt)
    ? { passos: m.primeiro_cliente || [], mensagem: m.prompt || '', cuidados: Array.isArray(m.cuidados) ? m.cuidados : [m.cuidados].filter(Boolean) }
    : null;
  const j = m.jornada && await D.jornada(m.jornada);
  const grupo = `negocio:${m.id}`, etapas = etapasDoNegocio(m), prox = proximaEtapa(grupo, etapas);
  const feitas = etapas.filter((x) => etapaFeita(grupo, x.n)).length;
  return {
    titulo: m.nome,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/negocios', 'Negócios com IA'), titulo: m.nome, objetivo: m.linha,
        meta: [F.metaItem('list-checks', `${etapas.length} etapas`), feitas ? F.metaItem('circle-check', `${feitas} de ${etapas.length} feitas`) : ''],
        acoes: `<a class="btn acao" href="${(prox || etapas[0]).href}">${feitas ? (prox ? 'Continuar' : 'Rever a etapa 1') : 'Começar'}${ic('arrow-right')}</a>${j ? `<a class="btn fantasma" href="#/jornada/${j.id}">${ic('map')}Ver a jornada</a>` : ''}${F.botaoCopiarLink()}` })}
      ${fluxoGrupo4HTML('negocio', m.id)}
      ${F.bloco('quem', `<p>${esc(m.quem_paga)}</p>${m.faixa ? `<p class="faixa">${esc(m.faixa)}</p>` : ''}<p class="mudo">${esc(m.por_que_cresce || '')}</p>`, 'Para quem vender')}
      ${mapaEtapas(grupo, etapas, `As etapas de ${m.nome}`)}
      ${F.bloco('passo_a_passo', listaEtapas(grupo, etapas), 'As etapas de execução (Pro ou bônus)')}
    </div></div>`,
    montar: (el, sinal) => montarGrupo4(el, 'negocio', m.id, m.faixa ? `Quanto se cobra: ${m.faixa}. Faixa do mercado no dado, não promessa.` : 'Sem faixa em reais com fonte confiável: o preço nasce do piloto medido.', servidor4, sinal),
  };
}

// As 4 etapas do negócio, cada uma vira uma ilha: o que precisa, o primeiro cliente, a mensagem e os cuidados
function blocosDe(m) {
  return [
    { id: 'o-que-precisa', titulo: 'O que você precisa' },
    { id: 'primeiro-cliente', titulo: 'O primeiro cliente, em passos' },
    { id: 'prompt', titulo: 'A mensagem do primeiro contato' },
    { id: 'cuidados', titulo: 'Cuidados' },
  ];
}

export async function etapa(id, bloco) {
  const [vitrine, pro] = await Promise.all([D.modeloNegocio(id), D.projetos()]);
  if (!vitrine) return null;
  const bs = blocosDe(vitrine), k = bs.findIndex((b) => b.id === bloco);
  if (k < 0) return null;
  const b = bs[k], ant = bs[k - 1], seg = bs[k + 1], mapa = `#/negocios/${vitrine.id}`;
  // Execução só do servidor: sem permissão, a etapa mostra a vitrine e a porta.
  const r = await C.conteudoFechado('negocio', vitrine.id);
  const m = { ...vitrine, ...(r?.permitido ? (r.conteudo || {}) : {}) };
  const fechado = r?.permitido ? '' : (r?.motivo === 'erro' ? 'erro' : 'pro');
  const projetos = (m.projetos || []).map((s) => pro.itens.find((x) => x.slug === s)).filter(Boolean);
  const corpo = {
    'o-que-precisa': () => `${F.bloco('quem', `<p>${esc(m.quem_paga)}</p>`, 'Para quem vender')}
      ${F.bloco('preco', `${m.faixa ? `<p class="faixa" style="font-size:1.125rem">${esc(m.faixa)}</p>` : ''}
        ${(m.preco || []).length ? `<ul class="fontes">${m.preco.map((f) => `<li>${esc(f.texto)}</li>`).join('')}</ul>` : ''}`, 'Quanto se cobra')}
      ${F.bloco('cresce', `<p>${esc(m.por_que_cresce)}</p>`, 'Por que cresce em 2027')}
      ${(m.o_que_precisa || []).length ? `<h2>O que você precisa</h2><ul>${m.o_que_precisa.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${projetos.length ? `<div class="grade" style="margin-top:16px">${projetos.map((p) => F.card({ href: `#/projetos/${p.slug}`, capa: p.capa, capa640: p.capa_640, titulo: p.titulo, linha: p.linha, pe: 'Ver', salvar: { tipo: 'projeto', ref: p.slug } })).join('')}</div>` : ''}`,
    'primeiro-cliente': () => `<ol class="passos-num">${(m.primeiro_cliente || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`,
    prompt: () => F.prompt({ texto: m.prompt || '', resultado: 'A mensagem curta para mandar, pronta para ajustar os colchetes.', rotulo: 'Mensagem do primeiro contato, para a IA escrever' }),
    cuidados: () => `<ul>${(m.cuidados || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`,
  }[b.id]();
  return {
    titulo: `${b.titulo} · ${m.nome}`,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar(mapa, `${m.nome} · etapa ${k + 1} de ${bs.length}`), titulo: b.titulo, objetivo: k ? '' : m.linha,
        meta: [etapaFeita(`negocio:${m.id}`, b.id) ? F.metaItem('circle-check', 'Etapa feita') : ''], acoes: F.botaoCopiarLink() })}
      ${fechado && b.id !== 'o-que-precisa' ? F.porta(fechado) : F.bloco('etapa', corpo, '')}
      ${fechado && b.id === 'o-que-precisa' ? F.porta(fechado) : ''}
      ${navEtapas({ grupo: `negocio:${m.id}`, n: b.id, mapa,
        ant: ant && { href: `${mapa}/${ant.id}`, rotulo: ant.titulo }, seg: seg && { href: `${mapa}/${seg.id}`, rotulo: seg.titulo } })}
    </div></div>`,
    montar: (el, sinal) => ligarEtapas(el, sinal),
  };
}
