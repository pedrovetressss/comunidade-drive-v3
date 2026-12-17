// Topo do app, à direita: o chip do jogo (sequência e medalha) e o sino de notificações.
// O nível não fica mais no topo (pedido do Pedro, 14/12): continua na tela Você e no menu.
// As notificações saem do estado do membro (nível, badges, sequência, conteúdos do dia, próximo passo)
// e de data/novidades.json. O que já foi lido e o que está ligado ficam guardados neste aparelho, por conta.
import { esc, ic, $$ } from './ui.js?v=202612170523';
import * as C from './conta.js?v=202612170523';
import * as D from './dados.js?v=202612170523';
import { linhaNivel } from './telas/nivel.js?v=202612170523';
import { proximaMissao } from './telas/forbia.js?v=202612170523';

// ---------- Tipos e preferências ----------
export const TIPOS = [
  { id: 'nivel', nome: 'Progresso e conquistas', desc: 'Quando você avança, ganha uma medalha ou falta 1 etapa para o próximo progresso.' },
  { id: 'sequencia', nome: 'Sequência de dias', desc: 'No dia em que a sua sequência pode acabar.' },
  { id: 'passo', nome: 'Próximo passo', desc: 'A próxima etapa da sua jornada.' },
  { id: 'novidades', nome: 'Novidades da comunidade', desc: 'Conteúdos, modelos e ferramentas novas.' },
];
const prefs = () => ({ nivel: true, sequencia: true, passo: true, novidades: true, ...(C.lembrado('notif-prefs') || {}) });
const lidas = () => new Set(C.lembrado('notif-lidas') || []);
function marcarLidas(ids) {
  const s = lidas(); ids.forEach((i) => s.add(i));
  C.lembrar('notif-lidas', [...s].slice(-300));
}
const hojeSP = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const quando = (d) => {
  if (!d) return '';
  const dias = Math.round((new Date(`${hojeSP()}T12:00:00`) - new Date(`${String(d).slice(0, 10)}T12:00:00`)) / 86400000);
  return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
};

// ---------- Lista de notificações ----------
// Tudo que o sino precisa é independente (nível, medalhas, próximo passo, novidades): busca em paralelo.
// Antes era em série — linhaNivel, depois conquistas, depois proximaMissao (que baixa jornadas.json), depois
// novidades — e isso rodava a cada troca de aba, porque o render chama atualizarTopo() sempre.
async function gerar() {
  const p = prefs();
  const [L, conq, prox, nov] = await Promise.all([
    linhaNivel(),
    p.nivel ? D.conquistas() : null,
    (p.passo || p.sequencia) ? proximaMissao() : null,
    p.novidades ? D.json('novidades').catch((erro) => { console.warn('Não deu para carregar as novidades do sino.', erro); return null; }) : null,
  ]);
  const out = [];
  if (p.nivel) {
    if (C.nivelReal() > 1) {
      const n = L.niv.niveis[Math.min(C.nivelReal(), 4) - 1];
      out.push({ id: `nivel-${n.n}`, tipo: 'nivel', icone: 'trending-up', titulo: `Você chegou ao progresso ${n.n}: ${n.nome}`, texto: n.frase, href: '#/nivel' });
    }
    if (L.prox && L.faltam === 1) {
      out.push({ id: `quase-${L.prox.n}-${L.total}`, tipo: 'nivel', icone: 'flag', titulo: `Falta 1 etapa para ${L.prox.nome}`, texto: 'Conclua mais uma etapa e avance.', href: '#/nivel' });
    }
    const todas = conq.grupos.flatMap((g) => g.badges);
    const limite = Date.now() - 30 * 86400000;
    for (const [id, em] of C.E.badges) {
      const b = todas.find((x) => x.id === id);
      if (b && new Date(em).getTime() >= limite) out.push({ id: `badge-${id}`, tipo: 'nivel', icone: b.icone || 'trophy', titulo: `Medalha nova: ${b.nome}`, texto: b.descricao, href: '#/conquistas', data: em });
    }
  }
  if (p.sequencia) {
    const s = C.sequencia();
    const ultimo = C.E.perfil?.ultimo_dia_streak;
    if (s > 0 && ultimo && ultimo !== hojeSP()) {
      out.push({ id: `seq-${hojeSP()}`, tipo: 'sequencia', icone: 'flame', titulo: `Sua sequência de ${s} ${s === 1 ? 'dia' : 'dias'} pode acabar hoje`, texto: 'Conclua uma etapa ou um conteúdo hoje para manter.', href: prox?.href || '#/jornada', data: hojeSP() });
    }
  }
  if (p.passo && prox) {
    out.push({ id: `passo-${prox.missao.id}`, tipo: 'passo', icone: 'footprints', titulo: `Seu próximo passo: ${prox.titulo}`, texto: `${prox.jornada.titulo} · etapa ${prox.missao.numero}`, href: prox.href });
  }
  if (p.novidades) {
    for (const x of nov?.itens || []) out.push({ id: `nov-${x.id}`, tipo: 'novidades', icone: 'star', titulo: x.titulo, texto: x.texto, href: x.href || '#/inicio', data: x.data });
  }
  const l = lidas();
  out.forEach((x) => { x.lida = l.has(x.id); });
  return { itens: out.sort((a, b) => Number(a.lida) - Number(b.lida)), L };
}

// ---------- HTML ----------
let ultima = [];
let ultimoTopoHTML = '';
function listaHTML(itens) {
  const novas = itens.filter((x) => !x.lida).length;
  return `<div class="topo-painel-cab"><b>Notificações</b>${novas ? `<button type="button" class="link-botao" data-notif="todas">Marcar todas como lidas</button>` : ''}</div>
    ${itens.length ? `<ul class="notif-lista">${itens.map((x) => `<li><a class="notif-item${x.lida ? '' : ' nova'}" href="${esc(x.href)}" data-notif-id="${esc(x.id)}">
      <span class="notif-ic">${ic(x.icone)}</span><span><b>${esc(x.titulo)}</b>${x.texto ? `<small>${esc(x.texto)}</small>` : ''}${x.data ? `<small class="notif-quando">${quando(x.data)}</small>` : ''}</span></a></li>`).join('')}</ul>`
      : `<p class="notif-vazio">${ic('bell')}Nada novo por aqui.</p>`}
    <button type="button" class="notif-config-btn" data-notif="config">${ic('cog')}Configurar notificações</button>`;
}
function configHTML() {
  const p = prefs();
  return `<div class="topo-painel-cab"><button type="button" class="link-botao" data-notif="voltar">${ic('chevron-left', 'p')}Voltar</button><b>O que avisar</b></div>
    <ul class="notif-prefs"><li><label><span><b>Aviso das 21h no celular ou computador</b><small>Se a sua sequência estiver para acabar, o navegador avisa às 21h. Mesmo com a comunidade fechada.</small><small class="erro" data-push-erro hidden></small></span>
      <input type="checkbox" class="chave" data-push></label></li>${TIPOS.filter((t) => !(t.soFree && C.pro())).map((t) => `<li><label>
      <span><b>${esc(t.nome)}</b><small>${esc(t.desc)}</small></span>
      <input type="checkbox" class="chave" data-pref="${t.id}" ${p[t.id] ? 'checked' : ''}></label></li>`).join('')}</ul>
    <p class="fraco notif-nota">Os outros avisos aparecem aqui no sino, sempre que você abrir a comunidade. A escolha fica salva neste aparelho.</p>`;
}
const sinoHTML = (novas) => `<button type="button" class="sino" data-topo="sino" aria-expanded="false" aria-haspopup="true" aria-label="Notificações${novas ? `, ${novas} ${novas === 1 ? 'nova' : 'novas'}` : ''}">
    ${ic('bell')}${novas ? `<span class="sino-n">${novas > 9 ? '9+' : novas}</span>` : ''}</button>`;

// ---------- Montar e atualizar ----------
let geracao = 0;
// Card do jogo no topo: a sequência de dias e as missões rumo à próxima medalha (10, 25, 50), leva às Conquistas
const MEDALHAS = [10, 25, 50];
function jogoHTML() {
  const dias = C.sequencia();
  const feitas = [...C.E.feitos].filter((f) => f.startsWith('missao:')).length;
  const alvo = MEDALHAS.find((n) => n > feitas);
  const pct = alvo ? Math.round((feitas / alvo) * 100) : 100;
  return `<a class="jogo-chip" href="#/conquistas" title="Suas conquistas" aria-label="${dias} dias seguidos, ${feitas} etapas feitas. Ver conquistas">
    <span class="jogo-fogo${dias ? ' acesa' : ''}">${ic('flame')}<b>${dias}</b></span>
    <span class="jogo-txt"><b>${dias === 1 ? '1 dia seguido' : `${dias} dias seguidos`}</b>
      <span class="jogo-barra" aria-hidden="true"><i style="width:${pct}%"></i></span>
      <small>${alvo ? `${feitas} de ${alvo} etapas para a medalha` : `${feitas} etapas feitas`}</small></span></a>`;
}
// Item 71: o shell tem dois cabeçalhos (celular e desktop, um escondido
// pelo CSS no ponto de corte de 900px), mas o topo só monta na caixa
// visível — montar nas duas duplicava o trabalho e o painel. Ao cruzar o
// ponto de corte (girar o aparelho, redimensionar), o HTML já pronto muda
// de caixa sem gerar as notificações de novo.
const mqTopoMovel = matchMedia('(max-width: 900px)');
const caixaVisivel = () => $$('[data-topo-acoes]')
  .find((c) => Boolean(c.closest('.topo-movel')) === mqTopoMovel.matches) || null;
function montarTopoNaCaixaVisivel(html) {
  const visivel = caixaVisivel();
  $$('[data-topo-acoes]').forEach((c) => { if (c !== visivel) c.innerHTML = ''; });
  if (!visivel) return;
  const aberto = visivel.querySelector('.topo-painel:not([hidden])')?.dataset.vista;
  visivel.innerHTML = html;
  if (aberto) abrir(visivel, aberto);
}
mqTopoMovel.addEventListener?.('change', () => {
  if (ultimoTopoHTML) montarTopoNaCaixaVisivel(ultimoTopoHTML);
});
export async function atualizarTopo() {
  const caixas = $$('[data-topo-acoes]');
  if (!caixas.length || !C.E.perfil) { caixas.forEach((c) => { c.innerHTML = ''; }); ultimoTopoHTML = ''; return; }
  const g = ++geracao;
  const { itens } = await gerar();
  if (g !== geracao) return;
  ultima = itens;
  const novas = itens.filter((x) => !x.lida).length;
  // Não reescreve o cabeçalho se nada mudou: reescrever a cada vez fazia o sino e o chip
  // do jogo sumirem e reaparecerem depois da tela, dando salto no topo.
  const novoHTML = `${jogoHTML()}${sinoHTML(novas)}<div class="topo-painel" hidden></div>`;
  if (novoHTML === ultimoTopoHTML) {
    // Mesmo conteúdo, mas a caixa visível pode ter trocado de lado.
    const visivel = caixaVisivel();
    if (visivel && !visivel.innerHTML) montarTopoNaCaixaVisivel(novoHTML);
    return;
  }
  ultimoTopoHTML = novoHTML;
  montarTopoNaCaixaVisivel(novoHTML);
}
function fechar(exceto) {
  $$('[data-topo-acoes]').forEach((c) => {
    if (c === exceto) return;
    const p = c.querySelector('.topo-painel'); if (p) { p.hidden = true; delete p.dataset.vista; }
    c.querySelectorAll('[aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  });
}
async function abrir(c, vista) {
  const p = c.querySelector('.topo-painel');
  p.dataset.vista = vista;
  p.className = 'topo-painel painel-notif';
  p.innerHTML = vista === 'config' ? configHTML() : listaHTML(ultima);
  p.hidden = false;
  if (vista === 'config') import('./push.js?v=202612170523').then(async (P) => {
    const x = p.querySelector('[data-push]');
    if (!x) return;
    try { x.checked = await P.ligado(); } catch (erro) {
      // Sem conferir, a caixa não pode fingir desligado: avisa e trava.
      console.error('Não deu para conferir o aviso das 21h:', erro);
      x.disabled = true;
      const aviso = p.querySelector('[data-push-erro]');
      if (aviso) { aviso.textContent = 'Não deu para conferir o aviso agora.'; aviso.hidden = false; }
    }
  }).catch((erro) => console.error('Não deu para carregar o aviso das 21h:', erro));
  c.querySelectorAll('[data-topo]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
}

document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-topo-acoes]');
  if (!c) { fechar(); return; }
  const botao = e.target.closest('[data-topo]');
  if (botao) {
    const p = c.querySelector('.topo-painel');
    const vista = 'lista';
    const mesma = !p.hidden;
    fechar(c);
    if (mesma) fechar(); else await abrir(c, vista);
    return;
  }
  const acao = e.target.closest('[data-notif]')?.dataset.notif;
  if (acao === 'todas') { marcarLidas(ultima.map((x) => x.id)); await atualizarTopo(); return; }
  if (acao === 'config') { await abrir(c, 'config'); return; }
  if (acao === 'voltar') { c.querySelector('.topo-painel').dataset.vista = 'lista'; await atualizarTopo(); return; }
  const item = e.target.closest('[data-notif-id]');
  if (item) { marcarLidas([item.dataset.notifId]); fechar(); atualizarTopo(); return; }
  if (e.target.closest('[data-fechar-topo]')) fechar();
});
document.addEventListener('change', async (e) => {
  if (e.target.matches?.('[data-push]')) { await alternarPush(e.target); return; }
  const k = e.target.dataset?.pref;
  if (!k) return;
  C.lembrar('notif-prefs', { ...prefs(), [k]: e.target.checked });
  try {
    ultima = (await gerar()).itens;
  } catch (erro) {
    // A escolha já ficou salva neste aparelho; só o sino não atualiza agora.
    console.error('Não deu para atualizar as notificações:', erro);
    return;
  }
  const novas = ultima.filter((x) => !x.lida).length;
  $$('[data-topo-acoes] .sino').forEach((s) => { s.outerHTML = sinoHTML(novas); });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });

// Aviso das 21h: liga ou desliga neste aparelho (o mesmo botão do sino e do cartão da sequência)
export async function alternarPush(caixa) {
  const desejado = caixa.checked;
  const erro = caixa.closest('li, .seq')?.querySelector('[data-push-erro]');
  caixa.disabled = true;
  let motivo = '';
  try {
    const P = await import('./push.js?v=202612170523');
    motivo = desejado ? await P.ligar() : (await P.desligar(), '');
  } catch (e) {
    console.error('Não deu para alternar o aviso das 21h:', e);
    motivo = desejado ? 'Não deu para ligar neste navegador. Tente pelo Chrome ou pelo Edge.' : 'Não deu para desligar agora. Tente de novo em instantes.';
  }
  caixa.disabled = false;
  // Item 19: se falhou, a caixa volta para o estado real anterior — ligar
  // que falhou não mostra ligado, desligar que falhou não mostra desligado.
  if (motivo) caixa.checked = !desejado;
  if (erro) { erro.textContent = motivo; erro.hidden = !motivo; }
}
