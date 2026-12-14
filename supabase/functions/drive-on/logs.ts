// Registros da geração: log estruturado da LP, prompt/resposta, progresso, a linha de chamada
// em ia_chamadas_v3 e a devolução de cota conferida. Importa de base.ts, modelos.ts e briefing.ts.
import { sb } from './base.ts';
import { custo, gerar } from './modelos.ts';
import { comPrazo, tempoRestanteMs } from './briefing.ts';

// ---------- Log de aplicação da LP (F9) ----------
// Canal único de log estruturado: 1 linha JSON por evento, só metadados —
// nunca o texto do briefing nem base64 de foto (a foto fica no Supabase do
// usuário, não no log). Funções puras, sem Supabase e sem rede.
export const LIMITE_TEXTO_LOG = 200000; // teto de caracteres de texto guardado em log/tabela
export function linhaLogLP(evento: string, campos: Record<string, unknown>): string {
  return JSON.stringify({ evento, ts: new Date().toISOString(), ...campos });
}
export function logLP(evento: string, campos: Record<string, unknown>): void {
  try { console.log(linhaLogLP(evento, campos)); } catch { /* log nunca quebra a geração */ }
}
export function logErroLP(fase: string, campos: Record<string, unknown>): void {
  logErro('lp', fase, campos);
}
// Item 51: erro de qualquer ação era registrado como 'lp_erro', mesmo vindo
// do chat ou do carrossel — quem investigava procurava na LP à toa. Agora o
// evento é 'erro' e a ação certa vai no campo `acao`; logErroLP continua
// existindo só para as fases que são da LP mesmo.
export function logErro(acao: string, fase: string, campos: Record<string, unknown>): void {
  try { console.error(linhaLogLP('erro', { nivel: 'erro', acao, fase, ...campos })); } catch { /* log nunca quebra a geração */ }
}
// Item 51: registro que falha deixa rastro. Antes, registrar(),
// registrarPromptResposta() e registrarProgressoLP() engoliam o erro sem
// nenhuma linha no log: a chamada sumia e ninguém sabia o porquê.
export function logRegistroFalhou(acao: string, registro: string, erro: unknown, campos: Record<string, unknown> = {}): void {
  try {
    console.error(linhaLogLP('registro_falhou', {
      nivel: 'erro', acao, registro, ...campos,
      erro: String((erro as { message?: string })?.message || erro || 'sem resposta do banco').slice(0, 200),
    }));
  } catch { /* log nunca quebra a geração */ }
}
export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function cortarTextoLog(s: string): string {
  return s.length <= LIMITE_TEXTO_LOG ? s : s.slice(0, LIMITE_TEXTO_LOG) + `...[cortado em ${LIMITE_TEXTO_LOG}]`;
}

// Grava a chamada em ia_chamadas_v3 e devolve o id da linha (ou null em
// qualquer erro). O registro nunca quebra a geração: qualquer erro aqui é
// engolido, mesmo padrão de registrarProgressoLP. As colunas novas da
// Task 1 (estilo, fotos_por, progresso_id — F1/F5/F8) só chegam via
// `extra`, que só os call sites de LP passam; nos outros tipos ficam null.
// Atenção: as colunas novas ainda não existem no banco ao vivo (a
// migration da Task 1 só é aplicada na Task 12); até lá, o insert com elas
// falha e registrar() devolve null sem quebrar a geração.
export async function registrar(uid: string, tipo: string, g: Awaited<ReturnType<typeof gerar>>, imagens = 0, extra?: { estilo?: string; fotosPor?: 'embedding' | 'relevancia'; progressoId?: string | null; custoExtraUsd?: number; tokensExtraIn?: number; prazoFinal?: number }): Promise<number | null> {
  try {
    // Item 26: custo_usd é a soma de todas as tentativas (g.custoUsd, que já
    // inclui as que falharam) mais o custo extra fora do gerar() — o
    // embedding da escolha de fotos. tokens_in soma os tokens de entrada de
    // todas as tentativas mais os do embedding. Sem uso nenhum, tokens_in
    // continua null, como antes.
    const tokensIn = (g.uso.promptTokenCount || 0) + (extra?.tokensExtraIn || 0);
    const insert = sb.from('ia_chamadas_v3').insert({
      user_id: uid, tipo, modelo: g.modelo, tentativas: g.tentativas, ok: Boolean(g.valor), ms: g.ms, imagens,
      tokens_in: tokensIn || null, tokens_out: (g.uso.candidatesTokenCount || 0) + (g.uso.thoughtsTokenCount || 0),
      tokens_cache: g.uso.cachedContentTokenCount ?? 0,
      custo_usd: (g.custoUsd ?? custo(g.modelo, g.uso)) + (extra?.custoExtraUsd || 0),
      estilo: extra?.estilo ?? null, fotos_por: extra?.fotosPor ?? null, progresso_id: extra?.progressoId ?? null,
    }).select('id').single();
    // Item 9: registro travado não segura a resposta além do orçamento.
    const { data, error } = await comPrazo(insert, Math.max(1, tempoRestanteMs(5000, extra?.prazoFinal)), 'registro da chamada');
    if (error || !data) { logRegistroFalhou(tipo, 'ia_chamadas_v3', error, { user_id: uid }); return null; }
    return (data as { id: number }).id ?? null;
  } catch (e) { logRegistroFalhou(tipo, 'ia_chamadas_v3', e, { user_id: uid }); return null; }
}

// Item 24: devolução de cota conferida. Antes, o resultado do RPC era
// ignorado: se a devolução falhasse, a pessoa perdia a cota do dia em
// silêncio. Agora o erro (ou o timeout) vira log estruturado com usuário e
// tipo, para dar para investigar e corrigir na mão. Uma tentativa só, sem
// repetir: se a resposta se perdeu depois de o banco aplicar, repetir
// devolveria a cota duas vezes. Devolve o uso atualizado, ou null.
export async function devolverCota(uid: string, tipo: string, prazoFinal?: number): Promise<Record<string, unknown> | null> {
  try {
    const { data, error } = await comPrazo(
      sb.rpc('ia_consumir_v3', { p_uid: uid, p_tipo: tipo, p_delta: -1 }),
      Math.max(1, tempoRestanteMs(5000, prazoFinal)), 'devolução de cota');
    if (error || !data) {
      try { console.error(linhaLogLP('cota_devolucao_falhou', { nivel: 'erro', user_id: uid, tipo, erro: String(error?.message || 'sem resposta do banco').slice(0, 200) })); } catch { /* log nunca quebra */ }
      return null;
    }
    return data as Record<string, unknown>;
  } catch (e) {
    try { console.error(linhaLogLP('cota_devolucao_falhou', { nivel: 'erro', user_id: uid, tipo, erro: String((e as Error).message || e).slice(0, 200) })); } catch { /* log nunca quebra */ }
    return null;
  }
}

// ---------- Prompt e resposta crua da LP (F3/F4) ----------
// textoPromptSemFotos extrai o sistema e o texto do usuário do corpo
// montado em lp(), trocando cada parte de foto por um marcador — o base64
// nunca entra em log nem na tabela nova. Aceita `inlineData` (formato do
// teste) e `inline_data` (formato real de partesComFotos). As fotos são
// numeradas na ordem em que aparecem (0, 1, 2), como os ids de
// fotosDoBriefing; X é o tamanho do base64 em caracteres.
export function textoPromptSemFotos(corpo: unknown): { sistema: string; usuario: string } {
  const c = (corpo ?? {}) as Record<string, unknown>;
  const sistema = String((((c.systemInstruction as Record<string, unknown> | undefined)?.parts as { text?: unknown }[] | undefined)?.[0]?.text) ?? '');
  const contents = Array.isArray(c.contents) ? (c.contents as Record<string, unknown>[]) : [];
  const usuarioContents = contents.filter((x) => x?.role === 'user');
  const partes = (usuarioContents.length ? usuarioContents : contents)
    .flatMap((x) => (Array.isArray(x?.parts) ? (x.parts as unknown[]) : []));
  let foto = 0;
  const usuario = partes.map((p) => {
    const parte = (p ?? {}) as Record<string, unknown>;
    if (typeof parte.text === 'string') return parte.text;
    const inline = (parte.inlineData ?? parte.inline_data) as Record<string, unknown> | undefined;
    const data = typeof inline?.data === 'string' ? inline.data : null;
    if (data !== null) return `[foto_usuario ${foto++}: base64 omitida, ${data.length} bytes]`;
    return '';
  }).filter(Boolean).join('\n');
  return { sistema, usuario };
}

// Grava prompt e resposta de uma geração em ia_prompt_resposta_v3 (1 linha
// por chamada, ligada por chamada_id). Os hashes são calculados AQUI, sobre
// o texto que vai ser inserido, para hash e texto nunca divergirem
// (Review Focus 3). O registro nunca quebra a geração: qualquer erro é
// engolido, mesmo padrão de registrarProgressoLP. Sem chamadaId não há
// linha a ligar — sai sem inserir e sem lançar.
// Atenção: a tabela ia_prompt_resposta_v3 ainda não existe no banco ao
// vivo (a migration da Task 1 só é aplicada na Task 12); até lá, o insert
// falha e é engolido sem quebrar a geração.
export async function registrarPromptResposta(chamadaId: number | null, campos: {
  user_id: string; progressoId?: string | null; estilo?: string;
  promptTexto: string; promptSistemaChars: number; promptUsuarioChars: number;
  respostaTexto?: string | null; modelo?: string | null; prazoFinal?: number;
}): Promise<void> {
  if (!chamadaId) return;
  try {
    const promptTexto = campos.promptTexto;
    const respostaTexto = campos.respostaTexto ?? null;
    const [promptHash, respostaHash] = await Promise.all([
      sha256Hex(promptTexto),
      respostaTexto != null ? sha256Hex(respostaTexto) : Promise.resolve(null as string | null),
    ]);
    const { error } = await comPrazo(sb.from('ia_prompt_resposta_v3').insert({
      chamada_id: chamadaId, user_id: campos.user_id, progresso_id: campos.progressoId ?? null,
      estilo: campos.estilo ?? null, prompt_hash: promptHash,
      prompt_sistema_chars: campos.promptSistemaChars, prompt_usuario_chars: campos.promptUsuarioChars,
      prompt_texto: promptTexto, resposta_hash: respostaHash,
      resposta_chars: respostaTexto != null ? respostaTexto.length : 0,
      resposta_texto: respostaTexto, modelo: campos.modelo ?? null,
    }), Math.max(1, tempoRestanteMs(5000, campos.prazoFinal)), 'registro de prompt');
    if (error) logRegistroFalhou('lp', 'ia_prompt_resposta_v3', error, { user_id: campos.user_id, chamada_id: chamadaId });
  } catch (e) { logRegistroFalhou('lp', 'ia_prompt_resposta_v3', e, { user_id: campos.user_id, chamada_id: chamadaId }); }
}

// ---------- Progresso da geração de LP (Fase 4, item 12) ----------
// O app chama a função com sb.functions.invoke, que devolve uma resposta só:
// não dá para o servidor empurrar o avanço pela mesma chamada. O que funciona
// com esta arquitetura é o servidor gravar o passo atual numa tabela e o app
// consultar essa tabela enquanto espera. O id da geração vem do navegador
// (crypto.randomUUID) e volta no corpo como `progresso_id`; o servidor só
// grava quando o id é um UUID válido, e só na linha daquele usuário (o RLS
// deixa o navegador ler só as suas). Sem a tabela aplicada, ou sem id, a
// geração continua igual e o app mostra o texto fixo de antes.
// O registro nunca quebra a geração: qualquer erro aqui é engolido.
export const ETAPAS_PROGRESSO_LP = ['validando', 'preparando', 'escrevendo', 'fotos', 'montando', 'pronto', 'erro'] as const;
export type EtapaProgressoLP = typeof ETAPAS_PROGRESSO_LP[number];
export function progressoIdValido(v: unknown): v is string {
  return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}
export async function registrarProgressoLP(uid: string, id: string | null, etapa: EtapaProgressoLP, erro?: string, prazoFinal?: number): Promise<void> {
  if (!id || !progressoIdValido(id)) return;
  try {
    const obj: Record<string, unknown> = { id, user_id: uid, etapa };
    if (etapa === 'erro' && erro) obj.erro = erro.slice(0, 200);
    // Item 9: progresso travado no banco não segura a geração; o prazo é o
    // menor entre 5 s e o que resta do orçamento (na finalização, o handler
    // passa o prazo com a reserva, para o 'erro' ainda ser gravado).
    const ms = Math.max(1, tempoRestanteMs(5000, prazoFinal));
    const limite = Date.now() + ms;
    const restanteMs = () => Math.max(1, limite - Date.now());
    // Item 60: o id vem do navegador. Antes, o upsert por id sobrescrevia a
    // linha de outra pessoa se o UUID dela fosse usado — inclusive trocando
    // o dono. Agora a linha existente só é tocada se for deste usuário:
    // conferência de dono + escrita condicionada ao dono. Linha nova entra
    // por insert (se outra pessoa gravar o mesmo id no meio do caminho, o
    // insert falha e nada é sobrescrito).
    // Revisão do PR #57 (achado 6): 'erro' é estado final para a dona — etapa
    // atrasada não grava 'pronto' por cima de 'erro' (nem etapa intermediária
    // por cima de 'pronto'). 'erro' da dona sempre grava.
    const { data: atual, error: erroLeitura } = await comPrazo(
      sb.from('ia_progresso_v3').select('etapa,user_id').eq('id', id).maybeSingle(), restanteMs(), 'progresso');
    if (erroLeitura) { logRegistroFalhou('lp', 'ia_progresso_v3', erroLeitura, { user_id: uid, etapa }); return; }
    const linha = atual as { etapa?: string; user_id?: string } | null;
    if (linha && linha.user_id !== uid) return; // UUID de outra pessoa: não toca
    if (linha && etapa !== 'erro' && (linha.etapa === 'erro' || (linha.etapa === 'pronto' && etapa !== 'pronto'))) return;
    if (linha) {
      const { error } = await comPrazo(
        sb.from('ia_progresso_v3').update(obj).eq('id', id).eq('user_id', uid), restanteMs(), 'progresso');
      if (error) { logRegistroFalhou('lp', 'ia_progresso_v3', error, { user_id: uid, etapa }); return; }
    } else {
      const { error } = await comPrazo(sb.from('ia_progresso_v3').insert(obj), restanteMs(), 'progresso');
      if (error) { logRegistroFalhou('lp', 'ia_progresso_v3', error, { user_id: uid, etapa }); return; }
    }
    if (etapa === 'pronto' || etapa === 'erro') {
      // Limpeza: no fim da geração, apaga os registros deste usuário com mais
      // de 1 dia, para a tabela não crescer sem fim. Só o registro atual fica.
      await comPrazo(sb.from('ia_progresso_v3').delete().eq('user_id', uid).lt('atualizado_em', new Date(Date.now() - 24 * 3600 * 1000).toISOString()).neq('id', id), restanteMs(), 'limpeza de progresso');
    }
  } catch (e) { logRegistroFalhou('lp', 'ia_progresso_v3', e, { user_id: uid, etapa }); }
}
