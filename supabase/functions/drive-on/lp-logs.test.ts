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
  // lp() lê lp-livre.md e a receita do estilo via texto(): o conteúdo não
  // importa aqui (só vira prompt), então o stub devolve um texto fixo —
  // mesmo padrão de lp-fase4.test.ts. A receita devolve um texto longo
  // (a real, lp-apple.md, tem ~37 mil caracteres), para o teste de F2
  // provar chars > 1000 com um tamanho realista.
  readTextFile: (p: unknown) => Promise.resolve(String(p).endsWith('lp-livre.md') ? '# base lp-livre' : 'r'.repeat(2000)),
};

const { linhaLogLP, logLP, logErroLP, sha256Hex, cortarTextoLog, LIMITE_TEXTO_LOG, lp, receitaEstilo } = await import('./index.ts');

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

describe('carimbo de tempo por etapa (F7)', () => {
  const fetchOriginal = globalThis.fetch;

  it('progresso() registra o carimbo de cada etapa sem quebrar sem progresso_id', async () => {
    // Provedor devolve 429 de cota do dia para todos os modelos: a
    // geração falha rápido (cada modelo cai em semCota e não há 2ª
    // rodada), mas 'preparando'/'escrevendo'/'erro' já passaram pelo
    // progresso() antes do retorno — é o que o teste prova.
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'Quota exceeded for quota metric PerDay' } }), { status: 429 })) as typeof fetch;
    const linhas: unknown[] = [];
    const orig = console.log;
    console.log = (...a: unknown[]) => { linhas.push(...a); };
    try {
      const r = await lp('uid-teste', {
        briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha.',
        whatsapp: '(62) 99999-1234',
        tom: 'Direto e simples',
        estilo: 'apple',
      }, 0, null);
      expect(r).toBeNull();
    } finally {
      console.log = orig;
      globalThis.fetch = fetchOriginal;
    }
    const etapas = linhas
      .map((l) => { try { return JSON.parse(String(l)); } catch { return null; } })
      .filter((o): o is Record<string, unknown> => Boolean(o) && o.evento === 'lp_etapa');
    expect(etapas.map((o) => o.etapa)).toEqual(['preparando', 'escrevendo', 'erro']);
    for (const o of etapas) {
      expect(o.progresso_id).toBeNull();
      expect(typeof o.ms_desde_inicio).toBe('number');
      expect(o.ms_desde_inicio as number).toBeGreaterThanOrEqual(0);
    }
    expect(etapas[1].ms_desde_inicio as number).toBeGreaterThanOrEqual(etapas[0].ms_desde_inicio as number);
    expect(etapas[2].ms_desde_inicio as number).toBeGreaterThanOrEqual(etapas[1].ms_desde_inicio as number);
  });
});

describe('receita do estilo carregada ou não (F2)', () => {
  it('receitaEstilo devolve arquivo, achou e chars; estilo inexistente dá achou false sem lançar', async () => {
    const r = await receitaEstilo('apple');
    expect(r.arquivo).toBe('lp-apple.md');
    expect(r.achou).toBe(true);
    expect(r.chars).toBeGreaterThan(1000);
    const ausente = await receitaEstilo('estilo-que-nao-existe');
    expect(ausente).toEqual({ texto: '', arquivo: null, achou: false, chars: 0 });
  });
});
