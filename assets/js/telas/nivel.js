// Seu nível (ARQUITETURA 3.3 e 3.14) e o certificado de nível (Pro).
import { MARCA, logoImg } from '../marca.js?v=202612072334';
import { esc, ic, img, v640, data, src, selo } from '../ui.js?v=202612072334';
import * as C from '../conta.js?v=202612072334';
import * as D from '../dados.js?v=202612072334';
import { provaDe } from '../dados.js?v=202612072334';
import * as F from './forbia.js?v=202612072334';

export async function linhaNivel() {
  const niv = await D.niveis();
  const n = C.nivel();
  const atual = niv.niveis[n - 1];
  const prox = niv.niveis[n];
  // O nível sobe por etapas concluídas (mapas + Mapa de Engenharia), a mesma conta do servidor
  const total = C.etapasFeitas();
  const faltam = prox ? Math.max(0, prox.etapas_acumuladas - total) : 0;
  const txt = !prox ? 'Você está no nível mais alto. Agora é ensinar e ajudar outras pessoas.'
    : faltam ? `Conclua mais ${faltam} ${faltam === 1 ? 'etapa' : 'etapas'} para chegar a ${prox.nome}` : `a próxima etapa concluída confirma ${prox.nome}`;
  const base = Math.min(atual.etapas_acumuladas, total);
  const alvo = prox ? prox.etapas_acumuladas : base;
  return { niv, n, atual, prox, total, faltam, txt, feitos: Math.min(total, alvo) - base, alvoN: alvo - base };
}

// Mapa das fases: as 7 fases do Mapa de Engenharia de IA como ilhas flutuantes ligadas por uma trilha.
// A pessoa aparece na ilha em que está; as próximas ficam abertas ou trancadas pelo nível.
// Largo: 7 ilhas em zigue-zague (viewBox 1000 × 540). Estreito: uma ilha por linha, alternando os lados (viewBox 360 × 7·200).
const LARGO = Array.from({ length: 7 }, (_, i) => [140 + i * 120, i % 2 ? 375 : 175]); // fases mais afastadas (Etapa 1.10)
const ESTREITO = Array.from({ length: 7 }, (_, i) => [i % 2 ? 252 : 108, 100 + i * 200]);
function trilha(P, ate, vertical) {
  let d = `M${P[0][0]},${P[0][1]}`;
  for (let k = 1; k <= ate; k++) {
    const [x0, y0] = P[k - 1], [x1, y1] = P[k];
    d += vertical ? ` C${x0},${(y0 + y1) / 2} ${x1},${(y0 + y1) / 2} ${x1},${y1}` : ` C${(x0 + x1) / 2},${y0} ${(x0 + x1) / 2},${y1} ${x1},${y1}`;
  }
  return d;
}

// Arte da fase recortada (fundo transparente), para a ilha assentar no céu do mapa
const ilhaDe = (capa) => capa.replace(/\.webp$/, '-ilha.webp');

function mapaFases(L, eng) {
  const n = L.n;
  const aberta = (f) => C.faseAberta(f); // Ajustes 3 (1.1): no Pro, todas abertas
  const fases = eng.fases.map((f) => {
    const feitas = f.etapas.filter((id) => C.feito('eng_etapa', id)).length;
    return { ...f, feitas, total: f.etapas.length, ab: aberta(f), completa: feitas === f.etapas.length };
  });
  // Você está na primeira fase aberta que ainda não terminou; se terminou todas as abertas, na última delas
  let atual = fases.findIndex((f) => f.ab && !f.completa);
  if (atual < 0) atual = Math.max(0, fases.map((f) => f.ab).lastIndexOf(true));
  const prox = fases.slice(atual + 1).find((f) => !f.completa);
  const nivelDe = (f) => L.niv.niveis[f.abre_no_nivel - 1];
  const p = C.E.perfil || {};
  const inicial = esc(((C.visitante() ? 'V' : p.nome) || 'M').trim()[0] || 'M').toUpperCase();
  const ilhas = fases.map((f, i) => {
    const est = i === atual ? 'atual' : f.completa ? 'feita' : f.ab ? 'aberta' : 'trancada';
    const status = est === 'atual' ? `${f.feitas} de ${f.total} etapas`
      : est === 'feita' ? `${ic('check', 'p')}Concluída`
        : est === 'aberta' ? `Aberta · ${f.total} ${f.total === 1 ? 'etapa' : 'etapas'}`
          : `${ic('lock', 'p')}Premium · abre no nível ${f.abre_no_nivel} · ${esc(nivelDe(f).nome)}`;
    const [x, y] = LARGO[i], [mx, my] = ESTREITO[i];
    return `<li class="ilha ${est} ${i % 2 ? 'baixa' : 'alta'} ${i % 2 ? 'dir' : 'esq'}" style="--x:${x / 10}%;--y:${(y / 540) * 100}%;--mx:${(mx / 360) * 100}%;--my:${(my / 1400) * 100}%;--atraso:${(i * 0.7) % 3}s">
      <a href="#/engenharia" aria-label="Fase ${f.n}: ${esc(f.nome)}. ${est === 'atual' ? 'Você está aqui. ' : ''}${status.replace(/<[^>]+>/g, '')}">
        <span class="ilha-img">${img(ilhaDe(f.capa), v640(ilhaDe(f.capa)), '')}${est === 'atual' ? `<span class="voce-pino" aria-hidden="true">${inicial}</span>` : ''}${est === 'trancada' ? `<span class="ilha-cadeado">${ic('lock')}</span>` : ''}${est === 'feita' ? `<span class="ilha-ok" aria-hidden="true">${ic('check')}</span>` : ''}</span>
        <span class="ilha-txt">${est === 'atual' ? '<span class="etiqueta-voce">Você está aqui</span>' : `<small>Fase ${f.n}${f.opcional ? ' · opcional' : ''}</small>`}
          <b>${est === 'atual' ? `Fase ${f.n} · ` : ''}${esc(f.nome)}</b><small class="ilha-status">${status}</small></span>
      </a></li>`;
  }).join('');
  const resumo = `Você está na <b>fase ${fases[atual].n} · ${esc(fases[atual].nome)}</b> (${fases[atual].feitas} de ${fases[atual].total} etapas).`
    + (prox ? ` Próxima: <b>fase ${prox.n} · ${esc(prox.nome)}</b>${prox.ab ? '.' : `, que abre agora no Pro, ou quando você for ${esc(nivelDe(prox).nome)}.`}` : ' Você terminou todas as fases.');
  return `<section class="secao fases-sec">
    <div class="secao-cab"><h2>Seu mapa: as 7 fases</h2><a href="#/engenharia">Abrir o Mapa de Engenharia${ic('arrow-right', 'p')}</a></div>
    <p class="mudo fases-resumo">${resumo}</p>
    <div class="mapa-3d">
      <svg class="trilha larga" viewBox="0 0 1000 540" preserveAspectRatio="none" aria-hidden="true">
        <path class="trilha-base" d="${trilha(LARGO, 6)}"/>${atual ? `<path class="trilha-feita" d="${trilha(LARGO, atual)}"/>` : ''}</svg>
      <svg class="trilha estreita" viewBox="0 0 360 1400" preserveAspectRatio="none" aria-hidden="true">
        <path class="trilha-base" d="${trilha(ESTREITO, 6, true)}"/>${atual ? `<path class="trilha-feita" d="${trilha(ESTREITO, atual, true)}"/>` : ''}</svg>
      <ol class="ilhas" aria-label="As 7 fases do Mapa de Engenharia de IA">${ilhas}</ol>
    </div></section>`;
}

// Os 5 níveis em cards no fim da aba, com as fases que cada um abre (pedido do Pedro: sempre aberto, sem recolher)
function escada(L, eng) {
  const { niv, atual } = L;
  return `<section class="secao">
    <h2>Os 5 níveis</h2><div class="escada">${niv.niveis.map((x) => {
      const abre = eng.fases.filter((f) => f.abre_no_nivel === x.n).map((f) => f.n);
      return `<div class="card degrau ${x.n === atual.n ? 'atual' : ''} ${x.n > atual.n + 1 ? 'longe' : ''}">
        <div class="midia">${img(x.capa, v640(x.capa), '')}</div>${x.n === atual.n ? '<span class="etiqueta-voce">Você está aqui</span>' : ''}<b>${x.n} · ${esc(x.nome)}</b><small class="fraco">${esc(x.frase)}</small>
        <small><b>Para chegar:</b> ${esc(provaDe(niv, x))}</small>
        <small class="fraco">${abre.length ? `Abre ${abre.length === 1 ? 'a fase' : 'as fases'} ${abre.join(' e ')}` : 'Já com todas as fases abertas'}</small></div>`;
    }).join('')}</div></section>`;
}

export async function nivel() {
  const L = await linhaNivel();
  const { niv, atual, prox } = L;
  const eng = await D.engenharia();
  return {
    titulo: 'Seu nível',
    html: `<section class="nivel-topo">
        <div class="midia chanfro">${img(atual.capa, v640(atual.capa), `Nível ${atual.n}: ${atual.nome}`, { eager: true })}</div>
        <div style="display:grid;gap:10px"><span class="rotulo">Nível ${atual.n} de 5${C.E.verComo ? ' · simulação do admin' : ''}</span><h1>${esc(atual.nome)}</h1>
          <p class="mudo" style="font-size:1.0625rem">${esc(atual.frase)}</p>
          <p><b>${L.total} ${L.total === 1 ? 'etapa concluída' : 'etapas concluídas'}</b> · ${esc(L.txt)}</p>${prox ? F.barra(L.feitos, L.alvoN) : ''}
          ${niv.intro ? `<p class="fraco">${esc(niv.intro)}</p>` : ''}
          <p class="nivel-certs">${C.pro() ? `<a href="#/certificado">${ic('award', 'p')} Certificado Método DRIVE</a><a href="#/certificado/engenharia">${ic('award', 'p')} Certificado de Engenharia de IA</a>` : `<a href="#/planos">${ic('lock', 'p')} Certificados no Pro</a>`}</p></div></section>
      <section class="nivel-x-fase" aria-label="O que é nível e o que é fase">
        <h2>Nível e fase, sem complicação</h2>
        <div>${ic('trending-up', 'g')}<p><b>Nível é você.</b> Mostra o quanto você já faz com IA, como a faixa numa luta. Começa em Aprendiz e sobe a cada etapa que você conclui.</p></div>
        <div>${ic('map', 'g')}<p><b>Fase é o mapa.</b> São as 7 partes do Mapa de Engenharia de IA, como as fases de um jogo. Cada nível novo abre fases novas para você estudar.</p></div>
        <p class="nivel-x-fase-resumo">Resumindo: você <b>sobe de nível concluindo etapas</b>, e cada nível <b>libera fases novas</b> no mapa abaixo.</p>
      </section>
      ${mapaFases(L, eng)}
      ${escada(L, eng)}`,
  };
}

// ---------- Certificados (Pro) ----------
// Dois certificados com a mesma folha: Método DRIVE (o nível na comunidade) e Mapa de Engenharia de IA (curso completo).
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
// Anexo: as etapas que comprovam o certificado (vira a 2ª página do PDF)
function anexo(titulo, grupos) {
  return `<section class="card pad cert-anexo"><h2>${esc(titulo)}</h2>
    <div class="cert-anexo-grade">${grupos.map((g) => `<div><h3>${esc(g.titulo)}</h3><ul>${g.itens.map((x) => `<li class="${x.ok ? 'ok' : ''}">${ic(x.ok ? 'circle-check' : 'circle-dot', 'p')}${esc(x.txt)}</li>`).join('')}</ul></div>`).join('')}</div></section>`;
}
function abasCert(atual) {
  const a = (h, t, k) => `<a class="btn ${k === atual ? 'acao' : 'fantasma'}" href="${h}"${k === atual ? ' aria-current="page"' : ''}>${t}</a>`;
  return `<div class="acoes nao-imprime cert-acoes">${F.voltarSimples('#/nivel')}${a('#/certificado', 'Método DRIVE', 'drive')}${a('#/certificado/engenharia', 'Engenharia de IA', 'eng')}
    <button class="btn" onclick="window.print()">${ic('download')}Baixar em PDF</button></div>`;
}
const nomeDoMembro = () => (C.E.perfil?.nome || '').trim();
const avisoNome = () => (nomeDoMembro() ? '' : `<p class="aviso-nome nao-imprime">${ic('info', 'p')} O certificado usa o nome do seu perfil. <a href="#/perfil">Coloque seu nome completo</a> antes de baixar.</p>`);
async function portaPro(titulo, texto) {
  return { titulo, html: `${F.voltarSimples('#/nivel')}<div class="card porta">${selo('Certificado · Comunidade DRIVE', 'porta-selo')}<h1 style="font-size:1.75rem">${esc(titulo)}</h1>
    <p class="mudo">${esc(texto)}</p><div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div></div>` };
}

export async function certificado() {
  const [niv, m, eng] = await Promise.all([D.niveis(), D.mapas(), D.engenharia()]);
  const cfg = niv.certificado;
  if (!C.pro()) return portaPro(cfg.titulo, cfg.texto);
  const n = C.admin() ? C.nivel() : C.nivelReal();
  const at = niv.niveis[n - 1];
  const etapas = C.etapasFeitas();
  const libera = niv.niveis[cfg.a_partir_do_nivel - 1];
  const previa = n < cfg.a_partir_do_nivel && !C.admin()
    ? `Prévia · sai quando você chegar a ${libera.nome} (faltam ${Math.max(0, libera.etapas_acumuladas - etapas)} etapas)` : '';
  const texto = `chegou ao <b>nível ${at.n} · ${esc(at.nome)}</b> no Método DRIVE: ${esc(at.frase.charAt(0).toLowerCase() + at.frase.slice(1))} Foram ${etapas} ${etapas === 1 ? 'etapa prática concluída' : 'etapas práticas concluídas'} com IA.`;
  const grupos = [
    { titulo: 'Mapas', itens: m.mapas.filter((x) => x.etapas?.length).map((x) => { const f = x.etapas.filter((e) => C.feito('etapa', e.id)).length; return { ok: f === x.etapas.length, txt: `${x.titulo}: ${f} de ${x.etapas.length} etapas` }; }) },
    { titulo: 'Mapa de Engenharia de IA', itens: eng.fases.map((f) => { const k = f.etapas.filter((id) => C.feito('eng_etapa', id)).length; return { ok: k === f.etapas.length, txt: `Fase ${f.n} · ${f.nome}: ${k} de ${f.etapas.length}` }; }) },
  ];
  return {
    titulo: cfg.titulo,
    classe: 'largo-cert',
    montar: montarCert,
    html: `${abasCert('drive')}${avisoNome()}
      ${folha({ titulo: 'Método DRIVE', nome: nomeDoMembro() || 'Seu nome', texto, seloTxt: 'Método DRIVE · Certificado de nível · Comunidade DRIVE', info: ['Nível', `${at.n} de 5 · ${at.nome}`], previa, admin: C.admin() })}
      ${anexo('O que comprova este certificado', grupos)}`,
  };
}

export async function certificadoEngenharia() {
  const [niv, eng] = await Promise.all([D.niveis(), D.engenharia()]);
  const cfg = niv.certificado.engenharia;
  if (!C.pro()) return portaPro(cfg.titulo, cfg.texto);
  const fases = eng.fases.filter((f) => cfg.fases.includes(f.n));
  const ids = fases.flatMap((f) => f.etapas);
  const feitas = ids.filter((id) => C.feito('eng_etapa', id)).length;
  const completo = feitas === ids.length;
  const previa = !completo && !C.admin() ? `Prévia · sai quando você concluir as fases 1 a 6 (faltam ${ids.length - feitas} de ${ids.length} etapas)` : '';
  const etapaDe = (id) => eng.etapas.find((e) => e.id === id);
  const sessoes = fases.reduce((a, f) => a + (f.sessoes || 0), 0);
  const texto = `concluiu o <b>Mapa de Engenharia de IA</b>, o curso completo da Comunidade DRIVE: ${fases.length} fases, de Fundamentos a Fronteira e projetos, com ${ids.length} etapas e ${sessoes} sessões de estudo, construindo RAG, agentes, avaliação, segurança e produção.`;
  const grupos = eng.fases.map((f) => ({ titulo: `Fase ${f.n} · ${f.nome}${f.opcional ? ' (opcional)' : ''}`, itens: f.etapas.map((id) => ({ ok: C.feito('eng_etapa', id), txt: `Etapa ${etapaDe(id).numero} · ${etapaDe(id).titulo}` })) }));
  return {
    titulo: cfg.titulo,
    classe: 'largo-cert',
    montar: montarCert,
    html: `${abasCert('eng')}${avisoNome()}
      ${folha({ titulo: 'Mapa de Engenharia de IA', nome: nomeDoMembro() || 'Seu nome', texto, seloTxt: 'Curso completo · Engenharia de IA · Comunidade DRIVE', info: ['Carga do curso', `${sessoes} sessões de estudo`], previa, admin: C.admin() })}
      ${anexo('O que comprova este certificado', grupos)}`,
  };
}
