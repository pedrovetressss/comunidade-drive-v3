// Mídia do banco (Magnific): busca de foto e vídeo, candidatas, embeddings e escolha de foto por
// sentido, arte da capa e utilitários de bytes/HTML. Importa de base.ts.
import { GEMINI, MAGNIFIC } from './base.ts';
import { decodificarMidia } from './lp-media.ts';

export async function buscarFoto(termo: string, deitada: boolean, usados: Set<number>) {
  const q = new URLSearchParams({ term: termo, limit: '12', order: 'relevance', 'filters[content_type][photo]': '1', 'filters[license][freemium]': '1' });
  if (deitada) q.set('filters[orientation][landscape]', '1');
  const r = await fetch(`https://api.magnific.com/v1/resources?${q}`, { headers: { 'x-magnific-api-key': MAGNIFIC, 'Accept-Language': 'pt-BR' } });
  if (!r.ok) return null;
  const d = await r.json();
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
  if (!it) return null;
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
export async function buscarCandidatas(termo: string, deitada: boolean, usados: Set<number>, info?: { motivo?: string; ms?: number; status?: number | null }): Promise<CandidataFoto[]> {
  const inicio = Date.now();
  const fim = (lista: CandidataFoto[], motivo: string, status: number | null) => {
    if (info) { info.motivo = motivo; info.status = status; info.ms = Date.now() - inicio; }
    return lista;
  };
  try {
    const q = new URLSearchParams({ term: termo, limit: '12', order: 'relevance', 'filters[content_type][photo]': '1', 'filters[license][freemium]': '1' });
    if (deitada) q.set('filters[orientation][landscape]', '1');
    const r = await fetch(`https://api.magnific.com/v1/resources?${q}`, { headers: { 'x-magnific-api-key': MAGNIFIC, 'Accept-Language': 'pt-BR' } });
    if (!r.ok) return fim([], `http_${r.status}`, r.status);
    const d = await r.json().catch(() => null);
    if (!d || !Array.isArray(d.data)) return fim([], 'sem_dados', r.status);
    return fim((d.data as Record<string, unknown>[]).filter((it) => {
      const u = (it?.image as Record<string, unknown> | undefined)?.source as Record<string, unknown> | undefined;
      return typeof u?.url === 'string' && u.url && !usados.has(it.id as number);
    }).map((it) => {
      const u = ((it.image as Record<string, unknown>).source as Record<string, unknown>).url as string;
      return { id: it.id as number, caminho: new URL(u).pathname, titulo: String(it.title || ''), texto: textoCandidata(it) };
    }), 'ok', r.status);
  } catch {
    return fim([], 'rede', null);
  }
}
// Uma só chamada em lote para transformar textos em vetores. Em qualquer
// falha devolve { vetores: null, motivo, ms } e nunca lança erro — a
// geração continua por relevância. `motivo` diz por que falhou, para o
// log da geração (F5): 'sem_chave' | 'sem_textos' | 'http_<status>' |
// 'resposta_invalida' | 'timeout_10s' | 'rede'. `ms` é o tempo da chamada.
export async function embedsEmLote(textos: string[]): Promise<{ vetores: number[][] | null; motivo: string | null; ms: number }> {
  const inicio = Date.now();
  const fim = (vetores: number[][] | null, motivo: string | null) => ({ vetores, motivo, ms: Date.now() - inicio });
  if (!GEMINI) return fim(null, 'sem_chave');
  if (!textos.length) return fim(null, 'sem_textos');
  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), 10000);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:batchEmbedContents', {
      method: 'POST',
      headers: { 'x-goog-api-key': GEMINI, 'Content-Type': 'application/json' },
      body: JSON.stringify({ requests: textos.map((text) => ({ model: 'models/text-embedding-004', content: { parts: [{ text }] } })) }),
      signal: controle.signal,
    });
    if (!r.ok) return fim(null, `http_${r.status}`);
    const d = await r.json().catch(() => null);
    const vetores = d?.embeddings;
    if (!Array.isArray(vetores) || vetores.length !== textos.length) return fim(null, 'resposta_invalida');
    const saida: number[][] = [];
    for (const e of vetores) {
      const v = (e as Record<string, unknown>)?.values;
      if (!Array.isArray(v) || !v.every((n) => typeof n === 'number')) return fim(null, 'resposta_invalida');
      saida.push(v as number[]);
    }
    return fim(saida, null);
  } catch {
    // O abort do timer de 10 s rejeita o fetch: distinguir do erro de rede
    // pelo sinal abortado (o fetch pode lançar AbortError por outros
    // motivos, mas aqui só o nosso timer aborta o sinal).
    return fim(null, controle.signal.aborted ? 'timeout_10s' : 'rede');
  } finally {
    clearTimeout(tempo);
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
export async function linkSemMarca(id: number, info?: { motivo?: string; status?: number | null }) {
  const r = await fetch(`https://api.magnific.com/v1/resources/${id}/download?image_size=medium`, { headers: { 'x-magnific-api-key': MAGNIFIC } }).catch(() => null);
  if (!r) { if (info) { info.motivo = 'rede'; info.status = null; } return null; }
  if (!r.ok) { if (info) { info.motivo = `http_${r.status}`; info.status = r.status; } return null; }
  const d = await r.json().catch(() => null);
  const url = (d?.data?.url as string | undefined) || null;
  if (info) { info.motivo = url ? 'ok' : 'sem_url'; info.status = r.status; }
  return url;
}
export async function buscarVideo(termo: string) {
  const q = new URLSearchParams({ term: termo, page: '1', order: 'relevance' });
  q.append('filters[aspect_ratio]', '16:9');
  q.append('filters[license][free]', 'true');
  q.append('filters[resolution][720]', 'true');
  q.append('filters[duration][from]', '1');
  q.append('filters[duration][to]', '8');
  const r = await fetch(`https://api.magnific.com/v1/videos?${q}`, { headers: { 'x-magnific-api-key': MAGNIFIC, 'Accept-Language': 'pt-BR' } });
  if (!r.ok) throw new Error(`A busca de vídeos no banco falhou (HTTP ${r.status}).`);
  const d = await r.json();
  const video = (d.data || []).find((item: Record<string, unknown>) => item.active !== false && item.premium !== 1);
  if (!video) return null;
  const id = Number(video.best_asset_for_ai || video.id);
  if (!Number.isInteger(id) || id < 1) return null;
  const download = await fetch(`https://api.magnific.com/v1/videos/${id}/download`, { headers: { 'x-magnific-api-key': MAGNIFIC, 'Accept-Language': 'pt-BR' } });
  if (!download.ok) throw new Error(`O vídeo do banco não pôde ser baixado (HTTP ${download.status}).`);
  const respostaDownload = await download.json();
  const nomeArquivo = String(respostaDownload?.data?.filename || '');
  if (!/\.mp4$/i.test(nomeArquivo)) throw new Error('O vídeo encontrado no banco não está em MP4.');
  const link = respostaDownload?.data?.url;
  if (typeof link !== 'string' || new URL(link).protocol !== 'https:') throw new Error('O banco não devolveu um link seguro para o vídeo.');
  const arquivo = await fetch(link);
  if (!arquivo.ok) throw new Error(`O arquivo de vídeo do banco não pôde ser lido (HTTP ${arquivo.status}).`);
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  if (!bytes.length || bytes.length > 2.5 * 1024 * 1024) throw new Error('O vídeo encontrado no banco passa do limite de 2,5 MB.');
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
function sanear(html: string) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '').replace(/javascript:/gi, '');
}

export async function arteBanco(busca: string) {
  const achou = await buscarFoto(busca, false, new Set()).catch(() => null);
  const url = achou && (await linkSemMarca(achou.id));
  if (!url) return null;
  try {
    const r = await fetch(url); if (!r.ok) return null;
    return { b64: b64(new Uint8Array(await r.arrayBuffer())), tipo: 'image/jpeg', fonte: 'banco' };
  } catch { return null; }
}
