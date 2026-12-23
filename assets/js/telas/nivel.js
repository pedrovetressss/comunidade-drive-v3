// Seu nível (ARQUITETURA 3.3 e 3.14) e o certificado de nível (Pro).
import { MARCA } from '../marca.js?v=202612232500';
import { esc, ic, img, v640, data, src, selo } from '../ui.js?v=202612232500';
import * as C from '../conta.js?v=202612232500';
import * as D from '../dados.js?v=202612232500';
import * as F from './forbia.js?v=202612232500';
import { cssDaTela } from '../ui.js?v=202612232500';
await cssDaTela(import.meta.url);

export async function linhaNivel() {
  const niv = await D.niveis();
  const n = C.nivel();
  const atual = niv.niveis[n - 1];
  const prox = niv.niveis[n];
  // O nível sobe por missões concluídas (todas as jornadas), a mesma conta do servidor
  const total = C.missoesFeitas();
  const faltam = prox ? Math.max(0, prox.missoes_acumuladas - total) : 0;
  const txt = !prox ? 'Você está no progresso mais alto. Agora é ensinar e ajudar outras pessoas.'
    : faltam ? `Conclua mais ${faltam} ${faltam === 1 ? 'etapa' : 'etapas'} para chegar a ${prox.nome}` : `a próxima etapa concluída confirma ${prox.nome}`;
  const base = Math.min(atual.missoes_acumuladas, total);
  const alvo = prox ? prox.missoes_acumuladas : base;
  return { niv, n, atual, prox, total, faltam, txt, feitos: Math.min(total, alvo) - base, alvoN: alvo - base };
}

// ---------- Nível em destaque visual (componente reutilizável) ----------
// Selo com a arte do nível que já existe no app + número grande, barra e contagem curta:
// o visual substitui a frase corrida que explicava o progresso em cada tela.
// Tamanhos: 'g' (tela Seu nível), 'm' (cards de Você/Conquistas), 'p' (Perfil).
// Com href vira link; sem href é só apresentação. A conta continua a de linhaNivel().
export function seloNivelHTML(nivel, classe = '') {
  // nv-arte-N: enquadramento da arte no círculo, um por nível (o personagem muda de lado
  // em cada arte; com um corte só ele saía da foto). Posições no v3.css.
  return `<span class="nivel-selo nv-arte-${nivel.n} ${classe}" aria-hidden="true">${img(nivel.capa, v640(nivel.capa), '')}<b class="nivel-selo-n">${nivel.n}</b></span>`;
}
const faltamTxt = (L) => !L.prox ? 'progresso mais alto'
  : L.faltam ? `faltam <b class="nv-num">${L.faltam}</b> ${L.faltam === 1 ? 'etapa' : 'etapas'} para <b>${esc(L.prox.nome)}</b>`
  : `a próxima etapa confirma <b>${esc(L.prox.nome)}</b>`;
export function nivelVisualHTML(L, { tamanho = 'm', href = '', titulo = false } = {}) {
  const pct = L.prox ? (L.alvoN ? Math.round((L.feitos / L.alvoN) * 100) : 0) : 100;
  const nome = titulo ? `<h1 class="nivel-nome">${esc(L.atual.nome)}</h1>` : `<span class="nivel-nome">${esc(L.atual.nome)}</span>`;
  const corpo = `${seloNivelHTML(L.atual)}
    <span class="nivel-corpo">
      <span class="nivel-rot">Progresso ${L.n} de 5${C.E.verComo ? ' · simulação do admin' : ''}</span>
      ${nome}
      <span class="barra nivel-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${L.prox ? L.alvoN : 1}" aria-valuenow="${L.prox ? L.feitos : 1}" aria-label="${esc(L.txt)}"><i style="width:${pct}%"></i></span>
      <span class="nivel-pe"><b class="nv-num">${L.total}</b> ${L.total === 1 ? 'etapa concluída' : 'etapas concluídas'}<span class="nivel-ponto" aria-hidden="true">·</span>${faltamTxt(L)}</span>
    </span>${href ? ic('chevron-right') : ''}`;
  return href
    ? `<a class="nivel-visual nv-${tamanho}" href="${href}" aria-label="Seu progresso: ${L.n}, ${esc(L.atual.nome)}. ${esc(L.txt)}">${corpo}</a>`
    : `<div class="nivel-visual nv-${tamanho}">${corpo}</div>`;
}
// Chip do topo: o mesmo selo, pequeno, levando à tela Seu nível
export function nivelChipHTML(L) {
  return `<a class="nivel-chip" href="#/nivel" title="Seu progresso" aria-label="Progresso ${L.n}, ${esc(L.atual.nome)}. ${esc(L.txt)} Ver seu progresso">
    ${seloNivelHTML(L.atual, 'nv-chip-selo')}
    <span class="nivel-chip-txt"><b>${esc(L.atual.nome)}</b><small>Progresso ${L.n} de 5${L.prox && L.faltam ? ` · faltam ${L.faltam}` : ''}</small></span></a>`;
}
// Escada compacta dos 5 títulos (Como funciona): número, nome e limiar, sem frase corrida
export function escadaMiniHTML(L) {
  return `<ol class="escada-mini" aria-label="Seu título no perfil sobe com 4, 7, 12 e 20 etapas concluídas">${L.niv.niveis.map((x) => `<li class="${x.n === L.atual.n ? 'atual' : ''} ${x.n < L.atual.n ? 'feito' : ''}">
      <span class="escada-mini-n">${x.n}</span><b>${esc(x.nome)}</b>
      <small>${x.missoes_acumuladas ? `${x.missoes_acumuladas} etapas` : 'ao entrar'}</small></li>`).join('')}</ol>`;
}

// Os 5 títulos (parte 3.3): o nível é só título, pelo número de missões concluídas
function escada(L) {
  const { niv, atual } = L;
  return `<section class="secao">
    <h2>Os 5 títulos</h2><div class="escada">${niv.niveis.map((x) => `<div class="card degrau ${x.n === atual.n ? 'atual' : ''} ${x.n > atual.n + 1 ? 'longe' : ''}">
        <div class="midia nv-arte-${x.n}">${img(x.capa, v640(x.capa), '')}<b class="degrau-n" aria-hidden="true">${x.n}</b></div>${x.n === atual.n ? '<span class="etiqueta-voce">Você está aqui</span>' : ''}<b>${esc(x.nome)}</b>
        <small class="fraco">${x.missoes_acumuladas ? `${x.missoes_acumuladas} etapas` : 'Ao entrar'}</small></div>`).join('')}</div></section>`;
}
// As medalhas que a pessoa já tem (a lista completa fica em Conquistas)
async function medalhas() {
  const conq = await D.conquistas();
  const minhas = conq.grupos.flatMap((g) => g.badges).filter((b) => C.E.badges.has(b.id));
  return `<section class="secao"><div class="secao-cab"><h2>Suas medalhas</h2><a href="#/conquistas">Ver todas${ic('arrow-right', 'p')}</a></div>
    ${minhas.length ? `<div class="badges">${minhas.map((b) => `<div class="card badge"><span class="badge-ic">${ic(b.icone || 'trophy')}</span><span><b>${esc(b.nome)}</b><small class="fraco">${esc(b.descricao)}</small></span></div>`).join('')}</div>`
      : '<p class="mudo">A primeira chega quando você conquista uma ilha inteira ou completa 3 dias seguidos. As de etapas vêm com 10, 25 e 50.</p>'}</section>`;
}

export async function nivel() {
  const L = await linhaNivel();
  const { niv, atual, prox } = L;
  return {
    titulo: 'Seu progresso',
    html: `<section class="card pad nivel-topo">
        ${nivelVisualHTML(L, { tamanho: 'g', titulo: true })}
        <p class="mudo nivel-frase">${esc(atual.frase)}</p>
        ${niv.intro ? `<p class="fraco">${esc(niv.intro)}</p>` : ''}
        <p class="mudo">Você sobe com etapas concluídas de qualquer jornada: 4, 7, 12 e 20. São 129 etapas em 38 ilhas e 13 jornadas, o nível nunca desce e não existe ponto. O certificado de progresso abre no Pro a partir de Praticante, com 4 etapas.</p>
        <p class="nivel-certs">${C.pro() ? `<a href="#/certificado">${ic('award', 'p')} Certificado de progresso</a><a href="#/certificado/engenharia">${ic('award', 'p')} Certificado de Engenharia de IA</a>` : `<a href="#/planos">${ic('lock', 'p')} Certificados no Pro</a>`}</p></section>
      ${await medalhas()}
      ${escada(L)}`,
  };
}

// ---------- Certificados (Pro) ----------
// Dois certificados com a mesma folha: o de nível (o nível na comunidade) e Engenharia de IA (curso completo).
// Arte do Magnific (fundo com moldura guilhochê e o selo dourado, sem texto); todo o texto é HTML, para sair nítido no PDF.
const dataLonga = (d = new Date()) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const FUNDO = 'assets/midia/certificado/fundo.webp';
function folha({ titulo, nome, texto, seloTxt, info, previa, admin, emitido = null }) {
  return `<article class="cert${previa ? ' previa' : ''}${admin ? ' do-admin' : ''}" aria-label="${esc(titulo)}">
    <img class="cert-fundo" src="${src(FUNDO.replace('.webp', '-900.webp'))}" srcset="${src(FUNDO.replace('.webp', '-900.webp'))} 900w, ${src(FUNDO)} 1800w" sizes="(max-width: 1000px) 100vw, 960px" alt="" decoding="async">
    <div class="cert-corpo">
      <div class="cert-marca"><span>${esc(MARCA.nome)}</span></div>
      <p class="cert-kicker">Certificado</p>
      <h2 class="cert-titulo">${esc(titulo)}</h2>
      <span class="cert-fio" aria-hidden="true"></span>
      <p class="cert-certifica">Certificamos que</p>
      <p class="cert-nome">${esc(nome)}</p>
      <p class="cert-texto">${texto}</p>
      <div class="cert-pe">
        <div class="cert-dado"><span>Emitido em</span><b>${emitido ? dataLonga(new Date(emitido.emitido_em)) : '—'}</b></div>
        ${selo(seloTxt, 'cert-selo')}
        <div class="cert-dado"><span>${esc(info[0])}</span><b>${esc(info[1])}</b></div>
      </div>
      ${emitido ? `<p class="cert-codigo">Código de verificação: <b>${esc(emitido.codigo)}</b> · Confira em ${esc(urlVerificacao(emitido.codigo))}</p>` : ''}
    </div>
    ${previa ? `<span class="cert-previa">${esc(previa)}</span>` : ''}${admin ? '<span class="cert-admin nao-imprime">Prévia do admin</span>' : ''}
  </article>`;
}
// No PDF, a folha é A4 deitada e sem margem (o app tira esta regra na próxima tela)
function montarCert() {
  const st = document.createElement('style');
  st.id = 'pagina-impressa';
  st.textContent = '@page { size: A4 landscape; margin: 0; }';
  document.head.append(st);
}
// Anexo: as missões que comprovam o certificado (vira a 2ª página do PDF)
function anexo(titulo, grupos) {
  return `<section class="card pad cert-anexo"><h2>${esc(titulo)}</h2>
    <div class="cert-anexo-grade">${grupos.map((g) => `<div><h3>${esc(g.titulo)}</h3><ul>${g.itens.map((x) => `<li class="${x.ok ? 'ok' : ''}">${ic(x.ok ? 'circle-check' : 'circle-dot', 'p')}${esc(x.txt)}</li>`).join('')}</ul></div>`).join('')}</div></section>`;
}
const urlVerificacao = (codigo) => `${location.origin}${location.pathname}#/verificar/${encodeURIComponent(codigo)}`;
function abasCert(atual, podeBaixar = false) {
  const a = (h, t, k) => `<a class="btn ${k === atual ? 'acao' : 'fantasma'}" href="${h}"${k === atual ? ' aria-current="page"' : ''}>${t}</a>`;
  return `<div class="acoes nao-imprime cert-acoes">${F.voltarSimples('#/nivel')}${a('#/certificado', 'Progresso', 'drive')}${a('#/certificado/engenharia', 'Engenharia de IA', 'eng')}
    ${podeBaixar ? `<button class="btn" onclick="window.print()">${ic('download')}Baixar em PDF</button>` : ''}
    <a class="btn fantasma" href="#/verificar">Verificar um código</a></div>`;
}
// Emissão pelo servidor quando elegível: nome, data e código vêm da emissão.
// Sem emissão (prévia ou falha), a folha não baixa como se fosse emitida.
async function emitirSeElegivel(tipo, elegivel) {
  if (!elegivel || C.admin()) return { emitido: null, erro: null };
  try { return { emitido: await C.emitirCertificado(tipo), erro: null }; }
  catch (erro) { console.warn('Não deu para emitir o certificado agora.', erro); return { emitido: null, erro }; }
}
const avisoEmissao = (emitido, erro, previa) => emitido
  ? `<p class="ok-msg nao-imprime">${ic('circle-check', 'p')} Certificado emitido. Código <b>${esc(emitido.codigo)}</b> — qualquer pessoa confere em <a href="#/verificar/${esc(encodeURIComponent(emitido.codigo))}">#/verificar/${esc(emitido.codigo)}</a>.</p>`
  : erro ? `<p class="aviso-nome nao-imprime">${ic('triangle-alert', 'p')} Não deu para emitir agora. A folha abaixo é só prévia e não baixa como certificado emitido. Tente de novo em instantes.</p>`
  : previa ? `<p class="aviso-nome nao-imprime">${ic('info', 'p')} ${esc(previa)}. A prévia não baixa como certificado emitido.</p>` : '';
const nomeDoMembro = () => (C.E.perfil?.nome || '').trim();
const avisoNome = () => (nomeDoMembro() ? '' : `<p class="aviso-nome nao-imprime">${ic('info', 'p')} O certificado usa o nome do seu perfil. <a href="#/perfil">Coloque seu nome completo</a> antes de baixar.</p>`);
async function portaPro(titulo, texto) {
  return { titulo, html: `${F.voltarSimples('#/nivel')}<div class="card porta">${selo('Certificado · Drive AI', 'porta-selo')}<h1 style="font-size:1.75rem">${esc(titulo)}</h1>
    <p class="mudo">${esc(texto)}</p><div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div></div>` };
}

export async function certificado() {
  const [niv, { jornadas: js }] = await Promise.all([D.niveis(), D.jornadas()]);
  const cfg = niv.certificado;
  if (!C.pro()) return portaPro(cfg.titulo, cfg.texto);
  const n = C.admin() ? C.nivel() : C.nivelReal();
  const at = niv.niveis[n - 1];
  const feitas = C.missoesFeitas();
  const libera = niv.niveis[cfg.a_partir_do_nivel - 1];
  const elegivel = n >= cfg.a_partir_do_nivel;
  const previa = !elegivel && !C.admin()
    ? `Prévia · sai quando você chegar a ${libera.nome} (faltam ${Math.max(0, libera.missoes_acumuladas - feitas)} etapas)` : '';
  const { emitido, erro } = await emitirSeElegivel('progresso', elegivel);
  const texto = `chegou ao <b>progresso ${at.n} · ${esc(at.nome)}</b> na Drive AI: ${esc(at.frase.charAt(0).toLowerCase() + at.frase.slice(1))} Foram ${feitas} ${feitas === 1 ? 'etapa prática concluída' : 'etapas práticas concluídas'} com IA.`;
  const grupos = [
    { titulo: 'Jornadas', itens: js.map((j) => { const ms = D.missoesDe(j); const f = ms.filter((m) => C.feito('missao', m.id)).length; return { ok: f === ms.length, txt: `${j.titulo}: ${f} de ${ms.length} etapas` }; }) },
  ];
  return {
    titulo: cfg.titulo,
    classe: 'largo-cert',
    montar: montarCert,
    html: `${abasCert('drive', Boolean(emitido))}${avisoNome()}${avisoEmissao(emitido, erro, previa)}
      ${folha({ titulo: emitido?.titulo || 'Progresso na comunidade', nome: emitido?.nome || nomeDoMembro() || 'Seu nome', texto: emitido?.detalhe ? esc(emitido.detalhe) : texto, seloTxt: 'Certificado de progresso · Drive AI', info: ['Progresso', `${at.n} de 5 · ${at.nome}`], previa: emitido ? '' : (previa || 'Prévia · ainda não emitido'), admin: C.admin(), emitido })}
      ${anexo('O que comprova este certificado', grupos)}`,
  };
}

export async function certificadoEngenharia() {
  const [niv, j] = await Promise.all([D.niveis(), D.jornada('engenharia-de-ia')]);
  const cfg = niv.certificado.engenharia;
  if (!C.pro()) return portaPro(cfg.titulo, cfg.texto);
  const ilhas = j.ilhas.filter((i) => cfg.ilhas.includes(i.id));
  const ms = ilhas.flatMap((i) => i.missoes);
  const feitas = ms.filter((m) => C.feito('missao', m.id)).length;
  const completo = feitas === ms.length;
  const previa = !completo && !C.admin() ? `Prévia · sai quando você concluir as ilhas 1 a 6 (faltam ${ms.length - feitas} de ${ms.length} etapas)` : '';
  const { emitido, erro } = await emitirSeElegivel('engenharia', completo);
  const sessoes = ilhas.reduce((a, i) => a + (i.sessoes || 0), 0);
  const texto = `concluiu a <b>Engenharia de IA</b>, o curso completo da Drive AI: ${ilhas.length} ilhas, de Fundamentos a Especialização, com ${ms.length} etapas e ${sessoes} sessões de estudo, construindo RAG, agentes, avaliação, segurança e produção.`;
  const grupos = j.ilhas.map((i) => ({ titulo: i.titulo, itens: i.missoes.map((m) => ({ ok: C.feito('missao', m.id), txt: `Etapa ${m.numero} · ${m.titulo}` })) }));
  return {
    titulo: cfg.titulo,
    classe: 'largo-cert',
    montar: montarCert,
    html: `${abasCert('eng', Boolean(emitido))}${avisoNome()}${avisoEmissao(emitido, erro, previa)}
      ${folha({ titulo: emitido?.titulo || 'Engenharia de IA', nome: emitido?.nome || nomeDoMembro() || 'Seu nome', texto: emitido?.detalhe ? esc(emitido.detalhe) : texto, seloTxt: 'Curso completo · Engenharia de IA · Drive AI', info: ['Carga do curso', `${sessoes} sessões de estudo`], previa: emitido ? '' : (previa || 'Prévia · ainda não emitido'), admin: C.admin(), emitido })}
      ${anexo('O que comprova este certificado', grupos)}`,
  };
}

// Verificação pública: sem conta, pelo código do link ou digitado na tela.
export async function verificar(codigo = '') {
  let resultado = '';
  if (codigo) {
    try {
      const r = await C.verificarCertificado(codigo);
      resultado = r && (r.codigo || r.nome)
        ? `<div class="card pad"><p class="ok-msg">${ic('circle-check', 'p')} Certificado válido.</p>
            <p><b>${esc(r.nome || '')}</b> · ${esc(r.titulo || r.tipo || '')}</p>
            <p class="mudo">Emitido em ${r.emitido_em ? dataLonga(new Date(r.emitido_em)) : '—'} · código <b>${esc(r.codigo || codigo)}</b>${r.detalhe ? `<br>${esc(r.detalhe)}` : ''}</p></div>`
        : `<div class="card pad"><p class="erro" role="alert">Código não encontrado. Confira se digitou igual ao do certificado.</p></div>`;
    } catch (erro) {
      console.warn('Verificação de certificado indisponível.', erro);
      resultado = `<div class="card pad"><p class="erro" role="alert">Não deu para verificar agora. Confira a conexão e tente de novo.</p></div>`;
    }
  }
  return {
    titulo: 'Verificar certificado',
    classe: 'estreito',
    html: `<header class="cab"><h1>Verificar certificado</h1><p>Digite o código que está na folha do certificado. Não precisa de conta.</p></header>
      <form class="card pad" id="f-verificar" style="display:grid;gap:14px">
        <div class="campo"><label for="v-codigo">Código de verificação</label>
        <input type="text" id="v-codigo" value="${esc(codigo || '')}" autocomplete="off" placeholder="Ex.: DRIVE-2026-XXXXXX"></div>
        <div class="acoes"><button class="btn acao" type="submit">Verificar</button></div>
      </form>
      <div style="margin-top:16px">${resultado}</div>`,
    montar: (el, sinal) => {
      el.querySelector('#f-verificar')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = el.querySelector('#v-codigo').value.trim();
        if (v) location.hash = `#/verificar/${encodeURIComponent(v)}`;
      }, { signal: sinal });
    },
  };
}
