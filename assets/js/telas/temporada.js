// Temporada (parte 3.3, lote 6; planta 1.3): a jornada do mês, com o assunto de IA do momento, e a barra de prêmios grátis e Pro.
// Também os prêmios da sequência (3, 7 e 30 dias). O servidor confere e entrega cada prêmio (schema-v3-temporada.sql);
// a tela só mostra quanto falta e o botão de resgatar.
import { MARCA } from '../marca.js?v=202612090228';
import { esc, ic, img, toast } from '../ui.js?v=202612090228';
import * as C from '../conta.js?v=202612090228';
import * as D from '../dados.js?v=202612090228';
import * as F from './forbia.js?v=202612090228';
import { render } from '../app.js?v=202612090228';
import { cssDaTela } from '../ui.js?v=202612090228';
await cssDaTela(import.meta.url);

const hojeBR = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const v640 = (src) => String(src || '').replace(/\.webp$/, '-640.webp');

export async function temporadaAtual() {
  const T = await D.temporadas();
  const h = hojeBR();
  const t = T.temporadas.filter((x) => x.inicio <= h && h <= x.fim).sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
  const j = t && await D.jornada(t.jornada);
  return j ? { ...t, j, premios: T.premios } : null;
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

export async function blocoTemporada() {
  const t = await temporadaAtual();
  if (!t) return '';
  const { j } = t;
  const p = progresso(j);
  const prox = p.ms.find((m) => !C.feito('missao', m.id) && C.ilhaAberta(D.ilhaDe(j, m)));
  const dias = diasRestantes(t.fim);
  const g = Object.fromEntries(t.premios.gratis.map((x) => [x.id, x]));
  const pr = Object.fromEntries(t.premios.pro.map((x) => [x.id, x]));
  const gratis = C.pro() ? '' : `<div class="premios-trilha"><h3>Grátis</h3><ol>
      ${linha(p.feitas >= g.ia.meta, g.ia.titulo, p.feitas >= g.ia.meta ? `${esc(g.ia.texto)} · já vale hoje` : `${esc(g.ia.texto)} · ${falta(g.ia.meta - p.feitas, 'missão', 'missões')}`)}
      ${linha(p.ilhaOk, g.pro.titulo, `ao conquistar a ilha ${esc(p.ilhasGratis)}${p.ilhaOk ? '' : ` · ${falta(p.nGratis - p.feitasGratis, 'missão', 'missões')}`}`, p.ilhaOk ? botao(`pro:temporada:${t.id}`, 'Resgatar') : '')}
      ${linha(p.feitas >= g.bau.meta, g.bau.titulo, p.feitas >= g.bau.meta ? esc(g.bau.texto) : `${esc(g.bau.texto)} · ${falta(g.bau.meta - p.feitas, 'missão', 'missões')}`,
        p.feitas >= g.bau.meta ? botao(`bau:temporada:${t.id}`, 'Abrir o baú', ` data-jornada="${esc(j.id)}"`) : '')}</ol></div>`;
  const pro = `<div class="premios-trilha pro"><h3>Pro</h3><ol>
      ${linha(C.pro(), pr.ilhas.titulo, esc(pr.ilhas.texto))}
      ${linha(C.pro(), pr.pacote.titulo, esc(pr.pacote.texto), C.pro() ? `<button class="btn pequeno" data-pacote-temporada="${esc(j.id)}">${ic('download')}Baixar</button>` : '')}</ol>
      ${C.pro() ? '' : `<a class="btn pequeno fantasma" href="#/planos">Ver o Pro${ic('arrow-right')}</a>`}</div>`;
  return `<section class="secao temporada">
    <div class="card largo temporada-card">
      <div class="midia">${img(j.capa, v640(j.capa), j.titulo, { eager: true })}</div>
      <div class="largo-corpo"><span class="rotulo">${ic('trophy', 'p')} Temporada do mês · ${dias === 1 ? 'último dia' : `faltam ${dias} dias`}</span>
        <h2>${esc(t.titulo)}</h2><p class="mudo">${esc(j.subtitulo)}</p>
        <p class="fraco">${p.feitas} de ${p.ms.length} missões</p>${F.barra(p.feitas, p.ms.length)}
        <div class="acoes"><a class="btn acao" href="${prox ? `#/jornada/${j.id}/${prox.numero}` : `#/jornada/${j.id}`}">${p.feitas ? 'Continuar' : 'Começar'}${ic('arrow-right')}</a>
          <a class="btn fantasma" href="#/jornada/${j.id}">Ver a jornada</a></div></div></div>
    <div class="premios">${gratis}${pro}</div></section>`;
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
    const B = await import('./bau.js?v=202612090228');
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
