// Seu nível (ARQUITETURA 3.3 e 3.14) e o certificado de nível (Pro).
import { MARCA, logoImg } from '../marca.js?v=202612070920';
import { esc, ic, img, v640, data } from '../ui.js?v=202612070920';
import * as C from '../conta.js?v=202612070920';
import * as D from '../dados.js?v=202612070920';
import { provaDe } from '../dados.js?v=202612070920';
import * as F from './forbia.js?v=202612070920';

export async function linhaNivel() {
  const niv = await D.niveis();
  const n = C.nivel();
  const atual = niv.niveis[n - 1];
  const prox = niv.niveis[n];
  const total = C.E.entregas.length;
  const faltam = prox ? Math.max(0, prox.entregas_acumuladas - total) : 0;
  const tipoNome = prox?.tipo_exigido && prox.tipo_exigido !== 'qualquer' ? niv.tipos_de_entrega.find((t) => t.id === prox.tipo_exigido)?.nome : null;
  const txt = !prox ? 'Você está no nível mais alto. Agora é ensinar e ajudar outras pessoas.'
    : faltam ? `faltam ${faltam} ${faltam === 1 ? 'entrega' : 'entregas'} para ${prox.nome}${tipoNome ? ` (uma delas: ${tipoNome.toLowerCase()})` : ''}`
      : tipoNome ? `falta uma entrega do tipo "${tipoNome.toLowerCase()}" para ${prox.nome}` : `a próxima entrega confirma ${prox.nome}`;
  const base = atual.entregas_acumuladas;
  const alvo = prox ? prox.entregas_acumuladas : base;
  return { niv, n, atual, prox, total, faltam, txt, feitos: Math.min(total, alvo) - base, alvoN: alvo - base };
}

// Mapa das fases: as 7 fases do Mapa de Engenharia de IA como ilhas flutuantes ligadas por uma trilha.
// A pessoa aparece na ilha em que está; as próximas ficam abertas ou trancadas pelo nível.
// Largo: 7 ilhas em zigue-zague (viewBox 1000 × 600). Estreito: uma ilha por linha, alternando os lados (viewBox 360 × 7·200).
const LARGO = Array.from({ length: 7 }, (_, i) => [130 + i * 123.3, i % 2 ? 410 : 215]);
const ESTREITO = Array.from({ length: 7 }, (_, i) => [i % 2 ? 252 : 108, 100 + i * 200]);
function trilha(P, ate, vertical) {
  let d = `M${P[0][0]},${P[0][1]}`;
  for (let k = 1; k <= ate; k++) {
    const [x0, y0] = P[k - 1], [x1, y1] = P[k];
    d += vertical ? ` C${x0},${(y0 + y1) / 2} ${x1},${(y0 + y1) / 2} ${x1},${y1}` : ` C${(x0 + x1) / 2},${y0} ${(x0 + x1) / 2},${y1} ${x1},${y1}`;
  }
  return d;
}

function mapaFases(L, eng) {
  const n = L.n;
  const aberta = (f) => (C.admin() && !C.E.verComo) || f.abre_no_nivel <= n;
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
          : `${ic('lock', 'p')}Abre no nível ${f.abre_no_nivel} · ${esc(nivelDe(f).nome)}`;
    const [x, y] = LARGO[i], [mx, my] = ESTREITO[i];
    return `<li class="ilha ${est} ${i % 2 ? 'baixa' : 'alta'} ${i % 2 ? 'dir' : 'esq'}" style="--x:${x / 10}%;--y:${(y / 600) * 100}%;--mx:${(mx / 360) * 100}%;--my:${(my / 1400) * 100}%;--atraso:${(i * 0.7) % 3}s">
      <a href="#/engenharia" aria-label="Fase ${f.n}: ${esc(f.nome)}. ${est === 'atual' ? 'Você está aqui. ' : ''}${status.replace(/<[^>]+>/g, '')}">
        <span class="ilha-img">${img(f.capa, v640(f.capa), '')}${est === 'atual' ? `<span class="voce-pino" aria-hidden="true">${inicial}</span>` : ''}${est === 'trancada' ? `<span class="ilha-cadeado">${ic('lock')}</span>` : ''}</span>
        <span class="ilha-txt">${est === 'atual' ? '<span class="etiqueta-voce">Você está aqui</span>' : `<small>Fase ${f.n}${f.opcional ? ' · opcional' : ''}</small>`}
          <b>${est === 'atual' ? `Fase ${f.n} · ` : ''}${esc(f.nome)}</b><small class="ilha-status">${status}</small></span>
      </a></li>`;
  }).join('');
  const resumo = `Você está na <b>fase ${fases[atual].n} · ${esc(fases[atual].nome)}</b> (${fases[atual].feitas} de ${fases[atual].total} etapas).`
    + (prox ? ` Próxima: <b>fase ${prox.n} · ${esc(prox.nome)}</b>${prox.ab ? '.' : `, que abre quando você for ${esc(nivelDe(prox).nome)}.`}` : ' Você terminou todas as fases.');
  return `<section class="secao fases-sec">
    <div class="secao-cab"><h2>Seu mapa: as 7 fases</h2><a href="#/engenharia">Abrir o Mapa de Engenharia${ic('arrow-right', 'p')}</a></div>
    <p class="mudo fases-resumo">${resumo}</p>
    <div class="mapa-3d">
      <svg class="trilha larga" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
        <path class="trilha-base" d="${trilha(LARGO, 6)}"/>${atual ? `<path class="trilha-feita" d="${trilha(LARGO, atual)}"/>` : ''}</svg>
      <svg class="trilha estreita" viewBox="0 0 360 1400" preserveAspectRatio="none" aria-hidden="true">
        <path class="trilha-base" d="${trilha(ESTREITO, 6, true)}"/>${atual ? `<path class="trilha-feita" d="${trilha(ESTREITO, atual, true)}"/>` : ''}</svg>
      <ol class="ilhas" aria-label="As 7 fases do Mapa de Engenharia de IA">${ilhas}</ol>
    </div></section>`;
}

// Os 5 níveis em cards no fim da aba, com as fases que cada um abre
function escada(L, eng) {
  const { niv, atual } = L;
  return `<section class="secao">
    ${F.recolhe('Os 5 níveis', `<div class="escada">${niv.niveis.map((x) => {
      const abre = eng.fases.filter((f) => f.abre_no_nivel === x.n).map((f) => f.n);
      return `<div class="card degrau ${x.n === atual.n ? 'atual' : ''} ${x.n > atual.n + 1 ? 'longe' : ''}">
        <div class="midia">${img(v640(x.capa), null, '')}</div>${x.n === atual.n ? '<span class="etiqueta-voce">Você está aqui</span>' : ''}<b>${x.n} · ${esc(x.nome)}</b><small class="fraco">${esc(x.frase)}</small>
        <small><b>Prova:</b> ${esc(provaDe(niv, x))}</small>
        <small class="fraco">${abre.length ? `Abre ${abre.length === 1 ? 'a fase' : 'as fases'} ${abre.join(' e ')}` : 'Já com todas as fases abertas'}</small></div>`;
    }).join('')}</div>`, { aberto: true })}</section>`;
}

export async function nivel() {
  const L = await linhaNivel();
  const { niv, atual, prox } = L;
  const eng = await D.engenharia();
  return {
    titulo: 'Seu nível',
    html: `<section class="nivel-topo">
        <div class="midia chanfro">${img(v640(atual.capa), null, `Nível ${atual.n}: ${atual.nome}`, { eager: true })}</div>
        <div style="display:grid;gap:10px"><span class="rotulo">Nível ${atual.n} de 5${C.E.verComo ? ' · simulação do admin' : ''}</span><h1>${esc(atual.nome)}</h1>
          <p class="mudo" style="font-size:1.0625rem">${esc(atual.frase)}</p>
          <p><b>${L.total} ${L.total === 1 ? 'entrega' : 'entregas'}</b> · ${esc(L.txt)}</p>${prox ? F.barra(L.feitos, L.alvoN) : ''}
          <p class="fraco">${esc(niv.intro)}</p>
          <p>${C.pro() ? `<a href="#/certificado">${ic('award', 'p')} Ver o certificado</a>` : `<a href="#/planos">${ic('lock', 'p')} Certificado no Pro</a>`}</p></div></section>
      <section class="nivel-x-fase" aria-label="O que é nível e o que é fase">
        <h2>Nível e fase, sem complicação</h2>
        <div>${ic('trending-up', 'g')}<p><b>Nível é você.</b> Mostra o quanto você já faz com IA, como a faixa numa luta. Começa em Aprendiz e sobe quando você usa a IA no seu trabalho de verdade.</p></div>
        <div>${ic('map', 'g')}<p><b>Fase é o mapa.</b> São as 7 partes do Mapa de Engenharia de IA, como as fases de um jogo. Cada nível novo abre fases novas para você estudar.</p></div>
        <p class="nivel-x-fase-resumo">Resumindo: você <b>sobe de nível fazendo</b>, e cada nível <b>libera fases novas</b> no mapa abaixo.</p>
      </section>
      ${mapaFases(L, eng)}
      ${escada(L, eng)}`,
  };
}

export async function certificado() {
  const niv = await D.niveis();
  if (!C.pro()) {
    return { titulo: niv.certificado.titulo, html: `${F.voltarSimples('#/nivel')}<div class="card porta">${ic('award', 'g')}<h1 style="font-size:1.75rem">${esc(niv.certificado.titulo)}</h1>
      <p class="mudo">${esc(niv.certificado.texto)}</p><div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div></div>` };
  }
  const n = C.nivelReal();
  const at = niv.niveis[n - 1];
  const nome = C.E.perfil?.nome || 'Membro';
  const comLink = C.E.entregas;
  return {
    titulo: niv.certificado.titulo,
    classe: 'estreito',
    html: `<div class="acoes nao-imprime" style="margin-bottom:16px">${F.voltarSimples('#/nivel')}<button class="btn" onclick="window.print()">${ic('download')}Baixar em PDF</button></div>
      <article class="card pad certificado" style="display:grid;gap:16px">
        <div>${logoImg(34)}</div>
        <span class="rotulo">${esc(niv.certificado.titulo)} · ${MARCA.nome}</span>
        <h1>${esc(nome)}</h1>
        <p style="font-size:1.125rem">Nível ${at.n} · <b>${esc(at.nome)}</b>${C.pro() && !C.admin() ? ' <span class="selo-pro">PRO</span>' : ''}</p>
        <p class="mudo">${esc(at.frase)}</p>
        <h2 style="font-size:1.125rem">${comLink.length === 1 ? 'A entrega que justifica o nível' : comLink.length ? `As ${comLink.length} entregas que justificam o nível` : 'Entregas'}</h2>
        ${comLink.length ? `<ol>${comLink.map((x) => `<li><b>${esc(x.fiz)}</b> <span class="fraco">(${data(x.criada_em)})</span>${x.link ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.link)}</a>` : ''}</li>`).join('')}</ol>` : '<p class="fraco">Ainda sem entregas registradas.</p>'}
        <p class="fraco">Emitido em ${data(new Date().toISOString())}. O nível sobe com entregas registradas e conferidas pelo servidor, não por presença.</p>
      </article>`,
  };
}
