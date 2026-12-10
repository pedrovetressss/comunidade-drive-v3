// DRIVE AI: o chat da comunidade e os geradores (página de vendas, posts e anúncios, animação em motion e carrossel).
// Motion: o Gemini escolhe as cenas da biblioteca do motor, a prévia roda num iframe sandbox e o vídeo é gravado aqui.
// Carrossel: os slides são desenhados aqui (canvas 1080×1350) e baixados em PNG. Logo e fotos da pessoa ficam no navegador.
// Tudo passa pela Edge Function `drive-on`: ela confere a sessão e o limite do dia, guarda o histórico e chama o Gemini.
// O navegador só apaga a própria conversa (chat_v3) e lê o próprio uso (ia_uso_hoje_v3), pelo RLS.
import { esc, ic, toast, copiar } from '../ui.js?v=202612092259';
import { sb } from '../supabase.js?v=202612092259';
import { md } from '../markdown.js?v=202612092259';
import * as C from '../conta.js?v=202612092259';
import { esfera } from '../esfera.js?v=202612092259';
import { voltarSimples } from './forbia.js?v=202612092259';
import * as MO from '../motion.js?v=202612092259';
import { ICONES } from '../icones.js?v=202612092259';
import { cssDaTela } from '../ui.js?v=202612092259';
await cssDaTela(import.meta.url);

async function chamar(corpo) {
  const { data, error } = await sb.functions.invoke('drive-on', { body: corpo });
  if (error) {
    let msg = 'Sem conexão com a IA agora. Confira a internet e tente de novo.';
    try { const j = await error.context?.json(); if (j?.erro) msg = j.erro; } catch { /* resposta sem corpo */ }
    throw new Error(msg);
  }
  return data;
}
const usoHoje = async () => { const { data } = await sb.rpc('ia_uso_hoje_v3'); return data; };

// Bateu no limite: o caminho para o Pro (o evento bateu_limite já foi gravado no servidor, e alimenta os sinais)
function limiteHTML(uso, tipo) {
  const msg = tipo === 'geracao';
  if (uso?.pro) return `<div class="card porta ia-porta">${ic('clock', 'g')}<h3>Você usou ${msg ? `as ${uso.lim_geracoes} gerações` : `as ${uso.lim_mensagens} mensagens`} de hoje</h3>
    <p class="mudo">O limite volta amanhã, à meia-noite de Brasília.</p></div>`;
  return `<div class="card porta ia-porta">${ic('lock', 'g')}<h3>${msg ? 'Sua geração grátis de hoje já foi' : `Suas ${uso?.lim_mensagens || 5} mensagens grátis de hoje acabaram`}</h3>
    <p class="mudo">Volta amanhã, ou agora com o Pro: 100 mensagens e 10 gerações por dia na DRIVE AI, e tudo da comunidade sem limite.</p>
    <div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div></div>`;
}
function semLimite(tipo) {
  const hoje = new Date().toDateString();
  if (C.pro() || C.lembrado(`sinal-ia-${tipo}`) === hoje) return;
  C.lembrar(`sinal-ia-${tipo}`, hoje);
  setTimeout(() => import('../sinal.js?v=202612092259').then((m) => m.mostrarSinal('limite')), 600);
}

// =====================================================================================
// Chat
// =====================================================================================
// Sugestões: o rótulo curto aparece no chip; o texto inteiro é o que vai para a IA
const SUGESTOES = [
  ['Por onde começo com IA?', 'Por onde eu começo, se nunca usei IA?'],
  ['3 serviços com IA para vender', 'Me dá 3 ideias de serviço com IA para vender ainda este mês'],
  ['Trazer cliente antigo de volta', 'Escreve uma mensagem de WhatsApp para trazer cliente antigo de volta'],
];
// Os 4 geradores numa barra só, ícone + nome
const CRIAR = [['#/ia/pagina', 'app-window', 'Página'], ['#/ia/carrossel', 'layers', 'Carrossel'], ['#/ia/motion', 'play', 'Vídeo'], ['#/ia/posts', 'flame', 'Posts']];

// A conversa só dura enquanto a pessoa está nesta tela (Pedro, 08/12: "quando o usuario sair a conversa limpa"):
// ao abrir, apaga o que sobrou (fechou a aba no meio); ao trocar de tela, apaga na hora. O RLS só deixa apagar as próprias linhas.
const limparConversa = () => sb.from('chat_v3').delete().gte('id', 0).then(() => {}, () => {});
let vigiaSaida = false;
export async function chat() {
  const [, uso] = await Promise.all([limparConversa(), usoHoje().catch(() => null)]);
  if (!vigiaSaida) {
    vigiaSaida = true;
    let naTela = true;
    window.addEventListener('hashchange', () => {
      const agora = location.hash === '#/ia';
      if (naTela && !agora) limparConversa();
      naTela = agora;
    });
  }
  const msgs = [];
  const bolha = (m) => `<div class="ia-msg ${m.papel === 'user' ? 'eu' : 'ela'}">${m.papel === 'user' ? `<p>${esc(m.texto)}</p>` : `<div class="ia-md">${md(m.texto)}</div>`}</div>`;
  const resta = uso ? uso.lim_mensagens - uso.mensagens : null;
  return {
    titulo: 'DRIVE AI',
    classe: 'estreito ia-tela',
    html: `<section class="ia-chat${msgs.length ? '' : ' vazio'}" data-ia>
        <div class="ia-topo"><h1 class="sr">DRIVE AI</h1><canvas class="ia-esfera" aria-hidden="true"></canvas><p class="ia-sub">Converse com a IA e peça a página de vendas, o carrossel, o vídeo animado ou os posts do seu negócio.</p></div>
        <div class="ia-msgs" aria-live="polite">${msgs.map(bolha).join('')}</div>
        <div class="ia-sugestoes" aria-label="Sugestões para começar">${SUGESTOES.map(([r, t]) => `<button type="button" data-sugestao="${esc(t)}">${esc(r)}</button>`).join('')}</div>
        <div class="ia-entrada">${uso && resta <= 0 ? limiteHTML(uso, 'mensagem') : formHTML(uso)}</div>
      </section>`,
    montar: (el) => montarChat(el, uso),
  };
}
function formHTML(uso) {
  const resta = uso ? uso.lim_mensagens - uso.mensagens : null;
  return `<form class="ia-form" novalidate>
      <label class="sr" for="ia-texto">Sua mensagem para a DRIVE AI</label>
      <textarea id="ia-texto" rows="1" maxlength="2000" placeholder="Pergunte ou peça algo…" required></textarea>
      <button class="btn acao" type="submit" aria-label="Enviar">${ic('send')}</button>
      <nav class="ia-criar" aria-label="Criar com a IA">${CRIAR.map(([h, i, t]) => `<a href="${h}">${ic(i)}<span>${t}</span></a>`).join('')}</nav>
    </form>
    ${uso && !uso.pro && resta <= 2 ? `<p class="fraco ia-aviso">${resta === 1 ? 'Resta 1 mensagem grátis hoje.' : `Restam ${resta} mensagens grátis hoje.`} <a href="#/planos">No Pro, são 100 por dia.</a></p>` : ''}`;
}
// Aviso curto quando a IA não respondeu (Parte 3D): a pessoa não vê o fallback, só o "Tentar de novo" se tudo cair
const erroChat = (msg, texto) => `<div class="ia-msg ela erro-ia"><p>${esc(msg)}</p><button class="btn fantasma" type="button" data-tentar="${esc(texto)}">${ic('refresh-cw')}Tentar de novo</button></div>`;
const erroGerador = (msg) => `<div class="card pad erro-ia">${ic('triangle-alert', 'g')}<p>${esc(msg)}</p><button class="btn fantasma" type="button" data-tentar>${ic('refresh-cw')}Tentar de novo</button></div>`;
function montarChat(el, usoInicial) {
  const raiz = el.querySelector('[data-ia]');
  const core = esfera(raiz.querySelector('.ia-esfera'));
  const lista = raiz.querySelector('.ia-msgs');
  const rolar = () => lista.lastElementChild?.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (lista.children.length) setTimeout(() => lista.lastElementChild.scrollIntoView({ block: 'end' }), 50);
  let ocupado = false;

  async function enviar(texto) {
    texto = texto.trim();
    if (!texto || ocupado) return;
    ocupado = true;
    raiz.classList.remove('vazio');
    core.medir();
    lista.insertAdjacentHTML('beforeend', `<div class="ia-msg eu"><p>${esc(texto)}</p></div><div class="ia-msg ela pensando" role="status"><span class="ia-pontos"><i></i><i></i><i></i></span><span class="sr">A DRIVE AI está pensando</span></div>`);
    rolar();
    core.estado('pensando');
    const form = raiz.querySelector('.ia-form'); const ta = form?.querySelector('textarea'); const bt = form?.querySelector('button');
    if (ta) { ta.value = ''; ta.style.height = ''; }
    if (bt) bt.disabled = true;
    const espera = lista.querySelector('.pensando');
    try {
      const r = await chamar({ acao: 'chat', texto });
      espera.remove();
      if (r.ok) {
        core.estado('respondendo');
        lista.insertAdjacentHTML('beforeend', `<div class="ia-msg ela nova"><div class="ia-md">${md(r.resposta)}</div></div>`);
        rolar();
        setTimeout(() => core.estado('repouso'), 1800);
      } else if (r.motivo === 'limite') {
        core.estado('repouso');
        lista.lastElementChild?.remove(); // a mensagem não foi enviada
        raiz.querySelector('.ia-entrada').innerHTML = limiteHTML(r.uso, 'mensagem');
        semLimite('chat');
        return;
      } else {
        core.estado('repouso');
        lista.insertAdjacentHTML('beforeend', erroChat(r.erro || 'Não deu certo agora.', texto));
        if (ta) ta.value = texto;
      }
      if (r.uso) {
        const resta = r.uso.lim_mensagens - r.uso.mensagens;
        const entrada = raiz.querySelector('.ia-entrada');
        if (resta <= 0 && !r.uso.pro) { entrada.innerHTML = limiteHTML(r.uso, 'mensagem'); }
        else if (!r.uso.pro && resta <= 2) { const v = ta?.value || ''; entrada.innerHTML = formHTML(r.uso); ligarForm(); const t2 = entrada.querySelector('textarea'); if (t2) { t2.value = v; } }
      }
    } catch (e) {
      espera?.remove(); core.estado('repouso');
      lista.insertAdjacentHTML('beforeend', erroChat(e.message, texto));
      if (ta) ta.value = texto;
    } finally {
      ocupado = false;
      const b2 = raiz.querySelector('.ia-form button'); if (b2) b2.disabled = false;
      raiz.querySelector('.ia-form textarea')?.focus({ preventScroll: true });
    }
  }
  function ligarForm() {
    const form = raiz.querySelector('.ia-form');
    if (!form) return;
    const ta = form.querySelector('textarea');
    form.addEventListener('submit', (e) => { e.preventDefault(); enviar(ta.value); });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(ta.value); } });
    ta.addEventListener('input', () => { ta.style.height = ''; ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`; });
  }
  ligarForm();
  // Mobile: ajusta a barra de entrada ao teclado virtual e garante que volte ao lugar ao fechar
  const vv = window.visualViewport;
  if (vv) {
    const ajustarTeclado = () => {
      if (!raiz.isConnected) { vv.removeEventListener('resize', ajustarTeclado); vv.removeEventListener('scroll', ajustarTeclado); return; }
      if (window.innerWidth > 900) { raiz.classList.remove('teclado-aberto'); raiz.style.removeProperty('--teclado'); return; }
      const tec = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      const aberto = tec > 100;
      raiz.classList.toggle('teclado-aberto', aberto);
      raiz.style.setProperty('--teclado', aberto ? `${Math.round(tec)}px` : '0px');
    };
    vv.addEventListener('resize', ajustarTeclado);
    vv.addEventListener('scroll', ajustarTeclado);
    raiz.addEventListener('focusout', () => setTimeout(ajustarTeclado, 120));
  }
  raiz.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sugestao]'); if (s) enviar(s.dataset.sugestao);
    // Parte 3D: os 4 modelos caíram. "Tentar de novo" reenvia a mesma mensagem (a vaga do limite já voltou no servidor)
    const t = e.target.closest('[data-tentar]');
    if (t && !ocupado) { const bolha = t.closest('.erro-ia'); if (bolha.previousElementSibling?.classList.contains('eu')) bolha.previousElementSibling.remove(); bolha.remove(); enviar(t.dataset.tentar); }
  });
  if (usoInicial && usoInicial.lim_mensagens - usoInicial.mensagens <= 0 && !usoInicial.pro) semLimite('chat');
}

// =====================================================================================
// Geradores: briefing curto com um exemplo real em cada campo
// =====================================================================================
const GER = {
  pagina: {
    acao: 'lp', chave: 'ia-lp', titulo: 'Monte sua página de vendas',
    sub: 'Conte do seu negócio e receba a página pronta, com fotos, botão de WhatsApp e o passo a passo para pôr no ar.', midia: true,
    botao: 'Criar minha página', esperando: 'Escrevendo os textos, montando a página e buscando as fotos…',
    campos: [
      { id: 'negocio', rotulo: 'Negócio e cidade', ex: 'Doce Encanto, confeitaria de bolos de pote em Goiânia (Setor Bueno)', max: 160 },
      { id: 'oferta', rotulo: 'Oferta e preço', ex: 'Kit com 6 bolos de pote sortidos por R$ 79, entrega no mesmo dia', max: 240 },
      { id: 'publico', rotulo: 'Para quem', ex: 'Mães que trabalham fora e querem um doce caseiro para a família sem cozinhar', max: 240 },
      { id: 'diferencial', rotulo: 'Diferencial', ex: 'Receita da avó, sem conservante, e o bolo chega gelado em casa', max: 240 },
      { id: 'estilo', rotulo: 'Estilo visual da página', escolha: [
        ['Minimalista Premium (Apple): fundo limpo, tipografia grande, muito respiro e foco no produto', 'Minimalista Premium (Apple)'],
        ['Dark Premium (Resend): fundo #09090b, bordas sutis 1px, brilho suave e visual tech', 'Dark Premium (Resend)'],
        ['SaaS Moderno (Netlify): gradientes limpos, cards estruturados e CTAs de alta conversão', 'SaaS Moderno (Netlify)'],
        ['Editorial Elegante (Anthropic): tons quentes/creme, leitura refinada e visual editorial', 'Editorial Elegante (Anthropic)'],
        ['Editorial Preto e Branco (OpenAI): alto contraste P&B, grid geométrico e tipografia forte', 'Editorial P&B (OpenAI)'],
        ['Startup Criativa (Lovable): cores vibrantes, cantos arredondados e visual dinâmico', 'Startup Criativa (Lovable)'],
        ['Tech Minimalista (Supabase): fundo escuro #121212 com acento verde esmeralda e cards técnicos', 'Tech Minimalista (Supabase)'],
        ['Corporativo Premium (Mastercard): sóbrio, confiável, alto contraste e foco em autoridade', 'Corporativo Premium (Mastercard)'],
        ['E-commerce Premium (Shopify): foco em produto, prova social, oferta e botão de compra', 'E-commerce Premium (Shopify)'],
        ['Marketplace Moderno (Airbnb): cards leves, fotos grandes e visual acolhedor', 'Marketplace Moderno (Airbnb)'],
        ['IA Futurista (Agent Wave): visual futurista, neon sutil e glassmorphism', 'IA Futurista (Agent Wave)'],
        ['Vidro 3D Premium (Facet Glass): glassmorphism, desfoque de fundo e reflexos suaves', 'Vidro 3D Premium (Facet Glass)'],
        ['Lançamento Gamer (PlayStation): alto impacto, contraste forte e visual de lançamento', 'Lançamento Gamer (PlayStation)'],
        ['Portfólio Retrô VHS (Vasari): estética retrô marcante e contraste alto', 'Portfólio Retrô VHS (Vasari)'],
      ] },
      { id: 'cores', rotulo: 'Cores da marca', tipo: 'cores', opcional: true, ex: '#500397 e #dfff3f' },
      { id: 'briefing_extra', rotulo: 'Briefing do que você quer', tipo: 'area', opcional: true, inteiro: true, ex: 'Ex.: Quero foco no antes e depois, seção de depoimentos e botão grande de WhatsApp', max: 400 },
      { id: 'prova', rotulo: 'Prova', opcional: true, avancado: true, ex: 'Nota 4,9 no Google com 212 avaliações (pode deixar em branco)', max: 300 },
      { id: 'whatsapp', rotulo: 'WhatsApp', ex: '(62) 99812-4455', max: 30, tipo: 'tel' },
      { id: 'tom', rotulo: 'Tom', avancado: true, ex: 'Divertido e acolhedor', max: 80, opcoes: ['Divertido e acolhedor', 'Profissional e confiante', 'Direto e provocador', 'Sofisticado e calmo'] },
    ],
  },
  posts: {
    acao: 'posts', chave: 'ia-posts', titulo: 'Escreva seus posts e anúncios com IA',
    sub: 'Conte do seu negócio e receba 10 começos de vídeo que prendem quem está rolando o feed (os ganchos) e 5 anúncios prontos, cada um com um argumento diferente.',
    botao: 'Criar meus posts', esperando: 'Escrevendo os 10 ganchos e os 5 anúncios com o que você contou…',
    campos: [
      { id: 'negocio', rotulo: 'Negócio e nicho', ex: 'Studio Corpo Livre, pilates em Curitiba', max: 160 },
      { id: 'oferta', rotulo: 'Oferta e preço', ex: 'Plano mensal 2x por semana por R$ 289, com aula experimental grátis', max: 240 },
      { id: 'publico', rotulo: 'Público e dor', ex: 'Mulheres de 35 a 55 anos com dor nas costas de ficar o dia sentadas no trabalho', max: 300 },
      { id: 'diferencial', rotulo: 'Diferencial', ex: 'Turmas de no máximo 3 alunas e fisioterapeuta em toda aula', max: 240 },
      { id: 'rede', rotulo: 'Rede', ex: 'Instagram', max: 60, opcoes: ['Instagram', 'TikTok', 'YouTube Shorts', 'Facebook', 'LinkedIn', 'Kwai'] },
      { id: 'tom', rotulo: 'Tom', avancado: true, ex: 'Acolhedor e direto', max: 80, opcoes: ['Acolhedor e direto', 'Engraçado e provocador', 'Profissional e confiante', 'Inspirador'] },
      { id: 'prova', rotulo: 'Prova', opcional: true, avancado: true, ex: 'Mais de 1.200 kits entregues em 2026 (pode deixar em branco)', max: 300 },
    ],
  },
  // Parte 3C: "sabe esses videos virais editados com claude em 2026? gerado em html e convertido pra video" / "é com o gemini api"
  motion: {
    acao: 'motion', chave: 'ia-motion', titulo: 'Faça um vídeo animado do seu negócio',
    sub: 'Escreva as frases e receba um vídeo animado do seu negócio, com o seu logo, pronto para postar.', midia: true,
    botao: 'Criar minha animação', esperando: 'Escrevendo as cenas da sua animação…', leva: 'Leva de 5 a 30 segundos.',
    campos: [
      { id: 'negocio', rotulo: 'Negócio e o que o vídeo anuncia', ex: 'Doce Encanto, confeitaria em Goiânia: o kit de 6 bolos de pote', max: 200, inteiro: true },
      { id: 'frases', rotulo: 'Frases que aparecem na tela (1 por linha, até 5)', tipo: 'area', max: 420, inteiro: true,
        exemplo: 'Bateu vontade de doce?\nKit com 6 bolos de pote\nR$ 79 com entrega no mesmo dia\nReceita da vó, sem conservante',
        ex: 'Bateu vontade de doce? / Kit com 6 bolos de pote / R$ 79 com entrega no mesmo dia / Receita da vó, sem conservante. Só aparece o que você escrever aqui.' },
      { id: 'cores', rotulo: 'Cores da marca', tipo: 'cores', opcional: true, avancado: true, ex: '#e91e63 e #3e2723' },
      { id: 'formato', rotulo: 'Formato', avancado: true, ex: 'Reels/Stories 9:16', escolha: [['9:16', 'Reels/Stories 9:16 (1080×1920)'], ['1:1', 'Feed 1:1 (1080×1080)'], ['16:9', 'Horizontal 16:9 (1920×1080)']] },
      { id: 'duracao', rotulo: 'Duração (segundos)', ex: '12 (de 6 a 20)', exemplo: '12', tipo: 'numero', min: 6, max: 20 },
      { id: 'estilo', rotulo: 'Estilo', avancado: true, ex: 'Texto cinético: frases grandes entrando no ritmo, como nos Reels', escolha: [['Texto cinético', 'Texto cinético'], ['Dados e números', 'Dados e números'], ['Revelação de produto', 'Revelação de produto'], ['Antes e depois', 'Antes e depois'], ['Passo a passo', 'Passo a passo']] },
      { id: 'cta', rotulo: 'Chamada final', ex: 'Peça no WhatsApp (62) 99812-4455', max: 60, inteiro: true },
    ],
  },
  // Parte 3.5: o método da fábrica de conteúdo (@s4yonnara): pauta → estratégia → escrita → design → aprovação → publicação
  carrossel: {
    acao: 'carrossel', chave: 'ia-carrossel', titulo: 'Crie seu carrossel com IA', midia: true,
    sub: 'Diga o assunto e receba o carrossel pronto para postar: capa com arte, slides, legenda e as imagens em PNG.',
    botao: 'Criar meu carrossel', esperando: 'Escolhendo a pauta, escrevendo os slides e criando a arte da capa…', leva: 'Leva de 20 a 60 segundos.',
    campos: [
      { id: 'negocio', rotulo: 'Negócio e cidade', ex: 'Studio Corpo Livre, pilates em Curitiba', max: 160 },
      { id: 'publico', rotulo: 'Público e dor', ex: 'Mulheres de 35 a 55 anos com dor nas costas de ficar o dia sentadas no trabalho', max: 300 },
      { id: 'tema', rotulo: 'Assunto do carrossel', opcional: true, ex: 'Postura no home office (em branco, a IA escolhe a pauta que o seu público mais quer)', max: 200 },
      { id: 'objetivo', rotulo: 'Objetivo', ex: 'Vender: o último slide leva à sua oferta e ao contato', escolha: [['Atrair seguidores', 'Atrair seguidores'], ['Ensinar', 'Ensinar'], ['Vender', 'Vender']] },
      { id: 'formato', rotulo: 'Formato', avancado: true, ex: 'Erro x certo: o erro comum e o jeito certo em cada slide', escolha: [['Lista', 'Lista'], ['Erro x certo', 'Erro x certo'], ['Passo a passo', 'Passo a passo'], ['Mito x verdade', 'Mito x verdade'], ['Antes e depois', 'Antes e depois']] },
      { id: 'slides', rotulo: 'Quantos slides no meio', ex: '5 (de 3 a 8)', exemplo: '5', tipo: 'numero', min: 3, max: 8 },
      { id: 'cores', rotulo: 'Cores da marca', tipo: 'cores', opcional: true, ex: '#2e7d32 e #fff8e1' },
      { id: 'briefing_extra', rotulo: 'Briefing do que você quer', tipo: 'area', opcional: true, inteiro: true, ex: 'Ex.: Quero linguagem direta, sem enrolação, com CTA para o WhatsApp no último slide', max: 400 },
      { id: 'oferta', rotulo: 'Oferta e preço', opcional: true, avancado: true, ex: 'Plano mensal 2x por semana por R$ 289, com aula experimental grátis', max: 240 },
      { id: 'cta', rotulo: 'Chamada final', opcional: true, avancado: true, ex: 'Chame no WhatsApp (41) 99999-1234', max: 80 },
      { id: 'prova', rotulo: 'Prova', opcional: true, avancado: true, ex: 'Mais de 300 alunas atendidas (pode deixar em branco)', max: 300 },
      { id: 'tom', rotulo: 'Tom', avancado: true, ex: 'Acolhedor e direto', max: 80, opcoes: ['Acolhedor e direto', 'Engraçado e provocador', 'Profissional e confiante', 'Inspirador'] },
      { id: 'cores', rotulo: 'Cores da marca', tipo: 'cores', opcional: true, avancado: true, ex: '#2e7d32 e #fff8e1' },
    ],
  },
};

export const pagina = () => gerador('pagina');
export const posts = () => gerador('posts');
export const motion = () => gerador('motion');
export const carrossel = () => gerador('carrossel');

// Parte 3.5: 1 briefing do negócio para todos os geradores (preenche uma vez, vale nos outros), o logo e as fotos da pessoa
// (ficam só neste navegador) e as opções avançadas fechadas por padrão.
const NEGOCIO = ['negocio', 'oferta', 'publico', 'diferencial', 'prova', 'whatsapp', 'tom', 'cores'];
const midia = () => C.lembrado('ia-midia') || { logo: null, imagens: [] };
function lerArquivo(arq, max, png) {
  return new Promise((ok, falha) => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) });
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(im.src);
      ok(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85));
    };
    im.onerror = () => falha(new Error('Não deu para abrir essa imagem. Use JPG, PNG ou WebP.'));
    im.src = URL.createObjectURL(arq);
  });
}
function midiaHTML() {
  const m = midia();
  return `<div class="ia-midia" data-midia-bloco>
      <div class="campo"><span class="ia-midia-rot">Logo <span class="fraco">(opcional)</span></span>
        <div class="ia-midia-linha">${m.logo ? `<img src="${m.logo}" alt="Seu logo" class="ia-midia-logo"><button class="btn pequeno fantasma" type="button" data-tirar="logo">Tirar</button>` : ''}
          <label class="btn pequeno">${ic('upload')}${m.logo ? 'Trocar' : 'Enviar logo'}<input type="file" accept="image/png,image/jpeg,image/webp" data-midia="logo" hidden></label></div>
        <small>PNG com fundo transparente fica melhor. Fica só neste navegador.</small></div>
      <div class="campo"><span class="ia-midia-rot">Fotos do produto <span class="fraco">(até 3, opcional)</span></span>
        <div class="ia-midia-linha">${(m.imagens || []).map((u, i) => `<span class="ia-midia-foto"><img src="${u}" alt="Foto ${i + 1}"><button class="btn pequeno fantasma" type="button" data-tirar="${i}" aria-label="Tirar a foto ${i + 1}">${ic('x')}</button></span>`).join('')}
          ${(m.imagens || []).length < 3 ? `<label class="btn pequeno">${ic('image')}Enviar foto<input type="file" accept="image/png,image/jpeg,image/webp" data-midia="foto" hidden></label>` : ''}</div>
        <small>Suas fotos entram no lugar das imagens que a IA escolheria.</small></div>
    </div>`;
}
function ligarMidia(form, aoMudar) {
  form.addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-midia]');
    if (!inp || !inp.files?.[0]) return;
    try {
      const m = midia();
      if (inp.dataset.midia === 'logo') m.logo = await lerArquivo(inp.files[0], 600, true);
      else m.imagens = [...(m.imagens || []), await lerArquivo(inp.files[0], 1350, false)].slice(0, 3);
      C.lembrar('ia-midia', m);
      if (JSON.stringify(C.lembrado('ia-midia')) !== JSON.stringify(m)) toast('Sem espaço no navegador para guardar essa imagem. Tente uma menor.', 'info');
    } catch (erro) { toast(esc(erro.message), 'info'); }
    form.querySelector('[data-midia-bloco]').outerHTML = midiaHTML(); aoMudar?.();
  });
  form.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tirar]');
    if (!t) return;
    const m = midia();
    if (t.dataset.tirar === 'logo') m.logo = null; else m.imagens.splice(Number(t.dataset.tirar), 1);
    C.lembrar('ia-midia', m);
    form.querySelector('[data-midia-bloco]').outerHTML = midiaHTML(); aoMudar?.();
  });
}

async function gerador(qual) {
  const G = GER[qual];
  const neg = C.lembrado('ia-negocio') || {};
  const salvo = { ...(C.lembrado(`${G.chave}-briefing`) || {}), ...Object.fromEntries(NEGOCIO.filter((k) => neg[k]).map((k) => [k, neg[k]])) };
  const ultimo = C.lembrado(`${G.chave}-resultado`);
  const campo = (f) => {
    const v = esc(salvo[f.id] || '');
    if (f.escolha) {
      const atual = salvo[f.id] || f.escolha[0][0];
      return `<div class="campo"><label for="b-${f.id}">${esc(f.rotulo)}</label><select id="b-${f.id}" name="${f.id}">${f.escolha.map(([val, rot]) => `<option value="${esc(val)}"${val === atual ? ' selected' : ''}>${esc(rot)}</option>`).join('')}</select></div>`;
    }
    if (f.tipo === 'cores') {
      const hex = (salvo[f.id] || f.ex || '#500397 e #dfff3f').match(/#[0-9a-fA-F]{6}/g) || ['#500397', '#dfff3f'];
      const c1 = hex[0] || '#500397', c2 = hex[1] || '#dfff3f';
      return `<div class="campo"><label for="b-${f.id}">${esc(f.rotulo)} <span class="fraco">(opcional)</span></label>
        <div class="ia-cores"><input type="color" value="${c1}" aria-label="Cor principal" data-cor="1"><input type="color" value="${c2}" aria-label="Cor secundária" data-cor="2">
          <input type="text" id="b-${f.id}" name="${f.id}" maxlength="80" value="${v}" placeholder="${esc(f.ex)}"></div></div>`;
    }
    if (f.tipo === 'area') return `<div class="campo${f.inteiro ? ' inteiro' : ''}"><label for="b-${f.id}">${esc(f.rotulo)}${f.opcional ? ' <span class="fraco">(opcional)</span>' : ''}</label><textarea class="frases" id="b-${f.id}" name="${f.id}" maxlength="${f.max}" rows="4" placeholder="${esc(f.ex)}" ${f.opcional ? '' : 'required'}>${v}</textarea></div>`;
    if (f.tipo === 'numero') return `<div class="campo"><label for="b-${f.id}">${esc(f.rotulo)}</label><input type="number" id="b-${f.id}" name="${f.id}" min="${f.min}" max="${f.max}" step="1" inputmode="numeric" value="${v || f.exemplo}" placeholder="${esc(f.ex)}" required></div>`;
    const entrada = f.opcoes
      ? `<input type="text" id="b-${f.id}" name="${f.id}" maxlength="${f.max}" list="l-${f.id}" value="${v || esc(f.opcoes[0])}" placeholder="${esc(f.ex)}" ${f.opcional ? '' : 'required'}><datalist id="l-${f.id}">${f.opcoes.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>`
      : `<input type="text" id="b-${f.id}" name="${f.id}" maxlength="${f.max}" value="${v}" placeholder="${esc(f.ex)}" ${f.opcional ? '' : 'required'} ${f.tipo === 'tel' ? 'inputmode="tel" autocomplete="tel"' : ''}>`;
    return `<div class="campo${f.inteiro ? ' inteiro' : ''}"><label for="b-${f.id}">${esc(f.rotulo)}${f.opcional ? ' <span class="fraco">(opcional)</span>' : ''}</label>${entrada}</div>`;
  };
  const avancados = G.campos.filter((f) => f.avancado);
  return {
    titulo: G.titulo,
    classe: 'estreito ia-tela',
    html: `${voltarSimples('#/ia')}
      <header class="cab"><h1>${esc(G.titulo)}</h1><p>${esc(G.sub)}</p></header>
      <form class="card pad ia-briefing" data-gerador="${qual}" novalidate>
        <div class="ia-campos">${G.campos.filter((f) => !f.avancado).map(campo).join('')}</div>
        ${G.midia ? midiaHTML() : ''}
        ${avancados.length ? `<details class="ia-avancado"><summary>${ic('cog')}Opções avançadas</summary><div class="ia-campos">${avancados.map(campo).join('')}</div></details>` : ''}
        <div class="acoes"><button class="btn acao" type="submit">${ic('sparkles')}${esc(G.botao)}</button>
          <button class="btn fantasma" type="button" data-exemplo>Preencher com o exemplo</button></div>
        <p class="fraco">Usa 1 geração do dia (Free: 1 · Pro: 10). Se a IA falhar, não conta. O que você preenche aqui já aparece nos outros geradores.</p>
      </form>
      <div class="ia-resultado" aria-live="polite">${ultimo ? resultado(qual, ultimo) : ''}</div>
      ${qual === 'carrossel' ? '<div class="ia-manha" data-manha></div>' : ''}`,
    montar: (el) => montarGerador(el, qual),
  };
}

const resultado = (qual, r) => (qual === 'pagina' ? resultadoLP(r) : qual === 'motion' ? resultadoMotion(r) : qual === 'carrossel' ? resultadoCarrossel(r) : resultadoPosts(r));

function montarGerador(el, qual) {
  const G = GER[qual];
  const form = el.querySelector('[data-gerador]');
  const saida = el.querySelector('.ia-resultado');
  let atual = C.lembrado(`${G.chave}-resultado`);
  if (atual) ligarResultado(saida, qual, atual);
  form.addEventListener('input', (e) => {
    const c = e.target.closest('[data-cor]');
    if (!c) return;
    const box = c.closest('.ia-cores');
    const c1 = box.querySelector('[data-cor="1"]').value;
    const c2 = box.querySelector('[data-cor="2"]').value;
    box.querySelector('input[type="text"]').value = `${c1} e ${c2}`;
  });
  form.querySelector('[data-exemplo]').addEventListener('click', () => {
    for (const f of G.campos) if (!f.escolha && !f.opcoes) form.elements[f.id].value = f.exemplo ?? f.ex.replace(/ \(.*\)$/, '');
  });
  if (G.midia) ligarMidia(form, () => { if (atual) { saida.innerHTML = resultado(qual, atual); ligarResultado(saida, qual, atual); } });
  if (qual === 'carrossel') manha(el, form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const briefing = Object.fromEntries(G.campos.map((f) => [f.id, form.elements[f.id].value.trim()]));
    const falta = G.campos.find((f) => !f.opcional && briefing[f.id].length < 2);
    if (falta) {
      falta.avancado && (form.querySelector('.ia-avancado').open = true);
      form.elements[falta.id].focus(); toast(`Preencha "${esc(falta.rotulo)}".`, 'info'); return;
    }
    C.lembrar(`${G.chave}-briefing`, briefing);
    C.lembrar('ia-negocio', { ...(C.lembrado('ia-negocio') || {}), ...Object.fromEntries(NEGOCIO.filter((k) => k in briefing && briefing[k]).map((k) => [k, briefing[k]])) });
    const m = midia();
    if (qual === 'motion') briefing.tem_foto = Boolean(m.imagens?.length);
    if (qual === 'pagina') briefing.minhas_fotos = m.imagens?.length || 0;
    if (qual === 'carrossel') briefing.arte = m.imagens?.length ? 'minha' : 'ia';
    const bt = form.querySelector('[type=submit]'); bt.disabled = true;
    saida.innerHTML = `<div class="card pad ia-gerando"><canvas class="ia-esfera" aria-hidden="true"></canvas><p><b>${esc(G.esperando)}</b></p><p class="fraco">${esc(G.leva || 'Leva de 15 a 60 segundos.')} Não feche esta tela.</p></div>`;
    const core = esfera(saida.querySelector('.ia-esfera')); core.estado('pensando');
    saida.scrollIntoView({ block: 'start', behavior: 'smooth' });
    try {
      const r = await chamar({ acao: G.acao, briefing });
      core.parar();
      if (r.ok) {
        atual = r;
        try { C.lembrar(`${G.chave}-resultado`, r); } catch { /* sem espaço no navegador: fica só nesta tela */ }
        saida.innerHTML = resultado(qual, r);
        ligarResultado(saida, qual, r);
        saida.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else if (r.motivo === 'limite') {
        saida.innerHTML = limiteHTML(r.uso, 'geracao'); semLimite('geracao');
      } else {
        saida.innerHTML = erroGerador(r.erro || 'Não deu certo agora.');
      }
    } catch (erro) {
      core.parar();
      saida.innerHTML = erroGerador(erro.message);
    } finally { bt.disabled = false; }
  });
  saida.addEventListener('click', (e) => { if (e.target.closest('.erro-ia [data-tentar]')) form.requestSubmit(); });
}

// ---------- Resultado: página de vendas ----------
const PASSOS_NETLIFY = [
  'Clique em <b>Baixar ZIP</b> e descompacte o arquivo (no celular, use o app Arquivos).',
  'Abra <a href="https://app.netlify.com/drop" target="_blank" rel="noopener">app.netlify.com/drop</a> e entre com a sua conta grátis (dá para entrar com o Google).',
  'Arraste a pasta descompactada para a área pontilhada.',
  'Em segundos aparece o link da página. Abra no celular e toque no botão de WhatsApp para testar.',
  'Para trocar o endereço: <b>Site configuration › Change site name</b>.',
];
const PASSOS_GITHUB = [
  'Clique em <b>Baixar ZIP</b> e descompacte o arquivo.',
  'Entre em <a href="https://github.com/new" target="_blank" rel="noopener">github.com/new</a> (conta grátis), dê um nome ao repositório, deixe <b>Public</b> e clique em <b>Create repository</b>.',
  'Clique em <b>uploading an existing file</b> e arraste o que está <b>dentro</b> da pasta: o <code>index.html</code> e a pasta <code>imagens</code>. Depois, <b>Commit changes</b>.',
  'Vá em <b>Settings › Pages</b>, escolha <b>Branch: main</b> e a pasta <b>/ (root)</b>, e clique em <b>Save</b>.',
  'Em 1 ou 2 minutos o link aparece no topo da mesma tela: <code>seu-usuario.github.io/nome-do-repositorio</code>.',
];
function resultadoLP(r) {
  return `<section class="card pad ia-lp">
      <div class="ia-lp-cab"><div><span class="rotulo">Página pronta</span><h2>${esc(r.titulo)}</h2>
        <p class="fraco">${midia().imagens?.length ? 'Suas fotos' : `${r.imagens?.length || 0} fotos escolhidas pela IA`} · botão de WhatsApp ligado ao seu número</p></div>
        <div class="acoes"><button class="btn acao" data-baixar="zip">${ic('download')}Baixar ZIP</button><button class="btn" data-baixar="html">${ic('file-text')}Baixar HTML</button></div></div>
      <div class="ia-previa-abas" role="group" aria-label="Tamanho da prévia"><button class="btn pequeno" aria-pressed="true" data-previa="celular">Celular</button><button class="btn pequeno" aria-pressed="false" data-previa="computador">Computador</button></div>
      <div class="ia-previa celular"><iframe title="Prévia da página gerada" sandbox="allow-popups allow-popups-to-escape-sandbox"></iframe></div>
      ${String(r.html || '').includes('[preencha') ? '<p class="fraco">O que está marcado como <mark class="preencha">[preencha: …]</mark> você não contou nas respostas: troque por um dado real antes de publicar.</p>' : ''}
      <p class="fraco">O ZIP leva o <code>index.html</code> e a pasta <code>imagens</code>. O HTML sozinho já leva as fotos dentro dele.</p>
      <div class="ia-publicar">
        <div><h3>${ic('upload', 'p')} No ar em 1 minuto: Netlify Drop</h3><ol class="passos-num">${PASSOS_NETLIFY.map((p) => `<li><span>${p}</span></li>`).join('')}</ol></div>
        <div><h3>${ic('github', 'p')} Grátis no GitHub Pages</h3><ol class="passos-num">${PASSOS_GITHUB.map((p) => `<li><span>${p}</span></li>`).join('')}</ol></div>
      </div>
    </section>`;
}

// ---------- Resultado: posts e anúncios ----------
const ROT_ANG = { dor: 'Dor', desejo: 'Desejo', prova: 'Prova', 'objeção': 'Objeção', oferta: 'Oferta' };
const ganchoTxt = (g, i) => `${i + 1}. ${g.gancho}\nFormato: ${g.formato}\nPrimeira frase: "${g.primeira_frase}"`;
const anuncioTxt = (a) => `${ROT_ANG[a.angulo] || a.angulo}: ${a.titulo}\n${a.texto}\nBotão: ${a.cta}`;
function postsMD(r) {
  return `# Posts e anúncios · DRIVE AI\n\n## 10 ganchos\n\n${r.ganchos.map((g, i) => `### ${i + 1}. ${g.gancho}\n- **Formato:** ${g.formato}\n- **Primeira frase:** "${g.primeira_frase}"`).join('\n\n')}\n\n## 5 anúncios\n\n${r.anuncios.map((a) => `### ${ROT_ANG[a.angulo] || a.angulo}: ${a.titulo}\n${a.texto}\n\n**Botão:** ${a.cta}`).join('\n\n')}\n`;
}
const marcarPreencha = (s) => esc(s).replace(/\[preencha:[^\]]*\]/g, (m) => `<mark class="preencha">${m}</mark>`).replace(/\n/g, '<br>');
function resultadoPosts(r) {
  const temPreencha = JSON.stringify(r).includes('[preencha');
  return `<section class="ia-posts">
      <div class="ia-lp-cab"><div><span class="rotulo">Pronto para gravar e anunciar</span><h2>10 ganchos e 5 anúncios</h2>
        ${temPreencha ? '<p class="fraco">O que está marcado como <mark class="preencha">[preencha: …]</mark> você não contou nas respostas: troque por um dado real antes de publicar.</p>' : ''}</div>
        <div class="acoes"><button class="btn acao" data-copiar-tudo>${ic('copy')}Copiar tudo</button><button class="btn" data-baixar="md">${ic('download')}Baixar .md</button></div></div>
      <h3 class="ia-sec">Ganchos virais</h3>
      <ol class="ia-itens">${r.ganchos.map((g, i) => `<li class="card ia-item"><div><span class="rotulo">${esc(g.formato)}</span><b>${marcarPreencha(g.gancho)}</b><p>"${marcarPreencha(g.primeira_frase)}"</p></div>
        <button class="btn pequeno" data-copiar="${esc(ganchoTxt(g, i))}">${ic('copy')}Copiar</button></li>`).join('')}</ol>
      <h3 class="ia-sec">Anúncios para conversão e escala</h3>
      <ol class="ia-itens anuncios">${r.anuncios.map((a) => `<li class="card ia-item"><div><span class="rotulo">Ângulo: ${esc(ROT_ANG[a.angulo] || a.angulo)}</span><b>${marcarPreencha(a.titulo)}</b><p>${marcarPreencha(a.texto)}</p><p class="fraco">Botão: ${marcarPreencha(a.cta)}</p></div>
        <button class="btn pequeno" data-copiar="${esc(anuncioTxt(a))}">${ic('copy')}Copiar</button></li>`).join('')}</ol>
    </section>`;
}

// ---------- Resultado: animação em motion (Parte 3C) ----------
const ROT_FORMATO = { '9:16': 'Reels/Stories 9:16', '1:1': 'Feed 1:1', '16:9': 'Horizontal 16:9' };
function resultadoMotion(r) {
  return `<section class="card pad ia-motion">
      <div class="ia-lp-cab"><div><span class="rotulo">Animação pronta</span><h2>${esc(r.titulo)}</h2>
        <p class="fraco">${esc(ROT_FORMATO[r.formato] || r.formato)} · ${r.duracao} segundos · ${esc(r.estilo || '')}</p></div>
        <div class="acoes"><button class="btn acao" data-video>${ic('download')}Baixar vídeo</button><button class="btn" data-baixar="html">${ic('file-text')}Baixar HTML</button>
          <button class="btn fantasma" data-de-novo>${ic('refresh-cw')}Gerar de novo</button></div></div>
      <div class="ia-palco f-${String(r.formato).replace(':', 'x')}"><iframe title="Prévia da animação" sandbox="allow-scripts"></iframe></div>
      <div class="ia-gravando" hidden role="status"><progress max="100" value="0"></progress><span class="fraco"></span></div>
      <p class="fraco">O vídeo sai em MP4, ${r.w}×${r.h}. "Gerar de novo" usa 1 geração do dia.</p>
    </section>`;
}
async function ligarMotion(saida, r) {
  const ifr = saida.querySelector('.ia-palco iframe');
  const fonte = await MO.carregarFonte();
  if (!ifr.isConnected) return;
  ifr.srcdoc = MO.montarHTML(r, fonte, midia());
  const nome = slug(r.titulo || 'animacao');
  const barra = saida.querySelector('.ia-gravando');
  let pronto = null;
  saida.onclick = async (e) => {
    if (e.target.closest('[data-baixar="html"]')) { baixar(new Blob([MO.montarHTML(r, fonte, midia())], { type: 'text/html' }), `${nome}.html`); return; }
    if (e.target.closest('[data-de-novo]')) {
      const form = document.querySelector('[data-gerador="motion"]');
      const b = C.lembrado('ia-motion-briefing');
      if (form && b) for (const [k, v] of Object.entries(b)) if (form.elements[k]) form.elements[k].value = v;
      form?.requestSubmit();
      return;
    }
    const bt = e.target.closest('[data-video]');
    if (!bt || bt.disabled) return;
    if (pronto) { baixar(pronto.blob, `${nome}.${pronto.ext}`); return; }
    bt.disabled = true; barra.hidden = false;
    const prog = barra.querySelector('progress'), txt = barra.querySelector('span');
    txt.textContent = 'Preparando a gravação…';
    try {
      pronto = await MO.gravar(ifr, r, (k, n) => { prog.value = Math.round((k / n) * 100); txt.textContent = `Gravando o vídeo quadro a quadro: ${k} de ${n}`; });
      baixar(pronto.blob, `${nome}.${pronto.ext}`);
      const mb = (pronto.blob.size / 1048576).toFixed(1).replace('.', ',');
      barra.innerHTML = pronto.ext === 'mp4'
        ? `<p class="ia-video-ok">${ic('circle-check', 'p')}<span>Vídeo pronto: <b>${nome}.mp4</b> (${mb} MB, gravado em ${Math.max(1, Math.round(pronto.ms / 1000))} s). Clique em Baixar vídeo para baixar de novo.</span></p>`
        : `<p class="ia-video-ok">${ic('info', 'p')}<span>Este navegador não grava MP4, então o vídeo saiu em <b>WebM</b> (${mb} MB). O Instagram e o TikTok aceitam pelo computador. Para MP4, converta grátis em <a href="https://cloudconvert.com/webm-to-mp4" target="_blank" rel="noopener">cloudconvert.com/webm-to-mp4</a> ou abra no CapCut e exporte.</span></p>`;
    } catch (erro) {
      barra.innerHTML = `<p class="ia-video-ok">${ic('triangle-alert', 'p')}<span>${esc(erro.message || 'Não deu para gravar o vídeo neste navegador.')} Tente no Chrome ou no Edge do computador.</span></p>`;
    } finally { bt.disabled = false; }
  };
}

// ---------- Resultado: carrossel (parte 3.5) ----------
// Os slides são desenhados aqui, num canvas de 1080×1350 (4:5, o tamanho do feed): o set visual, o logo e as fotos da
// pessoa trocam o desenho na hora, sem gastar outra geração. O PNG sai do mesmo canvas.
const SETS = {
  marca: { nome: 'Roxo e limão', fundo: '#1b0039', fundo2: '#3a0b78', texto: '#ffffff', destaque: '#dfff3f', suave: '#d9cdf0' },
  claro: { nome: 'Editorial claro', fundo: '#f6f3ee', fundo2: '#ece6dc', texto: '#17151a', destaque: '#e4572e', suave: '#5d5a60' },
  escuro: { nome: 'Preto e branco', fundo: '#0f0f12', fundo2: '#1d1d22', texto: '#f6f6f6', destaque: '#ffffff', suave: '#a6a6ae' },
  pastel: { nome: 'Pastel', fundo: '#fde9e4', fundo2: '#f9d7cf', texto: '#3a1d29', destaque: '#c2255c', suave: '#76525e' },
};
const hexes = (s) => (String(s || '').match(/#[0-9a-f]{6}\b/gi) || []).map((h) => h.toLowerCase());
const luz = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
function setsDisponiveis() {
  const c = hexes(C.lembrado('ia-negocio')?.cores);
  if (!c.length) return SETS;
  const [a, b = c[0]] = c, escuro = luz(a) < 0.45;
  return { sua: { nome: 'Cores da sua marca', fundo: a, fundo2: a, texto: escuro ? '#ffffff' : '#141414', destaque: b === a ? (escuro ? '#ffffff' : '#141414') : b, suave: escuro ? '#e6e6e6' : '#4a4a4a' }, ...SETS };
}
const fonteDe = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || 'sans-serif';
const imagens = new Map();
function carregarImg(src) {
  if (!src) return Promise.resolve(null);
  if (!imagens.has(src)) imagens.set(src, new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; }));
  return imagens.get(src);
}
// Quebra o texto em linhas e encolhe até caber na caixa
function caber(ctx, txt, peso, fam, tam, larg, maxAlt, lh = 1.12) {
  const palavras = String(txt || '').split(/\s+/).filter(Boolean);
  for (let t = tam; t >= 18; t -= 2) {
    ctx.font = `${peso} ${t}px ${fam}`;
    const linhas = []; let atual = '';
    for (const p of palavras) { const teste = atual ? `${atual} ${p}` : p; if (atual && ctx.measureText(teste).width > larg) { linhas.push(atual); atual = p; } else atual = teste; }
    if (atual) linhas.push(atual);
    if (linhas.length * t * lh <= maxAlt && linhas.every((l) => ctx.measureText(l).width <= larg)) return { t, linhas, lh: t * lh, alt: linhas.length * t * lh };
  }
  ctx.font = `${peso} 18px ${fam}`;
  return { t: 18, linhas: [palavras.join(' ')], lh: 20, alt: 20 };
}
function escrever(ctx, L, x, y, cor, peso, fam, alinhar = 'left') {
  ctx.font = `${peso} ${L.t}px ${fam}`; ctx.fillStyle = cor; ctx.textAlign = alinhar; ctx.textBaseline = 'top';
  L.linhas.forEach((l, i) => ctx.fillText(l, x, y + i * L.lh));
}
function cobrirImg(ctx, im, x, y, w, h) {
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  ctx.drawImage(im, x + (w - im.naturalWidth * k) / 2, y + (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
}
function pilula(ctx, txt, x, y, S, fam, alinhar = 'left') {
  ctx.font = `700 38px ${fam}`;
  const w = ctx.measureText(txt).width + 72, h = 84, x0 = alinhar === 'center' ? x - w / 2 : x;
  ctx.beginPath(); ctx.roundRect(x0, y, w, h, h / 2); ctx.fillStyle = S.destaque; ctx.fill();
  ctx.fillStyle = luz(S.destaque) > 0.5 ? '#141414' : '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x0 + w / 2, y + h / 2 + 2);
}
const slidesDe = (r) => [{ tipo: 'capa', ...r.capa }, ...r.slides.map((s) => ({ tipo: 'miolo', ...s })), { tipo: 'final', ...r.final }];
// Ícone Lucide como imagem, na cor pedida (o mesmo conjunto do site)
const iconeImg = (nome, cor, traco = 1.8) => carregarImg((nome = ICONES[nome] ? nome : 'sparkles') && ICONES[nome] ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="${traco}" stroke-linecap="round" stroke-linejoin="round">${ICONES[nome]}</svg>`)}` : null);
const alfa = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
const tinta = (h) => (luz(h) > 0.5 ? '#141414' : '#ffffff');
// Fundo com profundidade: anéis, grade de pontos e um brilho; muda de lado a cada slide para o carrossel não ficar igual
function decorar(ctx, S, i, W, H) {
  const lado = i % 2 ? W - 120 : 120;
  const g = ctx.createRadialGradient(lado, 180, 0, lado, 180, 760); g.addColorStop(0, alfa(S.fundo2, 0.95)); g.addColorStop(1, alfa(S.fundo2, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = alfa(S.destaque, 0.14); ctx.lineWidth = 3;
  for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(i % 2 ? 60 : W - 60, H - 120, 150 * k, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = alfa(S.suave, 0.28);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { ctx.beginPath(); ctx.arc((i % 2 ? 90 : W - 330) + x * 44, 96 + y * 44, 4.5, 0, Math.PI * 2); ctx.fill(); }
}
function cartao(ctx, x, y, w, h, S, cor = S.fundo2, borda = S.destaque) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 40); ctx.fillStyle = cor; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 40); ctx.strokeStyle = alfa(borda, 0.35); ctx.lineWidth = 3; ctx.stroke();
}
async function selo(ctx, nome, x, y, tam, fundo, cor) {
  ctx.beginPath(); ctx.roundRect(x, y, tam, tam, tam * 0.28); ctx.fillStyle = fundo; ctx.fill();
  const im = await iconeImg(nome, cor); if (im) ctx.drawImage(im, x + tam * 0.2, y + tam * 0.2, tam * 0.6, tam * 0.6);
}
// Título com as palavras de destaque pintadas na cor de destaque
function escreverRico(ctx, L, x, y, cor, corD, dest, peso, fam) {
  const alvo = new Set(String(dest || '').toLowerCase().split(/\s+/).filter(Boolean).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')));
  ctx.font = `${peso} ${L.t}px ${fam}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  const esp = ctx.measureText(' ').width;
  L.linhas.forEach((l, k) => {
    let cx = x;
    for (const w of l.split(' ')) { ctx.fillStyle = alvo.has(w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')) ? corD : cor; ctx.fillText(w, cx, y + k * L.lh); cx += ctx.measureText(w).width + esp; }
  });
}
function progresso(ctx, i, total, S, W, H, M) {
  const w = 44, gap = 14, x0 = W / 2 - (total * w + (total - 1) * gap) / 2;
  for (let k = 0; k < total; k++) { ctx.beginPath(); ctx.roundRect(x0 + k * (w + gap), H - M + 2, w, 10, 5); ctx.fillStyle = k === i ? S.destaque : alfa(S.suave, 0.3); ctx.fill(); }
}
async function desenharSlide(cv, r, i, S, m) {
  const W = 1080, H = 1350, M = 88; cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), disp = fonteDe('--drive-font-display'), corpo = fonteDe('--drive-font-body');
  const lista = slidesDe(r), s = lista[i], total = lista.length;
  const logo = await carregarImg(m.logo);
  const dataImg = (im) => (im?.b64 ? `data:${im.tipo || 'image/jpeg'};base64,${im.b64}` : null);
  const fotoCapa = await carregarImg(m.imagens?.[0] || dataImg(r.imagem));
  // A ilustração em SVG que a IA desenhou: as 4 cores-código viram as cores do visual escolhido
  const svg = !fotoCapa && r.svg ? await carregarImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(r.svg.replace(/#a00001/gi, S.destaque).replace(/#a00002/gi, S.texto).replace(/#a00003/gi, S.fundo2).replace(/#a00004/gi, S.suave))}`) : null;
  ctx.fillStyle = S.fundo; ctx.fillRect(0, 0, W, H);
  if (s.tipo === 'capa') {
    const sub = caber(ctx, s.subtitulo, 500, corpo, 44, W - 2 * M, 150, 1.25);
    const tit = caber(ctx, s.titulo, 800, disp, 112, W - 2 * M, fotoCapa ? 470 : 700, 1.04);
    const base = H - M - 110;
    const yTit = base - sub.alt - 36 - tit.alt;
    if (fotoCapa) {
      // A foto fica em cima; do título para baixo, a cor do set cobre a foto (o texto nunca briga com a imagem)
      cobrirImg(ctx, fotoCapa, 0, 0, W, H);
      const g = ctx.createLinearGradient(0, Math.max(0, yTit - 280), 0, yTit + 30);
      g.addColorStop(0, S.fundo + '00'); g.addColorStop(1, S.fundo);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, yTit + 30);
      ctx.fillStyle = S.fundo; ctx.fillRect(0, yTit + 30, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, S.fundo); g.addColorStop(1, S.fundo2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (svg) ctx.drawImage(svg, 0, 0, W, H); else decorar(ctx, S, i, W, H);
    }
    ctx.fillStyle = S.destaque; ctx.fillRect(M, yTit - 44, 120, 12);
    escrever(ctx, tit, M, yTit, S.texto, 800, disp);
    escrever(ctx, sub, M, base - sub.alt, S.suave, 500, corpo);
    pilula(ctx, 'Arraste  →', W - M - 260, H - M - 84, S, corpo);
  } else if (s.tipo === 'miolo') {
    decorar(ctx, S, i, W, H);
    // Foto do slide: a da pessoa (da 2ª em diante) ou a que a IA gerou para este slide
    const fotosDela = (m.imagens || []).slice(1);
    const comparar = !!s.antes;
    const foto = await carregarImg(fotosDela[i - 1] || dataImg(s.imagem));
    const passo = r.formato === 'Passo a passo';
    // Cabeçalho: número grande, o selo do ícone e a etiqueta do formato
    ctx.font = `800 120px ${disp}`; ctx.fillStyle = alfa(S.destaque, 0.9); ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(String(i).padStart(2, '0'), M - 4, M - 6);
    const rot = passo ? `Passo ${i}` : r.formato === 'Erro x certo' ? 'Erro x certo' : r.formato === 'Mito x verdade' ? 'Mito x verdade' : '';
    if (rot) { ctx.font = `700 30px ${corpo}`; const w = ctx.measureText(rot).width + 48; ctx.beginPath(); ctx.roundRect(M + 190, M + 34, w, 60, 30); ctx.strokeStyle = alfa(S.destaque, 0.6); ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = S.texto; ctx.textBaseline = 'middle'; ctx.fillText(rot, M + 214, M + 66); }
    // Mede tudo antes de desenhar: o bloco (foto, título e cards) fica no centro, sem metade vazia no slide
    const topo = M + 170, fim = H - M - 60, larg = W - 2 * M;
    const fh = foto ? (comparar ? 300 : 380) : 0;
    const tit = caber(ctx, s.titulo, 800, disp, foto ? 72 : 96, larg, foto ? 180 : 300, 1.06);
    const livre = fim - topo - (foto ? fh + 44 : 0) - tit.alt - 40;
    let a, b, ha, hb, txt, corpoH;
    if (comparar) {
      a = caber(ctx, s.antes, 500, corpo, foto ? 42 : 50, larg - 180, livre * 0.4 - 64, 1.28);
      b = caber(ctx, s.texto, 600, corpo, foto ? 44 : 54, larg - 180, livre * 0.6 - 88, 1.3);
      ha = Math.max(132, a.alt + 64); hb = Math.max(132, b.alt + 64); corpoH = ha + 24 + hb;
    } else {
      txt = caber(ctx, s.texto, 400, corpo, foto ? 46 : 56, larg - 96, livre - 96, 1.36); corpoH = txt.alt + 96;
    }
    let y = topo + Math.max(0, (fim - topo - ((foto ? fh + 44 : 0) + tit.alt + 40 + corpoH)) / 2);
    if (foto) {
      ctx.save(); ctx.beginPath(); ctx.roundRect(M, y, larg, fh, 40); ctx.clip(); cobrirImg(ctx, foto, M, y, larg, fh); ctx.restore();
      await selo(ctx, s.icone || 'sparkles', W - M - 140, y + fh - 140, 116, S.destaque, tinta(S.destaque));
      y += fh + 44;
    } else {
      // Sem foto: o ícone do slide em grande, apagado no fundo, e o selo no topo
      const marca = await iconeImg(s.icone || 'sparkles', alfa(S.destaque, 0.1), 1.2);
      if (marca) ctx.drawImage(marca, i % 2 ? -60 : W - 520, H - 640, 580, 580);
      await selo(ctx, s.icone || 'sparkles', W - M - 180, M - 10, 180, S.destaque, tinta(S.destaque));
    }
    escreverRico(ctx, tit, M, y, S.texto, S.destaque, s.destaque, 800, disp);
    y += tit.alt + 40;
    if (comparar) {
      // Dois cards: o erro (ou o mito) riscado e o jeito certo (ou a verdade) com check
      cartao(ctx, M, y, larg, ha, S, alfa(S.fundo, 0.75), S.suave);
      await selo(ctx, 'x', M + 30, y + (ha - 88) / 2, 88, alfa(S.suave, 0.25), S.suave);
      escrever(ctx, a, M + 150, y + (ha - a.alt) / 2, S.suave, 500, corpo);
      ctx.strokeStyle = alfa(S.suave, 0.6); ctx.lineWidth = 3; ctx.font = `500 ${a.t}px ${corpo}`;
      a.linhas.forEach((l, k) => { const yy = y + (ha - a.alt) / 2 + k * a.lh + a.t * 0.55; ctx.beginPath(); ctx.moveTo(M + 150, yy); ctx.lineTo(M + 150 + ctx.measureText(l).width, yy); ctx.stroke(); });
      const y2 = y + ha + 24;
      cartao(ctx, M, y2, larg, hb, S);
      await selo(ctx, 'check', M + 30, y2 + (hb - 88) / 2, 88, S.destaque, tinta(S.destaque));
      escrever(ctx, b, M + 150, y2 + (hb - b.alt) / 2, S.texto, 600, corpo);
    } else {
      cartao(ctx, M, y, larg, corpoH, S);
      ctx.fillStyle = S.destaque; ctx.beginPath(); ctx.roundRect(M, y + 36, 10, corpoH - 72, 5); ctx.fill();
      escrever(ctx, txt, M + 56, y + 48, S.texto, 400, corpo);
    }
    progresso(ctx, i, total, S, W, H, M);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, S.fundo2); g.addColorStop(1, S.fundo); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    decorar(ctx, S, i, W, H);
    const tit = caber(ctx, s.titulo, 800, disp, 100, W - 2 * M - 80, 420, 1.05);
    const txt = caber(ctx, s.texto, 400, corpo, 46, W - 2 * M - 120, 300, 1.35);
    const alto = 200 + 50 + tit.alt + 40 + txt.alt + 70 + 84, y0 = (H - alto) / 2;
    const fotoFim = await carregarImg(m.imagens?.[1] || m.imagens?.[0]);
    if (fotoFim) {
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, y0 + 100, 100, 0, Math.PI * 2); ctx.clip(); cobrirImg(ctx, fotoFim, W / 2 - 100, y0, 200, 200); ctx.restore();
      ctx.beginPath(); ctx.arc(W / 2, y0 + 100, 104, 0, Math.PI * 2); ctx.strokeStyle = S.destaque; ctx.lineWidth = 8; ctx.stroke();
    } else await selo(ctx, /whats|chame|mensagem|contato/i.test(s.cta) ? 'message-circle' : /salv/i.test(s.cta) ? 'bookmark' : 'sparkles', W / 2 - 100, y0, 200, S.destaque, tinta(S.destaque));
    cartao(ctx, M, y0 + 250 - 40, W - 2 * M, tit.alt + 40 + txt.alt + 80, S, alfa(S.fundo, 0.55));
    escrever(ctx, tit, W / 2, y0 + 250, S.texto, 800, disp, 'center');
    escrever(ctx, txt, W / 2, y0 + 250 + tit.alt + 40, S.suave, 400, corpo, 'center');
    pilula(ctx, s.cta, W / 2, y0 + 250 + tit.alt + 40 + txt.alt + 70, S, corpo, 'center');
  }
  // Rodapé: o logo à esquerda e a página à direita (na capa, o logo vai no topo)
  if (logo) {
    const h = s.tipo === 'capa' ? 92 : 64, w = Math.min(260, logo.naturalWidth * h / logo.naturalHeight);
    ctx.drawImage(logo, M, s.tipo === 'capa' ? M : H - M - h + 10, w, w * logo.naturalHeight / logo.naturalWidth);
  }
  if (s.tipo !== 'capa') { ctx.font = `600 32px ${corpo}`; ctx.fillStyle = S.suave; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(`${i + 1}/${total}`, W - M, H - M + 10); }
  return cv;
}
function resultadoCarrossel(r, rascunho) {
  const sets = setsDisponiveis(), atual = C.lembrado('ia-carrossel-set');
  const set = sets[atual] ? atual : Object.keys(sets)[0];
  const n = slidesDe(r).length;
  const preencha = JSON.stringify([r.capa, r.slides, r.final]).includes('[preencha');
  return `<section class="card pad ia-car"${rascunho ? ` data-rascunho="${rascunho}"` : ''}>
      <div class="ia-lp-cab"><div><span class="rotulo">${rascunho ? 'Rascunho de hoje · espera a sua aprovação' : 'Carrossel pronto'}</span><h2>${esc(r.titulo)}</h2>
        <p class="fraco">${n} slides · ${esc(r.formato || '')} · ${midia().imagens?.length ? 'capa com a sua foto' : r.imagem?.fonte === 'ia' ? 'capa com arte de IA' : r.imagem?.fonte === 'banco' ? 'capa com foto de banco' : r.svg ? 'capa com ilustração da IA' : 'capa só com texto'}</p></div>
        <div class="acoes">${rascunho ? `<button class="btn acao" data-aprovar>${ic('check')}Aprovar e baixar</button><button class="btn fantasma" data-descartar>Descartar</button>`
          : `<button class="btn acao" data-png>${ic('download')}Baixar PNGs</button>`}<button class="btn" data-legenda>${ic('copy')}Copiar legenda</button></div></div>
      <div class="car-sets" role="group" aria-label="Visual dos slides">${Object.entries(sets).map(([k, v]) => `<button class="btn pequeno car-set" type="button" data-set="${k}" aria-pressed="${k === set}"><i style="background:${v.fundo};box-shadow:inset -10px 0 0 ${v.destaque}"></i>${esc(v.nome)}</button>`).join('')}</div>
      <div class="car-slides" tabindex="0" aria-label="Slides do carrossel">${Array.from({ length: n }, (_, i) => `<canvas class="car-slide" width="1080" height="1350" aria-label="Slide ${i + 1} de ${n}"></canvas>`).join('')}</div>
      ${preencha ? '<p class="fraco">O que está marcado como <mark class="preencha">[preencha: …]</mark> você não contou nas respostas: troque em "Editar os textos" antes de postar.</p>' : ''}
      <details class="car-editar"><summary>${ic('square-pen')}Editar os textos</summary>
        ${slidesDe(r).map((s, i) => `<div class="campo"><label>${i === 0 ? 'Capa' : i === n - 1 ? 'Final' : `Slide ${i + 1}`}</label>
          <input type="text" data-ed="${i}" data-k="titulo" value="${esc(s.titulo)}" maxlength="90">
          <textarea rows="2" data-ed="${i}" data-k="${s.tipo === 'capa' ? 'subtitulo' : 'texto'}" maxlength="260">${esc(s.tipo === 'capa' ? s.subtitulo : s.texto)}</textarea>
          ${s.antes ? `<textarea rows="2" data-ed="${i}" data-k="antes" maxlength="160">${esc(s.antes)}</textarea>` : ''}
          ${s.tipo === 'final' ? `<input type="text" data-ed="${i}" data-k="cta" value="${esc(s.cta)}" maxlength="40">` : ''}</div>`).join('')}</details>
      <div class="car-legenda"><h3 class="ia-sec">Legenda</h3><p>${marcarPreencha(r.legenda)}</p><p class="fraco">${esc((r.hashtags || []).join(' '))}</p></div>
      <p class="fraco">Para postar: no Instagram, toque em + › Post e escolha os PNG na ordem. Para agendar a semana, a <a href="#/jornada/carrosseis/1">jornada de carrosséis</a> mostra como.</p>
    </section>`;
}
function ligarCarrossel(saida, r, aoAprovar) {
  const sec = saida.querySelector('.ia-car');
  if (!sec) return;
  const sets = setsDisponiveis();
  let chave = sec.querySelector('[data-set][aria-pressed="true"]')?.dataset.set || Object.keys(sets)[0];
  const canvases = [...sec.querySelectorAll('.car-slide')];
  const pintar = (i) => desenharSlide(canvases[i], r, i, sets[chave], midia());
  const tudo = async () => { const disp = fonteDe('--drive-font-display'), corpo = fonteDe('--drive-font-body'); await Promise.all([document.fonts?.load(`800 60px ${disp}`), document.fonts?.load(`400 40px ${corpo}`), document.fonts?.load(`700 40px ${corpo}`)].map((p) => p?.catch(() => null))); await Promise.all(canvases.map((_, i) => pintar(i))); };
  tudo();
  const legenda = () => `${r.legenda}\n\n${(r.hashtags || []).join(' ')}`;
  const baixarPNGs = async () => {
    await tudo();
    const arquivos = await Promise.all(canvases.map(async (c, i) => ({ nome: `${String(i + 1).padStart(2, '0')}.png`, dados: new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer()) })));
    arquivos.push({ nome: 'legenda.txt', dados: new TextEncoder().encode(legenda()) });
    baixar(zip(arquivos), `${slug(r.titulo || 'carrossel')}.zip`);
  };
  sec.onclick = async (e) => {
    const b = e.target.closest('[data-set]');
    if (b) { chave = b.dataset.set; C.lembrar('ia-carrossel-set', chave); sec.querySelectorAll('[data-set]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); tudo(); return; }
    if (e.target.closest('[data-png]')) { await baixarPNGs(); return; }
    const l = e.target.closest('[data-legenda]'); if (l) { copiar(legenda(), l); return; }
    if (e.target.closest('[data-aprovar]')) { await baixarPNGs(); aoAprovar?.('aprovado'); return; }
    if (e.target.closest('[data-descartar]')) aoAprovar?.('descartado');
  };
  sec.oninput = (e) => {
    const f = e.target.closest('[data-ed]'); if (!f) return;
    const i = Number(f.dataset.ed), k = f.dataset.k, n = canvases.length;
    const alvo = i === 0 ? r.capa : i === n - 1 ? r.final : r.slides[i - 1];
    alvo[k] = f.value;
    if (!sec.dataset.rascunho) { try { C.lembrar('ia-carrossel-resultado', r); } catch { /* sem espaço */ } }
    pintar(i);
  };
}
// Toda manhã com aprovação: o Pro liga com o briefing de agora; às 7h sai um rascunho novo, que só vale depois do "Aprovar"
async function manha(el, form) {
  const caixa = el.querySelector('[data-manha]');
  if (!caixa || C.visitante?.()) return;
  const [{ data: cfg, error: e1 }, { data: rasc, error: e2 }] = await Promise.all([
    sb.from('carrossel_manha_v3').select('ativo, briefing').maybeSingle(),
    sb.from('carrossel_rascunho_v3').select('id, status, resultado, dia').order('dia', { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (e1 || e2 || !caixa.isConnected) return; // tabelas ainda não estão no ar: o bloco não aparece
  const pro = C.pro();
  const hoje = rasc && rasc.status === 'rascunho' && rasc.resultado ? rasc : null;
  caixa.innerHTML = `${hoje ? `<div class="ia-resultado-manha">${resultadoCarrossel(hoje.resultado, hoje.id)}</div>` : ''}
    <section class="card pad ia-manha-card">
      <div><h3>${ic('sun', 'p')} Um carrossel novo toda manhã</h3>
        <p class="mudo">${cfg?.ativo ? 'Ligado. Às 7h sai um rascunho com estas respostas; ele aparece aqui para você aprovar, editar ou descartar.' : 'Às 7h a IA escreve um carrossel novo com as respostas acima. Você só aprova e posta.'}</p></div>
      <div class="acoes">${pro ? (cfg?.ativo ? `<button class="btn" type="button" data-manha-salvar>Atualizar com as respostas de agora</button><button class="btn fantasma" type="button" data-manha-desligar>Desligar</button>`
        : `<button class="btn acao" type="button" data-manha-salvar>${ic('sun')}Receber um carrossel toda manhã</button>`) : `<a class="btn acao" href="#/planos">Liberar no Pro</a>`}</div>
    </section>`;
  if (hoje) ligarCarrossel(caixa.querySelector('.ia-resultado-manha'), hoje.resultado, async (status) => {
    const { error } = await sb.rpc('carrossel_rascunho_marcar_v3', { p_id: hoje.id, p_status: status });
    if (error) { toast('Não deu para salvar agora. Tente de novo.', 'erro'); return; }
    toast(status === 'aprovado' ? 'Aprovado. Os PNG e a legenda estão no ZIP.' : 'Rascunho descartado.', 'ok');
    manha(el, form);
  });
  caixa.onclick = async (e) => {
    const liga = e.target.closest('[data-manha-salvar]'), desliga = e.target.closest('[data-manha-desligar]');
    if (!liga && !desliga) return;
    const briefing = Object.fromEntries(GER.carrossel.campos.map((f) => [f.id, form.elements[f.id].value.trim()]));
    if (liga && (briefing.negocio.length < 2 || briefing.publico.length < 2)) { toast('Preencha o negócio e o público primeiro.', 'info'); form.elements.negocio.focus(); return; }
    const { error } = await sb.rpc('carrossel_manha_salvar_v3', { p_briefing: briefing, p_ativo: Boolean(liga) });
    if (error) { toast(esc(error.message), 'erro'); return; }
    toast(liga ? 'Pronto: amanhã às 7h tem rascunho novo aqui.' : 'Desligado.', 'ok');
    manha(el, form);
  };
}

// ---------- Ações do resultado: prévia, baixar e copiar ----------
function ligarResultado(saida, qual, r) {
  if (qual === 'motion') { ligarMotion(saida, r); return; }
  if (qual === 'carrossel') { ligarCarrossel(saida, r); return; }
  const ifr = saida.querySelector('iframe');
  if (ifr) ifr.srcdoc = htmlComFotos(r);
  saida.onclick = (e) => {
    const p = e.target.closest('[data-previa]');
    if (p) {
      saida.querySelectorAll('[data-previa]').forEach((b) => b.setAttribute('aria-pressed', String(b === p)));
      saida.querySelector('.ia-previa').className = `ia-previa ${p.dataset.previa}`;
      return;
    }
    const b = e.target.closest('[data-baixar]');
    if (b) {
      const nome = slug(r.titulo || (qual === 'pagina' ? 'minha-pagina' : 'posts-e-anuncios'));
      if (b.dataset.baixar === 'html') baixar(new Blob([htmlComFotos(r)], { type: 'text/html' }), `${nome}.html`);
      if (b.dataset.baixar === 'zip') baixar(zipLP(r), `${nome}.zip`);
      if (b.dataset.baixar === 'md') baixar(new Blob([postsMD(r)], { type: 'text/markdown' }), 'posts-e-anuncios.md');
      return;
    }
    const t = e.target.closest('[data-copiar-tudo]');
    if (t) copiar(postsMD(r), t);
  };
}
const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'pagina';
function baixar(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// Ajustes 3 · Parte 4: as fotos vêm do download da API (sem marca d'água), num link que expira. A prévia e o "Baixar HTML"
// levam a foto dentro do próprio HTML; o ZIP aponta para a pasta imagens/.
// Parte 3.5: as fotos da pessoa entram no lugar das do banco, na ordem, e o logo dela vai no topo da página
function comLogo(html, logo) {
  if (!logo) return html;
  // Página do molde: o logo entra no lugar do nome, no topo
  if (/<span class="marca">[^<]*<\/span>/.test(html)) return html.replace(/<span class="marca">([^<]*)<\/span>/, (_, nome) => `<img class="marca-logo" src="${logo}" alt="${nome}">`);
  const tag = `<img src="${logo}" alt="Logo" style="height:48px;width:auto;max-width:180px;object-fit:contain;display:block;margin:12px auto">`;
  return /<header[^>]*>/i.test(html) ? html.replace(/<header[^>]*>/i, (m) => m + tag) : html.replace(/<body[^>]*>/i, (m) => m + tag);
}
// A foto i: a da pessoa (se ela enviou), senão a do banco; o lugar reservado para uma foto dela que ela tirou depois some
const semImg = (html, url) => html.replace(new RegExp(`<img[^>]*${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*>`, 'g'), '');
function htmlComFotos(r) {
  let html = String(r.html || '');
  const m = midia();
  (r.imagens || []).forEach((im, i) => {
    const foto = m.imagens?.[i] || (im.b64 ? `data:image/jpeg;base64,${im.b64}` : null);
    if (im.url) html = foto ? html.split(im.url).join(foto) : semImg(html, im.url);
  });
  return comLogo(html, m.logo);
}

// ZIP com o index.html (fotos apontando para a pasta imagens/) e as fotos. Formato ZIP "store" (sem compressão: JPG já é comprimido)
const deB64 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
function zipLP(r) {
  let html = r.html;
  const arquivos = [];
  const m = midia();
  (r.imagens || []).forEach((im, i) => {
    const b = m.imagens?.[i]?.split(',')[1] || im.b64;
    if (!b) { html = semImg(html, im.url); return; }
    html = html.split(im.url).join(im.arquivo);
    arquivos.push({ nome: im.arquivo, dados: deB64(b) });
  });
  if (m.logo) { html = comLogo(html, 'imagens/logo.png'); arquivos.push({ nome: 'imagens/logo.png', dados: deB64(m.logo.split(',')[1]) }); }
  arquivos.unshift({ nome: 'index.html', dados: new TextEncoder().encode(html) });
  return zip(arquivos);
}
const TAB = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (d) => { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = TAB[(c ^ d[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(arquivos) {
  const partes = [], central = []; let pos = 0;
  const agora = new Date();
  const hora = (agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1);
  const dia = ((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate();
  for (const a of arquivos) {
    const nome = new TextEncoder().encode(a.nome); const crc = crc32(a.dados); const n = a.dados.length;
    const loc = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, hora, 2], [12, dia, 2], [14, crc, 4], [18, n, 4], [22, n, 4], [26, nome.length, 2], [28, 0, 2]]
      .forEach(([o, v, t]) => (t === 4 ? loc.setUint32(o, v, true) : loc.setUint16(o, v, true)));
    partes.push(loc, nome, a.dados);
    const cen = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, hora, 2], [14, dia, 2], [16, crc, 4], [20, n, 4], [24, n, 4], [28, nome.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, pos, 4]]
      .forEach(([o, v, t]) => (t === 4 ? cen.setUint32(o, v, true) : cen.setUint16(o, v, true)));
    central.push(cen, nome);
    pos += 30 + nome.length + n;
  }
  const tamCentral = central.reduce((s, p) => s + p.byteLength, 0);
  const fim = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, arquivos.length, 2], [10, arquivos.length, 2], [12, tamCentral, 4], [16, pos, 4], [20, 0, 2]]
    .forEach(([o, v, t]) => (t === 4 ? fim.setUint32(o, v, true) : fim.setUint16(o, v, true)));
  return new Blob([...partes, ...central, fim], { type: 'application/zip' });
}
