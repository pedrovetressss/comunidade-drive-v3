// Topo do app, à direita: a barra de nível (abre a escada dos 5 níveis) e o sino de notificações.
// As notificações saem do estado do membro (nível, badges, sequência, conteúdos do dia, próximo passo)
// e de data/novidades.json. O que já foi lido e o que está ligado ficam guardados neste aparelho, por conta.
import { esc, ic, img, v640, $$ } from './ui.js?v=202612071800';
import * as C from './conta.js?v=202612071800';
import * as D from './dados.js?v=202612071800';
import { linhaNivel } from './telas/nivel.js?v=202612071800';
import { proximaEtapa } from './telas/forbia.js?v=202612071800';

// ---------- Tipos e preferências ----------
export const TIPOS = [
  { id: 'nivel', nome: 'Nível e conquistas', desc: 'Quando você sobe de nível, ganha uma badge ou falta 1 entrega para o próximo nível.' },
  { id: 'sequencia', nome: 'Sequência de dias', desc: 'No dia em que a sua sequência pode acabar.' },
  { id: 'conteudos', nome: 'Conteúdos livres do dia', desc: 'Quando os seus conteúdos livres renovam.', soFree: true },
  { id: 'passo', nome: 'Próximo passo', desc: 'A próxima etapa do seu mapa.' },
  { id: 'novidades', nome: 'Novidades da comunidade', desc: 'Conteúdos, modelos e ferramentas novas.' },
];
const prefs = () => ({ nivel: true, sequencia: true, conteudos: true, passo: true, novidades: true, ...(C.lembrado('notif-prefs') || {}) });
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
async function gerar() {
  const p = prefs();
  const L = await linhaNivel();
  const out = [];
  if (p.nivel) {
    if (C.nivelReal() > 1) {
      const n = L.niv.niveis[C.nivelReal() - 1];
      out.push({ id: `nivel-${n.n}`, tipo: 'nivel', icone: 'trending-up', titulo: `Você chegou ao nível ${n.n}: ${n.nome}`, texto: n.frase, href: '#/nivel' });
    }
    if (L.prox && L.faltam === 1) {
      out.push({ id: `quase-${L.prox.n}-${L.total}`, tipo: 'nivel', icone: 'flag', titulo: `Falta 1 entrega para ${L.prox.nome}`, texto: 'Registre o que você fez com IA e suba de nível.', href: '#/nivel' });
    }
    const conq = await D.conquistas();
    const todas = conq.grupos.flatMap((g) => g.badges);
    const limite = Date.now() - 30 * 86400000;
    for (const [id, em] of C.E.badges) {
      const b = todas.find((x) => x.id === id);
      if (b && new Date(em).getTime() >= limite) out.push({ id: `badge-${id}`, tipo: 'nivel', icone: b.icone || 'trophy', titulo: `Badge nova: ${b.nome}`, texto: b.descricao, href: '#/conquistas', data: em });
    }
  }
  const prox = p.passo || p.sequencia ? await proximaEtapa() : null;
  if (p.sequencia) {
    const s = C.sequencia();
    const ultimo = C.E.perfil?.ultimo_dia_streak;
    if (s > 0 && ultimo && ultimo !== hojeSP()) {
      out.push({ id: `seq-${hojeSP()}`, tipo: 'sequencia', icone: 'flame', titulo: `Sua sequência de ${s} ${s === 1 ? 'dia' : 'dias'} pode acabar hoje`, texto: 'Conclua uma etapa ou um conteúdo hoje para manter.', href: prox?.href || '#/mapas', data: hojeSP() });
    }
  }
  if (p.conteudos && !C.pro() && C.saldo() > 0) {
    const s = C.saldo();
    out.push({ id: `livres-${hojeSP()}`, tipo: 'conteudos', icone: 'lock-open', titulo: `${s} ${s === 1 ? 'conteúdo livre' : 'conteúdos livres'} hoje`, texto: 'Abra um projeto, guia ou etapa. Reabrir o que você já abriu não conta.', href: '#/projetos', data: hojeSP() });
  }
  if (p.passo && prox) {
    out.push({ id: `passo-${prox.etapa.id}`, tipo: 'passo', icone: 'footprints', titulo: `Seu próximo passo: ${prox.titulo}`, texto: `${prox.mapa.titulo} · etapa ${prox.etapa.numero}`, href: prox.href });
  }
  if (p.novidades) {
    try {
      const nov = await D.json('novidades');
      for (const x of nov.itens || []) out.push({ id: `nov-${x.id}`, tipo: 'novidades', icone: 'star', titulo: x.titulo, texto: x.texto, href: x.href || '#/inicio', data: x.data });
    } catch { /* sem o arquivo de novidades, segue sem elas */ }
  }
  const l = lidas();
  out.forEach((x) => { x.lida = l.has(x.id); });
  return out.sort((a, b) => Number(a.lida) - Number(b.lida));
}

// ---------- HTML ----------
let ultima = [];
function nivelHTML(L) {
  const pct = L.prox ? Math.round((L.feitos / Math.max(1, L.alvoN)) * 100) : 100;
  const sub = L.prox ? `${L.total} de ${L.prox.entregas_acumuladas} entregas para ${L.prox.nome}` : 'Nível mais alto';
  return `<button type="button" class="nivel-chip" data-topo="nivel" aria-expanded="false" aria-haspopup="true" title="Ver a escada dos 5 níveis">
      <span class="nivel-n">${L.n}</span>
      <span class="nivel-txt"><b>Nível ${L.n} · ${esc(L.atual.nome)}</b>
        <span class="nivel-barra" aria-hidden="true"><i style="width:${pct}%"></i></span><small>${esc(sub)}</small></span>
      ${ic('chevron-down', 'nivel-seta')}</button>`;
}
function escadaHTML(L) {
  return `<div class="topo-painel-cab"><b>A escada dos 5 níveis</b><span class="fraco">Sobe com entregas do seu trabalho real</span></div>
    <ol class="escada-mini">${L.niv.niveis.map((x) => {
      const est = x.n < L.n ? 'feito' : x.n === L.n ? 'atual' : '';
      return `<li class="${est}"><span class="em-img">${img(v640(x.capa), null, '')}</span>
        <span class="em-txt"><b>${x.n} · ${esc(x.nome)}</b><small>${esc(x.frase)}</small>
        ${x.n === L.n ? `<span class="nivel-barra"><i style="width:${L.prox ? Math.round((L.feitos / Math.max(1, L.alvoN)) * 100) : 100}%"></i></span><small class="em-falta">${esc(L.txt)}</small>` : ''}</span>
        ${x.n < L.n ? ic('circle-check', 'em-ok') : x.n === L.n ? '<span class="em-voce">você</span>' : `<small class="fraco">${x.entregas_acumuladas} entregas</small>`}</li>`;
    }).join('')}</ol>
    <a class="btn acao topo-painel-acao" href="#/nivel" data-fechar-topo>Ver seu nível${ic('arrow-right')}</a>`;
}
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
    <ul class="notif-prefs">${TIPOS.filter((t) => !(t.soFree && C.pro())).map((t) => `<li><label>
      <span><b>${esc(t.nome)}</b><small>${esc(t.desc)}</small></span>
      <input type="checkbox" class="chave" data-pref="${t.id}" ${p[t.id] ? 'checked' : ''}></label></li>`).join('')}</ul>
    <p class="fraco notif-nota">Os avisos aparecem aqui no sino, sempre que você abrir a comunidade. A escolha fica salva neste aparelho.</p>`;
}
const sinoHTML = (novas) => `<button type="button" class="sino" data-topo="sino" aria-expanded="false" aria-haspopup="true" aria-label="Notificações${novas ? `, ${novas} ${novas === 1 ? 'nova' : 'novas'}` : ''}">
    ${ic('bell')}${novas ? `<span class="sino-n">${novas > 9 ? '9+' : novas}</span>` : ''}</button>`;

// ---------- Montar e atualizar ----------
let geracao = 0;
export async function atualizarTopo() {
  const caixas = $$('[data-topo-acoes]');
  if (!caixas.length || !C.E.perfil) { caixas.forEach((c) => { c.innerHTML = ''; }); return; }
  const g = ++geracao;
  const [L, itens] = await Promise.all([linhaNivel(), gerar()]);
  if (g !== geracao) return;
  ultima = itens;
  const novas = itens.filter((x) => !x.lida).length;
  caixas.forEach((c) => {
    const aberto = c.querySelector('.topo-painel:not([hidden])')?.dataset.vista;
    c.innerHTML = `${nivelHTML(L)}${sinoHTML(novas)}<div class="topo-painel" hidden></div>`;
    if (aberto) abrir(c, aberto, L);
  });
}
function fechar(exceto) {
  $$('[data-topo-acoes]').forEach((c) => {
    if (c === exceto) return;
    const p = c.querySelector('.topo-painel'); if (p) { p.hidden = true; delete p.dataset.vista; }
    c.querySelectorAll('[aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  });
}
async function abrir(c, vista, L) {
  const p = c.querySelector('.topo-painel');
  p.dataset.vista = vista;
  p.className = `topo-painel ${vista === 'nivel' ? 'painel-nivel' : 'painel-notif'}`;
  p.innerHTML = vista === 'nivel' ? escadaHTML(L || await linhaNivel()) : vista === 'config' ? configHTML() : listaHTML(ultima);
  p.hidden = false;
  c.querySelectorAll('[data-topo]').forEach((b) => b.setAttribute('aria-expanded', String((b.dataset.topo === 'nivel') === (vista === 'nivel'))));
}

document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-topo-acoes]');
  if (!c) { fechar(); return; }
  const botao = e.target.closest('[data-topo]');
  if (botao) {
    const p = c.querySelector('.topo-painel');
    const vista = botao.dataset.topo === 'nivel' ? 'nivel' : 'lista';
    const mesma = !p.hidden && (p.dataset.vista === vista || (vista === 'lista' && p.dataset.vista === 'config'));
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
  const k = e.target.dataset?.pref;
  if (!k) return;
  C.lembrar('notif-prefs', { ...prefs(), [k]: e.target.checked });
  ultima = await gerar();
  const novas = ultima.filter((x) => !x.lida).length;
  $$('[data-topo-acoes] .sino').forEach((s) => { s.outerHTML = sinoHTML(novas); });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
