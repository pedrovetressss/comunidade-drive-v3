// Aprenda em 1 min (ARQUITETURA 3.5): um insight por card, Ruim × Bom lado a lado e "por que funciona".
// Desktop: 2 artes por linha. Celular: 1 por linha.
import { esc, ic, img, $$ } from '../ui.js?v=202612080300';
import * as D from '../dados.js?v=202612080300';

// Cada insight é uma arte (o Ruim × Bom desenhado, como um post); o texto inteiro vai no alt e o pedido bom no botão de copiar
const altDe = (c) => `${c.titulo}. Ruim: ${c.ruim.texto} O que volta: ${c.ruim.resultado} Bom: ${c.bom.texto} O que volta: ${c.bom.resultado} Por que funciona: ${c.por_que}`;
export function cardInsight(c) {
  return `<article class="card insight-arte" id="i-${esc(c.id)}">
    <div class="midia">${img(c.arte, c.arte_640, altDe(c), { sizes: '(max-width: 700px) 100vw, 470px' })}</div>
    <div class="insight-pe">
      ${c.por_tras?.length ? `<details class="recolhe"><summary>O que acontece por trás${ic('chevron-down')}</summary><ul class="por-tras">${c.por_tras.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
      ${c.copiar ? `<button type="button" class="btn pequeno fantasma" data-copiar="${esc(c.bom.texto)}" aria-label="Copiar o pedido bom">${ic('copy')}Copiar</button>` : ''}</div>
  </article>`;
}

// O insight do dia muda a cada dia, igual para todo mundo
export function doDia(cards) {
  const d = new Date();
  const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return cards[n % cards.length];
}

export async function aprenda(foco) {
  const a = await D.aprenda();
  const contagem = (f) => (f === 'Todos' ? a.cards.length : a.cards.filter((c) => (f === 'A base' ? c.base : c.nivel === f)).length);
  return {
    titulo: a.titulo,
    html: `<header class="cab largo card" style="margin-bottom:24px">
        <div class="midia">${img(a.midia_topo.src, a.midia_topo.src_640, a.midia_topo.legenda, { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(a.titulo)}</h1><p style="font-size:1.125rem">${esc(a.frase)} <span class="mudo">${esc(a.linha)}</span></p></div></header>
      <div class="filtros" role="group" aria-label="Filtrar por nível">${a.filtros.map((f, k) =>
        `<button type="button" class="filtro" data-filtro="${esc(f)}" aria-pressed="${k === 0}" ${contagem(f) ? '' : 'disabled'}>${esc(f)} <span class="fraco">${contagem(f)}</span></button>`).join('')}</div>
      <div class="insights">${a.cards.map((c) => `<div data-nivel="${esc(c.nivel)}"${c.base ? ' data-base' : ''}>${cardInsight(c)}</div>`).join('')}</div>`,
    montar: (el) => {
      el.addEventListener('click', (e) => {
        const f = e.target.closest('[data-filtro]');
        if (!f) return;
        $$('[data-filtro]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
        $$('[data-nivel]', el).forEach((x) => { const v = f.dataset.filtro; x.hidden = v !== 'Todos' && (v === 'A base' ? !('base' in x.dataset) : x.dataset.nivel !== v); });
      });
      if (foco) document.getElementById(`i-${foco}`)?.scrollIntoView({ block: 'start' });
    },
  };
}
