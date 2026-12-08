// Início no estilo Zero Code: a pergunta do dia, 4 cartões grandes com o que mais procuram hoje
// (pedido do Pedro: JARVIS, página de vendas, carrosséis automáticos, posts e anúncios virais),
// depois o nível e o insight do dia.
// Ajustes 3 (3B), pedido do Pedro: "excluir esse 'comece por aqui' do inicio" (o card inteiro). Saem as 3 versões do card
// de próximo passo e o "Mapas concluídos"; o próximo passo continua em Mapas e no fim de cada etapa. O lugar ao lado do
// título fica pronto para o card "Criar animação em motion" (Parte 3C).
// Ajustes 3 (3.5), pedido do Pedro: "exclua aquele '20min' do card": os cartões não mostram mais o tempo.
// Ajustes 3 (3C), pedido do Pedro: "troque o card 'comece por aqui' por um card de 'criar animação em motion'": o card fica ao
// lado do título (1440) ou logo abaixo dele (celular) e abre o gerador #/ia/motion. Os 4 cartões de baixo continuam.
import { esc, ic, img, v640, primeiroNome } from '../ui.js?v=202612080327';
import * as C from '../conta.js?v=202612080327';
import * as D from '../dados.js?v=202612080327';
import * as F from './forbia.js?v=202612080327';
import { linhaNivel } from './nivel.js?v=202612080327';
import { doDia } from './aprenda.js?v=202612080327';

export async function inicio() {
  const [L, a, q, social, conteudo] = await Promise.all([linhaNivel(), D.aprenda(), D.quiz(),
    D.guia('time-social-media-agentes'), D.mapa('conteudo-que-traz-cliente')]);
  const p = C.E.perfil || {};
  const ins = doDia(a.cards);
  const nome = C.visitante() ? '' : primeiroNome(p.nome);
  const cartoes = [
    { c: 'c1', titulo: 'Crie seu JARVIS', texto: 'Crie seu próprio Assistente Pessoal com IA estilo do HOMEM DE FERRO',
      capa: 'assets/midia/capas/telas/inicio-jarvis.webp', capa640: 'assets/midia/capas/telas/inicio-jarvis-640.webp', href: '#/guias/jarvis-gratis-stack', cta: 'Criar meu JARVIS' },
    { c: 'c2', titulo: 'Crie sua página de vendas', texto: 'Responda 7 perguntas e a IA monta a página do seu negócio, pronta para pôr no ar.',
      capa: 'assets/midia/capas/renda/site-negocio-local.webp', capa640: 'assets/midia/capas/renda/site-negocio-local-640.webp', href: '#/ia/pagina', cta: 'Criar minha página' },
    // Ajustes 3 (3.3): o card gera a página na IA DRIVE-ON; a capa sai do print do Chicote (tinha "Barba feita…") para a arte da página com WhatsApp
    { c: 'c3', titulo: 'Carrosséis automáticos', texto: 'Um time de IA monta toda manhã as ideias, os textos e o visual. Você só aprova.',
      capa: social?.capa, capa640: social?.capa_640, href: '#/guias/time-social-media-agentes', cta: 'Montar meus carrosséis' },
    { c: 'c4', titulo: 'Posts e anúncios virais', texto: 'Fale do seu negócio e receba 10 ideias de post com a primeira frase pronta e 5 anúncios.',
      capa: conteudo?.capa, href: '#/ia/posts', cta: 'Criar meus posts' }, // Ajustes 3 (3.4): gera na IA DRIVE-ON
  ];
  return {
    titulo: 'Início',
    html: `${!p.onboarding_ok && !C.admin() ? `<p class="aviso-quiz">${ic('info', 'p')}<span>${esc(q.pulou.aviso)}</span><a class="btn pequeno" href="#/quiz">Responder agora</a></p>` : ''}
      <div class="hoje-cab">
      <header class="hoje">
        <h1>Em que a IA pode te ajudar&nbsp;<em>hoje</em>?</h1>
        <p>Você segue o passo a passo e sai com o resultado pronto.</p>
      </header>
      <a class="hoje-motion" href="#/ia/motion">
        <span class="hm-tela" aria-hidden="true"><i></i><i></i><i></i><b></b></span>
        <span class="hm-txt"><h2>Criar animação em motion</h2><small>Um vídeo animado do seu negócio, pronto para postar</small></span>
        <span class="seta" aria-hidden="true">${ic('arrow-right', 'p')}</span></a>
      </div>
      <div class="hoje-grade">${cartoes.map((k) => `<a class="hoje-card ${k.c}" href="${k.href}">
          <span class="hoje-topo"><h2>${esc(k.titulo)}</h2></span>
          <p>${esc(k.texto)}</p>
          ${k.capa ? `<span class="hoje-visual">${img(k.capa, k.capa640 || null, '')}</span>` : ''}
          <span class="hoje-cta"><span class="seta">${ic('arrow-right', 'p')}</span>${esc(k.cta)}</span></a>`).join('')}</div>
      <section class="secao hoje-seguir" aria-label="Seu caminho">
        <a class="card seguir-nivel" href="#/nivel">${img(v640(L.atual.capa), null, '')}
          <span><b>${nome ? `${esc(nome)}, você` : 'Você'} é ${esc(L.atual.nome)}</b><small>${esc(L.txt)}</small>${L.prox ? F.barra(L.feitos, L.alvoN) : ''}</span>${ic('chevron-right')}</a>
        ${ins ? `<a class="card hoje-insight" href="#/1-minuto">${ic('timer', 'g')}<span><small>Insight do dia · 1 min</small><b>${esc(ins.titulo)}</b></span>${ic('chevron-right')}</a>` : ''}
      </section>
      ${C.admin() ? '<p class="fraco" style="margin-top:32px">Só o administrador vê: "Casos reais" volta para o Início quando houver caso em <code>data/casos.json</code>.</p>' : ''}`,
  };
}
