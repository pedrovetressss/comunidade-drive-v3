// Lista com busca, filtros e grade paginada: o padrão da Biblioteca, usado também nos
// modelos de Negócios com IA. Quem chama monta os cards como texto pronto ({ grupo, texto,
// html }) e o ligarLista desenha só a página atual na grade.
import { esc, ic, $, $$ } from '../ui.js?v=202612141500';
import { combinaBusca, normalizarBusca } from '../busca.js?v=202612141500';

export const buscaHTML = () => `<label class="busca">${ic('search')}<span class="sr">Buscar</span><input type="search" id="busca" placeholder="Buscar pelo nome ou pelo que faz"></label>`;

// Filtros de lista (botões com contagem; o que dá 0 fica desligado)
export function filtrosHTML(rotulo, opcoes, contar) {
  // muitas opções viram uma lista de escolha, para os filtros não empurrarem os cards para baixo
  if (opcoes.length > 6) {
    return `<label class="filtro-lista"><span>${esc(rotulo)}</span><select data-filtro-lista>${['Todos', ...opcoes].map((f) =>
      `<option value="${esc(f)}">${esc(f)} (${contar(f)})</option>`).join('')}</select></label>`;
  }
  return `<div class="filtros" role="group" aria-label="${esc(rotulo)}">${['Todos', ...opcoes].map((f, k) =>
    `<button type="button" class="filtro" data-filtro="${esc(f)}" aria-pressed="${k === 0}" ${contar(f) ? '' : 'disabled'}>${esc(f)} <span class="fraco">${contar(f)}</span></button>`).join('')}</div>`;
}

export const nadaHTML = () => `<div class="card vazio" id="nada" hidden>${ic('search', 'g')}<h2>Nada com esse filtro</h2><p>Tente outra palavra ou volte para Todos.</p></div>`;

export const paginasHTML = () => `<nav class="paginas" id="paginas" aria-label="Páginas"></nav>`;

export function ligarLista(el, { campo = 'grupo', porPagina = 0, lista = null } = {}) {
  const busca = $('#busca', el);
  const grade = $('.grade', el);
  // filtro, página e busca ficam guardados nesta aba: ao voltar de um conteúdo, a lista está como a pessoa deixou
  const chave = `drive-filtro:${location.hash}`;
  let salvo = {}; try { salvo = JSON.parse(sessionStorage.getItem(chave) || '{}'); } catch { /* sem armazenamento */ }
  let atual = salvo.atual || 'Todos';
  let pag = salvo.pag || 1;
  if (busca && salvo.q) busca.value = salvo.q;
  const aplicar = (manterPag) => {
    if (manterPag !== true) pag = 1;
    try { sessionStorage.setItem(chave, JSON.stringify({ atual, pag, q: busca?.value || '' })); } catch { /* sem armazenamento */ }
    const q = busca?.value || '';
    let vis = 0;
    if (lista) {
      // Paginação real: só os cards da página atual entram no DOM. Antes, todos os cards eram montados
      // e os fora da página ficavam só com hidden — na Biblioteca eram 134 cards e 134 imagens no DOM.
      const filtrados = lista.filter((x) => (atual === 'Todos' || x.grupo.split('|').includes(atual)) && combinaBusca(x.texto, q));
      vis = filtrados.length;
      const total = porPagina ? Math.ceil(vis / porPagina) : 1;
      if (pag > total) pag = Math.max(total, 1);
      const pagina = porPagina ? filtrados.slice((pag - 1) * porPagina, pag * porPagina) : filtrados;
      grade.innerHTML = pagina.map((x) => x.html).join('');
    } else {
      $$(`[data-${campo}]`, el).forEach((x) => {
        const ok = (atual === 'Todos' || x.dataset[campo].split('|').includes(atual)) && combinaBusca(normalizarBusca(x.textContent), q);
        if (ok) vis += 1;
        x.hidden = !ok || (porPagina > 0 && (vis <= (pag - 1) * porPagina || vis > pag * porPagina));
      });
    }
    const v = $('#nada', el); if (v) v.hidden = vis > 0;
    const nav = $('#paginas', el);
    if (nav && porPagina) {
      const total = Math.ceil(vis / porPagina);
      if (pag > total) pag = Math.max(total, 1);
      nav.hidden = total < 2;
      nav.innerHTML = Array.from({ length: total }, (_, k) => `<button type="button" class="pag" data-pag="${k + 1}"${k + 1 === pag ? ' aria-current="page"' : ''}>${k + 1}</button>`).join('');
    }
  };
  if (porPagina) el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pag]');
    if (!b) return;
    pag = Number(b.dataset.pag); aplicar(true);
    ($('.busca', el) || el).scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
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
  if (atual !== 'Todos') {
    $$('[data-filtro]', el).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filtro === atual)));
    const l = $('[data-filtro-lista]', el); if (l) l.value = atual;
  }
  aplicar(true);
}
