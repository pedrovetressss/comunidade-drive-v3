// Conquistas (ARQUITETURA 3.14, C-GAM): sequência com escudos, badges por grupo e ranking. Nenhuma ação limão.
import { esc, ic, data, $, $$ } from '../ui.js?v=202612071800';
import * as C from '../conta.js?v=202612071800';
import * as D from '../dados.js?v=202612071800';

// Quanto falta para cada badge (o servidor é quem concede; aqui é só para mostrar o caminho)
export async function progressoBadge(b) {
  const ok = C.E.badges.has(b.id);
  const ent = C.E.entregas;
  const c = b.conta;
  const etapas = [...C.E.feitos].filter((x) => x.startsWith('etapa:')).length;
  let atual = 0; let meta = c.meta || 1; let unidade = 'entregas';
  if (c.tipo === 'entregas') atual = ent.length;
  else if (c.tipo === 'entregas_do_tipo') { atual = ent.filter((x) => x.tipo === c.entrega_tipo).length; unidade = c.entrega_tipo === 'ensinar' ? 'ajudas' : 'entregas desse tipo'; }
  else if (c.tipo === 'etapas') { atual = etapas; unidade = 'etapas'; }
  else if (c.tipo === 'melhor_sequencia') { atual = C.E.perfil?.melhor_streak || 0; unidade = 'dias seguidos'; }
  else if (c.tipo === 'mapa') {
    const mp = await D.mapa(c.mapa);
    meta = mp?.etapas?.length || 1; atual = (mp?.etapas || []).filter((e) => C.feito('etapa', e.id)).length; unidade = 'etapas do mapa';
  } else if (c.tipo === 'fase_engenharia' || c.tipo === 'fases_engenharia') {
    const eng = await D.engenharia();
    const fases = c.fases || [c.fase];
    const ids = eng.fases.filter((f) => fases.includes(f.n)).flatMap((f) => f.etapas);
    meta = ids.length; atual = ids.filter((id) => C.feito('eng_etapa', id)).length; unidade = 'etapas do curso';
  }
  const falta = Math.max(0, meta - atual);
  return { ok, atual: Math.min(atual, meta), meta, falta, unidade, quando: C.E.badges.get(b.id) };
}
const faltaTexto = (p) => `Falta ${p.falta} ${p.falta === 1 ? p.unidade.replace(/^(\w+)s(?= |$)/, '$1').replace('seguidos', 'seguido') : p.unidade}`;

// A badge mais perto (Início)
export async function maisPerto() {
  const conq = await D.conquistas();
  let melhor = null;
  for (const g of conq.grupos) for (const b of g.badges) {
    const p = await progressoBadge(b);
    if (!p.ok && (!melhor || p.falta < melhor.p.falta)) melhor = { b, p };
  }
  return melhor && { ...melhor, texto: `${faltaTexto(melhor.p)} para ${melhor.b.nome}` };
}

export function sequenciaHTML(conq, { curto = false } = {}) {
  const s = C.sequencia();
  const esc_ = C.E.perfil?.escudos || 0;
  return `<div class="card seq">${ic('flame', 'g')}<div><span class="seq-n">${s}</span> <b>${s === 1 ? 'dia seguido' : 'dias seguidos'}</b>
    <p class="fraco">${esc(conq.sequencia.conta_o_dia)}</p></div>
    <div style="margin-left:auto;display:flex;gap:8px;align-items:center">${[0, 1].map((k) => `<span title="Escudo" style="opacity:${k < esc_ ? 1 : .3}">${ic('shield')}</span>`).join('')}
      <span class="fraco">${esc_} ${esc_ === 1 ? 'escudo' : 'escudos'}</span></div>
    ${curto ? '' : `<p class="fraco" style="flex-basis:100%">${esc(conq.sequencia.escudo.regra)} ${esc(conq.sequencia.nao_muda_nivel)}</p>`}</div>`;
}

export async function conquistas() {
  const conq = await D.conquistas();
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
  const R = conq.ranking;
  return {
    titulo: conq.titulo,
    html: `<header class="cab"><h1>${esc(conq.titulo)}</h1><p>${esc(conq.intro)}</p></header>
      <section class="secao">${sequenciaHTML(conq)}</section>
      <section class="secao"><h2>Badges</h2>${grupos.join('')}</section>
      <section class="secao"><h2>${esc(R.titulo)}</h2><p class="mudo">${esc(R.linha)}</p>
        <div class="acoes" style="margin:12px 0">
          <div class="abas" role="tablist" aria-label="Ranking por">${R.abas.map((a, k) => `<button type="button" role="tab" data-aba="${a.id}" aria-selected="${k === 0}">${esc(a.titulo)}</button>`).join('')}</div>
          <div class="abas" role="tablist" aria-label="Período">${R.periodos.map((p, k) => `<button type="button" role="tab" data-periodo="${p.id}" aria-selected="${k === 0}">${esc(p.titulo)}</button>`).join('')}</div></div>
        <div class="card" id="ranking"><div class="carregando"><span class="giro"></span>Carregando</div></div>
        <p class="fraco" style="margin-top:8px">${esc(R.privacidade)} ${esc(R.admin)}</p></section>`,
    montar: async (el) => {
      let aba = 'entregas'; let periodo = 'semana';
      const desenhar = async () => {
        const box = $('#ranking', el);
        box.innerHTML = '<div class="carregando"><span class="giro"></span>Carregando</div>';
        try {
          const r = await C.ranking(periodo, aba);
          const col = R.abas.find((a) => a.id === aba).coluna;
          box.innerHTML = r.lista?.length ? `<ol class="ranking">${r.lista.map((x) => `<li class="${x.eu ? 'eu' : ''}"><span class="pos">${x.posicao}º</span><span>${esc(x.nome)}${x.eu ? ' (você)' : ''}</span><span class="fraco">${esc(col.replace('{n}', x.n))}</span></li>`).join('')}</ol>
            ${r.eu?.posicao ? `<p class="pad" style="padding:12px 16px;border-top:1px solid var(--borda)">${esc(R.sua_posicao.replace('{posicao}', r.eu.posicao).replace('{total}', r.eu.total))}${r.eu.acima_nome ? ` ${esc(R.quem_esta_acima.replace('{faltam}', r.eu.faltam).replace('{nome}', r.eu.acima_nome))}` : ''}</p>` : ''}`
            : `<div class="vazio">${ic('trophy', 'g')}<p>${esc(R.vazio)}</p></div>`;
        } catch (erro) { box.innerHTML = `<div class="vazio"><p>${esc(erro.message)}</p></div>`; }
      };
      el.addEventListener('click', (e) => {
        const a = e.target.closest('[data-aba]'); const p = e.target.closest('[data-periodo]');
        if (!a && !p) return;
        if (a) { aba = a.dataset.aba; $$('[data-aba]', el).forEach((x) => x.setAttribute('aria-selected', String(x === a))); }
        if (p) { periodo = p.dataset.periodo; $$('[data-periodo]', el).forEach((x) => x.setAttribute('aria-selected', String(x === p))); }
        desenhar();
      });
      desenhar();
    },
  };
}
