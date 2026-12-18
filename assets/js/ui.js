// Utilidades de interface da v3: escape, ícones de linha, imagem com srcset, copiar, aviso, tema.
import { ICONES } from './icones.js?v=202612180539';
import { raiz } from './marca.js?v=202612180539';
export { enderecoSeguro } from './endereco.js?v=202612180539';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// Ícone de linha (Tabler Icons, traço 2)
export function ic(nome, cls = '') {
  const corpo = ICONES[nome] || ICONES.circle || '';
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${corpo}</svg>`;
}

// Caminho de mídia relativo à raiz do site
export const src = (p) => (!p ? '' : /^https?:/.test(p) ? p : raiz() + p.replace(/^\.?\//, ''));

// Selo de certificado: a medalha dourada (arte do Magnific, sem texto) com o texto gravado na faixa lisa em volta
let nSelo = 0;
export function selo(texto, classe = '') {
  const id = `selo-arco-${++nSelo}`;
  const t = esc(`${texto} · `.toUpperCase());
  const arco = (c) => `<text class="${c}"><textPath href="#${id}" textLength="213" lengthAdjust="spacing">${t}</textPath></text>`;
  return `<span class="selo ${classe}" aria-hidden="true"><img src="${src('assets/midia/certificado/selo-240.webp')}" srcset="${src('assets/midia/certificado/selo-240.webp')} 240w, ${src('assets/midia/certificado/selo.webp')} 640w" sizes="(max-width: 700px) 120px, 220px" width="640" height="640" alt="" decoding="async">
    <svg viewBox="0 0 100 100"><defs><path id="${id}" d="M50,50 m-34,0 a34,34 0 1,1 68,0 a34,34 0 1,1 -68,0"/></defs>${arco('selo-luz')}${arco('selo-tinta')}</svg></span>`;
}

// Imagem 16:9 com versão de 640 px quando existe.
// O tamanho do card na grade é ~330 px no computador (conteúdo de 1120 px, 3 colunas) e 100vw no celular;
// o padrão antigo dizia 800 px, e o navegador escolhia a versão cheia (1200–1600 px) no computador.
// Com 400 px, o computador sem retina pega a de 640 px (mediana 15 KB contra 34 KB da cheia, na Biblioteca).
// Celular com tela retina e computador com retina continuam pegando a cheia — só uma versão de 960 px no meio
// resolveria isso (próximo passo). O tamanho de capa (eager) não muda: a imagem de destaque vale a cheia.
export function img(p, p640, alt = '', { eager = false, sizes = eager ? '(max-width: 900px) 100vw, 960px' : '(max-width: 900px) 100vw, 400px' } = {}) {
  if (!p) return '';
  const set = p640 && p640 !== p ? ` srcset="${src(p640)} 640w, ${src(p)} 1600w" sizes="${sizes}"` : '';
  // Item 71: dimensões 16:9 (a proporção das capas) para o navegador
  // reservar o espaço antes de a imagem chegar; o desenho continua o do
  // CSS (caixa com aspect-ratio + object-fit), sem mudar o visual.
  return `<img src="${src(p640 || p)}"${set} width="1600" height="900" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
// A versão de 640 px de um arquivo "x.webp" é "x-640.webp" (convenção das Partes 2 a 2C)
export const v640 = (p) => (p && /\.webp$/.test(p) && !/-640\.webp$/.test(p) ? p.replace(/\.webp$/, '-640.webp') : p);

export function video(v) {
  return `<video src="${src(v.src)}" ${v.poster ? `poster="${src(v.poster)}"` : ''} muted loop playsinline controls preload="none" aria-label="${esc(v.legenda || 'Vídeo')}"></video>`;
}

// Aviso curto no canto
export function toast(html, icone = 'circle-check', ms = 4200) {
  let caixa = $('.toasts');
  if (!caixa) { caixa = document.createElement('div'); caixa.className = 'toasts'; caixa.setAttribute('role', 'status'); document.body.append(caixa); }
  // o mesmo aviso não aparece duas vezes, e ficam no máximo 2 na tela
  [...caixa.children].forEach((x) => { if (x.dataset.html === html) x.remove(); });
  while (caixa.children.length >= 2) caixa.firstElementChild.remove();
  const t = document.createElement('div');
  t.className = 'toast'; t.dataset.html = html;
  t.innerHTML = `${ic(icone)}<div>${html}</div>`;
  caixa.append(t);
  setTimeout(() => t.remove(), ms);
}

// Copiar de verdade: devolve true só se o texto entrou na área de
// transferência. Antes, "Copiado" aparecia mesmo quando as duas vias
// falhavam (item 54) — a pessoa colava outra coisa achando que era o prompt.
export async function copiar(texto, botao) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(texto);
    ok = true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = texto; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.append(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
  }
  if (!ok) console.warn('Não deu para copiar para a área de transferência.');
  if (botao) {
    const antes = botao.innerHTML;
    botao.classList.toggle('copiado', ok);
    botao.innerHTML = ok ? `${ic('check')} Copiado` : `${ic('triangle-alert')} Não copiou`;
    setTimeout(() => { botao.classList.remove('copiado'); botao.innerHTML = antes; }, 1800);
  }
  return ok;
}

// Modal simples (nível novo, Pro ligado).
// Item 56: trava de foco e retorno de foco. Antes, o Tab escapava para a
// tela atrás do modal e, ao fechar, o foco se perdia no começo da página —
// quem usa teclado ficava perdido atrás da janela de vitória/baú. Agora o
// Tab circula só dentro do modal e o fechar devolve o foco para o elemento
// que abriu (se ele ainda estiver na tela).
export function modal(html, { classe = '', aoFechar = null } = {}) {
  const f = document.createElement('div');
  f.className = 'modal-fundo';
  f.innerHTML = `<div class="card modal ${classe}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  const quemAbriu = document.activeElement;
  const focaveis = () => [...f.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.disabled && el.offsetParent !== null);
  const fechar = () => {
    if (!f.isConnected) return;
    f.remove();
    document.removeEventListener('keydown', tecla);
    if (quemAbriu?.isConnected) quemAbriu.focus();
    aoFechar?.();
  };
  const tecla = (e) => {
    if (e.key === 'Escape') { fechar(); return; }
    if (e.key !== 'Tab') return;
    const lista = focaveis();
    if (!lista.length) { e.preventDefault(); return; }
    const primeiro = lista[0], ultimo = lista[lista.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    else if (!lista.includes(document.activeElement)) { e.preventDefault(); primeiro.focus(); }
  };
  f.addEventListener('click', (e) => { if (e.target === f || e.target.closest('[data-fechar]')) fechar(); });
  document.addEventListener('keydown', tecla);
  document.body.append(f);
  // Foco inicial nunca num campo (não abrir teclado sozinho): botão/link ou o próprio modal.
  (f.querySelector('button, a[href]') || f.querySelector('.modal'))?.focus();
  return fechar;
}

// ---------- Tema (Drive é o padrão, hierarquia da LP; a escolha fica no navegador) ----------
export const TEMAS = [
  { id: 'escuro', nome: 'Escuro', icone: 'moon' },
  { id: 'marca', nome: 'Drive', icone: 'palette' },
  { id: 'claro', nome: 'Claro', icone: 'sun' },
];
export const temaAtual = () => { try { return localStorage.getItem('drive-tema') || 'marca'; } catch { return 'marca'; } };
export function aplicarTema(t = temaAtual()) {
  if (!TEMAS.some((x) => x.id === t)) t = 'marca';
  document.documentElement.dataset.tema = t;
  try { localStorage.setItem('drive-tema', t); } catch { /* navegador sem armazenamento */ }
  $$('[data-tema-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.temaBtn === t)));
}
export const temasHTML = () => `<div class="temas" role="group" aria-label="Tema">${TEMAS.map((t) =>
  `<button type="button" data-tema-btn="${t.id}" aria-pressed="${temaAtual() === t.id}">${ic(t.icone, 'p')}${t.nome}</button>`).join('')}</div>`;
document.addEventListener('click', (e) => { const b = e.target.closest('[data-tema-btn]'); if (b) aplicarTema(b.dataset.temaBtn); });

// Data em português, sem hora
export const data = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
// Primeiro nome
export const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || 'Você';

// CSS só de uma tela (assets/css/telas/<tela>.min.css): a tela espera ele chegar antes de desenhar, então nunca aparece sem estilo.
// Carrega uma vez só; se falhar, a tela abre mesmo assim (o comum está no v3.css).
// A recuperação mora aqui, não no chamador: quem chama é o topo do módulo da
// tela, que só roda na primeira importação — e o pré-carregamento importa
// antes da visita. Então a falha tenta de novo aqui dentro, após uma pausa
// curta; se falhar de novo, o endereço fica guardado e a montagem de cada
// tela (render do app.js) chama retentarCssQueFalhou(), que pede outra vez
// sem recarregar a página. (Revisão do PR #58: só sair do mapa não bastava,
// porque ninguém chamava de novo no fluxo real.)
const cssCarregando = new Map();
const cssQueFalhou = new Set();
const PAUSA_CSS_MS = 500;
const pedirCss = (href) => new Promise((resolve) => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href;
  l.onload = () => resolve(true);
  l.onerror = () => { l.remove(); resolve(false); };
  document.head.append(l);
});
function carregarCss(href) {
  if (!cssCarregando.has(href)) cssCarregando.set(href, (async () => {
    if (await pedirCss(href)) { cssQueFalhou.delete(href); return; }
    await new Promise((r) => setTimeout(r, PAUSA_CSS_MS));
    if (await pedirCss(href)) { cssQueFalhou.delete(href); return; }
    console.warn(`Não carregou o estilo da tela: ${href}`);
    cssCarregando.delete(href);
    cssQueFalhou.add(href);
  })());
  return cssCarregando.get(href);
}
export function cssDaTela(urlDoModulo) {
  const u = new URL(urlDoModulo);
  const href = new URL(`../../css/telas/${u.pathname.split('/').pop().replace(/\.js$/, '')}.min.css${u.search}`, u).href;
  return carregarCss(href);
}
// Nova tentativa do estilo que falhou, chamada na montagem de cada tela:
// se a rede voltou, o estilo entra na tela já aberta, sem recarregar.
export function retentarCssQueFalhou() {
  return Promise.all([...cssQueFalhou].map((href) => carregarCss(href)));
}
