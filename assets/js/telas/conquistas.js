// Conquistas (parte 3.3): sequência com folgas e os prêmios dela, e medalhas de ilhas, missões, dias seguidos e temporada (sem ranking, pedido do Pedro). Nenhuma ação limão.
import { esc, ic, data } from '../ui.js?v=202612090546';
import * as C from '../conta.js?v=202612090546';
import * as D from '../dados.js?v=202612090546';
import { cssDaTela } from '../ui.js?v=202612090546';
await cssDaTela(import.meta.url);

// Quanto falta para cada medalha (o servidor é quem concede; aqui é só para mostrar o caminho)
export async function progressoBadge(b) {
  const ok = C.E.badges.has(b.id);
  const c = b.conta;
  const missoes = C.missoesFeitas();
  let atual = 0; let meta = c.meta || 1; let unidade = 'missões';
  if (c.tipo === 'ilhas') {
    // Ilha conquistada = todas as missões dela concluídas, em qualquer jornada
    const js = (await D.jornadas()).jornadas;
    atual = js.flatMap((j) => j.ilhas).filter((i) => i.missoes.length && i.missoes.every((m) => C.feito('missao', m.id))).length;
    unidade = 'ilhas';
  } else if (c.tipo === 'missoes') { atual = missoes; }
  else if (c.tipo === 'melhor_sequencia') { atual = C.E.perfil?.melhor_streak || 0; unidade = 'dias seguidos'; }
  else if (c.tipo === 'temporada') {
    // A temporada em que a pessoa mais avançou (a do mês, se ainda não fez nenhuma)
    const [{ temporadas }, { jornadas: js }] = await Promise.all([D.temporadas(), D.jornadas()]);
    const ps = temporadas.map((t) => js.find((j) => j.id === t.jornada)).filter(Boolean).map((j) => D.missoesDe(j))
      .map((ms) => ({ feitas: ms.filter((m) => C.feito('missao', m.id)).length, total: ms.length })).sort((a, b) => b.feitas / b.total - a.feitas / a.total);
    atual = ps[0]?.feitas || 0; meta = ps[0]?.total || 1;
  }
  const falta = Math.max(0, meta - atual);
  return { ok, atual: Math.min(atual, meta), meta, falta, unidade, quando: C.E.badges.get(b.id) };
}
const UM = { 'missões': 'missão', ilhas: 'ilha', 'dias seguidos': 'dia seguido' };
const faltaTexto = (p) => `${p.falta === 1 ? 'Falta' : 'Faltam'} ${p.falta} ${p.falta === 1 ? UM[p.unidade] || p.unidade : p.unidade}`;

export function sequenciaHTML(conq, { curto = false, push = null } = {}) {
  const s = C.sequencia();
  const esc_ = C.E.perfil?.escudos || 0;
  return `<div class="card seq">${ic('flame', 'g')}<div><span class="seq-n">${s}</span> <b>${s === 1 ? 'dia seguido' : 'dias seguidos'}</b>
    <p class="fraco">${esc(conq.sequencia.conta_o_dia)}</p></div>
    <div style="margin-left:auto;display:flex;gap:8px;align-items:center">${[0, 1].map((k) => `<span title="Folga" style="opacity:${k < esc_ ? 1 : .3}">${ic('shield')}</span>`).join('')}
      <span class="fraco">${esc_} ${esc_ === 1 ? 'folga' : 'folgas'}</span></div>
    ${curto ? '' : `<p class="fraco" style="flex-basis:100%">${esc(conq.sequencia.escudo.regra)} ${esc(conq.sequencia.nao_muda_nivel)}</p>`}
    ${push === null ? '' : `<label class="seq-push" style="flex-basis:100%;display:flex;gap:12px;align-items:center"><input type="checkbox" class="chave" data-push ${push ? 'checked' : ''}>
      <span><b>Me avise às 21h</b> <span class="fraco">se a sequência estiver para acabar</span><small class="erro" data-push-erro hidden style="display:block"></small></span></label>`}</div>`;
}

export async function conquistas() {
  const conq = await D.conquistas();
  const P = await import('../push.js?v=202612090546');
  const push = P.suportado() && !C.visitante() ? await P.ligado() : null;
  const grupos = [];
  for (const g of conq.grupos) {
    const itens = [];
    for (const b of g.badges) {
      const p = await progressoBadge(b);
      itens.push(`<div class="card badge ${p.ok ? '' : 'falta'}"><span class="badge-ic">${ic(b.icone)}</span>
        <div><b>${esc(b.nome)}</b><small>${esc(b.descricao)}</small>
        <small>${p.ok ? `${ic('circle-check', 'p')} Conquistada${p.quando ? ` em ${data(p.quando)}` : ''}` : `${esc(faltaTexto(p))} · ${p.atual} de ${p.meta}`}</small></div></div>`);
    }
    grupos.push(`<h3 style="margin:20px 0 10px">${esc(g.titulo)}</h3><div class="badges">${itens.join('')}</div>`);
  }
  return {
    titulo: conq.titulo,
    html: `<header class="cab"><h1>${esc(conq.titulo)}</h1><p>${esc(conq.intro)}</p></header>
      <section class="secao">${sequenciaHTML(conq, { push })}${(await import('./temporada.js?v=202612090546')).premiosSequencia(conq)}</section>
      <section class="secao"><h2>Medalhas</h2>${grupos.join('')}</section>`,
  };
}
