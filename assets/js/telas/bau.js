// Baú (parte 3.3, planta 1.3): conquistou a ilha, escolhe 1 entre 3 conteúdos Pro da jornada (2 na primeira semana), liberado para sempre.
// O mesmo baú abre como prêmio da temporada (5 missões) e da sequência (7 dias): 1 conteúdo.
// Quem já é Pro não precisa de baú: tudo já está aberto.
import { esc, ic, modal, toast } from '../ui.js?v=202612161531';
import * as C from '../conta.js?v=202612161531';
import * as D from '../dados.js?v=202612161531';
import { render } from '../app.js?v=202612161531';
import { cssDaTela } from '../ui.js?v=202612161531';
await cssDaTela(import.meta.url);

function escolher({ rotulo, opcoes, max, liberar }) {
  const fechar = modal(`<div class="modal-corpo bau">
      <span class="rotulo">${esc(rotulo)}</span>
      <h2>${ic('gift', 'p')} Abra o seu bônus</h2>
      <p class="mudo">Escolha ${max === 2 ? '2 conteúdos' : '1 conteúdo'} do Pro. Fica liberado para sempre.</p>
      <div class="bau-opcoes">${opcoes.map((o) => `<label class="card bau-op"><input type="checkbox" value="${esc(o.tipo)}:${esc(o.ref)}">
        <span><small>${esc(o.de)}</small><b>${esc(o.titulo)}</b></span></label>`).join('')}</div>
      <p class="erro" role="alert" hidden></p>
      <div class="acoes"><button class="btn acao" data-bau-ok disabled>Liberar</button><button class="btn fantasma" data-fechar>Depois</button></div></div>`, { classe: 'festa' });
  const raiz = document.querySelector('.modal .bau');
  const marcados = () => [...raiz.querySelectorAll('input:checked')].map((x) => x.value);
  raiz.addEventListener('change', () => {
    const m = marcados();
    raiz.querySelectorAll('input:not(:checked)').forEach((x) => { x.disabled = m.length >= max; });
    raiz.querySelector('[data-bau-ok]').disabled = !m.length;
  });
  raiz.querySelector('[data-bau-ok]').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const escolhas = marcados();
      await liberar(escolhas);
      fechar();
      const nomes = escolhas.map((v) => opcoes.find((o) => `${o.tipo}:${o.ref}` === v)?.titulo).filter(Boolean);
      toast(`Liberado para sempre: <b>${nomes.map(esc).join('</b> e <b>')}</b>.`, 'gift');
      render();
    } catch (erro) { const p = raiz.querySelector('.erro'); p.hidden = false; p.textContent = erro.message; e.target.disabled = false; }
  });
}

export async function mostrarBau(ilhaId) {
  if (C.pro() || C.bauAberto(ilhaId)) return false;
  const { jornadas } = await D.jornadas();
  const j = jornadas.find((x) => x.ilhas.some((i) => i.id === ilhaId));
  const ilha = j?.ilhas.find((i) => i.id === ilhaId);
  const opcoes = (j?.bau || []).filter((o) => !C.liberado(o.tipo, o.ref));
  if (!ilha || !opcoes.length) return false;
  escolher({ rotulo: `Fase conquistada · ${ilha.titulo}`, opcoes, max: Math.min(C.primeiraSemana() ? 2 : 1, opcoes.length),
    liberar: (escolhas) => C.abrirBau(ilhaId, escolhas) });
  return true;
}

// Baú de prêmio: as opções vêm primeiro da jornada indicada (a da temporada, ou a que a pessoa está fazendo), depois das outras
export async function mostrarBauPremio(premio, rotulo, jornadaId) {
  if (C.pro() || C.premiado(premio)) return false;
  const { jornadas } = await D.jornadas();
  const ordem = [...jornadas.filter((j) => j.id === jornadaId), ...(premio.includes('temporada') ? [] : jornadas.filter((j) => j.id !== jornadaId))];
  const vistos = new Set();
  const opcoes = ordem.flatMap((j) => j.bau || []).filter((o) => {
    const k = `${o.tipo}:${o.ref}`;
    if (vistos.has(k) || C.liberado(o.tipo, o.ref)) return false;
    vistos.add(k); return true;
  }).slice(0, 3);
  if (!opcoes.length) { toast('Você já liberou tudo o que este bônus tem.', 'gift'); return false; }
  escolher({ rotulo, opcoes, max: 1, liberar: (escolhas) => C.resgatarPremio(premio, escolhas[0]) });
  return true;
}
