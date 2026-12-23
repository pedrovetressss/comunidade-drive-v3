// Peças do modelo Forbia (ARQUITETURA 3.7, C-FORBIA, C-COPY), usadas por missão, jornada, guia, projeto e ferramenta. Regra: só aparece a seção que existe nos dados (lista `secoes`).
import { esc, enderecoSeguro, ic, img, src, $, $$, toast } from '../ui.js?v=202612231800';
import { md } from '../markdown.js?v=202612231800';
import * as C from '../conta.js?v=202612231800';
import * as D from '../dados.js?v=202612231800';
import { celebrar, render } from '../app.js?v=202612231800';
import { cssDaTela } from '../ui.js?v=202612231800';
await cssDaTela(import.meta.url);

let seq = 0;
const uid = (p) => `${p}-${++seq}`;

export const TITULOS = {
  progresso: 'Seu progresso', demo: 'Como funciona', prompt_pronto: 'Prompt pronto', faz_por_voce: 'O que faz por você',
  precisa: 'O que você precisa', testes: 'Primeiros testes',
  passo_a_passo: 'Passo a passo', resultado_esperado: 'Resultado esperado', boas_praticas: 'Boas práticas', 
  no_fim: 'O que você tem no fim', negocio: 'Se quiser vender isso', antes_de_comecar: 'Entenda em 1 min', depois: 'Para ir além',
};

// ---------- Criador (modelo Forbia: foto com o círculo de story e o selo) ----------
export const CRIADOR = 'pedrovetres';
export const selo = () => `<svg class="fb-selo" viewBox="0 0 24 24" aria-label="Verificado" role="img"><path fill="#1d9bf0" d="M22.5 12.5c0-1.58-.88-2.95-2.15-3.6.15-.44.23-.92.23-1.4 0-2.21-1.71-4-3.83-4-.47 0-.92.08-1.34.25C14.81 2.48 13.5 1.5 12 1.5s-2.81.98-3.41 2.25c-.42-.17-.87-.25-1.34-.25-2.12 0-3.83 1.79-3.83 4 0 .48.08.96.23 1.4-1.27.65-2.15 2.02-2.15 3.6 0 1.5.8 2.8 1.96 3.48-.03.17-.04.34-.04.52 0 2.21 1.71 4 3.83 4 .47 0 .92-.08 1.34-.25.6 1.27 1.91 2.25 3.41 2.25s2.81-.98 3.41-2.25c.42.17.87.25 1.34.25 2.12 0 3.83-1.79 3.83-4 0-.18-.01-.35-.04-.52 1.16-.68 1.96-1.98 1.96-3.48z"/><path fill="#fff" d="M10.6 16.2l-3.7-3.7 1.4-1.4 2.3 2.3 5.4-5.4 1.4 1.4z"/></svg>`;
export const avatar = (grande = false) => `<span class="fb-avatar${grande ? ' g' : ''}"><img src="${src(`assets/img/pedrovetres-${grande ? 192 : 96}.webp`)}" alt="" width="${grande ? 40 : 32}" height="${grande ? 40 : 32}"></span>`;
const autor = () => `<span class="fb-autor">${avatar()}<b>${CRIADOR}</b>${selo()}</span>`;

// Topo da página: "Voltar" no lugar do nome (como pediu o Pedro) e o criador à direita; o rótulo vira a etiqueta
const TAG = { 'Projetos prontos': 'Projeto pronto', Guias: 'Guia', Biblioteca: 'Ferramenta da Biblioteca', Jornada: 'Jornada' };
export function voltar(href, rotulo) {
  return `<div class="fb-topo"><a class="fb-voltar" href="${href}">${ic('chevron-left', 'p')}Voltar</a>${autor()}</div>
    ${rotulo ? `<span class="fb-tag">${esc(TAG[rotulo] || rotulo)}</span>` : ''}`;
}

export const voltarSimples = (href) => `<a class="fb-voltar" href="${href}">${ic('chevron-left', 'p')}Voltar</a>`;

export function capa({ titulo, objetivo, midia = '', meta = [], acoes = '', voltarHTML = '' }) {
  const m = meta.filter(Boolean);
  return `<header class="capa" id="topo">${voltarHTML}
    <h1>${esc(titulo)}</h1>
    ${objetivo ? `<p class="objetivo">${md(objetivo).replace(/^<p>|<\/p>$/g, '')}</p>` : ''}
    ${m.length ? `<div class="meta">${m.join('')}</div>` : ''}
    ${acoes ? `<div class="acoes">${acoes}</div>` : ''}</header>
    ${midia ? `<figure class="fb-midia" data-midia><div class="midia">${midia}</div></figure>` : ''}`;
}
export const metaItem = (icone, texto) => (texto ? `<span>${ic(icone)}${esc(texto)}</span>` : '');
// Selo "precisa de computador/conta externa" com a alternativa fazível no celular.
export function seloPrecisa(m) {
  if (!m?.precisa_de) return '';
  const alt = m.alternativa_celular;
  const link = alt?.href ? (alt.href.startsWith('http')
    ? ` <a href="${esc(alt.href)}" target="_blank" rel="noopener">Abrir no celular</a>`
    : ` <a href="${esc(alt.href)}">Fazer no celular agora</a>`) : '';
  return `<p class="selo-precisa">${ic('cpu', 'p')}<span><b>${esc(m.precisa_de)}</b>${alt ? ` ${esc(alt.texto)}` : ''}${link}</span></p>`;
}

// Quem nunca usou o terminal: quando o passo a passo pede um comando, uma caixa curta diz o que é e como abrir
const TERMINAL = `<div class="terminal-ajuda">${ic('app-window', 'g')}<div><b>Nunca usou o terminal?</b> É a janela onde você cola comandos para o computador. Copie, cole e aperte Enter.
  <span><b>Windows:</b> aperte a tecla do Windows, digite <b>PowerShell</b> e aperte Enter.</span><span><b>Mac:</b> aperte Cmd + Espaço, digite <b>Terminal</b> e aperte Enter.</span></div></div>`;
export function bloco(id, conteudo, titulo = TITULOS[id]) {
  const ajuda = id === 'passo_a_passo' && /terminal|PowerShell|git clone|npm install/i.test(conteudo) ? TERMINAL : '';
  return `<section class="bloco" id="s-${id}" data-indice="${esc(titulo || '')}">${titulo ? `<h2>${esc(titulo)}</h2>` : ''}${ajuda}${conteudo}</section>`;
}

// "Como funciona": a mídia sobe para cá na montagem; embaixo, os 3 passos em fila (o primeiro em destaque)
export const demo = (lista) => (lista?.length ? `<ol class="demo">${lista.map((d, k) => `<li><span class="fb-n">${k + 1}</span><span>${esc(d)}</span></li>`).join('')}</ol>` : '');

// Caixa de código/prompt com o botão de copiar ocupando a base, como na Forbia
function caixa(texto, rotuloBotao, { classe = '' } = {}) {
  const id = uid('p');
  return `<div class="fb-codigo ${classe}"><pre id="${id}">${esc(texto)}</pre><button type="button" class="fb-copiar" data-copiar="#${id}">${ic('copy', 'p')}${esc(rotuloBotao)}</button></div>`;
}
// Prompt: o principal da página vem no bloco escuro grande; o de dentro de um passo vem na caixa simples
export function prompt({ texto, resultado, rotulo = 'Prompt para colar no Claude, no ChatGPT ou no Gemini', grande = false }) {
  if (grande) {
    const onde = /Claude Code/.test(rotulo) ? 'Cola no Claude Code e aperta Enter' : /tutor/i.test(rotulo) ? 'Cola no Claude e começa o módulo' : 'Cola no Claude, no ChatGPT ou no Gemini';
    return `<div class="fb-prompt"><span class="fb-pill">${esc(/instala/i.test(rotulo) ? 'Prompt de instalação' : 'Prompt pronto')}</span>
      <h3>${esc(onde)}</h3>${resultado ? `<p><b>Você recebe:</b> ${esc(resultado)}</p>` : ''}
      ${caixa(texto, 'Copiar', { classe: 'claro' })}</div>`;
  }
  return `<div class="prompt">${resultado ? `<p class="prompt-volta">${ic('circle-check', 'p')}<span><b>Você recebe:</b> ${esc(resultado)}</span></p>` : ''}
    ${rotulo ? `<p class="prompt-rotulo">${esc(rotulo)}</p>` : ''}${caixa(texto, 'Copiar')}</div>`;
}
// No passo em que entra o prompt pronto (que já aparece inteiro no bloco escuro), só a referência e o botão
export const promptRef = (texto) => `<div class="prompt-ref">${ic('copy', 'p')}<span>Aqui entra o <b>prompt pronto</b> do começo da página.</span><button type="button" class="btn pequeno" data-copiar="${esc(texto)}">${ic('copy')}Copiar</button></div>`;
export const cmd = (t) => caixa(t, 'Copiar comando');

const lista = (arr) => `<ul class="fb-lista">${arr.map((x) => `<li>${md(x).replace(/^<p>|<\/p>$/g, '')}</li>`).join('')}</ul>`;

// Cards numerados (primeiros testes, boas práticas): "**Título.** texto" vira título e texto
export function cardsNum(itens) {
  if (!itens?.length) return '';
  return `<ol class="fb-cards">${itens.map((x, k) => {
    const m = String(x).match(/^\*\*(.+?)\*\*[\s:.-]*([\s\S]*)$/);
    return `<li><span class="fb-n">${k + 1}</span><div>${m ? `<h3>${esc(m[1].replace(/[.:]$/, ''))}</h3>${m[2] ? `<p>${md(m[2]).replace(/^<p>|<\/p>$/g, '')}</p>` : ''}` : `<p>${md(x).replace(/^<p>|<\/p>$/g, '')}</p>`}</div></li>`;
  }).join('')}</ol>`;
}
// Boas práticas: lista de frases ou markdown de lista; o que não for lista fica como texto
export function praticas(fonte, titulo) {
  if (!fonte || (Array.isArray(fonte) && !fonte.length)) return '';
  if (Array.isArray(fonte)) return bloco('boas_praticas', cardsNum(fonte), titulo);
  const linhas = String(fonte).split('\n').map((l) => l.trim()).filter(Boolean);
  const itens = linhas.filter((l) => /^[-*] /.test(l)).map((l) => l.replace(/^[-*] /, ''));
  const resto = linhas.filter((l) => !/^[-*] /.test(l)).join('\n\n');
  return bloco('boas_praticas', `${resto ? `<div class="texto-md">${md(resto)}</div>` : ''}${itens.length ? cardsNum(itens) : ''}`, titulo);
}

// O que faz / o que não faz (caixa com borda) / o que você precisa / primeiros testes, como seções em fila
export function resumo({ faz, naoFaz, precisa, testes }) {
  return `${faz?.length || naoFaz?.length ? bloco('faz_por_voce', `${faz?.length ? lista(faz) : ''}
      ${naoFaz?.length ? `<div class="fb-nao"><h3>O que não faz</h3>${lista(naoFaz)}</div>` : ''}`) : ''}
    ${precisa ? bloco('precisa', precisa) : ''}
    ${testes?.length ? bloco('testes', cardsNum(testes)) : ''}`;
}
export function precisaDL(p) {
  if (!p) return '';
  const linhas = [['Contas', p.contas], ['Antes', p.antes], ['Custo', p.custo]].filter(([, v]) => v);
  return `${p.contas_md ? `<div class="texto-md">${md(p.contas_md)}</div>` : ''}<ul class="fb-lista">${linhas.map(([k, v]) => `<li><b>${k}:</b> ${esc(v)}</li>`).join('')}</ul>`;
}

export function recolhe(titulo, html, { aberto = false, icone = 'chevron-down' } = {}) {
  return `<details class="recolhe"${aberto ? ' open' : ''}><summary>${esc(titulo)}${ic(icone)}</summary><div class="dentro texto-md">${html}</div></details>`;
}

export function comoSaber(t, rotulo = 'Como saber que deu certo') {
  return t ? `<p class="como-saber"><em>${rotulo}</em><span>${esc(t)}</span></p>` : '';
}

export const aviso = (t = '') => (t ? `<p class="fb-aviso">${esc(t)}</p>` : '');

// Índice "Nesse material": card logo depois da capa, com as seções da página em ordem
export function montarIndice(raizEl, sinal) {
  const secs = $$('.bloco[data-indice]', raizEl).filter((s) => s.dataset.indice);
  const movel = $('.indice-movel', raizEl);
  // a mídia da capa sobe para "Como funciona", como o vídeo da Forbia
  const midia = $('[data-midia]', raizEl); const dem = $('#s-demo', raizEl);
  if (midia && dem) dem.querySelector('h2')?.after(midia);
  if (movel) movel.innerHTML = secs.length >= 3 ? `<nav class="fb-indice" aria-label="Nesse material"><b>Nesse material</b><ol>${secs.map((s) => `<li><a href="#${s.id}" data-ir="${s.id}">${esc(s.dataset.indice)}</a></li>`).join('')}</ol></nav>` : '';
  raizEl.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ir]');
    if (!a) return;
    e.preventDefault();
    document.getElementById(a.dataset.ir)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, { signal: sinal });
}

// ---------- Trava do Free (parte 3.1) ----------
// Conteúdos gratuitos abrem sem trava diária; o servidor continua conferindo os conteúdos Pro.
// Vereditos negados pelo servidor (conteúdo Pro no catálogo, mesmo com a flag do cliente dizendo
// grátis): guardados aqui para a remontagem fechar sem perguntar de novo — sem isso, o redesenho
// dispararia outro RPC e voltaria a abrir.
const negadoPro = new Set();
export async function abrirDireto(tipo, ref, { pro = false } = {}) {
  if (C.pro()) return '';
  // Atalhos de quem já tem direito ao conteúdo, antes de qualquer trava ou
  // conferência: quem já concluiu e quem liberou pelo baú entra direto,
  // mesmo se o servidor falhar ou se um veredito antigo ficou no cache.
  if (C.feito(tipo, ref)) return '';
  if (C.liberado(tipo, ref)) return '';
  if (pro) { bateuLimite(tipo, ref); return 'pro'; }
  if (tipo === 'missao') return '';
  const chave = `${tipo}:${ref}`;
  if (negadoPro.has(chave)) return 'pro';
  // Decisão do Pedro (item 50): conteúdo fecha quando o servidor falhar.
  // Antes, o conteúdo aparecia e a conferência rodava em segundo plano; se
  // o servidor não respondia, ficava aberto (fail-open) — inclusive conteúdo
  // que o catálogo do servidor marca como Pro mesmo com a flag da tela
  // dizendo grátis. Agora o veredito do servidor vem antes de mostrar: Pro
  // negado fecha como Pro, falha de conferência fecha com tentar de novo
  // (porta('erro')). Quem é Pro, quem já concluiu, quem liberou pelo baú e
  // missão de ilha aberta não esperam conferência nenhuma, como antes.
  try {
    // Tempo limite da conferência: servidor pendurado não segura a tela
    // para sempre — passado o prazo, fecha com tentar de novo, igual a erro.
    const r = await Promise.race([
      C.abrir(tipo, ref),
      new Promise((_, rejeitar) => setTimeout(() => rejeitar(new Error('A conferência de acesso demorou demais.')), 10000)),
    ]);
    if (r?.permitido) return '';
    // Métrica bateu_limite só para bloqueio Pro de verdade: erro de
    // conferência não é a pessoa batendo no limite.
    if (r?.motivo === 'pro') { bateuLimite(tipo, ref); negadoPro.add(chave); return 'pro'; }
    return 'erro';
  } catch (erro) {
    console.warn('Não deu para conferir o acesso com o servidor; o conteúdo fica fechado até tentar de novo.', erro);
    return 'erro';
  }
}
// Só explica um bloqueio real; não exibe aviso preventivo de acesso diário.
export function avisoLimite(estado = '') {
  const linha = (icone, t, link = 'Ver o Pro.') => `<p class="aviso-limite">${ic(icone, 'p')}<span>${t} <a href="#/planos">${link}</a></span></p>`;
  if (estado === 'pro') return linha('lock', 'O passo a passo deste conteúdo abre no Pro.', 'Ver o Pro.');
  return '';
}
// Bateu na trava: registra o evento uma vez por conteúdo.
const limiteVisto = new Set();
function bateuLimite(tipo, ref) {
  if (C.pro() || limiteVisto.has(`${tipo}:${ref}`)) return;
  limiteVisto.add(`${tipo}:${ref}`);
  import('../uso.js?v=202612231800').then((u) => u.evento('bateu_limite', `${tipo}:${ref}`));
}
export function porta(estado) {
  if (estado === 'erro') return `<div class="card porta">${ic('triangle-alert', 'g')}<h3>Não deu para conferir o seu acesso agora</h3>
      <p class="mudo">Confira a conexão e tente de novo. O conteúdo abre assim que o servidor responder.</p>
      <div class="acoes"><button class="btn acao" onclick="location.reload()">${ic('refresh-cw')}Tentar de novo</button></div></div>`;
  return estado === 'pro'
    ? `<div class="card porta">${ic('lock', 'g')}<h3>Este conteúdo abre no Pro</h3>
      <p class="mudo">No Pro, abre agora: todas as ilhas, a execução dos negócios e projetos e o método da temporada, com 30 criações e 100 mensagens por dia.</p>
      <div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div></div>`
    : `<div class="card porta">${ic('lock', 'g')}<h3>Conteúdo fechado</h3></div>`;
}

// ---------- Deu certo / travei aqui ----------
export function deuCerto({ tipo, ref, titulo, proxima = null, voltarMapa = null }) {
  const feito = C.feito(tipo, ref);
  const travei = `Travei no conteúdo "${titulo}". O passo em que parei foi: [número e nome do passo]. O que eu fiz: [cole o que você fez]. O que apareceu: [cole a mensagem de erro ou descreva a tela]. Me diga a causa mais provável e UMA correção para eu testar. Depois de eu testar, me diga como conferir se deu certo. Não reescreva tudo do zero.`;
  return `<div class="card deu-certo">
      <div><b>${feito ? `${ic('circle-check')} Você já concluiu este conteúdo` : 'Terminou esta etapa?'}</b><p class="fraco">${feito && proxima?.titulo
        ? `Próximo passo: <b>${esc(proxima.titulo)}</b>` : 'Marque como concluído: conta para o seu progresso e para a sua sequência de dias.'}</p></div>
      <div class="acoes">${feito ? '' : `<button class="btn" data-concluir-tipo="${tipo}" data-concluir-ref="${esc(ref)}"${voltarMapa ? ` data-voltar-mapa="${esc(voltarMapa)}"` : ''}>${ic('check')}Deu certo</button>`}
        ${proxima ? `<a class="btn fantasma pequeno" href="${proxima.href}">${esc(proxima.rotulo || 'Próxima etapa')}${ic('arrow-right')}</a>` : ''}
        <button class="btn fantasma pequeno" data-travei>${ic('life-buoy')}Travei aqui</button></div></div>
    <div class="card travei" hidden><h3>Travou? Faça assim</h3>
      <ol class="passos-num"><li>Releia o "como saber que deu certo" do passo em que parou: ele diz o que deveria aparecer.</li>
      <li>Cole este pedido na mesma conversa com a IA, preenchendo os colchetes. Corrija uma coisa por vez e confira.</li>
      <li>Se em 2 tentativas não andar, fale com o suporte no WhatsApp mandando o print.</li></ol>
      ${prompt({ texto: travei, resultado: 'A causa mais provável e uma correção só, com o jeito de conferir.', rotulo: 'Pedido de ajuda para a IA' })}</div>`;
}
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-travei]');
  if (t) { const box = t.closest('.deu-certo').nextElementSibling; box.hidden = !box.hidden; if (!box.hidden) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
  const b = e.target.closest('[data-concluir-tipo]');
  if (!b) return;
  b.disabled = true;
  try {
    const { concluirTipo: tipo, concluirRef: ref } = b.dataset;
    const r = await C.concluir(tipo, ref);
    const missao = tipo === 'missao';
    if (!missao) toast(r.dia?.novo_dia ? `Concluído. Sequência: ${r.dia.streak} ${r.dia.streak === 1 ? 'dia' : 'dias'}.` : 'Concluído.', 'circle-check');
    // Ajustes 3 (Parte 2): a tela não volta ao topo; fica no card do "Deu certo", que agora mostra o próximo passo
    await render();
    document.querySelector('#conteudo .deu-certo')?.scrollIntoView({ block: 'center' });
    // Missão (parte 3.3): primeiro a tela de vitória; ao fechar, o baú, o nível ou a medalha
    if (missao && r.novo !== false) {
      const prox = document.querySelector('#conteudo .deu-certo a.btn.acao');
      await import('./vitoria.js?v=202612231800').then((m) => m.mostrarVitoria(r, ref, prox && { href: prox.getAttribute('href'), rotulo: prox.textContent.trim() }));
    }
    await celebrar(r);
    // Jornada (17/12): terminar a etapa volta ao mapa, próxima ilha pulsando.
    // Vitória, bônus e nível já apareceram antes da volta.
    if (missao && b.dataset.voltarMapa) location.hash = b.dataset.voltarMapa;
  } catch (erro) { b.disabled = false; toast(esc(erro.message), 'triangle-alert'); }
});

// Missão do dia: a próxima missão da jornada da pessoa (pelo que ela já fez e onde parou)
export async function proximaMissao() {
  const { jornadas: js } = await D.jornadas();
  const meu = C.E.perfil?.trilha_recomendada;
  // Ajustes 3 (1.6): quem nunca usou IA (quiz) ou já começou o Do zero termina ele antes; para os outros, ele não entra na fila
  const zero = js.find((x) => x.id === 'claude-do-zero');
  const comecouZero = zero && ((C.E.perfil?.quiz_v3?.p1 || []).includes('nenhuma') || D.missoesDe(zero).some((m) => C.feito('missao', m.id)));
  // Ajustes 3 (Parte 2): depois do Do zero, segue a jornada em que a pessoa está (última missão aberta) e a do primeiro passo
  // do quiz; só então o JARVIS e a jornada do quiz.
  const porHref = (h) => js.find((x) => x.id === (String(h || '').match(/^#\/jornada\/([\w-]+)\/\d+$/) || [])[1]);
  const ultima = porHref(C.lembrado('ultimo')?.href);
  const doQuiz = porHref(C.E.perfil?.quiz_v3?.primeiro_passo?.href);
  const ordem = [comecouZero ? zero : null, ultima, doQuiz, js.find((x) => x.id === 'jarvis'), js.find((x) => x.id === meu),
    ...js.filter((x) => x.id !== 'claude-do-zero')].filter(Boolean);
  for (const j of ordem) {
    const m = D.missoesDe(j).find((x) => !C.feito('missao', x.id));
    // Ilha Pro trancada não é o próximo passo de quem é grátis: segue para outra jornada
    const ilha = m && D.ilhaDe(j, m);
    if (m && C.ilhaAberta(ilha)) return { jornada: j, missao: m, ilha, href: `#/jornada/${j.id}/${m.numero}`, titulo: m.titulo, ondeParou: j === ultima };
  }
  return null;
}

// Botão de PDF (Pro): abre a impressão do navegador, já com o layout limpo de PDF
export function botaoPDF() {
  return C.pro()
    ? `<button type="button" class="btn" onclick="window.print()">${ic('download')}Baixar PDF</button>`
    : `<a class="btn" href="#/planos" title="O PDF é do Pro">${ic('lock')}PDF no Pro</a>`;
}
export const botaoCopiarLink = () => `<button type="button" class="btn fantasma" data-copiar="${esc(location.href)}">${ic('link')}Copiar link</button>`;

// ---------- Estrelas e salvar (Ajustes 3, 1.3 e 1.4) ----------
// Pedido do Pedro: "coloque 5 estrelas em todos conteudos no canto dos cards" ("é 5 estrelas e ponto final"): só as 5 estrelas, sem texto.
const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
export const estrelas = (classe = '') => `<span class="estrelas ${classe}" aria-hidden="true">${ESTRELA.repeat(5)}</span>`;
// Botão de salvar no canto de cima, à direita (fora do link do card: botão dentro de link não é HTML válido)
export function botaoSalvar({ tipo, ref, titulo, href }) {
  const on = C.salvo(tipo, ref);
  return `<button type="button" class="salvar" data-salvar-tipo="${esc(tipo)}" data-salvar-ref="${esc(ref)}" data-salvar-titulo="${esc(titulo)}" data-salvar-href="${esc(href)}"
    aria-pressed="${on}" aria-label="${on ? 'Tirar dos salvos' : 'Salvar'}: ${esc(titulo)}" title="${on ? 'Tirar dos salvos' : 'Salvar'}">${ic('bookmark')}</button>`;
}
export const salvavel = (html, s) => `<div class="salvavel">${html}${botaoSalvar(s)}</div>`;
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-salvar-tipo]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const s = { tipo: b.dataset.salvarTipo, ref: b.dataset.salvarRef, titulo: b.dataset.salvarTitulo, href: b.dataset.salvarHref };
  const ligar = !C.salvo(s.tipo, s.ref);
  b.disabled = true;
  try {
    if (ligar) await C.salvar(s); else await C.tirarSalvo(s.tipo, s.ref);
    $$(`[data-salvar-tipo="${CSS.escape(s.tipo)}"][data-salvar-ref="${CSS.escape(s.ref)}"]`).forEach((x) => {
      x.setAttribute('aria-pressed', String(ligar)); x.title = ligar ? 'Tirar dos salvos' : 'Salvar';
      x.setAttribute('aria-label', `${ligar ? 'Tirar dos salvos' : 'Salvar'}: ${s.titulo}`);
    });
    toast(ligar ? 'Salvo. Está em <a href="#/salvos">Salvos</a>.' : 'Tirado dos salvos.', 'bookmark');
    if (!ligar && location.hash === '#/salvos') render();
  } catch (erro) { toast(esc(erro.message), 'triangle-alert'); }
  b.disabled = false;
});

// ---------- Card de lista (3.7): miniatura 16:9, título com o resultado, 1 linha, tempo, 1 ação ----------
// Com `salvar`, o card ganha o botão de salvar no canto; as 5 estrelas ficam no pé, ao lado da seta.
// nivelTitulo (padrão 3): quem põe o card sob um título de grupo pede 4, para a hierarquia não pular.
export function card({ href, capa, capa640, titulo, linha, meta = [], pe = 'Abrir', feito = false, extra = '', salvar = null, nivelTitulo = 3 }) {
  const T = `h${nivelTitulo}`;
  const a = `<a class="card item" href="${esc(enderecoSeguro(href))}">
    ${capa ? `<div class="midia">${img(capa, capa640 || null, '')}</div>` : ''}
    <div class="item-corpo">${extra}<${T}>${esc(titulo)}</${T}>${linha ? `<p>${esc(linha)}</p>` : ''}
      ${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}
      <div class="item-pe"><span>${esc(pe)}</span><span class="item-pe-dir">${estrelas()}${feito ? `<span class="marca-feito">${ic('circle-check', 'p')}Feito</span>` : ic('arrow-right', 'p')}</span></div></div></a>`;
  return salvar ? salvavel(a, { titulo, href, ...salvar }) : a;
}
export const barra = (feitos, total) => `<div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${feitos}" aria-label="${feitos} de ${total}"><i style="width:${total ? Math.round((feitos / total) * 100) : 0}%"></i></div>`;

// Título da biblioteca é o nome fácil da ferramenta; a frase (nome_curto) é a linha.
const TITULOS_BIBLIOTECA = {
  'guia-grok-bot': 'Grok Bot',
  'guia-muse': 'Muse',
  'guia-nota-fiscal-automatica': 'Nota Fiscal Automática',
  'guia-raspagem-web-para-ia': 'Raspagem Web para IA',
  'modelcontextprotocol-ext-apps': 'MCP Apps',
  'typesafe-ai-skills': 'Skills da TypeSafe',
  'ibelick-skills': 'Skills do ibelick',
  'emilkowalski-skills': 'Skills do Emil Kowalski',
  'phaserjs-skills': 'Skills do Phaser',
  'mattpocock-skills': 'Skills do Matt Pocock',
  'anthropics-skills': 'Skills da Anthropic',
  '3b1b-manim': 'Manim',
  'manimcommunity-manim': 'Manim Community',
  'copilotkit-openbot': 'OpenBot do CopilotKit',
  'nightly-labs-openbot': 'OpenBot do nightly-labs',
  'voltagent-awesome-design-md': 'Awesome Design.md',
  'saifyxpro-ui-ux-design-pro-skill': 'UI/UX Design Pro Skill',
  'nextlevelbuilder-ui-ux-pro-max-skill': 'UI/UX Pro Max Skill',
  'mvanhorn-last30days-skill': 'Last 30 Days Skill',
  'vps-gratis-na-oracle': 'Oracle Cloud',
  'code-mode-para-mcp': 'Code Mode para MCP',
};
const PALAVRAS_BIBLIOTECA = {
  mcp: 'MCP', cli: 'CLI', ui: 'UI', ux: 'UX', ia: 'IA', ai: 'AI', sdk: 'SDK', api: 'API',
  tts: 'TTS', svg: 'SVG', gsap: 'GSAP', ecc: 'ECC', json: 'JSON', md: 'MD', ppt: 'PPT',
  gsd: 'GSD', bmad: 'BMAD', adhd: 'ADHD', ugc: 'UGC', vps: 'VPS', tm: 'TM', jev: 'JEV',
  a2ui: 'A2UI', gbrain: 'GBrain', openclaw: 'OpenClaw', openbot: 'OpenBot',
  opencode: 'OpenCode', openjarvis: 'OpenJarvis', grokbot: 'GrokBot', agentcall: 'AgentCall',
  magicui: 'Magic UI', animateicons: 'Animate Icons', myagents: 'My Agents',
  marketingskills: 'Marketing Skills', hyperframes: 'HyperFrames', langgraph: 'LangGraph',
  genoffice: 'GenOffice', zeroprep: 'ZeroPrep', markitdown: 'MarkItDown', crawl4ai: 'Crawl4AI',
  genai: 'GenAI', xyflow: 'XYFlow', shadcn: 'shadcn', vibeconf: 'VibeConf', textbee: 'TextBee',
  gstack: 'GStack', comfyui: 'ComfyUI', voicestudio: 'VoiceStudio', kittentts: 'KittenTTS',
  adapttable: 'AdaptTable', method: 'Method',
};
export const tituloBiblioteca = (x) => TITULOS_BIBLIOTECA[x.slug] || (x.nome.includes('/')
  ? x.nome.split('/').pop().split(/[-_]+/).filter(Boolean)
    .map((p) => PALAVRAS_BIBLIOTECA[p.toLowerCase()] || (/[A-Z]/.test(p) ? p : p[0].toUpperCase() + p.slice(1)))
    .join(' ')
  : x.nome);


// Links relacionados (biblioteca, projetos, guias), pelo que cada um faz
export async function relacionados(links = {}) {
  const [bib, pro, gui] = await Promise.all([D.biblioteca(), D.projetos(), D.guias()]);
  const l = [];
  for (const s of links.projetos || []) { const p = pro.itens.find((x) => x.slug === s); if (p) l.push(`<li><a href="#/projetos/${p.slug}">${esc(p.titulo)}</a> <span>· projeto pronto</span></li>`); }
  for (const s of links.guias || []) { const g = gui.guias.find((x) => x.slug === s); if (g) l.push(`<li><a href="#/guias/${g.slug}">${esc(g.titulo)}</a> <span>· guia</span></li>`); }
  for (const s of links.biblioteca || []) { const b = bib.itens.find((x) => x.nome === s || x.slug === s); if (b) l.push(`<li><a href="#/biblioteca/${b.slug}">${esc(b.nome_curto || b.nome)}</a> <span>· ${esc(b.o_que_e)}</span></li>`); }
  return l.length ? `<ol class="fb-links">${l.join('')}</ol>` : '';
}

// Botão de ação externa ou interna
// Link discreto no fim da página (ex.: "Abrir no GitHub"), fora dos botões do topo
export function linksFinais(acoes = []) {
  const l = acoes.filter((a) => a?.url);
  return l.length ? `<p class="links-finais">${l.map((a) => `<a href="${esc(enderecoSeguro(a.url))}" target="_blank" rel="noopener">${ic('github', 'p')}${esc(a.rotulo)}${ic('external-link', 'p')}</a>`).join('')}</p>` : '';
}
export const ehGithub = (a) => /github/i.test(`${a?.rotulo || ''} ${a?.url || ''}`) && /github\.com/i.test(a?.url || '');
export function botaoAcao(a, classe = 'btn') {
  if (!a?.url) return '';
  const endereco = enderecoSeguro(a.url);
  const ext = endereco.startsWith('https://');
  return `<a class="${classe}" href="${esc(endereco)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${ic(ext ? 'external-link' : 'arrow-right')}${esc(a.rotulo)}</a>`;
}
// Texto curto em markdown sem o <p> de fora
export const mdl = (t) => md(t || '').replace(/^<p>|<\/p>$/g, '');
export const mdTexto = (t) => md(t || '');
