// Área do membro da v3: shell, rotas e travas (login, primeiro acesso).
import { MARCA, marcaHTML } from './marca.js?v=202612080327';
import { esc, ic, $, $$, aplicarTema, temasHTML, toast, copiar, modal, img, primeiroNome, v640, selo } from './ui.js?v=202612080327';
import * as C from './conta.js?v=202612080327';
import * as D from './dados.js?v=202612080327';
import { evento } from './uso.js?v=202612080327';
// topo.js usa telas que importam este arquivo: carregar sob demanda evita o ciclo na abertura
const atualizarTopo = () => import('./topo.js?v=202612080327').then((m) => m.atualizarTopo());

aplicarTema();

// ---------- Menu (ARQUITETURA 3.2): Início + 3 grupos. Ajustes 3 (1.4): entra "Salvos" e "Como funciona" vai para o fim ----------
const MENU = [
  // Ajustes 3 (3.5): "IA DRIVE-ON" logo abaixo do Início, o lugar de destaque que a Parte 2 deixou medido
  { grupo: null, itens: [{ id: 'inicio', rota: '#/inicio', nome: 'Início', icone: 'house' }, { id: 'ia', rota: '#/ia', nome: 'IA DRIVE-ON', icone: 'sparkles', classe: 'menu-ia' }] },
  { grupo: 'estudar', itens: [
    { id: 'mapas', rota: '#/mapas', nome: 'Mapas', icone: 'map' },
    { id: '1-minuto', rota: '#/1-minuto', nome: 'Aprenda em 1 min', icone: 'timer' },
  ] },
  { grupo: 'pôr em prática', itens: [
    { id: 'renda', rota: '#/renda', nome: 'Renda com IA', icone: 'wallet' },
    { id: 'projetos', rota: '#/projetos', nome: 'Projetos prontos', icone: 'package' },
    { id: 'guias', rota: '#/guias', nome: 'Guias', icone: 'book-open' },
    { id: 'biblioteca', rota: '#/biblioteca', nome: 'Biblioteca', icone: 'library' },
  ] },
  { grupo: 'você', itens: [
    { id: 'salvos', rota: '#/salvos', nome: 'Salvos', icone: 'bookmark' },
    { id: 'nivel', rota: '#/nivel', nome: 'Seu nível', icone: 'trending-up' },
    { id: 'conquistas', rota: '#/conquistas', nome: 'Conquistas', icone: 'trophy' },
    { id: 'como-funciona', rota: '#/como-funciona', nome: 'Como funciona', icone: 'circle-help' },
  ] },
];
const ABAS = [
  { id: 'inicio', rota: '#/inicio', nome: 'Início', icone: 'house' },
  { id: 'ia', rota: '#/ia', nome: 'IA', icone: 'sparkles' },
  { id: 'mapas', rota: '#/mapas', nome: 'Mapas', icone: 'map', tambem: ['1-minuto', 'engenharia'] },
  { id: 'projetos', rota: '#/projetos', nome: 'Projetos', icone: 'package', tambem: ['guias', 'biblioteca'] },
  { id: 'renda', rota: '#/renda', nome: 'Renda', icone: 'wallet' },
  { id: 'salvos', rota: '#/salvos', nome: 'Salvos', icone: 'bookmark' },
  { id: 'voce', rota: '#/voce', nome: 'Você', icone: 'user', tambem: ['nivel', 'conquistas', 'planos', 'perfil', 'certificado', 'como-funciona'] },
];

// ---------- Rotas ----------
const ROTAS = [
  [/^#\/inicio$/, () => import('./telas/inicio.js?v=202612080327').then((m) => m.inicio())],
  [/^#\/mapas$/, () => import('./telas/mapas.js?v=202612080327').then((m) => m.lista())],
  [/^#\/mapas\/engenharia-de-ia$/, () => { location.replace('#/engenharia'); return null; }],
  [/^#\/mapas\/([\w-]+)$/, (id) => import('./telas/mapas.js?v=202612080327').then((m) => m.mapa(id))],
  [/^#\/mapas\/([\w-]+)\/(\d+)$/, (id, n) => import('./telas/mapas.js?v=202612080327').then((m) => m.etapa(id, Number(n)))],
  [/^#\/engenharia$/, () => import('./telas/engenharia.js?v=202612080327').then((m) => m.mapa())],
  [/^#\/engenharia\/(e\d\d)$/, (id) => import('./telas/engenharia.js?v=202612080327').then((m) => m.etapa(id))],
  [/^#\/1-minuto(?:\?i=([\w-]+))?$/, (i) => import('./telas/aprenda.js?v=202612080327').then((m) => m.aprenda(i))],
  [/^#\/projetos$/, () => import('./telas/conteudos.js?v=202612080327').then((m) => m.projetos())],
  [/^#\/projetos\/([\w-]+)$/, (s) => import('./telas/conteudos.js?v=202612080327').then((m) => m.projeto(s))],
  [/^#\/guias$/, () => import('./telas/conteudos.js?v=202612080327').then((m) => m.guias())],
  [/^#\/guias\/([\w-]+)$/, (s) => import('./telas/conteudos.js?v=202612080327').then((m) => m.guia(s))],
  [/^#\/biblioteca$/, () => import('./telas/conteudos.js?v=202612080327').then((m) => m.biblioteca())],
  [/^#\/biblioteca\/([\w.-]+)$/, (s) => import('./telas/conteudos.js?v=202612080327').then((m) => m.ferramenta(s))],
  [/^#\/renda$/, () => import('./telas/renda.js?v=202612080327').then((m) => m.lista())],
  [/^#\/renda\/([\w-]+)$/, (id) => import('./telas/renda.js?v=202612080327').then((m) => m.modelo(id))],
  [/^#\/ganhar-dinheiro(\/[\w-]+)?$/, (sub) => { location.replace(`#/renda${sub || ''}`); return null; }],
  [/^#\/nivel$/, () => import('./telas/nivel.js?v=202612080327').then((m) => m.nivel())],
  [/^#\/certificado$/, () => import('./telas/nivel.js?v=202612080327').then((m) => m.certificado())],
  [/^#\/certificado\/engenharia$/, () => import('./telas/nivel.js?v=202612080327').then((m) => m.certificadoEngenharia())],
  [/^#\/conquistas$/, () => import('./telas/conquistas.js?v=202612080327').then((m) => m.conquistas())],
  [/^#\/planos$/, () => import('./telas/planos.js?v=202612080327').then((m) => m.planos())],
  [/^#\/bem-vindo-pro$/, () => import('./telas/planos.js?v=202612080327').then((m) => m.bemVindoPro())],
  [/^#\/perfil$/, () => import('./telas/perfil.js?v=202612080327').then((m) => m.perfil())],
  [/^#\/voce$/, () => import('./telas/perfil.js?v=202612080327').then((m) => m.voce())],
  [/^#\/como-funciona$/, () => import('./telas/perfil.js?v=202612080327').then((m) => m.comoFunciona())],
  [/^#\/salvos$/, () => import('./telas/salvos.js?v=202612080327').then((m) => m.salvos())],
  [/^#\/ia$/, () => import('./telas/ia.js?v=202612080327').then((m) => m.chat())],
  [/^#\/ia\/pagina$/, () => import('./telas/ia.js?v=202612080327').then((m) => m.pagina())],
  [/^#\/ia\/posts$/, () => import('./telas/ia.js?v=202612080327').then((m) => m.posts())],
  [/^#\/ia\/motion$/, () => import('./telas/ia.js?v=202612080327').then((m) => m.motion())], // Parte 3C
  [/^#\/creditos$/, () => import('./telas/perfil.js?v=202612080327').then((m) => m.creditos())],
];
const TELAS_SEM_SHELL = /^#\/(entrar|cadastro|esqueci|nova-senha|quiz)/;
const TELAS_ABERTAS = /^#\/(entrar|cadastro|esqueci)$/;

let recuperando = new URLSearchParams(location.search).has('recuperar');

function secaoAtiva(hash) {
  const id = (hash.match(/^#\/([\w-]+)/) || [])[1] || 'inicio';
  return id === 'engenharia' ? 'mapas' : id;
}

// ---------- Shell ----------
function saldoHTML() {
  if (!C.E.perfil) return '';
  if (C.proTemporario()) {
    const ate = C.proAte(); const hora = ate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `<a class="saldo" href="#/planos"><b>Pro até ${ate.toDateString() === new Date().toDateString() ? '' : 'amanhã, '}${hora}</b> sem limite</a>`;
  }
  if (C.pro()) return `<span class="saldo">${C.admin() ? 'Admin · sem limite' : 'Pro · sem limite'}</span>`;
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
    <a class="sr" href="#conteudo">Pular para o conteúdo</a>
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
        <div id="barra-admin"></div>
        <main id="conteudo" class="conteudo" tabindex="-1"></main>
        <nav class="abas-movel" aria-label="Atalhos">${ABAS.map((a) => `<a href="${a.rota}" data-aba="${a.id}">${ic(a.icone)}<span>${a.nome}</span></a>`).join('')}</nav>
      </div>
    </div>`;
  aplicarTema();
}
function atualizarShell(hash) {
  if (!$('.shell')) montarShell();
  const sec = secaoAtiva(hash);
  $$('.menu-item').forEach((a) => (a.dataset.sec === sec ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $$('.abas-movel a').forEach((a) => {
    const aba = ABAS.find((x) => x.id === a.dataset.aba);
    const on = aba.id === sec || (aba.tambem || []).includes(sec);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  $('#saldo-lat').innerHTML = saldoHTML();
  $('#saldo-mov').innerHTML = saldoHTML();
  $('#conta-lat').innerHTML = contaHTML();
  atualizarTopo().catch((e) => console.error(e));
  // O botão de Planos é a ação limão do menu; dentro de Planos ele some para não competir com a tela
  $('#btn-planos').hidden = sec === 'planos' || sec === 'bem-vindo-pro' || (C.pro() && !C.proTemporario());
  $('#barra-admin').innerHTML = C.admin() ? `<div class="barra-admin" role="region" aria-label="Administrador">${ic('key-round', 'p')}
    <b>Conta de administrador</b><span>Tudo liberado, sem limite.</span>
    <label>Ver como <select id="ver-como"><option value="">meu nível real (${C.nivelReal()})</option>${[1, 2, 3, 4, 5].map((n) =>
      `<option value="${n}" ${C.E.verComo === n ? 'selected' : ''}>nível ${n}</option>`).join('')}</select></label></div>` : '';
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'ver-como') { C.verComo(Number(e.target.value) || null); render(); }
});

export const atualizarSaldo = () => { if ($('#saldo-lat')) { $('#saldo-lat').innerHTML = saldoHTML(); $('#saldo-mov').innerHTML = saldoHTML(); atualizarTopo().catch(() => {}); } };

// ---------- Rodapé do app ----------
export const rodape = () => `<footer class="rodape-app">
  <a href="../termos.html">Termos</a><a href="../privacidade.html">Privacidade</a>
  <a href="${MARCA.whatsapp}" target="_blank" rel="noopener">Suporte no WhatsApp</a>
  <a href="${MARCA.diagnostico}" target="_blank" rel="noopener">Diagnóstico gratuito</a>
  <a href="#/creditos">Créditos</a></footer>`;

// ---------- Depois de concluir: um aviso só, ou a tela de nível novo ----------
export async function celebrar(r) {
  if (!r) return;
  atualizarTopo().catch(() => {});
  const [niv, conq] = await Promise.all([D.niveis(), D.conquistas()]);
  const todas = conq.grupos.flatMap((g) => g.badges);
  const novas = (r.badges || []).map((id) => todas.find((b) => b.id === id)).filter(Boolean);
  // Momento de intenção (Etapa 2.3): subiu de nível ou fechou uma fase → o cartão de sinal vem depois da festa
  if (r.fase_concluida || r.subiu) import('./sinal.js?v=202612080327').then((m) => m.mostrarSinal('nivel'));
  if (r.fase_concluida) { await festaFase(r, niv, novas); return; }
  if (r.subiu) {
    const n = niv.niveis[r.nivel - 1];
    const abre = n.abre?.length ? n.abre.join(' · ') : 'O nível mais alto: agora é ensinar e ajudar outras pessoas.';
    modal(`<div class="midia quadro-4x3">${img(n.capa, null, `Nível ${n.n}: ${n.nome}`, { eager: true })}</div>
      <div class="modal-corpo"><span class="rotulo">Nível ${n.n}</span><h2>Você agora é ${esc(n.nome)}</h2>
      <p class="mudo">${esc(n.frase)}</p><p><b>O que abriu:</b> ${esc(abre)}</p>
      ${novas.length ? `<p class="fraco">${novas.length === 1 ? 'Medalha nova' : 'Medalhas novas'}: ${novas.map((b) => esc(b.nome)).join(', ')}</p>` : ''}
      <div class="acoes"><button class="btn acao" data-fechar>Continuar</button><a class="btn" href="#/nivel" data-fechar>Ver seu nível</a></div></div>`, { classe: 'festa' });
    return;
  }
  for (const b of novas) toast(`Medalha nova: <b>${esc(b.nome)}</b>. ${esc(b.descricao)}`, b.icone);
  if (r.dia?.ganhou_escudo) toast('Você ganhou um escudo: ele cobre um dia perdido da sequência.', 'shield');
  if (r.mapa_concluido && !novas.length) toast('Mapa concluído. Veja a medalha em Conquistas.', 'flag'); // com medalha nova, o aviso dela já basta
}

// Fase do Mapa de Engenharia concluída: a ilha acesa, o que abriu e o próximo passo (se subiu de nível, diz aqui também)
async function festaFase(r, niv, novas) {
  const eng = await D.engenharia();
  const f = eng.fases[r.fase_concluida - 1];
  const prox = eng.fases.slice(f.n).find((x) => x.etapas.some((id) => !C.feito('eng_etapa', id)));
  const nivelAgora = niv.niveis[(r.nivel || C.nivelReal()) - 1];
  const aberta = prox && (prox.abre_no_nivel <= (r.nivel || C.nivelReal()) || C.faseAberta(prox));
  const alvo = prox && niv.niveis[prox.abre_no_nivel - 1];
  const faltam = alvo ? Math.max(0, alvo.etapas_acumuladas - C.etapasFeitas()) : 0;
  const cfg = niv.certificado.engenharia;
  const cursoOk = cfg.fases.every((n) => eng.fases[n - 1].etapas.every((id) => C.feito('eng_etapa', id)));
  const ilha = f.capa.replace(/\.webp$/, '-ilha.webp');
  const linhaProx = !prox ? 'Você concluiu todas as fases do Mapa de Engenharia de IA.'
    : aberta ? `Próxima: <b>fase ${prox.n} · ${esc(prox.nome)}</b>, já aberta para você.`
      : `Próxima: <b>fase ${prox.n} · ${esc(prox.nome)}</b>. Ela abre agora no Pro, ou quando você for ${esc(alvo.nome)}: faltam ${faltam} ${faltam === 1 ? 'etapa' : 'etapas'}, nos mapas ou no curso.`;
  const acao = cursoOk ? `<a class="btn acao" href="#/certificado/engenharia" data-fechar>${ic('award')}Ver o certificado do curso</a>`
    : prox && aberta ? `<a class="btn acao" href="#/engenharia/${prox.etapas[0]}" data-fechar>Começar a fase ${prox.n}${ic('arrow-right')}</a>`
      : '<button class="btn acao" data-fechar>Continuar</button>';
  modal(`<div class="festa-fase-arte"><span class="festa-fase-luz" aria-hidden="true"></span>${img(ilha, v640(ilha), `Fase ${f.n}: ${f.nome}`, { eager: true })}
      ${selo(`Fase ${f.n} concluída · ${f.nome}`, 'festa-fase-selo')}</div>
    <div class="modal-corpo"><span class="rotulo">Fase ${f.n} de 7 concluída</span><h2>${esc(f.nome)}: feita</h2>
      <p class="mudo">${f.etapas.length} ${f.etapas.length === 1 ? 'etapa' : 'etapas'} e ${f.sessoes} sessões de estudo. A ilha dela já aparece acesa no seu mapa.</p>
      ${r.subiu ? `<p>${ic('trending-up', 'p')} <b>Você subiu para o nível ${nivelAgora.n}: ${esc(nivelAgora.nome)}.</b></p>` : ''}
      <p>${linhaProx}</p>
      ${cursoOk ? `<p>${ic('award', 'p')} Você concluiu as fases 1 a 6: o <b>Certificado do Mapa de Engenharia de IA</b> já pode ser emitido.</p>` : ''}
      ${novas.length ? `<p class="fraco">${novas.length === 1 ? 'Medalha nova' : 'Medalhas novas'}: ${novas.map((b) => esc(b.nome)).join(', ')}</p>` : ''}
      <div class="acoes">${acao}<a class="btn" href="#/nivel" data-fechar>Ver seu nível</a></div></div>`, { classe: 'festa festa-fase' });
}

// ---------- Copiar (qualquer botão com data-copiar) ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-copiar]');
  if (!b) return;
  const alvo = b.dataset.copiar.startsWith('#') ? $(b.dataset.copiar) : null;
  copiar(alvo ? alvo.textContent : b.dataset.copiar, b);
  evento('copiou_prompt', location.hash);
  e.preventDefault();
});

// ---------- Render ----------
let renderId = 0;
export async function render() {
  const id = ++renderId;
  let hash = location.hash || '#/inicio';
  document.getElementById('pagina-impressa')?.remove(); // folha A4 deitada só enquanto um certificado está aberto
  if (recuperando && C.logado()) { hash = '#/nova-senha'; }
  // trava de login
  if (!C.logado()) {
    // guarda o destino (ex.: #/bem-vindo-pro, vindo da Cakto) para voltar a ele depois de entrar
    if (!TELAS_ABERTAS.test(hash) && hash !== '#/nova-senha') { if (hash !== '#/inicio') sessionStorage.setItem('drive-destino', hash); location.replace('#/entrar'); return; }
  } else if (TELAS_ABERTAS.test(hash)) { const d = sessionStorage.getItem('drive-destino'); sessionStorage.removeItem('drive-destino'); location.replace(d || '#/inicio'); return; }
  // primeiro acesso: as 5 perguntas (com "Pular por agora")
  if (C.logado() && !recuperando && !C.E.perfil?.onboarding_ok && !C.admin() && !C.lembrado('quiz-depois') && !hash.startsWith('#/quiz') && hash !== '#/bem-vindo-pro') {
    location.replace('#/quiz'); return;
  }
  if (TELAS_SEM_SHELL.test(hash)) {
    const m = await import(hash.startsWith('#/quiz') ? './telas/quiz.js' : './telas/entrada.js');
    if (id !== renderId) return;
    document.body.innerHTML = '';
    await m.tela(hash, { aoTerminar: () => { recuperando = false; history.replaceState(null, '', location.pathname + '#/inicio'); render(); } });
    return;
  }
  atualizarShell(hash);
  const main = $('#conteudo');
  main.innerHTML = '<div class="carregando" role="status"><span class="giro"></span>Carregando</div>';
  const rota = ROTAS.find(([re]) => re.test(hash));
  try {
    const t = rota ? await rota[1](...hash.match(rota[0]).slice(1)) : { html: naoAchou() };
    if (id !== renderId) return;
    // null = redirecionou (o hash mudou) ou o item não existe (ex.: etapa 4 de um mapa de 3): sem isso ficava "Carregando"
    if (!t) { if (location.hash === hash) { main.className = 'conteudo'; main.innerHTML = naoAchou() + rodape(); } return; }
    main.className = `conteudo ${t.classe || ''}`;
    main.innerHTML = subnavMovel(hash) + t.html + rodape();
    document.title = `${t.titulo ? `${t.titulo} · ` : ''}${MARCA.nome}`;
    window.scrollTo(0, 0);
    if (t.montar) await t.montar(main);
    main.focus({ preventScroll: true });
  } catch (erro) {
    console.error(erro);
    if (id !== renderId) return;
    main.innerHTML = `<div class="card vazio">${ic('triangle-alert', 'g')}<h2>Não carregou</h2><p>${esc(erro.message)}</p>
      <button class="btn" onclick="location.reload()">${ic('refresh-cw')}Tentar de novo</button></div>`;
  }
}
// No celular, as telas de lista de um grupo do menu ganham os atalhos do grupo (a barra de baixo só tem 5 abas)
function subnavMovel(hash) {
  const grupo = MENU.find((g) => g.grupo && g.grupo !== 'você' && g.itens.some((i) => i.rota === hash));
  if (!grupo) return '';
  return `<nav class="subnav-movel" aria-label="${esc(grupo.grupo)}">${grupo.itens.map((i) => `<a href="${i.rota}"${i.rota === hash ? ' aria-current="page"' : ''}>${esc(i.nome)}</a>`).join('')}</nav>`;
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
  evento('sessao', login ? 'login' : 'volta');
  if (!C.pro()) setTimeout(() => import('./sinal.js?v=202612080327').then((m) => m.mostrarSinal('entrada')), 1200);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checarEntrada(); else { ultimaMarca = 0; marcarAtividade(); } });
document.addEventListener('pointerdown', marcarAtividade, { passive: true });

// ---------- Início ----------
async function iniciar() {
  const s = await C.sessao();
  if (s?.user) await C.carregar(s.user);
  C.aoMudar(async (ev, s2) => {
    if (ev === 'PASSWORD_RECOVERY') recuperando = true;
    if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED' || ev === 'PASSWORD_RECOVERY') {
      const mudou = (s2?.user?.id || null) !== (C.E.usuario?.id || null);
      if (mudou || ev === 'USER_UPDATED') { await C.carregar(s2?.user || null); if (mudou) { render(); if (ev === 'SIGNED_IN') checarEntrada(true); } }
    }
  });
  if (s?.user) checarEntrada();
  window.addEventListener('hashchange', () => { marcarAtividade(); render(); });
  render();
}
iniciar();
