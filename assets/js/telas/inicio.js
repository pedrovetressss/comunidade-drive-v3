// Início no estilo Zero Code: a pergunta do dia, 4 cartões grandes com o que mais procuram hoje
// (pedido do Pedro: JARVIS, página de vendas, carrosséis automáticos, posts e anúncios virais),
// depois "continue de onde parou" com o nível, e o insight do dia numa linha.
import { esc, ic, img, v640, primeiroNome } from '../ui.js?v=202612070920';
import * as C from '../conta.js?v=202612070920';
import * as D from '../dados.js?v=202612070920';
import * as F from './forbia.js?v=202612070920';
import { linhaNivel } from './nivel.js?v=202612070920';
import { doDia } from './aprenda.js?v=202612070920';

export async function inicio() {
  const [L, a, q, jarvis, pagina, social, conteudo] = await Promise.all([linhaNivel(), D.aprenda(), D.quiz(),
    D.guia('jarvis-gratis-stack'), D.projeto('chicote'), D.guia('time-social-media-agentes'), D.mapa('conteudo-que-traz-cliente')]);
  const p = C.E.perfil || {};
  const quiz = p.quiz_v3 || {};
  const prox = await F.proximaEtapa();
  // O primeiro passo do quiz vale enquanto não foi feito; depois, a próxima etapa do mapa
  let passo = null;
  const pq = quiz.primeiro_passo;
  if (pq && !C.lembrado('passo-quiz-ok') && C.E.feitos.size === 0) passo = { rotulo: 'Seu primeiro passo', titulo: pq.titulo, href: pq.href, meta: pq.tempo };
  if (!passo && prox) passo = { rotulo: C.E.feitos.size ? 'Continue de onde parou' : 'Comece por aqui', titulo: prox.etapa.titulo, href: prox.href, meta: `${prox.etapa.tempo} · ${prox.mapa.titulo}, etapa ${prox.etapa.numero} de ${prox.mapa.etapas.length}` };
  const ins = doDia(a.cards);
  const nome = C.visitante() ? '' : primeiroNome(p.nome);
  const ganchos = conteudo?.etapas?.find((e) => e.numero === 3);
  const cartoes = [
    { c: 'c1', titulo: 'Seu JARVIS', texto: 'Crie seu próprio Assistente JARVIS com IA estilo HOMEM DE FERRO de GRAÇA',
      tempo: jarvis?.tempo, capa: 'assets/midia/capas/telas/inicio-jarvis.webp', capa640: 'assets/midia/capas/telas/inicio-jarvis-640.webp', href: '#/guias/jarvis-gratis-stack', cta: 'Criar meu JARVIS' },
    { c: 'c2', titulo: 'Página de vendas', texto: 'Landing de conversão, cardápio digital ou página de serviço, com botão de WhatsApp e rápida no celular.',
      tempo: pagina?.tempo, capa: pagina?.capa, href: '#/projetos/chicote', cta: 'Criar minha página' },
    { c: 'c3', titulo: 'Carrosséis automáticos', texto: 'Uma equipe de agentes deixa as ideias, os rascunhos e o carrossel no seu visual prontos toda manhã.',
      tempo: social?.tempo, capa: social?.capa, capa640: social?.capa_640, href: '#/guias/time-social-media-agentes', cta: 'Montar meus carrosséis' },
    { c: 'c4', titulo: 'Posts e anúncios virais', texto: '10 ganchos tirados do que já funcionou no seu nicho e 5 anúncios com ângulos diferentes para testar.',
      tempo: ganchos?.tempo, capa: conteudo?.capa, href: '#/mapas/conteudo-que-traz-cliente/3', cta: 'Criar meus posts' },
  ];
  return {
    titulo: 'Início',
    html: `${!p.onboarding_ok && !C.admin() ? `<p class="aviso-quiz">${ic('info', 'p')}<span>${esc(q.pulou.aviso)}</span><a class="btn pequeno" href="#/quiz">Responder agora</a></p>` : ''}
      <header class="hoje">
        <h1>O que a IA vai fazer por você <em>hoje</em>?</h1>
        <p>${nome ? `${esc(nome)}, escolha` : 'Escolha'} um. Você segue o passo a passo e sai com o resultado pronto para usar.</p>
      </header>
      <div class="hoje-grade">${cartoes.map((k) => `<a class="hoje-card ${k.c}" href="${k.href}">
          <span class="hoje-topo"><h2>${esc(k.titulo)}</h2>${k.tempo ? `<span class="hoje-tempo">~${esc(k.tempo)}</span>` : ''}</span>
          <p>${esc(k.texto)}</p>
          ${k.capa ? `<span class="hoje-visual">${img(k.capa, k.capa640 || null, '', { sizes: '(max-width: 900px) 100vw, 420px' })}</span>` : ''}
          <span class="hoje-cta"><span class="seta">${ic('arrow-right', 'p')}</span>${esc(k.cta)}</span></a>`).join('')}</div>
      <section class="secao hoje-seguir" aria-label="Seu caminho">
        ${passo ? `<div class="card seguir-passo"><span class="rotulo">${esc(passo.rotulo)}</span><h2>${esc(passo.titulo)}</h2>
          <p class="meta"><span>${ic('clock')}${esc(passo.meta || '')}</span></p>
          <div class="acoes"><a class="btn acao" href="${passo.href}" data-passo>Continuar${ic('arrow-right')}</a><a class="btn fantasma" href="#/mapas">Ver os mapas</a></div></div>`
    : `<div class="card seguir-passo"><span class="rotulo">Mapas concluídos</span><h2>Você terminou os seus mapas</h2><div class="acoes"><a class="btn acao" href="#/mapas">Escolher outro</a></div></div>`}
        <a class="card seguir-nivel" href="#/nivel">${img(v640(L.atual.capa), null, '')}
          <span><b>${nome ? `${esc(nome)}, você` : 'Você'} é ${esc(L.atual.nome)}</b><small>${esc(L.txt)}</small>${L.prox ? F.barra(L.feitos, L.alvoN) : ''}</span>${ic('chevron-right')}</a>
      </section>
      ${ins ? `<a class="card hoje-insight" href="#/1-minuto">${ic('timer', 'g')}<span><small>Insight do dia · 1 min</small><b>${esc(ins.titulo)}</b></span>${ic('chevron-right')}</a>` : ''}
      ${C.admin() ? '<p class="fraco" style="margin-top:32px">Só o administrador vê: "Casos reais" volta para o Início quando houver caso em <code>data/casos.json</code>.</p>' : ''}`,
    montar: (el) => el.querySelector('[data-passo]')?.addEventListener('click', () => { if (passo?.rotulo === 'Seu primeiro passo') C.lembrar('passo-quiz-ok', true); }),
  };
}
