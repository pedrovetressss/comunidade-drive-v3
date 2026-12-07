// Seu nível (ARQUITETURA 3.3 e 3.14) e o certificado de nível (Pro).
import { MARCA, logoImg } from '../marca.js?v=202612070902';
import { esc, ic, img, v640, data } from '../ui.js?v=202612070902';
import * as C from '../conta.js?v=202612070902';
import * as D from '../dados.js?v=202612070902';
import * as F from './forbia.js?v=202612070902';


export async function linhaNivel() {
  const niv = await D.niveis();
  const n = C.nivel();
  const atual = niv.niveis[n - 1];
  const prox = niv.niveis[n];
  const total = C.E.entregas.length;
  const faltam = prox ? Math.max(0, prox.entregas_acumuladas - total) : 0;
  const tipoNome = prox?.tipo_exigido && prox.tipo_exigido !== 'qualquer' ? niv.tipos_de_entrega.find((t) => t.id === prox.tipo_exigido)?.nome : null;
  const txt = !prox ? 'Você está no nível mais alto. Agora é ensinar e ajudar outras pessoas.'
    : faltam ? `faltam ${faltam} ${faltam === 1 ? 'entrega' : 'entregas'} para ${prox.nome}${tipoNome ? ` (uma delas: ${tipoNome.toLowerCase()})` : ''}`
      : tipoNome ? `falta uma entrega do tipo "${tipoNome.toLowerCase()}" para ${prox.nome}` : `a próxima entrega confirma ${prox.nome}`;
  const base = atual.entregas_acumuladas;
  const alvo = prox ? prox.entregas_acumuladas : base;
  return { niv, n, atual, prox, total, faltam, txt, feitos: Math.min(total, alvo) - base, alvoN: alvo - base };
}

// Mapa do caminho: os 5 níveis como paradas de uma trilha, com as fases do Mapa de Engenharia que abrem em cada uma.
// A pessoa aparece na trilha (o avatar) no ponto em que está, entre o nível atual e o próximo.
const PARADAS = [[120, 215], [310, 365], [500, 215], [690, 365], [880, 215]]; // viewBox 1000 × 600
// Cada trecho é uma curva de Bézier entre duas paradas: [início, controle 1, controle 2, fim]
const trecho = (k) => { const [x0, y0] = PARADAS[k], [x3, y3] = PARADAS[k + 1], m = (x0 + x3) / 2; return [[x0, y0], [m, y0], [m, y3], [x3, y3]]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const r1 = (p) => `${Math.round(p[0] * 10) / 10},${Math.round(p[1] * 10) / 10}`;
// Trilha do começo até "pos" (0 a 4: o trecho inteiro mais a fração do seguinte), cortando a curva no ponto (de Casteljau)
function trilhaD(pos = 4) {
  let d = `M${r1(PARADAS[0])}`;
  for (let k = 0; k < 4 && pos > k; k++) {
    const t = Math.min(1, pos - k);
    const [p0, p1, p2, p3] = trecho(k);
    const a = mix(p0, p1, t), b = mix(p1, p2, t), c = mix(a, b, t), fim = mix(c, mix(b, mix(p2, p3, t), t), t);
    d += ` C${r1(a)} ${r1(c)} ${r1(fim)}`;
    if (t < 1) break;
  }
  return d;
}
function pontoNaTrilha(pos) {
  const k = Math.min(3, Math.floor(pos)), t = pos - k;
  const [p0, p1, p2, p3] = trecho(k);
  const a = mix(p0, p1, t), b = mix(p1, p2, t), c = mix(p2, p3, t);
  return mix(mix(a, b, t), mix(b, c, t), t);
}
function caminho(L, eng) {
  const { niv, n } = L;
  const frac = L.prox && L.alvoN ? Math.min(1, L.feitos / L.alvoN) : 0;
  // O avatar fica no trecho entre o nível atual e o próximo, sem cobrir as capas das paradas
  const [ax, ay] = pontoNaTrilha((n - 1) + Math.min(0.7, Math.max(0.4, frac)));
  const linha = L.prox ? (n - 1) + Math.min(0.7, Math.max(0.4, frac)) : 4;
  const p = C.E.perfil || {};
  const inicial = esc(((C.visitante() ? 'V' : p.nome) || 'M').trim()[0] || 'M').toUpperCase();
  const paradas = niv.niveis.map((x, i) => {
    const est = x.n < n ? 'feito' : x.n === n ? 'atual' : 'futuro';
    const fases = eng.fases.filter((f) => f.abre_no_nivel === x.n);
    const [px, py] = PARADAS[i];
    return `<li class="parada ${est} ${py < 290 ? 'alta' : 'baixa'}" style="--x:${px / 10}%;--y:${(py / 600) * 100}%;--frac:${x.n === n ? frac * 100 : x.n < n ? 100 : 0}%">
      <div class="parada-ponto"><div class="midia">${img(v640(x.capa), null, '')}</div>${est === 'feito' ? `<span class="parada-ok">${ic('check')}</span>` : ''}
        ${est === 'atual' ? `<span class="voce-aqui" aria-hidden="true">${inicial}</span>` : ''}</div>
      <div class="parada-txt">
        ${est === 'atual' ? '<span class="etiqueta-voce">Você está aqui</span>' : ''}
        <b>${x.n} · ${esc(x.nome)}</b>
        <small class="fraco">${esc(x.frase)}</small>
        ${fases.length ? `<ul class="parada-fases">${fases.map((f) => { const ab = f.abre_no_nivel <= n;
          return `<li><a href="#/engenharia" class="${ab ? 'aberta' : ''}">${ic(ab ? 'lock-open' : 'lock', 'p')}Fase ${f.n} · ${esc(f.nome)}</a></li>`; }).join('')}</ul>` : ''}
      </div></li>`;
  }).join('');
  return `<section class="secao caminho-sec"><h2>Seu caminho</h2>
    <div class="caminho">
      <svg class="trilha" viewBox="0 0 1000 600" aria-hidden="true">
        <path class="trilha-base" d="${trilhaD()}"/>
        ${n > 1 || L.prox ? `<path class="trilha-feita" d="${trilhaD(linha)}"/>` : ''}
      </svg>
      ${L.prox ? `<span class="voce-trilha" aria-hidden="true" style="left:${ax / 10}%;top:${(ay / 600) * 100}%">${inicial}</span>` : ''}
      <ol class="paradas" aria-label="Os 5 níveis">${paradas}</ol>
    </div></section>`;
}

export async function nivel() {
  const L = await linhaNivel();
  const { niv, atual, prox } = L;
  const [eng, proxEt] = await Promise.all([D.engenharia(), F.proximaEtapa()]);
  return {
    titulo: 'Seu nível',
    html: `<section class="nivel-topo">
        <div class="midia chanfro">${img(v640(atual.capa), null, `Nível ${atual.n}: ${atual.nome}`, { eager: true })}</div>
        <div style="display:grid;gap:10px"><span class="rotulo">Nível ${atual.n} de 5${C.E.verComo ? ' · simulação do admin' : ''}</span><h1>${esc(atual.nome)}</h1>
          <p class="mudo" style="font-size:1.0625rem">${esc(atual.frase)}</p>
          <p><b>${L.total} ${L.total === 1 ? 'entrega' : 'entregas'}</b> · ${esc(L.txt)}</p>${prox ? F.barra(L.feitos, L.alvoN) : ''}
          <p class="fraco">${esc(niv.intro)}</p>
          <p>${C.pro() ? `<a href="#/certificado">${ic('award', 'p')} Ver o certificado</a>` : `<a href="#/planos">${ic('lock', 'p')} Certificado no Pro</a>`}</p></div></section>
      ${caminho(L, eng)}
      ${proxEt ? `<section class="secao card largo"><div class="midia">${img(proxEt.etapa.capa || proxEt.mapa.capa, v640(proxEt.etapa.capa || proxEt.mapa.capa), '')}</div>
        <div class="largo-corpo"><span class="rotulo">Próxima entrega sugerida</span><h2>${esc(proxEt.titulo)}</h2>
        <p class="mudo">${esc(proxEt.mapa.titulo)} · etapa ${proxEt.etapa.numero} · ${esc(proxEt.etapa.tempo)}</p><p class="fraco">${esc(proxEt.etapa.entrega?.pedido || '')}</p>
        <div class="acoes"><a class="btn acao" href="${proxEt.href}">Fazer a próxima etapa${ic('arrow-right')}</a></div></div></section>` : ''}
      `,
  };
}

export async function certificado() {
  const niv = await D.niveis();
  if (!C.pro()) {
    return { titulo: niv.certificado.titulo, html: `${F.voltarSimples('#/nivel')}<div class="card porta">${ic('award', 'g')}<h1 style="font-size:1.75rem">${esc(niv.certificado.titulo)}</h1>
      <p class="mudo">${esc(niv.certificado.texto)}</p><div class="acoes"><a class="btn acao" href="#/planos">Ver o Pro</a></div></div>` };
  }
  const n = C.nivelReal();
  const at = niv.niveis[n - 1];
  const nome = C.E.perfil?.nome || 'Membro';
  const comLink = C.E.entregas;
  return {
    titulo: niv.certificado.titulo,
    classe: 'estreito',
    html: `<div class="acoes nao-imprime" style="margin-bottom:16px">${F.voltarSimples('#/nivel')}<button class="btn" onclick="window.print()">${ic('download')}Baixar em PDF</button></div>
      <article class="card pad certificado" style="display:grid;gap:16px">
        <div>${logoImg(34)}</div>
        <span class="rotulo">${esc(niv.certificado.titulo)} · ${MARCA.nome}</span>
        <h1>${esc(nome)}</h1>
        <p style="font-size:1.125rem">Nível ${at.n} · <b>${esc(at.nome)}</b>${C.pro() && !C.admin() ? ' <span class="selo-pro">PRO</span>' : ''}</p>
        <p class="mudo">${esc(at.frase)}</p>
        <h2 style="font-size:1.125rem">${comLink.length === 1 ? 'A entrega que justifica o nível' : comLink.length ? `As ${comLink.length} entregas que justificam o nível` : 'Entregas'}</h2>
        ${comLink.length ? `<ol>${comLink.map((x) => `<li><b>${esc(x.fiz)}</b> <span class="fraco">(${data(x.criada_em)})</span>${x.link ? ` · <a href="${esc(x.link)}" target="_blank" rel="noopener">${esc(x.link)}</a>` : ''}</li>`).join('')}</ol>` : '<p class="fraco">Ainda sem entregas registradas.</p>'}
        <p class="fraco">Emitido em ${data(new Date().toISOString())}. O nível sobe com entregas registradas e conferidas pelo servidor, não por presença.</p>
      </article>`,
  };
}
