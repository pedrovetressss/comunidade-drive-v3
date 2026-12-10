// Início: a pergunta do dia, os 4 cards da planta 1.4 (JARVIS, página de vendas,
// carrosséis automáticos e vídeo), a missão do dia (com a sequência) e o insight do dia.
// Os cartões não mostram tempo (Pedro: "exclua aquele '20min' do card").
import { esc, ic, img, v640, primeiroNome } from '../ui.js?v=202612092157';
import * as C from '../conta.js?v=202612092157';
import * as D from '../dados.js?v=202612092157';
import * as F from './forbia.js?v=202612092157';
import { doDia } from './aprenda.js?v=202612092157';
import { cssDaTela } from '../ui.js?v=202612092157';
await cssDaTela(import.meta.url);

// Missão do dia (parte 3.3): a próxima missão pelo que a pessoa já fez e onde parou, e o que ela faz pela sequência
function missaoDoDia(d, nome) {
  const s = C.sequencia();
  const fezHoje = C.E.perfil?.ultimo_dia_streak === new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const seq = fezHoje ? `Feito hoje: ${s} ${s === 1 ? 'dia seguido' : 'dias seguidos'}.`
    : s ? `Faça hoje e chegue a ${s + 1} dias seguidos.` : 'Faça hoje e comece a sua sequência.';
  const feitas = C.missoesFeitas();
  return `<a class="card seguir-nivel missao-dia" href="${d.href}">${img(v640(d.jornada.capa), null, '')}
    <span><small class="rotulo">${d.ondeParou ? 'Continue de onde parou' : nome ? `${esc(nome)}, sua missão de hoje` : 'Sua missão de hoje'}</small>
      <b>${esc(d.titulo)}</b><small>${esc(d.jornada.titulo)} · ${esc(d.ilha.titulo)}</small>
      <small class="hj-seq">${ic('flame', 'p')} ${seq}${feitas ? ` Você já fez ${feitas} ${feitas === 1 ? 'missão' : 'missões'}.` : ''}</small></span><span class="hj-seta" aria-hidden="true">${ic('arrow-right')}</span></a>`;
}

export async function inicio() {
  const [a, q, dia, jarvis, carrossel, video] = await Promise.all([D.aprenda(), D.quiz(), F.proximaMissao(), D.jornada('jarvis'), D.jornada('carrosseis'), D.jornada('video-e-motion')]);
  const p = C.E.perfil || {};
  const ins = doDia(a.cards);
  const nome = C.visitante() ? '' : primeiroNome(p.nome);
  // Os 4 cards da planta 1.4: o JARVIS abre as ilhas da jornada; os outros, o gerador do DRIVE AI; "abre" diz qual tela abre
  const T = 'assets/midia/capas/telas/';
  const cartoes = [
    { id: 'jarvis', titulo: 'Crie seu JARVIS', texto: 'Crie seu próprio Assistente Pessoal com IA estilo do HOMEM DE FERRO',
      capa: 'assets/midia/capas/jornadas/jarvis.webp', capa640: 'assets/midia/capas/jornadas/jarvis-640.webp', href: '#/jornada/jarvis', cta: 'Criar meu JARVIS', abre: `As ilhas do JARVIS, com as ${D.missoesDe(jarvis).length} missões` },
    { id: 'pagina', titulo: 'Crie sua página de vendas', texto: 'Responda 5 perguntas e a IA monta a página do seu negócio, pronta para pôr no ar.',
      capa: 'assets/midia/capas/negocios/site-negocio-local.webp', capa640: 'assets/midia/capas/negocios/site-negocio-local-640.webp', href: '#/ia/pagina', cta: 'Criar minha página', abre: 'O gerador de página, com as 5 perguntas' },
    { id: 'carrossel', titulo: carrossel.titulo, texto: 'Um time de IA que monta seus carrosséis virais de forma automática, você só configura e aprova.',
      capa: 'assets/midia/capas/guias/time-social-media-agentes-arte.webp', capa640: 'assets/midia/capas/guias/time-social-media-agentes-arte-640.webp', href: '#/ia/carrossel', cta: 'Montar meus carrosséis', abre: 'O gerador de carrossel, com o rascunho de toda manhã' },
    // O card de vídeo leva ao gerador de animação do DRIVE AI (a jornada de vídeo continua na Jornada)
    { id: 'video', titulo: 'Sua animação pronta em segundos', texto: 'A IA monta o vídeo com o seu logo, pronto para postar.', capa: video.capa, href: '#/ia/motion', cta: 'Criar minha animação', abre: 'O gerador de animação, com o seu logo' },
  ];
  // Hierarquia: o JARVIS é o destaque (largo, arte horizontal) e os outros 3 ficam iguais embaixo, com a arte de ponta a
  // ponta que se funde no card; a cor do brilho de cada card vem da arte dele
  const card = (k, i) => `<a class="ini-b-card k-${k.id}${i ? '' : ' destaque'}" href="${k.href}">
        ${k.capa ? `<span class="ini-b-capa">${img(k.capa, k.capa640 || null, '')}</span>` : ''}
        <span class="ini-b-corpo"><span class="ini-b-txt"><h2>${esc(k.titulo)}</h2><p>${esc(k.texto)}</p></span>
        <span class="ini-b-pe"><span class="btn acao${i ? ' pequeno' : ''}">${esc(k.cta)} ${ic('arrow-right', 'p')}</span><small>Abre: ${esc(k.abre)}</small></span></span></a>`;
  const grade = `<div class="ini-b">${cartoes.map(card).join('')}</div>`
;
  return {
    titulo: 'Início',
    html: `${!p.onboarding_ok && !C.admin() ? `<p class="aviso-quiz">${ic('info', 'p')}<span>${esc(q.pulou.aviso)}</span><a class="btn pequeno" href="#/quiz">Responder agora</a></p>` : ''}
      <div class="hoje-cab">
      <header class="hoje">
        <h1>Em que a IA pode te ajudar&nbsp;<em>hoje</em>?</h1>
        <p>Você segue o passo a passo e sai com o resultado pronto.</p>
      </header>
      </div>
      ${grade}
      <section class="secao hoje-seguir" aria-label="Seu caminho">
        ${dia ? missaoDoDia(dia, nome) : ''}
        ${ins ? `<a class="card hoje-insight" href="#/1-minuto">${ins.arte ? `<span class="hj-ic arte" aria-hidden="true">${img(ins.arte, ins.arte_640 || null, '')}</span>` : `<span class="hj-ic" aria-hidden="true">${ic('timer')}</span>`}<span><small class="rotulo">${ic('timer', 'p')} Insight do dia · 1 min</small><b>${esc(ins.titulo)}</b>${ins.o_que_e ? `<small class="hj-linha">${esc(ins.o_que_e)}</small>` : ''}</span><span class="hj-seta" aria-hidden="true">${ic('arrow-right')}</span></a>` : ''}
      </section>
      ${C.admin() ? '<p class="fraco" style="margin-top:32px">Só o administrador vê: "Casos reais" volta para o Início quando houver caso em <code>data/casos.json</code>.</p>' : ''}`,
  };
}
