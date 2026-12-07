// Aprenda em 1 min (ARQUITETURA 3.5): um insight por card, Ruim × Bom lado a lado, "por que funciona" e os bastidores da IA rolando no card.
// Desktop: 2 artes por linha. Celular: 1 por linha.
import { esc, ic, img, $$ } from '../ui.js?v=202612070902';
import * as D from '../dados.js?v=202612070902';

// Cada insight é uma arte (o Ruim × Bom desenhado, como um post); o texto inteiro vai no alt e o pedido bom no botão de copiar.
// Os cards de "A base" são só o termo explicado: o que é e uma comparação fácil.
// Os outros rolam dentro do próprio card: depois do "Por que funciona" da arte vêm os "Bastidores da IA".
const altDe = (c) => (c.base ? `${c.termo}: ${c.frase}. O que é: ${c.o_que_e} Pensa assim: ${c.pensa_assim}`
  : `${c.titulo}. Ruim: ${c.ruim.texto} O que volta: ${c.ruim.resultado} Bom: ${c.bom.texto} O que volta: ${c.bom.resultado} Por que funciona: ${c.por_que}`);
export function cardInsight(c) {
  const arte = `<div class="midia">${img(c.arte, c.arte_640, altDe(c), { sizes: '(max-width: 700px) 100vw, 470px' })}</div>`;
  const bastidores = !c.base && c.por_tras?.length;
  return `<article class="card insight-arte" id="i-${esc(c.id)}">
    ${bastidores ? `<div class="insight-rola" tabindex="0" aria-label="${esc(c.titulo)}: role o card para ver os bastidores da IA">${arte}
        <section class="bastidores"><span>Bastidores da IA</span><ul>${c.por_tras.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section></div>` : arte}
    ${bastidores || (c.copiar && !c.base) ? `<div class="insight-pe">${bastidores ? `<span class="rola-dica">${ic('chevron-down', 'p')}Role o card: bastidores da IA</span>` : '<span></span>'}
      ${c.copiar && !c.base ? `<button type="button" class="btn pequeno fantasma" data-copiar="${esc(c.bom.texto)}" aria-label="Copiar o pedido bom">${ic('copy')}Copiar</button>` : ''}</div>` : ''}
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
