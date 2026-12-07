// Seu nível (ARQUITETURA 3.3 e 3.14) e o certificado de nível (Pro).
import { MARCA, logoImg } from '../marca.js?v=202612070603';
import { esc, ic, img, v640, data } from '../ui.js?v=202612070603';
import * as C from '../conta.js?v=202612070603';
import * as D from '../dados.js?v=202612070603';
import { provaDe } from '../dados.js?v=202612070603';
import * as F from './forbia.js?v=202612070603';

const TIPOS = { qualquer: 'Entrega', roda_sozinho: 'Roda sozinho', outra_pessoa_usa: 'Outra pessoa usa', ensinar: 'Ensinou alguém' };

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

export async function nivel() {
  const L = await linhaNivel();
  const { niv, atual, prox } = L;
  const [eng, proxEt] = await Promise.all([D.engenharia(), F.proximaEtapa()]);
  const fasesProx = prox ? eng.fases.filter((f) => f.abre_no_nivel === prox.n) : [];
  const portfolio = C.E.entregas.length ? `<ul style="list-style:none;padding:0;display:grid;gap:10px">${C.E.entregas.map((x) => `<li class="card pad" style="display:grid;gap:4px">
      <span class="rotulo">${esc(TIPOS[x.tipo] || 'Entrega')} · ${data(x.criada_em)}${x.migrada ? ' · veio da versão anterior' : ''}</span>
      <b>${esc(x.fiz)}</b><span class="fraco">IA: ${esc(x.ia_fez)} · Conferi: ${esc(x.conferi)}</span>
      <span class="acoes">${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">${ic('external-link', 'p')} Abrir o link</a>` : ''}${x.print_path ? `<button class="btn pequeno fantasma" data-print="${esc(x.print_path)}">${ic('image')}Ver o print</button>` : ''}</span></li>`).join('')}</ul>`
    : `<div class="card vazio">${ic('folder-check', 'g')}<p>${esc(niv.portfolio.vazio)}</p><a class="btn" href="#/mapas/comece-aqui/1">${esc(niv.portfolio.acao_vazio)}</a></div>`;
  return {
    titulo: 'Seu nível',
    html: `<section class="nivel-topo">
        <div class="midia chanfro">${img(atual.capa, null, `Nível ${atual.n}: ${atual.nome}`, { eager: true, sizes: '280px' })}</div>
        <div style="display:grid;gap:10px"><span class="rotulo">Nível ${atual.n} de 5${C.E.verComo ? ' · simulação do admin' : ''}</span><h1>${esc(atual.nome)}</h1>
          <p class="mudo" style="font-size:1.0625rem">${esc(atual.frase)}</p>
          <p><b>${L.total} ${L.total === 1 ? 'entrega' : 'entregas'}</b> · ${esc(L.txt)}</p>${prox ? F.barra(L.feitos, L.alvoN) : ''}
          <p class="fraco">${esc(niv.intro)}</p></div></section>
      ${proxEt ? `<section class="secao card largo"><div class="midia">${img(proxEt.etapa.capa || proxEt.mapa.capa, v640(proxEt.etapa.capa || proxEt.mapa.capa), '')}</div>
        <div class="largo-corpo"><span class="rotulo">Próxima entrega sugerida</span><h2>${esc(proxEt.titulo)}</h2>
        <p class="mudo">${esc(proxEt.mapa.titulo)} · etapa ${proxEt.etapa.numero} · ${esc(proxEt.etapa.tempo)}</p><p class="fraco">${esc(proxEt.etapa.entrega?.pedido || '')}</p>
        <div class="acoes"><a class="btn acao" href="${proxEt.href}">Fazer a próxima etapa${ic('arrow-right')}</a></div></div></section>` : ''}
      ${prox ? `<section class="secao"><h2>O que vale para chegar a ${esc(prox.nome)}</h2>
        <p class="mudo">${esc(prox.frase)}${prox.tipo_exigido && prox.tipo_exigido !== 'qualquer' ? ` Pelo menos uma entrega precisa ser: <b>${esc(niv.tipos_de_entrega.find((t) => t.id === prox.tipo_exigido)?.nome || '')}</b>.` : ''}</p>
        ${prox.exemplos?.length ? `<ul>${prox.exemplos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</section>` : ''}
      ${prox ? `<section class="secao"><h2>O que abre em ${esc(prox.nome)}</h2>
        ${prox.abre?.length ? `<p class="mudo">${prox.abre.map(esc).join(' · ')}</p>` : ''}
        <div style="display:grid;gap:12px;margin-top:12px">${fasesProx.map((f) => `<a class="card fase-trancada" href="#/engenharia">
          <div class="midia" style="position:relative">${img(f.capa, v640(f.capa), '')}<span class="cadeado">${ic('lock')}</span></div>
          <div style="display:grid;gap:4px"><span class="rotulo">Mapa de Engenharia de IA · fase ${f.n}</span><h3>${esc(f.nome)}</h3><p class="mudo">${esc(f.por_que)}</p></div></a>`).join('')}</div></section>` : ''}
      <section class="secao"><div class="secao-cab"><h2>${esc(niv.portfolio.titulo)}</h2>${C.pro() ? `<a href="#/certificado">${ic('award', 'p')} Ver o certificado</a>` : `<a href="#/planos">${ic('lock', 'p')} Certificado no Pro</a>`}</div>
        ${portfolio}
        ${F.recolhe('Registrar uma entrega fora das etapas', await F.formEntrega({ refTipo: 'livre', ref: '', pedido: 'Fez algo com IA fora dos mapas? Registre aqui: conta para o seu nível do mesmo jeito.' }))}</section>
      <section class="secao">
        ${F.recolhe('A escada dos 5 níveis', `<div class="escada">${niv.niveis.map((x) => `<div class="card degrau ${x.n === atual.n ? 'atual' : ''} ${x.n > atual.n + 1 ? 'longe' : ''}">
          <div class="midia">${img(x.capa, null, '', { sizes: '200px' })}</div><b>${x.n} · ${esc(x.nome)}</b><small class="fraco">${esc(x.frase)}</small>
          <small><b>Prova:</b> ${esc(provaDe(niv, x))}</small><small class="fraco">${x.entregas_acumuladas ? `${x.entregas_acumuladas} entregas no total` : 'Onde todo mundo começa'}</small></div>`).join('')}</div>`)}
        ${F.recolhe(niv.de_onde_vem.titulo, `<p>${esc(niv.de_onde_vem.texto)}</p>`)}</section>`,
    montar: (el) => el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-print]');
      if (!b) return;
      const u = await C.linkDoPrint(b.dataset.print);
      if (u) window.open(u, '_blank', 'noopener');
    }),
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
