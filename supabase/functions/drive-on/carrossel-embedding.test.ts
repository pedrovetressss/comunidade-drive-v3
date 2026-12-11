// Embedding opção 1 no carrossel: ranquear por sentido as fotos do banco da
// capa e dos slides, sem repetir foto, com fallback para o caminho antigo
// quando o lote falha. O index.ts é a função Deno, então o teste carrega ele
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

describe('escolha das fotos do carrossel por sentido', () => {
  it('ranqueia capa + slides por cosseno, sem repetir foto entre os espaços', async () => {
    const { original, chamadas } = mocarFetch({
      porTermo: {
        'café aconchegante': [fotoBanco(1, 'Café aconchegante com sofá', ['café']), fotoBanco(2, 'Xícara de café na mesa'), fotoBanco(3, 'Salão vazio')],
        'pão artesanal': [fotoBanco(1, 'Café aconchegante com sofá', ['café']), fotoBanco(4, 'Pão artesanal na mesa'), fotoBanco(5, 'Farinha e trigo')],
        'barista café': [fotoBanco(6, 'Barista servindo café'), fotoBanco(2, 'Xícara de café na mesa'), fotoBanco(7, 'Cafeteria vazia')],
      },
      // Ordem dos textos: 3 espaços (capa, slide 1, slide 2) + 9 candidatas
      // (3 da capa, 3 do slide 1, 3 do slide 2).
      vetores: [
        [1, 0], [0, 1], [1, 1],
        [1, 0], [0, 1], [0.2, 0.1],
        [1, 0], [0, 1], [0.1, 0.2],
        [1, 1], [0, 1], [1, 0],
      ],
    });
    try {
      const r = await fotosCarrossel('café aconchegante', [
        { busca: 'pão artesanal', titulo: 'Pão artesanal', texto: 'Como fazer pão em casa' },
        { busca: 'barista café', titulo: 'Barista', texto: 'O barista prepara o café' },
      ]);
      expect(r.fotosPor).toBe('embedding');
      // Capa [1,0] pega o id 1; slide 1 [0,1] pega o id 4 (o id 1, melhor
      // da capa, já está usado e não se repete); slide 2 [1,1] pega o id 6.
      expect(idDaFoto(r.arte)).toBe('foto-1');
      expect(r.fotos.map(idDaFoto)).toEqual(['foto-4', 'foto-6']);
      // Uma só chamada de embedding com todos os textos juntos, no padrão
      // `${busca}. ${titulo}. ${texto curto}` da LP.
      expect(chamadas.gemini).toHaveLength(1);
      const textos = (chamadas.gemini[0] as { requests: { content: { parts: { text: string }[] } }[] }).requests.map((x) => x.content.parts[0].text);
      expect(textos.slice(0, 3)).toEqual([
        'café aconchegante',
        'pão artesanal. Como fazer pão em casa',
        'barista café. Barista. O barista prepara o café',
      ]);
      expect(textos).toHaveLength(12);
      expect(chamadas.banco.sort()).toEqual(['barista café', 'café aconchegante', 'pão artesanal']);
    } finally {
      globalThis.fetch = original;
    }
  });

  it('capa com foto da pessoa não entra no embedding; slide sem busca e sem título vale null', async () => {
    const { original, chamadas } = mocarFetch({
      porTermo: {
        pão: [fotoBanco(21, 'Pão artesanal na mesa')],
      },
      vetores: [[1, 0], [1, 0]],
    });
    try {
      const r = await fotosCarrossel(null, [
        { busca: 'pão', titulo: 'Pão', texto: 'Receita de pão' },
        { busca: '', titulo: '', texto: 'sem assunto' },
      ]);
      expect(r.fotosPor).toBe('embedding');
      expect(r.arte).toBeNull();
      expect(r.fotos.map(idDaFoto)).toEqual(['foto-21', null]);
      // Só 1 espaço no lote (o slide sem busca e sem título ficou fora):
      // 1 texto de espaço + 1 de candidata.
      const textos = (chamadas.gemini[0] as { requests: { content: { parts: { text: string }[] } }[] }).requests.map((x) => x.content.parts[0].text);
      expect(textos).toEqual(['pão. Receita de pão', 'Pão artesanal na mesa']);
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe('fallback do carrossel para o caminho antigo', () => {
  it('quando o embedding retorna null, volta ao arteBanco por espaço e a geração continua', async () => {
    const { original, chamadas } = mocarFetch({
      porTermo: {
        'café aconchegante': [fotoBanco(10, 'Café aconchegante')],
        'pão artesanal': [fotoBanco(11, 'Pão artesanal')],
        'barista café': [fotoBanco(12, 'Barista servindo café')],
      },
      geminiOk: false,
    });
    try {
      const r = await fotosCarrossel('café aconchegante', [
        { busca: 'pão artesanal', titulo: 'Pão artesanal', texto: 'Como fazer pão em casa' },
        { busca: 'barista café', titulo: 'Barista', texto: 'O barista prepara o café' },
      ]);
      expect(r.fotosPor).toBe('relevancia');
      expect(idDaFoto(r.arte)).toBe('foto-10');
      expect(r.fotos.map(idDaFoto)).toEqual(['foto-11', 'foto-12']);
      expect(chamadas.gemini).toHaveLength(1);
    } finally {
      globalThis.fetch = original;
    }
  });

  it('sem candidatas no banco, não quebra: volta ao caminho antigo e devolve null', async () => {
    const { original, chamadas } = mocarFetch({ porTermo: {} });
    try {
      const r = await fotosCarrossel('café aconchegante', [
        { busca: 'pão artesanal', titulo: 'Pão artesanal', texto: 'Como fazer pão em casa' },
      ]);
      expect(r.fotosPor).toBe('relevancia');
      expect(r.arte).toBeNull();
      expect(r.fotos).toEqual([null]);
      // Sem candidatas, nem tenta o lote de embedding.
      expect(chamadas.gemini).toHaveLength(0);
    } finally {
      globalThis.fetch = original;
    }
  });
});
