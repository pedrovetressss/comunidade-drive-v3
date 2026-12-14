// Modelos do Gemini: ordem por ação (e a ordem leve do anônimo), preços, a chamada em streaming
// com fallback, a fila com descanso e o cálculo de custo. Importa só de base.ts.
import { GEMINI } from './base.ts';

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
const DESCANSO_MS = 60000;        // modelo que deu 429, 503 ou ficou 6 s mudo é pulado por 60 s (Parte 3D)
const PRAZO_TOTAL_MS = 140000;    // a função tem 150 s de relógio

// ---------- Gemini: 1 chamada em streaming (o 1º pedaço é o "resultado" que a janela espera) ----------
type Uso = { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number; cachedContentTokenCount?: number };
type Tentativa = { modelo: string; ok: boolean; ms: number; pb?: number; erro?: string; status_http?: number; erro_detalhe?: string };

async function chamarModelo(modelo: string, corpo: unknown, esperaPrimeiro: number, prazo: number, falhar: boolean, marca: { pb?: number }) {
  if (falhar) throw new Error('falha forçada (teste do fallback)');
  const ctrl = new AbortController();
  let recebeu = false;
  const t0 = Date.now();
  const t1 = setTimeout(() => { if (!recebeu) ctrl.abort('sem resposta'); }, esperaPrimeiro);
  const t2 = setTimeout(() => ctrl.abort('prazo'), Math.max(1000, prazo - Date.now()));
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
      const erroHttp = new Error(r.status === 429 && /PerDay/i.test(corpoErro) ? 'HTTP 429 cota do dia' : `HTTP ${r.status}`) as Error & { status_http?: number; erro_detalhe?: string };
      erroHttp.status_http = r.status;
      // Fix revisão Task 10, M1: corpo vazio (ou leitura falhada) não
      // ganha o campo — "sem trecho" é campo ausente, não string vazia.
      if (corpoErro) erroHttp.erro_detalhe = corpoErro.slice(0, 200);
      throw erroHttp;
    }
    if (!r.body) throw new Error(`HTTP ${r.status}`);
    const leitor = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = '', saida = '', uso: Uso = {}, fim = '';
    for (;;) {
      const { value, done } = await leitor.read();
      if (done) break;
      if (!recebeu) { recebeu = true; marca.pb = Date.now() - t0; } // 1º pedaço: daqui em diante a resposta segue em streaming
      buf += value;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const linha = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!linha.startsWith('data:')) continue;
        const d = JSON.parse(linha.slice(5));
        if (d.error) throw new Error(`stream: ${d.error.status || d.error.code}`);
        const c = d.candidates?.[0];
        for (const p of c?.content?.parts || []) if (p.text && !p.thought) saida += p.text;
        if (c?.finishReason) fim = c.finishReason;
        if (d.usageMetadata) uso = d.usageMetadata;
      }
    }
    if (!saida.trim()) throw new Error(`vazio (${fim || 'sem finishReason'})`);
    if (fim && fim !== 'STOP') throw new Error(`cortado: ${fim}`);
    return { texto: saida, uso };
  } catch (e) {
    const erro = new Error(ctrl.signal.aborted ? `abortado: ${ctrl.signal.reason}` : String((e as Error)?.message || e)) as Error & { status_http?: number; erro_detalhe?: string };
    // F11: o catch reembrulha o erro — sem copiar, o status_http e o
    // erro_detalhe anexados acima se perderiam antes de chegar a gerar().
    const origem = e as { status_http?: number; erro_detalhe?: string };
    // Fix revisão Task 10, M2: se o aborto disparou durante a leitura
    // do corpo, a mensagem final é a de aborto — os campos do HTTP
    // (status/detalhe) não valem para ela e não são copiados.
    // M1: erro_detalhe vazio também não é copiado.
    if (!ctrl.signal.aborted) {
      if (typeof origem?.status_http === 'number') erro.status_http = origem.status_http;
      if (origem?.erro_detalhe) erro.erro_detalhe = origem.erro_detalhe;
    }
    throw erro;
  } finally { clearTimeout(t1); clearTimeout(t2); }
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
export async function gerar(tipo: string, corpo: unknown, validar: (t: string) => unknown, falharN = 0, anon = false): Promise<
  | { valor: unknown; modelo: string; uso: Uso; tentativas: Tentativa[]; ms: number; cru: string }
  | { valor: null; modelo: null; uso: Uso; tentativas: Tentativa[]; ms: number }
> {
  const inicio = Date.now(), prazo = inicio + PRAZO_TOTAL_MS, teto = inicio + (INSISTIR_MS[tipo] || 25000);
  const tentativas: Tentativa[] = [];
  // Anônimo: só os leves (ORDEM_ANON). Logado: a ordem do tipo, como antes.
  const ordem = anon ? ORDEM_ANON : MODELOS[tipo];
  const forcados = new Set(ordem.slice(0, falharN));
  const semCota = new Set<string>();
  for (let rodada = 0; rodada <= PAUSAS_MS.length; rodada++) {
    if (rodada > 0) {
      const pausa = PAUSAS_MS[rodada - 1];
      // só abre outra rodada se ainda há modelo que pode voltar e tempo para a pausa + o 1º pedaço
      if (!ordem.some((m) => !semCota.has(m) && !forcados.has(m)) || Date.now() + pausa + ESPERA_PRIMEIRO_MS > teto) break;
      await new Promise((ok) => setTimeout(ok, pausa));
    }
    for (const modelo of fila(ordem)) {
      if (semCota.has(modelo) || (rodada > 0 && forcados.has(modelo))) continue;
      if (Date.now() > prazo - 3000) break;
      const t0 = Date.now();
      const marca: { pb?: number } = {};
      try {
        const r = await chamarModelo(modelo, corpo, ESPERA_PRIMEIRO_MS, prazo, forcados.has(modelo), marca);
        let valor: unknown;
        try { valor = validar(r.texto); } catch (e) {
          tentativas.push({ modelo, ok: false, ms: Date.now() - t0, pb: marca.pb, erro: `saída inválida: ${(e as Error).message}`.slice(0, 160) });
          descanso.delete(modelo); // está de pé (só errou o esquema): não descansa
          continue;
        }
        tentativas.push({ modelo, ok: true, ms: Date.now() - t0, pb: marca.pb });
        descanso.delete(modelo); // respondeu: volta para o lugar dele na fila
        // F4: `cru` é o texto da IA antes de validar() — é ele que vai para
        // ia_prompt_resposta_v3, não o valor validado.
        return { valor, modelo, uso: r.uso, tentativas, ms: Date.now() - inicio, cru: r.texto };
      } catch (e) {
        const erro = String((e as Error).message).slice(0, 160);
        // F11: copia o HTTP e o trecho do corpo do erro do provedor para
        // a tentativa; o texto de `erro` e o corte de 160 não mudam.
        const tentativa: Tentativa = { modelo, ok: false, ms: Date.now() - t0, pb: marca.pb, erro: rodada ? `r${rodada + 1}: ${erro}` : erro };
        const origem = e as { status_http?: number; erro_detalhe?: string };
        if (typeof origem?.status_http === 'number') tentativa.status_http = origem.status_http;
        // Fix revisão Task 10, M1: erro_detalhe vazio não é copiado —
        // "sem trecho" é campo ausente, não string vazia.
        if (origem?.erro_detalhe) tentativa.erro_detalhe = origem.erro_detalhe;
        tentativas.push(tentativa);
        if (/cota do dia/.test(erro)) { semCota.add(modelo); descanso.set(modelo, Date.now() + DESCANSO_DIA_MS); }
        else if (/HTTP 429|HTTP 503|UNAVAILABLE|RESOURCE_EXHAUSTED|sem resposta/.test(erro)) descanso.set(modelo, Date.now() + DESCANSO_MS);
      }
    }
  }
  return { valor: null, modelo: null, uso: {} as Uso, tentativas, ms: Date.now() - inicio };
}

export function custo(modelo: string | null, u: Uso) {
  if (!modelo) return 0;
  const [pi, po, pc] = PRECO[modelo] || [0, 0, 0];
  const cache = u.cachedContentTokenCount || 0;
  const entrada = (u.promptTokenCount || 0) - cache;
  const saida = (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0);
  return (entrada * pi + cache * pc + saida * po) / 1e6;
}
