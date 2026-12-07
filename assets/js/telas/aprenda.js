// Aprenda em 1 min (ARQUITETURA 3.5): um insight por card, Ruim × Bom lado a lado e "por que funciona".
// Desktop: 1 card por linha até 960 px. Celular: abas Ruim | Bom.
import { esc, ic, img, $$ } from '../ui.js?v=202612070603';
import * as D from '../dados.js?v=202612070603';

export function cardInsight(c, { curto = false } = {}) {
  const id = `i-${c.id}`;
  return `<article class="card insight" id="${id}">
    <div class="insight-cab"><h2 style="font-size:1.25rem">${esc(c.titulo)}</h2><span class="etiqueta">${esc(c.nivel)}</span></div>
    <div class="abas-rxb" role="tablist" aria-label="Ruim ou bom">
      <button type="button" role="tab" aria-selected="true" data-rxb="ruim">Ruim</button><button type="button" role="tab" aria-selected="false" data-rxb="bom">Bom</button></div>
    <div class="rxb">
      <div class="ruim"><b class="r">${ic('x', 'p')}RUIM</b><p class="pedido">${esc(c.ruim.texto)}</p><p class="volta">${esc(c.ruim.resultado)}</p></div>
      <div class="bom escondido"><b class="r">${ic('check', 'p')}BOM</b><p class="pedido" id="${id}-bom">${esc(c.bom.texto)}</p><p class="volta">${esc(c.bom.resultado)}</p></div>
    </div>
    <p class="por-que"><b>Por que funciona:</b> ${esc(c.por_que)}</p>
    ${!curto && c.por_tras?.length ? `<ul class="por-tras">${c.por_tras.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${c.copiar ? `<div class="acoes"><button type="button" class="btn pequeno" data-copiar="#${id}-bom">${ic('copy')}Copiar o bom</button></div>` : ''}
  </article>`;
}

// Abas Ruim | Bom do celular (vale para qualquer tela que use o card)
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-rxb]');
  if (!b) return;
  const card = b.closest('.insight');
  $$('[data-rxb]', card).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  card.querySelector('.ruim').classList.toggle('escondido', b.dataset.rxb !== 'ruim');
  card.querySelector('.bom').classList.toggle('escondido', b.dataset.rxb !== 'bom');
});

// O insight do dia muda a cada dia, igual para todo mundo
export function doDia(cards) {
  const d = new Date();
  const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return cards[n % cards.length];
}

export async function aprenda(foco) {
  const a = await D.aprenda();
  const contagem = (f) => (f === 'Todos' ? a.cards.length : a.cards.filter((c) => c.nivel === f).length);
  return {
    titulo: a.titulo,
    html: `<header class="cab largo card" style="margin-bottom:24px">
        <div class="midia">${img(a.midia_topo.src, a.midia_topo.src_640, a.midia_topo.legenda, { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(a.titulo)}</h1><p style="font-size:1.125rem">${esc(a.frase)} <span class="mudo">${esc(a.linha)}</span></p></div></header>
      <div class="filtros" role="group" aria-label="Filtrar por nível">${a.filtros.map((f, k) =>
        `<button type="button" class="filtro" data-filtro="${esc(f)}" aria-pressed="${k === 0}" ${contagem(f) ? '' : 'disabled'}>${esc(f)} <span class="fraco">${contagem(f)}</span></button>`).join('')}</div>
      <div class="insights">${a.cards.map((c) => `<div data-nivel="${esc(c.nivel)}">${cardInsight(c)}</div>`).join('')}</div>`,
    montar: (el) => {
      el.addEventListener('click', (e) => {
        const f = e.target.closest('[data-filtro]');
        if (!f) return;
        $$('[data-filtro]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
        $$('[data-nivel]', el).forEach((x) => { x.hidden = f.dataset.filtro !== 'Todos' && x.dataset.nivel !== f.dataset.filtro; });
      });
      if (foco) document.getElementById(`i-${foco}`)?.scrollIntoView({ block: 'start' });
    },
  };
}
