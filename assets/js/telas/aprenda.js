// Aprenda em 1 min (ARQUITETURA 3.5): um insight por card: Ruim × Bom, "por que funciona" e, de lado, os bastidores da IA.
// Desktop: 2 cards por linha. Celular: 1 por linha.
import { esc, ic, img, $$ } from '../ui.js?v=202612231500';
import * as D from '../dados.js?v=202612231500';
import { estrelas, botaoSalvar } from './forbia.js?v=202612231500';
import { cssDaTela } from '../ui.js?v=202612231500';
import { abasNegocios } from './abas-negocios.js?v=202612231500';
await cssDaTela(import.meta.url);

// Cada insight é um card no visual de post (roxo-noite, Bricolage, "Bom" em amarelo-sol), montado em HTML.
// "A base": só o termo explicado (o que é e uma comparação fácil).
// Os outros têm 2 telas lado a lado no próprio card: o insight (Ruim, Bom e Por que funciona) e os Bastidores da IA.
// A troca é horizontal: arrastando (dedo ou mouse), pelas abas embaixo, ou sozinha depois de alguns segundos na tela.
const cab = (rotulo, n, total) => `<div class="post-cab"><span>${rotulo}</span><span>${String(n).padStart(2, '0')} / ${total}</span></div>`;
// Ajustes 3 (1.3 e 1.4): as 5 estrelas e o botão de salvar no canto de cima do card
const canto = (c) => `<div class="post-canto">${estrelas()}${botaoSalvar({ tipo: 'insight', ref: c.id, titulo: c.titulo || c.termo, href: c.visual === 'omniroute' ? `#/1-minuto?i=${c.id}` : `#/1-minuto/${c.id}` })}</div>`;
export function cardInsight(c, n = 1, total = 1) {
  if (c.visual === 'omniroute') {
    return `<article class="card insight-post" id="i-${esc(c.id)}">${canto(c)}<div class="post">
      ${cab('Ilha da Jornada · vantagem competitiva agressiva', n, total)}
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><span style="font-size:3rem;font-weight:950;letter-spacing:-.04em">30M</span>
      <img src="../assets/midia/aula-visual/omniroute-logo.png" alt="OmniRoute" style="width:72px;height:72px;object-fit:contain"></div>
      <h3 class="post-titulo">${esc(c.titulo)}</h3>
      <p class="post-frase">${esc(c.frase)}</p>
    </div>
    <div class="insight-pe">
      <a class="btn acao" href="#/jornada/jarvis/4">Abrir a ilha da Jornada${ic('arrow-right')}</a>
    </div></article>`;
  }
  if (c.base) {
    return `<article class="card insight-post" id="i-${esc(c.id)}">${canto(c)}<div class="post">
      ${cab('Aprenda em 1 minuto · Termos de IA e programação', n, total)}
      <h3 class="post-termo">${esc(c.termo)}</h3><p class="post-frase">${esc(c.frase)}</p>
      <div class="post-ruim"><span class="post-rot">O que é</span><p>${esc(c.o_que_e)}</p></div>
      <div class="post-bom"><span class="post-rot">Pensa assim</span><p>${esc(c.pensa_assim)}</p></div>
    </div>
    <div class="insight-pe"><a class="btn pequeno acao" href="#/1-minuto/${esc(c.id)}">Abrir em 2 páginas${ic('arrow-right', 'p')}</a></div></article>`;
  }
  const bast = c.por_tras?.length;
  const insight = `<div class="post">
      ${cab('Aprenda em 1 minuto', n, total)}
      <h3 class="post-titulo">${esc(c.titulo)}</h3>
      <div class="post-ruim"><span class="post-rot">${ic('x', 'p')}Ruim</span><p>${esc(c.ruim.texto)}</p><p class="post-volta">→ ${esc(c.ruim.resultado)}</p></div>
      <div class="post-bom"><span class="post-rot">${ic('check', 'p')}Bom</span><p>${esc(c.bom.texto)}</p></div>
      <div class="post-pq"><span class="post-rot">Por que funciona</span><p>${esc(c.por_que)}</p></div>
    </div>`;
  if (!bast) return `<article class="card insight-post" id="i-${esc(c.id)}">${canto(c)}${insight}</article>`;
  return `<article class="card insight-post" id="i-${esc(c.id)}">${canto(c)}
    <div class="post-trilho" tabindex="0" aria-label="${esc(c.titulo)}: arraste para o lado para ver os bastidores da IA">
      ${insight}
      <div class="post post-bast">${cab('Bastidores da IA', n, total)}
        <h3 class="post-titulo">O que acontece por dentro</h3>
        <ul>${c.por_tras.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>
    <div class="insight-pe">
      <div class="post-abas" role="tablist" aria-label="Telas do card"><button type="button" role="tab" aria-selected="true" data-tela="0">Insight</button><button type="button" role="tab" aria-selected="false" data-tela="1">Bastidores da IA${ic('arrow-right', 'p')}</button></div>
      ${c.copiar ? `<button type="button" class="btn pequeno fantasma" data-copiar="${esc(c.bom.texto)}" aria-label="Copiar o pedido bom">${ic('copy')}Copiar</button>` : ''}
      <a class="btn pequeno acao" href="#/1-minuto/${esc(c.id)}">2 páginas${ic('arrow-right', 'p')}</a>
    </div>
  </article>`;
}

// Liga a troca horizontal dos cards: abas, arrastar com o mouse e a passagem automática (uma vez por card)
function montarTrilhos(el, sinal) {
  const ir = (t, i) => t.scrollTo({ left: i * t.clientWidth, behavior: 'smooth' });
  const marcar = (t) => {
    const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
    t.closest('.insight-post').querySelectorAll('[data-tela]').forEach((b) => b.setAttribute('aria-selected', String(Number(b.dataset.tela) === i)));
  };
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = !parado && 'IntersectionObserver' in window ? new IntersectionObserver((itens) => itens.forEach((it) => {
    const t = it.target;
    clearTimeout(t._auto);
    if (it.isIntersecting && !t._mexeu) t._auto = setTimeout(() => { if (!t._mexeu && t.scrollLeft < 10) { t._mexeu = true; ir(t, 1); } }, 7000);
  }), { threshold: 0.75 }) : null;
  $$('.post-trilho', el).forEach((t) => {
    t.addEventListener('scroll', () => marcar(t), { passive: true });
    const mexeu = () => { t._mexeu = true; clearTimeout(t._auto); };
    ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach((ev) => t.addEventListener(ev, mexeu, { passive: true }));
    // arrastar com o mouse (no toque, o navegador já rola)
    t.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const x0 = e.clientX, s0 = t.scrollLeft;
      let andou = false;
      t.classList.add('arrastando');
      const mover = (m) => { if (Math.abs(m.clientX - x0) > 4) andou = true; t.scrollLeft = s0 - (m.clientX - x0); };
      const soltar = (m) => {
        removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar);
        t.classList.remove('arrastando');
        const d = m.clientX - x0;
        ir(t, Math.abs(d) > 40 ? (d < 0 ? 1 : 0) : Math.round(s0 / Math.max(1, t.clientWidth)));
        if (andou) t.addEventListener('click', (c) => { c.preventDefault(); c.stopPropagation(); }, { capture: true, once: true });
      };
      addEventListener('pointermove', mover); addEventListener('pointerup', soltar);
    });
    io?.observe(t);
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tela]');
    if (!b) return;
    const t = b.closest('.insight-post').querySelector('.post-trilho');
    t._mexeu = true; clearTimeout(t._auto);
    ir(t, Number(b.dataset.tela));
  }, { signal: sinal });
  // Item 15: ao sair da tela, o observer desconecta e os relógios param —
  // antes ele seguia observando cards que já tinham saído do documento.
  sinal?.addEventListener('abort', () => {
    io?.disconnect();
    $$('.post-trilho', el).forEach((t) => clearTimeout(t._auto));
  }, { once: true });
}

// O insight do dia muda a cada dia, igual para todo mundo
export function doDia(cards) {
  const d = new Date();
  const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return cards[n % cards.length];
}

export async function aprenda(foco) {
  const a = await D.aprenda();
  // Os termos de IA e dev (cards "base") ficam num botão à parte; os filtros de nível mostram só as dicas
  const dicas = a.cards.filter((c) => !c.base); const termos = a.cards.length - dicas.length;
  const contagem = (f) => (f === 'Todos' ? dicas.length : dicas.filter((c) => c.nivel === f).length);
  return {
    titulo: a.titulo,
    html: `${abasNegocios('aprenda')}
      <header class="largo card explicacao">
        <div class="midia">${img(a.midia_topo.src, a.midia_topo.src_640, a.midia_topo.legenda, { eager: true })}</div>
        <div class="largo-corpo"><h1>${esc(a.titulo)}</h1><p class="subtitulo">${esc(a.frase)}${a.linha ? ` ${esc(a.linha)}` : ''}</p></div></header>
      <div class="filtros-linha"><div class="filtros" role="group" aria-label="Filtrar">${['Todos'].map((f, k) =>
        `<button type="button" class="filtro" data-filtro="${esc(f)}" aria-pressed="${k === 0}" ${contagem(f) ? '' : 'disabled'}>Dicas <span class="fraco">${contagem(f)}</span></button>`).join('')}</div>
        ${termos ? `<button type="button" class="filtro filtro-termos" data-filtro="termos" aria-pressed="false">${ic('cpu', 'p')}Termos de IA e programação <span class="fraco">${termos}</span></button>` : ''}</div>
      <div class="insights">${a.cards.map((c, i) => `<div data-nivel="${esc(c.nivel)}"${c.base ? ' data-base hidden' : ''}>${cardInsight(c, i + 1, a.cards.length)}</div>`).join('')}</div>`,
    montar: (el, sinal) => {
      el.addEventListener('click', (e) => {
        const f = e.target.closest('[data-filtro]');
        if (!f) return;
        $$('[data-filtro]', el).forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
        $$('[data-nivel]', el).forEach((x) => { const v = f.dataset.filtro; x.hidden = v === 'termos' ? !('base' in x.dataset) : 'base' in x.dataset || (v !== 'Todos' && x.dataset.nivel !== v); });
      }, { signal: sinal });
      montarTrilhos(el, sinal);
      if (foco && document.getElementById(`i-${foco}`)?.closest('[data-base]')) el.querySelector('[data-filtro="termos"]')?.click();
      if (foco) document.getElementById(`i-${foco}`)?.scrollIntoView({ block: 'start' });
    },
  };
}
