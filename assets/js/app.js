// Área do membro da v3: shell, rotas e travas (login, primeiro acesso).
import { MARCA, marcaHTML } from './marca.js?v=202612232100';
import { esc, ic, $, $$, aplicarTema, temasHTML, toast, copiar, modal, img, src, primeiroNome, retentarCssQueFalhou } from './ui.js?v=202612232100';
import * as C from './conta.js?v=202612232100';
import * as D from './dados.js?v=202612232100';
import { evento } from './uso.js?v=202612232100';
// topo.js usa telas que importam este arquivo: carregar sob demanda evita o ciclo na abertura
const atualizarTopo = () => import('./topo.js?v=202612232100').then((m) => m.atualizarTopo());

// Versão única do deploy: TODOS os módulos, CSS e JSONs usam este mesmo ?v=.
// Quando ela muda, o navegador baixa tudo novo junto — sem mistura de versão velha
// com versão nova, e o adiantar() abaixo aquece exatamente os módulos que as rotas pedem.
const VERSAO = '202612232100';
aplicarTema();

// ---------- Menu (ARQUITETURA 3.2): Início + 3 grupos. Ajustes 3 (1.4): entra "Salvos" e "Como funciona" vai para o fim ----------
const MENU = [
  // Ajustes 3 (3.5): o Agente logo abaixo do Início, o lugar de destaque que a Parte 2 deixou medido (rótulo "Agente" a pedido do Pedro, 18/12)
  { grupo: null, itens: [{ id: 'inicio', rota: '#/inicio', nome: 'Início', icone: 'house' }, { id: 'ia', rota: '#/ia', nome: 'Agente', icone: 'brain', classe: 'menu-ia' }, { id: 'jornada', rota: '#/jornada', nome: 'Jornada', icone: 'map' }] },
  { grupo: 'estudar', itens: [
    { id: 'em-alta', rota: '#/em-alta', nome: 'Em alta', icone: 'trophy' },
  ] },
  // Negócios é a área (pedido do Pedro, 14/12): Negócios com IA é a primeira aba e
  // Jornadas, Projetos prontos, Aprenda em 1 min e Biblioteca têm aba própria.
  { grupo: 'negócios', itens: [
    { id: 'negocios', rota: '#/negocios', nome: 'Negócios', icone: 'briefcase' },
  ] },
  { grupo: 'você', itens: [
    { id: 'salvos', rota: '#/salvos', nome: 'Salvos', icone: 'bookmark' },
    { id: 'nivel', rota: '#/nivel', nome: 'Seu progresso', icone: 'trending-up' },
    { id: 'conquistas', rota: '#/conquistas', nome: 'Conquistas', icone: 'trophy' },
    { id: 'como-funciona', rota: '#/como-funciona', nome: 'Como funciona', icone: 'circle-help' },
  ] },
];
// Ícones do menu inferior aprovados pelo Pedro (14/12): house, brain, trophy, briefcase e user
const ABAS = [
  { id: 'inicio', rota: '#/inicio', nome: 'Início', icone: 'house' },
  { id: 'ia', rota: '#/ia', nome: 'Agente', icone: 'brain' },
  { id: 'jornada', rota: '#/jornada', nome: 'Jornada', icone: 'map' },
  { id: 'negocios', rota: '#/negocios', nome: 'Negócios', icone: 'briefcase', tambem: ['projetos', '1-minuto', 'biblioteca', 'guias'] },
  { id: 'voce', rota: '#/voce', nome: 'Você', icone: 'user', tambem: ['salvos', 'nivel', 'conquistas', 'planos', 'perfil', 'certificado', 'como-funciona'] },
];

// ---------- Rotas ----------
// Guias que viraram jornada: o link antigo leva para a 1ª missão da ilha
const GUIA_VIROU = { 'jarvis-gratis-stack': 'jarvis/1', 'segundo-cerebro-claude-obsidian': 'jarvis/6', 'time-social-media-agentes': 'carrosseis/1', 'motion-com-ia-vocabulario': 'video-e-motion/1', 'trafego-pago-grupo-de-ofertas': 'grupo-de-ofertas/4', 'kit-inicial-claude-code': 'claude-do-zero/7', 'hooks-claude-code': 'claude-do-zero/7', 'time-de-agentes-programacao': 'claude-do-zero/11' };
// Projetos que viraram jornada: o card leva para a jornada
// Guias cortados na 1.2 (sem fonte): o link antigo leva para a lista
const GUIA_SAIU = ['automatizar-qualquer-processo', 'clonar-ferramenta-com-ia', 'designer-de-ia-orientado-por-dados', 'diagnostico-empresa-7-blocos', 'entender-codigo-herdado', 'seo-geo-equipe-de-agentes'];
const PROJETO_VIROU = { chicote: 'pagina-de-vendas/1', garimpo: 'venda-sites-locais/1', zapflow: 'atendimento-whatsapp/1', 'pega-oferta': 'grupo-de-ofertas/1', pagecraft: 'venda-sites-locais/7' };
// Mapas antigos que viraram outra jornada (o mesmo de-para do schema-v3-jornadas-migracao.sql): o link antigo abre a jornada nova
const JORNADA_VIROU = { 'comece-aqui': 'jarvis', 'do-zero': 'claude-do-zero', 'vender-mais': 'pagina-de-vendas', 'atendimento-automatico': 'atendimento-whatsapp',
  'conteudo-que-traz-cliente': 'carrosseis', 'primeiro-dinheiro': 'venda-sites-locais', 'seu-software': 'crie-seu-app' };
const ROTAS = [
  [/^#\/inicio$/, () => import('./telas/inicio.js?v=202612232100').then((m) => m.inicio())],
  // Links antigos: #/mapas virou #/jornada (parte 3.3); mapa que virou outra jornada abre a jornada nova
  [/^#\/(?:mapas|jornada)\/(comece-aqui|do-zero|vender-mais|atendimento-automatico|conteudo-que-traz-cliente|primeiro-dinheiro|seu-software)(?:\/\d+)?$/, (id) => { location.replace(`#/jornada/${JORNADA_VIROU[id]}`); return null; }],
  [/^#\/mapas(\/[\w/-]+)?$/, (sub) => { location.replace(`#/jornada${sub || ''}`); return null; }],
  [/^#\/temporada\/metodo$/, () => import('./telas/temporada.js?v=202612232100').then((m) => m.metodo())],
  // Jornada é o mapa; Em alta é só a Season real do mês (pedido do Pedro, 17/12)
  [/^#\/em-alta$/, () => import('./telas/temporada.js?v=202612232100').then((m) => m.telaEmAlta())],
  [/^#\/season$/, () => { location.replace('#/em-alta'); return null; }],
  [/^#\/jornada$/, () => import('./telas/jornada.js?v=202612232100').then((m) => m.lista())],
  // Item 31: #/season/<jornada> (e a missão) leva à jornada certa, no endereço canônico
  [/^#\/season\/([\w-]+)(?:\/(\d+))?$/, (id, n) => { location.replace(`#/jornada/${id}${n ? `/${n}` : ''}`); return null; }],
  [/^#\/jornada\/([\w-]+)$/, (id) => import('./telas/jornada.js?v=202612232100').then((m) => m.pagina(id))],
  [/^#\/jornada\/([\w-]+)\/(\d+)$/, (id, n) => import('./telas/jornada.js?v=202612232100').then((m) => m.missao(id, Number(n)))],
  // O curso de Engenharia virou a jornada engenharia-de-ia (parte 3.3)
  [/^#\/engenharia(?:\/(e\d\d))?$/, async (estudo) => {
    const j = await D.jornada('engenharia-de-ia');
    const m = estudo && D.missoesDe(j).find((x) => x.estudo === estudo);
    location.replace(`#/jornada/engenharia-de-ia${m ? `/${m.numero}` : ''}`); return null;
  }],
  [/^#\/1-minuto\/([\w-]+)$/, (i) => import('./telas/grupo8.js?v=202612221000').then((m) => m.aprendaDetalhe(i))],
  [/^#\/1-minuto(?:\?i=([\w-]+))?$/, (i) => import('./telas/aprenda.js?v=202612232100').then((m) => m.aprenda(i))],
  [/^#\/omniroute$/, () => { location.replace('#/jornada/jarvis/4'); return null; }],
  [/^#\/projetos$/, () => import('./telas/conteudos.js?v=202612232100').then((m) => m.projetos())],
  [/^#\/projetos\/([\w-]+)\/(\d+)$/, (s, n) => import('./telas/conteudos.js?v=202612232100').then((m) => m.projetoEtapa(s, Number(n)))],
  [/^#\/projetos\/([\w-]+)$/, (s) => PROJETO_VIROU[s] ? (location.replace(`#/jornada/${PROJETO_VIROU[s]}`), null) : import('./telas/conteudos.js?v=202612232100').then((m) => m.projeto(s))],
  [/^#\/guias$/, () => (location.replace('#/biblioteca'), null)],
  [/^#\/guias\/([\w-]+)$/, (s) => s === 'chefe-de-gabinete-ia' ? (location.replace('#/guias/grok-bot'), null) : GUIA_VIROU[s] ? (location.replace(`#/jornada/${GUIA_VIROU[s]}`), null) : GUIA_SAIU.includes(s) ? (location.replace('#/biblioteca'), null) : import('./telas/conteudos.js?v=202612232100').then((m) => m.guia(s))],
  [/^#\/biblioteca$/, () => import('./telas/conteudos.js?v=202612232100').then((m) => m.biblioteca())],
  [/^#\/biblioteca\/([\w.-]+)$/, (s) => import('./telas/conteudos.js?v=202612232100').then((m) => m.ferramenta(s))],
  [/^#\/negocios$/, () => import('./telas/negocios.js?v=202612232100').then((m) => m.lista())],
  [/^#\/negocios\/jornadas$/, () => (location.replace('#/jornada'), null)], // Jornada vive no menu próprio (Pedro, 17/12)
  [/^#\/negocios\/([\w-]+)\/([\w-]+)$/, (id, b) => import('./telas/negocios.js?v=202612232100').then((m) => m.etapa(id, b))],
  [/^#\/negocios\/([\w-]+)$/, (id) => import('./telas/negocios.js?v=202612232100').then((m) => m.modelo(id))],
  [/^#\/(?:renda|ganhar-dinheiro)(\/[\w-]+)?$/, (sub) => { location.replace(`#/negocios${sub || ''}`); return null; }], // nomes antigos
  [/^#\/nivel$/, () => import('./telas/nivel.js?v=202612232100').then((m) => m.nivel())],
  [/^#\/certificado$/, () => import('./telas/nivel.js?v=202612232100').then((m) => m.certificado())],
  [/^#\/certificado\/engenharia$/, () => import('./telas/nivel.js?v=202612232100').then((m) => m.certificadoEngenharia())],
  // Verificação pública do certificado: abre sem conta, com o código do link ou digitado.
  [/^#\/verificar(?:\/([\w-]+))?$/, (codigo) => import('./telas/nivel.js?v=202612232100').then((m) => m.verificar(codigo))],
  [/^#\/conquistas$/, () => import('./telas/conquistas.js?v=202612232100').then((m) => m.conquistas())],
  [/^#\/planos$/, () => import('./telas/planos.js?v=202612232100').then((m) => m.planos())],
  [/^#\/bem-vindo-pro$/, () => import('./telas/planos.js?v=202612232100').then((m) => m.bemVindoPro())],
  [/^#\/perfil$/, () => import('./telas/perfil.js?v=202612232100').then((m) => m.perfil())],
  [/^#\/voce$/, () => import('./telas/perfil.js?v=202612232100').then((m) => m.voce())],
  [/^#\/como-funciona$/, () => import('./telas/perfil.js?v=202612232100').then((m) => m.comoFunciona())],
  [/^#\/salvos$/, () => import('./telas/salvos.js?v=202612232100').then((m) => m.salvos())],
  [/^#\/ia$/, () => import('./telas/ia.js?v=202612232100').then((m) => m.chat())],
  [/^#\/ia\/pagina$/, () => import('./telas/ia.js?v=202612232100').then((m) => m.pagina())],
  [/^#\/ia\/clonar-site$/, () => import('./telas/ia.js?v=202612232100').then((m) => m.clonarSite())],
  [/^#\/ia\/posts$/, () => import('./telas/ia.js?v=202612232100').then((m) => m.posts())],
  [/^#\/ia\/motion$/, () => import('./telas/ia.js?v=202612232100').then((m) => m.motion())], // Parte 3C
  [/^#\/ia\/carrossel$/, () => import('./telas/ia.js?v=202612232100').then((m) => m.carrossel())], // parte 3.5
  [/^#\/criadores$/, () => { location.replace('#/jornada'); return null; }], // Criadores saiu do menu; link antigo cai na Jornada
  [/^#\/creditos$/, () => import('./telas/perfil.js?v=202612232100').then((m) => m.creditos())],
];
const TELAS_SEM_SHELL = /^#\/(entrar|cadastro|esqueci|nova-senha|quiz)/;
const TELAS_ABERTAS = /^#\/(entrar|cadastro|esqueci)$/;

let recuperando = new URLSearchParams(location.search).has('recuperar');

function secaoAtiva(hash) {
  const secao = (hash.match(/^#\/([\w-]+)/) || [])[1] || 'inicio';
  if (secao === 'season' || secao === 'temporada') return 'em-alta'; // Season e o método acendem Em alta
  if (['creditos', 'bem-vindo-pro'].includes(secao)) return 'voce'; // item 31: créditos e boas-vindas do Pro são da área Você
  if (['projetos', '1-minuto', 'biblioteca', 'guias'].includes(secao)) return 'negocios'; // abas da área acendem o botão Negócios
  if (/^#\/ia\/(?:pagina|posts|motion|carrossel|clonar-site)$/.test(hash)) {
    const origem = (telaAtual && telaAtual.match(/^#\/([\w-]+)/) || [])[1];
    return origem === 'inicio' ? 'inicio' : 'ia';
  }
  return secao;
}

// ---------- Shell ----------
function saldoHTML() {
  if (!C.E.perfil) return '';
  if (C.proTemporario()) {
    const ate = C.proAte(); const hora = ate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `<a class="saldo" href="#/planos"><b>Pro até ${ate.toDateString() === new Date().toDateString() ? '' : 'amanhã, '}${hora}</b> · 30 criações/dia</a>`;
  }
  if (C.admin()) return `<label class="saldo admin-ver">${ic('key-round', 'p')}Admin · ver como <select data-ver-como aria-label="Ver o site como"><option value="">real (${C.nivelReal()})</option>${[1, 2, 3, 4, 5].map((n) =>
    `<option value="${n}" ${C.E.verComo === n ? 'selected' : ''}>progresso ${n}</option>`).join('')}</select></label>`;
  if (C.pro()) return '<span class="saldo">Pro · 30 criações/dia</span>';
  // Ajustes 3 (1.5), pedido do Pedro: "exclua do menu o texto visivel '2/3 conteudos hoje'". O limite continua no servidor
  // e o aviso aparece quando a pessoa bate nele (forbia.js, porta)
  return '';
}
function contaHTML() {
  const p = C.E.perfil || {};
  const nome = C.visitante() ? 'Visitante' : (p.nome || 'Membro');
  const inicial = esc(nome.trim()[0] || 'M').toUpperCase();
  return `<a class="conta" href="#/perfil"><span class="avatar" aria-hidden="true">${inicial}</span>
    <span><b>${esc(primeiroNome(nome))}</b> ${C.pro() && !C.admin() ? '<span class="selo-pro">PRO</span>' : ''}<small>${C.visitante() ? 'Sem conta · criar conta grátis' : 'Perfil e conta'}</small></span></a>`;
}
function montarShell() {
  document.body.innerHTML = `
    <a class="sr pular" href="#/inicio" data-pular>Pular para o conteúdo</a>
    <div class="shell">
      <nav class="lateral" aria-label="Menu principal">
        ${marcaHTML()}
        ${MENU.map((g) => `${g.grupo ? '<hr class="menu-sep">' : ''}${g.itens.map((i) =>
          `<a class="menu-item${i.classe ? ` ${i.classe}` : ''}" data-sec="${i.id}" href="${i.rota}">${ic(i.icone)}<span>${i.nome}</span></a>`).join('')}`).join('')}
        <div class="lateral-pe">
          <div id="saldo-lat"></div>
          <a class="btn acao" id="btn-planos" href="#/planos">${ic('credit-card')}Planos</a>
          ${temasHTML()}
          <div id="conta-lat"></div>
        </div>
      </nav>
      <div class="principal">
        <header class="topo-movel">${marcaHTML()}<div class="topo-acoes" data-topo-acoes></div><div id="saldo-mov"></div></header>
        <header class="topo-app"><div class="topo-acoes" data-topo-acoes></div></header>
        <main id="conteudo" class="conteudo" tabindex="-1"></main>
        <nav class="abas-movel" aria-label="Atalhos">${ABAS.map((a) => `<a href="${a.rota}" data-aba="${a.id}">${a.imagem ? `<img class="ic ic-robo" src="${src(a.imagem)}" alt="" aria-hidden="true">` : ic(a.icone)}<span>${a.nome}</span></a>`).join('')}</nav>
      </div>
    </div>`;
  aplicarTema();
}
// "Pular para o conteúdo": o hash é a rota, então o atalho não pode ser href="#conteudo"
// (viraria "Essa página não existe"). Ele só move o foco para o conteúdo, sem mexer no endereço.
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-pular]')) return;
  e.preventDefault();
  $('#conteudo')?.focus({ preventScroll: false });
});
// O topo (nível, medalhas, sequência, sino) só pode mudar quando algo acontece — concluir,
// subir de nível, entrar/sair — e nunca só por trocar de aba. Antes, cada render() rebaixava
// os dados do topo e reescrevia o cabeçalho depois da tela aparecer, competindo com a aba e
// dando salto no topo. Aqui o topo só é recalculado quando marcado como sujo.
let topoSujo = true;
export const marcarTopoSujo = () => { topoSujo = true; };
function atualizarShell(hash) {
  if (!$('.shell')) montarShell();
  const sec = secaoAtiva(hash);
  $$('.menu-item').forEach((a) => (a.dataset.sec === sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $$('.abas-movel a').forEach((a) => {
    const aba = ABAS.find((x) => x.id === a.dataset.aba);
    const on = aba.id === sec || (aba.tambem || []).includes(sec);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  // Só reescreve o saldo e a conta se o HTML mudou — reescrever a cada troca fazia o
  // cabeçalho piscar e derrubava o foco de quem estava nele.
  const saldo = saldoHTML();
  if ($('#saldo-lat').innerHTML !== saldo) $('#saldo-lat').innerHTML = saldo;
  if ($('#saldo-mov').innerHTML !== saldo) $('#saldo-mov').innerHTML = saldo;
  const conta = contaHTML();
  if ($('#conta-lat').innerHTML !== conta) $('#conta-lat').innerHTML = conta;
  if (topoSujo) { topoSujo = false; atualizarTopo().catch((e) => console.error(e)); }
  // O botão de Planos é a ação limão do menu; dentro de Planos ele some para não competir com a tela
  $('#btn-planos').hidden = sec === 'planos' || hash === '#/bem-vindo-pro' || (C.pro() && !C.proTemporario());
}
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-ver-como]')) { C.verComo(Number(e.target.value) || null); marcarTopoSujo(); render(); }
});

// ---------- Rodapé do app ----------
export const rodape = () => `<footer class="rodape-app">
  <a href="../termos.html">Termos</a><a href="../privacidade.html">Privacidade</a><a href="#/creditos">Créditos</a>
  <a href="${MARCA.whatsapp}" target="_blank" rel="noopener">Suporte no WhatsApp</a></footer>`;

// ---------- Depois de concluir: um aviso só, ou a tela de nível novo ----------
export async function celebrar(r) {
  if (!r) return;
  marcarTopoSujo();
  atualizarTopo().catch((e) => console.error('Não deu para atualizar o topo:', e));
  const [niv, conq] = await Promise.all([D.niveis(), D.conquistas()]);
  const todas = conq.grupos.flatMap((g) => g.badges);
  const novas = (r.badges || []).map((id) => todas.find((b) => b.id === id)).filter(Boolean);
  // Momento de intenção: subiu de nível → o cartão de sinal vem depois da festa
  if (r.subiu) import('./sinal.js?v=202612232100').then((m) => m.mostrarSinal('nivel')).catch((e) => console.error('Não deu para mostrar o cartão de sinal:', e));
  // Ilha conquistada (parte 3.3): o baú; o cartão de sinal vem como recompensa depois dele
  if (r.ilha_concluida && await import('./telas/bau.js?v=202612232100').then((m) => m.mostrarBau(r.ilha_concluida)).catch((e) => { console.error('Não deu para abrir o bônus:', e); return false; })) {
    for (const b of novas) toast(`Medalha nova: <b>${esc(b.nome)}</b>. ${esc(b.descricao)}`, b.icone);
    import('./sinal.js?v=202612232100').then((m) => m.mostrarSinal('nivel')).catch((e) => console.error('Não deu para mostrar o cartão de sinal:', e));
    return;
  }
  if (r.subiu) {
    const n = niv.niveis[r.nivel - 1];
    modal(`<div class="midia quadro-4x3">${img(n.capa, null, `Progresso ${n.n}: ${n.nome}`, { eager: true })}</div>
      <div class="modal-corpo"><span class="rotulo">Progresso ${n.n}</span><h2>Você agora é ${esc(n.nome)}</h2>
      <p class="mudo">${esc(n.frase)}</p>
      ${novas.length ? `<p class="fraco">${novas.length === 1 ? 'Medalha nova' : 'Medalhas novas'}: ${novas.map((b) => esc(b.nome)).join(', ')}</p>` : ''}
      <div class="acoes"><button class="btn acao" data-fechar>Continuar</button><a class="btn" href="#/nivel" data-fechar>Ver seu progresso</a></div></div>`, { classe: 'festa' });
    return;
  }
  for (const b of novas) toast(`Medalha nova: <b>${esc(b.nome)}</b>. ${esc(b.descricao)}`, b.icone);
  if (r.dia?.ganhou_escudo) toast('Você ganhou uma folga: ela cobre um dia perdido da sequência.', 'shield');
  // Prêmio com prova: a etapa comum não trava; o crédito espera uma criação no Agente.
  if (r.pendente_prova) {
    await import('./telas/bau.js?v=202612232100').then((m) => m.explicarPendenteProva()).catch((e) => console.error(e));
    return;
  }
  if (r.credito_bau) {
    const classe = r.credito_bau.especial ? 'especial' : 'comum';
    toast('Você ganhou um crédito de bônus. <a href="#/em-alta">Abrir agora</a>', 'gift', 7000);
    await import('./telas/bau.js?v=202612232100').then((m) => m.mostrarBauClasse(classe)).catch((e) => console.error(e));
    return;
  }
  for (const x of r.premios_conquistados || []) toast('Prêmio conquistado esperando resgate no <a href="#/em-alta">Em alta</a>.', 'gift', 7000);
  if (r.jornada_concluida && !novas.length) toast('Jornada concluída. Veja a medalha em Conquistas.', 'flag'); // com medalha nova, o aviso dela já basta
}

// ---------- Copiar (qualquer botão com data-copiar) ----------
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copiar]');
  if (!b) return;
  e.preventDefault();
  const alvo = b.dataset.copiar.startsWith('#') ? $(b.dataset.copiar) : null;
  if (await copiar(alvo ? alvo.textContent : b.dataset.copiar, b)) evento('copiou_prompt', location.hash);
});

// ---------- Destino (parte 3.1) ----------
// O card da LP (landing.js) e o link da Cakto gravam aonde a pessoa quer ir; depois de entrar ou criar a conta, ela cai lá.
// Fica no localStorage por 1 dia: sobrevive à confirmação do e-mail, que abre outra aba.
const DESTINO = 'drive-destino';
// Item 30: o destino aceita "?" e ponto (ex.: #/1-minuto?i=slug,
// #/biblioteca/ferramenta.js), que antes caíam no Início. Continua sendo
// só endereço interno do app: sem esquema (":"), sem barra dupla, sem ".."
// e sem outro "#" — destino guardado nunca vira redirecionamento externo.
function destinoValido(h) {
  return typeof h === 'string' && h.startsWith('#/')
    && /^#\/[\w\-./]+(?:\?[\w\-=&.%]+)?$/.test(h)
    && !h.includes('..') && !h.includes('//') && !h.includes(':');
}
function guardarDestino(h) { if (!destinoValido(h)) return; try { localStorage.setItem(DESTINO, JSON.stringify({ h, em: Date.now() })); } catch { /* sem armazenamento */ } }
function lerDestino() {
  try { const d = JSON.parse(localStorage.getItem(DESTINO) || 'null'); localStorage.removeItem(DESTINO); return d && Date.now() - d.em < 86400000 && destinoValido(d.h) ? d.h : null; } catch { return null; }
}
// guarda o card de onde a pessoa veio (o destino), para levá-la a ele depois do quiz; null apaga
function veioDeCard(d) { try { if (d && destinoValido(d)) sessionStorage.setItem('drive-veio-card', d); else if (d === null) sessionStorage.removeItem('drive-veio-card'); const v = sessionStorage.getItem('drive-veio-card'); return destinoValido(v) ? v : ''; } catch { return destinoValido(d) ? d : ''; } }

// ---------- Voltar: só para tela conhecida dentro do app ----------
// Item 18: o histórico do navegador pode ter vindo da landing ou do Google,
// e voltar por ele expulsava a pessoa do app. A pilha abaixo guarda só as
// telas que abriram aqui dentro; sem tela anterior conhecida, vale o href
// do link (a tela-mãe), que nunca sai do app.
let telaAtual = null; let telaAnterior = null;
const pilhaInterna = [];
function registrarTela(hash) {
  if (pilhaInterna[pilhaInterna.length - 1] === hash) return;
  if (pilhaInterna[pilhaInterna.length - 2] === hash) { pilhaInterna.pop(); return; } // voltou
  pilhaInterna.push(hash);
  if (pilhaInterna.length > 50) pilhaInterna.shift();
}
const rolagem = new Map(); // onde a pessoa estava em cada tela, para o Voltar devolver ao mesmo ponto
document.addEventListener('click', (e) => {
  const a = e.target.closest('.fb-voltar');
  if (!a || e.button !== 0 || e.ctrlKey || e.metaKey) return;
  const anterior = pilhaInterna[pilhaInterna.length - 2];
  if (!anterior || anterior === location.hash) return; // sem tela interna anterior: o href manda
  e.preventDefault();
  location.hash = anterior;
});

// ---------- Render ----------
let renderId = 0;
export async function render() {
  const id = ++renderId;
  // Estilo de tela que falhou antes (ex.: no pré-carregamento) tenta de novo
  // a cada montagem, sem travar a tela: se a rede voltou, ele entra sozinho.
  retentarCssQueFalhou();
  let hash = location.hash || '#/inicio';
  document.getElementById('pagina-impressa')?.remove(); // folha A4 deitada só enquanto um certificado está aberto
  if (recuperando && C.logado()) { hash = '#/nova-senha'; }
  // trava de login
  if (!C.logado() && !TELAS_ABERTAS.test(hash) && hash !== '#/nova-senha') {
    // Visitante sem senha: ganha sessão anônima, faz o quiz e entra;
    // login só depois, para salvar ou continuar de onde parou.
    try { await C.entrarVisitante(); } catch (erro) { console.warn('Não deu para começar como visitante.', erro); }
  }
  if (!C.logado()) {
    // guarda o destino (ex.: #/bem-vindo-pro, vindo da Cakto) para voltar a ele depois de entrar
    if (!TELAS_ABERTAS.test(hash) && hash !== '#/nova-senha') { if (hash !== '#/inicio') guardarDestino(hash); location.replace('#/entrar'); return; }
  } else if (TELAS_ABERTAS.test(hash)) { const d = lerDestino(); if (d) veioDeCard(d); location.replace(d || '#/inicio'); return; }
  // primeiro acesso: as 7 perguntas (com "Pular por agora"), também para quem veio de um card da LP; no fim, ela segue para o card
  if (C.logado() && !recuperando && !C.E.perfil?.onboarding_ok && !C.admin() && !C.lembrado('quiz-depois') && !hash.startsWith('#/quiz') && hash !== '#/bem-vindo-pro' && !hash.startsWith('#/verificar') && !(C.visitante() && /^#\/ia(\/|$)/.test(hash))) {
    location.replace('#/quiz'); return;
  }
  if (TELAS_SEM_SHELL.test(hash)) {
    // Item 13: login e quiz fora do tratamento de erro congelavam a tela
    // anterior se o módulo ou a montagem falhasse. Agora o erro vira a
    // mesma tela de saída do resto do app, com tentar de novo.
    try {
      const m = await (hash.startsWith('#/quiz') ? import('./telas/quiz.js?v=202612232100') : import('./telas/entrada.js?v=202612232100'));
      if (id !== renderId) return;
      $('#conteudo')?._telaAbort?.abort();
      document.body.innerHTML = '';
      await m.tela(hash, { aoTerminar: () => { recuperando = false; const d = veioDeCard() || lerDestino(); veioDeCard(null); history.replaceState(null, '', location.pathname + (d || (hash.startsWith('#/quiz') ? '#/inicio' : '#/inicio'))); render(); } });
    } catch (erro) {
      console.error(erro);
      if (id !== renderId) return;
      document.body.innerHTML = `<div class="card vazio" role="alert" style="margin:24px">${ic('triangle-alert', 'g')}<h2>Não carregou</h2>
        <p>Esta tela não abriu. Confira a conexão e toque em tentar de novo. Seu progresso está salvo.</p>
        <button class="btn" onclick="location.reload()">${ic('refresh-cw')}Tentar de novo</button></div>`;
    }
    return;
  }
  atualizarShell(hash);
  const main = $('#conteudo');
  main._telaAbort?.abort(); // os ouvintes da tela anterior morrem já na troca (item 15)
  if (telaAtual && telaAtual !== hash) rolagem.set(telaAtual, window.scrollY);
  const voltando = hash === telaAnterior;
  main.setAttribute('aria-busy', 'true');
  // A tela antiga fica no lugar por até 250 ms: se a nova ficar pronta antes disso, ela entra
  // direto, sem esqueleto e sem fade — antes o esqueleto genérico entrava na hora e o fade de
  // 0,22 s a partir do invisível davam o "click" a cada troca. Só se passar de 250 ms o
  // esqueleto aparece, para o toque não parecer morto numa rede lenta.
  let esqueletoTimer = setTimeout(() => {
    if (id === renderId) main.innerHTML = '<div class="esqueleto" role="status" aria-label="Carregando"><span class="esq-linha g"></span><span class="esq-linha"></span><div class="esq-grade"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>';
  }, 250);
  const rota = ROTAS.find(([re]) => re.test(hash));
  // Se o import dinâmico falhar (rede instável na troca de aba), tenta uma vez de novo antes
  // de mostrar o "Não carregou" — antes qualquer falha transitória já virava tela de erro.
  const carregarRota = async () => {
    try { return await rota[1](...hash.match(rota[0]).slice(1)); }
    catch (e) {
      if (!/fetch|import|network|failed|chunk|module|load/i.test(String(e?.message || e))) throw e;
      await new Promise((r) => setTimeout(r, 300));
      return rota[1](...hash.match(rota[0]).slice(1));
    }
  };
  try {
    const t = rota ? await carregarRota() : { html: naoAchou() };
    clearTimeout(esqueletoTimer);
    if (id !== renderId) return;
    // null = redirecionou (o hash mudou) ou o item não existe (ex.: missão 4 de uma jornada de 3): sem isso ficava "Carregando"
    if (!t) { if (location.hash === hash) { main.className = 'conteudo'; main.innerHTML = naoAchou(); registrarTela(hash); } return; }
    main.className = `conteudo ${t.classe || ''}`;
    if (telaAtual !== hash) { telaAnterior = telaAtual; telaAtual = hash; }
    registrarTela(hash);
    // Termos, privacidade e suporte só no perfil
    main.innerHTML = t.html + (/^#\/(perfil|voce)\b/.test(hash) ? rodape() : '');
    // Transicao suave entre sessoes (Pedro, 23/12): fade curto com subida leve,
    // sem piscar. Respeita quem prefere menos movimento.
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      main.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 220, easing: 'cubic-bezier(.22,.61,.36,1)' });
    }
    document.title = `${t.titulo ? `${t.titulo} · ` : ''}${MARCA.nome}`;
    // Uma rolagem só: voltar devolve a posição salva, qualquer outra troca vai para o topo.
    window.scrollTo(0, voltando && rolagem.get(hash) ? rolagem.get(hash) : 0);
    // Item 15: um AbortController por tela. O <main> persiste entre telas;
    // quem ouve clique nele recebe o sinal e o ouvinte morre na próxima
    // troca, em vez de acumular a cada visita.
    const ctrl = new AbortController();
    main._telaAbort = ctrl;
    if (t.montar) await t.montar(main, ctrl.signal);
    // Só depois que a aba atual terminou de montar: o pré-carregamento em segundo plano não disputa
    // rede nem CPU com a tela que a pessoa está abrindo.
    adiantar();
    main.focus({ preventScroll: true });
  } catch (erro) {
    clearTimeout(esqueletoTimer);
    // Item 28: o detalhe fica no registro; a tela mostra a mensagem amigável.
    console.error(erro);
    if (id !== renderId) return;
    main.innerHTML = `<div class="card vazio" role="alert">${ic('triangle-alert', 'g')}<h2>Não carregou</h2>
      <p>Esta tela não abriu. Confira a conexão e toque em tentar de novo. Seu progresso está salvo.</p>
      <button class="btn" onclick="location.reload()">${ic('refresh-cw')}Tentar de novo</button></div>`;
  } finally {
    // Item 16: o "carregando" para leitor de tela desliga em todo caminho
    // (tela pronta, rota inexistente, redirecionamento e erro).
    if (id === renderId) main.removeAttribute('aria-busy');
  }
}
const naoAchou = () => `<div class="card vazio">${ic('compass', 'g')}<h2>Essa página não existe</h2><p>O link pode ter mudado.</p><a class="btn" href="#/inicio">Voltar ao início</a></div>`;

// ---------- Entrada (Etapa 2.3): login, ou voltar ao app depois de 30 min fora. Trocar de tela não conta ----------
const ENTRADA_MS = 30 * 60 * 1000;
let ultimaMarca = 0;
function marcarAtividade() { if (C.logado() && Date.now() - ultimaMarca > 60000) { ultimaMarca = Date.now(); C.lembrar('ultima-atividade', Date.now()); } }
function checarEntrada(login = false) {
  if (!C.logado()) return;
  const ult = Number(C.lembrado('ultima-atividade')) || 0;
  ultimaMarca = 0; marcarAtividade();
  if (!login && Date.now() - ult < ENTRADA_MS) return;
  marcarTopoSujo(); // volta depois de um tempo fora: nível, sequência e novidades podem ter mudado
  evento('sessao', login ? 'login' : 'volta');
  if (!C.pro()) setTimeout(() => import('./sinal.js?v=202612232100').then((m) => m.mostrarSinal('entrada')).catch((e) => console.error('Não deu para mostrar o cartão de sinal:', e)), 1200);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checarEntrada(); else { ultimaMarca = 0; marcarAtividade(); } });
document.addEventListener('pointerdown', marcarAtividade, { passive: true });

// ---------- Adiantar: com a pessoa dentro e o navegador ocioso, baixa as telas e os dados do menu em segundo plano,
// para o primeiro clique em cada tela abrir na hora (sem a fila código → estilo → dados). Só começa depois que
// a aba atual terminou de montar (o render chama adiantar() no fim).
// Os JSONs pesados (jornadas, biblioteca) vão PRIMEIRO e em paralelo com os outros dados, e os módulos vão
// em lotes de 4 em paralelo — antes era 1 item por vez com 1,2 s de espera no iOS, ~25 s para aquecer tudo,
// e os módulos eram pedidos com uma versão diferente da das rotas, então o prefetch não servia para nada. ----------
let adiantado = false;
function adiantar() {
  if (adiantado || !C.logado()) return;
  adiantado = true;
  const V = VERSAO;
  const comecar = () => {
    const dados = [() => D.jornadas(), () => D.biblioteca(), () => D.temporadas(), () => D.projetos(), () => D.negocios(), () => D.aprenda(), () => D.conquistas(), () => D.niveis()];
    const modulos = ['inicio', 'jornada', 'temporada', 'conteudos', 'negocios', 'aprenda', 'conquistas', 'ia', 'salvos', 'nivel', 'perfil', 'planos'].map((n) => () => import(`./telas/${n}.js?v=${V}`));
    const lotes = [];
    for (let i = 0; i < modulos.length; i += 4) lotes.push(modulos.slice(i, i + 4));
    (async () => {
      await Promise.allSettled(dados.map((f) => f().catch(() => {})));
      for (const lote of lotes) {
        await Promise.allSettled(lote.map((f) => f().catch(() => {})));
        await new Promise((r) => setTimeout(r, 100));
      }
    })().catch(() => {});
  };
  if (window.requestIdleCallback) window.requestIdleCallback(comecar, { timeout: 3000 });
  else setTimeout(comecar, 300);
}

// ---------- Início ----------
async function iniciar() {
  // Sincroniza sozinho (Pedro, 23/12): se o servidor tem versao mais nova que
  // a guardada no cache do aparelho, recarrega uma vez ja na versao nova.
  try {
    const r = await fetch(`../data/versao.json?t=${Date.now()}`, { cache: 'no-store' });
    const { versao } = await r.json();
    const atual = new URLSearchParams(location.search).get('v') || '';
    if (versao && versao !== atual && sessionStorage.getItem('drive-versao-tentada') !== versao) {
      sessionStorage.setItem('drive-versao-tentada', versao);
      location.replace(`${location.pathname}?v=${versao}${location.hash || '#/inicio'}`);
      return;
    }
  } catch { /* sem rede: segue na versao guardada */ }
  const s = await C.sessao();
  if (s?.user) await C.carregar(s.user);
  C.aoMudar(async (ev, s2) => {
    if (ev === 'PASSWORD_RECOVERY') recuperando = true;
    if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED' || ev === 'PASSWORD_RECOVERY') {
      const mudou = (s2?.user?.id || null) !== (C.E.usuario?.id || null);
      if (mudou || ev === 'USER_UPDATED') { await C.carregar(s2?.user || null); marcarTopoSujo(); if (mudou) { render(); if (ev === 'SIGNED_IN') checarEntrada(true); } }
    }
  });
  if (s?.user) checarEntrada();
  window.addEventListener('hashchange', () => { marcarAtividade(); render(); });
  await render();
}
// Se a abertura falhar (sessão, rede), a pessoa vê o erro com saída em vez de "Carregando" para sempre.
// Se nem este módulo carregar (ex.: a biblioteca de login fora do ar), quem mostra é a rede de
// segurança da página de entrada (app/index.html), com a mesma tela.
iniciar().catch((erro) => {
  console.error(erro);
  document.body.innerHTML = `<div class="card vazio" style="margin:24px">${ic('triangle-alert', 'g')}<h2>Não carregou</h2>
    <p>Algo falhou ao abrir. Confira a conexão e tente de novo.</p>
    <button class="btn" onclick="location.reload()">${ic('refresh-cw')}Tentar de novo</button></div>`;
});
