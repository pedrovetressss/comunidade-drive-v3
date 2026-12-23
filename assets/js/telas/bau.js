// Baú por classe (pacote aprovado): comum vem de ilha grátis conquistada, com
// teto de créditos e sem dobro; especial vem dos marcos de começo, meio e fim
// da Jornada — a Engenharia de IA só entra nas opções do marco do fim.
// As opções vêm do servidor (opcoes_bau_v3); sem o backend novo, cai para as
// opções dos dados. Quem está em Pro temporário abre baú normalmente: o
// conteúdo liberado fica para sempre. Só o Pro pago não precisa de baú.
import { esc, ic, modal, toast } from '../ui.js?v=202612232400';
import * as C from '../conta.js?v=202612232400';
import * as D from '../dados.js?v=202612232400';
import { render } from '../app.js?v=202612232400';
import { cssDaTela } from '../ui.js?v=202612232400';
await cssDaTela(import.meta.url);

const ROTULO_CLASSE = { comum: 'Bônus de ilha conquistada', especial: 'Bônus especial da Jornada' };

function escolher({ rotulo, opcoes, texto, liberar }) {
  const fechar = modal(`<div class="modal-corpo bau">
      <span class="rotulo">${esc(rotulo)}</span>
      <h2>${ic('gift', 'p')} Abra o seu bônus</h2>
      <p class="mudo">${texto}</p>
      <div class="bau-opcoes">${opcoes.map((o) => `<label class="card bau-op"><input type="radio" name="bau-escolha" value="${esc(o.tipo)}:${esc(o.ref)}">
        <span><small>${esc(o.de || '')}</small><b>${esc(o.titulo)}</b></span></label>`).join('')}</div>
      <p class="erro" role="alert" hidden></p>
      <div class="acoes"><button class="btn acao" data-bau-ok disabled>Liberar para sempre</button><button class="btn fantasma" data-fechar>Depois</button></div></div>`, { classe: 'festa' });
  const raiz = document.querySelector('.modal .bau');
  raiz.addEventListener('change', () => { raiz.querySelector('[data-bau-ok]').disabled = !raiz.querySelector('input:checked'); });
  raiz.querySelector('[data-bau-ok]').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const escolha = raiz.querySelector('input:checked').value;
      await liberar(escolha);
      fechar();
      const nome = opcoes.find((o) => `${o.tipo}:${o.ref}` === escolha)?.titulo;
      toast(`Liberado para sempre: <b>${esc(nome || 'conteúdo do Pro')}</b>.`, 'gift');
      render();
    } catch (erro) { const p = raiz.querySelector('.erro'); p.hidden = false; p.textContent = erro.message; e.target.disabled = false; }
  });
}

// Prêmio com prova: a etapa fecha a ilha, mas o crédito só libera depois de
// uma criação conferida no Agente. Sem print nem link como prova.
export function explicarPendenteProva() {
  modal(`<div class="modal-corpo bau">
      <span class="rotulo">Quase lá</span>
      <h2>${ic('gift', 'p')} Falta uma criação para liberar o bônus</h2>
      <p class="mudo">Você conquistou a ilha. Para o bônus abrir, falta <b>uma criação conferida no Agente</b>: gere uma página, um carrossel, um vídeo ou posts e o crédito libera sozinho, sem print e sem link.</p>
      <div class="acoes"><a class="btn acao" href="#/ia/pagina" data-fechar>Criar no Agente${ic('arrow-right', 'p')}</a><button class="btn fantasma" data-fechar>Depois</button></div></div>`, { classe: 'festa' });
}

// Visitante não resgata: guarda o prêmio, cria a conta no Perfil e volta ao Em alta.
function pedirConta(premio) {
  if (premio) C.guardarPremioPendente(premio);
  location.hash = '#/perfil';
  toast('Crie sua conta grátis para resgatar. Seu prêmio fica guardado e você volta para ele.', 'gift', 6000);
  return false;
}

async function opcoesDosDados(jornadaId) {
  // Presentes da gamificacao primeiro: alto desejo, porta de entrada
  // (Negocios: achado no Google/IAs; Projetos: Garimpo). Liberam pelo bau,
  // pelo mesmo credito de ilha conquistada; o resto continua Pro.
  const presentes = [
    { tipo: 'negocio', ref: 'google-maps-e-ias', titulo: 'Seu negócio achado no Google e nas respostas das IAs', de: 'Presente · Negócios com IA' },
    { tipo: 'projeto', ref: 'garimpo', titulo: 'Ache negócios sem site no Google', de: 'Presente · Projetos prontos' },
  ].filter((o) => !C.liberado(o.tipo, o.ref));
  const { jornadas } = await D.jornadas();
  const ordem = [...jornadas.filter((j) => j.id === jornadaId), ...jornadas.filter((j) => j.id !== jornadaId)];
  const vistos = new Set();
  const resto = ordem.flatMap((j) => j.bau || []).filter((o) => {
    const k = `${o.tipo}:${o.ref}`;
    if (vistos.has(k) || C.liberado(o.tipo, o.ref)) return false;
    vistos.add(k); return true;
  }).filter((o) => !presentes.some((x) => x.tipo === o.tipo && x.ref === o.ref));
  return [...presentes, ...resto].slice(0, 3);
}

// Abre o baú de uma classe usando os créditos reais do servidor.
export async function mostrarBauClasse(classe, { marco = null, premio = null, jornadaId = null, rotulo = null } = {}) {
  if (C.proPago()) return false;
  if (C.visitante()) return pedirConta(premio);
  const cred = C.creditosBau();
  if (cred.pendente_prova && !(cred[classe] > 0)) { explicarPendenteProva(); return true; }
  let opcoes = null;
  try { opcoes = await C.opcoesBau(classe, marco); }
  catch (erro) { console.warn('Opções do baú pelo servidor indisponíveis; usando os dados.', erro); }
  if (!Array.isArray(opcoes) || !opcoes.length) opcoes = await opcoesDosDados(jornadaId);
  // Presentes primeiro tambem quando as opcoes vem do servidor.
  const presentes = [
    { tipo: 'negocio', ref: 'google-maps-e-ias', titulo: 'Seu negócio achado no Google e nas respostas das IAs', de: 'Presente · Negócios com IA' },
    { tipo: 'projeto', ref: 'garimpo', titulo: 'Ache negócios sem site no Google', de: 'Presente · Projetos prontos' },
  ].filter((o) => !C.liberado(o.tipo, o.ref));
  opcoes = [...presentes, ...opcoes.filter((o) => !presentes.some((x) => x.tipo === o.tipo && x.ref === o.ref))];
  opcoes = opcoes.filter((o) => !C.liberado(o.tipo, o.ref));
  if (!opcoes.length) { toast('Você já liberou tudo o que este bônus tem.', 'gift'); return false; }
  const creditos = cred[classe] || 0;
  const texto = classe === 'especial'
    ? `Escolha <b>1 conteúdo</b> do Pro. Fica liberado para sempre.${marco === 'fim' ? '' : ' A Engenharia de IA entra nas opções só no marco do fim da Jornada.'}`
    : `Escolha <b>1 conteúdo</b> do Pro. Fica liberado para sempre.${creditos > 1 ? ` Você tem ${creditos} créditos de bônus guardados.` : ''}`;
  escolher({
    rotulo: rotulo || ROTULO_CLASSE[classe] || 'Seu bônus',
    opcoes, texto,
    liberar: async (escolha) => { await C.abrirBauClasse(classe, escolha, marco); },
  });
  return true;
}

// Compatibilidade: ilha conquistada (celebrar/jornada) é crédito comum.
export async function mostrarBau(ilhaId) {
  if (C.proPago() || C.bauAberto(ilhaId)) return false;
  const { jornadas } = await D.jornadas();
  const j = jornadas.find((x) => x.ilhas.some((i) => i.id === ilhaId));
  const ilha = j?.ilhas.find((i) => i.id === ilhaId);
  if (!ilha) return false;
  return mostrarBauClasse('comum', { jornadaId: j.id, rotulo: `Ilha conquistada · ${ilha.titulo}` });
}

// Prêmio da temporada ou da sequência: mesmo baú comum, com o prêmio guardado
// para o visitante voltar depois de criar a conta.
export async function mostrarBauPremio(premio, rotulo, jornadaId) {
  if (C.proPago()) return false;
  if (C.visitante()) return pedirConta(premio);
  // O prêmio primeiro vira crédito comum no servidor (com prova); só então abre a escolha.
  if (!C.premiado(premio)) {
    try { await C.resgatarPremio(premio); }
    catch (erro) { toast(esc(erro.message), 'triangle-alert'); return true; }
  }
  return mostrarBauClasse('comum', { premio, jornadaId, rotulo });
}

// Botão de bônus pendente com os créditos reais (Jornada e Em alta).
export function botaoBauPendente() {
  if (C.proPago()) return '';
  const cred = C.creditosBau();
  const total = (cred.comum || 0) + (cred.especial || 0);
  if (cred.pendente_prova && !total) {
    return `<button class="card bau-pendente" data-bau-prova>${ic('gift', 'g')}<span><b>Seu bônus está quase liberado</b><small>Falta uma criação conferida no Agente para ele abrir.</small></span>${ic('chevron-right')}</button>`;
  }
  if (!total) return '';
  const classe = cred.especial > 0 ? 'especial' : 'comum';
  const marco = classe === 'especial' ? (cred.marcos_disponiveis?.[0] || null) : null;
  return `<button class="card bau-pendente" data-bau-classe="${classe}"${marco ? ` data-bau-marco="${esc(marco)}"` : ''}>${ic('gift', 'g')}<span><b>${total === 1 ? 'Seu bônus está esperando' : `Você tem ${total} bônus esperando`}</b><small>Escolha o conteúdo Pro que ele libera para sempre.</small></span>${ic('chevron-right')}</button>`;
}

document.addEventListener('click', (e) => {
  const prova = e.target.closest('[data-bau-prova]');
  if (prova) { explicarPendenteProva(); return; }
  const b = e.target.closest('[data-bau-classe]');
  if (b) mostrarBauClasse(b.dataset.bauClasse, { marco: b.dataset.bauMarco || null });
});
