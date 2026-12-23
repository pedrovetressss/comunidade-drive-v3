// Season (a aba Jornada, com o mapa de todas as ilhas), a página da jornada (com as ilhas dela) e a página da missão. Dados: jornada → ilha → missão (jornadas.json).
// A Engenharia de IA é uma jornada como as outras; as missões dela que têm estudo (engenharia.json) mostram os módulos do roadmap.
import { esc, enderecoSeguro, ic, img, v640, selo } from '../ui.js?v=202612232300';
import * as C from '../conta.js?v=202612232300';
import * as D from '../dados.js?v=202612232300';
import * as F from './forbia.js?v=202612232300';
import { cssDaTela } from '../ui.js?v=202612232300';
await cssDaTela(import.meta.url);
import { ARTES_ETAPAS } from '../etapas-artes.js?v=202612232300';
import { fluxoHTML, montarFluxo } from './aula-visual.js?v=202612232300';
import { ehGrupo2, fluxoGrupo2HTML, montarGrupo2 } from './grupo2.js?v=202612232300';
import { ehGrupo3, fluxoGrupo3HTML, montarGrupo3 } from './grupo3.js?v=202612232300';
import { ehGrupo5, fluxoGrupo5HTML, montarGrupo5 } from './grupo5.js?v=202612232300';
import { ehClaudeJornada, fluxoClaudeHTML, montarClaude } from './claude-jornada.js?v=202612232300';
import { carregarJornadasNovas, fluxoJornadaNovaHTML, montarJornadaNova } from './jornadas-novas.js?v=202612232300';
import { ehGrupo7, faixaGrupo7HTML, fluxoGrupo7HTML, montarGrupo7 } from './grupo7.js?v=202612232300';
import { NIVEIS_DO_MAPA, blocosDoMapa, ordemDoMapa, intencaoDoQuiz, candidatosDepois } from './jornada-mapa.js?v=202612232300';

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

// O que vem depois de uma jornada concluída segue o tronco do mapa (17/12):
// claude-do-zero → jarvis → openbot → a jornada do quiz/ramo → escolher no mapa.
// Candidato já concluído é pulado; jornada fora do tronco volta para escolher.
export async function depoisDaJornada(j) {
  const { jornadas: js } = await D.jornadas();
  for (const id of candidatosDepois(j.id, C.E.perfil)) {
    const alvo = js.find((x) => x.id === id);
    const m = alvo && proximaDe(alvo);
    if (m) return { href: hrefMissao(alvo, m), rotulo: `Próxima jornada: ${alvo.titulo}`, titulo: `${alvo.titulo}, etapa ${m.numero}: ${m.titulo}` };
  }
  return { href: '#/jornada', rotulo: 'Escolher a próxima jornada', titulo: 'escolher a próxima jornada' };
}

// Certificado da Engenharia: quanto falta das ilhas do certificado
async function linhaCertificado(j) {
  const cfg = (await D.niveis()).certificado.engenharia;
  const ms = j.ilhas.filter((i) => cfg.ilhas.includes(i.id)).flatMap((i) => i.missoes);
  const k = ms.filter((m) => C.feito('missao', m.id)).length;
  return `<p class="linha-cert">${selo('Com certificado', 'selo-linha')}<span><b>Certificado:</b> ${k === ms.length ? 'pronto para emitir.' : 'sai quando você concluir as ilhas do certificado.'} <a href="#/certificado/engenharia">Ver o certificado</a></span></p>`;
}

// ---------- Jornada: o mapa com todas as ilhas ----------
// Mapa de execução aprovado (17/12): caminho único contínuo, tronco Jarvis em
// 5 níveis e a ramificação da intenção do quiz entrando no ponto certo
// (jornada-mapa.js). A ordem é só apresentação personalizada: desbloqueio, XP,
// baú, certificado, ids e progresso seguem exatamente como sempre, e as 13
// jornadas aparecem uma vez só, nenhuma some.
// A jornada da pessoa (quiz ou Do zero), para o card dela ganhar o rótulo em Negócios.
// "Sua jornada": a do quiz, enquanto está em andamento; quem nunca usou IA começa pelo Do zero.
// O JARVIS não entra: ele já é o primeiro card do Início.
export function jornadaDestaque(js) {
  const meu = C.E.perfil?.trilha_recomendada && C.E.perfil.trilha_recomendada !== 'jarvis' ? C.E.perfil.trilha_recomendada : null;
  const minha = meu && js.find((x) => x.id === meu);
  const naMinha = minha && feitasDe(minha) < totalDe(minha)
    && (feitasDe(minha) > 0 || String(C.E.perfil?.quiz_v3?.primeiro_passo?.href || '').startsWith(`#/jornada/${meu}/`));
  return vemDoZero(js) || (naMinha ? minha : null);
}
export async function lista() {
  const { jornadas: js } = await D.jornadas();
  const eng = js.find((x) => x.curso);
  const certificado = eng ? await linhaCertificado(eng).catch((erro) => { console.warn('Não deu para montar a linha do certificado.', erro); return ''; }) : '';
  const intencao = intencaoDoQuiz(C.E.perfil);
  const blocos = blocosDoMapa(intencao);
  const porId = new Map(js.map((j) => [j.id, j]));
  // Jornada que ainda não entrou na estrutura aparece no nível 4, em vez de sumir
  const conhecidas = new Set(ordemDoMapa(intencao));
  const extras = js.filter((j) => !conhecidas.has(j.id)).map((j) => j.id);
  if (extras.length) blocos.find((b) => b.nivel === 4).jornadas.push(...extras);
  const ordenadas = blocos.flatMap((b) => b.jornadas.map((id) => porId.get(id)).filter(Boolean));
  const destaque = jornadaDestaque(js);
  // Caminho único contínuo: todas as etapas-ilhas em sequência, nível, jornada
  // e fase como marcos no caminho, sem blocos nem cards.
  const emAndamento = ordenadas.find((j) => feitasDe(j) > 0 && feitasDe(j) < totalDe(j));
  const jornadaAtual = destaque || emAndamento || ordenadas[0];
  const etapaAtual = jornadaAtual && D.missoesDe(jornadaAtual).find((m) => !C.feito('missao', m.id) && C.ilhaAberta(D.ilhaDe(jornadaAtual, m)));
  const itens = [];
  let primeiraJornada = true;
  blocos.forEach((bloco) => {
    const nivel = bloco.nivel && NIVEIS_DO_MAPA.find((n) => n.n === bloco.nivel);
    let marcoDoNivel = nivel && { classe: 'marco-nivel', altura: 116,
      html: `<span class="season-grupo-n" aria-hidden="true">${nivel.n}</span><h2>Nível ${esc(nivel.nome)}</h2>` };
    bloco.jornadas.forEach((id) => {
      const j = porId.get(id);
      if (!j) return;
      j.ilhas.forEach((fase, fi) => {
        const aberta = C.ilhaAberta(fase);
        fase.missoes.forEach((m, mi) => {
          const feita = C.feito('missao', m.id);
          const atual = etapaAtual && m.id === etapaAtual.id;
          const e = feita ? 'feita' : !aberta ? 'trancada' : atual ? 'atual' : 'aberta';
          const marcosAntes = [];
          if (marcoDoNivel && fi === 0 && mi === 0) { marcosAntes.push(marcoDoNivel); marcoDoNivel = null; }
          // A jornada do card do topo não se repete logo abaixo do nível (Pedro, 18/12)
          if (fi === 0 && mi === 0 && !(primeiraJornada && jornadaAtual && j.id === jornadaAtual.id)) marcosAntes.push({ classe: 'marco-jornada', altura: 132,
            html: `<a class="season-jornada-cab" href="#/jornada/${j.id}"><span class="season-jornada-capa">${img(j.capa, v640(j.capa), '')}</span><span class="season-jornada-txt"><h3>${esc(j.titulo)}</h3><small>${esc(j.subtitulo)}</small>${j.curso ? '<span class="selo-premium">Com certificado</span>' : ''}</span></a>` });
          if (mi === 0) marcosAntes.push({ classe: 'marco-fase', altura: 52,
            html: `<span>${esc(fase.titulo)}</span>` });
          itens.push({ e, marcosAntes, rotulo: `Etapa ${m.numero}`,
            status: e === 'feita' ? `${ic('check', 'p')}Feita` : e === 'trancada' ? '<span class="btn-premium-ilha">Pro</span><span class="sr">, trancada, conteúdo Pro</span>' : '',
            aria: e === 'feita' ? 'concluída' : e === 'trancada' ? 'trancada, conteúdo Pro' : e === 'atual' ? 'você está aqui' : 'aberta',
            titulo: m.titulo, href: hrefMissao(j, m), capa: ARTES_ETAPAS[m.id] || fase.capa, capaRedonda: ARTES_ETAPAS[m.id] || fase.capa ? null : j.capa });
        });
        if (fi === 0) primeiraJornada = false;
      });
    });
  });
  const idxAtual = Math.max(0, itens.findIndex((i) => i.e === 'atual'));
  // Card horizontal da jornada atual da pessoa (imagem que já era da jornada),
  // no lugar do banner do Em alta, que não tem a ver com esta tela (Pedro, 17/12).
  // Card horizontal igual ao topo de Negócios com IA (largo explicacao): imagem à
  // esquerda na altura toda, título e subtítulo à direita, sem botão nem "Começar"
  // (Pedro, 18/12); o card inteiro leva à etapa atual. Sem rótulo de status:
  // com ele o card ficava bem mais alto que o de Negócios (medido nos prints).
  const cardAtual = jornadaAtual ? `<a class="card largo explicacao jornada-atual" href="${etapaAtual ? hrefMissao(jornadaAtual, etapaAtual) : `#/jornada/${jornadaAtual.id}`}">
    <div class="midia">${img(jornadaAtual.capa, v640(jornadaAtual.capa), jornadaAtual.titulo, { eager: true })}</div>
    <div class="largo-corpo jornada-atual-txt">
      <h2>${esc(jornadaAtual.titulo)}</h2>
      <p class="subtitulo">${esc(jornadaAtual.subtitulo)}</p></div></a>` : '';
  return {
    titulo: 'Jornada',
    html: `<header class="cab cab-jornada"><h1>Jornada</h1><p>Todas as ilhas num caminho só, do Aprendiz à Referência. Toque na ilha para entrar na etapa.</p></header>
    ${cardAtual}
    ${marcadorMarco()}
    ${mapaIlhas(itens, idxAtual, 'Todas as etapas da Jornada', 'Etapa', { rolavel: true })}
    ${certificado}`,
    montar: (el, sinal) => ligarRevelacao(el, sinal),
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
  // Pro temporário abre baú; só o Pro pago não precisa. O botão reflete os
  // créditos reais do servidor (comum/especial), não só a ilha conquistada.
  if (C.proPago()) return '';
  const cred = C.creditosBau();
  const total = (cred.comum || 0) + (cred.especial || 0);
  if (cred.pendente_prova && !total) {
    return `<button class="card bau-pendente" data-bau-prova>${ic('gift', 'g')}<span><b>Seu bônus está quase liberado</b><small>Falta uma criação conferida no Agente para ele abrir.</small></span>${ic('chevron-right')}</button>`;
  }
  if (total) {
    const classe = cred.especial > 0 ? 'especial' : 'comum';
    const marco = classe === 'especial' ? (cred.marcos_disponiveis?.[0] || '') : '';
    return `<button class="card bau-pendente" data-bau-classe="${classe}" data-bau-marco="${esc(marco)}">${ic('gift', 'g')}<span><b>${total === 1 ? 'Seu bônus está esperando' : `Você tem ${total} bônus esperando`}</b><small>Escolha o conteúdo Pro que ele libera para sempre.</small></span>${ic('chevron-right')}</button>`;
  }
  const i = j.ilhas.find((x) => !C.bauAberto(x.id) && x.missoes.every((m) => C.feito('missao', m.id)));
  if (!i || !(j.bau || []).some((o) => !C.liberado(o.tipo, o.ref))) return '';
  return `<button class="card bau-pendente" data-bau="${esc(i.id)}">${ic('gift', 'g')}<span><b>Seu bônus está esperando</b><small>Você conquistou a ilha ${esc(i.titulo)}. Escolha o conteúdo Pro que ele libera.</small></span>${ic('chevron-right')}</button>`;
}
// Marcador discreto do próximo marco especial (começo/meio/fim): linha curta
// fora do mapa, sem mudar altura de ilha nenhuma.
function marcadorMarco() {
  if (C.proPago()) return '';
  const cred = C.creditosBau();
  const pm = cred.proximo_marco;
  if (!pm) return '';
  const falta = Math.max(0, (pm.meta || 0) - (pm.feitas || 0));
  const nome = { comeco: 'começo', meio: 'meio', fim: 'fim' }[pm.marco] || pm.marco;
  return `<p class="marcador-marco">${ic('gift', 'p')} Bônus especial do ${esc(nome)} da Jornada: ${falta === 1 ? 'falta 1 etapa' : `faltam ${falta} etapas`}${pm.marco === 'fim' ? ' · é nele que a Engenharia de IA entra nas opções' : ''}.</p>`;
}
document.addEventListener('click', (e) => {
  const prova = e.target.closest('[data-bau-prova]');
  if (prova) { import('./bau.js?v=202612232300').then((m) => m.explicarPendenteProva()); return; }
  const bc = e.target.closest('[data-bau-classe]');
  if (bc) { import('./bau.js?v=202612232300').then((m) => m.mostrarBauClasse(bc.dataset.bauClasse, { marco: bc.dataset.bauMarco || null })); return; }
  const b = e.target.closest('[data-bau]');
  if (b) import('./bau.js?v=202612232300').then((m) => m.mostrarBau(b.dataset.bau));
});
// comPino: na página da jornada (padrão) a ilha atual ganha a etiqueta "Você está
// aqui". No mapa da Season só a jornada em andamento/destaque passa comPino; nas outras a
// primeira ilha aberta fica acesa (.acesa), sem etiqueta. Só apresentação: estado,
// desbloqueio, link de cada ilha e a trilha acesa até a ilha atual não mudam.
export function desenhoIlhas(j, { comPino = true } = {}) {
  const N = j.ilhas.length;
  if (!N) return '';
  const est = j.ilhas.map((i) => ({ ...i, feitas: i.missoes.filter((m) => C.feito('missao', m.id)).length, ab: C.ilhaAberta(i) }));
  let atual = est.findIndex((i) => i.ab && i.feitas < i.missoes.length);
  if (atual < 0) atual = Math.max(0, est.map((i) => i.ab).lastIndexOf(true));
  return mapaIlhas(est.map((i, k) => {
    const e = k === atual && comPino ? 'atual' : i.feitas === i.missoes.length ? 'feita' : i.ab ? 'aberta' : 'trancada';
    const classe = k === atual && !comPino && i.ab ? 'acesa' : '';
    // Ilha trancada: apagada, com cadeado e botão premium discreto (pedido do Pedro, 14/12).
    // Ilha aberta: progresso só visual, um ponto por missão (cheio = feita), sem contagem
    // escrita — a conta fica no aria-label, para o leitor de tela.
    const pontos = `<span class="ilha-pontos" aria-hidden="true">${i.missoes.map((m) => `<i class="${C.feito('missao', m.id) ? 'ok' : ''}"></i>`).join('')}</span>`;
    const status = e === 'feita' ? `${ic('check', 'p')}Conquistada`
      : e === 'trancada' ? '<span class="btn-premium-ilha">Pro</span><span class="sr">, trancada, conteúdo Pro</span>'
      : pontos;
    const aria = e === 'feita' ? 'Conquistada'
      : e === 'trancada' ? 'trancada, conteúdo Pro'
      : `${i.feitas} de ${i.missoes.length} etapas concluídas`;
    const alvo = i.missoes.find((x) => !C.feito('missao', x.id)) || i.missoes[0];
    // A ilha usa a arte própria (Engenharia: a arte recortada de cada ilha); sem arte, a capa da jornada em círculo
    return { e, classe, status, aria, titulo: i.titulo, href: hrefMissao(j, alvo), capa: i.capa, capaRedonda: i.capa ? null : j.capa };
  }), atual, `As ilhas de ${j.titulo}`, 'Ilha', { rolavel: true });
}

// Mapa por jornada (aprovado 17/12): cada etapa vira uma ilha no caminho; a fase
// continua por baixo controlando Pro/trancada, bônus, certificado e medalhas, e na
// tela é só a divisória entre os trechos. Ids de progresso reusados, zero migração.
export function desenhoEtapas(j, { comPino = true } = {}) {
  const ms = D.missoesDe(j);
  const atual = ms.find((m) => !C.feito('missao', m.id) && C.ilhaAberta(D.ilhaDe(j, m)));
  return j.ilhas.map((fase) => {
    const aberta = C.ilhaAberta(fase);
    const itens = fase.missoes.map((m) => {
      const feita = C.feito('missao', m.id);
      const e = feita ? 'feita' : !aberta ? 'trancada' : atual && m.id === atual.id ? (comPino ? 'atual' : 'aberta') : 'aberta';
      return { e, classe: atual && m.id === atual.id && !comPino ? 'acesa' : '',
        rotulo: `Etapa ${m.numero}`,
        status: e === 'feita' ? `${ic('check', 'p')}Feita` : e === 'trancada' ? '<span class="btn-premium-ilha">Pro</span><span class="sr">, trancada, conteúdo Pro</span>' : '',
        aria: e === 'feita' ? 'concluída' : e === 'trancada' ? 'trancada, conteúdo Pro' : e === 'atual' ? 'você está aqui' : 'aberta',
        titulo: m.titulo, href: hrefMissao(j, m), capa: ARTES_ETAPAS[m.id] || fase.capa, capaRedonda: ARTES_ETAPAS[m.id] || fase.capa ? null : j.capa };
    });
    const idxAtual = itens.findIndex((i) => i.e === 'atual' || i.classe === 'acesa');
    const feitas = fase.missoes.filter((m) => C.feito('missao', m.id)).length;
    return `<div class="fase-divisoria"><span>${esc(fase.titulo)}</span><small>${feitas} de ${fase.missoes.length} etapas</small></div>
      ${mapaIlhas(itens, idxAtual >= 0 ? idxAtual : Math.max(0, feitas - 1), `Etapas de ${fase.titulo}`, 'Etapa', { rolavel: true })}`;
  }).join('');
}

// O mapa de ilhas (o mesmo da Jornada) para qualquer sequência: missões, etapas de um projeto, blocos de um negócio.
// itens: { e: 'atual'|'feita'|'aberta'|'trancada', classe (extra opcional, ex.: 'acesa'), status (html), titulo, href, capa, capaRedonda }
// rolavel: dentro de uma jornada o mapa vira caminho vertical até o final, com as ilhas aparecendo
// conforme a pessoa rola (ligarRevelacao). Só apresentação: estados, links e gamificação não mudam.
export function mapaIlhas(itens, atual, rotulo, nomeDaIlha = 'Ilha', { rolavel = false } = {}) {
  const N = itens.length;
  if (!N) return '';
  // Mais de 4 ilhas: a primeira e a última se afastam da borda, para o nome não sair cortado
  const muitas = N > 4;
  const LARGO = itens.map((_, k) => [Math.round(muitas ? 120 + 760 * k / (N - 1) : 1000 * (k + 0.5) / N), N === 1 ? 270 : k % 2 ? 375 : 175]);
  // Marcos (nível, jornada, fase) entram no caminho contínuo: ocupam altura própria
  // antes da ilha, sem quebrar a trilha nem agrupar em blocos.
  let cursor = 0; const marcos = [];
  const passo = rolavel ? 240 : 200;
  const ESTREITO = itens.map((i, k) => {
    for (const m of i.marcosAntes || []) { marcos.push({ ...m, y: cursor + m.altura / 2 }); cursor += m.altura; }
    const y = cursor + passo / 2; cursor += passo;
    return [k % 2 ? 266 : 94, y];
  });
  const ALTURA = cursor;
  const lis = itens.map((i, k) => {
    const { e, status } = i;
    const [x, y] = LARGO[k], [mx, my] = ESTREITO[k];
    const arte = i.capa ? `<span class="ilha-img">${img(i.capa, v640(i.capa), '')}` : `<span class="ilha-img redonda">${img(i.capaRedonda, v640(i.capaRedonda), '')}`;
    return `<li class="ilha ${e}${i.classe ? ` ${esc(i.classe)}` : ''} ${k % 2 ? 'baixa' : 'alta'} ${k % 2 ? 'dir' : 'esq'}"${rolavel ? ' data-revelar' : ''} style="--x:${x / 10}%;--y:${(y / 540) * 100}%;--mx:${(mx / 360) * 100}%;--my:${(my / ALTURA) * 100}%;--ordem:${k};--atraso:${(k * 0.7) % 3}s">
      <a href="${esc(enderecoSeguro(i.href, { interno: true }))}" aria-label="${esc(i.rotulo || `${nomeDaIlha} ${k + 1}`)}: ${esc(i.titulo)}. ${e === 'atual' ? 'Você está aqui. ' : ''}${esc(i.aria || status.replace(/<[^>]+>/g, ''))}">
        ${arte}${e === 'trancada' ? `<span class="ilha-cadeado">${ic('lock')}</span>` : ''}${e === 'feita' ? `<span class="ilha-ok" aria-hidden="true">${ic('check')}</span>` : ''}</span>
        <span class="ilha-txt">${e === 'atual' ? '<span class="etiqueta-voce">Você está aqui</span>' : `<small class="ilha-rotulo">${esc(i.rotulo || `${nomeDaIlha} ${k + 1}`)}</small>`}
          <b>${esc(i.titulo)}</b><small class="ilha-status">${status}</small></span>
      </a></li>`;
  }).join('');
  return `<section class="secao jornada-ilhas${rolavel ? ' caminho-rolavel' : ''}">
    <div class="ilhas-3d${N === 1 ? ' uma' : ''}${muitas ? ' muitas' : ''}" style="--h:${ALTURA};--n:${N}">
      <svg class="trilha larga" viewBox="0 0 1000 540" preserveAspectRatio="none" aria-hidden="true">
        ${N > 1 ? `<path class="trilha-base" d="${trilha(LARGO, N - 1)}"/>${atual ? `<path class="trilha-feita" d="${trilha(LARGO, atual)}"/>` : ''}` : ''}</svg>
      <svg class="trilha estreita" viewBox="0 0 360 ${ALTURA}" preserveAspectRatio="none" aria-hidden="true">
        ${N > 1 ? `<path class="trilha-base" d="${trilha(ESTREITO, N - 1, true)}"/>${atual ? `<path class="trilha-feita" d="${trilha(ESTREITO, atual, true)}"/>` : ''}` : ''}</svg>
      ${marcos.map((m) => `<div class="caminho-marco ${esc(m.classe)}" style="top:${(m.y / ALTURA) * 100}%">${m.html}</div>`).join('')}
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
export function ligarRevelacao(el, sinal) {
  // Na página da jornada é um caminho; na Season, um por jornada, todos no mesmo rolar:
  // um único par de listeners scroll/resize cuida de todos os caminhos da tela
  const caminhos = [...el.querySelectorAll('.caminho-rolavel')];
  if (!caminhos.length) return;
  const ilhas = caminhos.flatMap((c) => [...c.querySelectorAll('[data-revelar]')]);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ilhas.forEach((i) => i.classList.add('visivel'));
    return;
  }
  caminhos.forEach((c) => c.classList.add('preparada'));
  // quem navega por teclado nunca pousa o foco numa ilha ainda invisível
  // (o listener fica no caminho, que sai do DOM junto com a tela; el é o main, que fica)
  caminhos.forEach((c) => c.addEventListener('focusin', (e) => e.target.closest('[data-revelar]')?.classList.add('visivel')));
  let pendentes = ilhas.filter((i) => !i.classList.contains('visivel'));
  const soltar = () => {
    removeEventListener('scroll', agendar);
    removeEventListener('resize', agendar);
  };
  const revelarNaTela = () => {
    // saiu da tela: o caminho sai do DOM (el é o main, que fica) — solta os listeners em vez de vazar
    if (!caminhos[0].isConnected) { soltar(); return; }
    const limite = innerHeight * 0.92;
    pendentes = pendentes.filter((i) => {
      const arte = i.querySelector('.ilha-img') || i;
      const r = arte.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= limite) return true;
      i.classList.add('visivel');
      return false;
    });
    if (!pendentes.length) soltar();
  };
  let agendado = false;
  const agendar = () => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => { agendado = false; revelarNaTela(); });
  };
  addEventListener('scroll', agendar, { passive: true, signal: sinal });
  addEventListener('resize', agendar, { signal: sinal });
  sinal?.addEventListener('abort', soltar, { once: true });
  revelarNaTela();
}

// Etapas de projeto e de negócio: o que a pessoa concluiu fica neste aparelho. Não conta missão, sequência nem medalha
// (a gamificação da Jornada segue igual); serve para acender a ilha feita e pôr o "Você está aqui" na próxima.
// Item 21: o progresso mora na chave da conta (lembrar/lembrado levam o id),
// para outra conta no mesmo aparelho não herdar etapa que não fez. A chave
// antiga, sem dono, migra uma vez para a primeira conta que abrir depois da
// atualização — assim ninguém perde o progresso legítimo — e sai do aparelho.
const CHAVE_ETAPAS_LEGADA = 'drive-etapas';
function lerEtapas() {
  const daConta = C.lembrado('etapas');
  if (daConta && typeof daConta === 'object') return daConta;
  try {
    const legado = JSON.parse(localStorage.getItem(CHAVE_ETAPAS_LEGADA) || 'null');
    if (legado && typeof legado === 'object' && C.E.usuario?.id) {
      C.lembrar('etapas', legado);
      localStorage.removeItem(CHAVE_ETAPAS_LEGADA);
      return legado;
    }
  } catch { /* sem armazenamento: só não acende */ }
  return {};
}
export const etapaFeita = (grupo, n) => Boolean(lerEtapas()[grupo]?.includes(String(n)));
export function marcarEtapa(grupo, n) {
  const t = lerEtapas(); const l = new Set(t[grupo] || []); l.add(String(n)); t[grupo] = [...l];
  C.lembrar('etapas', t);
}
// O mapa de uma sequência de etapas: cada etapa é uma ilha; a primeira não feita é "Você está aqui"
export function mapaEtapas(grupo, etapas, rotulo, nomeDaIlha = 'Etapa') {
  const feitas = etapas.map((x) => etapaFeita(grupo, x.n));
  let atual = feitas.indexOf(false); const todas = atual < 0; if (todas) atual = etapas.length - 1;
  return mapaIlhas(etapas.map((x, k) => {
    const e = feitas[k] && !(k === atual && !todas) ? 'feita' : k === atual ? 'atual' : 'aberta';
    return { e, titulo: x.titulo, href: x.href, capa: x.capa, capaRedonda: x.capaRedonda,
      status: e === 'feita' ? `${ic('check', 'p')}Feita` : e === 'atual' ? 'Comece aqui' : '' };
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
export function ligarEtapas(el, sinal) {
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-etapa]');
    if (!b) return;
    marcarEtapa(b.dataset.etapa, b.dataset.etapaN);
    location.hash = b.dataset.ir;
  }, { signal: sinal });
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
  const acoesCapa = prox ? `<a class="btn acao" href="${hrefMissao(j, prox)}">${feitas ? `Continuar na etapa ${prox.numero}` : 'Começar'}${ic('arrow-right')}</a>`
    : `<a class="btn acao" href="${depois.href}">${esc(depois.rotulo)}${ic('arrow-right')}</a><a class="btn fantasma" href="#/jornada/${j.id}/1">Rever a etapa 1</a>`;
  const extras = [s.has('demo') ? F.bloco('demo', F.demo(j.demo)) : '',
    F.resumo({ faz: j.faz_por_voce, naoFaz: j.nao_faz, precisa: F.precisaDL(j.precisa), testes: j.primeiros_testes }),
    s.has('boas_praticas') ? F.praticas(j.boas_praticas) : '',
    rel ? F.bloco('relacionados', rel, 'Projetos e conteúdos desta jornada') : '', negocio ? F.bloco('negocio', negocio) : ''].join('');
  return {
    titulo: j.titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/jornada', 'Jornada'), titulo: j.titulo, objetivo: j.subtitulo,
        meta: [j.curso ? `<span class="etiqueta">Com certificado</span>` : ''],
        acoes: acoesCapa })}
      ${desenhoEtapas(j)}${bauPendente(j)}
      ${j.curso ? await linhaCertificado(j) : ''}
      ${ehGrupo7(j.id) ? faixaGrupo7HTML() : ''}
      ${extras ? F.recolhe('Mais sobre esta jornada', extras) : ''}
      ${j.credito ? `<p class="fb-aviso">${esc(j.credito)}.</p>` : F.aviso()}
    </div></div>`,
    montar: (el, sinal) => ligarRevelacao(el, sinal),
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
    const pt = x.tipo === 'modulo' ? promptTutor(eng, m, x) : `Quero construir o projeto "${x.titulo}" da etapa ${m.numero} (${m.titulo}). O que ele precisa ter: ${x.grupos.flatMap((g) => g.itens.map((i) => i.titulo)).join('; ')}. No fim eu preciso conseguir: ${x.resultado}. Me ajude a planejar em passos pequenos, um por vez, e espere eu terminar cada passo antes de seguir. Não escreva o projeto inteiro por mim: revise o que eu fizer e aponte o que falta.`;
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
  const engP = ehGrupo7(j.id) && !fechado ? D.engenharia() : Promise.resolve(null);
  const estudoP = m.estudo && !fechado ? estudoDa(m) : Promise.resolve('');
  const passosFeitos = new Set((C.lembrado('passos') || {})[m.id] || []);
  const iconePasso = (p) => p.prompt ? 'copy' : p.comando ? 'terminal' : /abra|acesse|entre em|site|clique/i.test(p.texto) ? 'external-link' : /arquivo|pasta|salve|crie o/i.test(p.texto) ? 'file-text' : /confira|teste|veja se|compare/i.test(p.texto) ? 'circle-check' : 'play';
  const acaoPasso = (p) => { const s = String(p.texto || '').replace(/\*\*/g, '').split(/(?<=[.!?])\s+/)[0]; return s.length > 140 ? `${s.slice(0, 137)}…` : s; };
  // O destaque já é a primeira frase do passo; o texto abaixo mostra só o resto,
  // sem repetir a mesma frase em sequência.
  const restoPasso = (p) => String(p.texto || '').split(/(?<=[.!?])\s+/).slice(1).join(' ').trim();
  const totalPassos = (c.passos || []).length;
  const passos = `${totalPassos ? `<div class="progresso-passos" role="progressbar" aria-valuemin="0" aria-valuemax="${totalPassos}" aria-valuenow="${passosFeitos.size}" aria-label="Passos feitos nesta etapa"><span><b data-passos-conta>${passosFeitos.size} de ${totalPassos} passos feitos</b><small>Faça um, marque feito e siga para o próximo.</small></span><span class="pp-barra"><i data-passos-barra style="width:${totalPassos ? Math.round(passosFeitos.size / totalPassos * 100) : 0}%"></i></span></div>` : ''}
    <ol class="passos execucao">${(c.passos || []).map((p, k) => `<li class="passo quadro${passosFeitos.has(k) ? ' feito' : ''}" data-passo="${k}"><span class="passo-n">${passosFeitos.has(k) ? ic('check') : k + 1}</span><div class="passo-txt">
      <p class="passo-acao">${ic(iconePasso(p), 'g')}<b>${esc(acaoPasso(p))}</b></p>
      ${restoPasso(p) ? `<p>${F.mdl(restoPasso(p))}</p>` : ''}${p.comando ? F.cmd(p.comando) : ''}${p.prompt ? F.prompt({ texto: p.prompt, rotulo: p.rotulo }) : ''}
      ${F.comoSaber(p.como_saber)}
      <label class="passo-feito"><input type="checkbox" data-passo-feito="${k}" ${passosFeitos.has(k) ? 'checked' : ''}> Feito, próximo passo</label></div></li>`).join('')}</ol>
    ${F.comoSaber(comoSaber, 'No fim desta etapa')}
    ${F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` })}`;
  const estudo = await estudoP;
  const eng = await engP;
  const specNova = (!fechado && j.id !== 'claude-do-zero' && !['jarvis-1-1','jarvis-tokens-1'].includes(m.id)) ? (await carregarJornadasNovas()).get(m.id) : null;
  return {
    titulo: `${m.titulo} · ${j.titulo}`,
    html: `<div class="pagina"><div class="pagina-corpo">${F.avisoLimite(fechado)}
      ${F.capa({ voltarHTML: F.voltar(`#/jornada/${j.id}`, `${j.titulo} · etapa ${m.numero}`), titulo: m.titulo, objetivo: m.resultado,
        midia: j.capa ? img(j.capa, v640(j.capa), j.titulo, { eager: true }) : '',
        meta: [F.metaItem('map', ilha.titulo), C.feito('missao', m.id) ? F.metaItem('circle-check', 'Concluída') : ''],
        acoes: `${F.botaoPDF()}${F.botaoCopiarLink()}` })}
      ${F.seloPrecisa(m)}
      <div class="indice-movel"></div>
      ${specNova ? '' : estudo}
      ${specNova ? fluxoJornadaNovaHTML(j, m) + (estudo || '') + F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` }) : ehGrupo7(j.id) && !fechado && eng ? fluxoGrupo7HTML(j, m) + F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` }) : ehClaudeJornada(j.id, m.id) && !fechado ? fluxoClaudeHTML(j, m) + F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` }) : ehGrupo5(j.id, m.id) && !fechado ? fluxoGrupo5HTML(j, m) + F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` }) : ehGrupo3(j.id) && !fechado ? fluxoGrupo3HTML(j, m) + F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` }) : ehGrupo2(j.id) && !fechado ? fluxoGrupo2HTML(j, m) + F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` }) : m.id === 'jarvis-tokens-1' && !fechado ? fluxoHTML('omni') + F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` }) : m.id === 'jarvis-1-1' && !fechado ? fluxoHTML('ilha1') + F.deuCerto({ tipo: 'missao', ref: m.id, titulo: m.titulo, proxima: { href: `#/jornada/${j.id}`, rotulo: 'Voltar ao mapa', titulo: seg ? `etapa ${seg.numero}, ${seg.titulo}, pulsando no mapa` : 'jornada concluída' }, voltarMapa: `#/jornada/${j.id}` }) : F.bloco('passo_a_passo', fechado ? F.porta(fechado) : passos, estudo && !(c.passos || []).length ? 'Fechar a etapa' : undefined)}
      ${j.credito ? `<p class="fb-aviso">${esc(j.credito)}.</p>` : F.aviso()}
      <nav class="acoes" style="justify-content:space-between;margin-top:32px" aria-label="Etapas">
        ${ant ? `<a class="btn fantasma" href="${hrefMissao(j, ant)}">${ic('arrow-left')}Etapa ${ant.numero}</a>` : '<span></span>'}
        ${!fechado ? '' : seg ? `<a class="btn fantasma" href="${hrefMissao(j, seg)}">Etapa ${seg.numero}${ic('arrow-right')}</a>` : `<a class="btn fantasma" href="#/jornada/${j.id}">Voltar à jornada</a>`}</nav>
    </div></div>`,
    montar: (el, sinal) => {
      F.montarIndice(el, sinal);
      if (m.id === 'jarvis-1-1') montarFluxo(el, 'ilha1', sinal);
      if (m.id === 'jarvis-tokens-1') montarFluxo(el, 'omni', sinal);
      if (specNova) montarJornadaNova(el, j, m, specNova, sinal);
      else if (ehGrupo2(j.id)) montarGrupo2(el, j, m, sinal);
      if (!specNova && ehGrupo3(j.id)) montarGrupo3(el, j, m, sinal);
      if (ehClaudeJornada(j.id, m.id)) montarClaude(el, j, m, sinal);
      else if (!specNova && ehGrupo5(j.id, m.id)) montarGrupo5(el, j, m, sinal);
      if (!specNova && ehGrupo7(j.id) && eng) montarGrupo7(el, j, m, eng, sinal);
      el.addEventListener('change', (e) => {
        const cx = e.target.closest('[data-passo-feito]'); if (!cx) return;
        const todos = C.lembrado('passos') || {}; const feitos = new Set(todos[m.id] || []);
        cx.checked ? feitos.add(Number(cx.dataset.passoFeito)) : feitos.delete(Number(cx.dataset.passoFeito));
        todos[m.id] = [...feitos]; C.lembrar('passos', todos);
        const li = cx.closest('[data-passo]'); li.classList.toggle('feito', cx.checked);
        li.querySelector('.passo-n').innerHTML = cx.checked ? ic('check') : String(Number(cx.dataset.passoFeito) + 1);
        const conta = el.querySelector('[data-passos-conta]'); const barra = el.querySelector('[data-passos-barra]');
        if (conta) conta.textContent = `${feitos.size} de ${totalPassos} passos feitos`;
        if (barra) barra.style.width = `${totalPassos ? Math.round(feitos.size / totalPassos * 100) : 0}%`;
        el.querySelector('.progresso-passos')?.setAttribute('aria-valuenow', String(feitos.size));
        if (cx.checked) li.nextElementSibling?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, { signal: sinal });
    },
  };
}
