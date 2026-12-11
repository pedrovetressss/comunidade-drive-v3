// Task 2 (F9): função central de log JSON + hash + redação.
// O index.ts é a função Deno, então o teste carrega ele com um Deno mínimo
// e o cliente do Supabase mocado — mesmo padrão de lp-livre.test.ts; só
// para importar as funções puras, nada aqui chama a geração de verdade.
import { describe, expect, it, mock } from 'bun:test';

// Estado do mock do Supabase, controlado pelos testes de registrar():
// `ultimoInsert` guarda o objeto do último insert; `falharInsert` faz o
// insert lançar (banco fora) para provar que registrar() nunca lança;
// `erroInsert` faz o insert resolver { data: null, error } (erro de banco
// no Supabase JS, ex.: coluna inexistente); `semIdInsert` faz resolver
// { data: {} } sem id. Ambos resetados em finally, como falharInsert.
let ultimoInsert: Record<string, unknown> | null = null;
let falharInsert = false;
let erroInsert: Record<string, unknown> | null = null;
let semIdInsert = false;

mock.module('npm:@supabase/supabase-js@2', () => ({
  createClient: () => ({ from: () => eloDb(), rpc: async () => ({ data: null, error: null }) }),
}));
type EloEstado = { inseriu?: unknown; erro?: unknown; semId?: boolean };
function eloDb(est: EloEstado = {}): Record<string, unknown> {
  // A cadeia que passou por insert resolve .single() com { id: 42 } (o id
  // que o banco devolveria); com erroInsert, resolve { data: null, error };
  // com semIdInsert, resolve { data: {} } sem id; as demais cadeias
  // resolvem { data: null }.
  const p = Promise.resolve(
    est.erro ? { data: null, error: est.erro }
    : est.semId ? { data: {}, error: null }
    : est.inseriu ? { data: { id: 42 }, error: null }
    : { data: null, error: null },
  );
  const o: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'neq', 'lt', 'lte', 'gt', 'gte', 'order', 'limit', 'single', 'maybeSingle', 'upsert', 'delete', 'update']) o[m] = () => eloDb(est);
  o.insert = (obj: unknown) => {
    if (falharInsert) throw new Error('banco fora');
    ultimoInsert = obj as Record<string, unknown>;
    return eloDb({ ...est, inseriu: obj, erro: erroInsert, semId: semIdInsert });
  };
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

// O `?logs` força uma instância própria do index.ts neste arquivo: o
// Bun compartilha o cache de módulos entre os arquivos de teste e o mock
// do Supabase do primeiro arquivo carregado venceria (mesmo padrão de
// lp-fase4.test.ts, que usa `?fase4`). Sem ele, registrar() aqui usaria o
// mock genérico de outro arquivo e nunca devolveria o id.
const { linhaLogLP, logLP, logErroLP, sha256Hex, cortarTextoLog, LIMITE_TEXTO_LOG, lp, receitaEstilo, registrar } = await import('./index.ts?logs');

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

describe('registrar() devolve id e grava estilo, fotos_por, progresso_id (F1/F5/F8)', () => {
  // `g` falso no formato de gerar(): só os campos que registrar() lê.
  const gFalso = () => ({
    valor: { titulo: 'x' }, modelo: 'gemini-3.5-flash-lite',
    uso: { promptTokenCount: 100, candidatesTokenCount: 50, thoughtsTokenCount: 0, cachedContentTokenCount: 10 },
    tentativas: [{ modelo: 'gemini-3.5-flash-lite', ok: true, ms: 100 }], ms: 123,
  });
  const uuid = '11111111-2222-3333-4444-555555555555';

  it('registrar grava estilo, fotos_por e progresso_id e devolve o id', async () => {
    ultimoInsert = null;
    const id = await registrar('uid-teste', 'lp', gFalso(), 2, { estilo: 'apple', fotosPor: 'embedding', progressoId: uuid });
    expect(id).toBe(42);
    expect(ultimoInsert?.tipo).toBe('lp');
    expect(ultimoInsert?.imagens).toBe(2);
    expect(ultimoInsert?.estilo).toBe('apple');
    expect(ultimoInsert?.fotos_por).toBe('embedding');
    expect(ultimoInsert?.progresso_id).toBe(uuid);
  });

  it('registrar com o banco fora devolve null e não lança (Review Focus 2)', async () => {
    falharInsert = true;
    try {
      await expect(registrar('uid-teste', 'lp', gFalso(), 0, { estilo: 'apple', fotosPor: 'relevancia', progressoId: uuid })).resolves.toBeNull();
    } finally { falharInsert = false; }
  });

  it('registrar com erro do Supabase devolve null e não lança (I-2: coluna inexistente até a Task 12)', async () => {
    // No Supabase JS, um erro de banco volta como `error`, não como throw:
    // é o ramo que certamente executa ao vivo até a Task 12 aplicar a migration.
    erroInsert = { message: 'column "estilo" does not exist' };
    try {
      await expect(registrar('uid-teste', 'lp', gFalso(), 0, { estilo: 'apple', fotosPor: 'relevancia', progressoId: uuid })).resolves.toBeNull();
    } finally { erroInsert = null; }
  });

  it('registrar com data sem id devolve null e não lança (I-2)', async () => {
    semIdInsert = true;
    try {
      await expect(registrar('uid-teste', 'lp', gFalso(), 0, { estilo: 'apple', fotosPor: 'relevancia', progressoId: uuid })).resolves.toBeNull();
    } finally { semIdInsert = false; }
  });

  it('registrar sem progresso_id grava progresso_id null (Review Focus 4)', async () => {
    ultimoInsert = null;
    const id = await registrar('uid-teste', 'lp', gFalso(), 0, { estilo: 'apple', fotosPor: 'relevancia' });
    expect(id).toBe(42);
    expect(ultimoInsert?.progresso_id).toBeNull();
    expect(ultimoInsert?.estilo).toBe('apple');
    expect(ultimoInsert?.fotos_por).toBe('relevancia');
  });

  it('registrar sem extra grava as 3 colunas novas como null (outros tipos continuam iguais)', async () => {
    ultimoInsert = null;
    const id = await registrar('uid-teste', 'chat', gFalso());
    expect(id).toBe(42);
    expect(ultimoInsert?.estilo).toBeNull();
    expect(ultimoInsert?.fotos_por).toBeNull();
    expect(ultimoInsert?.progresso_id).toBeNull();
  });
});
