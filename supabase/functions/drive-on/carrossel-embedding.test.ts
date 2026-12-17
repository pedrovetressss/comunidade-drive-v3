// Fotos do carrossel vêm do banco de imagens: sorteio entre as mais
// relevantes, sem repetir foto e substituindo falha/repetição. O index.ts é a função Deno, então o teste carrega ele
// com um Deno mínimo e o cliente do Supabase mocado — só para importar a
// função de escolha das fotos; nada aqui chama a geração de verdade.
import { describe, expect, it, mock } from 'bun:test';

mock.module('npm:@supabase/supabase-js@2', () => ({
  createClient: () => ({ from: () => eloDb(), rpc: async () => ({ data: null, error: null }) }),
}));
function eloDb(): Record<string, unknown> {
  const p = Promise.resolve({ data: null, error: null });
  const o: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'neq', 'lt', 'lte', 'gt', 'gte', 'order', 'limit', 'single', 'maybeSingle', 'upsert', 'insert', 'delete', 'update']) o[m] = () => eloDb();
  o.then = p.then.bind(p);
  o.catch = p.catch.bind(p);
  return o;
}
(globalThis as unknown as { Deno: unknown }).Deno = {
  env: {
    get: (k: string) =>
      ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', GEMINI_API_KEY: 'chave-teste', MAGNIFIC_API_KEY: 'm' } as Record<string, string>)[k] ?? '',
  },
  serve: (_h: unknown) => {},
};

const { fotosCarrossel } = await import('./index.ts');

const resposta = (dados: unknown, status = 200) => new Response(JSON.stringify(dados), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

const fotoBanco = (id: number, titulo: string, tags: string[] = []) => ({
  id, title: titulo, tags,
  image: { source: { url: `https://img.freepik.com/foto-${id}.jpg` } },
});

// O download devolve o id dentro dos bytes, para o teste saber qual foto
// foi escolhida só pelo b64: atob(b64) vira 'foto-<id>'.
const idDaFoto = (f: { b64: string } | null) => (f ? Buffer.from(f.b64, 'base64').toString() : null);

type Roteador = {
  porTermo: Record<string, ReturnType<typeof fotoBanco>[]>;
  vetores?: number[][];
  geminiOk?: boolean;
};
// Roteia cada fetch pelo endereço: busca do banco por termo, lote de
// embedding do Gemini, download sem marca e download do arquivo.
function mocarFetch(r: Roteador) {
  const original = globalThis.fetch;
  const chamadas = { gemini: [] as unknown[], banco: [] as string[] };
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    if (url.includes('batchEmbedContents')) {
      chamadas.gemini.push(JSON.parse(String((init as RequestInit).body)));
      if (r.geminiOk === false) return resposta({ error: { message: 'cota' } }, 429);
      return resposta({ embeddings: (r.vetores || []).map((values) => ({ values })) });
    }
    if (url.includes('/resources/') && url.includes('/download')) {
      const id = url.match(/\/resources\/(\d+)\/download/)?.[1];
      return resposta({ data: { url: `https://cdn.exemplo/foto-${id}.jpg` } });
    }
    if (url.startsWith('https://cdn.exemplo/')) {
      const id = url.match(/foto-(\d+)\.jpg/)?.[1];
      return new Response(new TextEncoder().encode(`foto-${id}`));
    }
    if (url.includes('api.magnific.com/v1/resources?')) {
      const termo = new URL(url).searchParams.get('term') || '';
      chamadas.banco.push(termo);
      return resposta({ data: r.porTermo[termo] || [] });
    }
    throw new Error(`fetch não mocado: ${url}`);
  };
  return { original, chamadas };
}

describe('fotos do carrossel no banco de imagens', () => {
  it('pega capa e slides do banco, sem repetir e sem chamar embedding', async () => {
    const { original, chamadas } = mocarFetch({
      porTermo: {
        'café aconchegante': [fotoBanco(1, 'Café'), fotoBanco(2, 'Xícara')],
        'pão artesanal': [fotoBanco(1, 'Café'), fotoBanco(4, 'Pão')],
        'barista café': [fotoBanco(6, 'Barista'), fotoBanco(2, 'Xícara')],
      },
    });
    try {
      const r = await fotosCarrossel('café aconchegante', [
        { busca: 'pão artesanal', titulo: 'Pão', texto: 'Receita' },
        { busca: 'barista café', titulo: 'Barista', texto: 'Preparo' },
      ]);
      expect(r.fotosPor).toBe('relevancia');
      const ids = [r.arte, ...r.fotos].map(idDaFoto);
      expect(ids.every(Boolean)).toBe(true);
      expect(new Set(ids).size).toBe(3);
      expect(chamadas.gemini).toHaveLength(0);
    } finally { globalThis.fetch = original; }
  });

  it('capa da pessoa fica fora e slide sem assunto vale null', async () => {
    const { original, chamadas } = mocarFetch({ porTermo: { pão: [fotoBanco(21, 'Pão')] } });
    try {
      const r = await fotosCarrossel(null, [
        { busca: 'pão', titulo: 'Pão', texto: 'Receita' },
        { busca: '', titulo: '', texto: 'sem assunto' },
      ]);
      expect(r.arte).toBeNull();
      expect(r.fotos.map(idDaFoto)).toEqual(['foto-21', null]);
      expect(chamadas.gemini).toHaveLength(0);
    } finally { globalThis.fetch = original; }
  });

  it('sem candidatas devolve null sem quebrar', async () => {
    const { original } = mocarFetch({ porTermo: {} });
    try {
      const r = await fotosCarrossel('café', [{ busca: 'pão', titulo: 'Pão', texto: 'Receita' }]);
      expect(r.fotosPor).toBe('relevancia');
      expect(r.arte).toBeNull();
      expect(r.fotos).toEqual([null]);
    } finally { globalThis.fetch = original; }
  });
});
