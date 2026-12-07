// Renda com IA (ARQUITETURA 3.6 e 3.14): lista com filtro por tipo e a página de cada modelo.
// Sem promessa de renda: a faixa é o que o mercado cobra, com fonte e data na página do modelo.
import { esc, ic, img, v640, $$ } from '../ui.js?v=202612070603';
import * as D from '../dados.js?v=202612070603';
import * as F from './forbia.js?v=202612070603';

export async function lista() {
  const r = await D.renda();
  const contar = (id) => (id === 'todos' ? r.modelos.length : r.modelos.filter((m) => m.tipos.includes(id)).length);
  const modelos = [...r.modelos].sort((a, b) => a.ordem - b.ordem);
  return {
    titulo: r.titulo,
    html: `<header class="card largo" style="margin-bottom:24px"><div class="midia">${img(r.capa.src, r.capa.src_640, 'Renda com IA', { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(r.titulo)}</h1><p style="font-size:1.0625rem">${esc(r.intro)}</p></div></header>
      <div class="filtros" role="group" aria-label="Filtrar por tipo">${r.filtros.map((f, k) =>
        `<button type="button" class="filtro" data-filtro="${f.id}" aria-pressed="${k === 0}" ${contar(f.id) ? '' : 'disabled'}>${esc(f.nome)} <span class="fraco">${contar(f.id)}</span></button>`).join('')}</div>
      <div class="grade">${modelos.map((m) => `<a class="card item" href="#/renda/${m.id}" data-tipos="${m.tipos.join(' ')}">
        <div class="midia">${img(m.capa, v640(m.capa), '')}</div>
        <div class="item-corpo"><h3>${esc(m.nome)}</h3><p><b>Quem paga:</b> ${esc(m.quem_paga)}</p>
          ${m.faixa ? `<span class="faixa">${esc(m.faixa)}</span>` : '<span class="fraco">Sem faixa em reais com fonte confiável ainda</span>'}
          <p class="fraco" style="-webkit-line-clamp:3">${ic('trending-up', 'p')} ${esc(m.por_que_cresce)}</p>
          <div class="item-pe"><span>Ver o modelo</span>${ic('arrow-right', 'p')}</div></div></a>`).join('')}</div>`,
    montar: (el) => el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-filtro]');
      if (!f) return;
      $$('[data-filtro]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
      $$('[data-tipos]', el).forEach((x) => { x.hidden = f.dataset.filtro !== 'todos' && !x.dataset.tipos.split(' ').includes(f.dataset.filtro); });
    }),
  };
}

export async function modelo(id) {
  const [r, m, mapas, pro] = await Promise.all([D.renda(), D.modeloRenda(id), D.mapas(), D.projetos()]);
  if (!m) return null;
  const mp = mapas.mapas.find((x) => x.id === m.mapa);
  const hrefMapa = mp?.curso ? '#/engenharia' : `#/mapas/${m.mapa}`;
  const projetos = m.projetos.map((s) => pro.itens.find((x) => x.slug === s)).filter(Boolean);
  const fonte = (f) => `<li>${esc(f.texto)}${f.fonte ? ` <span class="fraco">Fonte: ${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.fonte)}</a>` : esc(f.fonte)}, ${esc(f.data)}.</span>` : ''}</li>`;
  return {
    titulo: m.nome,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/renda', 'Renda com IA'), titulo: m.nome, objetivo: m.linha, midia: img(m.capa, v640(m.capa), m.nome, { eager: true }),
        acoes: mp ? `<a class="btn acao" href="${hrefMapa}">${ic('map')}Abrir o mapa deste modelo</a>${F.botaoCopiarLink()}` : F.botaoCopiarLink() })}
      <div class="indice-movel"></div>
      ${F.bloco('quem', `<p>${esc(m.quem_paga)}</p>`, 'Quem paga')}
      ${F.bloco('preco', `${m.faixa ? `<p class="faixa" style="font-size:1.125rem">${esc(m.faixa)}</p>` : ''}
        <ul class="fontes">${m.preco.map(fonte).join('')}</ul><p class="fraco">${esc(r.acesso_fontes)} É o que o mercado cobra hoje, não uma promessa de quanto você vai ganhar.</p>`, 'Quanto se cobra')}
      ${F.bloco('cresce', `<p>${esc(m.por_que_cresce)}</p>${m.fonte_crescimento?.length ? `<ul class="fontes">${m.fonte_crescimento.map((f) => `<li class="fraco">${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.texto)}</a>` : esc(f.texto)}${f.data ? `, ${esc(f.data)}` : ''}</li>`).join('')}</ul>` : ''}`, 'Por que cresce em 2027')}
      ${F.bloco('precisa', `<ul>${m.o_que_precisa.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${projetos.length ? `<div class="grade" style="margin-top:16px">${projetos.map((p) => F.card({ href: `#/projetos/${p.slug}`, capa: p.capa, capa640: p.capa_640, titulo: p.titulo, linha: p.o_que_faz, pe: 'Ver o projeto' })).join('')}</div>` : ''}`, 'O que você precisa')}
      ${F.bloco('primeiro_cliente', `<ol class="passos-num">${m.primeiro_cliente.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
        ${m.prompt ? F.prompt({ texto: m.prompt, resultado: 'A mensagem curta para mandar, pronta para ajustar os colchetes.', rotulo: 'Mensagem do primeiro contato, para a IA escrever' }) : ''}`, 'O primeiro cliente, em passos')}
      ${m.cuidados?.length ? F.bloco('boas_praticas', `<ul>${m.cuidados.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}
