// Markdown → HTML seguro (escapa todo o texto antes de formatar).
// Cobre o que as aulas, os guias e a matriz de qualificação usam: títulos, parágrafos, listas
// (inclusive aninhadas), citações, blocos de código, tabelas, linhas, negrito, itálico, código e links.
import { esc } from './ui.js?v=202612081547';

function inline(texto) {
  const codigos = [];
  let t = esc(texto).replace(/`([^`]+)`/g, (_, c) => { codigos.push(c); return `\u0000${codigos.length - 1}\u0000`; });
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, rotulo, url) => {
    // Rota interna sem acento: as rotas do site são todas sem acento, e a IA às vezes escreve "#/jornada/conteúdo-…" (Ajustes 3 · Parte 4)
    if (url.startsWith('#/')) url = url.normalize('NFD').replace(/[̀-ͯ]/g, '');
    const seguro = /^(https?:\/\/|#|\.{0,2}\/)/.test(url) ? url : '#';
    const externo = /^https?:\/\//.test(seguro);
    return `<a href="${seguro}"${externo ? ' target="_blank" rel="noopener"' : ''}>${rotulo}</a>`;
  });
  // URL solta vira link, menos endereço local e exemplo ("127.0.0.1", "localhost", "seusite"), que ficam como código
  t = t.replace(/(^|[\s(])(https?:\/\/(?:(?!&quot;|&#39;|&lt;|&gt;)[^\s<)])+?)(?=[.,;:]?(?:[\s<)]|&quot;|&#39;|$))/g, (_, a, url) =>
    /^https?:\/\/(127\.0\.0\.1|localhost|seusite|seu-site|exemplo)/.test(url) ? `${a}<code>${url}</code>` : `${a}<a href="${url}" target="_blank" rel="noopener">${url}</a>`);
  t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^\w*])\*(?!\s)([^*]+?)\*(?!\w)/g, '$1<em>$2</em>');
  t = t.replace(/(^|[^\w])_(?!\s)([^_]+?)_(?!\w)/g, '$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codigos[i]}</code>`);
}

const ehTabela = (l) => /^\s*\|.*\|\s*$/.test(l);
const ehSeparador = (l) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const celulas = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const itemLista = (l) => l.match(/^(\s*)([-*]|\d+[.)])\s+(.*)$/);

function lista(linhas, i) {
  // monta uma lista (com sublistas por recuo) a partir da linha i
  const base = itemLista(linhas[i]);
  const recuo = base[1].length;
  const ordenada = /\d/.test(base[2]);
  const inicio = ordenada ? parseInt(base[2], 10) : 1;
  let html = ordenada ? (inicio > 1 ? `<ol start="${inicio}" style="counter-reset: passo ${inicio - 1}">` : '<ol>') : '<ul>';
  while (i < linhas.length) {
    if (!linhas[i].trim()) {
      // linha em branco dentro da lista: continua se o próximo item for da mesma lista
      let j = i + 1;
      while (j < linhas.length && !linhas[j].trim()) j++;
      const prox = j < linhas.length && itemLista(linhas[j]);
      if (prox && prox[1].length >= recuo && /\d/.test(prox[2]) === ordenada) { i = j; continue; }
      break;
    }
    const m = itemLista(linhas[i]);
    if (!m) {
      // continuação do item anterior (linha recuada sem marcador)
      if (linhas[i].trim() && /^\s{2,}/.test(linhas[i]) && html.endsWith('</li>')) {
        html = html.slice(0, -5) + ' ' + inline(linhas[i].trim()) + '</li>';
        i++; continue;
      }
      break;
    }
    const r = m[1].length;
    if (r < recuo) break;
    if (r > recuo) {
      const [sub, prox] = lista(linhas, i);
      html = html.endsWith('</li>') ? html.slice(0, -5) + sub + '</li>' : html + `<li>${sub}</li>`;
      i = prox; continue;
    }
    if (/\d/.test(m[2]) !== ordenada) break;
    html += `<li>${inline(m[3])}</li>`;
    i++;
  }
  return [html + (ordenada ? '</ol>' : '</ul>'), i];
}

export function md(fonte) {
  const linhas = String(fonte || '').replace(/\r\n?/g, '\n').split('\n');
  let html = '';
  let i = 0;
  while (i < linhas.length) {
    const l = linhas[i];
    if (!l.trim()) { i++; continue; }

    const cerca = l.match(/^\s*```\s*([\w-]*)/);
    if (cerca) {
      const codigo = [];
      i++;
      while (i < linhas.length && !/^\s*```/.test(linhas[i])) { codigo.push(linhas[i]); i++; }
      i++;
      html += `<pre><code>${esc(codigo.join('\n'))}</code></pre>`;
      continue;
    }

    const titulo = l.match(/^(#{1,4})\s+(.*)$/);
    if (titulo) {
      const n = Math.min(4, titulo[1].length + 1); // # vira h2: o h1 da página é o título
      html += `<h${n}>${inline(titulo[2])}</h${n}>`;
      i++; continue;
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { html += '<hr>'; i++; continue; }

    if (/^\s*>/.test(l)) {
      const bloco = [];
      while (i < linhas.length && /^\s*>/.test(linhas[i])) { bloco.push(linhas[i].replace(/^\s*>\s?/, '')); i++; }
      html += `<blockquote>${md(bloco.join('\n'))}</blockquote>`;
      continue;
    }

    if (ehTabela(l) && i + 1 < linhas.length && ehSeparador(linhas[i + 1])) {
      const cab = celulas(l);
      // rótulo de cada coluna, para a tabela virar cartões no celular
      const rotulos = cab.map((c) => c.replace(/[*`_]/g, '').replace(/[<>"&]/g, '').trim());
      i += 2;
      let corpo = '';
      while (i < linhas.length && ehTabela(linhas[i])) {
        corpo += '<tr>' + celulas(linhas[i]).map((c, k) => `<td data-rotulo="${rotulos[k] || ''}">${inline(c)}</td>`).join('') + '</tr>';
        i++;
      }
      html += `<div class="tabela empilha"><table><thead><tr>${cab.map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${corpo}</tbody></table></div>`;
      continue;
    }

    if (itemLista(l)) {
      const [h, prox] = lista(linhas, i);
      html += h; i = prox; continue;
    }

    const par = [];
    while (i < linhas.length && linhas[i].trim() && !itemLista(linhas[i]) && !/^\s*(```|#{1,4}\s|>)/.test(linhas[i]) && !(ehTabela(linhas[i]) && ehSeparador(linhas[i + 1] || ''))) {
      par.push(linhas[i].trim()); i++;
    }
    html += `<p>${inline(par.join(' '))}</p>`;
  }
  return html;
}
