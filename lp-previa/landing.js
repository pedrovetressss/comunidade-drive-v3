// Landing pública da v3 (ARQUITETURA 3.13): lê os mesmos JSON do app, para os números e as capas nunca divergirem.
import { esc, ic, img, v640, $, copiar } from '../assets/js/ui.js?v=202612182157';
import { sb } from '../assets/js/supabase.js?v=202612182157';
import * as D from '../assets/js/dados.js?v=202612182157';

const pe = (t) => `<div class="item-pe"><span>${esc(t)}</span>${ic('arrow-right', 'p')}</div>`;
// O card leva ao cadastro e grava o destino (parte 3.1): depois de criar a conta, a pessoa cai no conteúdo que clicou (app.js)
const dest = (d) => (d ? ` data-destino="${esc(d)}"` : '');
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="../app/#/"]');
  if (!a) return;
  try { if (a.dataset.destino) localStorage.setItem('drive-destino', JSON.stringify({ h: a.dataset.destino, em: Date.now() })); else localStorage.removeItem('drive-destino'); } catch { /* sem armazenamento */ }
});
const card = ({ capa, capa640, titulo, linha, meta = '', rodape = 'Ver no app', destino = '' }) => `<a class="card item" href="../app/#/cadastro"${dest(destino)}>
  ${capa ? `<div class="midia">${img(capa, capa640 || v640(capa), '')}</div>` : ''}
  <div class="item-corpo"><h3>${esc(titulo)}</h3>${linha ? `<p>${esc(linha)}</p>` : ''}${meta}${pe(rodape)}</div></a>`;

// Item 11: cada seção monta sozinha, com os dados dela. Antes os 7 JSON
// iam num Promise.all só: um arquivo fora do ar esvaziava a landing inteira
// (desde o item 29, os dados vêm do resumo leve, um arquivo só)
// em silêncio. Agora a seção que falha mostra o erro nela mesma, com tentar
// de novo, e as outras seguem de pé. Visual e textos das seções: os mesmos.
const secoesFalhadas = new Set();
const erroSecaoHTML = (nome) => `<div class="card vazio" role="alert">${ic('triangle-alert', 'g')}<h3>Não carregou esta parte</h3>
  <p>Confira a conexão e tente de novo.</p>
  <button class="btn" type="button" data-repetir-secao="${nome}">${ic('refresh-cw')}Tentar de novo</button></div>`;

const SECOES = {
  // Os 4 cards de geração — o mesmo conteúdo e visual do Início do app (telas/inicio.js):
  // página, carrosséis e animação geram aqui mesmo, sem cadastro; o JARVIS abre no app.
  dentro: { alvo: '#lp-dentro', montar: async () => {
    const resumo = await D.resumoLanding();
    const carrosselJ = resumo.geradores.carrosseis;
    const videoJ = resumo.geradores.video;
    const cartoes = [
      { id: 'pagina', titulo: 'Crie sua página de vendas', texto: 'Site pronto em 30 segundos.',
        capa: '../assets/midia/capas/negocios/site-negocio-local.webp', capa640: '../assets/midia/capas/negocios/site-negocio-local-640.webp', cta: 'Criar minha página' },
      { id: 'carrossel', titulo: carrosselJ?.titulo || 'Carrosséis automáticos com IA', texto: 'Carrosséis virais ao vivo.',
        capa: '../assets/midia/capas/guias/time-social-media-agentes-arte.webp', capa640: '../assets/midia/capas/guias/time-social-media-agentes-arte-640.webp', cta: 'Montar meus carrosséis' },
      { id: 'video', titulo: 'Sua animação pronta em segundos', texto: 'Seu logo em vídeo pra postar.',
        capa: videoJ?.capa, capa640: videoJ?.capa ? v640(videoJ.capa) : null, cta: 'Gerar minha animação' },
      { id: 'jarvis', titulo: 'Crie seu JARVIS', texto: 'Assistente pessoal de IA.',
        capa: '../assets/midia/capas/jornadas/jarvis.webp', capa640: '../assets/midia/capas/jornadas/jarvis-640.webp', cta: 'Criar meu JARVIS' },
    ];
    // A mesma marcação dos cards do Início do app (assets/js/telas/inicio.js): capa,
    // corpo, título h2, texto e o botão no pé — o desenho vem das mesmas classes.
    // Subtítulo de uma linha no mobile (pedido do Pedro, 17/12).
    const cardGer = (k) => `<span class="ini-b-capa">${img(k.capa, k.capa640, '')}</span>
      <span class="ini-b-corpo"><span class="ini-b-txt"><h2>${esc(k.titulo)}</h2><p>${esc(k.texto)}</p></span>
      <span class="ini-b-pe"><span class="btn acao pequeno">${esc(k.cta)} ${ic('arrow-right', 'p')}</span></span></span>`;
    $('#lp-dentro').innerHTML = cartoes.map((k) => (k.id === 'jarvis'
      ? `<a class="ini-b-card k-${k.id} lp-ger-card" href="../app/#/jornada/jarvis"${dest('#/jornada/jarvis/1')}>${cardGer(k)}</a>`
      : `<button type="button" class="ini-b-card k-${k.id} lp-ger-card" data-gerador="${k.id}" aria-pressed="false">${cardGer(k)}</button>`)).join('');
  } },
  jornadas: { alvo: '#lp-jornadas', montar: async () => {
    const resumo = await D.resumoLanding();
    // Correção profunda (pedido do Pedro, 14/12): a jornada é um caminho, não
    // uma caixa. As ilhas da Season vigente aparecem como no app — arte
    // flutuante inteira, traço curvado ligando uma à outra — e a Season se
    // resolve no fim do caminho: recompensas no percurso e o método como
    // prêmio final. As outras jornadas viram índice curto de objetivos, sem
    // despejar ilhas nem subtítulo longo. Dados e destinos: os mesmos.
    const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    const season = (resumo.seasons || []).filter((x) => x.inicio <= hoje && hoje <= x.fim)
      .sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
    const outras = resumo.jornadas.filter((x) => !season || x.id !== season.jornada.id);
    // Título pelo resultado, não pelo nome interno: quem lê de fora entende
    // em 2 segundos o que sai dali. Só apresentação da LP.
    const claros = {
      openbot: ['Agentes de IA trabalhando por você', 'Tarefas do dia a dia rodando sozinhas, com sua aprovação.'],
      'venda-sites-locais': ['Venda sites na sua cidade', 'Ache negócio sem site, mande a prévia e receba no Pix.'],
      'atendimento-whatsapp': ['Atendimento automático no WhatsApp', 'Responde, cobra no Pix e marca reunião por você.'],
      'anuncios-com-ia': ['Anúncios que vendem, com IA', 'Crie o anúncio e entenda o que está funcionando.'],
      'crie-seu-app': ['Seu app publicado nas lojas', 'Do zero ao Google Play e à App Store, sem programar.'],
      'crie-seu-jogo': ['Seu jogo pronto pra compartilhar', 'Crie, teste e mande o link pra qualquer pessoa jogar.'],
      'claude-do-zero': ['Claude do zero ao avançado', 'Da primeira tarefa até ele criar projetos por você.'],
    };
    // O que voce aprende na versao das 9:27 (pedido do Pedro): card com
    // capa quadrada, titulo e subtitulo, seta. Sem meta de etapas.
    const lista = `<ul class="lp-jornadas-lista">${outras.map((x) => `<li><a class="lp-jornada-linha" href="../app/#/cadastro"${dest(`#/jornada/${x.id}/1`)}>
      ${img(x.capa, v640(x.capa), '')}
      <span class="lp-jornada-txt"><b>${esc((claros[x.id] || [x.titulo])[0])}</b><small>${esc((claros[x.id] || ['', ''])[1])}</small></span>
      ${ic('arrow-right', 'p')}</a></li>`).join('')}</ul>`;
    $('#lp-objetivos').innerHTML = lista;
    if (!season) { $('#lp-jornadas').innerHTML = ''; return; }
    const j = season.jornada;
    const marco = { ia: (x) => `${x.meta} etapas`, pro: () => 'ilha grátis', bau: (x) => `${x.meta} etapas` };
    const iconePremio = { ia: 'sparkles', pro: 'zap', bau: 'gift' };
    // Traço curvado do app (jornada.css: .trilha), em duas versões porque o
    // caminho muda de direção: deitado no desktop, em pé no celular.
    // Nomes aprovados pelo Pedro: uma palavra forte por ilha, ligada à
    // jornada real e à recompensa, sem clima gamer e sem etiqueta de Pro
    // tentando vender na seção. Só apresentação da LP; dado do app igual.
    const amostra = (resumo.ilhas_amostra || []).slice(-1);
    // Desktop (pedido do Pedro, 17/12): caminho de 5 ilhas menores em
    // sequência de evolução, sem nome nenhum: começa no computador
    // (Claude do zero, ilha 1), passa pelas 3 ilhas da Season vigente e
    // fecha na torre com bandeira (Claude do zero, ilha 4, o topo).
    // O mobile segue com a ilha única de sempre, intocado.
    const cincoIlhas = [
      '../assets/midia/capas/ilhas/claude-do-zero-1.webp',
      ...[1, 2, 3].map((n) => `../assets/midia/capas/ilhas/${j.id}-${n}.webp`),
      '../assets/midia/capas/ilhas/claude-do-zero-4.webp',
    ];
    $('#lp-jornadas').innerHTML = `<article class="lp-season">
      <div class="lp-caminho lp-caminho-uma">
      <ol class="lp-season-trilha lp-season-uma">${amostra.map((i) => `<li><a class="lp-ilha lp-ilha-grande" href="../app/#/cadastro"${dest(`#/jornada/${i.jornada_id}/${i.inicio}`)}>
        <span class="lp-ilha-arte">${img(i.capa, v640(i.capa), '')}</span>
        <span class="lp-ilha-txt"><small>Ilha 38 · o destino final</small><b>${esc(i.jornada_titulo === 'Vire engenheiro de IA' ? 'Aprenda Harness Engineering' : i.jornada_titulo)}</b><span class="lp-ilha-desc">É até aqui que a jornada te leva: agentes de IA funcionando de verdade, criados por você.</span></span></a></li>`).join('')}</ol>
      <div class="lp-caminho-cinco" aria-hidden="true">
        <svg class="lp-caminho-traco" viewBox="0 0 470 620" preserveAspectRatio="none"><path d="M105 70 C 300 95, 355 140, 350 205 C 345 275, 150 290, 138 350 C 128 410, 330 425, 348 480 C 360 525, 285 555, 240 580"/></svg>
        ${cincoIlhas.map((capa, i) => `<span class="lp-caminho-ilha ilha-${i + 1}">${img(capa, v640(capa), '')}</span>`).join('')}
      </div></div>
      <div class="lp-season-painel"><div class="lp-season-premios-bloco"><h4>Recompensas</h4>
      <ul class="lp-season-premios">
        <li>${ic('sparkles','p')}<b>+1 criação com IA por dia</b><span>ao completar 2 etapas</span></li>
        <li>${ic('zap','p')}<b>3 dias de Acesso Pro grátis</b><span>ao terminar a ilha grátis (4 etapas)</span></li>
        <li>${ic('gift','p')}<b>1 conteúdo do Acesso Pro pra ficar pra sempre</b><span>na 5ª etapa, que abre com os seus 3 dias de Pro</span></li>
      </ul></div>
      <div class="lp-season-metodo">
        <a class="btn acao lp-pilula grande lp-season-comecar" href="../app/#/cadastro"${dest(`#/jornada/${j.id}/1`)}>Começar</a></div></div>
    </article>`;
  } },
  projetos: { alvo: '#lp-projetos', montar: async () => {
    const resumo = await D.resumoLanding();
    // Correção profunda (pedido do Pedro, 14/12): uma sequência só, entendida
    // de primeira leitura. Os projetos não são cards depois dos passos: eles
    // moram dentro do passo 1, porque na prática é ali que a pessoa escolhe.
    // Depois é instalar com um prompt e usar ou vender. Sem selo solto.
    // Titulos aprovados pelo Pedro (16/12): habilidade no titulo, uso
    // pratico e vantagem no subtitulo. So apresentacao da LP.
    const vitrine = {
      pulse: ['CRM completo pra clínicas', 'Agenda com sinal no Pix, prontuário, WhatsApp com IA e financeiro. Pronto pra instalar e vender pra consultório.'],
      garimpo: ['Venda sites pra negócios sem site', 'O projeto encontra o negócio no Google, manda uma prévia pronta pelo WhatsApp e cobra no Pix.'],
      'pega-oferta': ['Ganhe comissão com grupos de ofertas', 'O projeto garimpa ofertas, põe seu link e posta nos grupos sozinho.'],
      zapflow: ['CRM de WhatsApp completo', 'Atendimento com IA, funil de vendas, Pix e agenda num lugar só. Sem pagar mensalidade.'],
    };
    const lista = [...resumo.projetos.filter((x) => ['pulse','pega-oferta'].includes(x.slug)), { slug: 'zapflow', capa: '../assets/midia/capas/negocios/atendente-whatsapp.webp', capa_640: '../assets/midia/capas/negocios/atendente-whatsapp-640.webp' }];
    const escolhas = lista.map((x) => { const [t, l] = vitrine[x.slug] || [x.titulo, x.linha]; return `<a class="lp-escolha" href="../app/#/cadastro"${dest(`#/projetos/${x.slug}`)}>
        <span class="lp-escolha-midia">${img(x.capa, x.capa_640, '')}</span>
        <span class="lp-escolha-txt"><b>${esc(t)}</b><small>${esc(l)}</small></span>${ic('arrow-right', 'p')}</a>`; }).join('');
    const passos = [
      'Pegue um projeto pronto da lista, sem inventar nada e sem programar.',
      'Cole o prompt no Claude ou ChatGPT e ele instala tudo pra você.',
      'Use no seu negócio ou ofereça pra um cliente da sua cidade e cobre pelo serviço.',
    ];
    $('#lp-projetos').innerHTML = `<ol class="lp-passos">${passos.map((t, k) => `<li>
      <span class="lp-passo-n">${k + 1}</span>
      <div class="lp-passo-corpo"><b>${esc(t)}</b></div></li>`).join('')}</ol>
      <div class="lp-escolhas">${escolhas}</div>`;
  } },
  negocios: { alvo: '#lp-negocios', montar: async () => {
    const resumo = await D.resumoLanding();
    $('#lp-negocios').innerHTML = resumo.negocios.map((x) => card({ capa: x.capa, titulo: x.nome, linha: x.linha,
      rodape: 'Ver', destino: `#/negocios/${x.id}` })).join('');
  } },
  curso: { alvo: '#lp-curso-arte', montar: async () => {
    const resumo = await D.resumoLanding();
    const eng = resumo.curso;
    if (!eng) throw new Error('curso não encontrado nos dados');
    $('#lp-curso-arte').innerHTML = img(eng.capa, v640(eng.capa), eng.titulo);
    $('#lp-curso-linha').textContent = eng.subtitulo;
    $('#lp-ilhas').innerHTML = eng.ilhas.map((i) => `<li><b>${esc(i.titulo)}</b><span class="lp-ilha-tag${i.pro ? '' : ' gratis'}">${i.pro ? 'Pro' : 'grátis'}</span></li>`).join('');
  }, aoFalhar: () => { $('#lp-curso-linha').textContent = ''; $('#lp-ilhas').innerHTML = ''; } },
  niveis: { alvo: '#lp-niveis', montar: async () => {
    const resumo = await D.resumoLanding();
    $('#lp-niveis').innerHTML = resumo.niveis.map((x) => `<div class="card degrau"><div class="midia">${img(x.capa, v640(x.capa), `Progresso ${x.n}: ${x.nome}`)}</div>
      <b>${x.n} · ${esc(x.nome)}</b><small class="fraco">${esc(x.frase)}</small></div>`).join('');
  } },
  casos: { alvo: '#lp-casos', silenciosa: true, montar: async () => {
    const resumo = await D.resumoLanding();
    const cas = { casos: resumo.casos };
    // Vazio é o estado esperado até existir caso real com autorização:
    // a seção continua escondida. Se o arquivo falhar, continua escondida
    // também — abrir a seção só para mostrar erro não ajuda quem visita
    // (revisão do PR #58); a falha fica registrada no console.
    $('#casos').hidden = !cas.casos.length;
    if (cas.casos.length) {
      $('#lp-casos').innerHTML = cas.casos.map((c) => `<article class="card pad"><h3>${esc(c.titulo || '')}</h3><p>${esc(c.resultado || '')}</p></article>`).join('');
    }
  }, aoFalhar: () => { if (!$('#lp-casos').textContent.trim()) $('#casos').hidden = true; } },
  planos: { alvo: '#lp-planos', montar: async () => {
    const extras = [
      { p: 'Preciso saber programar?', r: 'Não. As jornadas usam o Claude, o ChatGPT ou o Gemini no plano grátis, e a Engenharia de IA começa do básico.' },
      { p: 'Funciona pelo celular?', r: 'Sim. Você cria e avança pelo celular ou pelo PC. Alguns projetos mais avançados pedem computador.' },
      { p: 'Preciso pagar alguma ferramenta de IA?', r: 'Para começar, não: dá para usar as versões grátis. Algumas ferramentas são pagas, outras têm forma gratuita de usar, e algumas coisas pedem o Claude ou o ChatGPT instalados no computador.' },
    ];
    const perguntasHTML = (perguntas) => [...extras, ...perguntas].map((x) => `<details><summary>${esc(x.p)}${ic('chevron-down')}</summary><p>${esc(x.r)}</p></details>`).join('');
    // A pergunta fixa aparece mesmo se planos.json falhar.
    $('#lp-perguntas').innerHTML = perguntasHTML([]);
    const pla = (await D.resumoLanding()).planos;
    PLANOS = pla;
    // Pedido do Pedro: só "Ou libere tudo no Pro", sem o preço (o link para #planos continua no index.html)
    const o = pla.pro.opcoes;
    $('#lp-planos').innerHTML = `<div class="card plano"><h3>${esc(pla.pro.nome)}</h3><p class="mudo">${esc(pla.pro.resumo)}</p>
        <ul>${pla.pro.itens.map((x) => `<li>${ic('check', 'p')}<span>${x.texto ? `<b>${esc(x.titulo)}.</b> ${esc(x.texto)}` : esc(x.titulo)}</span></li>`).join('')}</ul>
        <div class="opcoes">${o.map((x) => `<div class="opcao opcao-${esc(x.id)} ${x.destaque ? 'destaque' : ''}"><b>${esc(x.nome)}</b>${x.selo ? `<span class="selo-economia">${esc(x.selo)}</span>` : ''}
          <p class="preco">${esc(x.preco)}<small>${esc(x.periodo.replace('por mês', '/mês').replace('por ano', '/ano'))}</small></p><p class="nota">${esc(x.nota.replace(/^R\$ [\d.,]+ (por mês|por ano), /, '').replace(/^./, (c) => c.toUpperCase()))}</p>
          <a class="btn largo" href="${esc(x.checkout)}" target="_blank" rel="noopener" data-plano="${x.id}">${esc(x.botao)}${ic('external-link')}</a></div>`).join('')}</div>
        <p class="lp-garantia">${ic('shield', 'p')} ${esc(pla.pro.garantia)}</p></div>`;
    $('#lp-perguntas').innerHTML = perguntasHTML(pla.perguntas);
  } },
};

async function montarSecao(nome) {
  const secao = SECOES[nome];
  if (!secao) return false;
  try {
    await secao.montar();
    secoesFalhadas.delete(nome);
    return true;
  } catch (erro) {
    console.error(`Não carregou a seção ${nome} da landing:`, erro);
    secoesFalhadas.add(nome);
    const alvo = $(secao.alvo);
    // Seção silenciosa (casos reais) não recebe cartão de
    // erro: ela só fica escondida, com a falha registrada acima. Ela entra
    // em secoesFalhadas mesmo assim, para tentar junto quando outra seção
    // que falhou pelo mesmo motivo conseguir voltar.
    if (alvo && !secao.silenciosa) alvo.innerHTML = erroSecaoHTML(nome);
    secao.aoFalhar?.();
    return false;
  }
}

async function montar() {
  // A logo já está no HTML (index.html), não é inserida por JS — o topo nunca fica vazio no mobile.
  document.title = 'Drive AI · IA no seu trabalho e no seu negócio'; // nome da comunidade/app (item 11); MARCA.nome segue no app
  await Promise.all(Object.keys(SECOES).map((nome) => montarSecao(nome)));
}
// Tentar de novo numa seção: se ela voltar, as outras que falharam pelo
// mesmo motivo (ex.: jornadas.json) tentam junto, sem a pessoa caçar botão.
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-repetir-secao]');
  if (!b || b.disabled) return;
  b.disabled = true;
  if (await montarSecao(b.dataset.repetirSecao)) {
    await Promise.all([...secoesFalhadas].map((nome) => montarSecao(nome)));
  }
});
// ---------- Geradores na LP (sem cadastro) ----------
// O mesmo briefing do app (telas/ia.js), só com os campos essenciais. A geração usa o login anônimo do
// Supabase: quem já tem sessão continua com ela (e com a cota de quem é logado); quem não tem ganha uma
// sessão anônima na hora de gerar, com a cota do grátis (1/dia por tipo). Nada de mídia enviada aqui.
let PLANOS = null;
let ULTIMO_HTML = null;
let ULTIMO_NOME_HTML = 'minha-pagina.html';
// Formatos grátis: Minimalista (Apple) e Cardápio. Os
// formatos Pro (Lanterna de Raio-X, Follow the Mouse, Paisagem em
// Camadas e Perfil de Expert) vivem no app, para quem é Pro — aqui fora
// só entra o grátis.
const ESTILOS_LP = [
  ['apple', 'Minimalista · Apple · grátis'],
  ['cardapio', 'Cardápio · Motion e GSAP · grátis'],
];
const BRIEFING_POR_ESTILO = {
  apple: { rotulo: 'Briefing da página', max: 1200, exemplo: 'Ex.: [negócio e cidade]. Vendo [oferta e preço] para [público]. Meu diferencial é [fato real]. Quero destacar [benefício] e levar a pessoa a [ação]. Prova real, se houver: [dado].', titulo: 'Monte sua página de vendas', sub: 'Conte do seu negócio e receba a página pronta, com fotos e botão de contato.', botao: 'Criar minha página' },
  cardapio: { rotulo: 'Briefing do cardápio', max: 3000, exemplo: 'Ex.: [restaurante/lanchonete e cidade]. [Prato] com [ingredientes] por R$ [preço]; é o mais pedido. [Outro prato] por R$ [preço]. Combo [itens] por R$ [preço] de [dias]. Entrega em [bairros]; retirada no balcão. Pedidos pelo WhatsApp.', titulo: 'Monte seu cardápio', sub: 'Liste os pratos com preço e receba o cardápio pronto para vender, com pedido por item no WhatsApp.', botao: 'Criar meu cardápio' },
};
const GER = {
  pagina: { acao: 'lp', nome: 'página', titulo: 'Monte sua página de vendas',
    sub: 'Conte do seu negócio e receba a página pronta, com fotos e botão de contato.',
    esperando: 'Escrevendo os textos, montando a página e buscando as fotos… Seu site pronto em 30 segundos.',
    botao: 'Criar minha página' },
  carrossel: { acao: 'carrossel', nome: 'carrossel', titulo: 'Crie seu carrossel com IA',
    sub: 'Diga o assunto e receba o carrossel pronto para postar: capa com arte, slides e legenda.',
    esperando: 'Escolhendo a pauta, escrevendo os slides e criando a arte da capa… Leva de 20 a 60 segundos.',
    botao: 'Criar meu carrossel' },
  video: { acao: 'motion', nome: 'animação', titulo: 'Faça um vídeo animado do seu negócio',
    sub: 'Conte o que o vídeo precisa mostrar. A IA escreve as frases e monta a animação para você.',
    esperando: 'Escrevendo as cenas da sua animação… Leva de 5 a 30 segundos.',
    botao: 'Gerar minha animação' },
};
const campoArea = (id, rotulo, ex, max) => `<div class="campo inteiro"><label for="lp-${id}">${rotulo}</label>
  <textarea id="lp-${id}" name="${id}" rows="5" maxlength="${max}" placeholder="${esc(ex)}" required></textarea></div>`;
const campoSelect = (id, rotulo, opcoes, padrao) => `<div class="campo"><label for="lp-${id}">${rotulo}</label>
  <select id="lp-${id}" name="${id}">${opcoes.map(([v, t]) => `<option value="${esc(v)}"${v === padrao ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
const campoTexto = (id, rotulo, ex, max, tipo = 'text') => `<div class="campo"><label for="lp-${id}">${rotulo} <span class="fraco">(opcional)</span></label>
  <input id="lp-${id}" name="${id}" type="${tipo}" maxlength="${max}" placeholder="${esc(ex)}"></div>`;
const campoNumero = (id, rotulo, min, max, valor) => `<div class="campo"><label for="lp-${id}">${rotulo}</label>
  <input id="lp-${id}" name="${id}" type="number" min="${min}" max="${max}" value="${valor}" inputmode="numeric"></div>`;
function formGerador(tipo) {
  const G = GER[tipo];
  const campos = tipo === 'pagina' ? `
      ${campoArea('briefing', 'Briefing da página', 'Ex.: [negócio e cidade]. Vendo [oferta e preço] para [público]. Meu diferencial é [fato real]. Quero destacar [benefício] e levar a pessoa a [ação]. Prova real, se houver: [dado].', 1200)}
      ${campoSelect('estilo', 'Formato da página', ESTILOS_LP, 'apple')}
      ${campoSelect('tom', 'Tom dos textos', [['Direto e simples', 'Direto e simples'], ['Profissional e confiante', 'Profissional e confiante'], ['Acolhedor', 'Acolhedor'], ['Sofisticado e calmo', 'Sofisticado e calmo'], ['Urgente e direto', 'Urgente e direto'], ['Calmo e explicativo', 'Calmo e explicativo']], 'Direto e simples')}
      ${campoTexto('whatsapp', 'WhatsApp', 'Número com DDD', 30, 'tel')}
      ${campoTexto('instagram', 'Instagram', '@seuperfil ou instagram.com/seuperfil', 120)}`
    : tipo === 'carrossel' ? `
      ${campoArea('briefing', 'Briefing do carrossel', 'Ex.: [negócio e cidade]. Para [público], quero falar de [assunto ou problema] e incluir [fatos úteis]. Oferta e preço, se relevante: [informação]. Meu diferencial é [fato real]. No final, quero que a pessoa [ação].', 1200)}
      ${campoSelect('objetivo', 'Objetivo', [['Atrair seguidores', 'Atrair seguidores'], ['Ensinar', 'Ensinar'], ['Vender', 'Vender']], 'Atrair seguidores')}
      ${campoSelect('formato', 'Formato do carrossel', [['Lista', 'Lista · uma ideia prática por slide'], ['Erro x certo', 'Erro x certo · o erro e como corrigir'], ['Passo a passo', 'Passo a passo · uma sequência para fazer'], ['Mito x verdade', 'Mito x verdade · explica o que procede'], ['Antes e depois', 'Antes e depois · mostra a transformação']], 'Lista')}
      ${campoNumero('slides', 'Slides de conteúdo (de 3 a 8)', 3, 8, 5)}
      ${campoSelect('tom', 'Tom', [['Direto e prático', 'Direto e prático'], ['Acolhedor', 'Acolhedor'], ['Engraçado e provocador', 'Engraçado e provocador'], ['Profissional e confiante', 'Profissional e confiante']], 'Direto e prático')}`
    : `
      ${campoArea('briefing', 'Briefing do vídeo', 'Ex.: [negócio e cidade] oferece [produto/serviço e preço, se houver] para [público]. Destaque [benefício ou diferencial real] e termine convidando para [ação].', 1200)}
      ${campoSelect('formato', 'Formato', [['9:16', 'Reels e Stories · vertical'], ['1:1', 'Feed · quadrado'], ['16:9', 'Horizontal · vídeo ou tela']], '9:16')}
      ${campoNumero('duracao', 'Duração em segundos (de 6 a 20)', 6, 20, 12)}
      ${campoSelect('estilo', 'Estilo da animação', [['Texto cinético', 'Texto cinético · palavras entram no ritmo'], ['Dados e números', 'Dados e números · destaca preço e quantidade'], ['Revelação de produto', 'Revelação de produto · apresenta o produto'], ['Antes e depois', 'Antes e depois · mostra a virada'], ['Passo a passo', 'Passo a passo · organiza etapas']], 'Texto cinético')}
      ${campoSelect('cta', 'Chamada final', [['Use a chamada do briefing', 'A que descrevi no briefing'], ['Chame no WhatsApp', 'Chame no WhatsApp'], ['Peça agora', 'Peça agora'], ['Agende seu horário', 'Agende seu horário'], ['Saiba mais', 'Saiba mais'], ['Siga o perfil', 'Siga o perfil']], 'Use a chamada do briefing')}
      ${campoSelect('tom', 'Tom', [['Direto e simples', 'Direto e simples'], ['Profissional e confiante', 'Profissional e confiante'], ['Acolhedor', 'Acolhedor'], ['Engraçado e provocador', 'Engraçado e provocador']], 'Direto e simples')}`;
  return `<form class="card pad lp-form" data-gerador="${tipo}" novalidate>
    <header><h3 data-lp-titulo>${esc(G.titulo)}</h3><p class="mudo" data-lp-sub>${esc(G.sub)}</p></header>
    <div class="lp-campos">${campos}</div>
    <p class="fraco">1 criação grátis sem conta, aqui na página inicial. Com conta grátis são 3 por dia. O contato só entra na página se você escrever — nada é forçado.</p>
    <div class="acoes"><button class="btn acao" type="submit" data-lp-botao>${esc(G.botao)}</button></div>
    <div class="lp-status" role="status"></div>
  </form>`;
}
// Sessão para gerar: quem já entrou continua com a conta; quem não tem ganha uma sessão anônima (sem cadastro),
// com a cota do grátis. O login anônimo já está habilitado no projeto do Supabase.
async function sessaoParaGerar() {
  const { data } = await sb.auth.getSession();
  if (data.session) return;
  const { data: a, error } = await sb.auth.signInAnonymously();
  if (error || !a.session) throw new Error('Não deu para começar sem cadastro agora. Tente de novo.');
}
async function chamarIA(corpo) {
  const { data, error } = await sb.functions.invoke('drive-on', { body: corpo });
  if (error) {
    let msg = 'Sem conexão com a IA agora. Confira a internet e tente de novo.';
    try { const j = await error.context?.json(); if (j?.erro) msg = j.erro; } catch { /* resposta sem corpo */ }
    throw new Error(msg);
  }
  return data;
}
// Assinar sem conta não liga o Pro: quem não tem conta cria a conta antes;
// quem já tem vai ao checkout com o e-mail preenchido.
async function contaParaCheckout() {
  try {
    const { data } = await sb.auth.getSession();
    const u = data.session?.user;
    return u && !u.is_anonymous && u.email ? u.email : null;
  } catch { return null; }
}
let EMAIL_CONTA = undefined;
async function prepararCheckout(raiz = document) {
  if (EMAIL_CONTA === undefined) EMAIL_CONTA = await contaParaCheckout();
  raiz.querySelectorAll('a[href*="pay.cakto.com.br"]').forEach((a) => {
    if (EMAIL_CONTA) {
      if (!a.href.includes('email=')) a.href += `${a.href.includes('?') ? '&' : '?'}email=${encodeURIComponent(EMAIL_CONTA)}`;
    } else {
      a.href = 'app/#/cadastro';
      a.removeAttribute('target');
      a.title = 'Crie sua conta grátis primeiro: assim o Pro ativa nela';
    }
  });
}
// A oferta retangular do Acesso Pro, com os dados reais de data/planos.json — preço e benefícios de verdade, nunca inventados.
function ofertaProHTML() {
  const pla = PLANOS;
  if (!pla) return '';
  const mensal = pla.pro.opcoes.find((o) => o.id === 'mensal');
  const anual = pla.pro.opcoes.find((o) => o.id === 'anual');
  return `<aside class="card lp-oferta">
    <div class="lp-oferta-texto"><span class="rotulo">Acesso Pro</span>
      <h3>${esc(pla.pro.resumo)}</h3>
      <p class="lp-oferta-preco">A partir de <b>${esc(pla.a_partir)}</b><small> por mês no plano anual</small></p>
      <ul>${pla.pro.itens.slice(0, 3).map((x) => `<li>${ic('check', 'p')}<span>${esc(x.titulo)}</span></li>`).join('')}</ul>
      <p class="fraco">${ic('shield', 'p')} ${esc(pla.pro.garantia)}</p></div>
    <div class="lp-oferta-acoes">
      ${anual ? `<a class="btn acao largo" href="${esc(anual.checkout)}" target="_blank" rel="noopener">${esc(anual.botao)} · ${esc(anual.preco)}${anual.selo ? ` <span class="selo-economia">${esc(anual.selo)}</span>` : ''}</a><p class="fraco">${esc(anual.nota)}</p>` : ''}
      ${mensal ? `<a class="btn largo" href="${esc(mensal.checkout)}" target="_blank" rel="noopener">${esc(mensal.botao)} · ${esc(mensal.preco)}</a><p class="fraco">${esc(mensal.nota)}</p>` : ''}
    </div>
  </aside>`;
}
// A prévia da página: o mesmo htmlComFotos do app (telas/ia.js) — as fotos do banco entram no HTML
// (base64) e o cabeçalho fixo vira estático só na prévia. Sem logo nem fotos do visitante aqui.
function htmlComFotosLP(r) {
  let html = String(r.html || '');
  const semImg = (h, url) => h.replace(new RegExp(`<img[^>]*${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^>]*>`, 'g'), '');
  (r.imagens || []).forEach((im) => {
    const foto = im.b64 ? `data:image/jpeg;base64,${im.b64}` : null;
    if (im.url) html = foto ? html.split(im.url).join(foto) : semImg(html, im.url);
  });
  const estiloPrevia = '<style>.topo{position:static!important}</style>';
  return html.includes('</head>') ? html.replace('</head>', `${estiloPrevia}</head>`) : html;
}
const fone = (dentro) => `<div class="lp-fone"><div class="lp-fone-notch" aria-hidden="true"></div><div class="lp-fone-tela">${dentro}</div></div>`;
const cabResultado = (rotulo, titulo, linha) => `<div class="lp-resultado-cab"><span class="rotulo">${esc(rotulo)}</span><h3>${esc(titulo)}</h3>
  <p class="fraco">${linha}</p></div>`;
const acoesConta = (baixar) => `<div class="acoes lp-resultado-acoes">${baixar || ''}
  <a class="btn" href="../app/#/cadastro">Criar conta grátis para guardar</a></div>`;
function resultadoLP(r) {
  ULTIMO_HTML = htmlComFotosLP(r);
  ULTIMO_NOME_HTML = r.tipo_formato === 'cardapio' ? 'meu-cardapio.html' : 'minha-pagina.html';
  const hoje = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const temFotos = Boolean(r.imagens?.length);
  const temContato = /wa\.me|instagram\.com/.test(String(r.html || ''));
  const detalhes = ['seus textos', ...(temFotos ? ['as fotos'] : []), ...(temContato ? ['o botão de contato ligado'] : [])];
  const lista = detalhes.length > 1 ? `${detalhes.slice(0, -1).join(', ')} e ${detalhes[detalhes.length - 1]}` : detalhes[0];
  const ehCardapio = r.tipo_formato === 'cardapio';
  return `<article class="card pad lp-noticia">
    <p class="lp-noticia-eyebrow">Notícia · ${esc(hoje)}</p>
    <h3>Parabéns, ${esc(r.titulo)}: ${ehCardapio ? 'seu cardápio está pronto' : 'sua página de vendas está pronta'}</h3>
    <p class="fraco">${ehCardapio ? `A partir de hoje, quem chegar até você encontra o cardápio completo${temContato ? ' e pede direto no WhatsApp' : ''}` : 'A partir de hoje, quem chegar até você encontra uma página completa'} — com ${lista}. É só baixar, publicar e compartilhar o link.</p>
  </article><section class="card pad lp-resultado">
    ${cabResultado(ehCardapio ? 'Cardápio pronto' : 'Página pronta', r.titulo, `${esc(r.estilo || 'Estilo personalizado')} · ${r.imagens?.length || 0} fotos escolhidas pela IA`)}
    ${fone('<iframe title="Prévia da página gerada" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe>')}
    ${String(r.html || '').includes('[preencha') ? '<p class="fraco">O que está marcado como <mark class="preencha">[preencha: …]</mark> você não contou nas respostas: troque por um dado real antes de publicar.</p>' : ''}
    ${r.avisoMidia ? `<p class="fraco">${esc(r.avisoMidia)}</p>` : ''}
    ${acoesConta(`<button class="btn acao" type="button" data-baixar-html>${ic('download')}Baixar HTML</button>`)}
    ${ofertaProHTML()}</section>`;
}
const ROT_FORMATO = { '9:16': 'Reels/Stories 9:16', '1:1': 'Feed 1:1', '16:9': 'Horizontal 16:9' };
function resultadoMotion(r) {
  return `<section class="card pad lp-resultado">
    ${cabResultado('Animação pronta', r.titulo, `${esc(ROT_FORMATO[r.formato] || r.formato)} · ${r.duracao} segundos · ${esc(r.estilo || '')}`)}
    ${fone(`<iframe title="Prévia da animação" sandbox="allow-scripts" style="aspect-ratio:${r.w} / ${r.h}"></iframe>`)}
    <p class="fraco">O vídeo sai em MP4, ${r.w}×${r.h}. Crie a conta grátis para baixar o vídeo.</p>
    ${acoesConta('')}
    ${ofertaProHTML()}</section>`;
}
function resultadoCarrossel(r) {
  const pal = r.paleta || {};
  const foto = (im) => (im?.b64 ? `data:${im.tipo || 'image/jpeg'};base64,${im.b64}` : null);
  const marcar = (s) => esc(s).replace(/\[preencha:[^\]]*\]/g, (m) => `<mark class="preencha">${m}</mark>`);
  const slides = [{ tipo: 'capa', titulo: r.capa?.titulo, texto: r.capa?.subtitulo, imagem: r.imagem },
    ...(r.slides || []).map((s) => ({ tipo: 'miolo', titulo: s.titulo, texto: s.texto, imagem: s.imagem, antes: s.antes })),
    { tipo: 'final', titulo: r.final?.titulo, texto: r.final?.texto, cta: r.final?.cta }];
  const SETS_CAR = { marca: ['Roxo e limão', '#1b0039', '#3a0b78', '#ffffff', '#dfff3f', '#d9cdf0'], claro: ['Editorial claro', '#f6f3ee', '#ece6dc', '#17151a', '#e4572e', '#5d5a60'], escuro: ['Preto e branco', '#0f0f12', '#1d1d22', '#f6f6f6', '#ffffff', '#a6a6ae'], pastel: ['Pastel', '#fde9e4', '#f9d7cf', '#3a1d29', '#c2255c', '#76525e'] };
  const n = slides.length;
  const legenda = `${r.legenda || ''}\n\n${(r.hashtags || []).join(' ')}`.trim();
  return `<section class="card pad lp-resultado">
    ${cabResultado('Carrossel pronto', r.titulo, `${n} slides · ${esc(r.formato || '')}`)}
    <div class="car-sets" role="group" aria-label="Visual dos slides">${Object.entries(SETS_CAR).map(([k, v], i) => `<button class="btn pequeno car-set" type="button" data-car-set="${k}" aria-pressed="${i === 0}"><i style="background:${v[1]};box-shadow:inset -10px 0 0 ${v[4]}"></i>${v[0]}</button>`).join('')}</div>
    ${fone(`<div class="lp-car-faixa" tabindex="0" aria-label="Slides do carrossel" style="--car-fundo:${esc(pal.fundo || '#1b0039')};--car-fundo2:${esc(pal.fundo2 || '#3a0b78')};--car-texto:${esc(pal.texto || '#ffffff')};--car-destaque:${esc(pal.destaque || '#dfff3f')};--car-suave:${esc(pal.suave || pal.texto || '#d9cdf0')}">${slides.map((s, i) => {
      const imgSrc = foto(s.imagem);
      return `<div class="lp-car-slide lp-car-${s.tipo}">
        ${imgSrc ? `<span class="lp-car-foto"><img src="${imgSrc}" alt=""></span>` : ''}
        ${s.tipo === 'miolo' ? `<span class="lp-car-num">${String(i).padStart(2, '0')}</span>` : ''}
        <b>${marcar(s.titulo || '')}</b>${s.antes ? `<p class="lp-car-antes">${marcar(s.antes)}</p>` : ''}<p>${marcar(s.texto || '')}</p>
        ${s.cta ? `<span class="lp-car-cta">${marcar(s.cta)}</span>` : s.tipo === 'capa' ? '<span class="lp-car-cta">Arraste →</span>' : ''}
        <small>${i + 1}/${n}</small></div>`;
    }).join('')}</div>`)}
    <p class="fraco">Arraste para o lado para ver os slides.</p>
    <div class="car-legenda"><h3 class="ia-sec">Legenda</h3><p>${marcar(r.legenda || '')}</p><p class="fraco">${esc((r.hashtags || []).join(' '))}</p></div>
    ${acoesConta(`<button class="btn acao" type="button" data-copiar-legenda="${esc(legenda)}">${ic('copy')}Copiar legenda</button>`)}
    ${ofertaProHTML()}</section>`;
}
function limiteHTML(tipo, estilo) {
  const G = GER[tipo];
  const nome = tipo === 'pagina' && estilo === 'cardapio' ? 'cardápio' : G.nome;
  return `<div class="card pad lp-limite">${ic('lock', 'g')}<h3>Você já usou sua criação grátis sem conta</h3>
    <p class="mudo">Crie a conta grátis e ganhe 3 criações por dia, 8 mensagens no Agente e até 8 posts por dia. No Acesso Pro são 30 criações e 100 mensagens por dia.</p>
    <div class="acoes"><a class="btn acao" href="../app/#/cadastro">Criar conta grátis</a></div>
    ${ofertaProHTML()}</div>`;
}
// Abrir o gerador: o card vira o formulário; clicar de novo fecha.
$('#lp-dentro').addEventListener('click', (e) => {
  const bt = e.target.closest('[data-gerador]');
  if (!bt) return;
  const tipo = bt.dataset.gerador;
  const aberto = bt.getAttribute('aria-pressed') === 'true';
  document.querySelectorAll('#lp-dentro [data-gerador]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  const caixa = $('#lp-gerador');
  if (aberto) { caixa.innerHTML = ''; return; }
  bt.setAttribute('aria-pressed', 'true');
  caixa.innerHTML = formGerador(tipo);
  caixa.scrollIntoView({ block: 'start', behavior: 'smooth' });
  caixa.querySelector('textarea')?.focus({ preventScroll: true });
});
$('#lp-gerador').addEventListener('change', (e) => {
  const select = e.target.closest('select[name="estilo"]');
  const form = e.target.closest('form[data-gerador="pagina"]');
  if (!select || !form) return;
  const config = BRIEFING_POR_ESTILO[select.value];
  if (!config) return;
  const briefing = form.elements.briefing;
  briefing.maxLength = config.max;
  briefing.placeholder = config.exemplo;
  const rotulo = form.querySelector('label[for="lp-briefing"]');
  if (rotulo) rotulo.textContent = config.rotulo;
  const titulo = form.querySelector('[data-lp-titulo]');
  if (titulo) titulo.textContent = config.titulo;
  const sub = form.querySelector('[data-lp-sub]');
  if (sub) sub.textContent = config.sub;
  const botao = form.querySelector('[data-lp-botao]');
  if (botao) botao.textContent = config.botao;
});
$('#lp-gerador').addEventListener('submit', async (e) => {
  const form = e.target.closest('form[data-gerador]');
  if (!form) return;
  e.preventDefault();
  const tipo = form.dataset.gerador;
  const G = GER[tipo];
  const bt = form.querySelector('[type="submit"]');
  if (bt.disabled) return;
  const briefing = {};
  for (const [k, v] of new FormData(form).entries()) { const s = String(v).trim(); if (s) briefing[k] = s; }
  if (!briefing.briefing || briefing.briefing.length < 2) { form.querySelector('textarea')?.focus(); return; }
  const maxBriefing = tipo === 'pagina' ? (BRIEFING_POR_ESTILO[briefing.estilo]?.max || 1200) : 1200;
  if (briefing.briefing.length > maxBriefing) {
    form.querySelector('textarea')?.focus();
    form.querySelector('.lp-status').innerHTML = `<p class="fraco">O briefing aceita até ${maxBriefing} caracteres neste formato. Corte um pouco para nada se perder.</p>`;
    return;
  }
  const statusEl = form.querySelector('.lp-status');
  bt.disabled = true;
  statusEl.innerHTML = `<p class="lp-espera" role="status"><span class="lp-pontos" aria-hidden="true"><i></i><i></i><i></i></span> ${esc(G.esperando)}</p>`;
  try {
    await sessaoParaGerar();
    const r = await chamarIA({ acao: G.acao, briefing, origem: 'lp' });
    if (r.ok) {
      const html = tipo === 'pagina' ? resultadoLP(r) : tipo === 'carrossel' ? resultadoCarrossel(r) : resultadoMotion(r);
      statusEl.innerHTML = html;
      const sec = statusEl.querySelector('.lp-resultado');
      if (tipo === 'pagina') {
        const ifr = sec.querySelector('iframe');
        if (ifr) ifr.srcdoc = ULTIMO_HTML;
      }
      if (tipo === 'video') {
        const ifr = sec.querySelector('iframe');
        try {
          const MO = await import('../assets/js/motion.js?v=202612182157');
          const fonte = await MO.carregarFonte().catch(() => '');
          if (ifr?.isConnected) ifr.srcdoc = MO.montarHTML(r, fonte, {});
        } catch (erro) { console.warn('Sem a prévia animada; o cartão e a oferta continuam.', erro); }
      }
      prepararCheckout(sec);
      sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else if (r.motivo === 'limite') {
      statusEl.innerHTML = limiteHTML(tipo, briefing.estilo);
      prepararCheckout(statusEl);
      statusEl.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else {
      statusEl.innerHTML = `<div class="card pad erro-ia"><p>${esc(r.erro || 'Não deu certo agora.')}</p>
        <button class="btn fantasma" type="button" data-tentar>${ic('refresh-cw')}Tentar de novo</button></div>`;
    }
  } catch (erro) {
    statusEl.innerHTML = `<div class="card pad erro-ia"><p>${esc(erro.message || 'Não deu certo agora.')}</p>
      <button class="btn fantasma" type="button" data-tentar>${ic('refresh-cw')}Tentar de novo</button></div>`;
  } finally { bt.disabled = false; }
});
$('#lp-gerador').addEventListener('click', (e) => {
  if (e.target.closest('[data-tentar]')) { document.querySelector('#lp-gerador form')?.requestSubmit(); return; }
  const baixar = e.target.closest('[data-baixar-html]');
  if (baixar && ULTIMO_HTML) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ULTIMO_HTML], { type: 'text/html' })); a.download = ULTIMO_NOME_HTML;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return;
  }
  const setCar = e.target.closest('[data-car-set]');
  if (setCar) { const SETS = { marca: ['#1b0039', '#3a0b78', '#ffffff', '#dfff3f', '#d9cdf0'], claro: ['#f6f3ee', '#ece6dc', '#17151a', '#e4572e', '#5d5a60'], escuro: ['#0f0f12', '#1d1d22', '#f6f6f6', '#ffffff', '#a6a6ae'], pastel: ['#fde9e4', '#f9d7cf', '#3a1d29', '#c2255c', '#76525e'] }; const v = SETS[setCar.dataset.carSet]; const faixa = document.querySelector('.lp-car-faixa'); if (v && faixa) { faixa.style.setProperty('--car-fundo', v[0]); faixa.style.setProperty('--car-fundo2', v[1]); faixa.style.setProperty('--car-texto', v[2]); faixa.style.setProperty('--car-destaque', v[3]); faixa.style.setProperty('--car-suave', v[4]); document.querySelectorAll('[data-car-set]').forEach((x) => x.setAttribute('aria-pressed', String(x === setCar))); } return; }
  const leg = e.target.closest('[data-copiar-legenda]');
  if (leg) copiar(leg.dataset.copiarLegenda, leg);
});

montar().then(() => prepararCheckout()); // cada seção trata o próprio erro (item 11)

// Vídeo da LP: troca a capa pelo player só no clique (o arquivo de 24 MB não pesa no carregamento da página)
document.querySelector('.lp-video-capa')?.addEventListener('click', (e) => {
  const v = document.createElement('video');
  Object.assign(v, { src: '../assets/midia/video/drive-2-0-16x9.mp4', controls: true, autoplay: true, playsInline: true, poster: '../assets/midia/video/drive-2-0-capa.webp' });
  e.currentTarget.replaceWith(v); v.play().catch((erro) => console.warn('Não deu para tocar o vídeo da landing.', erro));
});

// iPhone "Como é por dentro": hora real na barra do iOS e vídeo rolando sozinho, infinito
(() => {
  const hora = document.getElementById('lp-ios-hora');
  const tick = () => { if (hora) hora.textContent = new Date().toLocaleTimeString('pt-BR', { hour: 'numeric', minute: '2-digit' }); };
  tick(); setInterval(tick, 30000);
  const v = document.getElementById('lp-iphone-video');
  if (!v) return;
  v.muted = true; v.defaultMuted = true; v.playsInline = true;
  const tocar = () => { v.muted = true; v.play().catch(() => {}); };
  new IntersectionObserver((e) => { e[0].isIntersecting ? tocar() : v.pause(); }, { threshold: 0.35 }).observe(v);
  v.addEventListener('ended', () => { v.currentTime = 0; tocar(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tocar(); });
})();
