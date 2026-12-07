// Mapas: a lista, a página do mapa e a página da etapa (ARQUITETURA 3.7 e 3.14; layout da C-COPY).
import { esc, ic, img, v640, src } from '../ui.js';
import * as C from '../conta.js';
import * as D from '../dados.js';
import * as F from './forbia.js';

const feitasDo = (mp) => (mp.etapas || []).filter((e) => C.feito('etapa', e.id)).length;
const proximaDo = (mp) => (mp.etapas || []).find((e) => !C.feito('etapa', e.id)) || null;

async function progressoEngenharia() {
  const eng = await D.engenharia();
  const total = eng.etapas.length;
  return { total, feitas: eng.etapas.filter((e) => C.feito('eng_etapa', e.id)).length };
}

export async function cardRenda(id, rotulo) {
  const m = id && await D.modeloRenda(id);
  if (!m) return '';
  return `<a class="card largo" href="#/renda/${m.id}"><div class="midia">${img(m.capa, v640(m.capa), m.nome)}</div>
    <div class="largo-corpo"><span class="rotulo">${esc(rotulo || 'Se quiser vender isso como serviço')}</span><h3>${esc(m.nome)}</h3>
    <p class="mudo">${esc(m.linha || '')}</p><p><b>Quem paga:</b> ${esc(m.quem_paga)}</p>${m.faixa ? `<p class="faixa">${esc(m.faixa)}</p>` : ''}
    <span class="item-pe">Ver o modelo ${ic('arrow-right', 'p')}</span></div></a>`;
}

// ---------- Lista ----------
export async function lista() {
  const m = await D.mapas();
  const meu = C.E.perfil?.trilha_recomendada && C.E.perfil.trilha_recomendada !== 'comece-aqui' ? C.E.perfil.trilha_recomendada : null;
  const comece = m.mapas.find((x) => x.id === 'comece-aqui');
  // "Seu mapa": o do quiz; enquanto o Comece aqui não acabou, ele vem antes
  const destaque = feitasDo(comece) < comece.etapas.length || !meu ? comece : m.mapas.find((x) => x.id === meu);
  const eng = m.mapas.find((x) => x.curso);
  const pe = await progressoEngenharia();
  const ehEng = destaque?.curso;
  const prox = !ehEng && proximaDo(destaque);
  const feitas = ehEng ? pe.feitas : feitasDo(destaque);
  const total = ehEng ? pe.total : destaque.etapas.length;
  const outros = m.mapas.filter((x) => x !== destaque && !x.curso && x.id !== 'comece-aqui');
  return {
    titulo: 'Mapas',
    html: `<header class="cab"><h1>${esc(m.titulo)}</h1><p>${esc(m.linha)}</p></header>
    <section class="secao"><div class="card largo">
      <div class="midia">${img(destaque.capa, v640(destaque.capa), destaque.titulo, { eager: true })}</div>
      <div class="largo-corpo"><span class="rotulo">${destaque.id === 'comece-aqui' ? 'Comece por aqui' : 'Seu mapa'}</span>
        <h2>${esc(destaque.titulo)}</h2><p class="mudo">${esc(destaque.resultado)}</p>
        <p class="fraco">${feitas} de ${total} etapas</p>${F.barra(feitas, total)}
        <div class="acoes"><a class="btn acao" href="${ehEng ? '#/engenharia' : prox ? `#/mapas/${destaque.id}/${prox.numero}` : `#/mapas/${destaque.id}`}">${feitas ? 'Continuar' : 'Começar'}${ic('arrow-right')}</a>
        <a class="btn fantasma" href="#/mapas/${destaque.id}">Ver o mapa</a></div></div></div></section>
    <section class="secao"><h2>${destaque.id === 'comece-aqui' ? 'Depois, escolha o seu objetivo' : 'Os outros mapas'}</h2>
      <div class="grade">${(destaque.id === 'comece-aqui' ? outros : [comece, ...outros]).map((x) => F.card({
        href: `#/mapas/${x.id}`, capa: x.capa, capa640: v640(x.capa), titulo: x.titulo, linha: x.resultado,
        meta: [F.metaItem('list-checks', `${x.etapas.length} etapas`), F.metaItem('clock', x.tempo_total)],
        pe: feitasDo(x) ? `${feitasDo(x)} de ${x.etapas.length} feitas` : 'Ver o mapa', feito: feitasDo(x) === x.etapas.length })).join('')}</div></section>
    <section class="secao"><a class="card largo" href="#/engenharia">
      <div class="midia">${img(eng.capa, v640(eng.capa), eng.titulo)}</div>
      <div class="largo-corpo"><span class="etiqueta">${esc(eng.selo)}</span><h2>${esc(eng.titulo)}</h2><p class="mudo">${esc(eng.resultado)}</p>
      <p class="fraco">${esc(eng.linha)} ${pe.feitas ? `· ${pe.feitas} de ${pe.total} feitas` : ''}</p><span class="item-pe">Abrir o curso ${ic('arrow-right', 'p')}</span></div></a></section>
    <section class="secao"><h2>Fora de ordem</h2><div class="grade dois">
      <a class="card pad" href="#/guias" style="display:grid;gap:6px">${ic('book-open', 'g')}<h3>Guias</h3><p class="mudo">Uma tarefa avulsa de até 30 minutos, com o prompt dentro do passo.</p></a>
      <a class="card pad" href="#/1-minuto" style="display:grid;gap:6px">${ic('timer', 'g')}<h3>Aprenda em 1 min</h3><p class="mudo">Um insight por card: o pedido ruim, o bom e por que funciona.</p></a></div></section>`,
  };
}

// ---------- Página do mapa ----------
export async function mapa(id) {
  const mp = await D.mapa(id);
  if (!mp || !mp.etapas) return null;
  const feitas = feitasDo(mp);
  const prox = proximaDo(mp);
  const total = mp.etapas.length;
  const s = new Set(mp.secoes);
  let promptHTML = '';
  if (s.has('prompt_pronto') && mp.prompt_pronto?.etapa) {
    const alvo = await D.etapa(mp.prompt_pronto.etapa);
    const p = alvo?.etapa.passos[mp.prompt_pronto.passo - 1]?.prompt;
    if (p) promptHTML = F.bloco('prompt_pronto', `${F.prompt({ texto: p, resultado: mp.prompt_pronto.resultado_esperado })}
      <p class="fraco">É o prompt principal da <a href="#/mapas/${mp.id}/${alvo.etapa.numero}">etapa ${alvo.etapa.numero}: ${esc(alvo.etapa.titulo)}</a>.</p>`);
  }
  const acaoRot = prox ? (feitas ? `Continuar na etapa ${prox.numero}` : `Começar a etapa ${prox.numero}`) : 'Rever a etapa 1';
  const acaoHref = `#/mapas/${mp.id}/${prox ? prox.numero : 1}`;
  const [renda, rel] = await Promise.all([s.has('renda') ? cardRenda(mp.renda, mp.renda_rotulo) : '', F.relacionados({ guias: mp.guias, projetos: mp.projetos })]);
  return {
    titulo: mp.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/mapas', 'Mapas'), titulo: mp.titulo, objetivo: `${mp.resultado}. ${mp.linha}`,
        midia: img(mp.capa, v640(mp.capa), mp.titulo, { eager: true }),
        meta: [F.metaItem('list-checks', `${total} etapas de até 20 min`), F.metaItem('clock', mp.tempo_total)],
        acoes: `<a class="btn acao" href="${acaoHref}">${esc(acaoRot)}${ic('arrow-right')}</a>${F.botaoCopiarLink()}` })}
      <div class="indice-movel"></div>
      ${F.bloco('progresso', `<p><b>${feitas} de ${total} etapas</b>${feitas === total ? ' · mapa concluído' : ''}</p>${F.barra(feitas, total)}`)}
      ${F.bloco('passo_a_passo', `<ol class="etapas">${mp.etapas.map((e) => {
        const f = C.feito('etapa', e.id); const pr = prox && e.id === prox.id;
        return `<li class="etapa ${f ? 'feita' : ''} ${pr ? 'proxima' : ''}"><a href="#/mapas/${mp.id}/${e.numero}">
          <span class="n">${f ? ic('check') : e.numero}</span>
          <span><b>${esc(e.titulo)}</b><small>${esc(e.tempo)}${pr ? ' · próxima' : ''}</small><span class="saber">${ic('circle-check', 'p')} ${esc(e.como_saber)}</span></span>
          ${ic('chevron-right')}</a></li>`;
      }).join('')}</ol>`, 'As etapas')}
      ${s.has('demo') ? F.bloco('demo', F.demo(mp.demo)) : ''}
      ${promptHTML}
      ${F.bloco('faz_por_voce', F.trio({ faz: mp.faz_por_voce, naoFaz: mp.nao_faz, precisa: F.precisaDL(mp.precisa), testes: mp.primeiros_testes }))}
      ${s.has('no_fim') ? F.bloco('no_fim', `<ul>${mp.o_que_voce_tem_no_fim.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}
      ${s.has('boas_praticas') && mp.boas_praticas?.length ? F.bloco('boas_praticas', `<ul>${mp.boas_praticas.map((x) => `<li>${F.mdl(x)}</li>`).join('')}</ul>`) : ''}
      ${rel ? F.bloco('relacionados', rel, 'Guias e projetos deste mapa') : ''}
      ${renda ? F.bloco('renda', renda) : ''}
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}

// ---------- Página da etapa ----------
export async function etapa(mapaId, n) {
  const mp = await D.mapa(mapaId);
  const e = mp?.etapas?.find((x) => x.numero === n);
  if (!e) return null;
  C.lembrar('ultimo', { href: `#/mapas/${mp.id}/${e.numero}`, titulo: e.titulo, mapa: mp.titulo });
  const s = new Set(e.secoes);
  const fechado = F.precisaAbrir('etapa', e.id);
  const pp = e.prompt_pronto && e.passos[e.prompt_pronto.passo - 1]?.prompt;
  const mostraPP = s.has('prompt_pronto') && !!pp;
  const ant = mp.etapas.find((x) => x.numero === n - 1);
  const seg = mp.etapas.find((x) => x.numero === n + 1);
  const passos = `<ol class="passos">${e.passos.map((p, k) => `<li class="passo"><span class="passo-n">${k + 1}</span><div class="passo-txt">
      <p>${F.mdl(p.texto)}</p>${!p.prompt ? '' : mostraPP && k + 1 === e.prompt_pronto?.passo ? F.promptRef(p.prompt) : F.prompt({ texto: p.prompt })}
      ${F.comoSaber(p.como_saber)}</div></li>`).join('')}</ol>
    ${F.comoSaber(e.como_saber, 'No fim desta etapa')}
    ${F.deuCerto({ tipo: 'etapa', ref: e.id, titulo: e.titulo, comEntrega: true })}`;
  const rel = await F.relacionados(e.links);
  // a etapa só mostra imagem própria (print, vídeo ou capa dela); repetir a capa do mapa em cada etapa não diz nada
  const fonte = e.midia || e.capa;
  const midia = !fonte || fonte === mp.capa ? ''
    : /\.mp4$/.test(fonte) ? `<video src="${src(fonte)}" poster="${src(e.capa)}" controls muted playsinline preload="metadata" aria-label="${esc(e.titulo)}"></video>`
    : img(fonte, v640(fonte), e.titulo, { eager: true });
  return {
    titulo: `${e.titulo} · ${mp.titulo}`,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar(`#/mapas/${mp.id}`, `${mp.titulo} · etapa ${e.numero} de ${mp.etapas.length}`), titulo: e.titulo, objetivo: e.objetivo, midia,
        meta: [F.metaItem('clock', e.tempo), C.feito('etapa', e.id) ? F.metaItem('circle-check', 'Concluída') : ''],
        acoes: `${F.botaoAcao(e.acao, 'btn')}${pp && !fechado ? `<button class="btn" data-copiar="${esc(pp)}">${ic('copy')}Copiar o prompt</button>` : ''}${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      <div class="indice-movel"></div>
      ${s.has('demo') ? F.bloco('demo', F.demo(e.demo)) : ''}
      ${s.has('prompt_pronto') && pp && !fechado ? F.bloco('prompt_pronto', F.prompt({ texto: pp, resultado: e.prompt_pronto.resultado_esperado })) : ''}
      ${F.bloco('faz_por_voce', F.trio({ faz: e.faz_por_voce, naoFaz: e.nao_faz, precisa: F.precisaDL(e.precisa), testes: e.primeiros_testes }))}
      ${e.entenda_md ? F.recolhe('Entenda em 1 min', F.mdTexto(e.entenda_md)) : ''}
      ${F.bloco('passo_a_passo', fechado ? F.porta('etapa', e.id) : passos)}
      ${e.boas_praticas?.length ? F.bloco('boas_praticas', `<ul>${e.boas_praticas.map((x) => `<li>${F.mdl(x)}</li>`).join('')}</ul>`) : ''}
      ${s.has('entrega') && !fechado ? F.bloco('entrega', await F.formEntrega({ refTipo: 'etapa', ref: e.id, pedido: e.entrega.pedido, exemplo: e.entrega.exemplo, tipo: e.entrega.tipo })) : ''}
      ${e.para_ir_alem || rel ? F.recolhe('Para ir além', `${e.para_ir_alem ? `<p>${F.mdl(e.para_ir_alem)}</p>` : ''}${rel}`) : ''}
      <nav class="acoes" style="justify-content:space-between;margin-top:32px" aria-label="Etapas">
        ${ant ? `<a class="btn fantasma" href="#/mapas/${mp.id}/${ant.numero}">${ic('arrow-left')}Etapa ${ant.numero}</a>` : '<span></span>'}
        ${seg ? `<a class="btn fantasma" href="#/mapas/${mp.id}/${seg.numero}">Etapa ${seg.numero}${ic('arrow-right')}</a>` : `<a class="btn fantasma" href="#/mapas/${mp.id}">Voltar ao mapa</a>`}</nav>
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}
