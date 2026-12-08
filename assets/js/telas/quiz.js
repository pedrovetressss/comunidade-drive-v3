// As 5 perguntas do primeiro acesso (ARQUITETURA 3.4). Uma por tela, com voltar, "Pular por agora"
// e a linha "Isso muda". O resultado sai dos dados (níveis, mapas, projetos, guias, renda, insights).
import { MARCA, marcaHTML } from '../marca.js?v=202612072334';
import { esc, ic, img, v640, $, $$, temasHTML } from '../ui.js?v=202612072334';
import * as C from '../conta.js?v=202612072334';
import * as D from '../dados.js?v=202612072334';

// Monta o plano a partir das respostas (a mesma conta do servidor para o nível)
export async function plano(r) {
  const [q, niv, mp] = await Promise.all([D.quiz(), D.niveis(), D.mapas()]);
  const p1 = r.p1 || [];
  const qtd = p1.filter((x) => x !== 'nenhuma').length;
  const forte = q.perguntas[0].opcoes.some((o) => o.forte && p1.includes(o.id));
  const n = qtd >= 3 || forte ? 2 : 1;
  const op = (pid, id) => q.perguntas.find((x) => x.id === pid).opcoes.find((o) => o.id === id);
  const o2 = op('p2', r.p2); const o3 = op('p3', r.p3); const o4 = op('p4', r.p4); const o5 = op('p5', r.p5);
  const mapaId = o2?.mapa || 'comece-aqui';
  const rendaId = q.renda_do_mapa[mapaId];
  const resolver = async (x) => {
    if (!x) return null;
    if (x.tipo === 'renda_do_mapa') { const m = await D.modeloRenda(rendaId); return m && { ...x, href: `#/renda/${m.id}`, titulo: m.nome, capa: m.capa }; }
    if (x.tipo === 'etapa') { const e = await D.etapa(x.id); return e && { ...x, href: `#/mapas/${e.mapa.id}/${e.etapa.numero}`, titulo: e.etapa.titulo, capa: e.etapa.capa || e.mapa.capa }; }
    // Ajustes 3 (Parte 2): a 1ª etapa do mapa escolhido na P2 (no curso, a 1ª etapa da fase 1)
    if (x.tipo === 'mapa_do_quiz') {
      if (mapaId === 'engenharia-de-ia') {
        const eng = await D.engenharia(); const e0 = eng.etapas.find((y) => y.id === eng.acao?.etapa) || eng.etapas[0];
        return e0 && { ...x, href: `#/engenharia/${e0.id}`, titulo: e0.titulo, tempo: null, capa: null };
      }
      const m = mp.mapas.find((y) => y.id === mapaId); const e1 = m?.etapas?.[0];
      return e1 && { ...x, href: `#/mapas/${m.id}/${e1.numero}`, titulo: e1.titulo, tempo: e1.tempo || x.tempo, capa: e1.capa || m.capa };
    }
    if (x.tipo === 'guia') { const g = await D.guia(x.id); return g && { ...x, href: `#/guias/${g.slug}`, titulo: g.titulo, capa: g.capa }; }
    if (x.tipo === 'projeto') { const p = await D.projeto(x.id); return p && { ...x, href: `#/projetos/${p.slug}`, titulo: p.titulo, capa: p.capa }; }
    if (x.tipo === 'insight') { const i = await D.insight(x.id); return i && { ...x, href: `#/1-minuto?i=${i.id}`, titulo: i.titulo, capa: null }; }
    if (x.tipo === 'pagina') return { ...x, href: `#/${x.id}`, titulo: x.texto, capa: null };
    return null;
  };
  // quem marcou que nunca fez nada com IA começa pelo mapa Do zero (Ajustes 3, 1.6), mesmo que a P4 diga outra coisa
  const zero = qtd === 0 ? (q.primeiro_passo_zero || op('p4', 'nao_usei')?.primeiro_passo) : null;
  const passoBase = zero || (o4 ? (o4.se_p3?.[r.p3] || o4.primeiro_passo) : null);
  const passo = await resolver(passoBase);
  const indicacao = await resolver(o3?.indicacao);
  return {
    n, nivel: niv.niveis[n - 1],
    mapa: mapaId === 'engenharia-de-ia' ? { id: mapaId, titulo: 'Mapa de Engenharia de IA', href: '#/engenharia', capa: (await D.engenharia()).fases[0].capa }
      : (() => { const m = mp.mapas.find((x) => x.id === mapaId); return m && { id: m.id, titulo: m.titulo, href: `#/mapas/${m.id}`, capa: m.capa, resultado: m.resultado || m.o_que_voce_tem_no_fim }; })(),
    passo,
    // a indicação igual ao primeiro passo não aparece duas vezes no resultado
    indicacao: indicacao && passo && indicacao.href === passo.href ? null : indicacao,
    ritmo: o5?.ritmo || null,
  };
}

export async function tela(hash, { aoTerminar }) {
  const q = await D.quiz();
  const P = q.perguntas;
  const salvo = C.E.perfil?.quiz_v3 || {};
  const r = { p1: [...(salvo.p1 || [])], p2: salvo.p2, p3: salvo.p3, p4: salvo.p4, p5: salvo.p5 };
  let i = -1; // -1 = capa
  document.title = `${q.capa.titulo} · ${MARCA.nome}`;
  document.body.innerHTML = `<main class="quiz" id="quiz" aria-live="polite"></main>`;
  const raizEl = $('#quiz');

  const pular = () => { C.lembrar('quiz-depois', true); aoTerminar(); };
  const respondida = (p) => (p.multipla ? r[p.id].length > 0 : Boolean(r[p.id]));

  function topo() {
    return `<div class="quiz-topo">${marcaHTML({ link: '#/inicio' })}
      ${i >= 0 ? `<div class="quiz-passos" aria-label="Pergunta ${i + 1} de ${P.length}">${P.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>`;
  }
  function capa() {
    raizEl.innerHTML = `${topo()}
      <div class="midia chanfro">${img('assets/midia/capas/telas/inicio.webp', 'assets/midia/capas/telas/inicio-640.webp', 'O seu painel de estudos com IA', { eager: true })}</div>
      <div style="display:grid;gap:12px"><h1>${esc(q.capa.titulo)}</h1><p class="mudo">${esc(q.capa.linha)}</p></div>
      <div class="acoes"><button class="btn acao" id="comecar">${esc(q.capa.acao)}${ic('arrow-right')}</button>
        <button class="btn fantasma" id="pular">${esc(q.capa.pular)}</button></div>
      ${temasHTML()}`;
    $('#comecar').onclick = () => { i = 0; pergunta(); };
    $('#pular').onclick = pular;
  }
  function pergunta() {
    const p = P[i];
    const marcada = (o) => (p.multipla ? r.p1.includes(o.id) : r[p.id] === o.id);
    raizEl.innerHTML = `${topo()}
      <div style="display:grid;gap:8px"><span class="rotulo">Pergunta ${i + 1} de ${P.length}</span><h1 id="perg">${esc(p.titulo)}</h1>${p.ajuda ? `<p class="mudo">${esc(p.ajuda)}</p>` : ''}</div>
      <div class="opcoes-quiz" role="group" aria-labelledby="perg" style="display:grid;gap:10px">${p.opcoes.map((o) =>
        `<button type="button" class="opcao-quiz" data-op="${o.id}" aria-pressed="${marcada(o)}"><span class="marca" aria-hidden="true">${marcada(o) ? ic('check', 'p') : ''}</span>${esc(o.texto)}</button>`).join('')}</div>
      <p class="isso-muda">${respondida(p) ? `${ic('info', 'p')}${esc(p.isso_muda)}` : ''}</p>
      <div class="acoes" style="justify-content:space-between">
        <button class="btn fantasma" id="voltar">${ic('arrow-left')}Voltar</button>
        <span class="acoes"><button class="btn fantasma" id="pular">Pular por agora</button>
        <button class="btn acao" id="seguir" ${respondida(p) ? '' : 'disabled'}>${i === P.length - 1 ? 'Ver o meu plano' : 'Continuar'}${ic('arrow-right')}</button></span></div>`;
    $$('.opcao-quiz', raizEl).forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.op;
      if (p.multipla) {
        const o = p.opcoes.find((x) => x.id === id);
        if (o.exclusiva) r.p1 = r.p1.includes(id) ? [] : [id];
        else r.p1 = r.p1.includes(id) ? r.p1.filter((x) => x !== id) : [...r.p1.filter((x) => x !== 'nenhuma'), id];
      } else r[p.id] = id;
      pergunta();
      $(`[data-op="${id}"]`, raizEl)?.focus();
    }));
    $('#voltar').onclick = () => { i -= 1; i < 0 ? capa() : pergunta(); };
    $('#pular').onclick = pular;
    $('#seguir').onclick = () => { if (i < P.length - 1) { i += 1; pergunta(); } else resultado(); };
  }
  async function resultado() {
    raizEl.innerHTML = `${topo()}<div class="carregando"><span class="giro"></span>Montando o seu plano</div>`;
    const pl = await plano(r);
    try {
      await C.salvarQuiz({ ...r, mapa: pl.mapa?.id, primeiro_passo: pl.passo && { href: pl.passo.href, titulo: pl.passo.titulo, tempo: pl.passo.tempo, tipo: pl.passo.tipo },
        indicacao: pl.indicacao && { href: pl.indicacao.href, titulo: pl.indicacao.titulo, texto: pl.indicacao.texto }, ritmo: pl.ritmo });
      C.lembrar('quiz-depois', null);
    } catch (erro) {
      raizEl.innerHTML = `${topo()}<div class="card vazio">${ic('triangle-alert', 'g')}<h2>Não consegui salvar</h2><p>${esc(erro.message)}</p>
        <button class="btn" id="denovo">${ic('refresh-cw')}Tentar de novo</button></div>`;
      $('#denovo').onclick = resultado;
      return;
    }
    const R = q.resultado;
    const [nivelTitulo] = R.nivel.split('{frase}');
    const nivelTexto = nivelTitulo.replace('{nivel}', pl.nivel.nome).trim().replace(/\.$/, '');
    raizEl.innerHTML = `${topo()}
      <div class="resultado-quiz">
        ${pl.mapa?.capa ? `<div class="midia chanfro">${img(pl.mapa.capa, v640(pl.mapa.capa), pl.mapa.titulo, { eager: true })}</div>` : ''}
        <span class="rotulo">${esc(R.titulo)}</span>
        <h1>${esc(nivelTexto)}</h1><p class="mudo" style="font-size:1.0625rem;margin-top:-8px">${esc(pl.nivel.frase)}</p>
        ${pl.passo ? `<section class="card pad" style="display:grid;gap:10px"><span class="rotulo">${esc(R.primeiro_passo)}</span>
          <h2>${esc(pl.passo.titulo)}</h2>${pl.passo.tempo ? `<p class="meta"><span>${ic('clock')}${esc(pl.passo.tempo)}</span></p>` : ''}
          <div class="acoes"><a class="btn acao" href="${pl.passo.href}" data-sair>${esc(R.acao)}${ic('arrow-right')}</a></div></section>` : ''}
        <div class="grade dois">
          ${pl.mapa ? `<a class="card item" href="${pl.mapa.href}" data-sair><div class="item-corpo"><span class="rotulo">${esc(R.mapa)}</span><h3>${esc(pl.mapa.titulo)}</h3>${pl.mapa.resultado ? `<p>${esc(pl.mapa.resultado)}</p>` : ''}<div class="item-pe"><span>Ver o mapa</span>${ic('arrow-right', 'p')}</div></div></a>` : ''}
          ${pl.indicacao ? `<a class="card item" href="${pl.indicacao.href}" data-sair><div class="item-corpo"><span class="rotulo">${esc(R.indicacao)}</span><h3>${esc(pl.indicacao.texto)}</h3>${pl.indicacao.titulo !== pl.indicacao.texto ? `<p>${esc(pl.indicacao.titulo)}</p>` : ''}<div class="item-pe"><span>Abrir</span>${ic('arrow-right', 'p')}</div></div></a>` : ''}
        </div>
        ${pl.ritmo ? `<p class="isso-muda">${ic('clock', 'p')}<span><b>${esc(R.ritmo)}:</b> ${esc(pl.ritmo.texto)}</span></p>` : ''}
        <div class="acoes"><a class="btn fantasma" href="#/inicio" data-sair>Ir para o Início</a><button class="btn fantasma" id="refazer">${ic('repeat')}${esc(R.refazer)}</button></div>
      </div>`;
    $$('[data-sair]', raizEl).forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const destino = a.getAttribute('href');
      history.replaceState(null, '', location.pathname + destino);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }));
    $('#refazer').onclick = () => { i = 0; pergunta(); };
  }
  if (hash.includes('refazer')) { i = 0; pergunta(); } else capa();
}
