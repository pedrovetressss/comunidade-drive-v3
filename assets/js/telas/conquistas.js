// Conquistas (parte 3.3): sequência com folgas e os prêmios dela, e medalhas de ilhas, missões, dias seguidos e temporada (sem ranking, pedido do Pedro). Nenhuma ação limão.
import { esc, ic, data } from '../ui.js?v=202612232700';
import * as C from '../conta.js?v=202612232700';
import * as D from '../dados.js?v=202612232700';
import { cssDaTela } from '../ui.js?v=202612232700';
import { linhaNivel, nivelVisualHTML } from './nivel.js?v=202612232700';
await cssDaTela(import.meta.url);

// Quanto falta para cada medalha (o servidor é quem concede; aqui é só para mostrar o caminho)
export async function progressoBadge(b) {
  const ok = C.E.badges.has(b.id);
  const c = b.conta;
  const missoes = C.missoesFeitas();
  let atual = 0; let meta = c.meta || 1; let unidade = 'etapas';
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
const UM = { 'etapas': 'etapa', ilhas: 'ilha', 'dias seguidos': 'dia seguido' };
const faltaTexto = (p) => `${p.falta === 1 ? 'Falta' : 'Faltam'} ${p.falta} ${p.falta === 1 ? UM[p.unidade] || p.unidade : p.unidade}`;

export function sequenciaHTML(conq, { curto = false, push = null } = {}) {
  const s = C.sequencia();
  // A regra da folga vem do dado (conquistas.json), frase a frase em chips: texto completo na tela, sem frase corrida
  const regra = (conq.sequencia.escudo?.regra || '').match(/[^.]+\.?/g)?.map((f) => f.trim()).filter(Boolean) || [];
  const esc_ = C.E.perfil?.escudos || 0;
  const melhor = C.E.perfil?.melhor_streak || 0;
  return `<div class="card seq cq-seq${s ? ' acesa' : ''}">
    <div class="cq-chama"><span class="cq-chama-ic">${ic('flame')}</span><span class="seq-n">${s}</span></div>
    <div class="cq-seq-txt"><span class="cq-rot">Sequência</span><b>${s === 1 ? '1 dia seguido' : `${s} dias seguidos`}</b>
      <p class="fraco">${esc(conq.sequencia.conta_o_dia)}</p>
      <div class="cq-seq-info"><span>${ic('trophy', 'p')}Recorde: ${melhor} ${melhor === 1 ? 'dia' : 'dias'}</span>
        <span title="Folgas">${[0, 1].map((k) => `<i class="cq-folga${k < esc_ ? ' on' : ''}">${ic('shield', 'p')}</i>`).join('')}${esc_} ${esc_ === 1 ? 'folga' : 'folgas'}</span></div>
      ${curto ? '' : `<div class="cq-seq-info cq-regra">${regra.map((frase, i) => `<span>${ic(i ? 'circle-check' : 'shield', 'p')}${esc(frase)}</span>`).join('')}<span>${esc(conq.sequencia.nao_muda_nivel)}</span></div>`}
      ${push === null ? '' : `<label class="seq-push"><input type="checkbox" class="chave" data-push ${push ? 'checked' : ''}>
        <span><b>Me avise às 21h</b> <span class="fraco">se a sequência estiver para acabar</span><small class="erro" data-push-erro hidden style="display:block"></small></span></label>`}</div></div>`;
}

export async function conquistas() {
  const [conq, L] = await Promise.all([D.conquistas(), linhaNivel()]);
  const P = await import('../push.js?v=202612232700');
  // Sem conferir o aviso, a caixa não aparece — mostrar desligado sem saber
  // seria mentir o estado, e derrubar a tela inteira por isso também não.
  const push = P.suportado() && !C.visitante()
    ? await P.ligado().catch((erro) => { console.error('Não deu para conferir o aviso das 21h:', erro); return null; })
    : null;
  const grupos = [];
  let total = 0; let ganhas = 0;
  // Item 71: o progresso de todas as medalhas calcula em paralelo (antes
  // era uma de cada vez, em série); a ordem de exibição é a mesma.
  const progressos = new Map();
  await Promise.all(conq.grupos.flatMap((g) => g.badges).map(async (b) => {
    progressos.set(b.id, await progressoBadge(b));
  }));
  for (const g of conq.grupos) {
    const itens = [];
    for (const b of g.badges) {
      const p = progressos.get(b.id);
      total += 1; if (p.ok) ganhas += 1;
      const pct = p.ok ? 100 : Math.round((p.atual / p.meta) * 100);
      // Medalha: o anel mostra quanto já foi feito; conquistada fica colorida e brilha, trancada fica apagada
      itens.push(`<div class="medalha${p.ok ? ' ok' : ''}" style="--p:${pct}">
        <span class="med-anel"><span class="med-disco">${ic(p.ok ? b.icone : b.icone)}</span>${p.ok ? '' : `<span class="med-cadeado">${ic('lock', 'p')}</span>`}</span>
        <b>${esc(b.nome)}</b><small>${esc(b.descricao)}</small>
        <span class="med-pe">${p.ok ? `${ic('circle-check', 'p')}Conquistada${p.quando ? ` em ${data(p.quando)}` : ''}` : `${p.atual} de ${p.meta} · ${esc(faltaTexto(p).toLowerCase())}`}</span></div>`);
    }
    grupos.push(`<div class="cq-grupo"><h3>${esc(g.titulo)}</h3><div class="medalhas">${itens.join('')}</div></div>`);
  }
  return {
    titulo: conq.titulo,
    classe: 'cq',
    html: `<header class="cab"><h1>${esc(conq.titulo)}</h1><p>${esc(conq.intro)} São ${total} medalhas em ${conq.grupos.length} grupos, sem ponto nem placar: ilhas, etapas, dias seguidos e temporada.</p></header>
      <section class="secao cq-topo"><div class="card pad cq-nivel">${nivelVisualHTML(L, { tamanho: 'm', href: '#/nivel' })}</div>${sequenciaHTML(conq, { push })}${(await import('./temporada.js?v=202612232700')).premiosSequencia(conq)}</section>
      <section class="secao"><div class="cq-cab"><h2>Medalhas</h2><span class="cq-total"><b>${ganhas}</b> de ${total} conquistadas</span></div>
        <div class="cq-barra"><i style="width:${total ? Math.round((ganhas / total) * 100) : 0}%"></i></div>${grupos.join('')}</section>`,
  };
}
