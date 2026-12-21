// DRIVE AI: o chat, os geradores de página, posts, animação e carrossel, e a clonagem de sites da conta admin.
// Motion: o Gemini escolhe as cenas da biblioteca do motor, a prévia roda num iframe sandbox e o vídeo é gravado aqui.
// Carrossel: os slides são desenhados aqui (canvas 1080×1350) e baixados em PNG. Logo e fotos ficam só na memória da sessão.
// Tudo passa pela Edge Function `drive-on`: ela confere a sessão e o limite do dia, guarda o histórico e chama o Gemini.
// O navegador só apaga a própria conversa (chat_v3) e lê o próprio uso (ia_uso_hoje_v3), pelo RLS.
import { esc, ic, toast, copiar } from '../ui.js?v=202612211247';
import { sb } from '../supabase.js?v=202612211247';
import { md } from '../markdown.js?v=202612211247';
import * as C from '../conta.js?v=202612211247';
import { esfera } from '../esfera.js?v=202612211247';
import { voltarSimples } from './forbia.js?v=202612211247';
import { ICONES } from '../icones.js?v=202612211247';
import { cssDaTela } from '../ui.js?v=202612211247';
await cssDaTela(import.meta.url);
// O motor de vídeo (motion.js, 51 KB) só é baixado quando alguém abre a tela de vídeo:
// antes ele vinha junto com o chat em toda entrada na IA, mesmo sem ninguém gravar nada.
let _motion = null;
const carregarMotion = () => _motion || (_motion = import('../motion.js?v=202612211247'));

async function chamar(corpo) {
  const { data, error } = await sb.functions.invoke('drive-on', { body: corpo });
  if (error) {
    let msg = 'Sem conexão com a IA agora. Confira a internet e tente de novo.';
    try { const j = await error.context?.json(); if (j?.erro) msg = j.erro; } catch { /* resposta sem corpo */ }
    throw new Error(msg);
  }
  return data;
}
const usoHoje = async () => {
  const { data, error } = await sb.rpc('ia_uso_hoje_v3');
  if (error) throw error;
  return data;
};

// Bateu no limite: o caminho para o Pro (o evento bateu_limite já foi gravado no servidor, e alimenta os sinais)
function limiteHTML(uso, tipo) {
  const msg = tipo === 'mensagem';
  const gerador = { pagina: 'página', cardapio: 'cardápio', perfil: 'perfil', carrossel: 'carrossel', motion: 'animação' }[tipo] || 'geração';
  if (uso?.pro) return `<div class="card porta ia-porta">${ic('clock', 'g')}<h3>Você usou ${msg ? `as ${uso.lim_mensagens} mensagens` : `as ${uso.lim_geracoes} criações`} de hoje</h3>
    <p class="mudo">O limite volta amanhã, à meia-noite de Brasília.</p></div>`;
  if (uso?.anonimo || C.visitante()) return `<div class="card porta ia-porta">${ic('lock', 'g')}<h3>Crie sua conta grátis para criar no app</h3>
    <p class="mudo">Sem conta, dá para criar 1 vez na página inicial. Com conta grátis: 3 criações por dia, 8 mensagens no Agente e até 8 posts por dia.</p>
    <div class="acoes"><a class="btn acao" href="#/perfil">Criar conta grátis</a></div></div>`;
  return `<div class="card porta ia-porta">${ic('lock', 'g')}<h3>${msg ? `Suas ${uso?.lim_mensagens || 8} mensagens grátis de hoje acabaram` : `Suas criações grátis de hoje acabaram`}</h3>
    <p class="mudo">Volta amanhã, ou agora com o Pro: 30 criações por dia, 100 mensagens no Agente e até 30 posts por dia.</p>
    <div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div></div>`;
}
function semLimite(tipo) {
  const hoje = new Date().toDateString();
  if (C.pro() || C.lembrado(`sinal-ia-${tipo}`) === hoje) return;
  C.lembrar(`sinal-ia-${tipo}`, hoje);
  setTimeout(() => import('../sinal.js?v=202612211247').then((m) => m.mostrarSinal('limite')).catch((e) => console.error('Não deu para mostrar o cartão de sinal:', e)), 600);
}

// =====================================================================================
// Chat
// =====================================================================================
// Os 4 geradores como opções do botão "+" ao lado do enviar (Pedro, 18/12: não embaixo)
const CRIAR = [['#/ia/pagina', 'app-window', 'Página'], ['#/ia/carrossel', 'layers', 'Carrossel'], ['#/ia/motion', 'play', 'Vídeo'], ['#/ia/posts', 'flame', 'Posts']];
const EXEMPLOS_CHAT = [
  'Monte uma página de vendas para a minha clínica de estética em Goiânia',
  'Crie um carrossel sobre os erros que espantam cliente no WhatsApp',
  'Escreva 10 ganchos de vídeo para vender meu curso de inglês',
  'Como respondo um cliente que achou caro, sem dar desconto?',
];
// No app, gerador e Agente pedem conta: sem conta, só 1 criação na página inicial.
const portaVisitante = () => `<section class="card porta ia-porta">${ic('lock', 'g')}<h3>Crie sua conta grátis para criar no app</h3>
  <p class="mudo">Sem conta, dá para criar 1 vez na página inicial. Com conta grátis: 3 criações por dia, 8 mensagens no Agente e até 8 posts por dia.</p>
  <div class="acoes"><a class="btn acao" href="#/perfil">Criar conta grátis</a></div></section>`;
// Depois de gerar: sequência atualizada na tela e prova do baú reivindicada.
async function depoisDeGerar(r) {
  if (r?.dia?.novo_dia) toast(`Criação feita. Sequência: <b>${r.dia.streak} ${r.dia.streak === 1 ? 'dia seguido' : 'dias seguidos'}</b>${r.dia.ganhou_escudo ? ' · você ganhou uma folga' : ''}.`, 'flame', 6000);
  try {
    const rev = await C.reivindicarCreditosBau();
    if (rev?.novos > 0) {
      toast('Sua criação liberou o bônus que estava esperando.', 'gift', 6000);
      const B = await import('./bau.js?v=202612211247');
      await B.mostrarBauClasse(rev.creditos_bau?.especial > 0 ? 'especial' : 'comum');
    }
  } catch (erro) { console.warn('Sem créditos de baú para reivindicar agora.', erro); }
}

// A conversa só dura enquanto a pessoa está nesta tela (Pedro, 08/12: "quando o usuario sair a conversa limpa"):
// ao abrir, apaga o que sobrou (fechou a aba no meio); ao trocar de tela, apaga na hora. O RLS só deixa apagar as próprias linhas.
const limparConversa = () => sb.from('chat_v3').delete().gte('id', 0).then(
  ({ error }) => { if (error) console.warn('Não deu para limpar a conversa anterior.', error); },
  (erro) => console.warn('Não deu para limpar a conversa anterior.', erro),
);
let vigiaSaida = false;
export function chat() {
  if (C.visitante()) return { titulo: 'DRIVE AI', classe: 'estreito ia-tela', html: portaVisitante() };
  if (!vigiaSaida) {
    vigiaSaida = true;
    let naTela = true;
    window.addEventListener('hashchange', () => {
      const agora = location.hash === '#/ia';
      if (naTela && !agora) limparConversa();
      naTela = agora;
    });
  }
  // O chat aparece na hora, sem esperar o servidor: o limite do dia e a limpeza da
  // conversa antiga rodam em segundo plano e só atualizam a área de digitar quando
  // chegam. Antes, 2 idas ao Supabase travavam a entrada na IA.
  const uso = null;
  const msgs = [];
  const bolha = (m) => `<div class="ia-msg ${m.papel === 'user' ? 'eu' : 'ela'}">${m.papel === 'user' ? `<p>${esc(m.texto)}</p>` : `<div class="ia-md">${md(m.texto)}</div>`}</div>`;
  return {
    titulo: 'DRIVE AI',
    classe: 'estreito ia-tela',
    html: `<section class="ia-chat${msgs.length ? '' : ' vazio'}" data-ia>
        <div class="ia-topo"><h1 class="sr">DRIVE AI</h1><canvas class="ia-esfera" aria-hidden="true"></canvas><p class="ia-sub">Converse com a IA e peça a página de vendas, o carrossel, o vídeo animado ou os posts do seu negócio.</p></div>
        <div class="ia-vazia" data-ia-vazia>
          <nav class="ia-geradores" aria-label="Geradores">${CRIAR.map(([h, i, t]) => `<a class="ini-atalho" href="${h}">${ic(i, 'p')}${t}</a>`).join('')}</nav>
          <div class="ia-exemplos">${EXEMPLOS_CHAT.map((x) => `<button type="button" class="ia-exemplo" data-exemplo="${esc(x)}">${esc(x)}</button>`).join('')}</div>
          <p class="fraco ia-apaga">${ic('info', 'p')} A conversa apaga quando você sai desta tela.</p>
        </div>
        <div class="ia-msgs" aria-live="polite">${msgs.map(bolha).join('')}</div>
        <div class="ia-entrada">${formHTML(uso)}</div>
      </section>`,
    montar: (el, sinal) => montarChat(el, uso, sinal),
  };
}
function formHTML(uso) {
  const resta = uso ? uso.lim_mensagens - uso.mensagens : null;
  return `<form class="ia-form" novalidate>
      <label class="sr" for="ia-texto">Sua mensagem para a DRIVE AI</label>
      <textarea id="ia-texto" rows="1" maxlength="2000" placeholder="Pergunte ou peça algo…" required></textarea>
      <div class="ia-mais">
        <button class="btn fantasma ia-mais-btn" type="button" aria-label="Criar com a IA" aria-haspopup="true" aria-expanded="false">${ic('plus')}</button>
        <nav class="ia-criar" aria-label="Criar com a IA" hidden>${CRIAR.map(([h, i, t]) => `<a href="${h}">${ic(i)}<span>${t}</span></a>`).join('')}</nav>
      </div>
      <button class="btn acao" type="submit" aria-label="Enviar">${ic('send')}</button>
    </form>
    ${uso ? `<p class="fraco ia-aviso">${resta === 1 ? 'Resta 1 mensagem hoje.' : `Restam ${Math.max(0, resta)} mensagens hoje.`}${uso.pro ? '' : ' <a href="#/planos">No Pro, são 100 por dia.</a>'}</p>` : ''}`;
}
// Aviso curto quando a IA não respondeu (Parte 3D): a pessoa não vê o fallback, só o "Tentar de novo" se tudo cair
const erroChat = (msg, texto) => `<div class="ia-msg ela erro-ia"><p>${esc(msg)}</p><button class="btn fantasma" type="button" data-tentar="${esc(texto)}">${ic('refresh-cw')}Tentar de novo</button></div>`;
const erroGerador = (msg) => `<div class="card pad erro-ia">${ic('triangle-alert', 'g')}<p>${esc(msg)}</p><button class="btn fantasma" type="button" data-tentar>${ic('refresh-cw')}Tentar de novo</button></div>`;
function montarChat(el, usoInicial, sinal) {
  const raiz = el.querySelector('[data-ia]');
  const core = esfera(raiz.querySelector('.ia-esfera'), sinal);
  const lista = raiz.querySelector('.ia-msgs');
  const rolar = () => lista.lastElementChild?.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (lista.children.length) setTimeout(() => lista.lastElementChild.scrollIntoView({ block: 'end' }), 50);
  let ocupado = false;

  async function enviar(texto) {
    texto = texto.trim();
    if (!texto || ocupado) return;
    ocupado = true;
    raiz.classList.remove('vazio');
    raiz.querySelector('[data-ia-vazia]')?.remove();
    core.medir();
    lista.insertAdjacentHTML('beforeend', `<div class="ia-msg eu"><p>${esc(texto)}</p></div><div class="ia-msg ela pensando" role="status"><span class="ia-pontos"><i></i><i></i><i></i></span><span class="sr">A DRIVE AI está pensando</span></div>`);
    rolar();
    core.estado('pensando');
    const form = raiz.querySelector('.ia-form'); const ta = form?.querySelector('textarea'); const bt = form?.querySelector('button[type="submit"]');
    if (ta) { ta.value = ''; ta.style.height = ''; }
    if (bt) bt.disabled = true;
    const espera = lista.querySelector('.pensando');
    try {
      const r = await chamar({ acao: 'chat', texto, origem: 'app' });
      espera.remove();
      if (r.ok) {
        core.estado('respondendo');
        lista.insertAdjacentHTML('beforeend', `<div class="ia-msg ela nova"><div class="ia-md">${md(r.resposta)}</div></div>`);
        // Item 33: histórico que não leu ou não salvou avisa, não some em silêncio
        if (r.aviso) toast(r.aviso, 'info');
        depoisDeGerar(r);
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
      const b2 = raiz.querySelector('.ia-form button[type="submit"]'); if (b2) b2.disabled = false;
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
    const mais = form.querySelector('.ia-mais-btn'); const opcoes = form.querySelector('.ia-criar');
    mais?.addEventListener('click', () => {
      const abrir = opcoes.hidden;
      opcoes.hidden = !abrir; mais.setAttribute('aria-expanded', String(abrir));
    });
    opcoes?.addEventListener('click', () => { opcoes.hidden = true; mais.setAttribute('aria-expanded', 'false'); });
  }
  ligarForm();
  // Limite do dia em segundo plano (só quando o chat abriu sem ele): apaga a conversa
  // antiga e lê o uso, e só então troca a área de digitar pelo aviso de limite, se
  // acabou — sem travar a entrada. Se a pessoa já digitou algo, não mexe no texto.
  if (usoInicial == null) {
    Promise.all([limparConversa(), usoHoje().catch((erro) => {
      // Item 54: sem conferir o uso, a tela não finge que está tudo certo —
      // avisa uma vez; o limite continua conferido no servidor ao enviar.
      console.error('Não deu para conferir o uso da IA:', erro);
      if (raiz.isConnected) toast('Não deu para conferir o seu uso da IA agora. O limite continua valendo ao enviar.', 'info');
      return null;
    })]).then(([, uso]) => {
      if (!raiz.isConnected || !uso) return;
      const entrada = raiz.querySelector('.ia-entrada');
      if (!entrada) return;
      const ta = entrada.querySelector('textarea');
      const digitado = ta ? ta.value : '';
      const resta = uso.lim_mensagens - uso.mensagens;
      entrada.innerHTML = resta <= 0 ? limiteHTML(uso, 'mensagem') : formHTML(uso);
      ligarForm();
      const t2 = entrada.querySelector('textarea');
      if (t2 && digitado) t2.value = digitado;
      if (resta <= 0 && !uso.pro) semLimite('chat');
    }).catch((erro) => console.error('Não deu para preparar o chat:', erro));
  } else {
    limparConversa();
  }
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
  const fecharMais = () => { const o = raiz.querySelector('.ia-criar'); const b = raiz.querySelector('.ia-mais-btn');
    if (o && !o.hidden) { o.hidden = true; b?.setAttribute('aria-expanded', 'false'); } };
  const cliqueFora = (e) => { if (!e.target.closest('.ia-mais')) fecharMais(); };
  document.addEventListener('click', cliqueFora);
  sinal?.addEventListener('abort', () => document.removeEventListener('click', cliqueFora), { once: true });
  raiz.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMais(); });
  raiz.addEventListener('click', (e) => {
    const ex = e.target.closest('[data-exemplo]');
    if (ex) { const ta = raiz.querySelector('.ia-form textarea'); if (ta) { ta.value = ex.dataset.exemplo; ta.focus(); ta.dispatchEvent(new Event('input')); } return; }
    // Parte 3D: os 4 modelos caíram. "Tentar de novo" reenvia a mesma mensagem (a vaga do limite já voltou no servidor)
    const t = e.target.closest('[data-tentar]');
    if (t && !ocupado) { const bolha = t.closest('.erro-ia'); if (bolha.previousElementSibling?.classList.contains('eu')) bolha.previousElementSibling.remove(); bolha.remove(); enviar(t.dataset.tentar); }
  });
  if (usoInicial && usoInicial.lim_mensagens - usoInicial.mensagens <= 0 && !usoInicial.pro) semLimite('chat');
}

// =====================================================================================
// Geradores: um briefing principal e controles visuais ou de formato
// =====================================================================================
const ESTILOS_LP_UI = {
  apple: 'Grátis. Galeria limpa de produto: foto protagonista, título grande e um único destaque de cor.',
  cardapio: 'Grátis. Cardápio com movimento: foto protagonista, destaque do mais pedido, categorias com preço legível e pedido por item no WhatsApp.',
  'perfil-expert': 'Pro. Perfil pessoal de expert: foto protagonista, autoridade só com fato do seu briefing, oferta, método e chamada para WhatsApp e Instagram.',
  xray: 'Pro. Uma lanterna revela outra imagem alinhada do mesmo objeto; sem o par alinhado, o efeito nasce da sua foto.',
  'follow-mouse': 'Pro. O cursor avança e volta o seu vídeo curto; sem vídeo enviado, o herói fica na foto.',
  parallax: 'Pro. Três camadas da mesma cena se movem em velocidades diferentes; sem o conjunto alinhado, as camadas nascem da sua foto.',
  veltra: 'Pro. Formato Veltra: o visual próprio do estilo aplicado aos textos e às fotos do seu briefing.',
  popcorn: 'Pro. Formato Popcorn: o visual próprio do estilo aplicado aos textos e às fotos do seu briefing.',
  sillage: 'Pro. Formato Sillage: o visual próprio do estilo aplicado aos textos e às fotos do seu briefing.',
};
const ESTILOS_PRO_LP = new Set(['follow-mouse', 'parallax', 'xray', 'perfil-expert', 'veltra', 'popcorn', 'sillage']);
const DICAS_MIDIA_LP = {
  cardapio: `<p><b>Liste os itens com preço:</b> nome do prato, ingredientes e valor, um por linha se puder. Item sem preço no briefing entra sem preço — nada é estimado. Envie fotos dos pratos: elas entram primeiro; o restante vem do banco.</p>`,
  'perfil-expert': `<p><b>Envie a sua foto:</b> a primeira foto vira a foto principal do perfil. Conte só provas reais (anos, clientes, formação, depoimento): o que não estiver no briefing não entra na página.</p>`,
  'follow-mouse': `<p><b>Envie o vídeo:</b> MP4 ou WebM curto, sem áudio — o mouse controla o tempo dele. Sem vídeo, a página gera com a foto no herói, sem o efeito. Descreva no briefing o personagem e para onde ele se move.</p>`,
  parallax: `<p><b>Conjunto alinhado (opcional):</b> escolha as três camadas da mesma série no banco ou envie fundo, meio e frente com transparência. Sem o conjunto, as camadas nascem da sua foto, como na prova do formato.</p>`,
  xray: `<p><b>Par alinhado (opcional):</b> escolha as duas imagens da mesma série no banco ou envie base e revelada do mesmo objeto. Sem o par, a lanterna revela a sua foto em cor cheia sobre a versão escura dela.</p>`,
};
function dicaMidiaLP(estilo) {
  const dica = DICAS_MIDIA_LP[estilo];
  return dica ? `<b>Ideia para o briefing</b>${dica}` : '';
}
function atualizarDicaMidiaLP(form, estilo) {
  const bloco = form.querySelector('[data-estilo-dica]');
  if (!bloco) return;
  bloco.innerHTML = dicaMidiaLP(estilo);
  bloco.hidden = !bloco.innerHTML;
}
const ESTILOS_LP_GRUPOS = [
  { nome: 'Formato grátis', opcoes: [['apple', 'Minimalista · Apple · grátis']] },
  { nome: 'Formatos Pro (efeito embutido)', opcoes: [
    ['xray', 'Lanterna de Raio-X · Pro'],
    ['follow-mouse', 'Follow the Mouse · Pro'],
    ['parallax', 'Paisagem em Camadas 3D · Pro'],
    ['veltra', 'Veltra · Pro'],
    ['popcorn', 'Popcorn · Pro'],
    ['sillage', 'Sillage · Pro'],
  ] },
];
// Biblioteca por tipo: cada tipo tem formato pronto, briefing próprio e
// notícia de entrega com o nome certo. Cardápio grátis (isca de negócio
// local), perfil de expert Pro — mesmo padrão da LP.
const FORMATOS_POR_TIPO = {
  'landing-page': {
    titulo: 'Monte sua página de vendas',
    sub: 'Conte do seu negócio e receba a página pronta, com fotos, botão de contato e o passo a passo para pôr no ar.',
    botao: 'Criar minha página', esperando: 'Escrevendo os textos, montando a página e buscando as fotos…',
    rotuloBriefing: 'Briefing da página', maxBriefing: 1200,
    exemploBriefing: 'Ex.: [negócio e cidade]. Vendo [oferta e preço] para [público]. Meu diferencial é [fato real]. Quero destacar [benefício] e levar a pessoa a [ação]. Prova real, se houver: [dado].',
    rotuloEstilo: 'Formato da página', grupos: ESTILOS_LP_GRUPOS, padrao: 'apple',
  },
  cardapio: {
    titulo: 'Monte seu cardápio',
    sub: 'Liste os pratos com preço e receba o cardápio pronto para vender, com pedido por item no WhatsApp e o passo a passo para pôr no ar.',
    botao: 'Criar meu cardápio', esperando: 'Escrevendo os textos, montando o cardápio e buscando as fotos dos pratos…',
    rotuloBriefing: 'Briefing do cardápio', maxBriefing: 3000,
    exemploBriefing: 'Ex.: [restaurante/lanchonete e cidade]. [Prato] com [ingredientes] por R$ [preço]; é o mais pedido. [Outro prato] por R$ [preço]. Combo [itens] por R$ [preço] de [dias]. Entrega em [bairros]; retirada no balcão. Pedidos pelo WhatsApp.',
    rotuloEstilo: 'Formato do cardápio',
    grupos: [{ nome: 'Formato grátis', opcoes: [['cardapio', 'Cardápio · Motion e GSAP · grátis']] }],
    padrao: 'cardapio',
  },
  'perfil-pessoal': {
    titulo: 'Monte seu perfil de expert',
    sub: 'Conte quem você é, o que oferece e o seu método, e receba a página de expert pronta, com chamada para WhatsApp e Instagram.',
    botao: 'Criar meu perfil', esperando: 'Escrevendo os textos, montando seu perfil e buscando as fotos…',
    rotuloBriefing: 'Briefing do perfil', maxBriefing: 2000,
    exemploBriefing: 'Ex.: [seu nome], [especialidade] para [público], em [cidade/atendimento online]. Ajudo a [resultado do trabalho] com [método em etapas]. Experiência real: [anos, clientes, formação]. Oferta: [o que a pessoa contrata]. Depoimento real, se houver: [frase e autor].',
    rotuloEstilo: 'Formato do perfil',
    grupos: [{ nome: 'Formato Pro', opcoes: [['perfil-expert', 'Perfil de Expert · Pro']] }],
    padrao: 'perfil-expert',
  },
};
const tipoDoEstiloUI = (estilo) => estilo === 'cardapio' ? 'cardapio' : estilo === 'perfil-expert' ? 'perfil-pessoal' : 'landing-page';
const estiloAntigoLP = (v) => {
  const s = String(v || '');
  if (ESTILOS_LP_UI[s]) return s;
  const porNome = Object.values(FORMATOS_POR_TIPO).flatMap((t) => t.grupos.flatMap((g) => g.opcoes))
    .find(([, label]) => s.includes(label.split(' · ')[0]));
  return porNome ? porNome[0] : 'apple';
};
const GER = {
  pagina: {
    acao: 'lp', chave: 'ia-lp', titulo: 'Monte sua página de vendas',
    sub: 'Conte do seu negócio e receba a página pronta, com fotos, botão de contato e o passo a passo para pôr no ar.', midia: true,
    botao: 'Criar minha página', esperando: 'Escrevendo os textos, montando a página e buscando as fotos…', leva: 'Seu site pronto em 30 segundos.',
    campos: [
      { id: 'briefing', rotulo: 'Briefing da página', tipo: 'area', inteiro: true, ex: 'Ex.: [negócio e cidade]. Vendo [oferta e preço] para [público]. Meu diferencial é [fato real]. Quero destacar [benefício] e levar a pessoa a [ação]. Prova real, se houver: [dado].', max: 1200 },
      { id: 'estilo', rotulo: 'Formato da página', grupos: ESTILOS_LP_GRUPOS },
      { id: 'paleta', rotulo: 'Cores da página', tipo: 'paleta', padrao: 'estilo' },
      { id: 'whatsapp', rotulo: 'WhatsApp', ex: 'Número com DDD', max: 30, tipo: 'tel', opcional: true },
      { id: 'instagram', rotulo: 'Instagram', ex: '@seuperfil ou instagram.com/seuperfil', max: 120, opcional: true },
      { id: 'tom', rotulo: 'Tom dos textos', max: 80, opcoes: ['Direto e simples', 'Profissional e confiante', 'Acolhedor', 'Sofisticado e calmo', 'Urgente e direto', 'Calmo e explicativo'] },
    ],
  },
  posts: {
    acao: 'posts', chave: 'ia-posts', titulo: 'Escreva seus posts e anúncios com IA',
    sub: 'Conte do seu negócio e receba 10 começos de vídeo que prendem quem está rolando o feed (os ganchos) e 5 anúncios prontos, cada um com um argumento diferente.',
    botao: 'Criar meus posts', esperando: 'Escrevendo os 10 ganchos e os 5 anúncios com o que você contou…',
    campos: [
      { id: 'briefing', rotulo: 'Briefing do negócio', tipo: 'area', inteiro: true, ex: 'Ex.: [negócio e cidade]. Oferta e preço: [o que vende e valor]. Para quem: [público e necessidade]. Diferencial: [fato real]. Prova, se houver: [dado real]. Quero criar conteúdo sobre [assunto] e levar a pessoa a [ação].', max: 1200 },
      { id: 'rede', rotulo: 'Rede', ex: 'Instagram', max: 60, opcoes: ['Instagram', 'TikTok', 'YouTube Shorts', 'Facebook', 'LinkedIn', 'Kwai'] },
      { id: 'tom', rotulo: 'Tom', max: 80, opcoes: ['Acolhedor e direto', 'Engraçado e provocador', 'Profissional e confiante', 'Inspirador'] },
    ],
  },
  // Parte 3C: "sabe esses videos virais editados com claude em 2026? gerado em html e convertido pra video" / "é com o gemini api"
  motion: {
    acao: 'motion', chave: 'ia-motion', titulo: 'Faça um vídeo animado do seu negócio',
    sub: 'Conte o que o vídeo precisa mostrar. A IA escreve as frases e monta a animação para você.', midia: true,
    botao: 'Criar minha animação', esperando: 'Escrevendo as cenas da sua animação…', leva: 'Leva de 5 a 30 segundos.',
    campos: [
      { id: 'briefing', rotulo: 'Briefing do vídeo', tipo: 'area', inteiro: true, ex: 'Ex.: [negócio e cidade] oferece [produto/serviço e preço, se houver] para [público]. Destaque [benefício ou diferencial real] e termine convidando para [ação].', max: 1200 },
      { id: 'frases', rotulo: 'Frases exatas, uma por linha', tipo: 'area', opcional: true, inteiro: true, ex: 'Deixe vazio para a IA escrever com base no briefing.', max: 420 },
      { id: 'paleta', rotulo: 'Cores do vídeo', tipo: 'paleta', padrao: 'marca' },
      { id: 'formato', rotulo: 'Formato', ex: 'Reels/Stories 9:16', escolha: [['9:16', 'Reels e Stories · vertical'], ['1:1', 'Feed · quadrado'], ['16:9', 'Horizontal · vídeo ou tela']] },
      { id: 'duracao', rotulo: 'Duração (segundos)', ex: '12 (de 6 a 20)', exemplo: '12', tipo: 'numero', min: 6, max: 20 },
      { id: 'estilo', rotulo: 'Estilo da animação', ex: 'Escolha o ritmo visual que combina com o que quer mostrar', escolha: [
        ['Texto cinético', 'Texto cinético · palavras entram no ritmo'],
        ['Dados e números', 'Dados e números · destaca preço e quantidade'],
        ['Revelação de produto', 'Revelação de produto · apresenta o produto'],
        ['Antes e depois', 'Antes e depois · mostra a virada'],
        ['Passo a passo', 'Passo a passo · organiza etapas'],
      ] },
      // Piloto HTML (fluxo aprovado, item 7): template determinístico com
      // slots só de texto e as cores escolhidas; o motor clássico continua.
      { id: 'template', rotulo: 'Modelo da animação', escolha: [['motor', 'Clássico · cenas do motor atual'], ['produto-hero', 'Produto hero · piloto HTML']] },
      { id: 'cta', rotulo: 'Chamada final', escolha: [['Use a chamada do briefing', 'A que descrevi no briefing'], ['Chame no WhatsApp', 'Chame no WhatsApp'], ['Peça agora', 'Peça agora'], ['Agende seu horário', 'Agende seu horário'], ['Saiba mais', 'Saiba mais'], ['Siga o perfil', 'Siga o perfil']] },
      { id: 'tom', rotulo: 'Tom', opcoes: ['Direto e simples', 'Profissional e confiante', 'Acolhedor', 'Engraçado e provocador'] },
    ],
  },
  // Parte 3.5: o método da fábrica de conteúdo (@s4yonnara): pauta → estratégia → escrita → design → aprovação → publicação
  carrossel: {
    acao: 'carrossel', chave: 'ia-carrossel', titulo: 'Crie seu carrossel com IA', midia: true,
    sub: 'Diga o assunto e receba o carrossel pronto para postar: capa com arte, slides, legenda e as imagens em PNG.',
    botao: 'Criar meu carrossel', esperando: 'Escolhendo a pauta, escrevendo os slides e criando a arte da capa…', leva: 'Leva de 20 a 60 segundos.',
    campos: [
      { id: 'briefing', rotulo: 'Briefing do carrossel', tipo: 'area', inteiro: true, ex: 'Ex.: [negócio e cidade]. Para [público], quero falar de [assunto ou problema] e incluir [fatos úteis]. Oferta e preço, se relevante: [informação]. Meu diferencial é [fato real]. No final, quero que a pessoa [ação].', max: 1200 },
      { id: 'objetivo', rotulo: 'Objetivo', ex: 'Vender: o último slide leva à sua oferta e ao contato', escolha: [['Atrair seguidores', 'Atrair seguidores'], ['Ensinar', 'Ensinar'], ['Vender', 'Vender']] },
      { id: 'formato', rotulo: 'Formato do carrossel', ex: 'Escolha como organizar as ideias', escolha: [
        ['Lista', 'Lista · uma ideia prática por slide'],
        ['Erro x certo', 'Erro x certo · o erro e como corrigir'],
        ['Passo a passo', 'Passo a passo · uma sequência para fazer'],
        ['Mito x verdade', 'Mito x verdade · explica o que procede'],
        ['Antes e depois', 'Antes e depois · mostra a transformação'],
      ] },
      { id: 'slides', rotulo: 'Slides de conteúdo', ex: '5 (de 3 a 8)', ajuda: 'A capa e o slide final são incluídos além desse número.', exemplo: '5', tipo: 'numero', min: 3, max: 8 },
      { id: 'estilo_visual', rotulo: 'Estilo visual', escolha: [
        ['versao-boa', 'Versão boa · o visual atual'],
        ['panoramico', 'Panorâmico · uma cena contínua entre os slides'],
        ['editorial', 'Editorial · tipografia grande de manifesto'],
        ['bento', 'Bento 2027 · painéis de vidro sobre fundo escuro'],
        ['educacional', 'Educacional · personagens recortados e painéis de exemplo'],
      ] },
      { id: 'instagram', rotulo: 'Instagram (@ da marca)', ex: '@seuperfil', max: 120, opcional: true },
      { id: 'paleta', rotulo: 'Cores do carrossel', tipo: 'paleta', padrao: 'marca' },
      { id: 'tom', rotulo: 'Tom', opcoes: ['Direto e prático', 'Acolhedor', 'Engraçado e provocador', 'Profissional e confiante'] },
    ],
  },
};
// Fase 4 (item 12): os passos reais da geração de LP, na ordem em que o
// servidor os grava em ia_progresso_v3. Nada de porcentagem inventada: o
// texto muda só quando o servidor confirma que o passo começou, e o contador
// mostra o passo atual de 5 + os segundos desde o envio (medidos aqui).
const ETAPAS_LP = {
  validando: 'Conferindo seus dados e o limite do dia…',
  preparando: 'Preparando o estilo e suas fotos…',
  escrevendo: 'A IA está escrevendo os textos…',
  fotos: 'Buscando as fotos que combinam com a página…',
  montando: 'Montando a página com as fotos…',
};
const ORDEM_ETAPAS_LP = ['validando', 'preparando', 'escrevendo', 'fotos', 'montando'];
const PALETAS_UI = {
  marca: { nome: 'Roxo e limão', fundo: '#1b0039', fundo2: '#3a0b78', texto: '#ffffff', suave: '#d9cdf0', principal: '#500397', destaque: '#dfff3f' },
  claro: { nome: 'Claro editorial', fundo: '#f6f3ee', fundo2: '#ece6dc', texto: '#17151a', suave: '#5d5a60', principal: '#3a6b55', destaque: '#e4572e' },
  escuro: { nome: 'Escuro', fundo: '#0f0f12', fundo2: '#1d1d22', texto: '#f6f6f6', suave: '#a6a6ae', principal: '#7c3aed', destaque: '#ffffff' },
  pastel: { nome: 'Pastel', fundo: '#fde9e4', fundo2: '#f9d7cf', texto: '#3a1d29', suave: '#76525e', principal: '#8c4a60', destaque: '#c2255c' },
  'verde-creme': { nome: 'Verde e creme', fundo: '#f4f1e6', fundo2: '#e7e2cf', texto: '#1e2b1f', suave: '#5c6b58', principal: '#2e6b3e', destaque: '#c98a2b' },
  'azul-laranja': { nome: 'Azul e laranja', fundo: '#0f1f33', fundo2: '#1a2f4a', texto: '#f2f6fb', suave: '#9db1c7', principal: '#2563eb', destaque: '#f97316' },
};
const CORES_PALETA = {
  pagina: [['principal', 'Cor principal'], ['destaque', 'Cor clara']],
  carrossel: [['fundo', 'Fundo'], ['fundo2', 'Fundo alternativo'], ['texto', 'Texto'], ['suave', 'Texto secundário'], ['destaque', 'Destaque']],
  motion: [['fundo', 'Fundo'], ['fundo2', 'Fundo alternativo'], ['texto', 'Texto'], ['destaque', 'Destaque']],
};

// Fluxo aprovado, item 6 (piloto): grade de cores de cada estilo, com o
// padrão visível em amostras, tons clicáveis e volta ao padrão. Só entra
// em 1 de cada tipo (cardápio + bento + motion); nos outros contextos o
// campo de cores continua como era. O contrato da paleta não muda: o tom
// escolhido viaja nos mesmos campos de cor de sempre, com o preset
// "tom-<estilo>-<tom>" só para a tela saber o que está ativo. "Voltar ao
// padrão" restaura o preset que já era o padrão daquele gerador, sem
// mandar cor nova: cardápio volta às cores do formato, bento volta à
// identidade desenhada (o preset marca não repinta o bento) e motion
// volta ao conjunto marca.
const GRADES_PILOTO = {
  cardapio: {
    id: 'cardapio', nome: 'Cardápio · quadro-negro', presetPadrao: 'estilo',
    padrao: { principal: '#f5b921', destaque: '#ffe1a1' },
    previa: (c) => ({ fundo: '#000000', texto: '#f7f3e8', destaque: c.principal, suave: c.destaque }),
    tons: [
      { id: 'giz-rosa', nome: 'Giz rosa', cores: { principal: '#ff7aa8', destaque: '#ffd3e2' } },
      { id: 'giz-menta', nome: 'Giz menta', cores: { principal: '#2ee6a8', destaque: '#c8ffe9' } },
      { id: 'giz-azul', nome: 'Giz azul gelo', cores: { principal: '#57c8ff', destaque: '#d6f2ff' } },
      { id: 'giz-lilas', nome: 'Giz lilás', cores: { principal: '#b79cff', destaque: '#e6dcff' } },
      { id: 'giz-coral', nome: 'Giz coral', cores: { principal: '#ff7a59', destaque: '#ffd9cc' } },
    ],
  },
  bento: {
    id: 'bento', nome: 'Bento 2027', presetPadrao: 'marca',
    padrao: { fundo: '#07070c', fundo2: '#7c5cff', texto: '#f5f4f0', suave: '#a9a8a3', destaque: '#c8ff2e' },
    previa: (c) => ({ fundo: c.fundo, texto: c.texto, destaque: c.destaque, suave: c.suave }),
    tons: [
      { id: 'violeta', nome: 'Violeta neon', cores: { fundo: '#0a0618', fundo2: '#241457', texto: '#f7f2ff', suave: '#b3a6d6', destaque: '#ff5ce1' } },
      { id: 'ciano', nome: 'Ciano profundo', cores: { fundo: '#03141c', fundo2: '#0a2e3d', texto: '#eefbff', suave: '#9fc6d4', destaque: '#2ee6ff' } },
      { id: 'coral', nome: 'Coral quente', cores: { fundo: '#170806', fundo2: '#3d1a0e', texto: '#fff4ec', suave: '#d8b39f', destaque: '#ffb02e' } },
      { id: 'verde', nome: 'Verde vivo', cores: { fundo: '#061206', fundo2: '#14300f', texto: '#f2ffe9', suave: '#a9c79b', destaque: '#3eff8b' } },
    ],
  },
  motion: {
    id: 'motion', nome: 'Animação', presetPadrao: 'marca',
    padrao: { fundo: '#1b0039', fundo2: '#3a0b78', texto: '#ffffff', destaque: '#dfff3f' },
    previa: (c) => ({ fundo: c.fundo, texto: c.texto, destaque: c.destaque, suave: c.fundo2 }),
    tons: [
      { id: 'claro', nome: 'Claro editorial', cores: { fundo: '#f6f3ee', fundo2: '#ece6dc', texto: '#17151a', destaque: '#c2410c' } },
      { id: 'azul-noite', nome: 'Azul noite', cores: { fundo: '#0f1f33', fundo2: '#1a2f4a', texto: '#f2f6fb', destaque: '#f97316' } },
      { id: 'verde-creme', nome: 'Verde e creme', cores: { fundo: '#f4f1e6', fundo2: '#e7e2cf', texto: '#1e2b1f', destaque: '#b45309' } },
      { id: 'preto-branco', nome: 'Preto e branco', cores: { fundo: '#0f0f12', fundo2: '#1d1d22', texto: '#f6f6f6', destaque: '#ffffff' } },
    ],
  },
};
const gradePilotoDe = (form) => {
  const qual = form?.dataset.gerador;
  if (qual === 'motion') return GRADES_PILOTO.motion;
  if (qual === 'carrossel' && form.elements.estilo_visual?.value === 'bento') return GRADES_PILOTO.bento;
  if (qual === 'pagina' && form.elements.estilo?.value === 'cardapio') return GRADES_PILOTO.cardapio;
  return null;
};
const lumHex = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contrasteHex = (a, b) => { const [x, y] = [lumHex(a), lumHex(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

// Biblioteca por tipo de formato: landing page, cardápio e perfil
// pessoal, cada um com formato pronto. As abas trocam formato, briefing
// e notícia sem perder o texto digitado.
const TIPOS_FORMATO = [
  { id: 'landing-page', nome: 'Landing page' },
  { id: 'cardapio', nome: 'Cardápio' },
  { id: 'perfil-pessoal', nome: 'Perfil pessoal' },
];
function bibliotecaFormatosHTML(tipoAtivo = 'landing-page') {
  return `<nav class="ia-tipos-formato" aria-label="Tipo de formato">${TIPOS_FORMATO.map((t) =>
    `<button type="button" class="ia-tipo-formato${t.id === tipoAtivo ? ' ativo' : ''}" data-tipo-formato="${t.id}" aria-pressed="${t.id === tipoAtivo}">${esc(t.nome)}</button>`).join('')}</nav>`;
}

export const pagina = () => gerador('pagina');
export const posts = () => gerador('posts');
export const motion = () => gerador('motion');
export const carrossel = () => gerador('carrossel');
export async function clonarSite() {
  await prepararMidia();
  if (!C.admin()) return { titulo: 'Clonar Site', classe: 'estreito ia-tela', html: '<section class="card pad"><p>Esta função não está disponível nesta conta.</p></section>' };
  const ultimo = C.lembrado('ia-clone-resultado');
  return {
    titulo: 'Clonar Site',
    classe: 'estreito ia-tela',
    html: `${voltarSimples('#/ia/pagina')}
      <header class="cab"><h1>Clonar Site</h1><p>Cole a URL e conte sobre o projeto. A IA lê a página e monta um HTML completo com a mesma ordem e ritmo.</p></header>
      <form class="card pad ia-briefing" data-clonador novalidate>
        <div class="ia-campos">
          <div class="campo inteiro"><label for="clone-url">URL do site que você controla</label><input id="clone-url" name="url" type="url" maxlength="2048" placeholder="https://seusite.com.br" required><small class="fraco">Use um endereço público https. Sites que exigem login ou carregam conteúdo só no navegador podem não ser lidos.</small></div>
          <div class="campo inteiro"><label for="clone-briefing">Projeto e dados reais</label><textarea class="frases" id="clone-briefing" name="briefing" maxlength="1800" rows="5" placeholder="Nome, o que oferece, para quem, diferencial, preço/provas reais, cores e o que a página deve levar a pessoa a fazer." required></textarea></div>
          <div class="campo"><label for="clone-idioma">Idioma da página</label><select id="clone-idioma" name="idioma"><option>Português (Brasil)</option><option>English</option><option>Español</option></select></div>
          <div class="campo"><label for="clone-whatsapp">WhatsApp <span class="fraco">(opcional)</span></label><input id="clone-whatsapp" name="whatsapp" type="tel" maxlength="30" inputmode="tel" placeholder="DDD e número"></div>
          <div class="campo"><label for="clone-instagram">Instagram <span class="fraco">(opcional)</span></label><input id="clone-instagram" name="instagram" type="text" maxlength="120" placeholder="@seuperfil"></div>
        </div>
        ${midiaHTML()}
        <p class="fraco">A IA usa o conteúdo da página como referência, mas não reaproveita logo ou imagens do site. Envie as imagens do seu projeto acima.</p>
        <div class="acoes"><button class="btn acao" type="submit">${ic('copy')}Clonar site</button></div>
      </form>
      <div class="ia-resultado" aria-live="polite">${ultimo ? resultadoLP(ultimo) : ''}</div>`,
    montar: (el, sinal) => montarClonador(el, ultimo, sinal),
  };
}

// Briefings textuais ficam locais; logo e fotos existem apenas na memória desta sessão.
let MIDIA = { owner: null, logo: null, imagens: [], video: null, poster: null, parallax: { fundo: null, meio: null, frente: null }, xray: { base: null, revelacao: null }, parallaxBank: null, xrayBank: null, bankResults: { parallax: null, xray: null }, bankErrors: { parallax: null, xray: null } };
const midia = () => MIDIA;
function migrarBriefing(qual, salvo) {
  const campos = {
    pagina: [['negocio', 'Negócio e cidade'], ['oferta', 'Oferta e preço'], ['publico', 'Público'], ['diferencial', 'Diferencial'], ['prova', 'Prova real'], ['briefing_extra', 'Pedido adicional'], ['briefing', 'Pedido para a página']],
    posts: [['negocio', 'Negócio e cidade'], ['oferta', 'Oferta e preço'], ['publico', 'Público'], ['diferencial', 'Diferencial'], ['prova', 'Prova real'], ['briefing', 'Pedido para os posts']],
    carrossel: [['negocio', 'Negócio e cidade'], ['publico', 'Público'], ['tema', 'Assunto'], ['oferta', 'Oferta e preço'], ['prova', 'Prova real'], ['cta', 'Ação desejada'], ['briefing_extra', 'Pedido adicional'], ['briefing', 'Assunto e conteúdo']],
    motion: [['negocio', 'Negócio e cidade'], ['briefing_extra', 'Pedido adicional'], ['briefing', 'O que o vídeo deve mostrar']],
  }[qual];
  if (!campos || !campos.some(([k]) => k !== 'briefing' && String(salvo[k] || '').trim())) return salvo;
  const briefing = campos.map(([k, rotulo]) => {
    const valor = String(salvo[k] || '').trim();
    return valor ? `${rotulo}: ${valor}` : '';
  }).filter(Boolean).join('\n');
  return { ...salvo, briefing };
}
async function prepararMidia() {
  const { data } = await sb.auth.getSession();
  const owner = data.session?.user?.id || 'anon';
  if (MIDIA.owner !== owner) MIDIA = { owner, logo: null, imagens: [], video: null, poster: null, parallax: { fundo: null, meio: null, frente: null }, xray: { base: null, revelacao: null }, parallaxBank: null, xrayBank: null, bankResults: { parallax: null, xray: null }, bankErrors: { parallax: null, xray: null } };
  C.lembrar('ia-midia', null);
}
function lerArquivo(arq, max, png) {
  if (!/^image\/(?:png|jpeg|webp)$/i.test(arq.type)) return Promise.reject(new Error('Use uma imagem JPG, PNG ou WebP.'));
  if (arq.size > 12 * 1024 * 1024) return Promise.reject(new Error('Use uma imagem de até 12 MB.'));
  return new Promise((ok, falha) => {
    const im = new Image();
    const src = URL.createObjectURL(arq);
    im.onload = () => {
      try {
        const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        const c = Object.assign(document.createElement('canvas'), { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) });
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        ok(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85));
      } catch (erro) { falha(erro); }
      finally { URL.revokeObjectURL(src); }
    };
    im.onerror = () => { URL.revokeObjectURL(src); falha(new Error('Não deu para abrir essa imagem. Use JPG, PNG ou WebP.')); };
    im.src = src;
  });
}
function dimensoesDaImagem(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve([img.naturalWidth, img.naturalHeight]);
    img.onerror = () => reject(new Error('Não deu para conferir o enquadramento da imagem.'));
    img.src = src;
  });
}
async function validarCamadaTransparente(src) {
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error('Não deu para conferir a transparência da camada.'));
    img.src = src;
  });
  const canvas = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight });
  const contexto = canvas.getContext('2d', { willReadFrequently: true });
  if (!contexto) throw new Error('Não deu para conferir a transparência da camada.');
  contexto.drawImage(img, 0, 0);
  const pixels = contexto.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 255) return;
  }
  throw new Error('A camada precisa ter áreas transparentes reais. Exporte como PNG com fundo transparente.');
}
async function validarMesmoEnquadramento(imagens) {
  const presentes = imagens.filter(Boolean);
  if (presentes.length < 2) return;
  const dimensoes = await Promise.all(presentes.map(dimensoesDaImagem));
  if (dimensoes.some(([largura, altura]) => largura !== dimensoes[0][0] || altura !== dimensoes[0][1])) {
    throw new Error('As imagens precisam ter o mesmo tamanho e enquadramento.');
  }
}
function posterDoVideo(file) {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  video.src = url;
  return new Promise((resolve, reject) => {
    const limpar = () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    };
    const tempo = setTimeout(() => { limpar(); reject(new Error('Não deu para ler o primeiro quadro deste vídeo.')); }, 15000);
    video.addEventListener('loadeddata', () => {
      clearTimeout(tempo);
      try {
        const k = Math.min(1, 1350 / Math.max(video.videoWidth, video.videoHeight));
        const canvas = Object.assign(document.createElement('canvas'), {
          width: Math.round(video.videoWidth * k),
          height: Math.round(video.videoHeight * k),
        });
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
        const poster = canvas.toDataURL('image/jpeg', 0.9);
        limpar();
        resolve(poster);
      } catch (erro) {
        limpar();
        reject(erro);
      }
    }, { once: true });
    video.addEventListener('error', () => {
      clearTimeout(tempo);
      limpar();
      reject(new Error('Não deu para ler o primeiro quadro deste vídeo.'));
    }, { once: true });
    video.load();
  });
}
function pacotesBancoHTML(estilo) {
  const m = midia();
  const campos = estilo === 'parallax'
    ? [['fundo', 'Fundo'], ['meio', 'Camada do meio'], ['frente', 'Primeiro plano']]
    : [['base', 'Imagem base'], ['revelacao', 'Imagem revelada']];
  const pacotes = m.bankResults[estilo] || [];
  return `<div class="ia-banco-busca">
    <button class="btn pequeno" type="button" data-buscar-banco="${estilo}">${ic('search')}Buscar conjunto no banco</button>
    <small>Busca imagens da mesma série. Não gera imagens nem usa a cota. Confira as prévias e depois clique em Gerar uma vez.</small>
    ${m.bankErrors[estilo] ? `<p class="fraco">${esc(m.bankErrors[estilo])}</p>` : pacotes.length ? pacotes.map((pacote, indice) => `<article class="ia-banco-pacote" data-banco-pacote="${indice}" data-banco-estilo="${estilo}">
      <b>${esc(pacote.titulo || 'Imagens da mesma série')}</b>
      <div class="ia-banco-previas">${pacote.itens.map((item) => `<figure><img src="${esc(item.previa)}" alt="${esc(item.titulo)}" loading="lazy"><figcaption>${esc(item.titulo)}</figcaption></figure>`).join('')}</div>
      ${campos.map(([campo, rotulo]) => `<label class="ia-banco-campo">${rotulo}<select data-banco-campo="${campo}"><option value="">Escolha a imagem</option>${pacote.itens.map((item) => `<option value="${item.id}">${esc(item.titulo)}</option>`).join('')}</select></label>`).join('')}
      <button class="btn pequeno" type="button" data-usar-banco="${indice}" data-banco-estilo="${estilo}">Usar este conjunto</button>
    </article>`).join('') : m.bankResults[estilo] ? '<p class="fraco">Não encontrei um conjunto da mesma série com arquivos PNG suficientes. Envie as imagens alinhadas abaixo.</p>' : ''}
  </div>`;
}
function midiaHTML(qual = 'pagina', estilo = '') {
  const m = midia();
  const mouse = qual === 'pagina' && estilo === 'follow-mouse';
  const parallax = qual === 'pagina' && estilo === 'parallax';
  const xray = qual === 'pagina' && estilo === 'xray';
  const uploadImagem = (rotulo, valor, dataset, selecionadaBanco) => {
    const previa = selecionadaBanco?.previa || valor;
    return `<div class="campo"><span class="ia-midia-rot">${rotulo}</span>
      <div class="ia-midia-linha">${previa ? `<span class="ia-midia-foto"><img src="${esc(previa)}" alt="${rotulo}"><button class="btn pequeno fantasma" type="button" data-tirar="${dataset}" aria-label="Tirar ${rotulo.toLowerCase()}">${ic('x')}</button></span>` : ''}
        ${selecionadaBanco ? `<small>Do banco: ${esc(selecionadaBanco.titulo)}</small>` : ''}
        <label class="btn pequeno">${ic('image')}${valor ? 'Trocar' : 'Enviar'}<input type="file" accept="image/png,image/jpeg,image/webp" data-midia="${dataset}" hidden></label></div></div>`;
  };
  return `<div class="ia-midia" data-midia-bloco>
      <div class="campo"><span class="ia-midia-rot">Logo <span class="fraco">(opcional)</span></span>
        <div class="ia-midia-linha">${m.logo ? `<img src="${m.logo}" alt="Seu logo" class="ia-midia-logo"><button class="btn pequeno fantasma" type="button" data-tirar="logo">Tirar</button>` : ''}
          <label class="btn pequeno">${ic('upload')}${m.logo ? 'Trocar' : 'Enviar logo'}<input type="file" accept="image/png,image/jpeg,image/webp" data-midia="logo" hidden></label></div>
        <small>Envie sua logo em PNG com fundo transparente.</small></div>
      <div class="campo"><span class="ia-midia-rot">Fotos para a criação <span class="fraco">(até 3, opcional)</span></span>
        <div class="ia-midia-linha">${(m.imagens || []).map((u, i) => `<span class="ia-midia-foto"><img src="${u}" alt="Foto ${i + 1}"><button class="btn pequeno fantasma" type="button" data-tirar="${i}" aria-label="Tirar a foto ${i + 1}">${ic('x')}</button></span>`).join('')}
          ${(m.imagens || []).length < 3 ? `<label class="btn pequeno">${ic('image')}Enviar foto<input type="file" accept="image/png,image/jpeg,image/webp" data-midia="foto" multiple hidden></label>` : ''}</div>
      </div>
      ${mouse ? `<div class="campo" data-midia-mouse><span class="ia-midia-rot">Vídeo para controlar com o mouse <span class="fraco">(opcional, é o efeito)</span></span>
        <div class="ia-midia-linha">${m.video ? `<video src="${m.video}" muted playsinline preload="metadata" style="max-width:180px"></video><button class="btn pequeno fantasma" type="button" data-tirar="video">Tirar</button>` : ''}
          <label class="btn pequeno">${ic('play')}${m.video ? 'Trocar vídeo' : 'Enviar vídeo'}<input type="file" accept="video/mp4,video/webm" data-midia="video" hidden></label></div>
        <small>MP4 ou WebM, até 2,5 MB. Sem vídeo, a página gera com a foto no herói. O pôster vem do primeiro quadro do vídeo enviado.</small></div>` : ''}
      ${parallax ? `<div class="campo inteiro" data-midia-parallax><span class="ia-midia-rot">Camadas da paisagem <span class="fraco">(opcional, conjunto alinhado)</span></span>
        ${pacotesBancoHTML('parallax')}
        ${uploadImagem('Fundo', m.parallax.fundo, 'parallax-fundo', m.parallaxBank?.fundo)}
        ${uploadImagem('Camada do meio', m.parallax.meio, 'parallax-meio', m.parallaxBank?.meio)}
        ${uploadImagem('Primeiro plano', m.parallax.frente, 'parallax-frente', m.parallaxBank?.frente)}
        <small>Use um conjunto do banco ou envie as três imagens. As camadas do meio e da frente precisam de transparência real.</small></div>` : ''}
      ${xray ? `<div class="campo inteiro" data-midia-xray><span class="ia-midia-rot">Imagens da lanterna <span class="fraco">(opcional, par alinhado)</span></span>
        ${pacotesBancoHTML('xray')}
        ${uploadImagem('Imagem base', m.xray.base, 'xray-base', m.xrayBank?.base)}
        ${uploadImagem('Imagem revelada', m.xray.revelacao, 'xray-revelacao', m.xrayBank?.revelacao)}
        <small>Use um conjunto do banco ou envie as duas imagens do mesmo objeto, com o mesmo recorte, tamanho e posição.</small></div>` : ''}
    </div>`;
}
function ligarMidia(form, aoMudar) {
  form.addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-midia]');
    if (!inp || !inp.files?.length) return;
    try {
      const m = midia();
      if (inp.dataset.midia === 'logo') m.logo = await lerArquivo(inp.files[0], 600, true);
      else if (inp.dataset.midia === 'parallax-fundo') {
        m.parallaxBank = null;
        const fundo = await lerArquivo(inp.files[0], 1350, false);
        await validarMesmoEnquadramento([fundo, m.parallax.meio, m.parallax.frente]);
        m.parallax = { ...m.parallax, fundo };
      }
      else if (inp.dataset.midia === 'parallax-meio') {
        m.parallaxBank = null;
        const meio = await lerArquivo(inp.files[0], 1350, true);
        await validarCamadaTransparente(meio);
        await validarMesmoEnquadramento([m.parallax.fundo, meio, m.parallax.frente]);
        m.parallax = { ...m.parallax, meio };
      }
      else if (inp.dataset.midia === 'parallax-frente') {
        m.parallaxBank = null;
        const frente = await lerArquivo(inp.files[0], 1350, true);
        await validarCamadaTransparente(frente);
        await validarMesmoEnquadramento([m.parallax.fundo, m.parallax.meio, frente]);
        m.parallax = { ...m.parallax, frente };
      }
      else if (inp.dataset.midia === 'xray-base') {
        m.xrayBank = null;
        const base = await lerArquivo(inp.files[0], 1350, false);
        await validarMesmoEnquadramento([base, m.xray.revelacao]);
        m.xray = { ...m.xray, base };
      }
      else if (inp.dataset.midia === 'xray-revelacao') {
        m.xrayBank = null;
        const revelacao = await lerArquivo(inp.files[0], 1350, false);
        await validarMesmoEnquadramento([m.xray.base, revelacao]);
        m.xray = { ...m.xray, revelacao };
      }
      else if (inp.dataset.midia === 'video') {
        if (!/^video\/(mp4|webm)$/i.test(inp.files[0].type)) throw new Error('Use um vídeo MP4 ou WebM.');
        if (inp.files[0].size > 2.5 * 1024 * 1024) throw new Error('Use um vídeo de até 2,5 MB.');
        const video = await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(new Error('Não deu para ler este vídeo.')); r.readAsDataURL(inp.files[0]); });
        const poster = await posterDoVideo(inp.files[0]);
        m.video = video;
        m.poster = poster;
      }
      else {
        const arquivos = Array.from(inp.files);
        const restantes = 3 - (m.imagens || []).length;
        if (arquivos.length > restantes) throw new Error(`Você pode usar até 3 fotos. Ainda há espaço para ${restantes}.`);
        const lidas = await Promise.all(arquivos.map((arquivo) => lerArquivo(arquivo, 1350, false)));
        m.imagens = [...(m.imagens || []), ...lidas];
      }
    } catch (erro) { toast(esc(erro.message), 'info'); }
    form.querySelector('[data-midia-bloco]').outerHTML = midiaHTML(form.dataset.gerador, form.elements.estilo?.value); aoMudar?.();
  });
  form.addEventListener('click', async (e) => {
    const buscar = e.target.closest('[data-buscar-banco]');
    if (buscar) {
      const estilo = buscar.dataset.buscarBanco;
      const termo = String(form.elements.briefing?.value || '').trim();
      if (termo.length < 3) {
        form.elements.briefing?.focus();
        toast('Descreva no briefing as imagens que o conjunto deve mostrar.', 'info');
        return;
      }
      buscar.disabled = true;
      try {
        const resultado = await chamar({ acao: 'lp-assets', briefing: { estilo, termo } });
        if (!resultado?.ok) throw new Error(resultado?.erro || 'Não foi possível buscar esse conjunto no banco.');
        const m = midia();
        m.bankResults[estilo] = Array.isArray(resultado.pacotes) ? resultado.pacotes : [];
        m.bankErrors[estilo] = null;
      } catch (erro) {
        const m = midia();
        m.bankResults[estilo] = null;
        m.bankErrors[estilo] = erro.message || 'Não foi possível buscar esse conjunto no banco.';
      }
      form.querySelector('[data-midia-bloco]').outerHTML = midiaHTML(form.dataset.gerador, form.elements.estilo?.value);
      aoMudar?.();
      return;
    }
    const usarBanco = e.target.closest('[data-usar-banco]');
    if (usarBanco) {
      const estilo = usarBanco.dataset.bancoEstilo;
      const indice = Number(usarBanco.dataset.usarBanco);
      const pacote = midia().bankResults[estilo]?.[indice];
      const card = usarBanco.closest('[data-banco-pacote]');
      const campos = estilo === 'parallax' ? ['fundo', 'meio', 'frente'] : ['base', 'revelacao'];
      const ids = campos.map((campo) => Number(card.querySelector(`[data-banco-campo="${campo}"]`)?.value || 0));
      if (!pacote || ids.some((id) => !Number.isSafeInteger(id) || id < 1) || new Set(ids).size !== ids.length) {
        toast('Escolha uma imagem diferente para cada parte do efeito.', 'info');
        return;
      }
      const selecionados = Object.fromEntries(campos.map((campo, i) => {
        const item = pacote.itens.find((candidato) => Number(candidato.id) === ids[i]);
        return [campo, item];
      }));
      if (Object.values(selecionados).some((item) => !item)) {
        toast('Escolha imagens deste mesmo conjunto.', 'info');
        return;
      }
      const m = midia();
      if (estilo === 'parallax') {
        m.parallax = { fundo: null, meio: null, frente: null };
        m.parallaxBank = selecionados;
      } else {
        m.xray = { base: null, revelacao: null };
        m.xrayBank = selecionados;
      }
      form.querySelector('[data-midia-bloco]').outerHTML = midiaHTML(form.dataset.gerador, form.elements.estilo?.value);
      aoMudar?.();
      return;
    }
    const t = e.target.closest('[data-tirar]');
    if (!t) return;
    const m = midia();
    if (t.dataset.tirar === 'logo') m.logo = null;
    else if (t.dataset.tirar === 'video') { m.video = null; m.poster = null; }
    else if (t.dataset.tirar === 'poster') m.poster = null;
    else if (t.dataset.tirar === 'parallax-fundo') { m.parallax.fundo = null; m.parallaxBank = null; }
    else if (t.dataset.tirar === 'parallax-meio') { m.parallax.meio = null; m.parallaxBank = null; }
    else if (t.dataset.tirar === 'parallax-frente') { m.parallax.frente = null; m.parallaxBank = null; }
    else if (t.dataset.tirar === 'xray-base') { m.xray.base = null; m.xrayBank = null; }
    else if (t.dataset.tirar === 'xray-revelacao') { m.xray.revelacao = null; m.xrayBank = null; }
    else m.imagens.splice(Number(t.dataset.tirar), 1);
    form.querySelector('[data-midia-bloco]').outerHTML = midiaHTML(form.dataset.gerador, form.elements.estilo?.value); aoMudar?.();
  });
}
function parsePaleta(v) {
  if (typeof v === 'string') { try { return JSON.parse(v); } catch { return {}; } }
  return v && typeof v === 'object' ? v : {};
}
function atualizarPaleta(form, preset, valores = {}) {
  const bloco = form.querySelector('[data-paleta-bloco]');
  const mapa = bloco.querySelector('.ia-paleta-mapa');
  const salvo = form.elements.paleta;
  const cores = CORES_PALETA[form.dataset.gerador] || CORES_PALETA.pagina;
  const autoPreset = form.dataset.gerador === 'pagina' ? 'estilo' : 'ia';
  const grade = gradePilotoDe(form);
  const atual = Object.fromEntries(cores.map(([k]) => [k, /^#[0-9a-f]{6}$/i.test(String(valores[k] || '')) ? valores[k] : PALETAS_UI.marca[k]]));
  // Tom da grade não é opção do seletor antigo: ele mostra "Personalizada"
  // e o preset de verdade fica no campo escondido, como sempre.
  bloco.querySelector('[data-paleta-preset]').value = preset.startsWith('tom-') ? 'personalizada' : preset;
  mapa.hidden = preset === autoPreset || (grade && preset === grade.presetPadrao);
  for (const [k] of cores) bloco.querySelector(`[data-paleta-cor="${k}"]`).value = atual[k];
  salvo.value = JSON.stringify(preset === autoPreset ? { preset } : { preset, ...atual });
  // Trava de contraste do piloto: avisa na hora se o ajuste fino deixou o
  // texto ou o destaque ilegível sobre o fundo (o servidor também ajusta
  // motion e carrossel; no cardápio o fundo é o preto do quadro-negro).
  let aviso = '';
  if (grade && preset !== autoPreset && preset !== grade.presetPadrao) {
    const fundo = grade.id === 'cardapio' ? '#000000' : atual.fundo;
    const texto = grade.id === 'cardapio' ? atual.principal : atual.texto;
    if (contrasteHex(texto, fundo) < 4.5 || contrasteHex(atual.destaque, fundo) < 3) aviso = ' Contraste baixo nessa combinação: pode ficar difícil de ler.';
  }
  bloco.querySelector('[data-paleta-ajuda]').textContent = (preset === autoPreset
    ? (autoPreset === 'estilo' ? 'Cada estilo aplica sua própria paleta.' : 'A IA escolhe uma paleta legível para o conteúdo.')
    : grade && preset === grade.presetPadrao ? 'Cores padrão do estilo. Toque num tom para trocar.'
    : 'Toque em qualquer cor para ajustar o mapa.') + aviso;
  pintarGrade(form);
}

// Grade piloto: padrão em amostras nomeadas, tons clicáveis, mini-prévia
// que repinta com a escolha e botão de volta ao padrão. Fora dos 3
// contextos do piloto, o bloco some e o campo antigo aparece como era.
function pintarGrade(form) {
  const caixa = form.querySelector('[data-grade-piloto]');
  if (!caixa) return;
  const grade = gradePilotoDe(form);
  const seletor = form.querySelector('[data-paleta-preset]');
  if (!grade) { caixa.innerHTML = ''; caixa.hidden = true; if (seletor) seletor.hidden = false; return; }
  caixa.hidden = false;
  if (seletor) seletor.hidden = true;
  const cores = CORES_PALETA[form.dataset.gerador] || CORES_PALETA.pagina;
  const salva = parsePaleta(form.elements.paleta.value);
  const padraoAtivo = salva.preset === grade.presetPadrao || salva.preset === 'ia' || salva.preset === 'estilo';
  const valores = Object.fromEntries(cores.map(([k]) => [k, /^#[0-9a-f]{6}$/i.test(String(salva[k] || '')) && !padraoAtivo ? salva[k] : grade.padrao[k]]));
  const previa = grade.previa(valores);
  const amostra = (cor, nome) => `<span class="ia-grade-amostra"><i style="background:${esc(cor)}"></i><span>${esc(nome)}<small>${esc(cor)}</small></span></span>`;
  const faixa = (mapa) => cores.map(([k]) => `<i style="background:${esc(mapa[k])}"></i>`).join('');
  caixa.innerHTML = `<div class="ia-grade">
      <div class="ia-grade-cab"><b>Cores do estilo · ${esc(grade.nome)}</b>
        <button type="button" class="ia-grade-voltar" data-grade-padrao${padraoAtivo ? ' disabled' : ''}>Voltar ao padrão</button></div>
      <div class="ia-grade-previa" style="background:${esc(previa.fundo)};color:${esc(previa.texto)}" aria-hidden="true">
        <span class="ia-grade-previa-titulo">Aa</span>
        <span class="ia-grade-previa-linha" style="background:${esc(previa.suave)}"></span>
        <span class="ia-grade-previa-pilula" style="background:${esc(previa.destaque)}"></span>
      </div>
      <div class="ia-grade-padrao" aria-label="Grade padrão do estilo">${cores.map(([k, nome]) => amostra(grade.padrao[k], nome)).join('')}</div>
      <div class="ia-grade-tons" role="group" aria-label="Tons do estilo">
        <button type="button" class="ia-grade-tom${padraoAtivo ? ' ativo' : ''}" data-grade-padrao aria-pressed="${padraoAtivo}"><span class="ia-grade-faixa">${faixa(grade.padrao)}</span>Padrão do estilo</button>
        ${grade.tons.map((tom) => {
          const ativo = salva.preset === `tom-${grade.id}-${tom.id}` && cores.every(([k]) => String(salva[k] || '').toLowerCase() === tom.cores[k]);
          return `<button type="button" class="ia-grade-tom${ativo ? ' ativo' : ''}" data-grade-tom="${esc(tom.id)}" aria-pressed="${ativo}"><span class="ia-grade-faixa">${faixa(tom.cores)}</span>${esc(tom.nome)}</button>`;
        }).join('')}
      </div>
    </div>`;
}

function sincronizarGrade(form) {
  const grade = gradePilotoDe(form);
  const salva = parsePaleta(form.elements.paleta.value);
  const preset = String(salva.preset || '');
  if (grade) {
    const tomDaGrade = preset.startsWith(`tom-${grade.id}-`);
    if (preset === 'ia' || preset === 'estilo' || (preset.startsWith('tom-') && !tomDaGrade)) {
      atualizarPaleta(form, grade.presetPadrao, PALETAS_UI[grade.presetPadrao] || {});
      return;
    }
    atualizarPaleta(form, preset || grade.presetPadrao, salva);
  } else {
    if (preset.startsWith('tom-')) atualizarPaleta(form, form.dataset.gerador === 'pagina' ? 'estilo' : 'ia', {});
    else pintarGrade(form);
  }
}
async function gerador(qual) {
  if (C.visitante()) return { titulo: 'Criar com IA', classe: 'estreito ia-tela', html: `${voltarSimples('#/ia')}${portaVisitante()}` };
  await prepararMidia();
  const G = GER[qual];
  const salvoOriginal = C.lembrado(`${G.chave}-briefing`) || {};
  const salvo = migrarBriefing(qual, salvoOriginal.briefing ? salvoOriginal : { ...(C.lembrado('ia-negocio') || {}), ...salvoOriginal });
  const ultimo = C.lembrado(`${G.chave}-resultado`);
  const tipoSalvo = qual === 'pagina' ? tipoDoEstiloUI(estiloAntigoLP(salvo.estilo)) : null;
  const configTipo = tipoSalvo ? FORMATOS_POR_TIPO[tipoSalvo] : null;
  const campo = (f) => {
    if (qual === 'pagina' && f.id === 'briefing') f = { ...f, rotulo: configTipo.rotuloBriefing, ex: configTipo.exemploBriefing, max: configTipo.maxBriefing };
    if (qual === 'pagina' && f.id === 'estilo') f = { ...f, rotulo: configTipo.rotuloEstilo, grupos: configTipo.grupos };
    const salvoCampo = f.id === 'estilo' ? estiloAntigoLP(salvo[f.id]) : salvo[f.id];
    const v = esc(salvoCampo || '');
    if (f.escolha || f.grupos || f.opcoes) {
      const opcoes = f.opcoes ? f.opcoes.map((o) => [o, o]) : f.escolha;
      const grupos = f.grupos || [{ nome: '', opcoes }];
      const atual = salvoCampo || grupos[0].opcoes[0][0];
      const existe = grupos.some((g) => g.opcoes.some(([val]) => val === atual));
      const select = grupos.map((g) => `${g.nome ? `<optgroup label="${esc(g.nome)}">` : ''}${g.opcoes.map(([val, rot]) => {
        const bloqueado = f.id === 'estilo' && ESTILOS_PRO_LP.has(val) && !C.pro();
        return `<option value="${esc(val)}"${val === atual ? ' selected' : ''}${bloqueado ? ' disabled' : ''}>${esc(rot)}</option>`;
      }).join('')}${g.nome ? '</optgroup>' : ''}`).join('');
      const desconhecida = f.id === 'estilo' && !existe ? `<option value="${esc(atual)}" selected disabled>Estilo salvo não reconhecido: ${esc(atual)}</option>` : '';
      return `<div class="campo"><label for="b-${f.id}">${esc(f.rotulo)}</label><select id="b-${f.id}" name="${f.id}">${desconhecida}${select}</select>${f.id === 'estilo' ? `<small class="fraco" data-estilo-ajuda>${esc(ESTILOS_LP_UI[atual] || '')}</small>` : ''}</div>`;
    }
    if (f.tipo === 'paleta') {
      const salvaPaleta = parsePaleta(salvo[f.id]);
      const autoPreset = qual === 'pagina' ? 'estilo' : 'ia';
      const preset = [autoPreset, ...Object.keys(PALETAS_UI), 'personalizada'].includes(salvaPaleta.preset) || /^tom-(cardapio|bento|motion)-/.test(String(salvaPaleta.preset || '')) ? salvaPaleta.preset : f.padrao;
      const base = PALETAS_UI[preset] || PALETAS_UI.marca;
      const cores = CORES_PALETA[qual] || CORES_PALETA.pagina;
      const valores = Object.fromEntries(cores.map(([k]) => [k, /^#[0-9a-f]{6}$/i.test(String(salvaPaleta[k] || '')) ? salvaPaleta[k] : base[k]]));
      const automatico = preset === autoPreset;
      const salva = automatico ? { preset } : { preset, ...valores };
      return `<div class="campo${qual === 'pagina' ? '' : ' inteiro'}"><label for="paleta-preset-${qual}">${esc(f.rotulo)}</label>
        <div class="ia-paleta" data-paleta-bloco>
          <div data-grade-piloto hidden></div>
          <select id="paleta-preset-${qual}" data-paleta-preset aria-label="Conjunto de cores">
            <option value="${autoPreset}"${automatico ? ' selected' : ''}>${qual === 'pagina' ? 'Usar as cores do estilo' : 'Deixar a IA escolher'}</option>
            ${Object.entries(PALETAS_UI).map(([k, p]) => `<option value="${k}"${preset === k ? ' selected' : ''}>${esc(p.nome)}</option>`).join('')}
            <option value="personalizada"${preset === 'personalizada' || preset.startsWith('tom-') ? ' selected' : ''}>Personalizada</option>
          </select>
          <div class="ia-paleta-mapa"${automatico ? ' hidden' : ''}>${cores.map(([k, nome]) => `<label><span>${nome}</span><input type="color" value="${valores[k]}" data-paleta-cor="${k}" aria-label="${nome}"></label>`).join('')}</div>
          <input type="hidden" name="paleta" value="${esc(JSON.stringify(salva))}">
          <small class="fraco" data-paleta-ajuda>${automatico ? (qual === 'pagina' ? 'Cada estilo aplica sua própria paleta.' : 'A IA escolhe uma paleta legível para o conteúdo.') : 'Toque em qualquer cor para ajustar o mapa.'}</small>
        </div></div>`;
    }
    const rotuloAcessivel = `${f.rotulo}${f.opcional ? ' (opcional)' : ''}`;
    const placeholder = `${rotuloAcessivel} · ${f.ex || ''}`;
    if (f.tipo === 'area') return `<div class="campo${f.inteiro ? ' inteiro' : ''}"><label class="sr" for="b-${f.id}"${f.id === 'briefing' ? ' data-briefing-rotulo' : ''}>${esc(rotuloAcessivel)}</label><textarea class="frases" id="b-${f.id}" name="${f.id}" maxlength="${f.max}" rows="4" placeholder="${esc(placeholder)}" ${f.opcional ? '' : 'required'}>${v}</textarea></div>`;
    if (f.tipo === 'numero') return `<div class="campo"><label for="b-${f.id}">${esc(f.rotulo)}</label><input type="number" id="b-${f.id}" name="${f.id}" min="${f.min}" max="${f.max}" step="1" inputmode="numeric" value="${v || f.exemplo}" placeholder="${esc(f.ex)}" required>${f.ajuda ? `<small class="fraco">${esc(f.ajuda)}</small>` : ''}</div>`;
    const entrada = `<input type="text" id="b-${f.id}" name="${f.id}" maxlength="${f.max}" value="${v}" placeholder="${esc(placeholder)}" aria-label="${esc(rotuloAcessivel)}" ${f.opcional ? '' : 'required'} ${f.tipo === 'tel' ? 'inputmode="tel" autocomplete="tel"' : ''}>`;
    return `<div class="campo${f.inteiro ? ' inteiro' : ''}"><label class="sr" for="b-${f.id}">${esc(rotuloAcessivel)}</label>${entrada}</div>`;
  };
  return {
    titulo: configTipo ? configTipo.titulo : G.titulo,
    classe: 'estreito ia-tela',
    html: `${voltarSimples('#/ia')}
      <header class="cab"><h1 data-gerador-titulo>${esc(configTipo ? configTipo.titulo : G.titulo)}</h1><p data-gerador-sub>${esc(configTipo ? configTipo.sub : G.sub)}</p>${qual === 'pagina' ? bibliotecaFormatosHTML(tipoSalvo) : ''}${qual === 'pagina' && C.admin() ? `<p class="fraco" data-clone-link${tipoSalvo === 'landing-page' ? '' : ' hidden'}>Já tem um site pronto? <a href="#/ia/clonar-site">Clone ele aqui</a>.</p>` : ''}</header>
      <form class="card pad ia-briefing" data-gerador="${qual}"${tipoSalvo ? ` data-tipo-formato="${tipoSalvo}"` : ''} novalidate>
        <div class="ia-campos">${G.campos.map(campo).join('')}</div>
        ${qual === 'pagina' ? '<aside class="ia-midia-dica" data-estilo-dica hidden></aside>' : ''}
        ${G.midia ? midiaHTML(qual, qual === 'pagina' ? estiloAntigoLP(salvo.estilo) : salvo.estilo || 'apple') : ''}
        <p class="fraco ia-restantes" data-restantes aria-live="polite"></p>
        <div class="acoes"><button class="btn acao" type="submit">${ic('sparkles')}<span data-gerador-botao>${esc(configTipo ? configTipo.botao : G.botao)}</span></button></div>
      </form>
      <div class="ia-resultado" aria-live="polite">${ultimo ? resultado(qual, ultimo) : ''}</div>
      ${qual === 'carrossel' ? '<div class="ia-manha" data-manha></div>' : ''}`,
    montar: (el, sinal) => montarGerador(el, qual, sinal),
  };
}

const resultado = (qual, r) => (qual === 'pagina' ? resultadoLP(r) : qual === 'motion' ? resultadoMotion(r) : qual === 'carrossel' ? resultadoCarrossel(r) : resultadoPosts(r));

function montarClonador(el, ultimo, sinal) {
  const form = el.querySelector('[data-clonador]');
  const saida = el.querySelector('.ia-resultado');
  let atual = ultimo;
  if (atual) ligarResultado(saida, 'pagina', atual);
  ligarMidia(form, () => { if (atual) { saida.innerHTML = resultadoLP(atual); ligarResultado(saida, 'pagina', atual); } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = form.elements.url.value.trim();
    const briefing = form.elements.briefing.value.trim();
    let ref;
    try { ref = new URL(url); } catch { ref = null; }
    if (!ref || ref.protocol !== 'https:' || !ref.hostname) {
      form.elements.url.focus(); toast('Use o endereço completo do site, começando com https://.', 'info'); return;
    }
    if (briefing.length < 2) { form.elements.briefing.focus(); toast('Conte o que o seu projeto oferece e os dados reais da página.', 'info'); return; }
    const dados = {
      url, briefing, idioma: form.elements.idioma.value,
      whatsapp: form.elements.whatsapp.value.trim(), instagram: form.elements.instagram.value.trim(),
      fotos_usuario: midia().imagens || [],
    };
    const bt = form.querySelector('[type=submit]'); bt.disabled = true;
    saida.innerHTML = '<div class="card pad ia-gerando"><canvas class="ia-esfera" aria-hidden="true"></canvas><p><b>Lendo a referência e montando o site…</b></p><p class="fraco">Pode levar até 60 segundos. Não feche esta tela.</p></div>';
    const core = esfera(saida.querySelector('.ia-esfera'), sinal); core.estado('pensando');
    saida.scrollIntoView({ block: 'start', behavior: 'smooth' });
    try {
      const r = await chamar({ acao: 'clone-site', briefing: dados });
      core.parar();
      if (r.ok) {
        atual = { ...r, clone: true };
        try {
          if (midia().logo || atual.imagens?.some((im) => im.minha)) C.lembrar('ia-clone-resultado', null);
          else C.lembrar('ia-clone-resultado', atual);
        } catch { /* sem espaço no navegador: fica só nesta tela */ }
        saida.innerHTML = resultadoLP(atual); ligarResultado(saida, 'pagina', atual);
        saida.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else if (r.motivo === 'limite') {
        saida.innerHTML = limiteHTML(r.uso, 'pagina'); semLimite('pagina');
      } else saida.innerHTML = erroGerador(r.erro || 'Não deu certo agora.');
    } catch (erro) {
      core.parar(); saida.innerHTML = erroGerador(erro.message);
    } finally { bt.disabled = false; }
  });
  saida.addEventListener('click', (e) => { if (e.target.closest('.erro-ia [data-tentar]')) form.requestSubmit(); });
}

function montarGerador(el, qual, sinal) {
  // Criações restantes visíveis antes de gerar (uso do servidor, com fallback declarado).
  usoHoje().then((uso) => {
    const alvo = el.querySelector('[data-restantes]');
    if (!alvo || !uso) return;
    if (qual === 'posts') {
      const rest = uso.restantes_posts ?? Math.max(0, (uso.lim_posts || 0) - (uso.posts || 0));
      alvo.innerHTML = `${ic('flame', 'p')} Posts hoje: restam <b>${rest}</b> de ${uso.lim_posts} gerações${uso.pro ? '' : ' · liberado no grátis, até 8 por dia'}.`;
    } else {
      const rest = uso.restantes_criacoes ?? Math.max(0, (uso.lim_geracoes || 0) - (uso.geracoes || 0));
      alvo.innerHTML = `${ic('sparkles', 'p')} Hoje restam <b>${rest}</b> ${rest === 1 ? 'criação' : 'criações'} com IA${uso.bonus ? ` (com +${uso.bonus} de bônus)` : ''}${uso.pro ? '' : ' · no Pro são 30 por dia'}.`;
    }
  }).catch((erro) => console.warn('Não deu para ler as criações restantes.', erro));
  const G = GER[qual];
  const form = el.querySelector('[data-gerador]');
  const saida = el.querySelector('.ia-resultado');
  if (qual === 'pagina') atualizarDicaMidiaLP(form, form.elements.estilo?.value);
  // Abas da biblioteca por tipo: trocam formato, briefing e textos da tela
  // sem perder o que já foi digitado nos campos.
  if (qual === 'pagina') {
    el.addEventListener('click', (e) => {
      const aba = e.target.closest('[data-tipo-formato]');
      if (!aba || aba.dataset.tipoFormato === form.dataset.tipoFormato) return;
      const tipo = aba.dataset.tipoFormato;
      const config = FORMATOS_POR_TIPO[tipo];
      form.dataset.tipoFormato = tipo;
      el.querySelectorAll('[data-tipo-formato]').forEach((b) => {
        const ativo = b.dataset.tipoFormato === tipo;
        b.classList.toggle('ativo', ativo);
        b.setAttribute('aria-pressed', String(ativo));
      });
      const titulo = el.querySelector('[data-gerador-titulo]');
      if (titulo) titulo.textContent = config.titulo;
      const sub = el.querySelector('[data-gerador-sub]');
      if (sub) sub.textContent = config.sub;
      const clone = el.querySelector('[data-clone-link]');
      if (clone) clone.hidden = tipo !== 'landing-page';
      const botao = form.querySelector('[data-gerador-botao]');
      if (botao) botao.textContent = config.botao;
      const briefing = form.elements.briefing;
      briefing.maxLength = config.maxBriefing;
      briefing.placeholder = `${config.rotuloBriefing} · ${config.exemploBriefing}`;
      const rotulo = form.querySelector('[data-briefing-rotulo]');
      if (rotulo) rotulo.textContent = config.rotuloBriefing;
      const select = form.elements.estilo;
      const rotuloEstilo = form.querySelector('label[for="b-estilo"]');
      if (rotuloEstilo) rotuloEstilo.textContent = config.rotuloEstilo;
      select.innerHTML = config.grupos.map((g) => `${g.nome ? `<optgroup label="${esc(g.nome)}">` : ''}${g.opcoes.map(([val, rot]) => {
        const bloqueado = ESTILOS_PRO_LP.has(val) && !C.pro();
        return `<option value="${esc(val)}"${val === config.padrao ? ' selected' : ''}${bloqueado ? ' disabled' : ''}>${esc(rot)}</option>`;
      }).join('')}${g.nome ? '</optgroup>' : ''}`).join('');
      const lembrado = (form.dataset.estilosPorTipo ? JSON.parse(form.dataset.estilosPorTipo) : {})[tipo];
      const estiloTipo = config.grupos.some((g) => g.opcoes.some(([val]) => val === lembrado)) ? lembrado : config.padrao;
      select.value = estiloTipo;
      const ajuda = form.querySelector('[data-estilo-ajuda]');
      if (ajuda) ajuda.textContent = ESTILOS_LP_UI[estiloTipo] || '';
      atualizarDicaMidiaLP(form, estiloTipo);
      const midiaBloco = form.querySelector('[data-midia-bloco]');
      if (midiaBloco) midiaBloco.outerHTML = midiaHTML(qual, estiloTipo);
      sincronizarGrade(form);
    }, { signal: sinal });
  }
  let atual = C.lembrado(`${G.chave}-resultado`);
  if (atual) ligarResultado(saida, qual, atual);
  // Grade piloto: pinta ao abrir e sincroniza o mapa de ajuste fino com o
  // padrão do estilo (sem trocar o que já estava salvo no briefing).
  sincronizarGrade(form);
  form.addEventListener('click', (e) => {
    const grade = gradePilotoDe(form);
    if (!grade) return;
    if (e.target.closest('[data-grade-padrao]')) {
      atualizarPaleta(form, grade.presetPadrao, PALETAS_UI[grade.presetPadrao] || {});
      return;
    }
    const botaoTom = e.target.closest('[data-grade-tom]');
    const tom = botaoTom && grade.tons.find((t) => t.id === botaoTom.dataset.gradeTom);
    if (tom) atualizarPaleta(form, `tom-${grade.id}-${tom.id}`, tom.cores);
  });
  form.addEventListener('input', (e) => {
    const color = e.target.closest('[data-paleta-cor]');
    if (!color) return;
    const atual = parsePaleta(form.elements.paleta.value);
    // Ajuste fino depois de um tom mantém o preset do tom: é ele que diz
    // ao desenho (bento) que a paleta escolhida deve repintar o estilo.
    const preset = String(atual.preset || '').startsWith('tom-') ? atual.preset : 'personalizada';
    atualizarPaleta(form, preset, { ...atual, [color.dataset.paletaCor]: color.value });
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'estilo') {
      if (qual === 'pagina') {
        const mapa = form.dataset.estilosPorTipo ? JSON.parse(form.dataset.estilosPorTipo) : {};
        mapa[form.dataset.tipoFormato || 'landing-page'] = e.target.value;
        form.dataset.estilosPorTipo = JSON.stringify(mapa);
      }
      const ajuda = form.querySelector('[data-estilo-ajuda]');
      if (ajuda) ajuda.textContent = ESTILOS_LP_UI[e.target.value] || '';
      atualizarDicaMidiaLP(form, e.target.value);
      const midiaBloco = form.querySelector('[data-midia-bloco]');
      if (midiaBloco) midiaBloco.outerHTML = midiaHTML(qual, e.target.value);
      sincronizarGrade(form);
    }
    if (e.target.name === 'estilo_visual') sincronizarGrade(form);
    const preset = e.target.closest('[data-paleta-preset]');
    if (preset) {
      const atual = parsePaleta(form.elements.paleta.value);
      atualizarPaleta(form, preset.value, PALETAS_UI[preset.value] || atual);
    }
  });
  if (G.midia) ligarMidia(form, () => { if (atual) { saida.innerHTML = resultado(qual, atual); ligarResultado(saida, qual, atual); } });
  if (qual === 'carrossel') manha(el, form);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const briefing = Object.fromEntries(G.campos.map((f) => [f.id, f.tipo === 'paleta' ? parsePaleta(form.elements[f.id].value) : form.elements[f.id].value.trim()]));
    const numeroInvalido = G.campos.find((f) => f.tipo === 'numero' && (
      !Number.isFinite(Number(briefing[f.id]))
      || !Number.isInteger(Number(briefing[f.id]))
      || Number(briefing[f.id]) < f.min
      || Number(briefing[f.id]) > f.max
    ));
    if (numeroInvalido) {
      form.elements[numeroInvalido.id].focus();
      toast(`Escolha um número de ${numeroInvalido.min} a ${numeroInvalido.max}.`, 'info');
      return;
    }
    if (qual === 'motion') {
      const linhas = briefing.frases.split(/\r?\n/).map((f) => f.trim()).filter(Boolean);
      if (linhas.length > 5 || linhas.some((f) => f.length < 2 || f.length > 80)) {
        form.elements.frases.focus();
        toast('Use até 5 frases exatas, com 2 a 80 caracteres cada. Deixe vazio para a IA escrever.', 'info');
        return;
      }
    }
    if (qual === 'pagina' && ESTILOS_PRO_LP.has(briefing.estilo) && !C.pro()) {
      toast('Este estilo é exclusivo do Pro.', 'info');
      form.elements.estilo.focus();
      return;
    }
    if (qual === 'pagina') {
      const config = FORMATOS_POR_TIPO[form.dataset.tipoFormato || 'landing-page'];
      if (briefing.briefing.length > config.maxBriefing) {
        form.elements.briefing.focus();
        toast(`O briefing deste formato aceita até ${config.maxBriefing} caracteres. Corte um pouco para nada se perder.`, 'info');
        return;
      }
    }
    const falta = G.campos.find((f) => f.tipo !== 'paleta' && f.tipo !== 'numero' && !f.opcional && briefing[f.id].length < 2);
    if (falta) {
      form.elements[falta.id].focus(); toast(`Preencha "${esc(falta.rotulo)}".`, 'info'); return;
    }
    // Formato Pro sem a mídia alinhada não trava mais: o servidor deriva o
    // efeito da foto enviada (ou do banco) e registra a degradação. Mídia
    // parcial avisa aqui, antes de gerar, e de novo no resultado.
    if (qual === 'pagina') {
      const mAviso = midia();
      const parcial = (briefing.estilo === 'xray' && !mAviso.xrayBank && Boolean(mAviso.xray.base) !== Boolean(mAviso.xray.revelacao))
        || (briefing.estilo === 'parallax' && !mAviso.parallaxBank
          && [mAviso.parallax.fundo, mAviso.parallax.meio, mAviso.parallax.frente].filter(Boolean).length % 3 !== 0);
      if (parcial) toast('Mídia do efeito incompleta: a página gera mesmo assim, com o efeito nascendo da sua foto. Complete o conjunto para o efeito cheio.', 'info');
    }
    if (qual === 'pagina') briefing.tipo_formato = form.dataset.tipoFormato || tipoDoEstiloUI(briefing.estilo);
    C.lembrar(`${G.chave}-briefing`, briefing);
    const m = midia();
    briefing.fotos_usuario = m.imagens || [];
    if (qual === 'pagina') {
      briefing.video_usuario = briefing.estilo === 'follow-mouse' ? m.video || null : null;
      briefing.poster_usuario = briefing.estilo === 'follow-mouse' ? m.poster || null : null;
      briefing.parallax_usuario = briefing.estilo === 'parallax' && !m.parallaxBank ? m.parallax || null : null;
      briefing.parallax_banco = briefing.estilo === 'parallax' && m.parallaxBank
        ? Object.fromEntries(Object.entries(m.parallaxBank).map(([campo, item]) => [campo, item.id]))
        : null;
      briefing.xray_usuario = briefing.estilo === 'xray' && !m.xrayBank ? m.xray || null : null;
      briefing.xray_banco = briefing.estilo === 'xray' && m.xrayBank
        ? Object.fromEntries(Object.entries(m.xrayBank).map(([campo, item]) => [campo, item.id]))
        : null;
      const tamanhoMidia = [
        ...briefing.fotos_usuario,
        briefing.video_usuario,
        briefing.poster_usuario,
        ...Object.values(briefing.parallax_usuario || {}),
        ...Object.values(briefing.xray_usuario || {}),
      ].reduce((total, item) => total + (typeof item === 'string' ? item.length : 0), 0);
      if (tamanhoMidia > 6 * 1024 * 1024) {
        toast('Os arquivos passam de 6 MB juntos. Reduza ou remova algum antes de criar a página.', 'info');
        return;
      }
    }
    const bt = form.querySelector('[type=submit]'); bt.disabled = true;
    // Fase 4 (item 12): só a página mostra o passo atual de verdade. O
    // servidor grava o passo em ia_progresso_v3 e o app consulta a tabela
    // enquanto espera a resposta (o invoke devolve uma resposta só, então
    // não dá para o servidor avisar pela mesma chamada). Os outros geradores
    // continuam com o texto fixo de antes. Sem a tabela aplicada, ou sem
    // randomUUID, a consulta falha em silêncio e fica o texto fixo.
    const esperando = qual === 'pagina' ? (FORMATOS_POR_TIPO[form.dataset.tipoFormato]?.esperando || G.esperando) : G.esperando;
    const mostraProgresso = qual === 'pagina' && typeof crypto?.randomUUID === 'function';
    const progressoId = mostraProgresso ? crypto.randomUUID() : null;
    saida.innerHTML = mostraProgresso
      ? `<div class="card pad ia-gerando"><canvas class="ia-esfera" aria-hidden="true"></canvas><p><b data-progresso-etapa>${esc(esperando)}</b></p><p class="fraco" data-progresso-passo>Começando…</p><p class="fraco">${esc(G.leva || 'Leva de 15 a 60 segundos.')}${qual === 'pagina' ? '' : ' Não feche esta tela.'}</p></div>`
      : `<div class="card pad ia-gerando"><canvas class="ia-esfera" aria-hidden="true"></canvas><p><b>${esc(esperando)}</b></p><p class="fraco">${esc(G.leva || 'Leva de 15 a 60 segundos.')}${qual === 'pagina' ? '' : ' Não feche esta tela.'}</p></div>`;
    const core = esfera(saida.querySelector('.ia-esfera'), sinal); core.estado('pensando');
    saida.scrollIntoView({ block: 'start', behavior: 'smooth' });
    let vigiaProgresso = null;
    if (progressoId) {
      const inicio = Date.now();
      let progressoAvisado = false;
      const consultarProgresso = async () => {
        try {
          const { data, error } = await sb.from('ia_progresso_v3').select('etapa').eq('id', progressoId).maybeSingle();
          if (error) throw error;
          const etapa = data?.etapa;
          if (!ETAPAS_LP[etapa]) return;
          const etapaEl = saida.querySelector('[data-progresso-etapa]');
          if (!etapaEl) return;
          etapaEl.textContent = ETAPAS_LP[etapa];
          const passoEl = saida.querySelector('[data-progresso-passo]');
          if (passoEl) passoEl.textContent = `Etapa ${ORDEM_ETAPAS_LP.indexOf(etapa) + 1} de ${ORDEM_ETAPAS_LP.length} · ${Math.round((Date.now() - inicio) / 1000)} s`;
        } catch (erro) {
          // Sem a tabela de progresso, fica o texto fixo de antes — registrado
          // uma vez só, sem repetir a cada consulta de 2 s (item 54).
          if (!progressoAvisado) { progressoAvisado = true; console.warn('Não deu para acompanhar o progresso da geração.', erro); }
        }
      };
      consultarProgresso();
      vigiaProgresso = setInterval(consultarProgresso, 2000);
    }
    try {
      const r = await chamar({ acao: G.acao, briefing, origem: 'app', ...(progressoId ? { progresso_id: progressoId } : {}) });
      core.parar();
      if (r.ok) {
        if (qual === 'carrossel' && r.paleta) C.lembrar('ia-carrossel-set', 'sua');
        // O estilo visual e o @ escolhidos no briefing ficam no resultado:
        // é o que a renderização dos slides lê ao reabrir a tela.
        atual = qual === 'carrossel'
          ? { ...r, estilo_visual: ESTILOS_CARROSSEL[r.estilo_visual] ? r.estilo_visual : (briefing.estilo_visual || 'versao-boa'), instagram: r.instagram || briefing.instagram || '' }
          : r;
        try { C.lembrar(`${G.chave}-resultado`, atual); } catch { /* sem espaço no navegador: fica só nesta tela */ }
        saida.innerHTML = resultado(qual, atual);
        ligarResultado(saida, qual, atual);
        saida.scrollIntoView({ block: 'start', behavior: 'smooth' });
        depoisDeGerar(r);
      } else if (r.motivo === 'limite') {
        saida.innerHTML = limiteHTML(r.uso, qual === 'pagina' ? ({ cardapio: 'cardapio', 'perfil-pessoal': 'perfil' }[form.dataset.tipoFormato] || 'pagina') : qual); semLimite('geracao');
      } else {
        saida.innerHTML = erroGerador(r.erro || 'Não deu certo agora.');
      }
    } catch (erro) {
      core.parar();
      saida.innerHTML = erroGerador(erro.message);
    } finally { if (vigiaProgresso) clearInterval(vigiaProgresso); bt.disabled = false; }
  });
  saida.addEventListener('click', (e) => { if (e.target.closest('.erro-ia [data-tentar]')) form.requestSubmit(); });
}

// ---------- Resultado: página de vendas ----------
const PASSOS_NETLIFY = [
  'Clique em <b>Baixar ZIP</b> e descompacte o arquivo (no celular, use o app Arquivos).',
  'Abra <a href="https://app.netlify.com/drop" target="_blank" rel="noopener">app.netlify.com/drop</a> e entre com a sua conta grátis (dá para entrar com o Google).',
  'Arraste a pasta descompactada para a área pontilhada.',
  'Em segundos aparece o link da página. Abra no celular e toque no botão de contato para testar.',
  'Para trocar o endereço: <b>Site configuration › Change site name</b>.',
];
const PASSOS_GITHUB = [
  'Clique em <b>Baixar ZIP</b> e descompacte o arquivo.',
  'Entre em <a href="https://github.com/new" target="_blank" rel="noopener">github.com/new</a> (conta grátis), dê um nome ao repositório, deixe <b>Public</b> e clique em <b>Create repository</b>.',
  'Clique em <b>uploading an existing file</b> e arraste o que está <b>dentro</b> da pasta: o <code>index.html</code> e a pasta <code>imagens</code>. Depois, <b>Commit changes</b>.',
  'Vá em <b>Settings › Pages</b>, escolha <b>Branch: main</b> e a pasta <b>/ (root)</b>, e clique em <b>Save</b>.',
  'Em 1 ou 2 minutos o link aparece no topo da mesma tela: <code>seu-usuario.github.io/nome-do-repositorio</code>.',
];
const ROTULO_ENTREGA = { 'landing-page': 'Página pronta', cardapio: 'Cardápio pronto', 'perfil-pessoal': 'Perfil pronto' };
function resultadoLP(r) {
  const temZap = String(r.html || '').includes('wa.me');
  return `${r.clone ? '' : noticiaEntregaLP(r)}<section class="card pad ia-lp">
      <div class="ia-lp-cab"><div><span class="rotulo">${r.clone ? 'Site clonado' : (ROTULO_ENTREGA[r.tipo_formato] || 'Página pronta')}</span><h2>${esc(r.titulo)}</h2>
        <p class="fraco">${esc(r.estilo || 'Estilo personalizado')} · ${midia().imagens?.length ? 'Suas fotos' : `${r.imagens?.length || 0} fotos escolhidas pela IA`}${r.clone ? '' : (temZap ? ' · botão de WhatsApp ligado ao seu número' : '')}</p></div>
        <div class="acoes"><button class="btn acao" data-baixar="zip">${ic('download')}Baixar ZIP</button><button class="btn" data-baixar="html">${ic('file-text')}Baixar HTML</button></div></div>
      <div class="ia-previa-abas" role="group" aria-label="Tamanho da prévia"><button class="btn pequeno" aria-pressed="true" data-previa="celular">Celular</button><button class="btn pequeno" aria-pressed="false" data-previa="computador">Computador</button></div>
      <div class="ia-previa celular"><iframe title="Prévia da página gerada" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe></div>
      ${r.avisoLeitura ? `<p class="fraco">${esc(r.avisoLeitura)}</p>` : ''}
      ${r.avisoMidia ? `<p class="fraco">${esc(r.avisoMidia)}</p>` : ''}
      ${String(r.html || '').includes('[preencha') ? '<p class="fraco">O que está marcado como <mark class="preencha">[preencha: …]</mark> você não contou nas respostas: troque por um dado real antes de publicar.</p>' : ''}
      <p class="fraco">O ZIP leva o <code>index.html</code> e a pasta <code>imagens</code>. O HTML sozinho já leva as fotos dentro dele.</p>
      <div class="ia-publicar">
        <div><h3>${ic('upload', 'p')} No ar em 1 minuto: Netlify Drop</h3><ol class="passos-num">${PASSOS_NETLIFY.map((p) => `<li><span>${p}</span></li>`).join('')}</ol></div>
        <div><h3>${ic('github', 'p')} Grátis no GitHub Pages</h3><ol class="passos-num">${PASSOS_GITHUB.map((p) => `<li><span>${p}</span></li>`).join('')}</ol></div>
      </div>
    </section>`;
}

// Entrega em notícia estilo Apple: parabeniza o dono da página de vendas
// antes da prévia e do download, como um lançamento.
function noticiaEntregaLP(r) {
  const hoje = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  // A notícia só afirma o que a página realmente tem: foto e botão de
  // contato entram na frase apenas quando existem na página gerada.
  const temFotos = Boolean(r.imagens?.length || midia().imagens?.length);
  const temContato = /wa\.me|instagram\.com/.test(String(r.html || ''));
  const detalhes = ['seus textos', ...(temFotos ? ['as fotos'] : []), ...(temContato ? ['o botão de contato ligado'] : [])];
  const lista = detalhes.length > 1 ? `${detalhes.slice(0, -1).join(', ')} e ${detalhes[detalhes.length - 1]}` : detalhes[0];
  const nomeEntrega = { cardapio: 'seu cardápio está pronto', 'perfil-pessoal': 'seu perfil de expert está pronto' }[r.tipo_formato] || 'sua página de vendas está pronta';
  const abertura = r.tipo_formato === 'cardapio'
    ? `A partir de hoje, quem chegar até você encontra o cardápio completo${temContato ? ' e pede direto no WhatsApp' : ''}`
    : r.tipo_formato === 'perfil-pessoal'
      ? 'A partir de hoje, quem chegar até você encontra seu perfil completo, com seu método e o caminho para chamar'
      : 'A partir de hoje, quem chegar até você encontra uma página completa';
  return `<article class="card pad ia-noticia">
      <p class="ia-noticia-eyebrow">Notícia · ${esc(hoje)}</p>
      <h2>Parabéns, ${esc(r.titulo)}: ${nomeEntrega}</h2>
      <p class="ia-noticia-lead">${abertura} — com ${lista}. É só baixar, publicar e compartilhar o link.</p>
    </article>`;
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
        <p class="fraco">${esc(ROT_FORMATO[r.formato] || r.formato)} · ${r.duracao} segundos · ${esc(r.estilo || '')}${r.template === 'produto-hero' ? ' · Produto hero (piloto HTML)' : ''}</p></div>
        <div class="acoes"><button class="btn acao" data-video>${ic('download')}Baixar vídeo</button><button class="btn" data-baixar="html">${ic('file-text')}Baixar HTML</button>
          <button class="btn fantasma" data-de-novo>${ic('refresh-cw')}Gerar de novo</button></div></div>
      <div class="ia-palco f-${String(r.formato).replace(':', 'x')}"><iframe title="Prévia da animação" sandbox="allow-scripts"></iframe></div>
      <div class="ia-gravando" hidden role="status"><progress max="100" value="0"></progress><span class="fraco"></span></div>
      <p class="fraco">O vídeo sai em MP4, ${r.w}×${r.h}. "Gerar de novo" usa 1 geração do dia.</p>
    </section>`;
}
async function ligarMotion(saida, r) {
  const MO = await carregarMotion();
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
const luz = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
function setsDisponiveis(r) {
  const p = parsePaleta(r?.paleta);
  if (!p.fundo || !p.fundo2 || !p.texto || !p.destaque) return SETS;
  const nome = PALETAS_UI[p.preset]?.nome || 'Sua paleta';
  const outros = Object.fromEntries(Object.entries(SETS).filter(([k]) => k !== p.preset));
  return { sua: { nome, fundo: p.fundo, fundo2: p.fundo2, texto: p.texto, destaque: p.destaque, suave: p.suave || p.texto }, ...outros };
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
    if (linhas.length * t * lh <= maxAlt && linhas.every((l) => ctx.measureText(l).width <= larg)) return { t, linhas, lh: t * lh, alt: linhas.length * t * lh, largura: larg };
  }
  ctx.font = `${peso} 18px ${fam}`;
  return { t: 18, linhas: [palavras.join(' ')], lh: 20, alt: 20, largura: larg };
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
const mixHex = (a, b, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
const tinta = (h) => (luz(h) > 0.5 ? '#141414' : '#ffffff');
// Fundo com profundidade: anéis, grade de pontos e um brilho; muda de lado a cada slide para o carrossel não ficar igual
function decorar(ctx, S, i, W, H, elemento) {
  const lado = i % 2 ? W - 120 : 120;
  const g = ctx.createRadialGradient(lado, 180, 0, lado, 180, 760); g.addColorStop(0, alfa(S.fundo2, 0.95)); g.addColorStop(1, alfa(S.fundo2, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const tipo = elemento || ['aneis', 'pontos', 'arco', 'grade', 'onda'][i % 5];
  ctx.strokeStyle = alfa(S.destaque, 0.16); ctx.lineWidth = 3;
  if (tipo === 'pontos' || tipo === 'grade') {
    ctx.fillStyle = alfa(S.suave, 0.3);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) { ctx.beginPath(); ctx.arc((i % 2 ? 80 : W - 350) + x * 44, 90 + y * 44, tipo === 'grade' ? 3 : 5, 0, Math.PI * 2); ctx.fill(); }
    if (tipo === 'grade') for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(70, H - 360 + k * 54); ctx.lineTo(W - 70, H - 360 + k * 54); ctx.stroke(); }
  } else if (tipo === 'onda') {
    for (let k = 0; k < 4; k++) { ctx.beginPath(); for (let x = 0; x <= W; x += 18) ctx.lineTo(x, H - 250 + k * 42 + Math.sin((x / W) * Math.PI * 2 + k) * 24); ctx.stroke(); }
  } else if (tipo === 'arco') {
    for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(W / 2, H + 80, 260 + k * 130, Math.PI, Math.PI * 2); ctx.stroke(); }
  } else {
    for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(i % 2 ? 60 : W - 60, H - 120, 150 * k, 0, Math.PI * 2); ctx.stroke(); }
  }
}
function cartao(ctx, x, y, w, h, S, cor = S.fundo2, borda = S.destaque) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 40); ctx.fillStyle = cor; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 40); ctx.strokeStyle = alfa(borda, 0.35); ctx.lineWidth = 3; ctx.stroke();
}
async function selo(ctx, nome, x, y, tam, fundo, cor, forma) {
  ctx.beginPath(); ctx.roundRect(x, y, tam, tam, forma === 'circulo' ? tam / 2 : tam * 0.28); ctx.fillStyle = fundo; ctx.fill();
  const im = await iconeImg(nome, cor); if (im) ctx.drawImage(im, x + tam * 0.2, y + tam * 0.2, tam * 0.6, tam * 0.6);
}
// Título com as palavras de destaque pintadas na cor de destaque
function escreverRico(ctx, L, x, y, cor, corD, dest, peso, fam, alinhar = 'left') {
  const alvo = new Set(String(dest || '').toLowerCase().split(/\s+/).filter(Boolean).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')));
  ctx.font = `${peso} ${L.t}px ${fam}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  const esp = ctx.measureText(' ').width;
  L.linhas.forEach((l, k) => {
    const larguraLinha = l.split(' ').reduce((t, w) => t + ctx.measureText(w).width, 0) + esp * Math.max(0, l.split(' ').length - 1);
    let cx = alinhar === 'center' ? x + (L.largura - larguraLinha) / 2 : alinhar === 'right' ? x + L.largura - larguraLinha : x;
    for (const w of l.split(' ')) { ctx.fillStyle = alvo.has(w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')) ? corD : cor; ctx.fillText(w, cx, y + k * L.lh); cx += ctx.measureText(w).width + esp; }
  });
}
function progresso(ctx, i, total, S, W, H, M) {
  const w = 44, gap = 14, x0 = W / 2 - (total * w + (total - 1) * gap) / 2;
  for (let k = 0; k < total; k++) { ctx.beginPath(); ctx.roundRect(x0 + k * (w + gap), H - M + 2, w, 10, 5); ctx.fillStyle = k === i ? S.destaque : alfa(S.suave, 0.3); ctx.fill(); }
}
// ---------- Carrossel: estilos 2027 aprovados (Panorâmico, Editorial, Bento) ----------
// Mesma regra da versão boa: canvas 1080×1350 e o PNG sai do mesmo canvas.
// Só entra dado gerado do briefing (capa, slides, final, formato) e foto real
// (a escolhida no slide, a enviada pela pessoa ou a arte/foto b64 retornada);
// sem foto, o slot vira bloco gráfico do estilo. Nada de número ou depoimento
// de exemplo das prévias. Marca e @ são trocáveis na edição do resultado.
const ESTILOS_CARROSSEL = { 'versao-boa': 'Versão boa', panoramico: 'Panorâmico', editorial: 'Editorial', bento: 'Bento 2027', educacional: 'Educacional' };
const estiloCarrosselDe = (r) => {
  const v = r?.estilo_visual || C.lembrado('ia-carrossel-briefing')?.estilo_visual;
  return ESTILOS_CARROSSEL[v] ? v : 'versao-boa';
};
const marcaDe = (r) => String(r?.marca || r?.negocio || r?.titulo || '').trim();
const handleDe = (r) => {
  const bruto = String(r?.instagram || r?.handle || C.lembrado('ia-carrossel-briefing')?.instagram || '').trim();
  const limpo = bruto.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').split(/[/?\s]/)[0];
  return limpo ? `@${limpo}` : marcaDe(r);
};
const maiusc = (t) => String(t || '').toLocaleUpperCase('pt-BR');
const rotulosAntes = (r) => ({ 'Erro x certo': ['Erro', 'Certo'], 'Mito x verdade': ['Mito', 'Verdade'], 'Antes e depois': ['Antes', 'Depois'] }[r?.formato] || ['Antes', 'Agora']);
const espacar = (ctx, px) => { try { ctx.letterSpacing = `${px}px`; } catch { /* navegador sem letterSpacing no canvas */ } };
// Foto real do slide: a escolhida na edição, a enviada pela pessoa ou a
// arte/foto em b64 que veio no resultado (capa, slide ou lista de fotos).
async function fotoDoSlide(r, s, i, m, fotoEscolhida) {
  const dataImg = (im) => (im?.b64 ? `data:${im.tipo || 'image/jpeg'};base64,${im.b64}` : null);
  let src = fotoEscolhida || null;
  if (!src && s.tipo === 'capa') {
    const indice = Number.isInteger(r.foto_usuario) ? r.foto_usuario : 0;
    src = m.imagens?.[indice] || dataImg(r.imagem || r.arte || r.foto) || dataImg(r.fotos?.[0]);
  } else if (!src && s.tipo === 'miolo') {
    const fotosDela = (m.imagens || []).slice(1);
    const fotoUsuario = Number.isInteger(s.foto_usuario) ? m.imagens?.[s.foto_usuario] : fotosDela[i - 1];
    src = fotoUsuario || dataImg(s.imagem || s.foto || s.arte) || dataImg(r.fotos?.[i]);
  } else if (!src) {
    src = m.imagens?.[1] || m.imagens?.[0] || dataImg(s.imagem || s.foto || s.arte) || dataImg(r.fotos?.[i]);
  }
  return carregarImg(src);
}
// Slot de foto: foto real recortada no formato do estilo; sem foto, bloco
// gráfico com o ícone do slide (nunca imagem de exemplo).
async function fotoOuGrafico(ctx, foto, x, y, w, h, raio, icone, corA, corB, corIcone) {
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, raio); ctx.clip();
  if (foto) cobrirImg(ctx, foto, x, y, w, h);
  else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, corA); g.addColorStop(1, corB);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const im = await iconeImg(icone || 'sparkles', corIcone, 1.1);
    const tam = Math.min(w, h) * 0.52;
    if (im) ctx.drawImage(im, x + (w - tam) / 2, y + (h - tam) / 2, tam, tam);
  }
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, raio); ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; ctx.stroke();
}
// Tile de vidro (Bento) e card glass (Panorâmico): mesmo desenho, raio muda
function vidro(ctx, x, y, w, h, raio = 30) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(0.55, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,.08)');
  ctx.beginPath(); ctx.roundRect(x, y, w, h, raio); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.24)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + raio, y + 1.5); ctx.lineTo(x + w - raio, y + 1.5);
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.stroke();
}
// Topo mono dos estilos escuros: logo ou marca à esquerda, página em pílula
function topoMono(ctx, info, cor, corBorda) {
  const { W, M, i, total, marca, logo, mono } = info;
  if (logo) {
    const h = 58, w = Math.min(280, logo.naturalWidth * h / logo.naturalHeight);
    ctx.drawImage(logo, M, 64, w, w * logo.naturalHeight / logo.naturalWidth);
  } else {
    const rot = caber(ctx, maiusc(marca), 700, mono, 34, 560, 44, 1.1);
    espacar(ctx, 3); escrever(ctx, rot, M, 72, cor, 700, mono); espacar(ctx, 0);
  }
  const pg = `${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  ctx.font = `700 28px ${mono}`; const w = ctx.measureText(pg).width + 52;
  ctx.beginPath(); ctx.roundRect(W - M - w, 62, w, 58, 29); ctx.strokeStyle = corBorda; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pg, W - M - w / 2, 93);
}
function rodapeMono(ctx, info, cor, corAcido) {
  const { W, H, M, i, total, handle, mono } = info;
  ctx.font = `500 29px ${mono}`; ctx.textBaseline = 'alphabetic'; espacar(ctx, 2);
  ctx.fillStyle = cor; ctx.textAlign = 'left'; ctx.fillText(handle, M, H - 92);
  ctx.fillStyle = corAcido; ctx.textAlign = 'right';
  ctx.fillText(i === total - 1 ? 'SALVA ↗' : 'ARRASTA →', W - M, H - 92);
  espacar(ctx, 0);
}

// Panorâmico "Horizonte": fundo, palavra gigante e rota são um canvas só,
// deslocado por slide — a emenda some no swipe e cada PNG é a sua fatia.
async function desenharPanoramico(ctx, info) {
  const { r, s, i, total, W, H, M, disp, corpo, mono, foto } = info;
  const ACIDO = '#d8ff3d', TINTA = '#f4f1ea', SUAVE = 'rgba(244,241,234,.86)';
  const totalW = total * W, dx = -i * W;
  const base = ctx.createLinearGradient(dx, 0, dx + totalW, H);
  base.addColorStop(0, '#0b0a1e'); base.addColorStop(0.3, '#101736'); base.addColorStop(0.55, '#0a1a2e');
  base.addColorStop(0.78, '#1c1030'); base.addColorStop(1, '#0b0a1e');
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
  // Aurora contínua: os focos moram no canvas largo, não no slide
  const focos = [[0.1, 0.78, 620, 'rgba(124,92,255,.75)'], [0.32, 0.12, 540, 'rgba(55,224,255,.5)'],
    [0.55, 0.88, 580, 'rgba(255,92,57,.55)'], [0.78, 0.15, 520, 'rgba(216,255,61,.38)'], [0.96, 0.8, 620, 'rgba(124,92,255,.7)']];
  for (const [fx, fy, raio, cor] of focos) {
    const cx = fx * totalW + dx, cy = fy * H;
    if (cx < -raio || cx > W + raio) continue;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, raio);
    g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // Palavra gigante vazada cruzando as emendas: a maior palavra da capa
  const palavra = (String(r.capa?.titulo || info.marca).split(/\s+/).map((p) => p.replace(/[^\p{L}\p{N}]/gu, ''))
    .sort((a, b) => b.length - a.length)[0] || info.marca);
  const gigante = maiusc(palavra);
  ctx.font = `900 330px ${disp}`;
  const largG = ctx.measureText(gigante).width;
  const tamG = Math.min(330, (totalW * 0.94 / Math.max(largG, 1)) * 330);
  ctx.font = `900 ${tamG}px ${disp}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.strokeStyle = 'rgba(244,241,234,.2)'; ctx.lineWidth = 2;
  ctx.strokeText(gigante, (totalW - ctx.measureText(gigante).width) / 2 + dx, 452);
  // Rota tracejada contínua, com um nó por slide
  const nos = Array.from({ length: total }, (_, k) => [(k + 0.5) * W, k % 2 ? 330 : 1010]);
  ctx.save(); ctx.translate(dx, 0);
  ctx.beginPath(); ctx.moveTo(-60, 980);
  nos.forEach(([x, y], k) => {
    const [px, py] = k ? nos[k - 1] : [-60, 980];
    ctx.quadraticCurveTo(px + W * 0.42, py, x, y);
  });
  ctx.quadraticCurveTo(totalW - W * 0.1, nos[total - 1][1], totalW + 60, 700);
  ctx.setLineDash([12, 10]); ctx.strokeStyle = 'rgba(216,255,61,.55)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
  for (const [x, y] of nos) {
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#0a0a12'; ctx.fill(); ctx.strokeStyle = ACIDO; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
  topoMono(ctx, info, TINTA, 'rgba(244,241,234,.4)');
  const larg = W - 2 * M;
  const kicker = (txt, y) => {
    const L = caber(ctx, maiusc(txt), 700, mono, 30, larg, 40, 1.1);
    espacar(ctx, 5); escrever(ctx, L, M, y, ACIDO, 700, mono); espacar(ctx, 0);
    return y + L.alt + 22;
  };
  // Órbita com foto real (ou gráfico) cruzando a borda direita, como na prévia
  const orbita = async (cy, diametro, icone) => {
    const cx = W - diametro * 0.18, raio = diametro / 2;
    if (typeof ctx.createConicGradient === 'function') {
      const g = ctx.createConicGradient(3.6, cx, cy);
      g.addColorStop(0, '#7c5cff'); g.addColorStop(0.35, '#37e0ff'); g.addColorStop(0.62, ACIDO);
      g.addColorStop(0.85, '#ff5c39'); g.addColorStop(1, '#7c5cff');
      ctx.beginPath(); ctx.arc(cx, cy, raio, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    }
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, raio * 0.84, 0, Math.PI * 2); ctx.clip();
    if (foto) cobrirImg(ctx, foto, cx - raio * 0.84, cy - raio * 0.84, diametro * 0.84, diametro * 0.84);
    else {
      ctx.fillStyle = '#0d0c22'; ctx.fillRect(cx - raio, cy - raio, diametro, diametro);
      const im = await iconeImg(icone || 'sparkles', ACIDO, 1.1);
      if (im) ctx.drawImage(im, cx - raio * 0.42, cy - raio * 0.42, diametro * 0.42, diametro * 0.42);
    }
    ctx.restore();
  };
  if (s.tipo === 'capa' || s.tipo === 'final') {
    await orbita(372, 440, s.icone);
    let y = kicker(r.formato || info.marca, 580);
    const tit = caber(ctx, maiusc(s.titulo), 900, disp, 104, larg, 290, 0.98);
    escreverRico(ctx, tit, M, y, TINTA, ACIDO, maiusc(s.destaque), 900, disp); y += tit.alt + 30;
    const sub = caber(ctx, s.tipo === 'capa' ? s.subtitulo : s.texto, 500, corpo, 42, larg - 60, 120, 1.3);
    escrever(ctx, sub, M, y, SUAVE, 500, corpo); y += sub.alt + 36;
    if (s.tipo === 'final' && s.cta) pilula(ctx, s.cta, M, Math.min(y, H - 250), { destaque: ACIDO }, corpo);
  } else {
    let y = kicker(`${String(i).padStart(2, '0')} · ${r.formato || ''}`, 196);
    const tit = caber(ctx, maiusc(s.titulo), 900, disp, 88, larg, 240, 0.98);
    escreverRico(ctx, tit, M, y, TINTA, ACIDO, maiusc(s.destaque), 900, disp); y += tit.alt + 34;
    const fh = s.antes ? 236 : 302;
    await fotoOuGrafico(ctx, foto, M, y, larg, fh, 36, s.icone, '#3a2a8f', '#0a3a4a', ACIDO);
    await selo(ctx, s.icone || 'sparkles', W - M - 118, y + fh - 118, 96, ACIDO, '#0a0a12');
    y += fh + 34;
    if (s.antes) {
      const [rotA, rotB] = rotulosAntes(r);
      const a = caber(ctx, s.antes, 500, corpo, 40, larg - 210, 92, 1.25);
      const b = caber(ctx, s.texto, 600, corpo, 42, larg - 210, 92, 1.25);
      vidro(ctx, M, y, larg, a.alt + 56, 28);
      ctx.font = `700 28px ${mono}`; ctx.fillStyle = SUAVE; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(maiusc(rotA), M + 38, y + 28);
      escrever(ctx, a, M + 190, y + 28, SUAVE, 500, corpo);
      y += a.alt + 76;
      vidro(ctx, M, y, larg, b.alt + 56, 28);
      ctx.font = `700 28px ${mono}`; ctx.fillStyle = ACIDO; ctx.fillText(maiusc(rotB), M + 38, y + 28);
      escrever(ctx, b, M + 190, y + 28, TINTA, 600, corpo);
    } else {
      const txt = caber(ctx, s.texto, 500, corpo, 44, larg - 84, 230, 1.32);
      vidro(ctx, M, y, larg, txt.alt + 72, 28);
      escrever(ctx, txt, M + 42, y + 36, TINTA, 500, corpo);
    }
  }
  rodapeMono(ctx, info, SUAVE, ACIDO);
  ctx.beginPath(); ctx.roundRect(M, H - 58, larg, 6, 3); ctx.fillStyle = 'rgba(244,241,234,.18)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(M, H - 58, larg * (i + 1) / total, 6, 3); ctx.fillStyle = ACIDO; ctx.fill();
}

// Editorial "Manifesto": papel, tinta e uma cor ácida; grade de filetes,
// grotesk gigante, palavra de destaque em serifada itálica, foto duotone.
function escreverManifesto(ctx, L, x, y, cor, acido, dest, fam, serif) {
  const alvo = new Set(String(dest || '').toLowerCase().split(/\s+/).filter(Boolean).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')));
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  L.linhas.forEach((linha, k) => {
    let cx = x;
    for (const w of linha.split(' ')) {
      const destaque = alvo.has(w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
      ctx.font = destaque ? `italic 600 ${L.t * 0.94}px ${serif}` : `900 ${L.t}px ${fam}`;
      ctx.fillStyle = destaque ? acido : cor;
      ctx.fillText(w, cx, y + k * L.lh);
      cx += ctx.measureText(w).width + L.t * 0.26;
    }
  });
}
async function celulaDuotone(ctx, info, x, y, w, h, negativo) {
  const { foto, s, i, mono } = info;
  const PAPEL = '#f2efe6', TINTA = '#111110', ACIDO = '#ff4d00';
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (foto) {
    try { ctx.filter = negativo ? 'invert(1) grayscale(1) contrast(1.2)' : 'grayscale(.55) contrast(1.15)'; } catch { /* sem filtro: foto normal */ }
    cobrirImg(ctx, foto, x, y, w, h);
    try { ctx.filter = 'none'; } catch { /* idem */ }
    ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = 'rgba(255,77,0,.35)'; ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#3a3a38'); g.addColorStop(0.65, TINTA); g.addColorStop(1, ACIDO);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const im = await iconeImg(s.icone || 'sparkles', PAPEL, 1.1);
    const tam = Math.min(w, h) * 0.5;
    if (im) ctx.drawImage(im, x + (w - tam) / 2, y + (h - tam) / 2, tam, tam);
  }
  ctx.restore();
  ctx.strokeStyle = negativo ? PAPEL : TINTA; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
  // Legenda da figura: só estrutura (número da figura e marca), sem texto inventado
  const cap = `FIG.${String(i + 1).padStart(2, '0')} — ${maiusc(info.marca)}`;
  ctx.font = `500 23px ${mono}`;
  const cw = Math.min(w, ctx.measureText(cap).width + 36);
  ctx.fillStyle = negativo ? TINTA : PAPEL; ctx.fillRect(x, y + h - 52, cw, 52);
  ctx.strokeRect(x, y + h - 52, cw, 52);
  ctx.fillStyle = negativo ? PAPEL : TINTA; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(cap, x + 18, y + h - 25, cw - 36);
}
async function desenharEditorial(ctx, info) {
  const { r, s, i, total, W, H, disp, corpo, mono, serif, foto } = info;
  const PAPEL = '#f2efe6', TINTA = '#111110', ACIDO = '#ff4d00';
  const M = 72, larg = W - 2 * M;
  const negativo = s.tipo === 'miolo' && i === 2; // a célula negativa da prévia
  const fundo = negativo ? TINTA : PAPEL, cor = negativo ? PAPEL : TINTA;
  ctx.fillStyle = fundo; ctx.fillRect(0, 0, W, H);
  if (!negativo) {
    const g = ctx.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, 760);
    g.addColorStop(0, 'rgba(255,77,0,.09)'); g.addColorStop(1, 'rgba(255,77,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // Masthead + rodapé de filete, texto vertical na borda
  if (info.logo) {
    const h = 56, w = Math.min(280, info.logo.naturalWidth * h / info.logo.naturalHeight);
    ctx.drawImage(info.logo, M, 52, w, w * info.logo.naturalHeight / info.logo.naturalWidth);
  } else {
    const rot = caber(ctx, maiusc(info.marca), 900, disp, 42, 480, 50, 1.05);
    escrever(ctx, rot, M, 56, cor, 900, disp);
  }
  ctx.font = `500 25px ${mono}`; ctx.fillStyle = cor; ctx.textBaseline = 'alphabetic'; espacar(ctx, 3);
  ctx.textAlign = 'center'; ctx.fillText(maiusc(r.formato || ''), W / 2 + 90, 92, 360);
  ctx.textAlign = 'right'; ctx.fillText(String(i + 1).padStart(2, '0'), W - M, 92);
  espacar(ctx, 0);
  ctx.fillStyle = cor; ctx.fillRect(0, 128, W, 3);
  ctx.save(); ctx.translate(W - 34, H / 2); ctx.rotate(Math.PI / 2);
  ctx.font = `500 22px ${mono}`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.65; espacar(ctx, 4);
  ctx.fillText(maiusc(`${info.marca} · ${r.formato || ''} · ${info.marca}`), 0, 0, 900);
  ctx.restore(); ctx.globalAlpha = 1; espacar(ctx, 0);
  ctx.fillStyle = fundo; ctx.fillRect(0, H - 112, W, 112);
  ctx.fillStyle = cor; ctx.fillRect(0, H - 112, W, 3);
  ctx.font = `500 26px ${mono}`; espacar(ctx, 2);
  ctx.textAlign = 'left'; ctx.fillText(info.handle, M, H - 46);
  ctx.textAlign = 'center'; ctx.font = `700 26px ${mono}`;
  ctx.fillText(`${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, W / 2, H - 46);
  ctx.textAlign = 'right'; ctx.fillStyle = ACIDO;
  ctx.fillText(i === total - 1 ? 'SALVA ↗' : 'ARRASTA →', W - M, H - 46);
  espacar(ctx, 0);
  const kicker = (txt, y) => {
    const L = caber(ctx, maiusc(txt), 700, mono, 29, larg - 40, 38, 1.1);
    espacar(ctx, 4); escrever(ctx, L, M, y, ACIDO, 700, mono); espacar(ctx, 0);
    return y + L.alt + 24;
  };
  if (s.tipo === 'capa') {
    // Selo inclinado com o formato + foto duotone colidindo com a manchete
    const seloTxt = maiusc(r.formato || info.marca);
    ctx.font = `800 30px ${corpo}`;
    const sw = Math.min(520, ctx.measureText(seloTxt).width + 56);
    ctx.save(); ctx.translate(M, 196); ctx.rotate(-0.035);
    ctx.fillStyle = ACIDO; ctx.fillRect(0, 0, sw, 62);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(seloTxt, sw / 2, 33, sw - 32); ctx.restore();
    await celulaDuotone(ctx, info, W - M - 368, 196, 368, 478, false);
    const tit = caber(ctx, maiusc(s.titulo), 900, disp, 124, 580, 560, 0.9);
    escreverManifesto(ctx, tit, M, 306, TINTA, ACIDO, maiusc(s.destaque), disp, serif);
    ctx.fillStyle = TINTA; ctx.fillRect(M, 916, larg - 40, 3);
    const sub = caber(ctx, s.subtitulo, 600, corpo, 43, 700, 190, 1.32);
    escrever(ctx, sub, M, 952, TINTA, 600, corpo);
    ctx.font = `500 25px ${mono}`; ctx.textAlign = 'right'; espacar(ctx, 3);
    ctx.fillText(`${total} SLIDES`, W - M - 40, 980); espacar(ctx, 0);
  } else if (s.tipo === 'miolo') {
    let y = kicker(`§${i} — ${r.formato || ''}`, 196);
    const tit = caber(ctx, maiusc(s.titulo), 900, disp, 100, larg - 60, foto && s.antes ? 240 : 320, 0.92);
    escreverManifesto(ctx, tit, M, y, cor, ACIDO, maiusc(s.destaque), disp, serif); y += tit.alt + 40;
    if (foto) { const fh = s.antes ? 200 : 296; await celulaDuotone(ctx, info, M, y, larg - 40, fh, negativo); y += fh + 40; }
    const linha = async (rotulo, texto, forte) => {
      ctx.fillStyle = cor; ctx.fillRect(M, y, larg - 40, 3);
      ctx.font = `900 104px ${disp}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.strokeStyle = cor; ctx.lineWidth = 2.5;
      ctx.strokeText(rotulo, M, y + 26);
      const txt = caber(ctx, texto, forte ? 600 : 500, corpo, s.antes ? 40 : 44, larg - 260, s.antes ? 150 : 210, 1.3);
      escrever(ctx, txt, M + 196, y + 40, cor, forte ? 600 : 500, corpo);
      y += Math.max(140, txt.alt + 64);
      ctx.fillStyle = cor; ctx.fillRect(M, y - 18, larg - 40, 3);
    };
    if (s.antes) {
      const [rotA, rotB] = rotulosAntes(r);
      await linha(maiusc(rotA).slice(0, 2), s.antes, false);
      await linha(maiusc(rotB).slice(0, 2), s.texto, true);
    } else await linha(String(i).padStart(2, '0'), s.texto, true);
    if (!foto) await selo(ctx, s.icone || 'sparkles', W - M - 190, Math.min(y + 26, H - 330), 150, ACIDO, '#ffffff');
  } else {
    let y = kicker(`§${total - 1} — ${r.formato || ''}`, 196);
    const tit = caber(ctx, maiusc(s.titulo), 900, disp, 112, larg - 40, 380, 0.92);
    escreverManifesto(ctx, tit, M, y, TINTA, ACIDO, maiusc(s.destaque), disp, serif); y += tit.alt + 36;
    const txt = caber(ctx, s.texto, 500, corpo, 44, larg - 120, 190, 1.32);
    escrever(ctx, txt, M, y, TINTA, 500, corpo); y += txt.alt + 52;
    if (s.cta) {
      const cta = caber(ctx, maiusc(s.cta), 900, disp, 46, larg - 160, 120, 1.05);
      const bw = Math.min(larg - 60, Math.max(...cta.linhas.map((l) => { ctx.font = `900 ${cta.t}px ${disp}`; return ctx.measureText(l).width; })) + 84);
      const bh = cta.alt + 56, by = Math.min(y, H - 430);
      ctx.fillStyle = ACIDO; ctx.fillRect(M + 12, by + 12, bw, bh);
      ctx.fillStyle = TINTA; ctx.fillRect(M, by, bw, bh);
      escrever(ctx, cta, M + 42, by + 28, PAPEL, 900, disp);
    }
    // Número-edição gigante vazado + faixa marquee com a chamada real
    ctx.font = `900 520px ${disp}`; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = 'rgba(17,17,16,.26)'; ctx.lineWidth = 2.5;
    ctx.strokeText(String(total).padStart(2, '0'), W + 30, H - 190);
    if (s.cta) {
      ctx.fillStyle = ACIDO; ctx.fillRect(0, H - 196, W, 62);
      ctx.fillStyle = TINTA; ctx.fillRect(0, H - 196, W, 3); ctx.fillRect(0, H - 137, W, 3);
      ctx.font = `900 34px ${disp}`; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const trecho = `${maiusc(s.cta)} ✦ `;
      const tw = Math.max(ctx.measureText(trecho).width, 1);
      for (let x = -((i * 90) % tw); x < W; x += tw) ctx.fillText(trecho, x, H - 164);
    }
  }
}

// Bento "Cockpit": near-black, aurora atrás, tiles de vidro; um arranjo por
// tipo de slide. Tile grande é foto real, texto gerado ou destaque do slide —
// nunca KPI de exemplo.
async function desenharBento(ctx, info) {
  const { r, s, i, total, W, H, M, disp, corpo, mono, foto } = info;
  // Piloto de cores: o bento só repinta quando a pessoa escolheu um tom da
  // grade (preset tom-bento-*). Sem tom, a identidade aprovada fica
  // idêntica, mesmo com a paleta marca que o formulário já mandava.
  const pal = parsePaleta(r.paleta);
  const usaPaleta = String(pal.preset || '').startsWith('tom-bento-')
    && ['fundo', 'fundo2', 'texto', 'suave', 'destaque'].every((k) => /^#[0-9a-f]{6}$/i.test(String(pal[k] || '')));
  const ACIDO = usaPaleta ? pal.destaque : '#c8ff2e';
  const CIANO = usaPaleta ? mixHex(pal.fundo2, pal.texto, 0.55) : '#3fe0ff';
  const TINTA = usaPaleta ? pal.texto : '#f5f4f0';
  const SUAVE = usaPaleta ? pal.suave : 'rgba(245,244,240,.68)';
  const SOBRE_ACIDO = usaPaleta ? tinta(ACIDO) : '#0b0f02';
  const GRAFICO_A = usaPaleta ? pal.fundo2 : '#2a1a6e';
  const GRAFICO_B = usaPaleta ? mixHex(pal.fundo, pal.destaque, 0.22) : '#06303d';
  ctx.fillStyle = usaPaleta ? pal.fundo : '#07070c'; ctx.fillRect(0, 0, W, H);
  const focos = usaPaleta
    ? [[0.16, 0.14, 560, alfa(mixHex(pal.fundo2, pal.texto, 0.45), 0.8)], [0.88, 0.22, 500, alfa(CIANO, 0.55)],
      [0.72, 0.9, 560, alfa(ACIDO, 0.34)], [0.1, 0.94, 500, alfa(mixHex(pal.fundo2, ACIDO, 0.4), 0.48)]]
    : [[0.16, 0.14, 560, 'rgba(124,92,255,.8)'], [0.88, 0.22, 500, 'rgba(63,224,255,.55)'],
      [0.72, 0.9, 560, 'rgba(200,255,46,.34)'], [0.1, 0.94, 500, 'rgba(255,106,61,.48)']];
  // A aurora gira um pouco a cada slide: o fundo respira sem virar outro estilo
  for (const [fx, fy, raio, cor] of focos) {
    const cx = (fx + (i % 3 - 1) * 0.04) * W, cy = fy * H;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, raio);
    g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  topoMono(ctx, info, TINTA, 'rgba(255,255,255,.3)');
  const larg = W - 2 * M, gap = 28;
  const rotuloTile = (txt, x, y, cor = SUAVE) => {
    const L = caber(ctx, maiusc(txt), 500, mono, 25, larg - 120, 34, 1.1);
    espacar(ctx, 4); escrever(ctx, L, x, y, cor, 500, mono); espacar(ctx, 0);
    return L.alt;
  };
  let y = 196;
  const kick = caber(ctx, maiusc(s.tipo === 'miolo' ? `${String(i).padStart(2, '0')} · ${r.formato || ''}` : (r.formato || info.marca)), 500, mono, 28, larg, 38, 1.1);
  espacar(ctx, 5); escrever(ctx, kick, M, y, CIANO, 500, mono); espacar(ctx, 0);
  y += kick.alt + 20;
  const tit = caber(ctx, maiusc(s.titulo), 900, disp, 96, larg, 290, 0.96);
  escreverRico(ctx, tit, M, y, TINTA, ACIDO, maiusc(s.destaque), 900, disp);
  y += tit.alt + 38;
  const fimTiles = H - 176;
  if (s.tipo === 'capa') {
    const heroH = Math.max(300, fimTiles - y - 238 - gap);
    await fotoOuGrafico(ctx, foto, M, y, larg, heroH, 34, s.icone, GRAFICO_A, GRAFICO_B, ACIDO);
    // Legenda em pílula de vidro sobre a foto: a marca, sem texto inventado
    ctx.font = `500 26px ${mono}`;
    const capW = Math.min(larg - 56, ctx.measureText(maiusc(info.marca)).width + 56);
    vidro(ctx, M + 28, y + heroH - 92, capW, 64, 32);
    ctx.fillStyle = TINTA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; espacar(ctx, 3);
    ctx.fillText(maiusc(info.marca), M + 28 + capW / 2, y + heroH - 59, capW - 40); espacar(ctx, 0);
    y += heroH + gap;
    const wSub = Math.round(larg * 0.62);
    vidro(ctx, M, y, wSub, 238);
    rotuloTile(r.formato || info.marca, M + 38, y + 34);
    const sub = caber(ctx, s.subtitulo, 500, corpo, 38, wSub - 76, 140, 1.3);
    escrever(ctx, sub, M + 38, y + 86, TINTA, 500, corpo);
    vidro(ctx, M + wSub + gap, y, larg - wSub - gap, 238);
    await selo(ctx, s.icone || 'sparkles', M + wSub + gap + 36, y + 36, 84, ACIDO, SOBRE_ACIDO);
    ctx.font = `900 84px ${disp}`; ctx.fillStyle = TINTA; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(String(total), M + wSub + gap + 36, y + 132);
    rotuloTile('slides', M + wSub + gap + 140, y + 172);
  } else if (s.tipo === 'miolo' && s.antes) {
    const [rotA, rotB] = rotulosAntes(r);
    const fotoH = foto ? 262 : 0;
    if (foto) { await fotoOuGrafico(ctx, foto, M, y, larg, fotoH, 34, s.icone, GRAFICO_A, GRAFICO_B, ACIDO); y += fotoH + gap; }
    const wTile = (larg - gap) / 2, hTile = Math.max(280, fimTiles - y);
    vidro(ctx, M, y, wTile, hTile);
    await selo(ctx, 'x', M + 36, y + 36, 76, 'rgba(255,255,255,.16)', SUAVE);
    rotuloTile(rotA, M + 36, y + 138);
    const a = caber(ctx, s.antes, 500, corpo, 40, wTile - 72, hTile - 220, 1.3);
    escrever(ctx, a, M + 36, y + 190, SUAVE, 500, corpo);
    vidro(ctx, M + wTile + gap, y, wTile, hTile);
    await selo(ctx, 'check', M + wTile + gap + 36, y + 36, 76, ACIDO, SOBRE_ACIDO);
    rotuloTile(rotB, M + wTile + gap + 36, y + 138, ACIDO);
    const b = caber(ctx, s.texto, 600, corpo, 42, wTile - 72, hTile - 220, 1.3);
    escrever(ctx, b, M + wTile + gap + 36, y + 190, TINTA, 600, corpo);
  } else if (s.tipo === 'miolo') {
    const hTexto = Math.max(270, (fimTiles - y - gap) * 0.52);
    vidro(ctx, M, y, larg, hTexto);
    await selo(ctx, s.icone || 'sparkles', M + 38, y + 36, 88, ACIDO, SOBRE_ACIDO);
    rotuloTile(r.formato || info.marca, M + 156, y + 62);
    const txt = caber(ctx, s.texto, 500, corpo, 46, larg - 84, hTexto - 190, 1.32);
    escrever(ctx, txt, M + 42, y + 156, TINTA, 500, corpo);
    y += hTexto + gap;
    const hBaixo = Math.max(220, fimTiles - y), wFoto = Math.round(larg * 0.54);
    await fotoOuGrafico(ctx, foto, M, y, wFoto, hBaixo, 34, s.icone, GRAFICO_A, GRAFICO_B, ACIDO);
    vidro(ctx, M + wFoto + gap, y, larg - wFoto - gap, hBaixo);
    if (s.destaque) {
      rotuloTile('destaque', M + wFoto + gap + 36, y + 34, CIANO);
      const dest = caber(ctx, maiusc(s.destaque), 900, disp, 66, larg - wFoto - gap - 72, hBaixo - 130, 1.0);
      escrever(ctx, dest, M + wFoto + gap + 36, y + 92, ACIDO, 900, disp);
    } else {
      ctx.font = `900 150px ${disp}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.strokeStyle = CIANO; ctx.lineWidth = 2.5;
      ctx.strokeText(String(i).padStart(2, '0'), M + wFoto + gap + 34, y + 40);
      rotuloTile(r.formato || info.marca, M + wFoto + gap + 38, y + hBaixo - 66);
    }
  } else {
    // Final: tile de CTA ácido com a chamada real + texto + ticker da marca
    const hCta = Math.max(320, (fimTiles - y - gap * 2) * 0.52);
    const g = ctx.createLinearGradient(M, y, M + larg, y + hCta);
    g.addColorStop(0, ACIDO); g.addColorStop(1, usaPaleta ? mixHex(ACIDO, pal.fundo, 0.25) : '#8fe000');
    ctx.beginPath(); ctx.roundRect(M, y, larg, hCta, 34); ctx.fillStyle = g; ctx.fill();
    rotuloTile(info.marca, M + 42, y + 40, 'rgba(11,15,2,.62)');
    const cta = caber(ctx, maiusc(s.cta || s.titulo), 900, disp, 92, larg - 220, hCta - 170, 0.98);
    escrever(ctx, cta, M + 42, y + 104, SOBRE_ACIDO, 900, disp);
    ctx.beginPath(); ctx.arc(M + larg - 96, y + hCta - 96, 62, 0, Math.PI * 2);
    ctx.fillStyle = SOBRE_ACIDO; ctx.fill();
    ctx.font = `900 58px ${disp}`; ctx.fillStyle = ACIDO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('→', M + larg - 96, y + hCta - 92);
    y += hCta + gap;
    const hTxt = Math.max(190, fimTiles - y - 92 - gap);
    vidro(ctx, M, y, larg, hTxt);
    if (foto) {
      ctx.save(); ctx.beginPath(); ctx.arc(M + 92, y + hTxt / 2, 58, 0, Math.PI * 2); ctx.clip();
      cobrirImg(ctx, foto, M + 34, y + hTxt / 2 - 58, 116, 116); ctx.restore();
      ctx.beginPath(); ctx.arc(M + 92, y + hTxt / 2, 60, 0, Math.PI * 2);
      ctx.strokeStyle = ACIDO; ctx.lineWidth = 4; ctx.stroke();
    }
    const txt = caber(ctx, s.texto, 500, corpo, 43, larg - (foto ? 250 : 84), hTxt - 80, 1.32);
    escrever(ctx, txt, M + (foto ? 196 : 42), y + (hTxt - txt.alt) / 2, TINTA, 500, corpo);
    y += hTxt + gap;
    vidro(ctx, M, y, larg, 92, 24);
    ctx.font = `500 29px ${mono}`; ctx.fillStyle = SUAVE; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; espacar(ctx, 3);
    const trecho = `${maiusc(info.handle)} · ${maiusc(info.marca)} · `;
    const tw = Math.max(ctx.measureText(trecho).width, 1);
    ctx.save(); ctx.beginPath(); ctx.roundRect(M, y, larg, 92, 24); ctx.clip();
    for (let x = M + 36 - ((i * 70) % tw); x < M + larg; x += tw) ctx.fillText(trecho, x, y + 48);
    ctx.restore(); espacar(ctx, 0);
  }
  // Rodapé com pontos de progresso, como na prévia
  ctx.font = `500 29px ${mono}`; ctx.fillStyle = SUAVE; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; espacar(ctx, 2);
  ctx.fillText(info.handle, M, H - 84);
  ctx.fillStyle = ACIDO; ctx.textAlign = 'right';
  ctx.fillText(i === total - 1 ? 'SALVA ↗' : 'ARRASTA →', W - M, H - 84);
  espacar(ctx, 0);
  const largPontos = total * 18 + (total - 1) * 14 + 34;
  let px = W / 2 - largPontos / 2;
  for (let k = 0; k < total; k++) {
    const w = k === i ? 52 : 18;
    ctx.beginPath(); ctx.roundRect(px, H - 102, w, 12, 6);
    ctx.fillStyle = k === i ? ACIDO : 'rgba(255,255,255,.3)'; ctx.fill();
    px += w + 14;
  }
}
// Educacional (template aprovado pelo Pedro em 2026-12-17): fundo claro
// pontilhado, estrela, personagens recortados em PNG transparente
// encaixando pela silhueta, balão de pedido e painel de exemplo
// (barras/roteiro/cards/matriz). A foto do banco ou da pessoa passa
// pelo recorte aqui no navegador: flood-fill a partir das bordas sobre
// o fundo claro/sólido, preservando partes claras internas. Se o
// recorte não for confiável, a foto entra como cartão arredondado.
const EDU = { fundo: '#f3f5fa', tinta: '#16213e', azul: '#2f6fe4', suave: '#e8effc', borda: '#d9e3f4', cinza: '#5b6b8c', estrela: '#df7a4b' };
const recortesEdu = new WeakMap();
function recortarFotoEdu(img) {
  if (!img) return Promise.resolve(null);
  if (!recortesEdu.has(img)) recortesEdu.set(img, (async () => {
    try {
      const k = Math.min(1, 720 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(2, Math.round(img.naturalWidth * k)), h = Math.max(2, Math.round(img.naturalHeight * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const c = cv.getContext('2d', { willReadFrequently: true });
      c.drawImage(img, 0, 0, w, h);
      const dados = c.getImageData(0, 0, w, h), px = dados.data;
      // Já transparente (PNG recortado da pessoa): usa como está.
      if (px[3] < 250 || px[(w - 1) * 4 + 3] < 250) return { img, recortou: true };
      const cantos = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
      const fundo = [0, 1, 2].map((ch) => cantos.reduce((t, o) => t + px[o + ch], 0) / 4);
      const parecido = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) {
        const o = i * 4;
        parecido[i] = Math.max(Math.abs(px[o] - fundo[0]), Math.abs(px[o + 1] - fundo[1]), Math.abs(px[o + 2] - fundo[2])) <= 34 ? 1 : 0;
      }
      const fora = new Uint8Array(w * h), pilha = [];
      const empurrar = (x, y) => { const i = y * w + x; if (parecido[i] && !fora[i]) { fora[i] = 1; pilha.push(i); } };
      for (let x = 0; x < w; x++) { empurrar(x, 0); empurrar(x, h - 1); }
      for (let y = 0; y < h; y++) { empurrar(0, y); empurrar(w - 1, y); }
      while (pilha.length) {
        const i = pilha.pop(), x = i % w, y = (i / w) | 0;
        if (x > 0) empurrar(x - 1, y);
        if (x < w - 1) empurrar(x + 1, y);
        if (y > 0) empurrar(x, y - 1);
        if (y < h - 1) empurrar(x, y + 1);
      }
      let transparentes = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
      const mascara = c.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        if (fora[i]) { transparentes++; continue; }
        mascara.data[i * 4 + 3] = 255;
        const x = i % w, y = (i / w) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      const razao = transparentes / (w * h);
      if (razao < 0.06 || razao > 0.94 || x1 <= x0 || y1 <= y0) return { img, recortou: false };
      const mcv = document.createElement('canvas'); mcv.width = w; mcv.height = h;
      const mc = mcv.getContext('2d'); mc.putImageData(mascara, 0, 0);
      const suave = document.createElement('canvas'); suave.width = w; suave.height = h;
      const sc = suave.getContext('2d');
      try { sc.filter = 'blur(2px)'; } catch { /* sem blur: borda seca */ }
      sc.drawImage(mcv, 0, 0);
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(suave, 0, 0);
      const pad = 12, cx0 = Math.max(0, x0 - pad), cy0 = Math.max(0, y0 - pad);
      const corte = document.createElement('canvas');
      corte.width = Math.min(w, x1 + pad + 1) - cx0; corte.height = Math.min(h, y1 + pad + 1) - cy0;
      corte.getContext('2d').drawImage(cv, cx0, cy0, corte.width, corte.height, 0, 0, corte.width, corte.height);
      return { img: corte, recortou: true };
    } catch { return { img, recortou: false }; }
  })());
  return recortesEdu.get(img);
}
function estrelaEdu(ctx, cx, cy, r, cor) {
  ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = r * 0.15; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2, r2 = i % 2 ? r * 0.82 : r;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r * 0.3, cy + Math.sin(ang) * r * 0.3);
    ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
    ctx.stroke();
  }
  ctx.restore();
}
async function slotEdu(ctx, foto, x, y, w, h, icone, azul) {
  const rec = foto ? await recortarFotoEdu(foto) : null;
  if (rec?.recortou) {
    const im = rec.img, kw = im.naturalWidth || im.width, kh = im.naturalHeight || im.height;
    const k = Math.min(w / kw, h / kh), dw = kw * k, dh = kh * k;
    ctx.save(); ctx.shadowColor = 'rgba(22,33,62,.22)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 16;
    ctx.drawImage(im, x + (w - dw) / 2, y + h - dh, dw, dh); ctx.restore();
  } else if (foto) {
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 32); ctx.clip();
    cobrirImg(ctx, foto, x, y, w, h); ctx.restore();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 32); ctx.strokeStyle = EDU.borda; ctx.lineWidth = 2; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = EDU.suave; ctx.fill();
    const im = await iconeImg(icone || 'sparkles', azul, 1.4);
    const tam = Math.min(w, h) * 0.46;
    if (im) ctx.drawImage(im, x + (w - tam) / 2, y + (h - tam) / 2, tam, tam);
  }
}
function pilulaEdu(ctx, txt, destaque, cx, y, corpo, azul) {
  ctx.font = `700 31px ${corpo}`;
  const wTxt = ctx.measureText(txt).width, wDest = destaque ? ctx.measureText(` ${destaque}`).width : 0;
  const w = wTxt + wDest + 64, h = 62, x = cx - w / 2;
  ctx.save(); ctx.shadowColor = 'rgba(22,33,62,.10)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.strokeStyle = EDU.borda; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = EDU.tinta; ctx.fillText(txt, x + 32, y + h / 2 + 2);
  if (destaque) { ctx.fillStyle = azul; ctx.fillText(` ${destaque}`, x + 32 + wTxt, y + h / 2 + 2); }
  return h;
}
function rotuloEdu(ctx, txt, x, y, cor, mono, alinhar = 'left') {
  ctx.font = `600 25px ${mono}`; ctx.fillStyle = cor; ctx.textAlign = alinhar; ctx.textBaseline = 'top';
  espacar(ctx, 5); ctx.fillText(maiusc(txt), x, y); espacar(ctx, 0);
}
function painelEdu(ctx, p, x, y, w, info, azul) {
  const { corpo, mono } = info;
  const ix = x + 44, iw = w - 88;
  let alt = 36 + (p.rotulo ? 52 : 0);
  const medidas = {};
  if (p.variante === 'barras') alt += p.linhas.length * 62;
  else if (p.variante === 'roteiro') {
    medidas.linhas = p.linhas.map((l) => caber(ctx, l.texto, 600, corpo, 32, iw - 210, 120, 1.3));
    alt += medidas.linhas.reduce((t, L) => t + Math.max(52, L.alt) + 24, -24);
  } else if (p.variante === 'cards') {
    medidas.cards = p.cards.map((c) => ({ tit: caber(ctx, c.titulo, 800, corpo, 35, iw / 2 - 76, 92, 1.15), txt: caber(ctx, c.texto, 600, corpo, 31, iw / 2 - 76, 120, 1.28) }));
    alt += Math.max(...medidas.cards.map((c) => c.tit.alt + c.txt.alt)) + 68;
  } else if (p.variante === 'matriz') {
    medidas.intro = p.intro ? caber(ctx, p.intro, 600, corpo, 34, iw, 96, 1.3) : null;
    alt += (medidas.intro ? medidas.intro.alt + 26 : 0) + p.linhas.length * 92 - 18;
  }
  medidas.conclusao = p.conclusao ? caber(ctx, p.conclusao, 600, corpo, 32, iw - 60, 110, 1.3) : null;
  if (medidas.conclusao) alt += medidas.conclusao.alt + 70;
  alt += 36;
  // Painel alto demais encolhe inteiro para nunca invadir o rodapé.
  const encolhe = y + alt > 1190 ? (1190 - y) / alt : 1;
  if (encolhe < 1) { ctx.save(); ctx.translate(x + w / 2, y); ctx.scale(encolhe, encolhe); ctx.translate(-(x + w / 2), -y); }
  ctx.save(); ctx.shadowColor = 'rgba(22,33,62,.10)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
  ctx.beginPath(); ctx.roundRect(x, y, w, alt, 40); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, y, w, alt, 40); ctx.strokeStyle = EDU.borda; ctx.lineWidth = 2; ctx.stroke();
  let cy = y + 36;
  if (p.rotulo) { rotuloEdu(ctx, p.rotulo, ix, cy, azul, mono); cy += 52; }
  if (p.variante === 'barras') {
    const max = Math.max(...p.linhas.map((l) => l.valor), 1);
    for (const l of p.linhas) {
      const nome = caber(ctx, l.nome, 700, corpo, 32, 280, 44, 1.15);
      escrever(ctx, nome, ix, cy + 2, EDU.tinta, 700, corpo);
      const tx = ix + 306, tw = iw - 306 - 84;
      ctx.beginPath(); ctx.roundRect(tx, cy + 4, tw, 34, 17); ctx.fillStyle = EDU.suave; ctx.fill();
      ctx.beginPath(); ctx.roundRect(tx, cy + 4, Math.max(34, tw * l.valor / max), 34, 17); ctx.fillStyle = azul; ctx.fill();
      ctx.font = `800 36px ${corpo}`; ctx.fillStyle = azul; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText(String(l.valor), ix + iw, cy);
      cy += 62;
    }
  } else if (p.variante === 'roteiro') {
    p.linhas.forEach((l, k) => {
      ctx.font = `700 27px ${mono}`;
      const tw = ctx.measureText(l.tempo).width + 40;
      ctx.beginPath(); ctx.roundRect(ix, cy, tw, 50, 14); ctx.fillStyle = EDU.suave; ctx.fill();
      ctx.fillStyle = azul; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(l.tempo, ix + tw / 2, cy + 27);
      escrever(ctx, medidas.linhas[k], ix + 210, cy + 4, EDU.tinta, 600, corpo);
      cy += Math.max(52, medidas.linhas[k].alt) + 24;
    });
  } else if (p.variante === 'cards') {
    const cw = (iw - 24) / 2, ch = alt - (cy - y) - 36 - (medidas.conclusao ? medidas.conclusao.alt + 70 : 0);
    p.cards.forEach((c, k) => {
      const cx = ix + k * (cw + 24);
      ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 26);
      ctx.fillStyle = c.destaque ? EDU.suave : '#f1f4fa'; ctx.fill();
      escrever(ctx, medidas.cards[k].tit, cx + cw / 2, cy + 28, c.destaque ? azul : EDU.tinta, 800, corpo, 'center');
      escrever(ctx, medidas.cards[k].txt, cx + cw / 2, cy + 28 + medidas.cards[k].tit.alt + 12, '#2a3757', 600, corpo, 'center');
    });
    cy += ch;
  } else if (p.variante === 'matriz') {
    if (medidas.intro) { escrever(ctx, medidas.intro, ix, cy, EDU.tinta, 600, corpo); cy += medidas.intro.alt + 26; }
    for (const l of p.linhas) {
      const nome = caber(ctx, l.nome, 800, corpo, 34, 168, 46, 1.15);
      escrever(ctx, nome, ix, cy + 16, EDU.tinta, 800, corpo);
      const cw = (iw - 178 - 20) / 2;
      l.celulas.forEach((cel, k) => {
        const cx = ix + 178 + k * (cw + 20), dest = k === l.celulas.length - 1;
        ctx.beginPath(); ctx.roundRect(cx, cy, cw, 74, 18);
        ctx.fillStyle = dest ? EDU.suave : '#f1f4fa'; ctx.fill();
        const t = caber(ctx, cel, dest ? 700 : 600, corpo, 30, cw - 32, 42, 1.15);
        escrever(ctx, t, cx + cw / 2, cy + (74 - t.alt) / 2, dest ? azul : EDU.tinta, dest ? 700 : 600, corpo, 'center');
      });
      cy += 92;
    }
  }
  if (medidas.conclusao) {
    cy += 26;
    ctx.beginPath(); ctx.roundRect(ix, cy, iw, medidas.conclusao.alt + 44, 22);
    ctx.fillStyle = EDU.suave; ctx.fill();
    escrever(ctx, medidas.conclusao, ix + 30, cy + 22, EDU.tinta, 600, corpo);
  }
  if (encolhe < 1) ctx.restore();
  return alt * encolhe;
}
function rodapeEdu(ctx, info, azul) {
  const { W, H, i, total, handle, logo, corpo } = info, M = 64, y = H - 46 - 72;
  ctx.save(); ctx.beginPath(); ctx.arc(M + 29, y + 36, 29, 0, Math.PI * 2); ctx.clip();
  if (logo) cobrirImg(ctx, logo, M, y + 7, 58, 58);
  else { ctx.fillStyle = EDU.suave; ctx.fillRect(M, y + 7, 58, 58); }
  ctx.restore();
  if (!logo) {
    ctx.font = `800 28px ${corpo}`; ctx.fillStyle = azul; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((handle || '?').replace('@', '').charAt(0).toUpperCase(), M + 29, y + 38);
  }
  ctx.font = `700 31px ${corpo}`; ctx.fillStyle = EDU.tinta; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let handleTxt = handle;
  if (ctx.measureText(handleTxt).width > 330) ctx.font = `700 25px ${corpo}`;
  while (handleTxt.length > 4 && ctx.measureText(handleTxt).width > 330) handleTxt = handleTxt.slice(0, -2).trimEnd() + '…';
  ctx.fillText(handleTxt, M + 78, y + 38);
  const fimHandle = M + 78 + ctx.measureText(handleTxt).width;
  let px = Math.max(W / 2 - (total * 15 + (total - 1) * 12 + 43) / 2, fimHandle + 34);
  for (let k = 0; k < total; k++) {
    const w = k === i ? 58 : 15;
    ctx.beginPath(); ctx.roundRect(px, y + 30, w, 13, 7);
    ctx.fillStyle = k === i ? azul : '#c3d2ec'; ctx.fill();
    px += w + 12;
  }
  if (i < total - 1) {
    ctx.beginPath(); ctx.arc(W - M - 36, y + 36, 36, 0, Math.PI * 2); ctx.fillStyle = EDU.tinta; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(W - M - 50, y + 36); ctx.lineTo(W - M - 24, y + 36);
    ctx.moveTo(W - M - 36, y + 24); ctx.lineTo(W - M - 23, y + 36); ctx.lineTo(W - M - 36, y + 48); ctx.stroke();
  }
}
async function desenharEducacional(ctx, info) {
  const { r, s, i, total, W, H, corpo, disp, mono, foto } = info;
  // Identidade aprovada do template fica fixa, como Editorial e
  // Panorâmico: a paleta do formulário não repinta o educacional.
  const azul = EDU.azul;
  const M = 64, larg = W - 2 * M;
  ctx.fillStyle = EDU.fundo; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#d5ddef';
  for (let y = 13; y < H; y += 26) for (let x = 13; x < W; x += 26) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
  if (s.tipo === 'capa') {
    estrelaEdu(ctx, W / 2, 96, 48, EDU.estrela);
    const tit = caber(ctx, s.titulo, 800, disp, 92, 940, 220, 1.05);
    escrever(ctx, tit, W / 2, 168, EDU.tinta, 800, disp, 'center');
    const sub = caber(ctx, s.subtitulo, 700, corpo, 52, 900, 130, 1.2);
    escreverRico(ctx, sub, W / 2 - 450, 168 + tit.alt + 32, EDU.tinta, azul, s.destaque || '', 700, corpo, 'center');
    const itens = r.slides || [], cols = itens.length <= 3 ? Math.max(1, itens.length) : 3;
    const linhasGrade = Math.ceil(itens.length / cols);
    const fotoH = linhasGrade > 2 ? 168 : 238, itemW = 296;
    let gy = 168 + tit.alt + 32 + sub.alt + 56;
    for (let k = 0; k < itens.length; k++) {
      const linha = Math.floor(k / cols), naLinha = Math.min(cols, itens.length - linha * cols);
      const x0 = W / 2 - (naLinha * itemW + (naLinha - 1) * 26) / 2;
      const x = x0 + (k % cols) * (itemW + 26), y = gy + linha * (fotoH + 102);
      const fotoItem = await fotoDoSlide(r, { tipo: 'miolo', ...itens[k] }, k + 1, info.m, null);
      await slotEdu(ctx, fotoItem, x, y, itemW, fotoH, itens[k].icone, azul);
      const nome = caber(ctx, itens[k].titulo, 700, corpo, 31, 230, 40, 1.1).linhas[0];
      ctx.font = `700 31px ${corpo}`;
      const destPill = itens[k].destaque && ctx.measureText(`${nome} ${itens[k].destaque}`).width <= 262 ? itens[k].destaque : '';
      pilulaEdu(ctx, nome, destPill, x + itemW / 2, y + fotoH + 18, corpo, azul);
    }
  } else if (s.tipo === 'miolo') {
    const nome = s.destaque && s.titulo.toLowerCase().endsWith(s.destaque.toLowerCase()) ? s.titulo.slice(0, s.titulo.length - s.destaque.length).trim() : s.titulo;
    ctx.font = `800 90px ${disp}`;
    const wNome = ctx.measureText(nome).width, wDest = s.destaque ? ctx.measureText(` ${s.destaque}`).width : 0;
    const escala = Math.min(1, 740 / Math.max(1, wNome + wDest));
    const tamTit = Math.round(90 * escala);
    estrelaEdu(ctx, W / 2 - (wNome + wDest) * escala / 2 - 72, 92, 44, EDU.estrela);
    ctx.font = `800 ${tamTit}px ${disp}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const xTit = W / 2 - (wNome + wDest) * escala / 2;
    ctx.fillStyle = EDU.tinta; ctx.fillText(nome, xTit, 48);
    if (s.destaque) { ctx.fillStyle = azul; ctx.fillText(` ${s.destaque}`, xTit + wNome * escala, 48); }
    let y = 48 + tamTit + 26;
    y += pilulaEdu(ctx, s.tag || r.formato || 'Exemplo', '', W / 2, y, corpo, azul) + 30;
    const desc = caber(ctx, s.texto, 600, corpo, 38, 920, 120, 1.3);
    escreverRico(ctx, desc, W / 2 - 460, y, '#2a3757', azul, s.destaque, 600, corpo, 'center');
    y += desc.alt + 32;
    const pedidoTxt = s.pedido || s.antes || s.texto;
    const pedido = caber(ctx, pedidoTxt, 600, corpo, 35, larg - 398 - 18 - 80, 260, 1.32);
    const balaoH = pedido.alt + 108, fotoH = Math.max(300, balaoH);
    await slotEdu(ctx, foto, M, y, 398, fotoH, s.icone, azul);
    const bx = M + 398 + 18, bw = larg - 398 - 18;
    ctx.save(); ctx.shadowColor = 'rgba(22,33,62,.10)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
    ctx.beginPath(); ctx.roundRect(bx, y + (fotoH - balaoH) / 2, bw, balaoH, 38); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.roundRect(bx, y + (fotoH - balaoH) / 2, bw, balaoH, 38); ctx.strokeStyle = EDU.borda; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(bx - 2, y + fotoH / 2); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-16, -16, 32, 32); ctx.restore();
    rotuloEdu(ctx, s.pedido_rotulo || 'Teu pedido', bx + 40, y + (fotoH - balaoH) / 2 + 34, EDU.cinza, mono);
    escrever(ctx, pedido, bx + 40, y + (fotoH - balaoH) / 2 + 78, EDU.tinta, 600, corpo);
    y += fotoH + 30;
    const painel = s.painel || (s.antes
      ? { variante: 'cards', rotulo: 'Na prática', cards: [{ titulo: 'Antes', texto: s.antes }, { titulo: 'Agora', texto: s.texto, destaque: true }] }
      : { variante: 'cards', rotulo: 'Na prática', cards: [{ titulo: s.titulo, texto: s.texto, destaque: true }, { titulo: 'Próximo passo', texto: r.final?.cta || 'Salva esse post' }] });
    painelEdu(ctx, painel, M, y, larg, info, azul);
  } else {
    estrelaEdu(ctx, W / 2, 86, 40, EDU.estrela);
    const tit = caber(ctx, s.titulo, 800, disp, 82, 940, 180, 1.05);
    escrever(ctx, tit, W / 2, 142, EDU.tinta, 800, disp, 'center');
    const linhas = r.slides || [];
    const listaY = 142 + tit.alt + 34, linhaH = Math.min(124, Math.max(92, 620 / Math.max(1, linhas.length)));
    ctx.save(); ctx.shadowColor = 'rgba(22,33,62,.10)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 14;
    ctx.beginPath(); ctx.roundRect(M, listaY, larg, linhas.length * linhaH + 36, 40); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.roundRect(M, listaY, larg, linhas.length * linhaH + 36, 40); ctx.strokeStyle = EDU.borda; ctx.lineWidth = 2; ctx.stroke();
    for (let k = 0; k < linhas.length; k++) {
      const ly = listaY + 18 + k * linhaH;
      if (k) { ctx.beginPath(); ctx.moveTo(M + 44, ly); ctx.lineTo(W - M - 44, ly); ctx.strokeStyle = '#e6ecf7'; ctx.lineWidth = 2; ctx.stroke(); }
      const fotoItem = await fotoDoSlide(r, { tipo: 'miolo', ...linhas[k] }, k + 1, info.m, null);
      await slotEdu(ctx, fotoItem, M + 36, ly + 8, 128, linhaH - 16, linhas[k].icone, azul);
      const nome = caber(ctx, linhas[k].titulo, 800, corpo, 36, 196, 88, 1.15);
      escrever(ctx, nome, M + 192, ly + (linhaH - nome.alt) / 2, EDU.tinta, 800, corpo);
      const desc = caber(ctx, linhas[k].tag || linhas[k].texto, 600, corpo, 33, larg - 192 - 196 - 72, linhaH - 24, 1.28);
      escrever(ctx, desc, M + 416, ly + (linhaH - desc.alt) / 2, '#2a3757', 600, corpo);
    }
    const ctaY = listaY + linhas.length * linhaH + 36 + 34;
    await slotEdu(ctx, foto, M, ctaY, 280, 250, s.icone || 'bookmark', azul);
    ctx.font = `800 47px ${corpo}`;
    const ctaTxt = s.cta || 'Salva esse post', bw = ctx.measureText(ctaTxt).width + 88;
    ctx.save(); ctx.shadowColor = 'rgba(47,111,228,.36)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 16;
    ctx.beginPath(); ctx.roundRect(M + 316, ctaY + 6, bw, 104, 30); ctx.fillStyle = azul; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.roundRect(M + 316, ctaY + 6, bw, 104, 30); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ctaTxt, M + 316 + bw / 2, ctaY + 60);
    const txt = caber(ctx, s.texto, 600, corpo, 34, larg - 316 - 20, 130, 1.32);
    escrever(ctx, txt, M + 316, ctaY + 140, '#2a3757', 600, corpo);
  }
  rodapeEdu(ctx, info, azul);
}

async function desenharSlide2027(cv, r, i, m, fotoEscolhida, estilo) {
  const W = 1080, H = 1350, M = 88; cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const lista = slidesDe(r), s = lista[i];
  const info = {
    r, s, i, total: lista.length, W, H, M,
    disp: fonteDe('--drive-font-display'), corpo: fonteDe('--drive-font-body'),
    mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
    serif: "Georgia, 'Times New Roman', serif",
    marca: marcaDe(r), handle: handleDe(r),
    logo: await carregarImg(m.logo),
    foto: await fotoDoSlide(r, s, i, m, fotoEscolhida), m,
  };
  if (estilo === 'panoramico') await desenharPanoramico(ctx, info);
  else if (estilo === 'editorial') await desenharEditorial(ctx, info);
  else if (estilo === 'educacional') await desenharEducacional(ctx, info);
  else await desenharBento(ctx, info);
  return cv;
}

async function desenharSlide(cv, r, i, S, m, fotoEscolhida, estilo = 'versao-boa') {
  if (estilo !== 'versao-boa') return desenharSlide2027(cv, r, i, m, fotoEscolhida, estilo);
  const W = 1080, H = 1350, M = 88; cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), disp = fonteDe('--drive-font-display'), corpo = fonteDe('--drive-font-body');
  const lista = slidesDe(r), s = lista[i], total = lista.length;
  const logo = await carregarImg(m.logo);
  const dataImg = (im) => (im?.b64 ? `data:${im.tipo || 'image/jpeg'};base64,${im.b64}` : null);
  const indiceCapa = Number.isInteger(r.foto_usuario) ? r.foto_usuario : 0;
  const fotoCapa = await carregarImg(fotoEscolhida || m.imagens?.[indiceCapa] || dataImg(r.imagem));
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
      // Mesmo fundo atrás do bloco de título que a capa com foto tem: sem
      // ele, forma clara do SVG (lavanda) engole o subtítulo suave.
      const g2 = ctx.createLinearGradient(0, Math.max(0, yTit - 280), 0, yTit + 30);
      g2.addColorStop(0, S.fundo + '00'); g2.addColorStop(1, S.fundo);
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W, yTit + 30);
      ctx.fillStyle = S.fundo; ctx.fillRect(0, yTit + 30, W, H);
    }
    ctx.fillStyle = S.destaque; ctx.fillRect(M, yTit - 44, 120, 12);
    escrever(ctx, tit, M, yTit, S.texto, 800, disp);
    escrever(ctx, sub, M, base - sub.alt, S.suave, 500, corpo);
    pilula(ctx, 'Arraste  →', W - M - 260, H - M - 84, S, corpo);
  } else if (s.tipo === 'miolo') {
    decorar(ctx, S, i, W, H, s.elemento);
    // Foto do slide: a da pessoa (da 2ª em diante) ou a que a IA gerou para este slide
    const fotosDela = (m.imagens || []).slice(1);
    const comparar = !!s.antes;
    const indiceFoto = Number.isInteger(s.foto_usuario) ? s.foto_usuario : null;
    const fotoUsuario = indiceFoto === null ? fotosDela[i - 1] : m.imagens?.[indiceFoto];
    const foto = await carregarImg(fotoEscolhida || fotoUsuario || dataImg(s.imagem));
    const passo = r.formato === 'Passo a passo';
    // Cabeçalho: número grande, o selo do ícone e a etiqueta do formato
    ctx.font = `800 120px ${disp}`; ctx.fillStyle = alfa(S.destaque, 0.9); ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(String(i).padStart(2, '0'), M - 4, M - 6);
    const rot = passo ? `Passo ${i}` : r.formato === 'Erro x certo' ? 'Erro x certo' : r.formato === 'Mito x verdade' ? 'Mito x verdade' : '';
    if (rot) { ctx.font = `700 30px ${corpo}`; const w = ctx.measureText(rot).width + 48; ctx.beginPath(); ctx.roundRect(M + 190, M + 34, w, 60, 30); ctx.strokeStyle = alfa(S.destaque, 0.6); ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = S.texto; ctx.textBaseline = 'middle'; ctx.fillText(rot, M + 214, M + 66); }
    // Mede tudo antes de desenhar: o bloco (foto, título e cards) fica no centro, sem metade vazia no slide
    const topo = M + 170, fim = H - M - 60, larg = W - 2 * M;
    const fh = foto ? (comparar ? 300 : 380) : 0;
    const tit = caber(ctx, s.titulo, 800, disp, foto ? 62 : 78, larg, foto ? 165 : 255, 1.06);
    const livre = fim - topo - (foto ? fh + 44 : 0) - tit.alt - 40;
    let a, b, ha, hb, txt, corpoH;
    if (comparar) {
      a = caber(ctx, s.antes, 500, corpo, foto ? 38 : 44, larg - 180, livre * 0.4 - 64, 1.28);
      b = caber(ctx, s.texto, 600, corpo, foto ? 40 : 47, larg - 180, livre * 0.6 - 88, 1.3);
      ha = Math.max(132, a.alt + 64); hb = Math.max(132, b.alt + 64); corpoH = ha + 24 + hb;
    } else {
      txt = caber(ctx, s.texto, 400, corpo, foto ? 41 : 47, larg - 96, livre - 96, 1.36); corpoH = txt.alt + 96;
    }
    let y = topo + Math.max(0, (fim - topo - ((foto ? fh + 44 : 0) + tit.alt + 40 + corpoH)) / 2);
    if (foto) {
      ctx.save(); ctx.beginPath(); ctx.roundRect(M, y, larg, fh, 40); ctx.clip(); cobrirImg(ctx, foto, M, y, larg, fh); ctx.restore();
      await selo(ctx, s.icone || 'sparkles', s.selo?.posicao === 'esquerda' ? M + 24 : W - M - 140, y + fh - 140, 116, S.destaque, tinta(S.destaque), s.selo?.forma);
      y += fh + 44;
    } else {
      // Sem foto: o ícone do slide em grande, apagado no fundo, e o selo no topo
      const marca = await iconeImg(s.icone || 'sparkles', alfa(S.destaque, 0.1), 1.2);
      if (marca) ctx.drawImage(marca, i % 2 ? -60 : W - 520, H - 640, 580, 580);
      await selo(ctx, s.icone || 'sparkles', s.selo?.posicao === 'esquerda' ? M + 190 : W - M - 180, s.selo?.posicao === 'esquerda' ? M + 108 : M - 10, s.selo?.posicao === 'esquerda' ? 124 : 180, S.destaque, tinta(S.destaque), s.selo?.forma);
    }
    escreverRico(ctx, tit, M, y, S.texto, S.destaque, s.destaque, 800, disp, s.layout === 'centrado' ? 'center' : s.layout === 'espelhado' ? 'right' : 'left');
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
      ctx.fillStyle = S.destaque; ctx.beginPath(); ctx.roundRect(s.layout === 'espelhado' ? W - M - 10 : M, y + 36, 10, corpoH - 72, 5); ctx.fill();
      escrever(ctx, txt, s.layout === 'centrado' ? W / 2 : s.layout === 'espelhado' ? W - M - 56 : M + 56, y + 48, S.texto, 400, corpo, s.layout === 'centrado' ? 'center' : s.layout === 'espelhado' ? 'right' : 'left');
    }
    progresso(ctx, i, total, S, W, H, M);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, S.fundo2); g.addColorStop(1, S.fundo); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    decorar(ctx, S, i, W, H);
    const tit = caber(ctx, s.titulo, 800, disp, 100, W - 2 * M - 80, 420, 1.05);
    const txt = caber(ctx, s.texto, 400, corpo, 46, W - 2 * M - 120, 300, 1.35);
    const alto = 200 + 50 + tit.alt + 40 + txt.alt + 70 + 84, y0 = (H - alto) / 2;
    const fotoFim = await carregarImg(fotoEscolhida || m.imagens?.[1] || m.imagens?.[0]);
    if (fotoFim) {
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, y0 + 100, 100, 0, Math.PI * 2); ctx.clip(); cobrirImg(ctx, fotoFim, W / 2 - 100, y0, 200, 200); ctx.restore();
      ctx.beginPath(); ctx.arc(W / 2, y0 + 100, 104, 0, Math.PI * 2); ctx.strokeStyle = S.destaque; ctx.lineWidth = 8; ctx.stroke();
    } else await selo(ctx, s.icone || (/whats|chame|mensagem|contato/i.test(s.cta) ? 'message-circle' : /salv/i.test(s.cta) ? 'bookmark' : 'sparkles'), W / 2 - 100, y0, 200, S.destaque, tinta(S.destaque), 'circulo');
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
  const sets = setsDisponiveis(r), atual = C.lembrado('ia-carrossel-set');
  const set = sets[atual] ? atual : Object.keys(sets)[0];
  const estilo = estiloCarrosselDe(r);
  const n = slidesDe(r).length;
  const preencha = JSON.stringify([r.capa, r.slides, r.final]).includes('[preencha');
  const capaFoto = Number(r.foto_usuario) >= 0;
  const fotosSlides = (r.slides || []).filter((s) => Number(s.foto_usuario) >= 0).length;
  return `<section class="card pad ia-car"${rascunho ? ` data-rascunho="${rascunho}"` : ''}>
      <div class="ia-lp-cab"><div><span class="rotulo">${rascunho ? 'Rascunho de hoje · espera a sua aprovação' : 'Carrossel pronto'}</span><h2>${esc(r.titulo)}</h2>
        <p class="fraco">${n} slides · ${esc(r.formato || '')} · estilo ${esc(ESTILOS_CARROSSEL[estilo])} · ${capaFoto ? 'capa com uma foto sua' : r.imagem?.fonte === 'ia' ? 'capa com arte de IA' : r.imagem?.fonte === 'banco' ? 'capa com foto de banco' : r.svg ? 'capa com ilustração da IA' : 'capa só com texto'}${fotosSlides ? ` · ${fotosSlides} ${fotosSlides === 1 ? 'foto sua em um slide' : 'fotos suas em slides'}` : ''}</p></div>
        <div class="acoes">${rascunho ? `<button class="btn acao" data-aprovar>${ic('check')}Aprovar e baixar</button><button class="btn fantasma" data-descartar>Descartar</button>`
          : `<button class="btn acao" data-png>${ic('download')}Baixar PNGs</button>`}<button class="btn" data-legenda>${ic('copy')}Copiar legenda</button></div></div>
      <div class="car-sets car-estilos" role="group" aria-label="Estilo visual do carrossel">${Object.entries(ESTILOS_CARROSSEL).map(([k, v]) => `<button class="btn pequeno" type="button" data-estilo-visual="${k}" aria-pressed="${k === estilo}">${esc(v)}</button>`).join('')}</div>
      <div class="car-sets" data-sets-row role="group" aria-label="Visual dos slides"${estilo === 'versao-boa' ? '' : ' hidden'}>${Object.entries(sets).map(([k, v]) => `<button class="btn pequeno car-set" type="button" data-set="${k}" aria-pressed="${k === set}"><i style="background:${v.fundo};box-shadow:inset -10px 0 0 ${v.destaque}"></i>${esc(v.nome)}</button>`).join('')}</div>
      <div class="car-slides" tabindex="0" aria-label="Slides do carrossel">${Array.from({ length: n }, (_, i) => `<canvas class="car-slide" width="1080" height="1350" aria-label="Slide ${i + 1} de ${n}"></canvas>`).join('')}</div>
      ${r.avisoMidia ? `<p class="fraco">${esc(r.avisoMidia)}</p>` : ''}
      ${preencha ? '<p class="fraco">O que está marcado como <mark class="preencha">[preencha: …]</mark> você não contou nas respostas: troque em "Editar os textos" antes de postar.</p>' : ''}
      <details class="car-editar"><summary>${ic('square-pen')}Editar textos e imagens</summary>
        <div class="campo"><label>Marca e @ nos slides</label>
          <input type="text" data-marca value="${esc(marcaDe(r))}" placeholder="Nome da marca" aria-label="Nome da marca nos slides" maxlength="60">
          <input type="text" data-handle value="${esc(r.instagram || r.handle || C.lembrado('ia-carrossel-briefing')?.instagram || '')}" placeholder="@seuperfil (sem @, entra o nome da marca)" aria-label="Instagram nos slides" maxlength="120"></div>
        ${slidesDe(r).map((s, i) => `<div class="campo"><label>${i === 0 ? 'Capa' : i === n - 1 ? 'Final' : `Slide ${i + 1}`}</label>
          <input type="text" data-ed="${i}" data-k="titulo" value="${esc(s.titulo)}" placeholder="Título" aria-label="Título do slide ${i + 1}" maxlength="90">
          <textarea rows="2" data-ed="${i}" data-k="${s.tipo === 'capa' ? 'subtitulo' : 'texto'}" placeholder="${s.tipo === 'capa' ? 'Subtítulo da capa' : s.tipo === 'final' ? 'Texto final' : 'Texto do slide'}" aria-label="Texto do slide ${i + 1}" maxlength="260">${esc(s.tipo === 'capa' ? s.subtitulo : s.texto)}</textarea>
          ${s.antes ? `<textarea rows="2" data-ed="${i}" data-k="antes" placeholder="Antes (opcional)" aria-label="Texto de antes do slide ${i + 1}" maxlength="160">${esc(s.antes)}</textarea>` : ''}
          ${s.tipo === 'final' ? `<input type="text" data-ed="${i}" data-k="cta" value="${esc(s.cta)}" placeholder="Chamada final" aria-label="Chamada final" maxlength="40">` : ''}
          <div class="car-foto" data-foto-box="${i}">
            <img data-foto-preview alt="Prévia da imagem do slide ${i + 1}" hidden>
            <label class="btn pequeno">${ic('image')}Escolher imagem para este slide<input type="file" accept="image/png,image/jpeg,image/webp" data-foto-slide="${i}" hidden></label>
            <button class="btn pequeno fantasma" type="button" data-tirar-foto="${i}" hidden>Remover imagem</button>
            <small class="fraco">A imagem escolhida substitui a foto gerada neste slide.</small>
          </div></div>`).join('')}</details>
      <div class="car-legenda"><h3 class="ia-sec">Legenda</h3><p>${marcarPreencha(r.legenda)}</p><p class="fraco">${esc((r.hashtags || []).join(' '))}</p></div>
      <p class="fraco">Para postar: no Instagram, toque em + › Post e escolha os PNG na ordem. Para agendar a semana, a <a href="#/jornada/carrosseis/1">jornada de carrosséis</a> mostra como.</p>
    </section>`;
}
function ligarCarrossel(saida, r, aoAprovar) {
  const sec = saida.querySelector('.ia-car');
  if (!sec) return;
  const sets = setsDisponiveis(r);
  const fotosEscolhidas = new Map();
  let chave = sec.querySelector('[data-set][aria-pressed="true"]')?.dataset.set || Object.keys(sets)[0];
  let estilo = sec.querySelector('[data-estilo-visual][aria-pressed="true"]')?.dataset.estiloVisual || estiloCarrosselDe(r);
  const canvases = [...sec.querySelectorAll('.car-slide')];
  const pintar = (i) => desenharSlide(canvases[i], r, i, sets[chave], midia(), fotosEscolhidas.get(i), estilo);
  const tudo = async () => { const disp = fonteDe('--drive-font-display'), corpo = fonteDe('--drive-font-body'); await Promise.all([document.fonts?.load(`800 60px ${disp}`), document.fonts?.load(`900 60px ${disp}`), document.fonts?.load(`400 40px ${corpo}`), document.fonts?.load(`700 40px ${corpo}`), document.fonts?.load('italic 600 60px Georgia'), document.fonts?.load('700 30px "JetBrains Mono"')].map((p) => p?.catch(() => null))); await Promise.all(canvases.map((_, i) => pintar(i))); };
  tudo();
  const legenda = () => `${r.legenda}\n\n${(r.hashtags || []).join(' ')}`;
  const baixarPNGs = async () => {
    await tudo();
    const arquivos = await Promise.all(canvases.map(async (c, i) => ({ nome: `${String(i + 1).padStart(2, '0')}.png`, dados: new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, 'image/png'))).arrayBuffer()) })));
    arquivos.push({ nome: 'legenda.txt', dados: new TextEncoder().encode(legenda()) });
    baixar(zip(arquivos), `${slug(r.titulo || 'carrossel')}.zip`);
  };
  sec.onclick = async (e) => {
    const tirarFoto = e.target.closest('[data-tirar-foto]');
    if (tirarFoto) {
      const i = Number(tirarFoto.dataset.tirarFoto), box = sec.querySelector(`[data-foto-box="${i}"]`);
      fotosEscolhidas.delete(i);
      box.querySelector('[data-foto-preview]').hidden = true;
      tirarFoto.hidden = true;
      pintar(i);
      return;
    }
    const ev = e.target.closest('[data-estilo-visual]');
    if (ev) {
      estilo = ev.dataset.estiloVisual;
      r.estilo_visual = estilo;
      if (!sec.dataset.rascunho) { try { C.lembrar('ia-carrossel-resultado', r); } catch { /* sem espaço */ } }
      sec.querySelectorAll('[data-estilo-visual]').forEach((x) => x.setAttribute('aria-pressed', String(x === ev)));
      const linhaSets = sec.querySelector('[data-sets-row]');
      if (linhaSets) linhaSets.hidden = estilo !== 'versao-boa';
      tudo(); return;
    }
    const b = e.target.closest('[data-set]');
    if (b) { chave = b.dataset.set; C.lembrar('ia-carrossel-set', chave); sec.querySelectorAll('[data-set]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); tudo(); return; }
    if (e.target.closest('[data-png]')) { await baixarPNGs(); return; }
    const l = e.target.closest('[data-legenda]'); if (l) { copiar(legenda(), l); return; }
    if (e.target.closest('[data-aprovar]')) { await baixarPNGs(); aoAprovar?.('aprovado'); return; }
    if (e.target.closest('[data-descartar]')) aoAprovar?.('descartado');
  };
  sec.addEventListener('change', async (e) => {
    const input = e.target.closest('[data-foto-slide]');
    if (!input?.files?.[0]) return;
    const i = Number(input.dataset.fotoSlide), box = sec.querySelector(`[data-foto-box="${i}"]`);
    try {
      const foto = await lerArquivo(input.files[0], 1350, false);
      fotosEscolhidas.set(i, foto);
      const preview = box.querySelector('[data-foto-preview]');
      preview.src = foto; preview.hidden = false;
      box.querySelector('[data-tirar-foto]').hidden = false;
      await pintar(i);
    } catch (erro) { toast(esc(erro.message), 'info'); }
    input.value = '';
  });
  sec.oninput = (e) => {
    // Marca e @ trocáveis: redesenha todos os slides sem gastar geração
    const marca = e.target.closest('[data-marca]'), handle = e.target.closest('[data-handle]');
    if (marca || handle) {
      if (marca) r.marca = marca.value;
      if (handle) r.instagram = handle.value;
      if (!sec.dataset.rascunho) { try { C.lembrar('ia-carrossel-resultado', r); } catch { /* sem espaço */ } }
      tudo();
      return;
    }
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
  if (e1 || e2) { console.warn('Não deu para carregar o carrossel da manhã.', e1 || e2); return; } // tabelas ainda não estão no ar: o bloco não aparece
  if (!caixa.isConnected) return;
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
    const briefing = Object.fromEntries(GER.carrossel.campos.map((f) => [f.id, f.tipo === 'paleta' ? parsePaleta(form.elements[f.id].value) : form.elements[f.id].value.trim()]));
    if (liga && briefing.briefing.length < 2) { toast('Preencha o briefing primeiro.', 'info'); form.elements.briefing.focus(); return; }
    const { error } = await sb.rpc('carrossel_manha_salvar_v3', { p_briefing: briefing, p_ativo: Boolean(liga) });
    if (error) { console.error('Não deu para salvar o carrossel da manhã:', error); toast('Não deu para salvar agora. Tente de novo.', 'erro'); return; }
    toast(liga ? 'Pronto: amanhã às 7h tem rascunho novo aqui.' : 'Desligado.', 'ok');
    manha(el, form);
  };
}

// ---------- Ações do resultado: prévia, baixar e copiar ----------
function ligarResultado(saida, qual, r) {
  if (qual === 'motion') { ligarMotion(saida, r); return; }
  if (qual === 'carrossel') { ligarCarrossel(saida, r); return; }
  const ifr = saida.querySelector('iframe');
  if (ifr) ifr.srcdoc = htmlComFotos(r, true);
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
// Fotos escolhidas pela IA ocupam os espaços associados; o logo entra no topo da página.
function comLogo(html, logo) {
  if (!logo) return html;
  // Formato premium pronto: o logo entra no lugar do nome dentro da marca
  // da navegação (a primeira ocorrência; a do rodapé mantém o nome), sem
  // duplicar a marca nem quebrar a barra do topo.
  if (/<div class="marca" data-texto="marca">[^<]*<\/div>/.test(html)) {
    return html.replace(/<div class="marca" data-texto="marca">([^<]*)<\/div>/,
      (_, nome) => `<div class="marca" data-texto="marca"><img class="marca-logo" src="${logo}" alt="${nome}" style="height:36px;width:auto;max-width:160px;object-fit:contain;display:block"></div>`);
  }
  // Página do molde antigo: o logo entra no lugar do nome, no topo
  if (/<span class="marca">[^<]*<\/span>/.test(html)) return html.replace(/<span class="marca">([^<]*)<\/span>/, (_, nome) => `<img class="marca-logo" src="${logo}" alt="${nome}">`);
  const tag = `<img src="${logo}" alt="Logo" style="height:48px;width:auto;max-width:180px;object-fit:contain;display:block;margin:12px auto">`;
  return /<header[^>]*>/i.test(html) ? html.replace(/<header[^>]*>/i, (m) => m + tag) : html.replace(/<body[^>]*>/i, (m) => m + tag);
}
// A foto i: a da pessoa (se ela enviou), senão a do banco; o lugar reservado para uma foto dela que ela tirou depois some
const semImg = (html, url) => html.replace(new RegExp(`<img[^>]*${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*>`, 'g'), '');
// previa=true só para o iframe da prévia: o cabeçalho fixo da página (.topo,
// position:sticky) cobre a primeira linha do título dentro da prévia, então
// ele vira estático só ali. O HTML baixado e o ZIP usam htmlComFotos(r), sem
// o estilo extra, e saem iguais a antes.
function htmlComFotos(r, previa = false) {
  let html = String(r.html || '');
  const m = midia();
  (r.imagens || []).forEach((im, i) => {
    const indiceFoto = Number.isInteger(im.foto_usuario) ? im.foto_usuario : i;
    const foto = (im.minha ? m.imagens?.[indiceFoto] : null) || (im.b64 ? `data:image/jpeg;base64,${im.b64}` : null);
    if (im.url) html = foto ? html.split(im.url).join(foto) : semImg(html, im.url);
  });
  html = comLogo(html, m.logo);
  if (previa) {
    const estiloPrevia = '<style>.topo{position:static!important}</style>';
    html = html.includes('</head>') ? html.replace('</head>', `${estiloPrevia}</head>`) : html.replace(/<body[^>]*>/i, (m2) => m2 + estiloPrevia);
  }
  return html;
}

// ZIP com o index.html (fotos apontando para a pasta imagens/) e as fotos. Formato ZIP "store" (sem compressão: JPG já é comprimido)
const deB64 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
function zipLP(r) {
  let html = r.html;
  const arquivos = [];
  const m = midia();
  (r.imagens || []).forEach((im, i) => {
    const indiceFoto = Number.isInteger(im.foto_usuario) ? im.foto_usuario : i;
    const b = (im.minha ? m.imagens?.[indiceFoto]?.split(',')[1] : null) || im.b64;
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
