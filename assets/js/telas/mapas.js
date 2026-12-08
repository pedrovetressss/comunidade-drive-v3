// Mapas: a lista, a página do mapa e a página da etapa (ARQUITETURA 3.7 e 3.14; layout da C-COPY).
import { esc, ic, img, v640, src, selo } from '../ui.js?v=202612072334';
import * as C from '../conta.js?v=202612072334';
import * as D from '../dados.js?v=202612072334';
import * as F from './forbia.js?v=202612072334';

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
  return F.salvavel(`<a class="card largo" href="#/renda/${m.id}"><div class="midia">${img(m.capa, v640(m.capa), m.nome)}</div>
    <div class="largo-corpo"><span class="rotulo">${esc(rotulo || 'Se quiser vender isso como serviço')}</span><h3>${esc(m.nome)}</h3>
    <p class="mudo">${esc(m.linha || '')}</p><p><b>Quem paga:</b> ${esc(m.quem_paga)}</p>${m.faixa ? `<p class="faixa">${esc(m.faixa)}</p>` : ''}
    <span class="item-pe">Ver ${ic('arrow-right', 'p')}${F.estrelas()}</span></div></a>`, { tipo: 'renda', ref: m.id, titulo: m.nome, href: `#/renda/${m.id}` });
}

// Ajustes 3 (1.6): quem marcou no quiz que nunca usou IA, ou já começou o Do zero, segue por ele até terminar
export function vemDoZero(m) {
  const z = m.mapas.find((x) => x.id === 'do-zero');
  if (!z || feitasDo(z) === z.etapas.length) return null;
  return (C.E.perfil?.quiz_v3?.p1 || []).includes('nenhuma') || feitasDo(z) > 0 ? z : null;
}

// Ajustes 3 (Parte 2): o que vem depois de um mapa concluído. Do zero → Comece aqui → o mapa do quiz; os outros → escolher em Mapas
export async function depoisDoMapa(mp) {
  const m = await D.mapas();
  const meu = C.E.perfil?.trilha_recomendada;
  const alvo = mp.id === 'do-zero' ? m.mapas.find((x) => x.id === 'comece-aqui')
    : mp.id === 'comece-aqui' && meu && meu !== 'comece-aqui' ? m.mapas.find((x) => x.id === meu) : null;
  if (alvo?.curso) return { href: '#/engenharia', rotulo: `Próximo: ${alvo.titulo}`, titulo: alvo.titulo };
  if (alvo?.etapas?.length && feitasDo(alvo) < alvo.etapas.length) {
    const e = proximaDo(alvo);
    return { href: `#/mapas/${alvo.id}/${e.numero}`, rotulo: `Próximo mapa: ${alvo.titulo}`, titulo: `${alvo.titulo}, etapa ${e.numero}: ${e.titulo}` };
  }
  return { href: '#/mapas', rotulo: 'Escolher o próximo mapa', titulo: 'escolher o próximo mapa em Mapas' };
}

// ---------- Lista ----------
export async function lista() {
  const m = await D.mapas();
  const meu = C.E.perfil?.trilha_recomendada && C.E.perfil.trilha_recomendada !== 'comece-aqui' ? C.E.perfil.trilha_recomendada : null;
  const comece = m.mapas.find((x) => x.id === 'comece-aqui');
  const zero = m.mapas.find((x) => x.id === 'do-zero');
  // Ajustes 3 (Parte 2): se a pessoa já está no mapa do quiz (começou ou o quiz a mandou para a 1ª etapa dele), ele é o destaque
  const meuMapa = meu && m.mapas.find((x) => x.id === meu && !x.curso);
  const noMeu = meuMapa && feitasDo(meuMapa) < meuMapa.etapas.length
    && (feitasDo(meuMapa) > 0 || String(C.E.perfil?.quiz_v3?.primeiro_passo?.href || '').startsWith(`#/mapas/${meu}/`));
  // "Seu mapa": o do quiz; enquanto o Comece aqui não acabou, ele vem antes; quem nunca usou IA começa pelo Do zero
  const destaque = vemDoZero(m) || (noMeu ? meuMapa : null) || (feitasDo(comece) < comece.etapas.length || !meu ? comece : m.mapas.find((x) => x.id === meu));
  const primeiro = destaque.id === 'comece-aqui' || destaque.id === 'do-zero';
  const eng = m.mapas.find((x) => x.curso);
  const pe = await progressoEngenharia();
  const ehEng = destaque?.curso;
  const prox = !ehEng && proximaDo(destaque);
  const feitas = ehEng ? pe.feitas : feitasDo(destaque);
  const total = ehEng ? pe.total : destaque.etapas.length;
  const outros = m.mapas.filter((x) => x !== destaque && !x.curso && x.id !== 'comece-aqui' && x.id !== 'do-zero');
  const cardMapa = (x) => F.card({ href: `#/mapas/${x.id}`, capa: x.capa, capa640: v640(x.capa), titulo: x.titulo, linha: x.resultado,
    meta: [F.metaItem('list-checks', `${x.etapas.length} etapas`), F.metaItem('clock', x.tempo_total)],
    pe: feitasDo(x) ? `${feitasDo(x)} de ${x.etapas.length} feitas` : 'Ver o mapa', feito: feitasDo(x) === x.etapas.length, salvar: { tipo: 'mapa', ref: x.id } });
  // O Do zero aparece como atalho para quem nunca usou IA (sem empurrar quem já usa)
  const faixaZero = zero && destaque !== zero && feitasDo(zero) < zero.etapas.length ? `<a class="card faixa-zero" href="#/mapas/do-zero">${ic('footprints', 'g')}
      <span><b>Nunca usou IA? Comece pelo Do zero</b><small>${zero.etapas.length} etapas de até 15 minutos: conta, instalação, terminal, pastas e configuração.</small></span>${ic('chevron-right')}</a>` : '';
  return {
    titulo: 'Mapas',
    html: `<header class="cab"><h1>${esc(m.titulo)}</h1><p>${esc(m.linha)}</p></header>
    <section class="secao"><div class="salvavel"><div class="card largo">
      <div class="midia">${img(destaque.capa, v640(destaque.capa), destaque.titulo, { eager: true })}</div>
      <div class="largo-corpo"><span class="rotulo">${primeiro ? 'Primeiro passo' : 'Seu mapa'}</span>
        <h2>${esc(destaque.titulo)}</h2><p class="mudo">${esc(destaque.resultado)}</p>
        <p class="fraco">${feitas} de ${total} etapas</p>${F.barra(feitas, total)}
        <div class="acoes"><a class="btn acao" href="${ehEng ? '#/engenharia' : prox ? `#/mapas/${destaque.id}/${prox.numero}` : `#/mapas/${destaque.id}`}">${feitas ? 'Continuar' : 'Começar'}${ic('arrow-right')}</a>
        <a class="btn fantasma" href="#/mapas/${destaque.id}">Ver o mapa</a>${F.estrelas('estrelas-largo')}</div></div></div>
        ${F.botaoSalvar({ tipo: 'mapa', ref: destaque.id, titulo: destaque.titulo, href: `#/mapas/${destaque.id}` })}</div>${faixaZero}</section>
    <section class="secao"><h2>${primeiro ? 'Depois, escolha o seu objetivo' : 'Os outros mapas'}</h2>
      <div class="grade">${(destaque.id === 'comece-aqui' ? outros : [comece, ...outros]).map(cardMapa).join('')}</div></section>
    <section class="secao">${F.salvavel(`<a class="card largo" href="#/engenharia">
      <div class="midia">${img(eng.capa, v640(eng.capa), eng.titulo)}</div>
      <div class="largo-corpo com-carimbo">${selo('Certificado · Curso completo', 'carimbo')}<span class="etiqueta">${esc(eng.selo)} · com certificado</span><h2>${esc(eng.titulo)}</h2><p class="mudo">${esc(eng.resultado)}</p>
      <p class="fraco">${esc(eng.linha)} ${pe.feitas ? `· ${pe.feitas} de ${pe.total} feitas` : ''}</p><span class="item-pe">Ver o mapa ${ic('arrow-right', 'p')}${F.estrelas()}</span></div></a>`, { tipo: 'engenharia', ref: 'engenharia-de-ia', titulo: eng.titulo, href: '#/engenharia' })}</section>`,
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
    if (p) promptHTML = F.bloco('prompt_pronto', `${F.prompt({ grande: true, texto: p, resultado: mp.prompt_pronto.resultado_esperado })}
      <p class="fraco">É o prompt principal da <a href="#/mapas/${mp.id}/${alvo.etapa.numero}">etapa ${alvo.etapa.numero}: ${esc(alvo.etapa.titulo)}</a>.</p>`);
  }
  // Ajustes 3 (Parte 2): mapa concluído aponta o próximo mapa; "Rever a etapa 1" fica como segunda opção
  const depois = prox ? null : await depoisDoMapa(mp);
  const acoesCapa = prox ? `<a class="btn acao" href="#/mapas/${mp.id}/${prox.numero}">${feitas ? `Continuar na etapa ${prox.numero}` : 'Começar'}${ic('arrow-right')}</a>`
    : `<a class="btn acao" href="${depois.href}">${esc(depois.rotulo)}${ic('arrow-right')}</a><a class="btn fantasma" href="#/mapas/${mp.id}/1">Rever a etapa 1</a>`;
  const [renda, rel] = await Promise.all([s.has('renda') ? cardRenda(mp.renda, mp.renda_rotulo) : '', F.relacionados({ guias: mp.guias, projetos: mp.projetos })]);
  // Pedido do Pedro: o mapa é uma tela só (o que você tem no fim, o tempo, o botão e a lista); clicar na etapa abre o conteúdo
  const extras = [s.has('demo') ? F.bloco('demo', F.demo(mp.demo)) : '', promptHTML,
    F.resumo({ faz: mp.faz_por_voce, naoFaz: mp.nao_faz, precisa: F.precisaDL(mp.precisa), testes: mp.primeiros_testes }),
    s.has('no_fim') ? F.bloco('no_fim', `<ul>${mp.o_que_voce_tem_no_fim.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : '',
    s.has('boas_praticas') ? F.praticas(mp.boas_praticas) : '',
    rel ? F.bloco('relacionados', rel, 'Guias e projetos deste mapa') : '', renda ? F.bloco('renda', renda) : '',
    await F.bonusDe('mapa', mp.id), await F.dicaDe('mapa', mp.id)].join('');
  return {
    titulo: mp.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/mapas', 'Mapas'), titulo: mp.titulo, objetivo: `No fim: ${mp.resultado.charAt(0).toLowerCase()}${mp.resultado.slice(1).replace(/\.$/, '')}.`,
        meta: [F.metaItem('list-checks', `${total} etapas`), F.metaItem('clock', `${tempoTotal(mp)} no total`), feitas ? F.metaItem('circle-check', `${feitas} de ${total} feitas`) : ''],
        acoes: acoesCapa })}
      ${F.bloco('passo_a_passo', `<ol class="etapas">${mp.etapas.map((e) => {
        const f = C.feito('etapa', e.id); const pr = prox && e.id === prox.id;
        return `<li class="etapa salvavel-linha ${f ? 'feita' : ''} ${pr ? 'proxima' : ''}"><a href="#/mapas/${mp.id}/${e.numero}">
          <span class="n">${f ? ic('check') : e.numero}</span>
          <span><b>${esc(e.titulo)}</b><small>${esc(e.tempo)}${pr ? ' · próxima' : ''}</small><span class="saber">${ic('circle-check', 'p')} ${esc(e.como_saber)}</span>${F.estrelas()}</span>
          ${ic('chevron-right')}</a>${F.botaoSalvar({ tipo: 'etapa', ref: e.id, titulo: e.titulo, href: `#/mapas/${mp.id}/${e.numero}` })}</li>`;
      }).join('')}</ol>`, 'As etapas')}
      ${extras ? F.recolhe('Mais sobre este mapa', extras) : ''}
      ${F.aviso()}
    </div></div>`,
  };
}

// Tempo total do mapa: soma dos minutos das etapas ("20 min" → 20)
function tempoTotal(mp) {
  const min = mp.etapas.reduce((a, e) => a + (parseInt(e.tempo, 10) || 0), 0);
  const h = Math.floor(min / 60); const r = min % 60;
  return h ? `cerca de ${h} h${r ? ` ${r} min` : ''}` : `${min} min`;
}

// ---------- Página da etapa ----------
export async function etapa(mapaId, n) {
  const mp = await D.mapa(mapaId);
  const e = mp?.etapas?.find((x) => x.numero === n);
  if (!e) return null;
  C.lembrar('ultimo', { href: `#/mapas/${mp.id}/${e.numero}`, titulo: e.titulo, mapa: mp.titulo });
  const s = new Set(e.secoes);
  const fechado = await F.abrirDireto('etapa', e.id);
  const pp = e.prompt_pronto && e.passos[e.prompt_pronto.passo - 1]?.prompt;
  const mostraPP = s.has('prompt_pronto') && !!pp;
  const ant = mp.etapas.find((x) => x.numero === n - 1);
  const seg = mp.etapas.find((x) => x.numero === n + 1);
  const passos = `<ol class="passos">${e.passos.map((p, k) => `<li class="passo"><span class="passo-n">${k + 1}</span><div class="passo-txt">
      <p>${F.mdl(p.texto)}</p>${p.comando ? F.cmd(p.comando) : ''}${!p.prompt ? '' : mostraPP && k + 1 === e.prompt_pronto?.passo ? F.promptRef(p.prompt) : F.prompt({ texto: p.prompt })}
      ${F.comoSaber(p.como_saber)}</div></li>`).join('')}</ol>
    ${F.comoSaber(e.como_saber, 'No fim desta etapa')}
    ${F.deuCerto({ tipo: 'etapa', ref: e.id, titulo: e.titulo, proxima: seg ? { href: `#/mapas/${mp.id}/${seg.numero}`, rotulo: `Próxima etapa: ${seg.numero}`, titulo: `etapa ${seg.numero}, ${seg.titulo}` } : await depoisDoMapa(mp) })}`;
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
        acoes: `${F.botaoAcao(e.acao, 'btn')}${pp && !fechado ? `<button class="btn" data-copiar="${esc(pp)}">${ic('copy')}Copiar</button>` : ''}${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      <div class="indice-movel"></div>
      ${s.has('demo') ? F.bloco('demo', F.demo(e.demo)) : ''}
      ${s.has('prompt_pronto') && pp && !fechado ? F.bloco('prompt_pronto', F.prompt({ grande: true, texto: pp, resultado: e.prompt_pronto.resultado_esperado })) : ''}
      ${F.resumo({ faz: e.faz_por_voce, naoFaz: e.nao_faz, precisa: F.precisaDL(e.precisa), testes: e.primeiros_testes })}
      ${e.entenda_md ? F.recolhe('Entenda em 1 min', F.mdTexto(e.entenda_md)) : ''}
      ${F.bloco('passo_a_passo', fechado ? F.porta('etapa', e.id) : passos)}
      ${F.praticas(e.boas_praticas)}
      ${await F.dicaDe('etapa', e.id)}
      ${e.para_ir_alem || rel ? F.bloco('depois', `${e.para_ir_alem ? `<p class="mudo">${F.mdl(e.para_ir_alem)}</p>` : ''}${rel}`) : ''}
      ${F.aviso()}
      <nav class="acoes" style="justify-content:space-between;margin-top:32px" aria-label="Etapas">
        ${ant ? `<a class="btn fantasma" href="#/mapas/${mp.id}/${ant.numero}">${ic('arrow-left')}Etapa ${ant.numero}</a>` : '<span></span>'}
        ${!fechado ? '' : seg ? `<a class="btn fantasma" href="#/mapas/${mp.id}/${seg.numero}">Etapa ${seg.numero}${ic('arrow-right')}</a>` : `<a class="btn fantasma" href="#/mapas/${mp.id}">Voltar ao mapa</a>`}</nav>
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}
