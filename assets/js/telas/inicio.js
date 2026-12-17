// Início: a pergunta do dia, os 4 cards da planta 1.4 (página de vendas, carrosséis,
// vídeo e JARVIS), a missão do dia (com a sequência) e o insight do dia.
// Os cartões não mostram tempo (Pedro: "exclua aquele '20min' do card").
import { esc, ic, img, v640, primeiroNome } from '../ui.js?v=202612170508';
import * as C from '../conta.js?v=202612170508';
import * as D from '../dados.js?v=202612170508';
import * as F from './forbia.js?v=202612170508';
import { doDia } from './aprenda.js?v=202612170508';
import { desenhoIlhas, ligarRevelacao } from './jornada.js?v=202612170508';
import { cssDaTela } from '../ui.js?v=202612170508';
await cssDaTela(import.meta.url);

// Missão do dia (parte 3.3): a próxima missão pelo que a pessoa já fez e onde parou, e o que ela faz pela sequência
function missaoDoDia(d, nome) {
  const s = C.sequencia();
  const fezHoje = C.E.perfil?.ultimo_dia_streak === new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  // &nbsp; prende cada pedaço: no celular a pílula quebra entre os pedaços, nunca no meio de "feito hoje"
  const seq = fezHoje ? `<b>${s}</b>&nbsp;${s === 1 ? 'dia&nbsp;seguido' : 'dias&nbsp;seguidos'} · feito&nbsp;hoje`
    : s ? `Faça&nbsp;hoje: <b>${s + 1}</b>&nbsp;dias&nbsp;seguidos` : 'Faça hoje e comece a sua&nbsp;sequência';
  const feitas = C.missoesFeitas();
  return `<a class="card seguir-nivel missao-dia" href="${d.href}">${img(v640(d.jornada.capa), null, '')}
    <span><small class="rotulo">${d.ondeParou ? 'Continue de onde parou' : nome ? `${esc(nome)}, sua etapa de hoje` : 'Sua etapa de hoje'}</small>
      <b>${esc(d.titulo)}</b><small>${esc(d.jornada.titulo)} · ${esc(d.ilha.titulo)}</small>
      <span class="hj-pilulas"><small class="hj-seq">${ic('flame', 'p')}<span>${seq}</span></small>${feitas ? `<small class="hj-feitas" aria-label="Você já fez ${feitas} ${feitas === 1 ? 'etapa' : 'etapas'}">${ic('target', 'p')}<span><b>${feitas}</b>&nbsp;${feitas === 1 ? 'etapa&nbsp;feita' : 'etapas&nbsp;feitas'}</span></small>` : ''}</span></span><span class="hj-seta" aria-hidden="true">${ic('arrow-right')}</span></a>`;
}

export async function inicio() {
  const [a, q, dia, jarvis, carrossel, video, zero, niveis] = await Promise.all([D.aprenda(), D.quiz(), F.proximaMissao(), D.jornada('jarvis'), D.jornada('carrosseis'), D.jornada('video-e-motion'), D.jornada('claude-do-zero'), D.niveis()]);
  const p = C.E.perfil || {};
  const ins = doDia(a.cards);
  const nome = C.visitante() ? '' : primeiroNome(p.nome);
  // Página de vendas abre o destaque; os outros cards preservam suas rotas.
  const cartoes = [
    { id: 'pagina', titulo: 'Crie sua página de vendas', texto: 'Diga como quer seu site e a IA monta em 30 segundos.',
      capa: 'assets/midia/capas/negocios/site-negocio-local.webp', capa640: 'assets/midia/capas/negocios/site-negocio-local-640.webp', href: '#/ia/pagina', cta: 'Criar minha página', abre: 'O gerador de página, com o seu briefing' },
    { id: 'carrossel', titulo: carrossel.titulo, texto: 'Um time de IA que monta seus carrosséis virais, você só aprova.',
      capa: 'assets/midia/capas/guias/time-social-media-agentes-arte.webp', capa640: 'assets/midia/capas/guias/time-social-media-agentes-arte-640.webp', href: '#/ia/carrossel', cta: 'Montar meus carrosséis', abre: 'O gerador de carrossel, com o rascunho de toda manhã' },
    // O card de vídeo leva ao gerador de animação do DRIVE AI (a jornada de vídeo continua na Jornada)
    { id: 'video', titulo: 'Sua animação pronta em segundos', texto: 'A IA monta um vídeo com seu logo pronto pra você postar.', capa: video.capa, href: '#/ia/motion', cta: 'Gerar minha animação', abre: 'O gerador de animação, com o seu logo' },
    { id: 'jarvis', titulo: 'Crie seu JARVIS', texto: 'Crie seu próprio Assistente Pessoal com IA estilo do HOMEM DE FERRO',
      capa: 'assets/midia/capas/jornadas/jarvis.webp', capa640: 'assets/midia/capas/jornadas/jarvis-640.webp', href: '#/jornada/jarvis', cta: 'Criar meu JARVIS', abre: `As fases do JARVIS, com as ${D.missoesDe(jarvis).length} etapas` },
  ];
  // Página de vendas fica em destaque; os outros 3 cards mantêm o mesmo tamanho abaixo.
  const card = (k, i) => `<a class="ini-b-card k-${k.id}${i ? '' : ' destaque'}" href="${k.href}">
        ${k.capa ? `<span class="ini-b-capa">${img(k.capa, k.capa640 || null, '')}</span>` : ''}
        <span class="ini-b-corpo"><span class="ini-b-txt"><h2>${esc(k.titulo)}</h2><p>${esc(k.texto)}</p></span>
        <span class="ini-b-pe"><span class="btn acao${i ? ' pequeno' : ''}">${esc(k.cta)} ${ic('arrow-right', 'p')}</span></span></span></a>`;
  const grade = `<div class="ini-b">${cartoes.map(card).join('')}</div>`
;
  // Tela inicial por nível: iniciante (nível 1) abre na jornada inicial com o caminho;
  // os demais abrem no nível deles, com a próxima etapa. Quiz da primeira vez vem antes (app.js).
  const nivelAtual = niveis.niveis[C.nivel() - 1] || niveis.niveis[0];
  const zeroFeitas = D.missoesDe(zero).filter((m) => C.feito('missao', m.id)).length;
  const zeroProx = D.missoesDe(zero).find((m) => !C.feito('missao', m.id));
  const abertura = C.nivel() <= 1 && zeroProx ? `<section class="secao ini-jornada" aria-label="Sua jornada inicial">
      <span class="rotulo">Nível Aprendiz · sua jornada inicial</span>
      <h1>${esc(zero.titulo)}</h1><p class="subtitulo">${esc(zero.subtitulo)}</p>
      <div class="acoes"><a class="btn acao" href="#/jornada/${zero.id}/${zeroProx.numero}">${zeroFeitas ? `Continuar na etapa ${zeroProx.numero}` : 'Começar'}${ic('arrow-right')}</a>
      <a class="btn fantasma" href="#/jornada">Ver todas as jornadas</a></div>
      ${desenhoIlhas(zero)}</section>`
    : `<section class="secao ini-nivel" aria-label="Seu nível">
      <span class="rotulo">Nível ${nivelAtual.n} · ${esc(nivelAtual.nome)}</span>
      <h1>${esc(nivelAtual.frase)}</h1>
      <div class="acoes"><a class="btn acao" href="#/jornada">Continuar na Jornada${ic('arrow-right')}</a>
      <a class="btn fantasma" href="#/em-alta">Ver o Em alta do mês</a></div></section>`;
  return {
    titulo: 'Início',
    montar: (el, sinal) => ligarRevelacao(el, sinal),
    html: `${!p.onboarding_ok && !C.admin() ? `<p class="aviso-quiz">${ic('info', 'p')}<span>${esc(q.pulou.aviso)}</span><a class="btn pequeno" href="#/quiz">Responder agora</a></p>` : ''}
      ${abertura}
      <div class="hoje-cab">
      <header class="hoje">
        <h2>Em que a IA pode te ajudar&nbsp;<em>hoje</em>?</h2>
        <p>Você segue o passo a passo e sai com o resultado pronto.</p>
      </header>
      </div>
      ${grade}
      ${C.pro() ? '' : '<p class="fraco ini-limite">No Grátis, as criações com IA têm limite diário. Bônus de sequência e temporada liberam extras.</p>'}
      <section class="secao hoje-seguir" aria-label="Seu caminho">
        ${dia ? missaoDoDia(dia, nome) : ''}
        ${ins ? `<a class="card hoje-insight" href="#/1-minuto">${ins.arte ? `<span class="hj-ic arte" aria-hidden="true">${img(ins.arte, ins.arte_640 || null, '')}</span>` : `<span class="hj-ic" aria-hidden="true">${ic('timer')}</span>`}<span><small class="rotulo">${ic('timer', 'p')} Insight do dia · 1 min</small><b>${esc(ins.titulo)}</b>${ins.o_que_e ? `<small class="hj-linha">${esc(ins.o_que_e)}</small>` : ''}</span><span class="hj-seta" aria-hidden="true">${ic('arrow-right')}</span></a>` : ''}
      </section>
      ${C.admin() ? '<p class="fraco" style="margin-top:32px">Só o administrador vê: "Casos reais" volta para o Início quando houver caso em <code>data/casos.json</code>.</p>' : ''}`,
  };
}
