// Seu nível (ARQUITETURA 3.3 e 3.14) e o certificado de nível (Pro).
import { MARCA, logoImg } from '../marca.js?v=202612101202';
import { esc, ic, img, v640, data, src, selo } from '../ui.js?v=202612101202';
import * as C from '../conta.js?v=202612101202';
import * as D from '../dados.js?v=202612101202';
import * as F from './forbia.js?v=202612101202';
import { cssDaTela } from '../ui.js?v=202612101202';
await cssDaTela(import.meta.url);

export async function linhaNivel() {
  const niv = await D.niveis();
  const n = C.nivel();
  const atual = niv.niveis[n - 1];
  const prox = niv.niveis[n];
  // O nível sobe por missões concluídas (todas as jornadas), a mesma conta do servidor
  const total = C.missoesFeitas();
  const faltam = prox ? Math.max(0, prox.missoes_acumuladas - total) : 0;
  const txt = !prox ? 'Você está no nível mais alto. Agora é ensinar e ajudar outras pessoas.'
    : faltam ? `Conclua mais ${faltam} ${faltam === 1 ? 'missão' : 'missões'} para chegar a ${prox.nome}` : `a próxima missão concluída confirma ${prox.nome}`;
  const base = Math.min(atual.missoes_acumuladas, total);
  const alvo = prox ? prox.missoes_acumuladas : base;
  return { niv, n, atual, prox, total, faltam, txt, feitos: Math.min(total, alvo) - base, alvoN: alvo - base };
}

// Os 5 títulos (parte 3.3): o nível é só título, pelo número de missões concluídas
function escada(L) {
  const { niv, atual } = L;
  return `<section class="secao">
    <h2>Os 5 títulos</h2><div class="escada">${niv.niveis.map((x) => `<div class="card degrau ${x.n === atual.n ? 'atual' : ''} ${x.n > atual.n + 1 ? 'longe' : ''}">
        <div class="midia">${img(x.capa, v640(x.capa), '')}</div>${x.n === atual.n ? '<span class="etiqueta-voce">Você está aqui</span>' : ''}<b>${esc(x.nome)}</b>
        <small class="fraco">${x.missoes_acumuladas ? `${x.missoes_acumuladas} missões` : 'Ao entrar'}</small></div>`).join('')}</div></section>`;
}
// As medalhas que a pessoa já tem (a lista completa fica em Conquistas)
async function medalhas() {
  const conq = await D.conquistas();
  const minhas = conq.grupos.flatMap((g) => g.badges).filter((b) => C.E.badges.has(b.id));
  return `<section class="secao"><div class="secao-cab"><h2>Suas medalhas</h2><a href="#/conquistas">Ver todas${ic('arrow-right', 'p')}</a></div>
    ${minhas.length ? `<div class="badges">${minhas.map((b) => `<div class="card badge"><span class="badge-ic">${ic(b.icone || 'trophy')}</span><span><b>${esc(b.nome)}</b><small class="fraco">${esc(b.descricao)}</small></span></div>`).join('')}</div>`
      : '<p class="mudo">A primeira chega quando você conclui a primeira missão.</p>'}</section>`;
}

export async function nivel() {
  const L = await linhaNivel();
  const { niv, atual, prox } = L;
  return {
    titulo: 'Seu nível',
    html: `<section class="nivel-topo">
        <div class="midia chanfro">${img(atual.capa, v640(atual.capa), `Nível ${atual.n}: ${atual.nome}`, { eager: true })}</div>
        <div style="display:grid;gap:10px"><span class="rotulo">Nível ${atual.n} de 5${C.E.verComo ? ' · simulação do admin' : ''}</span><h1>${esc(atual.nome)}</h1>
          <p class="mudo" style="font-size:1.0625rem">${esc(atual.frase)}</p>
          <p><b>${L.total} ${L.total === 1 ? 'missão concluída' : 'missões concluídas'}</b> · ${esc(L.txt)}</p>${prox ? F.barra(L.feitos, L.alvoN) : ''}
          ${niv.intro ? `<p class="fraco">${esc(niv.intro)}</p>` : ''}
          <p class="nivel-certs">${C.pro() ? `<a href="#/certificado">${ic('award', 'p')} Certificado de nível</a><a href="#/certificado/engenharia">${ic('award', 'p')} Certificado de Engenharia de IA</a>` : `<a href="#/planos">${ic('lock', 'p')} Certificados no Pro</a>`}</p></div></section>
      ${await medalhas()}
      ${escada(L)}`,
  };
}

// ---------- Certificados (Pro) ----------
// Dois certificados com a mesma folha: o de nível (o nível na comunidade) e Engenharia de IA (curso completo).
// Arte do Magnific (fundo com moldura guilhochê e o selo dourado, sem texto); todo o texto é HTML, para sair nítido no PDF.
const dataLonga = (d = new Date()) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const FUNDO = 'assets/midia/certificado/fundo.webp';
function folha({ titulo, nome, texto, seloTxt, info, previa, admin }) {
  return `<article class="cert${previa ? ' previa' : ''}${admin ? ' do-admin' : ''}" aria-label="${esc(titulo)}">
    <img class="cert-fundo" src="${src(FUNDO.replace('.webp', '-900.webp'))}" srcset="${src(FUNDO.replace('.webp', '-900.webp'))} 900w, ${src(FUNDO)} 1800w" sizes="(max-width: 1000px) 100vw, 960px" alt="" decoding="async">
    <div class="cert-corpo">
      <div class="cert-marca">${logoImg(26)}<span>${esc(MARCA.nome)}</span></div>
      <p class="cert-kicker">Certificado</p>
      <h2 class="cert-titulo">${esc(titulo)}</h2>
      <span class="cert-fio" aria-hidden="true"></span>
      <p class="cert-certifica">Certificamos que</p>
      <p class="cert-nome">${esc(nome)}</p>
      <p class="cert-texto">${texto}</p>
      <div class="cert-pe">
        <div class="cert-dado"><span>Emitido em</span><b>${dataLonga()}</b></div>
        ${selo(seloTxt, 'cert-selo')}
        <div class="cert-dado"><span>${esc(info[0])}</span><b>${esc(info[1])}</b></div>
      </div>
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
function abasCert(atual) {
  const a = (h, t, k) => `<a class="btn ${k === atual ? 'acao' : 'fantasma'}" href="${h}"${k === atual ? ' aria-current="page"' : ''}>${t}</a>`;
  return `<div class="acoes nao-imprime cert-acoes">${F.voltarSimples('#/nivel')}${a('#/certificado', 'Nível', 'drive')}${a('#/certificado/engenharia', 'Engenharia de IA', 'eng')}
    <button class="btn" onclick="window.print()">${ic('download')}Baixar em PDF</button></div>`;
}
const nomeDoMembro = () => (C.E.perfil?.nome || '').trim();
const avisoNome = () => (nomeDoMembro() ? '' : `<p class="aviso-nome nao-imprime">${ic('info', 'p')} O certificado usa o nome do seu perfil. <a href="#/perfil">Coloque seu nome completo</a> antes de baixar.</p>`);
async function portaPro(titulo, texto) {
  return { titulo, html: `${F.voltarSimples('#/nivel')}<div class="card porta">${selo('Certificado · Comunidade DRIVE', 'porta-selo')}<h1 style="font-size:1.75rem">${esc(titulo)}</h1>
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
  const previa = n < cfg.a_partir_do_nivel && !C.admin()
    ? `Prévia · sai quando você chegar a ${libera.nome} (faltam ${Math.max(0, libera.missoes_acumuladas - feitas)} missões)` : '';
  const texto = `chegou ao <b>nível ${at.n} · ${esc(at.nome)}</b> na Comunidade DRIVE: ${esc(at.frase.charAt(0).toLowerCase() + at.frase.slice(1))} Foram ${feitas} ${feitas === 1 ? 'missão prática concluída' : 'missões práticas concluídas'} com IA.`;
  const grupos = [
    { titulo: 'Jornadas', itens: js.map((j) => { const ms = D.missoesDe(j); const f = ms.filter((m) => C.feito('missao', m.id)).length; return { ok: f === ms.length, txt: `${j.titulo}: ${f} de ${ms.length} missões` }; }) },
  ];
  return {
    titulo: cfg.titulo,
    classe: 'largo-cert',
    montar: montarCert,
    html: `${abasCert('drive')}${avisoNome()}
      ${folha({ titulo: 'Nível na comunidade', nome: nomeDoMembro() || 'Seu nome', texto, seloTxt: 'Certificado de nível · Comunidade DRIVE', info: ['Nível', `${at.n} de 5 · ${at.nome}`], previa, admin: C.admin() })}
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
  const previa = !completo && !C.admin() ? `Prévia · sai quando você concluir as ilhas 1 a 6 (faltam ${ms.length - feitas} de ${ms.length} missões)` : '';
  const sessoes = ilhas.reduce((a, i) => a + (i.sessoes || 0), 0);
  const texto = `concluiu a <b>Engenharia de IA</b>, o curso completo da Comunidade DRIVE: ${ilhas.length} ilhas, de Fundamentos a Especialização, com ${ms.length} missões e ${sessoes} sessões de estudo, construindo RAG, agentes, avaliação, segurança e produção.`;
  const grupos = j.ilhas.map((i) => ({ titulo: i.titulo, itens: i.missoes.map((m) => ({ ok: C.feito('missao', m.id), txt: `Missão ${m.numero} · ${m.titulo}` })) }));
  return {
    titulo: cfg.titulo,
    classe: 'largo-cert',
    montar: montarCert,
    html: `${abasCert('eng')}${avisoNome()}
      ${folha({ titulo: 'Engenharia de IA', nome: nomeDoMembro() || 'Seu nome', texto, seloTxt: 'Curso completo · Engenharia de IA · Comunidade DRIVE', info: ['Carga do curso', `${sessoes} sessões de estudo`], previa, admin: C.admin() })}
      ${anexo('O que comprova este certificado', grupos)}`,
  };
}
