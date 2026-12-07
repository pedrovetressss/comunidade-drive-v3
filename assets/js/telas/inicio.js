// Início (ARQUITETURA 3.14): no máximo 3 blocos na primeira dobra e uma só ação limão ("Continuar").
// 1 linha do nível · 2 seu próximo passo · 3 insight do dia · 4 resto do mapa · 5 projeto da sua situação
// · 6 renda do seu mapa · 7 casos reais · 8 sequência e a badge mais perto.
import { esc, ic, img, v640, primeiroNome } from '../ui.js';
import * as C from '../conta.js';
import * as D from '../dados.js';
import * as F from './forbia.js';
import { linhaNivel } from './nivel.js';
import { cardInsight, doDia } from './aprenda.js';
import { cardRenda } from './mapas.js';
import { maisPerto, sequenciaHTML } from './conquistas.js';

export async function inicio() {
  const [L, a, m, conq, casos, q] = await Promise.all([linhaNivel(), D.aprenda(), D.mapas(), D.conquistas(), D.casos(), D.quiz()]);
  const p = C.E.perfil || {};
  const quiz = p.quiz_v3 || {};
  const prox = await F.proximaEtapa();
  // O primeiro passo do quiz vale enquanto não foi feito; depois, a próxima etapa do mapa
  let passo = null;
  const pq = quiz.primeiro_passo;
  if (pq && !C.lembrado('passo-quiz-ok') && C.E.feitos.size === 0) passo = { rotulo: 'Seu primeiro passo de hoje', titulo: pq.titulo, href: pq.href, meta: pq.tempo, capa: null };
  if (!passo && prox) passo = { rotulo: 'Seu próximo passo', titulo: prox.etapa.titulo, href: prox.href, meta: `${prox.etapa.tempo} · ${prox.mapa.titulo}, etapa ${prox.etapa.numero} de ${prox.mapa.etapas.length}`, capa: prox.etapa.capa || prox.mapa.capa, objetivo: prox.etapa.objetivo };
  if (passo && !passo.capa && prox) passo.capa = prox.mapa.capa;
  const ultimo = C.lembrado('ultimo');
  const mapaMeu = m.mapas.find((x) => x.id === (p.trilha_recomendada || 'comece-aqui'));
  const mapaDoPasso = prox?.mapa;
  const resto = mapaDoPasso ? mapaDoPasso.etapas.filter((e) => !C.feito('etapa', e.id) && e.id !== prox.etapa.id).slice(0, 3) : [];
  const ins = doDia(a.cards);
  // projeto da situação (P3 do quiz); sem quiz, o atendente de WhatsApp
  let ind = quiz.indicacao;
  if (!ind) { const pr = await D.projeto('zapflow'); ind = pr && { href: `#/projetos/${pr.slug}`, titulo: pr.titulo, texto: 'Um atendente no seu WhatsApp' }; }
  const indProj = ind?.href?.startsWith('#/projetos/') ? await D.projeto(ind.href.split('/').pop()) : null;
  const indGuia = ind?.href?.startsWith('#/guias/') ? await D.guia(ind.href.split('/').pop()) : null;
  const indCapa = indProj?.capa || indGuia?.capa || null;
  const rendaId = mapaMeu?.renda || q.renda_do_mapa[p.trilha_recomendada] || 'site-negocio-local';
  const [renda, perto] = await Promise.all([cardRenda(rendaId, mapaMeu?.renda_rotulo || 'O modelo de renda do seu mapa'), maisPerto()]);
  const nome = C.visitante() ? '' : primeiroNome(p.nome);
  return {
    titulo: 'Início',
    html: `${!p.onboarding_ok && !C.admin() ? `<p class="card pad" style="margin-bottom:16px">${ic('info', 'p')} ${esc(q.pulou.aviso)} <a href="#/quiz">Responder agora</a></p>` : ''}
      <h1 class="sr">Início${nome ? `, ${esc(nome)}` : ''}</h1>
      <a class="card linha-nivel" href="#/nivel" style="text-decoration:none;color:var(--texto)">
        ${img(L.atual.capa, null, '', { sizes: '56px' })}
        <div><b>${nome ? `${esc(nome)}, você` : 'Você'} é ${esc(L.atual.nome)}</b> <span class="mudo">· ${esc(L.txt)}</span>${L.prox ? F.barra(L.feitos, L.alvoN) : ''}</div>
        <span class="fraco">Seu nível ${ic('chevron-right', 'p')}</span></a>
      ${passo ? `<section class="secao card largo" aria-label="${esc(passo.rotulo)}">
        <div class="midia">${img(passo.capa, v640(passo.capa), '', { eager: true })}</div>
        <div class="largo-corpo"><span class="rotulo">${esc(passo.rotulo)}</span><h2>${esc(passo.titulo)}</h2>
          ${passo.objetivo ? `<p class="mudo">${esc(passo.objetivo)}</p>` : ''}<p class="meta"><span>${ic('clock')}${esc(passo.meta || '')}</span></p>
          <div class="acoes"><a class="btn acao" href="${passo.href}" data-passo>Continuar${ic('arrow-right')}</a>
          ${ultimo && ultimo.href !== passo.href ? `<a class="btn fantasma" href="${ultimo.href}">Voltar para "${esc(ultimo.titulo)}"</a>` : ''}</div></div></section>`
    : `<section class="secao card pad"><h2>Você terminou os seus mapas</h2><p class="mudo">Escolha outro mapa ou um guia avulso.</p><div class="acoes"><a class="btn acao" href="#/mapas">Continuar</a></div></section>`}
      <section class="secao"><div class="secao-cab"><h2>O insight do dia</h2><a href="#/1-minuto">Ver os ${a.cards.length}</a></div>${cardInsight(ins, { curto: true })}</section>
      ${resto.length ? `<section class="secao"><div class="secao-cab"><h2>O resto do mapa: ${esc(mapaDoPasso.titulo)}</h2><a href="#/mapas/${mapaDoPasso.id}">Ver o mapa</a></div>
        <ol class="etapas">${resto.map((e) => `<li class="etapa"><a href="#/mapas/${mapaDoPasso.id}/${e.numero}"><span class="n">${e.numero}</span><span><b>${esc(e.titulo)}</b><small>${esc(e.tempo)}</small></span>${ic('chevron-right')}</a></li>`).join('')}</ol></section>` : ''}
      ${ind ? `<section class="secao"><div class="secao-cab"><h2>Para a sua situação</h2></div>
        <a class="card largo" href="${ind.href}">${indCapa ? `<div class="midia">${img(indCapa, v640(indCapa), '')}</div>` : ''}
        <div class="largo-corpo"><span class="rotulo">${esc(ind.texto && ind.texto !== ind.titulo ? ind.texto : 'Indicado para você')}</span><h3>${esc(ind.titulo)}</h3>
        ${indProj ? `<p class="mudo">${esc(indProj.o_que_faz)}</p>` : indGuia ? `<p class="mudo">${esc(indGuia.ganho)}</p>` : ''}<span class="item-pe">Abrir ${ic('arrow-right', 'p')}</span></div></a></section>` : ''}
      ${renda ? `<section class="secao">${renda}</section>` : ''}
      ${casos.casos.length ? `<section class="secao"><h2>${esc(casos.titulo)}</h2><p class="mudo">${esc(casos.linha)}</p>
        <div class="grade">${casos.casos.map((c) => `<article class="card pad"><h3>${esc(c.titulo || '')}</h3><p>${esc(c.resultado || '')}</p></article>`).join('')}</div></section>`
    : C.admin() ? `<section class="secao"><div class="placeholder-admin">${ic('info', 'p')} <b>Só o administrador vê este espaço.</b> "Casos reais" aparece aqui quando houver caso real em <code>data/casos.json</code> (com autorização do cliente). Veja 08-revisao-v3/CASOS-COMO-PREENCHER.md.</div></section>` : ''}
      <section class="secao"><div class="secao-cab"><h2>Sua sequência</h2><a href="#/conquistas">Conquistas</a></div>
        ${sequenciaHTML(conq, { curto: true })}
        ${perto ? `<a class="card badge falta" href="#/conquistas" style="margin-top:10px;text-decoration:none;color:var(--texto)"><span class="badge-ic">${ic(perto.b.icone)}</span><div><b>${esc(perto.texto)}</b><small>${esc(perto.b.descricao)}</small></div></a>` : ''}</section>`,
    montar: (el) => el.querySelector('[data-passo]')?.addEventListener('click', () => { if (passo?.rotulo.startsWith('Seu primeiro')) C.lembrar('passo-quiz-ok', true); }),
  };
}
