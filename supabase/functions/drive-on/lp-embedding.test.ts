// Embedding opção 1 (item 13 do workflow): ranquear por sentido as fotos do
// banco na geração da LP. O index.ts é a função Deno, então o teste carrega
// ele com um Deno mínimo e o cliente do Supabase mocado — só para importar as
// funções puras e as de rede; nada aqui chama a geração de verdade.
import { describe, expect, it, mock } from 'bun:test';

mock.module('npm:@supabase/supabase-js@2', () => ({
  // Fase 4: o `from` precisa existir porque o registro de módulos é
  // compartilhado na suíte e outro teste importa o index.ts, que usa
  // insert/upsert/delete em registrar() e no progresso — sem ler o resultado.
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

const { buscarCandidatas, embedsEmLote, cosseno, escolherFotosPorSentido } = await import('./index.ts');

const resposta = (dados: unknown, status = 200) => new Response(JSON.stringify(dados), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

const fotoBanco = (id: number, titulo: string, tags: string[] = []) => ({
  id, title: titulo, tags,
  image: { source: { url: `https://img.freepik.com/foto-${id}.jpg` } },
});

describe('similaridade de cosseno', () => {
  it('vetores iguais valem 1, ortogonais 0 e opostos -1', () => {
    expect(cosseno([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosseno([1, 2], [2, 4])).toBeCloseTo(1);
    expect(cosseno([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosseno([1, 0], [-1, 0])).toBeCloseTo(-1);
  });

  it('norma zero vale 0 em vez de quebrar', () => {
    expect(cosseno([0, 0], [1, 2])).toBe(0);
    expect(cosseno([1, 2], [0, 0])).toBe(0);
  });
});

describe('escolha por sentido', () => {
  const candidatas = [
    { id: 1, caminho: '/a.jpg', titulo: 'Bolo de festa', texto: 'Bolo de festa' },
    { id: 2, caminho: '/b.jpg', titulo: 'Salão vazio', texto: 'Salão vazio' },
    { id: 3, caminho: '/c.jpg', titulo: 'Bolo de chocolate', texto: 'Bolo de chocolate' },
  ];

  it('pega a melhor não usada e pula as usadas', () => {
    const escolhidas = escolherFotosPorSentido(
      [[1, 0], [0, 1]],
      [
        { candidatas, vetores: [[1, 0], [0, 1], [0.9, 0.1]] },
        { candidatas, vetores: [[1, 0], [0, 1], [0.9, 0.1]] },
      ],
      new Set([1]),
    );
    // Espaço 1 (direção [1,0]): id 1 é a melhor, mas está usada — vai a 3.
    expect(escolhidas[0]?.id).toBe(3);
    // Espaço 2 (direção [0,1]): id 2 é a melhor e não foi usada.
    expect(escolhidas[1]?.id).toBe(2);
  });

  it('não repete a mesma foto em dois espaços', () => {
    const escolhidas = escolherFotosPorSentido(
      [[1, 0], [1, 0]],
      [
        { candidatas, vetores: [[1, 0], [0, 1], [0.9, 0.1]] },
        { candidatas, vetores: [[1, 0], [0, 1], [0.9, 0.1]] },
      ],
      new Set(),
    );
    expect(escolhidas[0]?.id).toBe(1);
    expect(escolhidas[1]?.id).toBe(3);
  });

  it('devolve null no espaço sem candidata livre', () => {
    const escolhidas = escolherFotosPorSentido(
      [[1, 0]],
      [{ candidatas, vetores: [[1, 0], [0, 1], [0.9, 0.1]] }],
      new Set([1, 2, 3]),
    );
    expect(escolhidas).toEqual([null]);
  });
});

describe('busca de candidatas no banco', () => {
  it('devolve a lista em ordem de relevância, com o texto da foto', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => resposta({ data: [
      fotoBanco(1, 'Bolo de aniversário', ['festa', 'aniversário']),
      fotoBanco(2, 'Salão de festas'),
    ] });
    try {
      const lista = await buscarCandidatas('bolo festa', false, new Set());
      expect(lista.map((c) => c.id)).toEqual([1, 2]);
      expect(lista[0].texto).toBe('Bolo de aniversário festa aniversário');
      expect(lista[0].caminho).toBe('/foto-1.jpg');
    } finally {
      globalThis.fetch = original;
    }
  });

  it('filtra sem URL e as já usadas, sem embaralhar', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => resposta({ data: [
      fotoBanco(1, 'Primeira'),
      { id: 2, title: 'Sem URL', image: { source: {} } },
      fotoBanco(3, 'Terceira'),
    ] });
    try {
      const lista = await buscarCandidatas('bolo', false, new Set([3]));
      expect(lista.map((c) => c.id)).toEqual([1]);
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe('embeds em lote', () => {
  it('faz uma só chamada com todos os textos juntos', async () => {
    const original = globalThis.fetch;
    const chamadas: { url: string; corpo: unknown }[] = [];
    globalThis.fetch = async (input, init) => {
      chamadas.push({ url: String(input), corpo: JSON.parse(String((init as RequestInit).body)) });
      return resposta({ embeddings: [{ values: [1, 0] }, { values: [0, 1] }, { values: [1, 1] }] });
    };
    try {
      const vetores = await embedsEmLote(['bolo festa', 'Bolo de aniversário', 'Salão']);
      expect(vetores).toEqual([[1, 0], [0, 1], [1, 1]]);
      expect(chamadas).toHaveLength(1);
      expect(chamadas[0].url).toBe('https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:batchEmbedContents');
      expect(chamadas[0].corpo).toEqual({ requests: [
        { model: 'models/text-embedding-004', content: { parts: [{ text: 'bolo festa' }] } },
        { model: 'models/text-embedding-004', content: { parts: [{ text: 'Bolo de aniversário' }] } },
        { model: 'models/text-embedding-004', content: { parts: [{ text: 'Salão' }] } },
      ] });
    } finally {
      globalThis.fetch = original;
    }
  });

  it('fallback: devolve null quando o lote falha (ordem de relevância vale)', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => resposta({ error: { message: 'cota' } }, 429);
    try {
      expect(await embedsEmLote(['bolo festa'])).toBeNull();
    } finally {
      globalThis.fetch = original;
    }
  });

  it('fallback: devolve null quando a resposta vem com contagem errada', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => resposta({ embeddings: [{ values: [1, 0] }] });
    try {
      expect(await embedsEmLote(['a', 'b'])).toBeNull();
    } finally {
      globalThis.fetch = original;
    }
  });

  it('fallback: devolve null quando a chamada lança erro', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => { throw new Error('rede caiu'); };
    try {
      expect(await embedsEmLote(['bolo festa'])).toBeNull();
    } finally {
      globalThis.fetch = original;
    }
  });
});
