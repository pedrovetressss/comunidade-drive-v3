// Peças do modelo Forbia (ARQUITETURA 3.7, C-FORBIA, C-COPY), usadas por etapa, guia, projeto, ferramenta,
// mapa e etapa da Engenharia. Regra: só aparece a seção que existe nos dados (lista `secoes`).
import { esc, ic, img, $, $$, toast } from '../ui.js';
import { md } from '../markdown.js';
import * as C from '../conta.js';
import * as D from '../dados.js';
import { celebrar, atualizarSaldo, render } from '../app.js';

let seq = 0;
const uid = (p) => `${p}-${++seq}`;

export const TITULOS = {
  progresso: 'Seu progresso', demo: 'Como funciona', prompt_pronto: 'Prompt pronto', faz_por_voce: 'Em resumo',
  passo_a_passo: 'Passo a passo', resultado_esperado: 'Resultado esperado', boas_praticas: 'Cuidados', entrega: 'Sua entrega',
  no_fim: 'O que você tem no fim', renda: 'Se quiser vender isso', antes_de_comecar: 'Entenda em 1 min', depois: 'Para ir além',
};

export function voltar(href, rotulo) { return `<a class="trilha-voltar" href="${href}">${ic('chevron-left', 'p')}${esc(rotulo)}</a>`; }

export function capa({ titulo, objetivo, midia = '', meta = [], acoes = '', voltarHTML = '' }) {
  return `<header class="capa" id="topo">${voltarHTML}
    ${midia ? `<div class="midia chanfro">${midia}</div>` : ''}
    <h1>${esc(titulo)}</h1>
    ${objetivo ? `<p class="objetivo">${md(objetivo).replace(/^<p>|<\/p>$/g, '')}</p>` : ''}
    ${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}
    ${acoes ? `<div class="acoes">${acoes}</div>` : ''}</header>`;
}
export const metaItem = (icone, texto) => (texto ? `<span>${ic(icone)}${esc(texto)}</span>` : '');

export function bloco(id, conteudo, titulo = TITULOS[id]) {
  return `<section class="bloco" id="s-${id}" data-indice="${esc(titulo || '')}">${titulo ? `<h2>${esc(titulo)}</h2>` : ''}${conteudo}</section>`;
}

export const demo = (lista) => (lista?.length ? `<ol class="demo">${lista.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>` : '');

// Prompt com o resultado esperado em cima (o "o que volta")
export function prompt({ texto, resultado, rotulo = 'Prompt para colar no Claude, no ChatGPT ou no Gemini' }) {
  const id = uid('p');
  return `<div class="prompt">${resultado ? `<div class="prompt-volta">${ic('circle-check')}<span><b>O que volta:</b> ${esc(resultado)}</span></div>` : ''}
    <div class="prompt-cab"><span>${esc(rotulo)}</span><button type="button" class="btn pequeno" data-copiar="#${id}">${ic('copy')}Copiar</button></div>
    <pre id="${id}">${esc(texto)}</pre></div>`;
}
// No passo em que entra o prompt pronto (que já aparece inteiro no bloco "Prompt pronto"), só a referência e o botão
export const promptRef = (texto) => `<div class="prompt-ref">${ic('copy', 'p')}<span>Aqui entra o <b>prompt pronto</b> do começo da página.</span><button type="button" class="btn pequeno" data-copiar="${esc(texto)}">${ic('copy')}Copiar</button></div>`;
export const cmd = (t) => { const id = uid('c'); return `<pre class="cmd" id="${id}">${esc(t)}</pre><button type="button" class="btn pequeno fantasma" data-copiar="#${id}" style="margin-top:6px">${ic('copy')}Copiar</button>`; };

const lista = (arr) => `<ul>${arr.map((x) => `<li>${md(x).replace(/^<p>|<\/p>$/g, '')}</li>`).join('')}</ul>`;

// Faz / precisa / testes lado a lado (C-COPY): blocos curtos, não seções em fila
export function trio({ faz, naoFaz, precisa, testes }) {
  const partes = [];
  if (faz?.length) partes.push(`<div><h3>${ic('target', 'p')}O que faz por você</h3>${lista(faz)}${naoFaz?.length ? `<div class="nao"><b>Não faz:</b> ${naoFaz.map((x) => esc(x)).join(' ')}</div>` : ''}</div>`);
  if (precisa) partes.push(`<div><h3>${ic('list-checks', 'p')}O que você precisa</h3>${precisa}</div>`);
  if (testes?.length) partes.push(`<div><h3>${ic('flag', 'p')}Primeiros testes</h3>${lista(testes)}</div>`);
  return partes.length ? `<div class="trio">${partes.join('')}</div>` : '';
}
export function precisaDL(p) {
  if (!p) return '';
  const linhas = [['Contas', p.contas], ['Antes', p.antes], ['Custo', p.custo], ['Tempo', p.tempo]].filter(([, v]) => v);
  return `<dl class="precisa">${p.contas_md ? `<div class="texto-md">${md(p.contas_md)}</div>` : ''}${linhas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}

export function recolhe(titulo, html, { aberto = false, icone = 'chevron-down' } = {}) {
  return `<details class="recolhe"${aberto ? ' open' : ''}><summary>${esc(titulo)}${ic(icone)}</summary><div class="dentro texto-md">${html}</div></details>`;
}

export function comoSaber(t, rotulo = 'Como saber que deu certo') {
  return t ? `<p class="como-saber">${ic('circle-check')}<span><em>${rotulo}</em>${esc(t)}</span></p>` : '';
}

// Índice "Nesse material" (sai das seções presentes na página)
export function indice() {
  return `<aside class="indice" aria-label="Nesse material"><b>Nesse material</b><ol id="indice-lista"></ol></aside>`;
}
export function montarIndice(raizEl) {
  const secs = $$('.bloco[data-indice]', raizEl).filter((s) => s.dataset.indice);
  const ol = $('#indice-lista', raizEl);
  const movel = $('.indice-movel', raizEl);
  const itens = secs.map((s) => `<li><a href="#${s.id}" data-ir="${s.id}">${esc(s.dataset.indice)}</a></li>`).join('');
  if (ol) ol.innerHTML = itens;
  if (movel) movel.innerHTML = secs.length >= 4 ? `<details class="recolhe"><summary>Nesse material${ic('chevron-down')}</summary><div class="dentro"><ol style="list-style:none;padding:0">${itens}</ol></div></details>` : '';
  if (secs.length < 4 && ol) ol.closest('.indice').hidden = true;
  raizEl.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ir]');
    if (!a) return;
    e.preventDefault();
    document.getElementById(a.dataset.ir)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if ('IntersectionObserver' in window && ol) {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => { if (en.isIntersecting) $$('a', ol).forEach((a) => a.classList.toggle('aqui', a.dataset.ir === en.target.id)); });
    }, { rootMargin: '-20% 0px -70% 0px' });
    secs.forEach((s) => io.observe(s));
  }
}

// ---------- Trava do Free: abrir o passo a passo usa 1 dos 3 do dia ----------
export function precisaAbrir(tipo, ref) {
  return !C.pro() && !C.abertoHoje(tipo, ref) && !C.feito(tipo, ref);
}
export function porta(tipo, ref) {
  const s = C.saldo();
  if (s <= 0) {
    return `<div class="card porta">${ic('lock', 'g')}<h3>Você já abriu 3 conteúdos hoje</h3>
      <p class="mudo">O passo a passo deste conteúdo abre amanhã, ou agora com o Pro. Capa, resumo e listas continuam abertos.</p>
      <div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a><a class="btn" href="#/1-minuto">Ler um insight enquanto isso</a></div></div>`;
  }
  return `<div class="card porta">${ic('lock-open', 'g')}<h3>Abrir o passo a passo</h3>
    <p class="mudo">Usa 1 dos ${C.E.acessos.limite || 3} conteúdos de hoje. Você tem <b>${s}</b>. Reabrir hoje não conta de novo.</p>
    <button class="btn acao" data-abrir-tipo="${tipo}" data-abrir-ref="${esc(ref)}">${ic('lock-open')}Abrir o passo a passo</button></div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-abrir-tipo]');
  if (!b) return;
  b.disabled = true;
  try {
    const r = await C.abrir(b.dataset.abrirTipo, b.dataset.abrirRef);
    atualizarSaldo();
    if (!r.permitido) toast('O limite de hoje acabou. Volte amanhã ou veja o Pro.', 'lock');
    render();
  } catch (erro) { b.disabled = false; toast(esc(erro.message), 'triangle-alert'); }
});

// ---------- Deu certo / travei aqui ----------
export function deuCerto({ tipo, ref, titulo, comEntrega = false }) {
  const feito = C.feito(tipo, ref);
  const travei = `Travei no conteúdo "${titulo}". O passo em que parei foi: [número e nome do passo]. O que eu fiz: [cole o que você fez]. O que apareceu: [cole a mensagem de erro ou descreva a tela]. Me diga a causa mais provável e UMA correção para eu testar. Depois de eu testar, me diga como conferir se deu certo. Não reescreva tudo do zero.`;
  return `<div class="card deu-certo">
      <div><b>${feito ? `${ic('circle-check')} Você já concluiu este conteúdo` : 'Chegou ao fim?'}</b><p class="fraco">${comEntrega ? 'Registre a entrega abaixo: ela conta para o seu nível.' : 'Marque como concluído: conta para a sua sequência de dias.'}</p></div>
      <div class="acoes">${feito || comEntrega ? '' : `<button class="btn" data-concluir-tipo="${tipo}" data-concluir-ref="${esc(ref)}">${ic('check')}Deu certo</button>`}
        <button class="btn fantasma" data-travei>${ic('life-buoy')}Travei aqui</button></div></div>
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
    const r = await C.concluir(b.dataset.concluirTipo, b.dataset.concluirRef);
    toast(r.dia?.novo_dia ? `Concluído. Sequência: ${r.dia.streak} ${r.dia.streak === 1 ? 'dia' : 'dias'}.` : 'Concluído.', 'circle-check');
    await celebrar(r);
    render();
  } catch (erro) { b.disabled = false; toast(esc(erro.message), 'triangle-alert'); }
});

// ---------- Entrega (fim da etapa; "Usei isso" em guia e projeto; entrega livre em Seu nível) ----------
export async function formEntrega({ refTipo, ref, pedido, exemplo, tipo = 'qualquer', titulo = 'Sua entrega' }) {
  const niv = await D.niveis();
  const ja = C.E.entregas.filter((x) => x.ref_tipo === refTipo && x.ref === ref);
  const perguntas = niv.tipos_de_entrega.filter((t) => t.pergunta);
  const campo = (c, extra = '') => `<div class="campo"><label for="e-${c.id}">${esc(c.rotulo)}</label>${extra}<small>${esc(c.ajuda)}</small></div>`;
  const cs = Object.fromEntries(niv.entrega.campos.map((c) => [c.id, c]));
  return `<div class="card entrega" id="form-entrega">
    ${ja.length ? `<p class="ok-msg">${ic('circle-check')} Você já registrou ${ja.length === 1 ? 'uma entrega' : `${ja.length} entregas`} aqui. Pode registrar outra, se fez algo novo.</p>` : ''}
    ${pedido ? `<p>${esc(pedido)}</p>` : ''}
    ${exemplo ? `<div class="exemplo"><b>Exemplo de entrega boa:</b> ${esc(exemplo)}</div>` : ''}
    <form data-entrega data-ref-tipo="${refTipo}" data-ref="${esc(ref)}" data-tipo="${tipo}" novalidate style="display:grid;gap:14px">
      ${campo(cs.link, '<input type="url" id="e-link" inputmode="url" placeholder="https://">')}
      ${campo(cs.print, `<div class="arquivo"><input type="file" id="e-print" accept="image/png,image/jpeg,image/webp"><label for="e-print" class="btn pequeno">${ic('image')}Escolher o print</label><span class="fraco" data-arquivo-nome>Nenhum print escolhido</span></div>`)}
      ${campo(cs.fiz, '<input type="text" id="e-fiz" maxlength="400">')}
      ${campo(cs.ia_fez, '<input type="text" id="e-ia_fez" maxlength="400">')}
      ${campo(cs.conferi, '<input type="text" id="e-conferi" maxlength="400">')}
      <fieldset style="border:0;padding:0;margin:0;display:grid;gap:8px"><legend class="fraco" style="margin-bottom:6px">Marque se for o caso (ajuda a subir de nível):</legend>
        ${perguntas.map((p) => `<label class="marcar"><input type="checkbox" value="${p.id}" ${p.id === tipo ? 'checked' : ''}>${esc(p.pergunta)}</label>`).join('')}</fieldset>
      <p class="erro" role="alert" hidden></p>
      <div class="acoes"><button class="btn acao" type="submit">${ic('send')}Registrar entrega</button><span class="fraco">${esc(niv.entrega.minimo)}</span></div>
    </form></div>`;
}
document.addEventListener('change', (e) => {
  if (e.target.id !== 'e-print') return;
  const nome = e.target.closest('.arquivo')?.querySelector('[data-arquivo-nome]');
  if (nome) nome.textContent = e.target.files[0]?.name || 'Nenhum print escolhido';
});
const ORDEM_TIPO = ['ensinar', 'outra_pessoa_usa', 'roda_sozinho', 'qualquer'];
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-entrega]');
  if (!f) return;
  e.preventDefault();
  const msg = $('.erro', f);
  const botao = $('button[type=submit]', f);
  const v = (id) => ($(`#e-${id}`, f)?.value || '').trim();
  const marcados = $$('input[type=checkbox]:checked', f).map((x) => x.value);
  const tipo = ORDEM_TIPO.find((t) => marcados.includes(t)) || 'qualquer';
  msg.hidden = true; botao.disabled = true;
  try {
    const arq = $('#e-print', f).files[0];
    if (!v('link') && !arq) throw new Error('Falta o link ou o print, e as 3 linhas. É o mínimo para registrar.');
    if ([v('fiz'), v('ia_fez'), v('conferi')].some((x) => x.length < 3)) throw new Error('Preencha as 3 linhas: o que você fez, o que a IA fez e o que você conferiu.');
    const print = arq ? await C.enviarPrint(arq) : null;
    const r = await C.registrarEntrega({ refTipo: f.dataset.refTipo, ref: f.dataset.ref, tipo, link: v('link'), print, fiz: v('fiz'), iaFez: v('ia_fez'), conferi: v('conferi') });
    const prox = await proximaEtapa();
    if (!r?.subiu) toast(`Entrega registrada. ${prox ? `Próximo passo: <a href="${prox.href}">${esc(prox.titulo)}</a>.` : ''}`, 'send', 6000);
    await celebrar(r);
    render();
  } catch (erro) { msg.hidden = false; msg.textContent = erro.message; botao.disabled = false; }
});

// Próxima etapa do mapa da pessoa (Comece aqui primeiro)
export async function proximaEtapa() {
  const m = await D.mapas();
  const meu = C.E.perfil?.trilha_recomendada;
  const ordem = [m.mapas.find((x) => x.id === 'comece-aqui'), m.mapas.find((x) => x.id === meu), ...m.mapas].filter((x) => x && x.etapas?.length);
  for (const mp of ordem) {
    const e = mp.etapas.find((x) => !C.feito('etapa', x.id));
    if (e) return { mapa: mp, etapa: e, href: `#/mapas/${mp.id}/${e.numero}`, titulo: e.titulo };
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

// ---------- Card de lista (3.7): miniatura 16:9, título com o resultado, 1 linha, tempo, 1 ação ----------
export function card({ href, capa, capa640, titulo, linha, meta = [], pe = 'Abrir', feito = false, extra = '' }) {
  return `<a class="card item" href="${href}">
    ${capa ? `<div class="midia">${img(capa, capa640 || null, '')}</div>` : ''}
    <div class="item-corpo">${extra}<h3>${esc(titulo)}</h3>${linha ? `<p>${esc(linha)}</p>` : ''}
      ${meta.length ? `<div class="meta">${meta.join('')}</div>` : ''}
      <div class="item-pe"><span>${esc(pe)}</span>${feito ? `<span class="marca-feito">${ic('circle-check', 'p')}Feito</span>` : ic('arrow-right', 'p')}</div></div></a>`;
}
export const barra = (feitos, total) => `<div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${feitos}" aria-label="${feitos} de ${total}"><i style="width:${total ? Math.round((feitos / total) * 100) : 0}%"></i></div>`;

// Links relacionados (biblioteca, projetos, guias), pelo que cada um faz
export async function relacionados(links = {}) {
  const [bib, pro, gui] = await Promise.all([D.biblioteca(), D.projetos(), D.guias()]);
  const l = [];
  for (const s of links.projetos || []) { const p = pro.itens.find((x) => x.slug === s); if (p) l.push(`<li>${ic('package', 'p')} <a href="#/projetos/${p.slug}">${esc(p.titulo)}</a> <span class="fraco">· projeto pronto</span></li>`); }
  for (const s of links.guias || []) { const g = gui.guias.find((x) => x.slug === s); if (g) l.push(`<li>${ic('book-open', 'p')} <a href="#/guias/${g.slug}">${esc(g.titulo)}</a> <span class="fraco">· guia</span></li>`); }
  for (const s of links.biblioteca || []) { const b = bib.itens.find((x) => x.nome === s || x.slug === s); if (b) l.push(`<li>${ic('library', 'p')} <a href="#/biblioteca/${b.slug}">${esc(b.nome_curto || b.nome)}</a> <span class="fraco">· ${esc(b.o_que_e)}</span></li>`); }
  return l.length ? `<ul style="list-style:none;padding:0;display:grid;gap:8px">${l.join('')}</ul>` : '';
}

// Botão de ação externa ou interna
export function botaoAcao(a, classe = 'btn') {
  if (!a?.url) return '';
  const ext = /^https?:/.test(a.url);
  return `<a class="${classe}" href="${esc(a.url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${ic(ext ? 'external-link' : 'arrow-right')}${esc(a.rotulo)}</a>`;
}
// Texto curto em markdown sem o <p> de fora
export const mdl = (t) => md(t || '').replace(/^<p>|<\/p>$/g, '');
export const mdTexto = (t) => md(t || '');
