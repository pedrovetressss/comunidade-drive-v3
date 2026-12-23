// As 7 perguntas do primeiro acesso (ARQUITETURA 3.4). Uma por tela, com voltar, "Pular por agora"
// e a linha "Isso muda". O resultado sai dos dados (níveis, jornadas, projetos, guias, negócios, insights).
import { MARCA, marcaHTML } from '../marca.js?v=202612233000';
import { esc, ic, img, v640, $, $$, temasHTML } from '../ui.js?v=202612233000';
import * as C from '../conta.js?v=202612233000';
import * as D from '../dados.js?v=202612233000';
import { cssDaTela } from '../ui.js?v=202612233000';
await cssDaTela(import.meta.url);

// Monta o plano a partir das respostas (a mesma conta do servidor para o nível)
export async function plano(r) {
  const [q, niv] = await Promise.all([D.quiz(), D.niveis()]);
  const p1 = r.p1 || [];
  const qtd = p1.filter((x) => x !== 'nenhuma').length;
  const forte = q.perguntas[0].opcoes.some((o) => o.forte && p1.includes(o.id));
  const n = qtd >= 3 || forte ? 2 : 1;
  const op = (pid, id) => q.perguntas.find((x) => x.id === pid).opcoes.find((o) => o.id === id);
  const o2 = op('p2', r.p2); const o3 = op('p3', r.p3); const o4 = op('p4', r.p4); const o5 = op('p5', r.p5);
  const j = await D.jornada(o2?.jornada || 'jarvis');
  const negocioId = q.negocio_da_jornada[j.id];
  const resolver = async (x) => {
    if (!x) return null;
    if (x.tipo === 'negocio_da_jornada') { const m = await D.modeloNegocio(negocioId); return m && { ...x, href: `#/negocios/${m.id}`, titulo: m.nome, capa: m.capa }; }
    if (x.tipo === 'missao') { const e = await D.missao(x.id); return e && { ...x, href: `#/jornada/${e.jornada.id}/${e.missao.numero}`, titulo: e.missao.titulo, capa: e.jornada.capa, missao: e.missao }; }
    // Ajustes 3 (Parte 2): a 1ª missão da jornada escolhida na P2
    if (x.tipo === 'jornada_do_quiz') {
      const m1 = D.missoesDe(j)[0];
      return m1 && { ...x, href: `#/jornada/${j.id}/${m1.numero}`, titulo: m1.titulo, capa: j.capa, missao: m1 };
    }
    if (x.tipo === 'guia') { const g = await D.guia(x.id); return g && { ...x, href: `#/guias/${g.slug}`, titulo: g.titulo, capa: g.capa }; }
    if (x.tipo === 'projeto') { const p = await D.projeto(x.id); return p && { ...x, href: `#/projetos/${p.slug}`, titulo: p.titulo, capa: p.capa }; }
    if (x.tipo === 'insight') { const i = await D.insight(x.id); return i && { ...x, href: `#/1-minuto?i=${i.id}`, titulo: i.titulo, capa: null }; }
    if (x.tipo === 'pagina') return { ...x, href: `#/${x.id}`, titulo: x.texto, capa: null };
    return null;
  };
  // quem marcou que nunca fez nada com IA começa pela jornada Do zero (Ajustes 3, 1.6), mesmo que a P4 diga outra coisa
  const zero = qtd === 0 ? (q.primeiro_passo_zero || op('p4', 'nao_usei')?.primeiro_passo) : null;
  const passoBase = zero || (o4 ? (o4.se_p3?.[r.p3] || o4.primeiro_passo) : null);
  const passo = await resolver(passoBase);
  const indicacao = await resolver(o3?.indicacao);
  return {
    n, nivel: niv.niveis[n - 1],
    jornada: { id: j.id, titulo: j.titulo, href: `#/jornada/${j.id}`, capa: j.capa, resultado: j.subtitulo },
    passo,
    // a indicação igual ao primeiro passo não aparece duas vezes no resultado
    indicacao: indicacao && passo && indicacao.href === passo.href ? null : indicacao,
    ritmo: o5?.ritmo || null,
    rota: r.p6 === 'celular' ? { id: 'celular', texto: 'Sua ferramenta é o Gemini app no celular: você conversa por voz e sai com o texto pronto para usar. O limite, dito antes: ele não mexe nos arquivos de um computador.' }
      : r.p6 === 'pc' && r.p7 === 'investir' ? { id: 'pc_investindo', texto: 'Sua ferramenta é o Claude Code no computador, com o plano pago da Anthropic. A Drive não vende a ferramenta, só te mostra o caminho — e a rota grátis continua aberta se você quiser trocar.' }
      : r.p6 === 'pc' ? { id: 'pc_gratis', texto: 'Sua ferramenta é o Antigravity no computador: um agente que trabalha nos seus arquivos, de graça, com a sua conta Google. O plano grátis tem teto semanal, e a etapa te mostra como conferir.' } : null,
    respostaP4: o4?.texto || null,
    objetivo: o2?.texto || null,
  };
}

export async function tela(hash, { aoTerminar }) {
  const q = await D.quiz();
  const P = q.perguntas;
  const salvo = C.E.perfil?.quiz_v3 || {};
  const r = { p1: [...(salvo.p1 || [])], p2: salvo.p2, p3: salvo.p3, p4: salvo.p4, p5: salvo.p5, p6: salvo.p6, p7: salvo.p7 };
  let i = -1; // -1 = capa
  document.title = `${q.capa.titulo} · ${MARCA.nome}`;
  document.body.innerHTML = `<main class="quiz" id="quiz" aria-live="polite"></main>`;
  const raizEl = $('#quiz');

  const pular = () => { C.lembrar('quiz-depois', true); aoTerminar(); };
  const respondida = (p) => (p.multipla ? r[p.id].length > 0 : Boolean(r[p.id]));

  function topo() {
    return `<div class="quiz-topo">${marcaHTML({ link: '#/inicio' })}
      ${i >= 0 ? `<div class="quiz-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${P.length}" aria-valuenow="${i + 1}" aria-label="Pergunta ${i + 1} de ${P.length}"><i style="width:${(i + 1) / P.length * 100}%"></i></div>` : ''}</div>`;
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
    // Item 17: montar o plano fora do try travava a tela nessa frase se
    // qualquer dado falhasse. Agora o erro tem saída: tentar de novo ou pular.
    let pl;
    try {
      pl = await plano(r);
      await C.salvarQuiz({ ...r, jornada: pl.jornada?.id, primeiro_passo: pl.passo && { href: pl.passo.href, titulo: pl.passo.titulo, tipo: pl.passo.tipo },
        indicacao: pl.indicacao && { href: pl.indicacao.href, titulo: pl.indicacao.titulo, texto: pl.indicacao.texto }, ritmo: pl.ritmo, rota: pl.rota?.id || null });
      if (pl.rota) C.lembrar('rota-aula', pl.rota.id);
      C.lembrar('quiz-depois', null);
    } catch (erro) {
      console.error(erro);
      raizEl.innerHTML = `${topo()}<div class="card vazio" role="alert">${ic('triangle-alert', 'g')}<h2>Não consegui montar o seu plano</h2>
        <p>Algo falhou agora. Confira a conexão e tente de novo — as suas respostas continuam aqui.</p>
        <div class="acoes"><button class="btn" id="denovo">${ic('refresh-cw')}Tentar de novo</button>
        <button class="btn fantasma" id="pular">Pular por agora</button></div></div>`;
      $('#denovo').onclick = resultado;
      $('#pular').onclick = pular;
      return;
    }
    const R = q.resultado;
    const [nivelTitulo] = R.nivel.split('{frase}');
    const nivelTexto = nivelTitulo.replace('{nivel}', pl.nivel.nome).trim().replace(/\.$/, '');
    // Um próximo passo: o primeiro passo é o único botão principal, com a
    // frase de ligação à resposta; jornada e indicação viram linhas abaixo.
    const ligacao = pl.respostaP4
      ? `Seu primeiro passo é este porque você disse: “${esc(pl.respostaP4)}”. Depois dele, sua jornada é ${esc(pl.jornada.titulo)}.`
      : `Depois deste passo, sua jornada é ${esc(pl.jornada.titulo)}.`;
    const seloPasso = pl.passo?.missao?.precisa_de
      ? `<p class="selo-precisa">${ic('cpu', 'p')}<span><b>${esc(pl.passo.missao.precisa_de)}</b>${pl.passo.missao.alternativa_celular ? ` ${esc(pl.passo.missao.alternativa_celular.texto)}` : ''}</span></p>` : '';
    raizEl.innerHTML = `${topo()}
      <div class="resultado-quiz">
        ${pl.jornada?.capa ? `<div class="midia chanfro">${img(pl.jornada.capa, v640(pl.jornada.capa), pl.jornada.titulo, { eager: true })}</div>` : ''}
        <span class="rotulo">${esc(R.titulo)}</span>
        <h1>${esc(nivelTexto)}</h1><p class="mudo" style="font-size:1.0625rem;margin-top:-8px">${esc(pl.nivel.frase)}</p>
        ${pl.passo ? `<section class="card pad" style="display:grid;gap:10px"><span class="rotulo">${esc(R.primeiro_passo)}</span>
          <h2>${esc(pl.passo.titulo)}</h2>
          <p class="mudo">${ligacao}</p>
          ${seloPasso}
          ${pl.rota ? `<p class="isso-muda">${ic('cpu', 'p')}<span>${esc(pl.rota.texto)}</span></p>` : ''}
          ${pl.ritmo ? `<p class="isso-muda">${ic('clock', 'p')}<span>No seu ritmo: <b>${esc(pl.ritmo.texto)}</b> A etapa de hoje é esta.</span></p>` : ''}
          <div class="acoes"><a class="btn acao" href="${pl.passo.href}" data-sair>${esc(R.acao)}${ic('arrow-right')}</a></div></section>` : ''}
        <div class="quiz-secundarias">
          ${pl.jornada ? `<a class="quiz-linha" href="${pl.jornada.href}" data-sair><span><small class="rotulo">${esc(R.jornada)}</small><b>${esc(pl.jornada.titulo)}</b></span>${ic('arrow-right', 'p')}</a>` : ''}
          ${pl.indicacao ? `<a class="quiz-linha" href="${pl.indicacao.href}" data-sair><span><small class="rotulo">${esc(R.indicacao)}</small><b>${esc(pl.indicacao.texto)}</b></span>${ic('arrow-right', 'p')}</a>` : ''}
        </div>
        <p class="quiz-refazer"><button type="button" class="link-discreto" id="refazer">${esc(R.refazer)}</button></p>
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
