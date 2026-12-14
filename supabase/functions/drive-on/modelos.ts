// Modelos do Gemini: ordem por ação (e a ordem leve do anônimo), preços, a chamada em streaming
// com fallback, a fila com descanso e o cálculo de custo. Importa de base.ts e briefing.ts (prazo).
import { GEMINI } from './base.ts';
import { tempoRestanteMs } from './briefing.ts';

// Ordem dos modelos (DECISÃO no LOG-V3, Ajustes 3 · Parte 3D, medida no nível grátis da chave): o 3.5 Flash Lite é o principal
// (1º pedaço em 0,7 a 1,8 s). O 3.6 Flash é o reserva mais rápido enquanto tem cota (1º pedaço em 1,5 a 2,1 s; o grátis dá 20 pedidos
// por dia); sem cota, ele volta 429 na hora e descansa, e o 3.1 Flash Lite (1º pedaço em 2,3 a 17 s, cota maior) assume.
// O 3.8 Flash fica por último: no grátis ele deu 503 ou 429 (20 pedidos por dia) em quase todas as medições.
// Fase 3 (item 10): só a LP começa no 3.8 Flash, o mais capaz — a página é a geração que mais ganha com ele. Os leves continuam
// como reserva, com o mesmo roteamento de hoje. chat, posts, motion e carrossel continuam começando no 3.5 Flash Lite.
// `clonarSite` também usa gerar('lp', ...) e passa a começar no 3.8 — aceito: é geração de página, só de admin.
const ORDEM = ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
const ORDEM_LP = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.1-flash-lite'];
export const MODELOS: Record<string, string[]> = { chat: ORDEM, lp: ORDEM_LP, posts: ORDEM, motion: ORDEM, carrossel: ORDEM };
// Anônimo (sem cadastro): SÓ os modelos leves — o 3.5 Flash Lite primeiro e o 3.1 Flash Lite de reserva.
// Nunca o 3.6 nem o 3.8 Flash (20/dia cada no nível grátis): um visitante não pode esgotar a cota do dia.
// Tem reserva de propósito: nunca travar numa IA só.
export const ORDEM_ANON = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

// US$ por 1 milhão de tokens (entrada, saída com raciocínio, entrada em cache), tabela do Google AI Studio de 07/12/2026
const PRECO: Record<string, [number, number, number]> = {
  'gemini-3.1-flash-lite': [0.25, 1.5, 0.025],
  'gemini-3.5-flash-lite': [0.3, 2.5, 0.03],
  'gemini-3.6-flash': [0.75, 3.75, 0.075],
  'gemini-3.8-flash': [0.75, 3.75, 0.075],
};
const ESPERA_PRIMEIRO_MS = 6000;  // pedido do Pedro: "deve esperar 6 segundos". Sem nenhum pedaço da resposta até aqui = caiu (chat e geradores)
const ESPERA_PEDACO_MS = 12000;   // item 8: depois do 1º pedaço, 12 s sem pedaço novo = travou no meio; corta e cai para o próximo
const DESCANSO_MS = 60000;        // modelo que deu 429, 503 ou ficou 6 s mudo é pulado por 60 s (Parte 3D)
const PRAZO_TOTAL_MS = 140000;    // teto de uma geração isolada; com orçamento da função (item 9), vale o menor dos dois

// ---------- Gemini: 1 chamada em streaming (o 1º pedaço é o "resultado" que a janela espera) ----------
export type Uso = { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number; cachedContentTokenCount?: number };
// uso/custo_usd por tentativa (item 26): tentativa que falhou depois de
// consumir tokens também entra na conta, não só a que deu certo.
type Tentativa = { modelo: string; ok: boolean; ms: number; pb?: number; erro?: string; status_http?: number; erro_detalhe?: string; uso?: Uso; custo_usd?: number };
type ErroModelo = Error & { status_http?: number; erro_detalhe?: string; definitivo?: boolean; uso?: Uso };
// Item 7: erro que não adianta repetir — pedido inválido (400), sem
// permissão (403) e bloqueio de segurança. Repetir em outro modelo ou em
// outra rodada devolve o mesmo erro, multiplicando custo e espera (era até
// 28 chamadas). Erro passageiro (429, 503, 500, rede, silêncio, saída fora
// do esquema) continua com o fallback e as rodadas de sempre.
const FIM_BLOQUEIO = new Set(['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'IMAGE_SAFETY']);
function erroDefinitivo(statusHttp?: number, fim?: string): boolean {
  return statusHttp === 400 || statusHttp === 403 || Boolean(fim && FIM_BLOQUEIO.has(fim));
}

async function chamarModelo(modelo: string, corpo: unknown, esperaPrimeiro: number, prazo: number, falhar: boolean, marca: { pb?: number }) {
  if (falhar) throw new Error('falha forçada (teste do fallback)');
  const ctrl = new AbortController();
  let recebeu = false;
  let uso: Uso = {};
  const t0 = Date.now();
  // Três relógios (itens 8 e 9): 6 s até o 1º pedaço, 12 s sem pedaço novo
  // depois dele (modelo travado no meio) e o prazo absoluto da chamada —
  // que já é o menor entre o teto do tipo (chat: 25 s) e o orçamento único
  // da função. Antes, depois do 1º pedaço só o prazo de 140 s valia.
  const t1 = setTimeout(() => { if (!recebeu) ctrl.abort('sem resposta'); }, esperaPrimeiro);
  const t2 = setTimeout(() => ctrl.abort('prazo'), Math.max(1, prazo - Date.now()));
  let t3: ReturnType<typeof setTimeout> | undefined;
  const armarSilencio = () => {
    clearTimeout(t3);
    t3 = setTimeout(() => ctrl.abort('sem pedaço'), ESPERA_PEDACO_MS);
  };
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:streamGenerateContent?alt=sse`, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'x-goog-api-key': GEMINI, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
    });
    if (!r.ok) {
      // F11: o corpo do erro passa a ser lido para qualquer HTTP, não só
      // 429 — até 200 caracteres, sem lançar se a leitura falhar. O
      // regex PerDay só decide o texto de `erro` quando o status é 429
      // (fix revisão Task 10, I1: um 503 com PerDay no corpo não pode
      // virar 'HTTP 429 cota do dia'); o corpo só vira `erro_detalhe`
      // (é o corpo da resposta de erro do provedor, nunca o prompt
      // enviado, e não tem base64 de foto).
      const corpoErro = await r.text().catch(() => '');
      const erroHttp = new Error(r.status === 429 && /PerDay/i.test(corpoErro) ? 'HTTP 429 cota do dia' : `HTTP ${r.status}`) as ErroModelo;
      erroHttp.status_http = r.status;
      if (erroDefinitivo(r.status)) erroHttp.definitivo = true;
      // Fix revisão Task 10, M1: corpo vazio (ou leitura falhada) não
      // ganha o campo — "sem trecho" é campo ausente, não string vazia.
      if (corpoErro) erroHttp.erro_detalhe = corpoErro.slice(0, 200);
      throw erroHttp;
    }
    if (!r.body) throw new Error(`HTTP ${r.status}`);
    const leitor = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = '', saida = '', fim = '';
    for (;;) {
      const { value, done } = await leitor.read();
      if (done) break;
      if (!recebeu) { recebeu = true; marca.pb = Date.now() - t0; } // 1º pedaço: daqui em diante vale o relógio do silêncio
      armarSilencio();
      buf += value;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const linha = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!linha.startsWith('data:')) continue;
        const d = JSON.parse(linha.slice(5));
        if (d.usageMetadata) uso = d.usageMetadata;
        if (d.error) {
          const erroStream = new Error(`stream: ${d.error.status || d.error.code}`) as ErroModelo;
          const codigo = Number(d.error.code);
          if (Number.isFinite(codigo)) erroStream.status_http = codigo;
          if (erroDefinitivo(codigo) || d.error.status === 'INVALID_ARGUMENT' || d.error.status === 'PERMISSION_DENIED') erroStream.definitivo = true;
          throw erroStream;
        }
        // Bloqueio do prompt antes de qualquer candidato: definitivo.
        const bloqueio = d.promptFeedback?.blockReason;
        if (bloqueio && bloqueio !== 'BLOCKED_REASON_UNSPECIFIED') {
          const erroBloqueio = new Error(`bloqueio: ${bloqueio}`) as ErroModelo;
          erroBloqueio.definitivo = true;
          throw erroBloqueio;
        }
        const c = d.candidates?.[0];
        for (const p of c?.content?.parts || []) if (p.text && !p.thought) saida += p.text;
        if (c?.finishReason) fim = c.finishReason;
      }
    }
    if (!saida.trim() || (fim && fim !== 'STOP')) {
      const erroFim = new Error(!saida.trim() ? `vazio (${fim || 'sem finishReason'})` : `cortado: ${fim}`) as ErroModelo;
      if (erroDefinitivo(undefined, fim)) erroFim.definitivo = true;
      throw erroFim;
    }
    return { texto: saida, uso };
  } catch (e) {
    const erro = new Error(ctrl.signal.aborted ? `abortado: ${ctrl.signal.reason}` : String((e as Error)?.message || e)) as ErroModelo;
    // F11: o catch reembrulha o erro — sem copiar, o status_http e o
    // erro_detalhe anexados acima se perderiam antes de chegar a gerar().
    const origem = e as ErroModelo;
    // Fix revisão Task 10, M2: se o aborto disparou durante a leitura
    // do corpo, a mensagem final é a de aborto — os campos do HTTP
    // (status/detalhe) não valem para ela e não são copiados.
    // M1: erro_detalhe vazio também não é copiado.
    if (!ctrl.signal.aborted) {
      if (typeof origem?.status_http === 'number') erro.status_http = origem.status_http;
      if (origem?.erro_detalhe) erro.erro_detalhe = origem.erro_detalhe;
      if (origem?.definitivo) erro.definitivo = true;
    }
    // Item 26: o uso já coletado do stream vai junto com o erro, para a
    // tentativa que falhou entrar na conta de custo e de tokens.
    if (uso.promptTokenCount || uso.candidatesTokenCount || uso.thoughtsTokenCount) erro.uso = uso;
    throw erro;
  } finally { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); }
}

// Fallback ("experiência do usuário é lei", Parte 3D). Cada modelo tem 1 tentativa:
// - 6 s sem nenhum pedaço da resposta = caiu: o próximo é chamado na hora (os 6 s contam até o 1º pedaço, não até o fim);
// - erro que volta na hora (429, 503, 500, rede, stream cortado): o próximo na hora, sem esperar;
// - saída fora do esquema (`validar` recusa): o próximo na hora.
// Descanso: quem deu 429 ou 503, ou ficou 6 s mudo, vai para o fim da fila por 60 s (memória desta instância da função).
// DECISÃO: ele vai para o fim, não some, para que a pessoa ainda tenha resposta quando só ele estiver de pé.
// Teste (só administrador): `falharN` força a queda dos N primeiros da lista configurada, sem pôr ninguém em descanso.
const descanso = new Map<string, number>();
function fila(ordem: string[]) {
  const agora = Date.now();
  const livre = (m: string) => !((descanso.get(m) || 0) > agora);
  return [...ordem.filter(livre), ...ordem.filter((m) => !livre(m))];
}
// Rodadas (ajuste de 08/12, causa do "A IA está cheia agora"): no grátis, o 3.6 e o 3.8 ficam sem a cota do dia e o 3.1 dá 503
// "high demand"; um soluço de 1 s do principal fazia a função desistir em 3 s. Agora, se a rodada inteira cair por erro passageiro
// (503, 429 de minuto, 6 s mudo, stream cortado, saída inválida), espera 1,5 s, 3 s, 5 s… e tenta de novo, até o teto de insistência.
// O 429 da cota do dia sai da rodada e descansa 30 min. A tela nunca vê as rodadas: só a resposta, ou o aviso no fim do teto.
const INSISTIR_MS: Record<string, number> = { chat: 25000, lp: 60000, posts: 60000, motion: 60000, carrossel: 60000 };
const PAUSAS_MS = [1500, 3000, 5000, 5000, 5000, 5000];
const DESCANSO_DIA_MS = 30 * 60000;
export async function gerar(tipo: string, corpo: unknown, validar: (t: string) => unknown, falharN = 0, anon = false, prazoFinal?: number): Promise<
  | { valor: unknown; modelo: string; uso: Uso; tentativas: Tentativa[]; ms: number; cru: string; custoUsd: number }
  | { valor: null; modelo: null; uso: Uso; tentativas: Tentativa[]; ms: number; custoUsd: number }
> {
  const inicio = Date.now();
  // Item 9: o prazo da geração é o menor entre o teto isolado (140 s) e o
  // orçamento único que começou na entrada da função (prazoFinal).
  const prazo = Math.min(inicio + PRAZO_TOTAL_MS, prazoFinal ?? Infinity);
  const teto = inicio + (INSISTIR_MS[tipo] || 25000);
  // Item 8: o chat não espera mais que o teto dele (25 s), nem com o modelo
  // respondendo em pedaços; nos geradores, resposta que avança pode usar o
  // orçamento inteiro, e quem trava no meio cai pelo relógio do silêncio.
  const prazoChamada = tipo === 'chat' ? Math.min(prazo, teto) : prazo;
  const tentativas: Tentativa[] = [];
  // Item 26: uso e custo somados de TODAS as tentativas, inclusive as que
  // falharam depois de consumir tokens.
  const usoTotal: Uso = { promptTokenCount: 0, candidatesTokenCount: 0, thoughtsTokenCount: 0, cachedContentTokenCount: 0 };
  let custoTotal = 0;
  const somarUso = (modelo: string, uso?: Uso) => {
    if (!uso) return 0;
    usoTotal.promptTokenCount = (usoTotal.promptTokenCount || 0) + (uso.promptTokenCount || 0);
    usoTotal.candidatesTokenCount = (usoTotal.candidatesTokenCount || 0) + (uso.candidatesTokenCount || 0);
    usoTotal.thoughtsTokenCount = (usoTotal.thoughtsTokenCount || 0) + (uso.thoughtsTokenCount || 0);
    usoTotal.cachedContentTokenCount = (usoTotal.cachedContentTokenCount || 0) + (uso.cachedContentTokenCount || 0);
    const c = custo(modelo, uso);
    custoTotal += c;
    return c;
  };
  const usoDaTentativa = (uso?: Uso) => (uso && (uso.promptTokenCount || uso.candidatesTokenCount || uso.thoughtsTokenCount) ? uso : undefined);
  // Anônimo: só os leves (ORDEM_ANON). Logado: a ordem do tipo, como antes.
  const ordem = anon ? ORDEM_ANON : MODELOS[tipo];
  const forcados = new Set(ordem.slice(0, falharN));
  const semCota = new Set<string>();
  for (let rodada = 0; rodada <= PAUSAS_MS.length; rodada++) {
    if (rodada > 0) {
      const pausa = PAUSAS_MS[rodada - 1];
      // só abre outra rodada se ainda há modelo que pode voltar e tempo para a pausa + o 1º pedaço
      if (!ordem.some((m) => !semCota.has(m) && !forcados.has(m)) || Date.now() + pausa + ESPERA_PRIMEIRO_MS > teto || Date.now() + pausa + ESPERA_PRIMEIRO_MS > prazo) break;
      await new Promise((ok) => setTimeout(ok, pausa));
    }
    for (const modelo of fila(ordem)) {
      if (semCota.has(modelo) || (rodada > 0 && forcados.has(modelo))) continue;
      if (Date.now() > prazo - 3000) break;
      // Chat: passado o teto de 25 s, nenhuma tentativa nova começa.
      if (tipo === 'chat' && Date.now() >= teto) break;
      const t0 = Date.now();
      const marca: { pb?: number } = {};
      try {
        const esperaPrimeiro = Math.max(1, tempoRestanteMs(ESPERA_PRIMEIRO_MS, prazoChamada));
        const r = await chamarModelo(modelo, corpo, esperaPrimeiro, prazoChamada, forcados.has(modelo), marca);
        let valor: unknown;
        try { valor = validar(r.texto); } catch (e) {
          const custoTentativa = somarUso(modelo, r.uso);
          tentativas.push({ modelo, ok: false, ms: Date.now() - t0, pb: marca.pb, erro: `saída inválida: ${(e as Error).message}`.slice(0, 160), uso: usoDaTentativa(r.uso), custo_usd: custoTentativa });
          descanso.delete(modelo); // está de pé (só errou o esquema): não descansa
          continue;
        }
        const custoTentativa = somarUso(modelo, r.uso);
        tentativas.push({ modelo, ok: true, ms: Date.now() - t0, pb: marca.pb, uso: usoDaTentativa(r.uso), custo_usd: custoTentativa });
        descanso.delete(modelo); // respondeu: volta para o lugar dele na fila
        // F4: `cru` é o texto da IA antes de validar() — é ele que vai para
        // ia_prompt_resposta_v3, não o valor validado.
        return { valor, modelo, uso: usoTotal, tentativas, ms: Date.now() - inicio, cru: r.texto, custoUsd: custoTotal };
      } catch (e) {
        const erro = String((e as Error).message).slice(0, 160);
        const origem = e as ErroModelo;
        const custoTentativa = somarUso(modelo, origem?.uso);
        // F11: copia o HTTP e o trecho do corpo do erro do provedor para
        // a tentativa; o texto de `erro` e o corte de 160 não mudam.
        const tentativa: Tentativa = { modelo, ok: false, ms: Date.now() - t0, pb: marca.pb, erro: rodada ? `r${rodada + 1}: ${erro}` : erro, uso: usoDaTentativa(origem?.uso), custo_usd: custoTentativa };
        if (typeof origem?.status_http === 'number') tentativa.status_http = origem.status_http;
        // Fix revisão Task 10, M1: erro_detalhe vazio não é copiado —
        // "sem trecho" é campo ausente, não string vazia.
        if (origem?.erro_detalhe) tentativa.erro_detalhe = origem.erro_detalhe;
        tentativas.push(tentativa);
        // Item 7: erro definitivo para na hora — sem próximo modelo, sem
        // outra rodada. Quem chamou recebe a falha e devolve a cota.
        if (origem?.definitivo) {
          return { valor: null, modelo: null, uso: usoTotal, tentativas, ms: Date.now() - inicio, custoUsd: custoTotal };
        }
        if (/cota do dia/.test(erro)) { semCota.add(modelo); descanso.set(modelo, Date.now() + DESCANSO_DIA_MS); }
        else if (/HTTP 429|HTTP 503|UNAVAILABLE|RESOURCE_EXHAUSTED|sem resposta|sem pedaço/.test(erro)) descanso.set(modelo, Date.now() + DESCANSO_MS);
        // Prazo estourado: nenhuma tentativa nova cabe no orçamento.
        if (Date.now() >= prazoChamada) break;
      }
    }
    if (Date.now() >= prazoChamada) break;
  }
  return { valor: null, modelo: null, uso: usoTotal, tentativas, ms: Date.now() - inicio, custoUsd: custoTotal };
}

export function custo(modelo: string | null, u: Uso) {
  if (!modelo) return 0;
  const [pi, po, pc] = PRECO[modelo] || [0, 0, 0];
  const cache = u.cachedContentTokenCount || 0;
  const entrada = (u.promptTokenCount || 0) - cache;
  const saida = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
  return (entrada * pi + cache * pc + saida * po) / 1e6;
}
