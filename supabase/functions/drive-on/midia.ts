// Mídia do banco (Magnific): busca de foto e vídeo, candidatas, embeddings e escolha de foto por
// sentido, arte da capa e utilitários de bytes/HTML. Importa de base.ts, lp-media.ts e briefing.ts
// (prazo e download único do Pacote B).
import { GEMINI, MAGNIFIC } from './base.ts';
import { decodificarMidia } from './lp-media.ts';
import { baixarBytes, erroDePrazo, fetchComPrazo, tempoRestanteMs } from './briefing.ts';

// Item 22: nenhuma chamada ao Magnific espera mais que 8 s (e nunca passa do
// orçamento único da função). Busca travada não segura mais a geração.
const PRAZO_MAGNIFIC_MS = 8000;
// Item 10: foto do banco acima de 3 MB não entra (o tamanho "medium" fica
// bem abaixo disso); o teto é conferido durante o download.
const LIMITE_FOTO_BYTES = 3 * 1024 * 1024;

export async function buscarFoto(termo: string, deitada: boolean, usados: Set<number>, prazoFinal?: number, info?: { motivo?: string; status?: number | null }) {
  const q = new URLSearchParams({ term: termo, limit: '12', order: 'relevance', 'filters[content_type][photo]': '1', 'filters[license][freemium]': '1' });
  if (deitada) q.set('filters[orientation][landscape]', '1');
  let d: { data?: unknown[] } | null;
  try {
    const r = await fetchComPrazo(`https://api.magnific.com/v1/resources?${q}`,
      { headers: { 'x-magnific-api-key': MAGNIFIC, 'Accept-Language': 'pt-BR' } },
      { tetoMs: PRAZO_MAGNIFIC_MS, prazoFinal, rotulo: 'busca de foto' },
      async (resp) => ({ status: resp.status, d: resp.ok ? await resp.json().catch(() => null) : null }));
    if (info) { info.status = r.status; info.motivo = r.d ? 'ok' : `http_${r.status}`; }
    d = r.d;
  } catch (e) {
    if (info) { info.status = null; info.motivo = erroDePrazo(e) ? 'timeout' : 'rede'; }
    return null;
  }
  if (!d) return null;
  const candidatas = (d.data || []).filter((it: Record<string, unknown>) => {
    const u = (it?.image as Record<string, unknown> | undefined)?.source as Record<string, unknown> | undefined;
    return typeof u?.url === 'string' && u.url && !usados.has(it.id as number);
  });
  // Sorteio entre as 12 melhores por relevância: cada geração usa uma foto
  // diferente em vez de repetir sempre a primeira da lista.
  for (let i = candidatas.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [candidatas[i], candidatas[j]] = [candidatas[j], candidatas[i]];
  }
  const it = candidatas[0];
  if (!it) { if (info) info.motivo = 'sem_candidata'; return null; }
  const u = ((it.image as Record<string, unknown>).source as Record<string, unknown>).url as string;
  usados.add(it.id as number);
  return { id: it.id as number, caminho: new URL(u).pathname, titulo: String(it.title || '') };
}
// Embedding opção 1 (item 13 do workflow): ranquear por sentido as fotos que
// o banco já devolve, na geração da LP. Só escolhe foto, nunca escreve nada.
export type CandidataFoto = { id: number; caminho: string; titulo: string; texto: string };
function textoCandidata(it: Record<string, unknown>): string {
  const partes: string[] = [];
  const titulo = String(it.title || '').trim();
  if (titulo) partes.push(titulo);
  const extra = (v: unknown) => {
    if (typeof v === 'string' && v.trim()) partes.push(v.trim());
    else if (Array.isArray(v)) {
      for (const s of v) {
        if (typeof s === 'string' && s.trim()) partes.push(s.trim());
        else if (s && typeof s === 'object' && typeof (s as Record<string, unknown>).name === 'string') partes.push(String((s as Record<string, unknown>).name).trim());
      }
    }
  };
  extra(it.tags); extra(it.keywords); extra(it.description);
  return partes.join(' ').slice(0, 500);
}
// Igual à busca do buscarFoto, mas devolve a lista em ordem de relevância,
// sem embaralhar, para o embedding escolher por sentido. `info` (F10) é
// opcional e só coleta o motivo da falha: 'ok' | 'http_<status>' |
// 'sem_dados' | 'rede' — nunca muda a lista devolvida.
export async function buscarCandidatas(termo: string, deitada: boolean, usados: Set<number>, info?: { motivo?: string; ms?: number; status?: number | null }, prazoFinal?: number): Promise<CandidataFoto[]> {
  const inicio = Date.now();
  const fim = (lista: CandidataFoto[], motivo: string, status: number | null) => {
    if (info) { info.motivo = motivo; info.status = status; info.ms = Date.now() - inicio; }
    return lista;
  };
  try {
    const q = new URLSearchParams({ term: termo, limit: '12', order: 'relevance', 'filters[content_type][photo]': '1', 'filters[license][freemium]': '1' });
    if (deitada) q.set('filters[orientation][landscape]', '1');
    const { status, d } = await fetchComPrazo(`https://api.magnific.com/v1/resources?${q}`,
      { headers: { 'x-magnific-api-key': MAGNIFIC, 'Accept-Language': 'pt-BR' } },
      { tetoMs: PRAZO_MAGNIFIC_MS, prazoFinal, rotulo: 'busca de candidatas' },
      async (r) => ({ status: r.status, d: r.ok ? await r.json().catch(() => null) : null }));
    if (status < 200 || status >= 300) return fim([], `http_${status}`, status);
    if (!d || !Array.isArray(d.data)) return fim([], 'sem_dados', status);
    return fim((d.data as Record<string, unknown>[]).filter((it) => {
      const u = (it?.image as Record<string, unknown> | undefined)?.source as Record<string, unknown> | undefined;
      return typeof u?.url === 'string' && u.url && !usados.has(it.id as number);
    }).map((it) => {
      const u = ((it.image as Record<string, unknown>).source as Record<string, unknown>).url as string;
      return { id: it.id as number, caminho: new URL(u).pathname, titulo: String(it.title || ''), texto: textoCandidata(it) };
    }), 'ok', status);
  } catch (e) {
    return fim([], erroDePrazo(e) ? 'timeout' : 'rede', null);
  }
}
// Uma só chamada em lote para transformar textos em vetores. Em qualquer
// falha devolve { vetores: null, motivo, ms } e nunca lança erro — a
// geração continua por relevância. `motivo` diz por que falhou, para o
// log da geração (F5): 'sem_chave' | 'sem_textos' | 'http_<status>' |
// 'resposta_invalida' | 'timeout_10s' | 'timeout_prazo' | 'rede'. `ms` é o
// tempo da chamada. Item 26: devolve também `tokensEstimados` e `custoUsd`
// — a resposta do provedor não traz a contagem de tokens, então os tokens
// são estimados pelo tamanho dos textos (≈4 caracteres por token, a mesma
// conta do teto de histórico do chat) e o custo usa o preço do
// text-embedding-004 (US$ 0,025 por 1 milhão de tokens). Só entra custo
// quando o provedor respondeu 200; erro/timeout fica em zero (se o pedido
// chegou a ser cobrado num timeout, não há como saber daqui).
const PRECO_EMBEDDING_POR_MILHAO = 0.025;
export async function embedsEmLote(textos: string[], prazoFinal?: number): Promise<{ vetores: number[][] | null; motivo: string | null; ms: number; tokensEstimados: number; custoUsd: number }> {
  const inicio = Date.now();
  const tokensEstimados = Math.ceil(textos.reduce((n, t) => n + t.length, 0) / 4);
  const fim = (vetores: number[][] | null, motivo: string | null, cobrado = false) => ({
    vetores, motivo, ms: Date.now() - inicio, tokensEstimados,
    custoUsd: cobrado ? (tokensEstimados * PRECO_EMBEDDING_POR_MILHAO) / 1e6 : 0,
  });
  if (!GEMINI) return fim(null, 'sem_chave');
  if (!textos.length) return fim(null, 'sem_textos');
  const tetoMs = tempoRestanteMs(10000, prazoFinal);
  if (tetoMs <= 0) return fim(null, 'timeout_prazo');
  try {
    return await fetchComPrazo('https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:batchEmbedContents', {
      method: 'POST',
      headers: { 'x-goog-api-key': GEMINI, 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: textos.map((text) => ({ model: 'models/text-embedding-004', content: { parts: [{ text }] } })) }),
    }, { tetoMs: 10000, prazoFinal, rotulo: 'embedding' }, async (r) => {
      if (!r.ok) return fim(null, `http_${r.status}`);
      const d = await r.json().catch(() => null);
      const vetores = d?.embeddings;
      if (!Array.isArray(vetores) || vetores.length !== textos.length) return fim(null, 'resposta_invalida', true);
      const saida: number[][] = [];
      for (const e of vetores) {
        const v = (e as Record<string, unknown>)?.values;
        if (!Array.isArray(v) || !v.every((n) => typeof n === 'number')) return fim(null, 'resposta_invalida', true);
        saida.push(v as number[]);
      }
      return fim(saida, null, true);
    });
  } catch (e) {
    // O aborto do relógio vira erro de prazo: distinguir do erro de rede.
    // Se o teto que cortou foi o orçamento da função (menor que 10 s), o
    // motivo diz isso; os 10 s de sempre continuam 'timeout_10s'.
    if (erroDePrazo(e)) return fim(null, tetoMs < 10000 ? 'timeout_prazo' : 'timeout_10s');
    return fim(null, 'rede');
  }
}
export function cosseno(a: number[], b: number[]): number {
  let soma = 0, na = 0, nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) { soma += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  const denominador = Math.sqrt(na) * Math.sqrt(nb);
  return denominador === 0 ? 0 : soma / denominador;
}
// Escolha por sentido: para cada espaço, em ordem, a candidata de maior
// cosseno entre as ainda não usadas. Função pura — não toca em rede nem em
// segredo. Não muda o conjunto recebido; a repetição entre espaços é evitada
// com uma cópia interna.
export function escolherFotosPorSentido(
  vetoresEspacos: number[][],
  porEspaco: { candidatas: CandidataFoto[]; vetores: number[][] }[],
  usados: Set<number>,
): (CandidataFoto | null)[] {
  const jaUsadas = new Set(usados);
  return vetoresEspacos.map((vetorEspaco, i) => {
    const espaco = porEspaco[i];
    let melhor: CandidataFoto | null = null;
    let melhorValor = -Infinity;
    if (espaco) {
      for (let j = 0; j < espaco.candidatas.length; j++) {
        const c = espaco.candidatas[j];
        const v = espaco.vetores[j];
        if (!v || jaUsadas.has(c.id)) continue;
        const s = cosseno(vetorEspaco, v);
        if (s > melhorValor) { melhorValor = s; melhor = c; }
      }
    }
    if (melhor) jaUsadas.add(melhor.id);
    return melhor;
  });
}
// Link de download sem marca d'água da foto do banco. `info` (F10) é
// opcional e só coleta o motivo do null: 'ok' | 'http_<status>' |
// 'sem_url' | 'rede' — nunca muda o valor devolvido. Exportada só para
// teste, como buscarCandidatas/receitaEstilo/embedsEmLote.
export async function linkSemMarca(id: number, info?: { motivo?: string; status?: number | null }, prazoFinal?: number) {
  try {
    return await fetchComPrazo(`https://api.magnific.com/v1/resources/${id}/download?image_size=medium`,
      { headers: { 'x-magnific-api-key': MAGNIFIC } },
      { tetoMs: PRAZO_MAGNIFIC_MS, prazoFinal, rotulo: 'link da foto' },
      async (r) => {
        if (!r.ok) { if (info) { info.motivo = `http_${r.status}`; info.status = r.status; } return null; }
        const d = await r.json().catch(() => null);
        const url = (d?.data?.url as string | undefined) || null;
        if (info) { info.motivo = url ? 'ok' : 'sem_url'; info.status = r.status; }
        return url;
      });
  } catch (e) {
    if (info) { info.motivo = erroDePrazo(e) ? 'timeout' : 'rede'; info.status = null; }
    return null;
  }
}
export async function buscarVideo(termo: string, prazoFinal?: number) {
  const q = new URLSearchParams({ term: termo, page: '1', order: 'relevance' });
  q.append('filters[aspect_ratio]', '16:9');
  q.append('filters[license][free]', 'true');
  q.append('filters[resolution][720]', 'true');
  q.append('filters[duration][from]', '1');
  q.append('filters[duration][to]', '8');
  const cabecalhos = { headers: { 'x-magnific-api-key': MAGNIFIC, 'Accept-Language': 'pt-BR' } };
  const busca = await fetchComPrazo(`https://api.magnific.com/v1/videos?${q}`, cabecalhos,
    { tetoMs: PRAZO_MAGNIFIC_MS, prazoFinal, rotulo: 'busca de vídeo' },
    async (r) => ({ status: r.status, d: r.ok ? await r.json() : null }));
  if (!busca.d) throw new Error(`A busca de vídeos no banco falhou (HTTP ${busca.status}).`);
  const video = (busca.d.data || []).find((item: Record<string, unknown>) => item.active !== false && item.premium !== 1);
  if (!video) return null;
  const id = Number(video.best_asset_for_ai || video.id);
  if (!Number.isInteger(id) || id < 1) return null;
  const download = await fetchComPrazo(`https://api.magnific.com/v1/videos/${id}/download`, cabecalhos,
    { tetoMs: PRAZO_MAGNIFIC_MS, prazoFinal, rotulo: 'link do vídeo' },
    async (r) => ({ status: r.status, d: r.ok ? await r.json() : null }));
  if (!download.d) throw new Error(`O vídeo do banco não pôde ser baixado (HTTP ${download.status}).`);
  const respostaDownload = download.d;
  const nomeArquivo = String(respostaDownload?.data?.filename || '');
  if (!/\.mp4$/i.test(nomeArquivo)) throw new Error('O vídeo encontrado no banco não está em MP4.');
  const link = respostaDownload?.data?.url;
  if (typeof link !== 'string' || new URL(link).protocol !== 'https:') throw new Error('O banco não devolveu um link seguro para o vídeo.');
  // Item 10: download único com prazo e teto de 2,5 MB durante a leitura.
  let bytes: Uint8Array;
  try {
    bytes = await baixarBytes(link, { limiteBytes: 2.5 * 1024 * 1024, prazoFinal });
  } catch (e) {
    const status = (e as { status_http?: number }).status_http;
    if (status) throw new Error(`O arquivo de vídeo do banco não pôde ser lido (HTTP ${status}).`);
    if (/grande demais/.test(String((e as Error).message))) throw new Error('O vídeo encontrado no banco passa do limite de 2,5 MB.');
    throw e;
  }
  if (!bytes.length) throw new Error('O vídeo encontrado no banco passa do limite de 2,5 MB.');
  const videoValidado = decodificarMidia(`data:video/mp4;base64,${b64(bytes)}`, 'video', 2.5 * 1024 * 1024, 'Vídeo do banco');
  if (!videoValidado) throw new Error('O banco não devolveu um vídeo válido.');
  return {
    video: videoValidado.data,
    nome: String(video.name || 'Vídeo do banco'),
  };
}
export function b64(bytes: Uint8Array) {
  let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
// Item 27: a mesma foto não entra em dois espaços da mesma peça. Quem chama
// para vários espaços passa o MESMO conjunto de usados (carrossel e motion
// chamam em paralelo; o buscarFoto marca o id escolhido antes de devolver,
// então a chamada seguinte já enxerga a marca). Sem conjunto, vale um novo.
export async function arteBanco(busca: string, prazoFinal?: number, usados: Set<number> = new Set()) {
  // Falha do banco nunca some em silêncio: etapa, motivo e status HTTP vão
  // para o log (sem a chave e sem o link de download) — foi assim que o
  // 401 da chave atual ficou invisível enquanto as fotos sumiam.
  const logar = (etapa: string, motivo: string, status: number | null) => {
    try { console.error(JSON.stringify({ evento: 'foto_banco_falhou', nivel: 'erro', etapa, motivo, status, busca: busca.slice(0, 60), chave_configurada: Boolean(MAGNIFIC) })); } catch { /* log nunca quebra */ }
  };
  const infoBusca: { motivo?: string; status?: number | null } = {};
  const achou = await buscarFoto(busca, false, usados, prazoFinal, infoBusca).catch(() => null);
  if (!achou) { logar('busca', infoBusca.motivo || 'sem_candidata', infoBusca.status ?? null); return null; }
  const infoLink: { motivo?: string; status?: number | null } = {};
  const url = await linkSemMarca(achou.id, infoLink, prazoFinal);
  if (!url) { logar('link', infoLink.motivo || 'sem_url', infoLink.status ?? null); return null; }
  try {
    const bytes = await baixarBytes(url, { limiteBytes: LIMITE_FOTO_BYTES, prazoFinal });
    return { b64: b64(bytes), tipo: 'image/jpeg', fonte: 'banco' };
  } catch (e) {
    const status = (e as { status_http?: number }).status_http ?? null;
    logar('download', status ? `http_${status}` : erroDePrazo(e) ? 'timeout' : String((e as Error).message || 'rede').slice(0, 80), status);
    return null;
  }
}
// Rede de segurança do item 27: ids diferentes podem apontar para o mesmo
// arquivo no banco. Depois de baixar, foto com o mesmo conteúdo de uma já
// usada sai dos espaços seguintes (vira null, como foto que não achou).
export function semFotoRepetida<T extends { b64: string } | null>(fotos: T[]): T[] {
  const vistos = new Set<string>();
  return fotos.map((f) => {
    if (!f || !f.b64) return f;
    if (vistos.has(f.b64)) return null as T;
    vistos.add(f.b64);
    return f;
  });
}
