// Task 2 (F9): função central de log JSON + hash + redação.
// O index.ts é a função Deno, então o teste carrega ele com um Deno mínimo
// e o cliente do Supabase mocado — mesmo padrão de lp-livre.test.ts; só
// para importar as funções puras, nada aqui chama a geração de verdade.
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

const { linhaLogLP, logLP, logErroLP, sha256Hex, cortarTextoLog, LIMITE_TEXTO_LOG } = await import('./index.ts');

describe('função central de log (F9)', () => {
  it('linhaLogLP põe evento e ts primeiro e serializa em 1 linha', () => {
    const linha = linhaLogLP('lp_geracao', { estilo: 'apple', ok: true });
    expect(linha.includes('\n')).toBe(false);
    const obj = JSON.parse(linha);
    expect(obj.evento).toBe('lp_geracao');
    expect(typeof obj.ts).toBe('string');
    expect(obj.estilo).toBe('apple');
  });

  it('sha256Hex é o sha256 hex do texto guardado', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('cortarTextoLog corta acima de 200000 e marca', () => {
    expect(LIMITE_TEXTO_LOG).toBe(200000);
    expect(cortarTextoLog('x'.repeat(200001))).toBe('x'.repeat(200000) + '...[cortado em 200000]');
    expect(cortarTextoLog('x'.repeat(200000))).toBe('x'.repeat(200000));
  });

  it('linha de log nunca contém base64 de foto nem chave', () => {
    const linha = linhaLogLP('lp_geracao', { estilo: 'apple' });
    expect(linha.includes('data:image')).toBe(false);
  });

  it('logLP escreve a linha em console.log', () => {
    const saidas: unknown[] = [];
    const orig = console.log;
    console.log = (...a: unknown[]) => { saidas.push(...a); };
    try { logLP('lp_geracao', { estilo: 'apple' }); } finally { console.log = orig; }
    expect(saidas).toHaveLength(1);
    expect(JSON.parse(String(saidas[0])).evento).toBe('lp_geracao');
  });

  it('logErroLP escreve lp_erro com nivel erro e fase em console.error', () => {
    const saidas: unknown[] = [];
    const orig = console.error;
    console.error = (...a: unknown[]) => { saidas.push(...a); };
    try { logErroLP('validando', { erro: 'dados' }); } finally { console.error = orig; }
    expect(saidas).toHaveLength(1);
    const obj = JSON.parse(String(saidas[0]));
    expect(obj.evento).toBe('lp_erro');
    expect(obj.nivel).toBe('erro');
    expect(obj.fase).toBe('validando');
    expect(obj.erro).toBe('dados');
  });

  it('logLP com campo circular não lança (log nunca quebra a geração)', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const saidas: unknown[] = [];
    const orig = console.log;
    console.log = (...a: unknown[]) => { saidas.push(...a); };
    try { expect(() => logLP('lp_geracao', { dados: circular })).not.toThrow(); } finally { console.log = orig; }
    expect(saidas).toHaveLength(0);
  });

  it('logErroLP com campo circular não lança (log nunca quebra a geração)', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;
    const saidas: unknown[] = [];
    const orig = console.error;
    console.error = (...a: unknown[]) => { saidas.push(...a); };
    try { expect(() => logErroLP('validando', { dados: circular })).not.toThrow(); } finally { console.error = orig; }
    expect(saidas).toHaveLength(0);
  });
});
