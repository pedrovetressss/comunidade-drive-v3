// Temporada (parte 3.3, lote 6; planta 1.3): a jornada do mês, com o assunto de IA do momento, e a barra de prêmios grátis e Pro.
// Também os prêmios da sequência (3, 7 e 30 dias). O servidor confere e entrega cada prêmio (schema-v3-temporada.sql);
// a tela só mostra quanto falta e o botão de resgatar.
import { esc, ic, img, toast } from '../ui.js?v=202612170526';
import * as C from '../conta.js?v=202612170526';
import * as D from '../dados.js?v=202612170526';
import * as F from './forbia.js?v=202612170526';
import { render, marcarTopoSujo } from '../app.js?v=202612170526';
import { cssDaTela } from '../ui.js?v=202612170526';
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
  if (C.visitante()) return `<a class="btn pequeno" href="#/cadastro">Criar conta e resgatar</a>`;
  return `<button class="btn pequeno" data-premio="${esc(premio)}"${extra}>${esc(rotulo)}</button>`;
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
  // o próximo prêmio grátis ainda não ganho fica aceso ("o próximo")
  const fases = [
    { ok: p.feitas >= g.ia.meta, icone: 'sparkles', titulo: g.ia.titulo, meta: 'Utilidade', prog: [p.feitas, g.ia.meta],
      texto: p.feitas >= g.ia.meta ? `${esc(g.ia.texto)} · já vale hoje` : esc(g.ia.texto), gatilho: 'nas primeiras etapas' },
    { ok: p.ilhaOk, icone: 'zap', titulo: g.pro.titulo, meta: 'Acesso', prog: [p.feitasGratis, p.nGratis],
      texto: `ao conquistar a ilha ${esc(p.ilhasGratis)}`,
      acao: p.ilhaOk ? botao(`pro:temporada:${t.id}`, 'Resgatar') : '', gatilho: 'ao conquistar a ilha grátis' },
    { ok: p.feitas >= g.bau.meta, icone: 'gift', titulo: g.bau.titulo, meta: 'Bônus', prog: [p.feitas, g.bau.meta],
      texto: esc(g.bau.texto),
      acao: p.feitas >= g.bau.meta ? botao(`bau:temporada:${t.id}`, 'Abrir o bônus', ` data-jornada="${esc(j.id)}"`) : '', gatilho: 'ao avançar nas etapas', arte: 'assets/midia/temporada/bau-gratis.webp' },
  ];
  const prox = fases.findIndex((f) => !f.ok);
  const M = 'assets/midia/temporada/';
  const gratis = C.pro() ? '' : `<div class="passe-linha gratis"><div class="passe-rot com-arte">${img(`${M}bau-gratis.webp`, `${M}bau-gratis-640.webp`, '')}<span><b>Recompensas das etapas</b><small>Grátis: faça as etapas e ganhe</small></span></div>
      <ol>${fases.map((f, k) => premioBloco({ ...f, estado: f.ok ? 'ganho' : k === prox ? 'proximo' : 'aberto' })).join('')}</ol></div>`;
  // Apresentação aprovada pelo Pedro (14/12): o destaque da temporada é o Pro, e dentro dele o
  // método do mês — a vantagem mais útil na vida real (nesta temporada, vender vídeos animados
  // para empresas). Hero e Passe Pro vendem o método com os textos que já estão nos dados;
  // a trilha grátis continua igual por dentro, só entra depois e menor. Prêmio e resgate: os mesmos.
  const metodoTitulo = t.metodo?.titulo || pr.metodo.titulo;
  const metodoLinha = t.metodo?.linha || pr.metodo.texto;
  const proximo = fases.find((f) => !f.ok);
  const proximoMarco = proximo?.titulo || metodoTitulo;
  const proximoGatilho = proximo?.gatilho || 'no Passe Pro';
  // O Passe Pro: a arte do passe, o método do mês em destaque (com a própria arte) e as ilhas Pro
  const pro = `<div class="passe-linha pro"><div class="passe-rot com-arte">${img(`${M}passe-pro.webp`, `${M}passe-pro-640.webp`, '')}
      <span><b>Passe Pro</b><small>${C.pro() ? 'Ativo: tudo da temporada aberto' : 'Vem em qualquer plano Pro'}</small></span>
      ${C.pro() ? '' : `<a class="btn acao passe-cta" href="#/planos">${ic('lock-open')}Liberar o Passe Pro</a>`}</div>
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
          <span class="passe-metodo-txt"><span class="passe-metodo-rot">${ic('lock-open', 'p')}Recompensa final · Pro</span>
          <b>${esc(metodoTitulo)}</b><small>${esc(metodoLinha)}</small></span>
          ${C.pro() ? `<a class="btn pequeno" href="#/temporada/metodo">Abrir o método${ic('arrow-right')}</a>`
            : `<span class="pp-tranca">${ic('lock', 'p')}Abre no Pro</span>`}</div>
        <div class="passe-progresso"><span>Próximo marco <b>${esc(proximoMarco)}</b> <small>${esc(proximoGatilho)}</small></span>
          <div class="passe-nivel" role="progressbar" aria-valuemin="0" aria-valuemax="${p.ms.length}" aria-valuenow="${p.feitas}" aria-label="Progresso da temporada"><span class="passe-segs" aria-hidden="true">${segs}</span></div></div>
        <div class="acoes"><a class="btn acao" href="#/jornada/${j.id}">${p.feitas ? 'Continuar' : 'Começar'}${ic('arrow-right')}</a></div>
      </div></div>
    <div class="passe-trilha-cab"><h3>Recompensas</h3></div><div class="passe-trilhas">${pro}${gratis}</div></section>`;
}

// Prêmios da sequência (conquistas.json): 3 dias vale enquanto durar; 7 e 30 dias, pelo melhor recorde, com resgate
export function premiosSequencia(conq) {
  if (C.pro() || !conq.sequencia.premios) return '';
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
  const b = e.target.closest('[data-premio]');
  if (!b) return;
  const premio = b.dataset.premio;
  if (premio.startsWith('bau:')) {
    const B = await import('./bau.js?v=202612170526');
    const jornada = b.dataset.jornada || (await F.proximaMissao())?.jornada?.id;
    B.mostrarBauPremio(premio, premio.includes('temporada') ? 'Recompensa da temporada' : 'Recompensa da sequência · 7 dias', jornada);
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
  const mt = t.metodo || {};
  const n = mt.negocio ? await D.modeloNegocio(mt.negocio) : null;
  const titulo = mt.titulo || (n ? `Venda ${n.nome.toLowerCase()}` : t.titulo);
  const M = 'assets/midia/temporada/';
  if (!C.pro()) {
    return { titulo, html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/em-alta', 'Em alta'), titulo, objetivo: mt.linha || (n && n.linha) || '', midia: img(`${M}metodo.webp`, `${M}metodo-640.webp`, titulo, { eager: true }) })}
      ${F.porta('pro')}</div></div>` };
  }
  const precos = mt.precos || n?.preco || [];
  const passos = mt.passos || (n ? n.primeiro_cliente.map((x, k) => ({ titulo: `Passo ${k + 1}`, texto: x })).concat(n.prompt ? [{ titulo: 'A primeira mensagem', texto: 'Cole no Claude e troque os colchetes.', prompt: n.prompt }] : []) : []);
  const cuidados = mt.cuidados || n?.cuidados || [];
  return {
    titulo,
    html: `<div class="pagina"><div class="pagina-corpo">
      ${F.capa({ voltarHTML: F.voltar('#/em-alta', `Temporada ${t.n} · método do mês`), titulo, objetivo: mt.linha || n?.linha || '',
        midia: img(`${M}metodo.webp`, `${M}metodo-640.webp`, titulo, { eager: true }), acoes: F.botaoCopiarLink() })}
      ${mt.oferta ? F.bloco('oferta', `<p>${esc(mt.oferta)}</p>`, 'O que oferecer') : ''}
      ${F.bloco('quem', `<p>${esc(mt.quem_paga || n?.quem_paga || '')}</p>`, 'Para quem vender')}
      ${precos.length ? F.bloco('preco', `<ul class="fontes">${precos.map((f) => `<li>${esc(f.texto)} <span class="fraco">${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.fonte)}</a>` : esc(f.fonte || '')}${f.data ? `, ${esc(f.data)}` : ''}</span></li>`).join('')}</ul>`, 'Quanto cobrar') : ''}
      ${F.bloco('passo_a_passo', `<ol class="passos">${passos.map((x, k) => `<li class="passo"><span class="passo-n">${k + 1}</span><div class="passo-txt">
        <h3>${esc(x.titulo)}</h3><p>${esc(x.texto)}</p>${x.prompt ? F.prompt({ texto: x.prompt, rotulo: 'Prompt para o Claude' }) : ''}
        ${x.link ? `<p><a class="btn pequeno" href="${esc(x.link.href)}">${esc(x.link.rotulo)}${ic('arrow-right')}</a></p>` : ''}</div></li>`).join('')}</ol>`, 'Do zero ao primeiro cliente')}
      ${cuidados.length ? F.praticas(cuidados, 'Cuidados') : ''}
    </div></div>`,
  };
}


// Em alta: só a Season real do mês (o que está hypado), sem o mapa da Jornada dentro.
export async function telaEmAlta() {
  const bloco = await blocoTemporada();
  return {
    titulo: 'Em alta',
    html: `<header class="cab"><h1>Em alta</h1><p>O método do mês, com recompensas para quem faz as etapas. Muda todo mês.</p></header>
    ${bloco || '<div class="card vazio"><h2>Nenhuma Season aberta agora</h2><p>A próxima entra no começo do mês. Enquanto isso, siga na <a href="#/jornada">Jornada</a>.</p></div>'}`,
  };
}
