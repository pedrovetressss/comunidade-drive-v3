// Temporada (parte 3.3, lote 6; planta 1.3): a jornada do mês, com o assunto de IA do momento, e a barra de prêmios grátis e Pro.
// Também os prêmios da sequência (3, 7 e 30 dias). O servidor confere e entrega cada prêmio (schema-v3-temporada.sql);
// a tela só mostra quanto falta e o botão de resgatar.
import { esc, ic, img, toast } from '../ui.js?v=202612231700';
import * as C from '../conta.js?v=202612231700';
import * as D from '../dados.js?v=202612231700';
import * as F from './forbia.js?v=202612231700';
import { render, marcarTopoSujo } from '../app.js?v=202612231700';
import { cssDaTela } from '../ui.js?v=202612231700';
import { vitrineEmAltaHTML, metodoVendaHTML, montarMetodoVenda } from './grupo3.js?v=202612231700';
await cssDaTela(import.meta.url);

const hojeBR = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const v640 = (src) => String(src || '').replace(/\.webp$/, '-640.webp');

export async function temporadaAtual() {
  const T = await D.temporadas();
  const h = hojeBR();
  const t = T.temporadas.filter((x) => x.inicio <= h && h <= x.fim).sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
  const j = t && await D.jornada(t.jornada);
  const n = [...T.temporadas].sort((a, b) => a.inicio.localeCompare(b.inicio)).indexOf(t) + 1;
  return j ? { ...t, j, n, premios: T.premios } : null;
}
const diasRestantes = (fim) => Math.round((Date.parse(`${fim}T12:00:00`) - Date.parse(`${hojeBR()}T12:00:00`)) / 86400000) + 1;

function progresso(j) {
  const ms = D.missoesDe(j);
  const gratis = j.ilhas.filter((i) => !i.pro);
  return {
    ms, feitas: ms.filter((m) => C.feito('missao', m.id)).length,
    nGratis: gratis.reduce((a, i) => a + i.missoes.length, 0),
    feitasGratis: gratis.flatMap((i) => i.missoes).filter((m) => C.feito('missao', m.id)).length,
    ilhasGratis: gratis.map((i) => i.titulo).join(' e '),
    ilhaOk: gratis.length > 0 && gratis.every((i) => i.missoes.every((m) => C.feito('missao', m.id))),
  };
}

// Uma linha de prêmio: o que ganha, quanto falta ou o botão
const linha = (ok, titulo, texto, acao) => `<li class="premio${ok ? ' ganho' : ''}">${ic(ok ? 'circle-check' : 'lock', 'p')}
  <span><b>${esc(titulo)}</b><small>${texto}</small></span>${acao || ''}</li>`;
const falta = (n, um, varios) => `faltam ${n} ${n === 1 ? um : varios}`;
function botao(premio, rotulo, extra = '') {
  if (C.premiado(premio)) return `<span class="premio-feito">${ic('check', 'p')}Resgatado</span>`;
  // Visitante não resgata: guarda o prêmio, cria a conta no Perfil e volta ao Em alta.
  if (C.visitante()) return `<button class="btn pequeno" data-premio-visitante="${esc(premio)}">Criar conta e resgatar</button>`;
  return `<button class="btn pequeno" data-premio="${esc(premio)}"${extra}>${esc(rotulo)}</button>`;
}
// Prêmio conquistado e ainda não resgatado (acessos_hoje_v3): resgate tardio
// visível, com aviso quando expira em até 7 dias.
export function avisoPremiosConquistados() {
  const lista = C.premiosConquistados();
  if (!lista.length) return '';
  const dias = (iso) => Math.ceil((Date.parse(iso) - Date.now()) / 86400000);
  return lista.map((x) => {
    const d = x.expira_em ? dias(x.expira_em) : null;
    const bau = String(x.premio || '').startsWith('bau');
    return `<div class="card bau-pendente premio-conquistado">${ic('gift', 'g')}<span><b>Prêmio conquistado esperando resgate</b><small>${d !== null && d <= 7 ? `Expira em ${d <= 0 ? 'hoje' : `${d} ${d === 1 ? 'dia' : 'dias'}`}. ` : ''}Resgate quando quiser, mesmo depois do fim da temporada.</small></span>${botao(x.premio, bau ? 'Abrir o bônus' : 'Resgatar', bau ? ' data-jornada=""' : '')}</div>`;
  }).join('');
}
// A etapa Pro mais leve da jornada (menos passos e sem selo de computador):
// é a 5ª etapa indicada da escada, não a primeira Pro que aparece.
export function etapaProMaisLeve(j) {
  const candidatas = j.ilhas.filter((i) => i.pro).flatMap((i) => i.missoes.map((m) => ({ m, ilha: i })))
    .filter(({ m }) => !C.feito('missao', m.id));
  candidatas.sort((a, b) => ((a.m.precisa_de ? 1 : 0) - (b.m.precisa_de ? 1 : 0))
    || ((a.m.conteudo?.passos?.length || 99) - (b.m.conteudo?.passos?.length || 99)));
  return candidatas[0] || null;
}
// Próxima etapa aberta da jornada da temporada (CTA do hero e do card do Início)
export function proximaEtapaTemporada(j) {
  for (const i of j.ilhas) {
    if (!C.ilhaAberta(i)) continue;
    const m = i.missoes.find((x) => !C.feito('missao', x.id));
    if (m) return { m, ilha: i, href: `#/jornada/${j.id}/${m.numero}` };
  }
  return null;
}

// O passe da temporada: a capa com o número, a barra de missões em segmentos (sem contagem escrita) e as duas trilhas de
// prêmios (grátis e Pro) em blocos, cada um ganho, o próximo ou trancado. Os prêmios e o resgate são os mesmos de sempre.
const premioBloco = ({ estado, icone, titulo, texto, meta, acao, prog, arte }) => `<li class="passe-premio ${estado}${arte ? ' com-arte-premio' : ''}">${arte ? `<span class="pp-arte-premio">${img(arte, arte.replace('.webp', '-640.webp'), '')}</span>` : ''}
    <span class="pp-meta">${meta}</span>
    <span class="pp-ic">${ic(estado === 'ganho' ? 'check' : estado === 'trancado' ? 'lock' : icone)}</span>
    <b>${esc(titulo)}</b><small>${texto}</small>${acao || ''}
    ${prog ? `<span class="pp-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${prog[1]}" aria-valuenow="${Math.min(prog[0], prog[1])}" aria-label="${Math.min(prog[0], prog[1])} de ${prog[1]}"><span class="pp-barra"><i style="width:${Math.min(100, Math.round((prog[0] / prog[1]) * 100))}%"></i></span></span>` : ''}</li>`;

export async function blocoTemporada() {
  const t = await temporadaAtual();
  if (!t) return '';
  const { j } = t;
  const p = progresso(j);
  const dias = diasRestantes(t.fim);
  const g = Object.fromEntries(t.premios.gratis.map((x) => [x.id, x]));
  const pr = Object.fromEntries(t.premios.pro.map((x) => [x.id, x]));
  const mes = new Date(`${t.inicio}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long' });
  const periodo = [t.inicio, t.fim].map((d) => new Date(`${d}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')).join(' a ');
  const leve = etapaProMaisLeve(j);
  // o próximo prêmio grátis ainda não ganho fica aceso ("o próximo")
  const fases = [
    { ok: p.feitas >= g.ia.meta, icone: 'sparkles', titulo: g.ia.titulo, meta: 'Utilidade', prog: [p.feitas, g.ia.meta],
      texto: p.feitas >= g.ia.meta ? `${esc(g.ia.texto)} · já vale hoje` : esc(g.ia.texto), gatilho: 'nas primeiras etapas' },
    { ok: p.ilhaOk, icone: 'zap', titulo: g.pro.titulo, meta: 'Acesso', prog: [p.feitasGratis, p.nGratis],
      texto: `ao conquistar a ilha ${esc(p.ilhasGratis)}`,
      acao: p.ilhaOk ? botao(`pro:temporada:${t.id}`, 'Resgatar') : '', gatilho: 'ao conquistar a ilha grátis' },
    { ok: p.feitas >= g.bau.meta, icone: 'gift', titulo: g.bau.titulo, meta: 'Bônus', prog: [p.feitas, g.bau.meta],
      texto: `${esc(g.bau.texto)} · a ${g.bau.meta}ª etapa é Pro e abre com os seus 3 dias${leve ? `: a mais leve é “${esc(leve.m.titulo)}”` : ''}`,
      acao: p.feitas >= g.bau.meta ? botao(`bau:temporada:${t.id}`, 'Abrir o bônus', ` data-jornada="${esc(j.id)}"`) : '', gatilho: `na ${g.bau.meta}ª etapa, com os 3 dias de Pro`, arte: 'assets/midia/temporada/bau-gratis.webp' },
  ];
  const prox = fases.findIndex((f) => !f.ok);
  const M = 'assets/midia/temporada/';
  const gratis = C.proPago() ? '' : `<div class="passe-linha gratis"><div class="passe-rot com-arte">${img(`${M}bau-gratis.webp`, `${M}bau-gratis-640.webp`, '')}<span><b>Recompensas das etapas</b><small>Grátis: faça as etapas e ganhe</small></span></div>
      <ol>${fases.map((f, k) => premioBloco({ ...f, estado: f.ok ? 'ganho' : k === prox ? 'proximo' : 'aberto' })).join('')}</ol></div>`;
  // Conceito do Pedro (18/12): o Em alta é a temporada — todo mês um método novo, e a
  // recompensa é DA TEMPORADA (como a season do Fortnite), não recompensa final nem prêmio
  // do plano Pro. Hero e Passe Pro mostram o método com os textos que já estão nos dados;
  // a trilha grátis continua igual por dentro, só entra depois e menor. Prêmio e resgate: os mesmos.
  const metodoTitulo = t.metodo?.titulo || pr.metodo.titulo;
  const metodoLinha = t.metodo?.linha || pr.metodo.texto;
  const proximo = fases.find((f) => !f.ok);
  const proximoMarco = proximo?.titulo || metodoTitulo;
  const proximoGatilho = proximo?.gatilho || 'no método da temporada';
  // O Passe Pro: a arte do passe, o método do mês em destaque (com a própria arte) e as ilhas Pro
  const pro = `<div class="passe-linha pro"><div class="passe-rot com-arte">${img(`${M}passe-pro.webp`, `${M}passe-pro-640.webp`, '')}
      <span><b>Método da temporada no Pro</b><small>${C.pro() ? 'Ativo: tudo do método do mês aberto' : 'Vem em qualquer plano Pro'}</small></span>
      ${C.pro() ? '' : `<a class="btn acao passe-cta" href="#/planos">${ic('lock-open')}Liberar no Pro</a>`}</div>
      <ol>
      ${premioBloco({ estado: C.pro() ? 'ganho' : 'trancado', icone: 'map', titulo: pr.ilhas.titulo, texto: `${esc(pr.ilhas.texto)}<span class="pp-lista">${j.ilhas.map((i) => esc(i.titulo)).join(' · ')}</span>`, meta: 'Acesso Pro' })}</ol></div>`;
  const segs = p.ms.map((m) => `<i${C.feito('missao', m.id) ? ' class="ok"' : ''}></i>`).join('');
  return `<section class="secao temporada passe">
    <div class="passe-hero">
      <div class="passe-fundo">${img(`${M}temporada-arte.webp`, `${M}temporada-arte-640.webp`, '', { eager: true })}</div>
      <div class="passe-corpo">
        <div class="passe-topo"><span class="passe-selo">${ic('trophy', 'p')}Em alta ${t.n}<span class="passe-mes"> · ${esc(mes)}</span></span>
          <span class="passe-tempo">${ic('timer', 'p')}<span class="passe-periodo">${esc(periodo)} · </span><span class="passe-faltam">${dias === 1 ? 'último dia' : `faltam ${dias} dias`}</span><span class="passe-faltam-curto">${dias === 1 ? 'Último dia' : 'Faltam poucos dias'}</span></span></div>
        <h2>${esc(t.titulo)}</h2><p>${esc(j.subtitulo)}</p>
        <div class="passe-metodo"><span class="passe-metodo-arte">${img(`${M}metodo.webp`, `${M}metodo-640.webp`, '')}</span>
          <span class="passe-metodo-txt"><span class="passe-metodo-rot">${ic('lock-open', 'p')}Recompensa da temporada</span>
          <b>${esc(metodoTitulo)}</b><small>${esc(metodoLinha)}</small></span>
          ${C.pro() ? `<a class="btn pequeno" href="#/temporada/metodo">Abrir o método${ic('arrow-right')}</a>`
            : ''}</div>
        <div class="passe-progresso"><span>Próximo marco <b>${esc(proximoMarco)}</b> <small>${esc(proximoGatilho)}</small></span>
          <div class="passe-nivel" role="progressbar" aria-valuemin="0" aria-valuemax="${p.ms.length}" aria-valuenow="${p.feitas}" aria-label="Progresso do método do mês"><span class="passe-segs" aria-hidden="true">${segs}</span></div></div>
        <div class="passe-escada">${p.nGratis} etapas da ilha grátis → 3 dias de Pro → +1 etapa Pro${leve ? ` (a mais leve: “${esc(leve.m.titulo)}”)` : ''} → bônus para sempre</div>
        ${dias <= 7 ? `<div class="passe-expira">${ic('timer', 'p')} A temporada acaba em ${dias === 1 ? '1 dia' : `${dias} dias`}. Prêmio já conquistado continua resgatável depois do fim.</div>` : ''}
        <div class="acoes">${(() => { const nx = proximaEtapaTemporada(j); return nx
          ? `<a class="btn acao" href="${nx.href}">${p.feitas ? 'Continuar' : 'Começar'}: ${esc(nx.m.titulo)}${ic('arrow-right')}</a>`
          : `<a class="btn acao" href="#/jornada/${j.id}">Ver a jornada${ic('arrow-right')}</a>`; })()}</div>
      </div></div>
    ${avisoPremiosConquistados()}
    <div class="passe-trilha-cab"><h3>Recompensas</h3></div><div class="passe-trilhas">${gratis}${pro}</div></section>`;
}

// Prêmios da sequência (conquistas.json): 3 dias vale enquanto durar; 7 e 30 dias, pelo melhor recorde, com resgate
export function premiosSequencia(conq) {
  if (C.proPago() || !conq.sequencia.premios) return '';
  const s = C.sequencia();
  const melhor = C.E.perfil?.melhor_streak || 0;
  return `<div class="premios-trilha seq-premios"><h3>Recompensas da sequência</h3><ol>${conq.sequencia.premios.map((x) => {
    if (x.premio === 'ia') return linha(s >= x.dias, `${x.dias} dias: ${x.titulo}`, s >= x.dias ? `${esc(x.texto)} · já vale hoje` : `${esc(x.texto)} · ${falta(x.dias - s, 'dia', 'dias')}`);
    const ok = melhor >= x.dias;
    return linha(ok, `${x.dias} dias: ${x.titulo}`, ok ? esc(x.texto) : `${esc(x.texto)} · ${falta(x.dias - Math.max(s, 0), 'dia', 'dias')}`,
      ok ? botao(x.premio, x.premio.startsWith('bau') ? 'Abrir o bônus' : 'Resgatar') : '');
  }).join('')}</ol></div>`;
}

document.addEventListener('click', async (e) => {
  const vis = e.target.closest('[data-premio-visitante]');
  if (vis) {
    C.guardarPremioPendente(vis.dataset.premioVisitante);
    location.hash = '#/perfil';
    toast('Crie sua conta grátis para resgatar. Seu prêmio fica guardado e você volta ao Em alta.', 'gift', 6000);
    return;
  }
  const b = e.target.closest('[data-premio]');
  if (!b) return;
  const premio = b.dataset.premio;
  if (premio.startsWith('bau:')) {
    const B = await import('./bau.js?v=202612231700');
    const jornada = b.dataset.jornada || (await F.proximaMissao())?.jornada?.id;
    B.mostrarBauPremio(premio, premio.includes('temporada') ? 'Recompensa do método do mês' : 'Recompensa da sequência · 7 dias', jornada);
    return;
  }
  b.disabled = true;
  try {
    const r = await C.resgatarPremio(premio);
    toast(`3 dias de Pro ligados, até ${new Date(r.pro_ate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}. Tudo aberto.`, 'sparkles');
    marcarTopoSujo();
    render();
  } catch (erro) { toast(esc(erro.message), 'triangle-alert'); b.disabled = false; }
});

// O método da temporada (Pro): como vender o tema do mês como serviço. Troca uma vez por mês, junto com a temporada.
// Sem passos escritos para o mês, o método vem do negócio ligado em Negócios com IA (para quem, preço com fonte, primeiro cliente).
export async function metodo() {
  const t = await temporadaAtual();
  if (!t) return null;
  const vitrine = t.metodo || {};
  const n = vitrine.negocio ? await D.modeloNegocio(vitrine.negocio) : null;
  const titulo = vitrine.titulo || (n ? `Venda ${n.nome.toLowerCase()}` : t.titulo);
  const M = 'assets/midia/temporada/';
  // A execução do método só vem do servidor (conteudo_fechado_v3): a vitrine
  // pública mostra título e linha; o passo a passo abre no Pro ou no bônus.
  const r = await C.conteudoFechado('metodo', t.id);
  if (!r?.permitido) {
    // Vitrine do padrão antes da parede: decide com preço, quem paga e risco
    // na cara. A execução (página 2) continua atrás do Pro/bônus.
    return { titulo, html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/em-alta', 'Em alta'), titulo, objetivo: vitrine.linha || (n && n.linha) || '', midia: img(`${M}metodo.webp`, `${M}metodo-640.webp`, titulo, { eager: true }) })}
      ${vitrineEmAltaHTML(n)}
      ${F.porta(r?.motivo === 'erro' ? 'erro' : 'pro')}</div></div>` };
  }
  const mt = { ...vitrine, ...(r.conteudo || {}) };
  const precos = mt.precos || [];
  const passos = mt.passos || (mt.primeiro_cliente || []).map((x, k) => ({ titulo: `Passo ${k + 1}`, texto: x }))
    .concat(mt.prompt ? [{ titulo: 'A primeira mensagem', texto: 'Cole no Claude e troque os colchetes.', prompt: mt.prompt }] : []);
  const cuidados = mt.cuidados || [];
  return {
    titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/em-alta', `Em alta · método do mês`), titulo, objetivo: mt.linha || n?.linha || '',
        midia: img(`${M}metodo.webp`, `${M}metodo-640.webp`, titulo, { eager: true }), acoes: F.botaoCopiarLink() })}
      ${metodoVendaHTML({ titulo, linha: mt.linha || n?.linha || '', n: { ...(n || {}), quem_paga: mt.quem_paga || n?.quem_paga }, precos, passosServidor: passos, cuidados, oferta: mt.oferta })}
    </div></div>`,
    montar: (el, sinal) => montarMetodoVenda(el, sinal),
  };
}


// Em alta: só a temporada real do mês, sem o mapa da Jornada dentro.
export async function telaEmAlta() {
  const bloco = await blocoTemporada();
  const t = await temporadaAtual().catch(() => null);
  const n = t?.metodo?.negocio ? await D.modeloNegocio(t.metodo.negocio).catch(() => null) : null;
  const T = await D.temporadas().catch(() => null);
  const proxima = T && t ? [...T.temporadas].sort((a, b) => a.inicio.localeCompare(b.inicio)).find((x) => x.inicio > t.inicio) : null;
  const proximaHTML = proxima ? `<section class="secao"><div class="card pad"><small class="rotulo">${ic('timer', 'p')} Próxima temporada</small>
    <h3>${esc(proxima.titulo)}</h3><p class="mudo">${esc(proxima.metodo?.linha || 'O método do próximo mês, com recompensas para quem faz as etapas.')}</p>
    <p><a href="#/jornada/${esc(proxima.jornada)}">Ver a jornada que entra em alta</a></p></div></section>` : '';
  return {
    titulo: 'Em alta',
    html: `<header class="cab"><h1>Em alta</h1><p>O método do mês, com recompensas para quem faz as etapas. Muda todo mês.</p></header>
    ${bloco || '<div class="card vazio"><h2>Nada em alta agora</h2><p>A próxima entra no começo do mês. Enquanto isso, siga na <a href="#/jornada">Jornada</a>.</p></div>'}
    ${bloco ? vitrineEmAltaHTML(n) : ''}
    ${proximaHTML}`,
  };
}

// Card da temporada no Início: selo, método, próximo prêmio e quanto falta.
// Some quando tudo já foi resgatado; avisa prêmio conquistado expirando.
export async function cardTemporadaInicio() {
  const t = await temporadaAtual();
  if (!t) return '';
  const { j } = t;
  const p = progresso(j);
  const dias = diasRestantes(t.fim);
  const mes = new Date(`${t.inicio}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long' });
  const g = Object.fromEntries(t.premios.gratis.map((x) => [x.id, x]));
  const marcos = [
    { ok: p.feitas >= g.ia.meta, titulo: g.ia.titulo, falta: Math.max(0, g.ia.meta - p.feitas) },
    { ok: p.ilhaOk && C.premiado(`pro:temporada:${t.id}`), titulo: g.pro.titulo, falta: Math.max(0, p.nGratis - p.feitasGratis), resgatar: p.ilhaOk },
    { ok: p.feitas >= g.bau.meta && C.premiado(`bau:temporada:${t.id}`), titulo: g.bau.titulo, falta: Math.max(0, g.bau.meta - p.feitas), resgatar: p.feitas >= g.bau.meta },
  ];
  const prox = marcos.find((x) => !x.ok);
  const expirando = C.premiosConquistados().find((x) => x.expira_em && Date.parse(x.expira_em) - Date.now() <= 7 * 86400000);
  if (!prox && !expirando) return '';
  const linha = expirando
    ? 'Prêmio esperando resgate.'
    : prox.resgatar ? 'Prêmio pronto pra resgatar.'
    : prox.falta === 1 ? 'Falta 1 etapa pro próximo prêmio.' : `Faltam ${prox.falta} etapas pro próximo prêmio.`;
  return `<a class="card temporada-inicio" href="#/em-alta">
    <span class="hj-ic arte" aria-hidden="true">${img('assets/midia/temporada/em-alta-trofeu.webp', 'assets/midia/temporada/em-alta-trofeu-640.webp', '')}</span>
    <span><small class="rotulo">${ic('trophy', 'p')} Em alta · ${dias === 1 ? 'último dia' : `${dias} dias`}</small>
      <b>${esc(t.metodo?.titulo || t.titulo)}</b><small class="hj-sub">${esc(linha)}</small></span>
    <span class="hj-seta" aria-hidden="true">${ic('arrow-right')}</span></a>`;
}
