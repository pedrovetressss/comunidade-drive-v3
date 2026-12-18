// Início: um próximo passo principal. Quem já começou vê a etapa de hoje no
// topo (com o ritmo da semana do quiz), o card da temporada logo abaixo e os
// geradores como atalhos menores. Quem não começou vê os cards de criação.
// Nada some de rota: muda a hierarquia, não o destino.
import { esc, ic, img, v640, primeiroNome } from '../ui.js?v=202612181703';
import * as C from '../conta.js?v=202612181703';
import * as D from '../dados.js?v=202612181703';
import * as F from './forbia.js?v=202612181703';
import { doDia } from './aprenda.js?v=202612181703';
import { cardTemporadaInicio } from './temporada.js?v=202612181703';
import { cssDaTela } from '../ui.js?v=202612181703';
await cssDaTela(import.meta.url);

// Ritmo do quiz (1, 4 ou 8 etapas por semana): a meta é teto de empurrão,
// nunca trava. O andamento conta as etapas concluídas desde segunda-feira.
export function ritmoSemana() {
  const meta = C.E.perfil?.quiz_v3?.ritmo?.missoes_por_semana || null;
  if (!meta) return null;
  const hoje = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  hoje.setHours(0, 0, 0, 0);
  const segunda = new Date(hoje); segunda.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7));
  const feitas = Object.entries(C.E.feitosEm || {})
    .filter(([k, em]) => /^(missao|missao_antiga):/.test(k) && em && new Date(em) >= segunda).length;
  return { meta, feitas, cumprida: feitas >= meta };
}

function missaoDoDia(d, nome) {
  const s = C.sequencia();
  const fezHoje = C.E.perfil?.ultimo_dia_streak === new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const seq = fezHoje ? `<b>${s}</b>&nbsp;${s === 1 ? 'dia&nbsp;seguido' : 'dias&nbsp;seguidos'} · feito&nbsp;hoje`
    : s ? `Faça&nbsp;hoje: <b>${s + 1}</b>&nbsp;dias&nbsp;seguidos` : 'Faça hoje e comece a sua&nbsp;sequência';
  const feitas = C.missoesFeitas();
  const ritmo = ritmoSemana();
  // Semana cumprida no ritmo de 1: não empurra outra etapa (adiantar é escolha).
  if (ritmo?.meta === 1 && ritmo.cumprida) {
    return `<div class="card seguir-nivel missao-dia semana-cumprida">${img(v640(d.jornada.capa), null, '')}
      <span><small class="rotulo">Seu ritmo: 1 etapa por semana</small>
        <b class="hj-titulo">Semana cumprida ✓</b><small class="hj-jornada">A próxima etapa entra na segunda. Quer adiantar? <a href="${d.href}">Abrir a próxima etapa</a></small>
        <span class="hj-pilulas"><small class="hj-seq">${ic('flame', 'p')}<span>${seq}</span></small></span></span></div>`;
  }
  const linhaRitmo = !ritmo ? ''
    : ritmo.meta === 1 ? '<small class="hj-ritmo">Sua etapa desta semana (ritmo: 1 por semana). Feita ela, semana cumprida.</small>'
    : ritmo.meta === 8 ? `<small class="hj-ritmo">${ritmo.feitas} de 8 etapas desta semana · hoje cabem 2: faça esta e a próxima já aparece.</small>`
    : `<small class="hj-ritmo">${ritmo.feitas} de ${ritmo.meta} etapas desta semana.</small>`;
  const selo = d.missao?.precisa_de
    ? `<small class="hj-selo">${ic('cpu', 'p')} ${esc(d.missao.precisa_de)}${d.missao.alternativa_celular ? ` <span>${esc(d.missao.alternativa_celular.texto)}</span>` : ''}</small>` : '';
  return `<a class="card seguir-nivel missao-dia" href="${d.href}">${img(v640(d.jornada.capa), null, '')}
    <span><small class="rotulo">${d.ondeParou ? 'Continue de onde parou' : nome ? `${esc(nome)}, sua etapa de hoje` : 'Sua etapa de hoje'}</small>
      <b class="hj-titulo">${esc(d.titulo)}</b><small class="hj-jornada">${esc(d.jornada.titulo)} · ${esc(d.ilha.titulo)}</small>
      ${linhaRitmo}${selo}
      <span class="hj-pilulas"><small class="hj-seq">${ic('flame', 'p')}<span>${seq}</span></small>${feitas ? `<small class="hj-feitas" aria-label="Você já fez ${feitas} ${feitas === 1 ? 'etapa' : 'etapas'}">${ic('target', 'p')}<span><b>${feitas}</b>&nbsp;${feitas === 1 ? 'etapa&nbsp;feita' : 'etapas&nbsp;feitas'}</span></small>` : ''}</span></span><span class="hj-seta" aria-hidden="true">${ic('arrow-right')}</span></a>`;
}

function faixaVisitante() {
  if (!C.visitante()) return '';
  return `<p class="aviso-quiz faixa-visitante">${ic('info', 'p')}<span>Você está <b>sem conta</b>: o progresso pode se perder e os geradores do app pedem conta. Sem conta, dá para criar 1 vez na página inicial.</span><a class="btn pequeno" href="#/perfil">Criar conta grátis</a></p>`;
}
function linhaRestantes() {
  if (C.visitante()) return '';
  const uso = C.E.uso;
  const rest = uso?.restantes_criacoes ?? (uso ? Math.max(0, (uso.lim_geracoes || 0) - (uso.geracoes || 0)) : null);
  if (rest === null) return C.pro() ? '' : '<p class="fraco ini-limite">Conta grátis: 3 criações com IA por dia, mais bônus de sequência e da temporada. No Pro, 30 por dia.</p>';
  const bonus = uso?.bonus ? ` (com +${uso.bonus} de bônus)` : '';
  return `<p class="fraco ini-limite">${ic('sparkles', 'p')} Hoje restam <b>${rest}</b> ${rest === 1 ? 'criação' : 'criações'} com IA${bonus}.${C.pro() ? '' : ' No Pro são 30 por dia.'}</p>`;
}

export async function inicio() {
  const [a, q, dia, jarvis, carrossel, video, temporada] = await Promise.all([
    D.aprenda(), D.quiz(), F.proximaMissao(), D.jornada('jarvis'), D.jornada('carrosseis'), D.jornada('video-e-motion'),
    cardTemporadaInicio().catch((erro) => { console.warn('Card da temporada indisponível.', erro); return ''; }),
  ]);
  const p = C.E.perfil || {};
  const ins = doDia(a.cards);
  const nome = C.visitante() ? '' : primeiroNome(p.nome);
  const comecou = C.missoesFeitas() > 0 || Boolean(p.onboarding_ok);
  const cartoes = [
    { id: 'pagina', titulo: 'Crie sua página de vendas', texto: 'Diga como quer seu site e a IA monta em 30 segundos.',
      capa: 'assets/midia/capas/negocios/site-negocio-local.webp', capa640: 'assets/midia/capas/negocios/site-negocio-local-640.webp', href: '#/ia/pagina', cta: 'Criar minha página' },
    { id: 'carrossel', titulo: carrossel.titulo, texto: 'Um time de IA que monta seus carrosséis virais, você só aprova.',
      capa: 'assets/midia/capas/guias/time-social-media-agentes-arte.webp', capa640: 'assets/midia/capas/guias/time-social-media-agentes-arte-640.webp', href: '#/ia/carrossel', cta: 'Montar meus carrosséis' },
    { id: 'video', titulo: 'Sua animação pronta em segundos', texto: 'A IA monta um vídeo com seu logo pronto pra você postar.', capa: video.capa, href: '#/ia/motion', cta: 'Gerar minha animação' },
    { id: 'jarvis', titulo: 'Crie seu JARVIS', texto: 'Crie seu próprio Assistente Pessoal com IA estilo do HOMEM DE FERRO',
      capa: 'assets/midia/capas/jornadas/jarvis.webp', capa640: 'assets/midia/capas/jornadas/jarvis-640.webp', href: '#/jornada/jarvis', cta: 'Criar meu JARVIS' },
  ];
  const card = (k, i) => `<a class="ini-b-card k-${k.id}${i ? '' : ' destaque'}" href="${k.href}">
        ${k.capa ? `<span class="ini-b-capa">${img(k.capa, k.capa640 || null, '')}</span>` : ''}
        <span class="ini-b-corpo"><span class="ini-b-txt"><h2>${esc(k.titulo)}</h2><p>${esc(k.texto)}</p></span>
        <span class="ini-b-pe"><span class="btn acao${i ? ' pequeno' : ''}">${esc(k.cta)} ${ic('arrow-right', 'p')}</span></span></span></a>`;
  const grade = `<div class="ini-b">${cartoes.map(card).join('')}</div>`;
  // Quem já começou: geradores viram atalhos nomeados, menores que a etapa do dia.
  const atalhos = `<nav class="ini-atalhos" aria-label="Criar com IA"><span class="rotulo">Criar com IA</span>
    ${[['#/ia/pagina', 'app-window', 'Página'], ['#/ia/carrossel', 'layers', 'Carrossel'], ['#/ia/motion', 'play', 'Vídeo'], ['#/ia/posts', 'flame', 'Posts'], ['#/jornada/jarvis', 'robot', 'JARVIS']]
      .map(([h, i, t]) => `<a class="ini-atalho" href="${h}">${ic(i, 'p')}${t}</a>`).join('')}</nav>`;
  const insight = ins ? `<a class="card hoje-insight${comecou ? ' discreto' : ''}" href="#/1-minuto">${ins.arte ? `<span class="hj-ic arte" aria-hidden="true">${img(ins.arte, ins.arte_640 || null, '')}</span>` : `<span class="hj-ic" aria-hidden="true">${ic('timer')}</span>`}<span><small class="rotulo">${ic('timer', 'p')} Insight do dia · 1 min</small><b>${esc(ins.titulo)}</b>${ins.o_que_e && !comecou ? `<small class="hj-linha">${esc(ins.o_que_e)}</small>` : ''}</span><span class="hj-seta" aria-hidden="true">${ic('arrow-right')}</span></a>` : '';
  const caminho = `<section class="secao hoje-seguir" aria-label="Seu caminho">
        ${dia ? missaoDoDia(dia, nome) : ''}
        ${temporada}
        ${insight}
      </section>`;
  return {
    titulo: 'Início',
    html: `${faixaVisitante()}
      ${!p.onboarding_ok && !C.admin() ? `<p class="aviso-quiz">${ic('info', 'p')}<span>${esc(q.pulou.aviso)}</span><a class="btn pequeno" href="#/quiz">Responder agora</a></p>` : ''}
      <div class="hoje-cab">
      <header class="hoje">
        <h2>Em que a IA pode te ajudar&nbsp;<em>hoje</em>?</h2>
        <p>Você segue o passo a passo e sai com o resultado pronto.</p>
      </header>
      </div>
      ${comecou ? `${caminho}${atalhos}${linhaRestantes()}` : `${grade}${linhaRestantes()}${caminho}`}
      ${C.admin() ? '<p class="fraco" style="margin-top:32px">Só o administrador vê: "Casos reais" volta para o Início quando houver caso em <code>data/casos.json</code>.</p>' : ''}`,
  };
}
