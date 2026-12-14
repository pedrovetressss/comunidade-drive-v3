// Jornada: a lista, a página da jornada (com as ilhas) e a página da missão. Dados: jornada → ilha → missão (jornadas.json).
// A Engenharia de IA é uma jornada como as outras; as missões dela que têm estudo (engenharia.json) mostram os módulos do roadmap.
import { esc, ic, img, v640, selo } from '../ui.js?v=202612140947';
import * as C from '../conta.js?v=202612140947';
import * as D from '../dados.js?v=202612140947';
import * as F from './forbia.js?v=202612140947';
import { cssDaTela } from '../ui.js?v=202612140947';
await cssDaTela(import.meta.url);

const feitasDe = (j) => D.missoesDe(j).filter((m) => C.feito('missao', m.id)).length;
const proximaDe = (j) => D.missoesDe(j).find((m) => !C.feito('missao', m.id)) || null;
const totalDe = (j) => D.missoesDe(j).length;
const hrefMissao = (j, m) => `#/jornada/${j.id}/${m.numero}`;

export async function cardNegocio(id, rotulo) {
  const m = id && await D.modeloNegocio(id);
  if (!m) return '';
  return F.salvavel(`<a class="card largo" href="#/negocios/${m.id}"><div class="midia">${img(m.capa, v640(m.capa), m.nome)}</div>
    <div class="largo-corpo"><span class="rotulo">${esc(rotulo || 'Se quiser vender isso como serviço')}</span><h3>${esc(m.nome)}</h3>
    <p class="mudo">${esc(m.linha || '')}</p><p><b>Para quem vender:</b> ${esc(m.quem_paga)}</p>${m.faixa ? `<p class="faixa">${esc(m.faixa)}</p>` : ''}
    <span class="item-pe">Ver ${ic('arrow-right', 'p')}${F.estrelas()}</span></div></a>`, { tipo: 'negocio', ref: m.id, titulo: m.nome, href: `#/negocios/${m.id}` });
}

// Ajustes 3 (1.6): quem marcou no quiz que nunca usou IA, ou já começou o Do zero, segue por ele até terminar
export function vemDoZero(js) {
  const z = js.find((x) => x.id === 'claude-do-zero');
  if (!z || feitasDe(z) === totalDe(z)) return null;
  return (C.E.perfil?.quiz_v3?.p1 || []).includes('nenhuma') || feitasDe(z) > 0 ? z : null;
}

// Ajustes 3 (Parte 2): o que vem depois de uma jornada concluída. Do zero → JARVIS → a jornada do quiz; as outras → escolher
export async function depoisDaJornada(j) {
  const { jornadas: js } = await D.jornadas();
  const meu = C.E.perfil?.trilha_recomendada;
  const alvo = j.id === 'claude-do-zero' ? js.find((x) => x.id === 'jarvis')
    : j.id === 'jarvis' && meu && meu !== 'jarvis' ? js.find((x) => x.id === meu) : null;
  const m = alvo && proximaDe(alvo);
  if (m) return { href: hrefMissao(alvo, m), rotulo: `Próxima jornada: ${alvo.titulo}`, titulo: `${alvo.titulo}, missão ${m.numero}: ${m.titulo}` };
  return { href: '#/jornada', rotulo: 'Escolher a próxima jornada', titulo: 'escolher a próxima jornada' };
}

// Certificado da Engenharia: quanto falta das ilhas do certificado
async function linhaCertificado(j) {
  const cfg = (await D.niveis()).certificado.engenharia;
  const ms = j.ilhas.filter((i) => cfg.ilhas.includes(i.id)).flatMap((i) => i.missoes);
  const k = ms.filter((m) => C.feito('missao', m.id)).length;
  return `<p class="linha-cert">${selo('Com certificado', 'selo-linha')}<span><b>Certificado:</b> ${k === ms.length ? 'pronto para emitir.' : `sai quando você concluir as ilhas 1 a 6 (${k} de ${ms.length} missões).`} <a href="#/certificado/engenharia">Ver o certificado</a></span></p>`;
}

// ---------- Lista ----------
export async function lista() {
  const { jornadas: js } = await D.jornadas();
  const meu = C.E.perfil?.trilha_recomendada && C.E.perfil.trilha_recomendada !== 'jarvis' ? C.E.perfil.trilha_recomendada : null;
  const zero = js.find((x) => x.id === 'claude-do-zero');
  const eng = js.find((x) => x.curso);
  // Ajustes 3 (Parte 2): se a pessoa já está na jornada do quiz (começou ou o quiz a mandou para a 1ª missão dela), ela é o destaque
  const minha = meu && js.find((x) => x.id === meu);
  const naMinha = minha && feitasDe(minha) < totalDe(minha)
    && (feitasDe(minha) > 0 || String(C.E.perfil?.quiz_v3?.primeiro_passo?.href || '').startsWith(`#/jornada/${meu}/`));
  // "Sua jornada": a do quiz, enquanto está em andamento; quem nunca usou IA começa pelo Do zero. O JARVIS não entra
  // aqui: ele já é o primeiro card do Início
  const destaque = vemDoZero(js) || (naMinha ? minha : null);
  const feitas = destaque ? feitasDe(destaque) : 0;
  const total = destaque ? totalDe(destaque) : 0;
  const outras = js.filter((x) => x !== destaque && !x.curso && x.id !== 'jarvis' && x.id !== 'claude-do-zero');
  const cardJornada = (x) => F.card({ href: `#/jornada/${x.id}`, capa: x.capa, capa640: v640(x.capa), titulo: x.titulo, linha: x.subtitulo,
    meta: [F.metaItem('list-checks', `${totalDe(x)} missões`)],
    pe: feitasDe(x) ? `${feitasDe(x)} de ${totalDe(x)} feitas` : 'Ver a jornada', feito: feitasDe(x) === totalDe(x), salvar: { tipo: 'jornada', ref: x.id } });
  // O Do zero aparece como atalho para quem nunca usou IA (sem empurrar quem já usa)
  const faixaZero = zero && destaque !== zero && feitasDe(zero) < totalDe(zero) ? `<a class="card faixa-zero" href="#/jornada/claude-do-zero">${ic('footprints', 'g')}
      <span><b>Nunca usou IA? Comece pelo ${esc(zero.titulo)}</b><small>${totalDe(zero)} missões.</small></span>${ic('chevron-right')}</a>` : '';
  const fe = eng && feitasDe(eng);
  const temporada = await (await import('./temporada.js?v=202612140947')).blocoTemporada();
  return {
    titulo: 'Jornada',
    html: `<header class="cab"><h1>Jornada</h1><p>Cada missão termina com o resultado pronto.</p></header>
    ${temporada}
    ${destaque ? `<section class="secao"><div class="salvavel"><div class="card largo">
      <div class="midia">${img(destaque.capa, v640(destaque.capa), destaque.titulo, { eager: true })}</div>
      <div class="largo-corpo"><span class="rotulo">${destaque.id === 'claude-do-zero' ? 'Primeiro passo' : 'Sua jornada'}</span>
        <h2>${esc(destaque.titulo)}</h2><p class="mudo">${esc(destaque.subtitulo)}</p>
        <p class="fraco">${feitas} de ${total} missões</p>${F.barra(feitas, total)}
        <div class="acoes"><a class="btn acao" href="#/jornada/${destaque.id}">${feitas ? 'Continuar' : 'Começar'}${ic('arrow-right')}</a>${F.estrelas('estrelas-largo')}</div></div></div>
        ${F.botaoSalvar({ tipo: 'jornada', ref: destaque.id, titulo: destaque.titulo, href: `#/jornada/${destaque.id}` })}</div>${faixaZero}</section>` : faixaZero ? `<section class="secao">${faixaZero}</section>` : ''}
    <section class="secao"><h2>${destaque ? 'As outras jornadas' : 'Escolha o seu objetivo'}</h2>
      <div class="grade">${outras.map(cardJornada).join('')}</div></section>
    ${eng ? `<section class="secao">${F.salvavel(`<a class="card largo" href="#/jornada/${eng.id}">
      <div class="midia">${img(eng.capa, v640(eng.capa), eng.titulo)}</div>
      <div class="largo-corpo com-carimbo">${selo('Com certificado', 'carimbo')}<h2>${esc(eng.titulo)}</h2><p class="mudo">${esc(eng.subtitulo)}</p>
      <p class="fraco">${esc(eng.linha)} ${fe ? `· ${fe} de ${totalDe(eng)} feitas` : ''}</p><span class="item-pe">Ver a jornada ${ic('arrow-right', 'p')}${F.estrelas()}</span></div></a>`, { tipo: 'jornada', ref: eng.id, titulo: eng.titulo, href: `#/jornada/${eng.id}` })}</section>` : ''}`,
  };
}

// ---------- O desenho das ilhas (parte 3.3): a pessoa aparece na ilha em que está; ilha Pro fica trancada para quem é grátis ----------
function trilha(P, ate, vertical) {
  let d = `M${P[0][0]},${P[0][1]}`;
  for (let k = 1; k <= ate; k++) {
    const [x0, y0] = P[k - 1], [x1, y1] = P[k];
    d += vertical ? ` C${x0},${(y0 + y1) / 2} ${x1},${(y0 + y1) / 2} ${x1},${y1}` : ` C${(x0 + x1) / 2},${y0} ${(x0 + x1) / 2},${y1} ${x1},${y1}`;
  }
  return d;
}
// Baú de ilha conquistada que a pessoa deixou para depois
function bauPendente(j) {
  if (C.pro()) return '';
  const i = j.ilhas.find((x) => !C.bauAberto(x.id) && x.missoes.every((m) => C.feito('missao', m.id)));
  if (!i || !(j.bau || []).some((o) => !C.liberado(o.tipo, o.ref))) return '';
  return `<button class="card bau-pendente" data-bau="${esc(i.id)}">${ic('gift', 'g')}<span><b>Seu baú está esperando</b><small>Você conquistou a ilha ${esc(i.titulo)}. Escolha o conteúdo Pro que ele libera.</small></span>${ic('chevron-right')}</button>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-bau]');
  if (b) import('./bau.js?v=202612140947').then((m) => m.mostrarBau(b.dataset.bau));
});
export function desenhoIlhas(j) {
  const N = j.ilhas.length;
  if (!N) return '';
  const est = j.ilhas.map((i) => ({ ...i, feitas: i.missoes.filter((m) => C.feito('missao', m.id)).length, ab: C.ilhaAberta(i) }));
  let atual = est.findIndex((i) => i.ab && i.feitas < i.missoes.length);
  if (atual < 0) atual = Math.max(0, est.map((i) => i.ab).lastIndexOf(true));
  return mapaIlhas(est.map((i, k) => {
    const e = k === atual ? 'atual' : i.feitas === i.missoes.length ? 'feita' : i.ab ? 'aberta' : 'trancada';
    // Ilha trancada: apagada, com cadeado e botão premium discreto (pedido do Pedro, 14/12)
    const status = e === 'feita' ? `${ic('check', 'p')}Conquistada`
      : e === 'trancada' ? '<span class="btn-premium-ilha">Pro</span><span class="sr">, trancada, conteúdo Pro</span>'
      : `${i.feitas} de ${i.missoes.length} missões`;
    const alvo = i.missoes.find((x) => !C.feito('missao', x.id)) || i.missoes[0];
    // A ilha usa a arte própria (Engenharia: a arte recortada de cada ilha); sem arte, a capa da jornada em círculo
    return { e, status, titulo: i.titulo, href: hrefMissao(j, alvo), capa: i.capa, capaRedonda: i.capa ? null : j.capa };
  }), atual, `As ilhas de ${j.titulo}`, 'Ilha', { rolavel: true });
}

// O mapa de ilhas (o mesmo da Jornada) para qualquer sequência: missões, etapas de um projeto, blocos de um negócio.
// itens: { e: 'atual'|'feita'|'aberta'|'trancada', status (html), titulo, href, capa, capaRedonda }
// rolavel: dentro de uma jornada o mapa vira caminho vertical até o final, com as ilhas aparecendo
// conforme a pessoa rola (ligarRevelacao). Só apresentação: estados, links e gamificação não mudam.
export function mapaIlhas(itens, atual, rotulo, nomeDaIlha = 'Ilha', { rolavel = false } = {}) {
  const N = itens.length;
  if (!N) return '';
  // Mais de 4 ilhas: a primeira e a última se afastam da borda, para o nome não sair cortado
  const muitas = N > 4;
  const LARGO = itens.map((_, k) => [Math.round(muitas ? 120 + 760 * k / (N - 1) : 1000 * (k + 0.5) / N), N === 1 ? 270 : k % 2 ? 375 : 175]);
  const ESTREITO = itens.map((_, k) => [k % 2 ? 252 : 108, 100 + k * 200]);
  const p = C.E.perfil || {};
  const inicial = esc(((C.visitante() ? 'V' : p.nome) || 'M').trim()[0] || 'M').toUpperCase();
  const lis = itens.map((i, k) => {
    const { e, status } = i;
    const [x, y] = LARGO[k], [mx, my] = ESTREITO[k];
    const arte = i.capa ? `<span class="ilha-img">${img(i.capa, v640(i.capa), '')}` : `<span class="ilha-img redonda">${img(i.capaRedonda, v640(i.capaRedonda), '')}`;
    return `<li class="ilha ${e} ${k % 2 ? 'baixa' : 'alta'} ${k % 2 ? 'dir' : 'esq'}"${rolavel ? ' data-revelar' : ''} style="--x:${x / 10}%;--y:${(y / 540) * 100}%;--mx:${(mx / 360) * 100}%;--my:${(my / (N * 200)) * 100}%;--ordem:${k};--atraso:${(k * 0.7) % 3}s">
      <a href="${i.href}" aria-label="${nomeDaIlha} ${k + 1}: ${esc(i.titulo)}. ${e === 'atual' ? 'Você está aqui. ' : ''}${status.replace(/<[^>]+>/g, '')}">
        ${arte}${e === 'atual' ? `<span class="voce-pino" aria-hidden="true">${inicial}</span>` : ''}${e === 'trancada' ? `<span class="ilha-cadeado">${ic('lock')}</span>` : ''}${e === 'feita' ? `<span class="ilha-ok" aria-hidden="true">${ic('check')}</span>` : ''}</span>
        <span class="ilha-txt">${e === 'atual' ? '<span class="etiqueta-voce">Você está aqui</span>' : `<small>${nomeDaIlha} ${k + 1}</small>`}
          <b>${esc(i.titulo)}</b><small class="ilha-status">${status}</small></span>
      </a></li>`;
  }).join('');
  return `<section class="secao jornada-ilhas${rolavel ? ' caminho-rolavel' : ''}">
    <div class="ilhas-3d${N === 1 ? ' uma' : ''}${muitas ? ' muitas' : ''}" style="--h:${N * 200};--n:${N}">
      <svg class="trilha larga" viewBox="0 0 1000 540" preserveAspectRatio="none" aria-hidden="true">
        ${N > 1 ? `<path class="trilha-base" d="${trilha(LARGO, N - 1)}"/>${atual ? `<path class="trilha-feita" d="${trilha(LARGO, atual)}"/>` : ''}` : ''}</svg>
      <svg class="trilha estreita" viewBox="0 0 360 ${N * 200}" preserveAspectRatio="none" aria-hidden="true">
        ${N > 1 ? `<path class="trilha-base" d="${trilha(ESTREITO, N - 1, true)}"/>${atual ? `<path class="trilha-feita" d="${trilha(ESTREITO, atual, true)}"/>` : ''}` : ''}</svg>
      <ol class="ilhas" aria-label="${esc(rotulo)}">${lis}</ol>
    </div></section>`;
}

// Revelação do caminho rolável: cada ilha aparece com Motion quando entra na tela.
// A ilha nunca depende da animação para existir: visível por padrão, e o estado
// escondido (.preparada) só entra junto da checagem que revela quem já está na tela.
// A checagem é manual (posição da arte da ilha), sem IntersectionObserver: a ilha
// é um ponto de tamanho zero no mapa e o observer com alvo zero não dispara em
// todo navegador — no Safari do iPhone nenhuma ilha aparecia. Com movimento
// reduzido, todas aparecem de uma vez.
export function ligarRevelacao(el) {
  const caminho = el.querySelector('.caminho-rolavel');
  if (!caminho) return;
  const ilhas = [...caminho.querySelectorAll('[data-revelar]')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ilhas.forEach((i) => i.classList.add('visivel'));
    return;
  }
  caminho.classList.add('preparada');
  // quem navega por teclado nunca pousa o foco numa ilha ainda invisível
  caminho.addEventListener('focusin', (e) => e.target.closest('[data-revelar]')?.classList.add('visivel'));
  let pendentes = ilhas.filter((i) => !i.classList.contains('visivel'));
  const revelarNaTela = () => {
    if (!caminho.isConnected) { // saiu da jornada: solta os listeners em vez de vazar
      removeEventListener('scroll', agendar);
      removeEventListener('resize', agendar);
      return;
    }
    const limite = innerHeight * 0.92;
    pendentes = pendentes.filter((i) => {
      const arte = i.querySelector('.ilha-img') || i;
      const r = arte.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= limite) return true;
      i.classList.add('visivel');
      return false;
    });
    if (!pendentes.length) {
      removeEventListener('scroll', agendar);
      removeEventListener('resize', agendar);
    }
  };
  let agendado = false;
  const agendar = () => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => { agendado = false; revelarNaTela(); });
  };
  addEventListener('scroll', agendar, { passive: true });
  addEventListener('resize', agendar);
  revelarNaTela();
}

// Etapas de projeto e de negócio: o que a pessoa concluiu fica neste aparelho. Não conta missão, sequência nem medalha
// (a gamificação da Jornada segue igual); serve para acender a ilha feita e pôr o "Você está aqui" na próxima.
const CHAVE_ETAPAS = 'drive-etapas';
const lerEtapas = () => { try { return JSON.parse(localStorage.getItem(CHAVE_ETAPAS) || '{}'); } catch { return {}; } };
export const etapaFeita = (grupo, n) => Boolean(lerEtapas()[grupo]?.includes(String(n)));
export function marcarEtapa(grupo, n) {
  const t = lerEtapas(); const l = new Set(t[grupo] || []); l.add(String(n)); t[grupo] = [...l];
  try { localStorage.setItem(CHAVE_ETAPAS, JSON.stringify(t)); } catch { /* sem armazenamento, só não acende */ }
}
// O mapa de uma sequência de etapas: cada etapa é uma ilha; a primeira não feita é "Você está aqui"
export function mapaEtapas(grupo, etapas, rotulo, nomeDaIlha = 'Etapa') {
  const feitas = etapas.map((x) => etapaFeita(grupo, x.n));
  let atual = feitas.indexOf(false); const todas = atual < 0; if (todas) atual = etapas.length - 1;
  return mapaIlhas(etapas.map((x, k) => {
    const e = feitas[k] && !(k === atual && !todas) ? 'feita' : k === atual ? 'atual' : 'aberta';
    return { e, titulo: x.titulo, href: x.href, capa: x.capa, capaRedonda: x.capaRedonda,
      status: e === 'feita' ? `${ic('check', 'p')}Feita` : e === 'atual' ? 'Comece aqui' : 'Abrir' };
  }), todas ? etapas.length - 1 : atual, rotulo, nomeDaIlha);
}

// ---------- Página da jornada ----------
// A lista das etapas embaixo das ilhas (o mesmo desenho da lista de missões da Jornada)
export function listaEtapas(grupo, etapas) {
  const prox = etapas.find((x) => !etapaFeita(grupo, x.n));
  return `<ol class="missoes">${etapas.map((x, k) => {
    const f = etapaFeita(grupo, x.n), pr = prox && x.n === prox.n;
    return `<li class="missao ${f ? 'feita' : ''} ${pr ? 'proxima' : ''}"><a href="${x.href}">
      <span class="n">${f ? ic('check') : k + 1}</span>
      <span><b>${esc(x.titulo)}</b>${pr ? '<small>próxima</small>' : ''}${x.saber ? `<span class="saber">${ic('circle-check', 'p')} ${esc(x.saber)}</span>` : ''}</span>
      ${ic('chevron-right')}</a></li>`;
  }).join('')}</ol>`;
}
export const proximaEtapa = (grupo, etapas) => etapas.find((x) => !etapaFeita(grupo, x.n)) || null;

// Rodapé da página de uma etapa: anterior, "Concluí esta etapa" (acende a ilha e vai para a próxima) e o mapa
export function navEtapas({ grupo, n, mapa, fechado, ant, seg }) {
  const feita = etapaFeita(grupo, n);
  return `<nav class="acoes" style="justify-content:space-between;margin-top:32px" aria-label="Etapas">
    ${ant ? `<a class="btn fantasma" href="${ant.href}">${ic('arrow-left')}${esc(ant.rotulo)}</a>` : `<a class="btn fantasma" href="${mapa}">${ic('map')}Ver as ilhas</a>`}
    ${fechado ? '' : feita ? (seg ? `<a class="btn" href="${seg.href}">${esc(seg.rotulo)}${ic('arrow-right')}</a>` : `<a class="btn" href="${mapa}">${ic('map')}Ver as ilhas</a>`)
      : `<button type="button" class="btn acao" data-etapa="${esc(grupo)}" data-etapa-n="${esc(String(n))}" data-ir="${seg ? seg.href : mapa}">${ic('check')}Concluí esta etapa</button>`}</nav>`;
}
export function ligarEtapas(el) {
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-etapa]');
    if (!b) return;
    marcarEtapa(b.dataset.etapa, b.dataset.etapaN);
    location.hash = b.dataset.ir;
  });
}

export async function pagina(id) {
  const j = await D.jornada(id);
  if (!j) return null;
  const ms = D.missoesDe(j);
  const feitas = feitasDe(j);
  const prox = proximaDe(j);
  const s = new Set(j.secoes || []);
  // Ajustes 3 (Parte 2): jornada concluída aponta a próxima; "Rever a missão 1" fica como segunda opção.
  // O depoisDaJornada baixa jornadas.json: começa junto com o resto, em vez de esperar sozinho antes.
  const depoisP = prox ? null : depoisDaJornada(j);
  const [negocio, rel, depois] = await Promise.all([j.negocio ? cardNegocio(j.negocio, j.negocio_rotulo) : '', F.relacionados({ guias: j.guias, projetos: j.projetos }), depoisP]);
  const acoesCapa = prox ? `<a class="btn acao" href="${hrefMissao(j, prox)}">${feitas ? `Continuar na missão ${prox.numero}` : 'Começar'}${ic('arrow-right')}</a>`
    : `<a class="btn acao" href="${depois.href}">${esc(depois.rotulo)}${ic('arrow-right')}</a><a class="btn fantasma" href="#/jornada/${j.id}/1">Rever a missão 1</a>`;
  const extras = [s.has('demo') ? F.bloco('demo', F.demo(j.demo)) : '',
    F.resumo({ faz: j.faz_por_voce, naoFaz: j.nao_faz, precisa: F.precisaDL(j.precisa), testes: j.primeiros_testes }),
    s.has('boas_praticas') ? F.praticas(j.boas_praticas) : '',
    rel ? F.bloco('relacionados', rel, 'Projetos e conteúdos desta jornada') : '', negocio ? F.bloco('negocio', negocio) : ''].join('');
  return {
    titulo: j.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/jornada', 'Jornada'), titulo: j.titulo, objetivo: j.subtitulo,
        meta: [j.curso ? `<span class="etiqueta">Com certificado</span>` : '', F.metaItem('list-checks', `${ms.length} missões`), feitas ? F.metaItem('circle-check', `${feitas} de ${ms.length} feitas`) : ''],
        acoes: acoesCapa })}
      ${desenhoIlhas(j)}${bauPendente(j)}
      ${j.curso ? await linhaCertificado(j) : ''}
      ${F.bloco('passo_a_passo', `<ol class="missoes">${j.ilhas.map((i) => `${i.antes ? `<li class="missao"><a href="${i.antes.href}"><span class="n">${ic('shield')}</span><span><b>${esc(i.antes.titulo)}</b></span>${ic('chevron-right')}</a></li>` : ''}<li class="ilha-cab"><b>${esc(i.titulo)}</b>${C.ilhaAberta(i) ? '' : ' <span class="selo-premium pequeno">Pro</span>'}${i.linha ? `<small>${esc(i.linha)}</small>` : ''}</li>
        ${i.missoes.map((m) => {
          const f = C.feito('missao', m.id); const pr = prox && m.id === prox.id;
          return `<li class="missao salvavel-linha ${f ? 'feita' : ''} ${pr ? 'proxima' : ''}"><a href="${hrefMissao(j, m)}">
          <span class="n">${f ? ic('check') : m.numero}</span>
          <span><b>${esc(m.titulo)}</b>${pr ? '<small>próxima</small>' : ''}<span class="saber">${ic('circle-check', 'p')} ${esc(m.conteudo?.como_saber || m.resultado)}</span>${F.estrelas()}</span>
          ${ic('chevron-right')}</a>${F.botaoSalvar({ tipo: 'missao', ref: m.id, titulo: m.titulo, href: hrefMissao(j, m) })}</li>`;
        }).join('')}`).join('')}</ol>`, 'As missões')}
      ${extras ? F.recolhe('Mais sobre esta jornada', extras) : ''}
      ${j.credito ? `<p class="fb-aviso">${esc(j.credito)}.</p>` : F.aviso()}
    </div></div>`,
    montar: (el) => ligarRevelacao(el),
  };
}

// ---------- O estudo da missão (Engenharia): os módulos do roadmap que são desta missão, cada um com o prompt do tutor;
// a 1ª missão de cada estudo (abre_estudo) mostra também o demo, o resumo e as boas práticas ----------
function promptTutor(eng, m, modulo) {
  const topicos = modulo.grupos.flatMap((g) => g.itens.map((i) => i.titulo)).join('; ');
  return eng.prompt_tutor.texto.replace('{missao}', `${m.numero} · ${m.titulo}`).replace('{modulo}', `${modulo.id} · ${modulo.titulo}`)
    .replace('{topicos}', topicos).replace('{resultado}', modulo.resultado);
}
async function estudoDa(m) {
  const eng = await D.engenharia();
  const e = eng.estudos.find((x) => x.id === m.estudo);
  if (!e) return '';
  const meus = e.modulos.filter((x) => (m.modulos || []).includes(x.id));
  const modulos = meus.map((x, k) => {
    const topicos = x.grupos.map((g) => `${g.titulo ? `<h4>${esc(g.titulo)}</h4>` : ''}<ul>${g.itens.map((i) => `<li><b>${esc(i.titulo)}:</b> ${esc(i.texto)}</li>`).join('')}</ul>`).join('');
    const pt = x.tipo === 'modulo' ? promptTutor(eng, m, x) : `Quero construir o projeto "${x.titulo}" da missão ${m.numero} (${m.titulo}). O que ele precisa ter: ${x.grupos.flatMap((g) => g.itens.map((i) => i.titulo)).join('; ')}. No fim eu preciso conseguir: ${x.resultado}. Me ajude a planejar em passos pequenos, um por vez, e espere eu terminar cada passo antes de seguir. Não escreva o projeto inteiro por mim: revise o que eu fizer e aponte o que falta.`;
    return `<li class="passo" id="m-${esc(x.id)}"><span class="passo-n">${k + 1}</span><div class="passo-txt">
      <h3>${x.tipo === 'projeto' ? `${ic('folder-check', 'p')} Projeto: ` : ''}${esc(x.titulo)}</h3>
      ${x.modelo_mental ? `<p>${esc(x.modelo_mental)}</p>` : ''}
      ${F.recolhe(`Os ${x.grupos.reduce((a, g) => a + g.itens.length, 0)} tópicos`, topicos)}
      ${x.tente ? `<p><b>Tente:</b> ${esc(x.tente)}</p>` : ''}
      <div class="acoes"><button class="btn pequeno" data-copiar="${esc(pt)}">${ic('copy')}Copiar o prompt do tutor</button></div>
      ${F.comoSaber(x.como_saber)}</div></li>`;
  }).join('');
  const peso = (k) => `<div><dt>${esc(eng.peso_legenda[k])}</dt><dd><b>${e.peso[k].nota}/10</b> · ${esc(e.peso[k].porque)}</dd></div>`;
  return `${m.abre_estudo ? `${F.bloco('demo', F.demo(e.demo))}
    ${F.resumo({ faz: e.faz_por_voce, naoFaz: e.nao_faz, precisa: F.precisaDL(e.precisa), testes: e.primeiros_testes })}` : ''}
    ${F.bloco('estudo', `<p class="mudo">${esc(e.resumo)}</p><ol class="passos">${modulos}</ol>
      ${F.recolhe('Quanto pesa', `<dl class="precisa">${peso('entrevista')}${peso('trabalho')}<div><dt>Antes</dt><dd>${esc(e.pre)}</dd></div></dl>`)}`, `O estudo: ${meus.length} ${meus.length === 1 ? 'módulo' : 'módulos'}`)}
    ${m.abre_estudo ? F.praticas(e.boas_praticas) : ''}`;
}

// ---------- Página da missão ----------
export async function missao(id, n) {
  const j = await D.jornada(id);
  const ms = j ? D.missoesDe(j) : [];
  const m = ms.find((x) => x.numero === n);
  if (!m) return null;
  const ilha = D.ilhaDe(j, m);
  C.lembrar('ultimo', { href: hrefMissao(j, m), titulo: m.titulo, de: j.titulo });
  const fechado = await F.abrirDireto('missao', m.id, { pro: !C.ilhaAberta(ilha) });
  const c = m.conteudo || {};
  const ant = ms.find((x) => x.numero === n - 1);
  const seg = ms.find((x) => x.numero === n + 1);
  const comoSaber = c.como_saber || m.resultado;
  // O estudo baixa engenharia.json (303 KB) e o "depois" baixa jornadas.json: os dois começam agora, juntos,
  // em vez de um esperar o outro no fim. Antes, o estudo só começava depois que os passos já estavam prontos.
  const estudoP = m.estudo && !fechado ? estudoDa(m) : Promise.resolve('');
  const depoisP = seg ? null : depoisDaJornada(j);
  const passos = `<ol class="passos">${(c.passos || []).map((p, k) => `<li class="passo"><span class="passo-n">${k + 1}</span><div class="passo-txt">
      <p>${F.mdl(p.texto)}</p>${p.comando ? F.cmd(p.comando) : ''}${p.prompt ? F.prompt({ texto: p.prompt, rotulo: p.rotulo }) : ''}
      ${F.comoSaber(p.como_saber)}</div></li>`).join('')}</ol>
    ${F.comoSaber(comoSaber, 'No fim desta missão')}
    ${F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: seg ? { href: hrefMissao(j, seg), rotulo: `Próxima missão: ${seg.numero}`, titulo: `missão ${seg.numero}, ${seg.titulo}` } : await depoisP })}`;
  const estudo = await estudoP;
  return {
    titulo: `${m.titulo} · ${j.titulo}`,
    html: `<div class="pagina"><div class="pagina-corpo">${F.avisoLimite(fechado)}
      ${F.capa({ voltarHTML: F.voltar(`#/jornada/${j.id}`, `${j.titulo} · missão ${m.numero} de ${ms.length}`), titulo: m.titulo, objetivo: m.resultado,
        meta: [F.metaItem('map', ilha.titulo), C.feito('missao', m.id) ? F.metaItem('circle-check', 'Concluída') : ''],
        acoes: `${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      <div class="indice-movel"></div>
      ${estudo}
      ${F.bloco('passo_a_passo', fechado ? F.porta(fechado) : passos, estudo && !(c.passos || []).length ? 'Fechar a missão' : undefined)}
      ${j.credito ? `<p class="fb-aviso">${esc(j.credito)}.</p>` : F.aviso()}
      <nav class="acoes" style="justify-content:space-between;margin-top:32px" aria-label="Missões">
        ${ant ? `<a class="btn fantasma" href="${hrefMissao(j, ant)}">${ic('arrow-left')}Missão ${ant.numero}</a>` : '<span></span>'}
        ${!fechado ? '' : seg ? `<a class="btn fantasma" href="${hrefMissao(j, seg)}">Missão ${seg.numero}${ic('arrow-right')}</a>` : `<a class="btn fantasma" href="#/jornada/${j.id}">Voltar à jornada</a>`}</nav>
    </div>${F.indice()}</div>`,
    montar: (el) => F.montarIndice(el),
  };
}
