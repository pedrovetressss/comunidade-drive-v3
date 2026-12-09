// Temporada (parte 3.3, lote 6; planta 1.3): a jornada do mês, com o assunto de IA do momento, e a barra de prêmios grátis e Pro.
// Também os prêmios da sequência (3, 7 e 30 dias). O servidor confere e entrega cada prêmio (schema-v3-temporada.sql);
// a tela só mostra quanto falta e o botão de resgatar.
import { MARCA } from '../marca.js?v=202612090546';
import { esc, ic, img, toast } from '../ui.js?v=202612090546';
import * as C from '../conta.js?v=202612090546';
import * as D from '../dados.js?v=202612090546';
import * as F from './forbia.js?v=202612090546';
import { render } from '../app.js?v=202612090546';
import { cssDaTela } from '../ui.js?v=202612090546';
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

// O passe da temporada: a capa com o número e a contagem, a barra de missões em segmentos e as duas trilhas de
// prêmios (grátis e Pro) em blocos, cada um ganho, o próximo ou trancado. Os prêmios e o resgate são os mesmos de sempre.
const premioBloco = ({ estado, icone, titulo, texto, meta, acao }) => `<li class="passe-premio ${estado}">
    <span class="pp-meta">${meta}</span>
    <span class="pp-ic">${ic(estado === 'ganho' ? 'check' : estado === 'trancado' ? 'lock' : icone)}</span>
    <b>${esc(titulo)}</b><small>${texto}</small>${acao || ''}</li>`;

export async function blocoTemporada() {
  const t = await temporadaAtual();
  if (!t) return '';
  const { j } = t;
  const p = progresso(j);
  const dias = diasRestantes(t.fim);
  const g = Object.fromEntries(t.premios.gratis.map((x) => [x.id, x]));
  const pr = Object.fromEntries(t.premios.pro.map((x) => [x.id, x]));
  const mes = new Date(`${t.inicio}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long' });
  // o próximo prêmio grátis ainda não ganho fica aceso ("o próximo")
  const fases = [
    { ok: p.feitas >= g.ia.meta, icone: 'sparkles', titulo: g.ia.titulo, meta: `${g.ia.meta} missões`,
      texto: p.feitas >= g.ia.meta ? `${esc(g.ia.texto)} · já vale hoje` : `${esc(g.ia.texto)} · ${falta(g.ia.meta - p.feitas, 'missão', 'missões')}` },
    { ok: p.ilhaOk, icone: 'zap', titulo: g.pro.titulo, meta: 'ilha grátis',
      texto: `ao conquistar a ilha ${esc(p.ilhasGratis)}${p.ilhaOk ? '' : ` · ${falta(p.nGratis - p.feitasGratis, 'missão', 'missões')}`}`,
      acao: p.ilhaOk ? botao(`pro:temporada:${t.id}`, 'Resgatar') : '' },
    { ok: p.feitas >= g.bau.meta, icone: 'gift', titulo: g.bau.titulo, meta: `${g.bau.meta} missões`,
      texto: p.feitas >= g.bau.meta ? esc(g.bau.texto) : `${esc(g.bau.texto)} · ${falta(g.bau.meta - p.feitas, 'missão', 'missões')}`,
      acao: p.feitas >= g.bau.meta ? botao(`bau:temporada:${t.id}`, 'Abrir o baú', ` data-jornada="${esc(j.id)}"`) : '' },
  ];
  const prox = fases.findIndex((f) => !f.ok);
  const gratis = C.pro() ? '' : `<div class="passe-linha gratis"><span class="passe-rot">Grátis</span>
      <ol>${fases.map((f, k) => premioBloco({ ...f, estado: f.ok ? 'ganho' : k === prox ? 'proximo' : 'aberto' })).join('')}</ol></div>`;
  const pro = `<div class="passe-linha pro"><span class="passe-rot">${ic('zap', 'p')}Passe Pro</span>
      <ol>${premioBloco({ estado: C.pro() ? 'ganho' : 'trancado', icone: 'map', titulo: pr.ilhas.titulo, texto: esc(pr.ilhas.texto), meta: 'Pro' })}
      ${premioBloco({ estado: C.pro() ? 'ganho' : 'trancado', icone: 'package', titulo: pr.pacote.titulo, texto: esc(pr.pacote.texto), meta: 'Pro',
        acao: C.pro() ? `<button class="btn pequeno" data-pacote-temporada="${esc(j.id)}">${ic('download')}Baixar</button>` : '' })}</ol>
      ${C.pro() ? '' : `<a class="btn acao passe-cta" href="#/planos">${ic('lock-open')}Liberar o Passe Pro</a>`}</div>`;
  const segs = p.ms.map((m) => `<i${C.feito('missao', m.id) ? ' class="ok"' : ''}></i>`).join('');
  return `<section class="secao temporada passe">
    <div class="passe-hero">
      <div class="passe-fundo">${img(j.capa, v640(j.capa), '', { eager: true })}</div>
      <div class="passe-corpo">
        <div class="passe-topo"><span class="passe-selo">${ic('trophy', 'p')}Temporada ${t.n} · ${esc(mes)}</span>
          <span class="passe-tempo">${ic('timer', 'p')}${dias === 1 ? 'Último dia' : `Faltam ${dias} dias`}</span></div>
        <h2>${esc(t.titulo)}</h2><p>${esc(j.subtitulo)}</p>
        <div class="passe-nivel"><span><b>${p.feitas}</b>/${p.ms.length} missões</span><span class="passe-segs" aria-hidden="true">${segs}</span></div>
        <div class="acoes"><a class="btn acao" href="#/jornada/${j.id}">${p.feitas ? 'Continuar' : 'Começar'}${ic('arrow-right')}</a></div>
      </div></div>
    <div class="passe-trilhas">${gratis}${pro}</div></section>`;
}

// Prêmios da sequência (conquistas.json): 3 dias vale enquanto durar; 7 e 30 dias, pelo melhor recorde, com resgate
export function premiosSequencia(conq) {
  if (C.pro() || !conq.sequencia.premios) return '';
  const s = C.sequencia();
  const melhor = C.E.perfil?.melhor_streak || 0;
  return `<div class="premios-trilha seq-premios"><h3>Prêmios da sequência</h3><ol>${conq.sequencia.premios.map((x) => {
    if (x.premio === 'ia') return linha(s >= x.dias, `${x.dias} dias: ${x.titulo}`, s >= x.dias ? `${esc(x.texto)} · já vale hoje` : `${esc(x.texto)} · ${falta(x.dias - s, 'dia', 'dias')}`);
    const ok = melhor >= x.dias;
    return linha(ok, `${x.dias} dias: ${x.titulo}`, ok ? esc(x.texto) : `${esc(x.texto)} · ${falta(x.dias - Math.max(s, 0), 'dia', 'dias')}`,
      ok ? botao(x.premio, x.premio.startsWith('bau') ? 'Abrir o baú' : 'Resgatar') : '');
  }).join('')}</ol></div>`;
}

// Pacote da temporada (Pro): os prompts e comandos da jornada num arquivo, montado no navegador com os mesmos dados da tela
async function baixarPacote(jornadaId) {
  const j = await D.jornada(jornadaId);
  const L = [`# ${j.titulo} · pacote da temporada · ${MARCA.nome}`, '', 'Troque o que está entre colchetes pelos seus dados antes de colar.', ''];
  for (const i of j.ilhas) {
    L.push(`## ${i.titulo}`, '');
    for (const m of i.missoes) {
      L.push(`### Missão ${m.numero}: ${m.titulo}`, '', `Resultado: ${m.resultado}.`, '');
      (m.conteudo?.passos || []).forEach((p, k) => {
        L.push(`${k + 1}. ${p.texto}`, '');
        if (p.comando) L.push('```bash', p.comando, '```', '');
        if (p.prompt) L.push('```', p.prompt, '```', '');
      });
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([L.join('\n')], { type: 'text/markdown;charset=utf-8' }));
  a.download = `temporada-${j.id}.md`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Pacote da temporada baixado.', 'download');
}

document.addEventListener('click', async (e) => {
  const pk = e.target.closest('[data-pacote-temporada]');
  if (pk) { if (C.pro()) baixarPacote(pk.dataset.pacoteTemporada); else location.hash = '#/planos'; return; }
  const b = e.target.closest('[data-premio]');
  if (!b) return;
  const premio = b.dataset.premio;
  if (premio.startsWith('bau:')) {
    const B = await import('./bau.js?v=202612090546');
    const jornada = b.dataset.jornada || (await F.proximaMissao())?.jornada?.id;
    B.mostrarBauPremio(premio, premio.includes('temporada') ? 'Prêmio da temporada' : 'Prêmio da sequência · 7 dias', jornada);
    return;
  }
  b.disabled = true;
  try {
    const r = await C.resgatarPremio(premio);
    toast(`3 dias de Pro ligados, até ${new Date(r.pro_ate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}. Tudo aberto.`, 'sparkles');
    render();
  } catch (erro) { toast(esc(erro.message), 'triangle-alert'); b.disabled = false; }
});
