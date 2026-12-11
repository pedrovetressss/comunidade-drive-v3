// Task 2 (F9): função central de log JSON + hash + redação.
// O index.ts é a função Deno, então o teste carrega ele com um Deno mínimo
// e o cliente do Supabase mocado — mesmo padrão de lp-livre.test.ts; só
// para importar as funções puras, nada aqui chama a geração de verdade.
import { describe, expect, it, mock } from 'bun:test';

// Estado do mock do Supabase, controlado pelos testes de registrar():
// `ultimoInsert` guarda o objeto do último insert; `insertsPorTabela`
// guarda todos os inserts com a tabela (para os testes de F3/F4
// distinguirem o insert de ia_chamadas_v3 do de ia_prompt_resposta_v3);
// `falharInsert` faz o insert lançar (banco fora) para provar que
// registrar() nunca lança; `erroInsert` faz o insert resolver
// { data: null, error } (erro de banco no Supabase JS, ex.: coluna
// inexistente); `semIdInsert` faz resolver { data: {} } sem id. Ambos
// resetados em finally, como falharInsert.
let ultimoInsert: Record<string, unknown> | null = null;
let ultimoUpsert: Record<string, unknown> | null = null;
let insertsPorTabela: { tabela: string; obj: Record<string, unknown> }[] = [];
let falharInsert = false;
let erroInsert: Record<string, unknown> | null = null;
let semIdInsert = false;

mock.module('npm:@supabase/supabase-js@2', () => ({
  createClient: () => ({ from: (tabela: string) => eloDb({ tabela }), rpc: async () => ({ data: null, error: null }) }),
}));
type EloEstado = { inseriu?: unknown; erro?: unknown; semId?: boolean; tabela?: string };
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
  o.upsert = (obj: unknown) => { ultimoUpsert = obj as Record<string, unknown>; return eloDb(est); };
  o.insert = (obj: unknown) => {
    if (falharInsert) throw new Error('banco fora');
    ultimoInsert = obj as Record<string, unknown>;
    insertsPorTabela.push({ tabela: est.tabela ?? '', obj: obj as Record<string, unknown> });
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
const { linhaLogLP, logLP, logErroLP, sha256Hex, cortarTextoLog, LIMITE_TEXTO_LOG, lp, gerar, receitaEstilo, registrar, textoPromptSemFotos, registrarPromptResposta, registrarProgressoLP, buscarCandidatas, linkSemMarca } = await import('./index.ts?logs');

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

describe('textoPromptSemFotos e registrarPromptResposta (F3/F4)', () => {
  it('textoPromptSemFotos troca base64 por marcador e mantém o texto', () => {
    const corpo = { systemInstruction: { parts: [{ text: 'SISTEMA' }] }, contents: [{ role: 'user', parts: [{ text: 'TEXTO' }, { inlineData: { data: 'AAAA', mimeType: 'image/jpeg' } }] }] };
    const { sistema, usuario } = textoPromptSemFotos(corpo);
    expect(sistema).toBe('SISTEMA');
    expect(usuario.includes('TEXTO')).toBe(true);
    expect(usuario.includes('AAAA')).toBe(false);
    expect(usuario.includes('base64 omitida')).toBe(true);
  });

  it('textoPromptSemFotos aceita o formato real (inline_data) e numera as fotos', () => {
    // partesComFotos() monta as fotos como { inline_data: { mime_type, data } };
    // o teste do brief usa inlineData — os dois formatos têm de virar marcador.
    const corpo = { systemInstruction: { parts: [{ text: 'S' }] }, contents: [{ role: 'user', parts: [{ text: 'T' }, { inline_data: { mime_type: 'image/jpeg', data: 'BBBB' } }, { text: 'U' }, { inline_data: { mime_type: 'image/png', data: 'CC' } }] }] };
    const { usuario } = textoPromptSemFotos(corpo);
    expect(usuario.includes('BBBB')).toBe(false);
    expect(usuario.includes('CC')).toBe(false);
    expect(usuario.includes('[foto_usuario 0: base64 omitida, 4 bytes]')).toBe(true);
    expect(usuario.includes('[foto_usuario 1: base64 omitida, 2 bytes]')).toBe(true);
    expect(usuario.includes('T')).toBe(true);
    expect(usuario.includes('U')).toBe(true);
  });

  it('textoPromptSemFotos sem sistema nem conteúdo não lança e devolve vazio', () => {
    expect(textoPromptSemFotos({})).toEqual({ sistema: '', usuario: '' });
    expect(textoPromptSemFotos(null)).toEqual({ sistema: '', usuario: '' });
    expect(textoPromptSemFotos(undefined)).toEqual({ sistema: '', usuario: '' });
  });

  it('prompt_hash é o sha256 do prompt_texto guardado (Review Focus 3)', async () => {
    ultimoInsert = null;
    await registrarPromptResposta(7, { user_id: 'uid-teste', progressoId: '11111111-2222-3333-4444-555555555555', estilo: 'apple', promptTexto: 'abc', promptSistemaChars: 2, promptUsuarioChars: 1, respostaTexto: 'xyz', modelo: 'gemini-3.5-flash-lite' });
    expect(ultimoInsert?.chamada_id).toBe(7);
    expect(ultimoInsert?.prompt_texto).toBe('abc');
    expect(ultimoInsert?.prompt_hash).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(ultimoInsert?.resposta_texto).toBe('xyz');
    expect(ultimoInsert?.resposta_hash).toBe(await sha256Hex('xyz'));
    expect(ultimoInsert?.resposta_chars).toBe(3);
    expect(ultimoInsert?.prompt_sistema_chars).toBe(2);
    expect(ultimoInsert?.prompt_usuario_chars).toBe(1);
    expect(ultimoInsert?.estilo).toBe('apple');
    expect(ultimoInsert?.modelo).toBe('gemini-3.5-flash-lite');
  });

  it('registrarPromptResposta sem resposta guarda resposta_hash null e resposta_chars 0', async () => {
    ultimoInsert = null;
    await registrarPromptResposta(7, { user_id: 'uid-teste', promptTexto: 'abc', promptSistemaChars: 2, promptUsuarioChars: 1, respostaTexto: null });
    expect(ultimoInsert?.resposta_hash).toBeNull();
    expect(ultimoInsert?.resposta_chars).toBe(0);
    expect(ultimoInsert?.resposta_texto).toBeNull();
    expect(ultimoInsert?.progresso_id).toBeNull();
    expect(ultimoInsert?.modelo).toBeNull();
  });

  it('registrarPromptResposta com resposta vazia guarda o hash do vazio e resposta_chars 0 (M-2)', async () => {
    ultimoInsert = null;
    await registrarPromptResposta(7, { user_id: 'uid-teste', promptTexto: 'abc', promptSistemaChars: 2, promptUsuarioChars: 1, respostaTexto: '' });
    expect(ultimoInsert?.resposta_texto).toBe('');
    expect(ultimoInsert?.resposta_hash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(ultimoInsert?.resposta_chars).toBe(0);
  });

  it('registrarPromptResposta sem chamadaId não lança e não insere', async () => {
    ultimoInsert = null;
    insertsPorTabela.length = 0;
    await expect(registrarPromptResposta(null, { user_id: 'uid-teste', promptTexto: 'x', promptSistemaChars: 0, promptUsuarioChars: 1 })).resolves.toBeUndefined();
    expect(ultimoInsert).toBeNull();
    expect(insertsPorTabela).toHaveLength(0);
  });

  it('registrarPromptResposta com o banco fora não lança (log nunca quebra a geração)', async () => {
    falharInsert = true;
    try {
      await expect(registrarPromptResposta(7, { user_id: 'uid-teste', promptTexto: 'x', promptSistemaChars: 0, promptUsuarioChars: 1 })).resolves.toBeUndefined();
    } finally { falharInsert = false; }
  });
});

describe('lp() grava prompt e resposta crua em ia_prompt_resposta_v3 (F3/F4)', () => {
  const fetchOriginal = globalThis.fetch;

  // Saída da IA válida (mesmo corpo do lp-fase4.test.ts).
  const corpoValido = `<header class="topo"><span>Padaria Pão Dourado</span><a class="btn" href="{{WHATSAPP}}">Chamar</a></header>
<section><div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"></div><h1>Pão fresco todo dia</h1></section>
<footer>Padaria Pão Dourado · São Paulo</footer>`;
  const saidaIA = JSON.stringify({
    titulo: 'Padaria Pão Dourado',
    descricao: 'Pão fresco todo dia em São Paulo.',
    cores: { principal: '#7c2d12', destaque: '#f59e0b', fundo: 'claro' },
    imagens: [
      { id: 1, busca: 'pão fresco padaria', alt: 'Pães frescos', foto_usuario: -1 },
      { id: 2, busca: 'bolo caseiro', alt: 'Bolo caseiro', foto_usuario: -1 },
      { id: 3, busca: 'café da manhã', alt: 'Café da manhã', foto_usuario: -1 },
    ],
    corpo: corpoValido,
    css: '.hero-foto img{border-radius:var(--r)}',
  });

  // Gemini devolve a LP válida; Magnific devolve candidatas; o embedding
  // dá 400 e cai para relevância (embedsEmLote devolve motivo http_400).
  const mockFetchSucesso = async (url: unknown) => {
    const u = String(url);
    if (u.includes('streamGenerateContent')) {
      const sse = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: saidaIA }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 200 } })}\n`;
      return new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }
    if (u.includes('batchEmbedContents')) return new Response('{}', { status: 400 });
    if (u.includes('/v1/resources?')) {
      return new Response(JSON.stringify({
        data: [11, 12, 13].map((id) => ({ id, title: `Foto ${id}`, tags: ['padaria'], image: { source: { url: `https://img.exemplo/foto-${id}.jpg` } } })),
      }), { status: 200 });
    }
    if (u.includes('/download?image_size=medium')) {
      const id = Number(/resources\/(\d+)\/download/.exec(u)?.[1] || 0);
      return new Response(JSON.stringify({ data: { url: `https://cdn.exemplo/foto-${id}.jpg` } }), { status: 200 });
    }
    if (u.startsWith('https://cdn.exemplo/foto-')) {
      return new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]), { status: 200 });
    }
    throw new Error(`fetch inesperado: ${u}`);
  };

  const briefingComFoto = {
    briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha.',
    whatsapp: '(62) 99999-1234',
    tom: 'Direto e simples',
    estilo: 'apple',
    fotos_usuario: [`data:image/jpeg;base64,${'A'.repeat(100)}`],
  };

  it('lp() bem-sucedida insere prompt sem base64 e resposta crua igual à saída da IA', async () => {
    globalThis.fetch = mockFetchSucesso as typeof fetch;
    insertsPorTabela.length = 0;
    try {
      const r = await lp('uid-teste', briefingComFoto, 0, '123e4567-e89b-12d3-a456-426614174000');
      expect(r).not.toBeNull();
      expect(r?.modelo).toBe('gemini-3.8-flash');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
    const pr = insertsPorTabela.find((i) => i.tabela === 'ia_prompt_resposta_v3');
    expect(pr).toBeDefined();
    // O chamada_id é o id que registrar() devolveu (42 no mock).
    expect(pr!.obj.chamada_id).toBe(42);
    expect(pr!.obj.user_id).toBe('uid-teste');
    expect(pr!.obj.progresso_id).toBe('123e4567-e89b-12d3-a456-426614174000');
    expect(pr!.obj.estilo).toBe('apple');
    // O prompt guardado nunca contém o base64 da foto do usuário.
    expect(String(pr!.obj.prompt_texto).includes('data:image')).toBe(false);
    expect(String(pr!.obj.prompt_texto).includes('A'.repeat(100))).toBe(false);
    expect(String(pr!.obj.prompt_texto).includes('base64 omitida')).toBe(true);
    expect(String(pr!.obj.prompt_texto).includes('[foto_usuario 0: base64 omitida, 100 bytes]')).toBe(true);
    // Hash calculado sobre o texto guardado, na mesma função.
    expect(pr!.obj.prompt_hash).toBe(await sha256Hex(String(pr!.obj.prompt_texto)));
    expect(pr!.obj.prompt_sistema_chars).toBeGreaterThan(0);
    expect(pr!.obj.prompt_usuario_chars).toBeGreaterThan(0);
    // A resposta crua é o texto da IA antes de validar(): byte a byte.
    expect(pr!.obj.resposta_texto).toBe(saidaIA);
    expect(pr!.obj.resposta_hash).toBe(await sha256Hex(saidaIA));
    expect(pr!.obj.resposta_chars).toBe(saidaIA.length);
    expect(pr!.obj.modelo).toBe('gemini-3.8-flash');
  });

  it('lp() que falha na IA insere prompt com resposta null', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'Quota exceeded for quota metric PerDay' } }), { status: 429 })) as typeof fetch;
    insertsPorTabela.length = 0;
    try {
      const r = await lp('uid-teste', briefingComFoto, 0, '123e4567-e89b-12d3-a456-426614174000');
      expect(r).toBeNull();
    } finally {
      globalThis.fetch = fetchOriginal;
    }
    const pr = insertsPorTabela.find((i) => i.tabela === 'ia_prompt_resposta_v3');
    expect(pr).toBeDefined();
    expect(pr!.obj.chamada_id).toBe(42);
    expect(String(pr!.obj.prompt_texto).includes('base64 omitida')).toBe(true);
    expect(pr!.obj.resposta_texto).toBeNull();
    expect(pr!.obj.resposta_hash).toBeNull();
    expect(pr!.obj.resposta_chars).toBe(0);
    expect(pr!.obj.modelo).toBeNull();
  });

  it('lp() com embedding falho persiste fotos_por relevancia na linha da chamada (F5)', async () => {
    globalThis.fetch = mockFetchSucesso as typeof fetch;
    insertsPorTabela.length = 0;
    try {
      const r = await lp('uid-teste', briefingComFoto, 0, '123e4567-e89b-12d3-a456-426614174000');
      expect(r).not.toBeNull();
      expect(r?.fotosPor).toBe('relevancia');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
    const chamada = insertsPorTabela.find((i) => i.tabela === 'ia_chamadas_v3');
    expect(chamada).toBeDefined();
    expect(chamada!.obj.fotos_por).toBe('relevancia');
    expect(chamada!.obj.estilo).toBe('apple');
  });
});

describe('registrarProgressoLP com erro (F6)', () => {
  const uuid = '11111111-2222-3333-4444-555555555555';

  it('registrarProgressoLP grava erro cortado a 200 chars quando etapa é erro', async () => {
    ultimoUpsert = null;
    await registrarProgressoLP('uid-teste', uuid, 'erro', 'x'.repeat(300));
    expect(ultimoUpsert).not.toBeNull();
    expect(ultimoUpsert?.id).toBe(uuid);
    expect(ultimoUpsert?.user_id).toBe('uid-teste');
    expect(ultimoUpsert?.etapa).toBe('erro');
    expect(ultimoUpsert?.erro).toBe('x'.repeat(200));
  });

  it('registrarProgressoLP sem erro não inclui a coluna erro', async () => {
    ultimoUpsert = null;
    await registrarProgressoLP('uid-teste', uuid, 'pronto');
    expect(ultimoUpsert).not.toBeNull();
    expect(ultimoUpsert?.etapa).toBe('pronto');
    expect('erro' in (ultimoUpsert as Record<string, unknown>)).toBe(false);
  });

  it('registrarProgressoLP com erro em etapa diferente de erro não inclui a coluna erro', async () => {
    ultimoUpsert = null;
    await registrarProgressoLP('uid-teste', uuid, 'pronto', 'não devia gravar');
    expect(ultimoUpsert).not.toBeNull();
    expect('erro' in (ultimoUpsert as Record<string, unknown>)).toBe(false);
  });
});

describe('motivo de falha de foto do banco (F10)', () => {
  const fetchOriginal = globalThis.fetch;
  const fotoBanco = (id: number) => ({ id, title: `Foto ${id}`, tags: ['padaria'], image: { source: { url: `https://img.exemplo/foto-${id}.jpg` } } });

  it('buscarCandidatas preenche info.motivo http_503 quando a API dá 503', async () => {
    globalThis.fetch = (async () => new Response('{}', { status: 503 })) as typeof fetch;
    try {
      const info: Record<string, unknown> = {};
      const lista = await buscarCandidatas('cozinha planejada', false, new Set(), info);
      expect(lista).toEqual([]);
      expect(info.motivo).toBe('http_503');
      expect(info.status).toBe(503);
      expect(typeof info.ms).toBe('number');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('buscarCandidatas com sucesso preenche motivo ok', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ data: [fotoBanco(11)] }), { status: 200 })) as typeof fetch;
    try {
      const info: { motivo?: string; ms?: number; status?: number | null } = {};
      const lista = await buscarCandidatas('pão fresco', false, new Set(), info);
      expect(lista).toHaveLength(1);
      expect(lista[0].id).toBe(11);
      expect(info.motivo).toBe('ok');
      expect(info.status).toBe(200);
      expect(typeof info.ms).toBe('number');
      expect(info.ms as number).toBeGreaterThanOrEqual(0);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('buscarCandidatas sem data no corpo preenche motivo sem_dados', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({}), { status: 200 })) as typeof fetch;
    try {
      const info: { motivo?: string; ms?: number; status?: number | null } = {};
      const lista = await buscarCandidatas('pão fresco', false, new Set(), info);
      expect(lista).toEqual([]);
      expect(info.motivo).toBe('sem_dados');
      expect(info.status).toBe(200);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('buscarCandidatas com a rede fora preenche motivo rede e status null', async () => {
    globalThis.fetch = (async () => { throw new Error('rede fora'); }) as typeof fetch;
    try {
      const info: { motivo?: string; ms?: number; status?: number | null } = {};
      const lista = await buscarCandidatas('pão fresco', false, new Set(), info);
      expect(lista).toEqual([]);
      expect(info.motivo).toBe('rede');
      expect(info.status).toBeNull();
      expect(typeof info.ms).toBe('number');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('buscarCandidatas sem info continua devolvendo a lista (parâmetro opcional)', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ data: [fotoBanco(11)] }), { status: 200 })) as typeof fetch;
    try {
      const lista = await buscarCandidatas('pão fresco', false, new Set());
      expect(lista.map((c) => c.id)).toEqual([11]);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('linkSemMarca com sucesso preenche motivo ok e devolve a url', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ data: { url: 'https://cdn.exemplo/foto-11.jpg' } }), { status: 200 })) as typeof fetch;
    try {
      const info: { motivo?: string; status?: number | null } = {};
      const url = await linkSemMarca(11, info);
      expect(url).toBe('https://cdn.exemplo/foto-11.jpg');
      expect(info.motivo).toBe('ok');
      expect(info.status).toBe(200);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('linkSemMarca com 503 preenche motivo http_503 e devolve null', async () => {
    globalThis.fetch = (async () => new Response('{}', { status: 503 })) as typeof fetch;
    try {
      const info: { motivo?: string; status?: number | null } = {};
      const url = await linkSemMarca(11, info);
      expect(url).toBeNull();
      expect(info.motivo).toBe('http_503');
      expect(info.status).toBe(503);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('linkSemMarca sem url no corpo preenche motivo sem_url', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ data: {} }), { status: 200 })) as typeof fetch;
    try {
      const info: { motivo?: string; status?: number | null } = {};
      const url = await linkSemMarca(11, info);
      expect(url).toBeNull();
      expect(info.motivo).toBe('sem_url');
      expect(info.status).toBe(200);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('linkSemMarca com a rede fora preenche motivo rede e status null', async () => {
    globalThis.fetch = (async () => { throw new Error('rede fora'); }) as typeof fetch;
    try {
      const info: { motivo?: string; status?: number | null } = {};
      const url = await linkSemMarca(11, info);
      expect(url).toBeNull();
      expect(info.motivo).toBe('rede');
      expect(info.status).toBeNull();
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('lp() com o banco de fotos fora (503) ainda devolve a LP — os contadores não mudam o comportamento', async () => {
    // Gemini devolve LP válida; Magnific dá 503 em tudo; o embedding dá
    // 400 e cai para relevância. A geração continua: as fotos do banco
    // somem do HTML e a LP volta normalmente (contadores F10 só coletam).
    const saidaIA = JSON.stringify({
      titulo: 'Padaria Pão Dourado',
      descricao: 'Pão fresco todo dia em São Paulo.',
      cores: { principal: '#7c2d12', destaque: '#f59e0b', fundo: 'claro' },
      imagens: [
        { id: 1, busca: 'pão fresco padaria', alt: 'Pães frescos', foto_usuario: -1 },
        { id: 2, busca: 'bolo caseiro', alt: 'Bolo caseiro', foto_usuario: -1 },
        { id: 3, busca: 'café da manhã', alt: 'Café da manhã', foto_usuario: -1 },
      ],
      corpo: '<header class="topo"><span>Padaria Pão Dourado</span><a class="btn" href="{{WHATSAPP}}">Chamar</a></header>\n<section><div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"></div><h1>Pão fresco todo dia</h1></section>\n<footer>Padaria Pão Dourado · São Paulo</footer>',
      css: '',
    });
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url);
      if (u.includes('streamGenerateContent')) {
        const sse = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: saidaIA }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 200 } })}\n`;
        return new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
      }
      if (u.includes('batchEmbedContents')) return new Response('{}', { status: 400 });
      if (u.includes('api.magnific.com')) return new Response('{}', { status: 503 });
      throw new Error(`fetch inesperado: ${u}`);
    }) as typeof fetch;
    try {
      const r = await lp('uid-teste', {
        briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha.',
        whatsapp: '(62) 99999-1234',
        tom: 'Direto e simples',
        estilo: 'apple',
      }, 0, null);
      expect(r).not.toBeNull();
      expect(r?.modelo).toBe('gemini-3.8-flash');
      expect(r?.imagens).toEqual([]);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });
});

describe('detalhe do erro por tentativa (F11)', () => {
  const fetchOriginal = globalThis.fetch;
  // SSE de sucesso no formato que chamarModelo lê: 1 linha data: com o
  // texto da resposta dentro de parts.
  const sseSucesso = (texto: string) =>
    `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 200 } })}${'\n'}`;
  const validar = (t: string) => JSON.parse(t);

  it('gerar com 429 do provedor registra status_http 429 e erro_detalhe com o corpo', async () => {
    // 429 com corpo PerDay nos 2 primeiros modelos da ordem de LP, depois
    // sucesso no 3º. O texto de `erro` não muda ('HTTP 429 cota do dia');
    // o detalhe novo é status_http + o trecho do corpo.
    let chamadas = 0;
    globalThis.fetch = (async () => {
      chamadas++;
      if (chamadas <= 2) {
        return new Response(JSON.stringify({ error: { message: 'Quota exceeded for quota metric PerDay: Gemini API free tier' } }), { status: 429 });
      }
      return new Response(sseSucesso(JSON.stringify({ ok: true })), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }) as typeof fetch;
    try {
      const g = await gerar('lp', {}, validar);
      expect(g.valor).toEqual({ ok: true });
      expect(g.tentativas).toHaveLength(3);
      // Fix revisão Task 10, M3: as tentativas de 429 são encontradas
      // por status_http, não por índice — a ordem dos modelos depende
      // do descanso acumulado dos testes anteriores do arquivo.
      const falhas429 = g.tentativas.filter((t) => t.status_http === 429);
      expect(falhas429).toHaveLength(2);
      for (const f of falhas429) {
        expect(f.ok).toBe(false);
        expect(f.erro).toBe('HTTP 429 cota do dia');
        expect(f.erro_detalhe).toContain('PerDay');
      }
      // A tentativa vencedora não ganha status_http nem erro_detalhe.
      const vencedora = g.tentativas.find((t) => t.ok);
      expect(vencedora).toBeDefined();
      expect(vencedora?.status_http).toBeUndefined();
      expect(vencedora?.erro_detalhe).toBeUndefined();
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('gerar com 503 registra status_http 503 e erro_detalhe cortado a 200 caracteres', async () => {
    // Prova que o corpo do erro passa a ser lido para qualquer HTTP, não
    // só para 429 — e que o trecho é cortado a 200 caracteres.
    let chamadas = 0;
    const corpoLongo = `erro do provedor: ${'x'.repeat(300)}`;
    globalThis.fetch = (async () => {
      chamadas++;
      if (chamadas === 1) return new Response(corpoLongo, { status: 503 });
      return new Response(sseSucesso(JSON.stringify({ ok: true })), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }) as typeof fetch;
    try {
      const g = await gerar('lp', {}, validar);
      expect(g.valor).toEqual({ ok: true });
      expect(g.tentativas).toHaveLength(2);
      expect(g.tentativas[0].erro).toBe('HTTP 503');
      expect(g.tentativas[0].status_http).toBe(503);
      expect(g.tentativas[0].erro_detalhe).toBe(corpoLongo.slice(0, 200));
      expect(g.tentativas[0].erro_detalhe?.length).toBe(200);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('gerar com 503 cujo corpo menciona PerDay registra erro HTTP 503, não cota do dia (fix I1)', async () => {
    // Reprodução do caso do revisor: 503 com PerDay no corpo não pode
    // virar 'HTTP 429 cota do dia' (que tiraria o modelo por 30 min) —
    // o texto do erro segue o status real, e o detalhe guarda o corpo.
    let chamadas = 0;
    const corpo = JSON.stringify({ error: { message: 'Quota exceeded for quota metric PerDay: foo' } });
    globalThis.fetch = (async () => {
      chamadas++;
      if (chamadas === 1) return new Response(corpo, { status: 503 });
      return new Response(sseSucesso(JSON.stringify({ ok: true })), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }) as typeof fetch;
    try {
      const g = await gerar('lp', {}, validar);
      expect(g.valor).toEqual({ ok: true });
      expect(g.tentativas).toHaveLength(2);
      expect(g.tentativas[0].erro).toBe('HTTP 503');
      expect(g.tentativas[0].status_http).toBe(503);
      expect(g.tentativas[0].erro_detalhe).toContain('PerDay');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });
});

describe('linha única por geração (F9)', () => {
  const fetchOriginal = globalThis.fetch;
  const hex64 = /^[0-9a-f]{64}$/;

  const corpoValido = `<header class="topo"><span>Padaria Pão Dourado</span><a class="btn" href="{{WHATSAPP}}">Chamar</a></header>
<section><div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"></div><h1>Pão fresco todo dia</h1></section>
<footer>Padaria Pão Dourado · São Paulo</footer>`;
  const saidaIA = JSON.stringify({
    titulo: 'Padaria Pão Dourado',
    descricao: 'Pão fresco todo dia em São Paulo.',
    cores: { principal: '#7c2d12', destaque: '#f59e0b', fundo: 'claro' },
    imagens: [
      { id: 1, busca: 'pão fresco padaria', alt: 'Pães frescos', foto_usuario: -1 },
      { id: 2, busca: 'bolo caseiro', alt: 'Bolo caseiro', foto_usuario: -1 },
      { id: 3, busca: 'café da manhã', alt: 'Café da manhã', foto_usuario: -1 },
    ],
    corpo: corpoValido,
    css: '.hero-foto img{border-radius:var(--r)}',
  });

  // Mesmo mock de sucesso do bloco F3/F4: Gemini devolve a LP válida,
  // Magnific devolve candidatas, o embedding dá 400 e cai para relevância.
  const mockFetchSucesso = async (url: unknown) => {
    const u = String(url);
    if (u.includes('streamGenerateContent')) {
      const sse = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: saidaIA }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 200 } })}\n`;
      return new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }
    if (u.includes('batchEmbedContents')) return new Response('{}', { status: 400 });
    if (u.includes('/v1/resources?')) {
      return new Response(JSON.stringify({
        data: [11, 12, 13].map((id) => ({ id, title: `Foto ${id}`, tags: ['padaria'], image: { source: { url: `https://img.exemplo/foto-${id}.jpg` } } })),
      }), { status: 200 });
    }
    if (u.includes('/download?image_size=medium')) {
      const id = Number(/resources\/(\d+)\/download/.exec(u)?.[1] || 0);
      return new Response(JSON.stringify({ data: { url: `https://cdn.exemplo/foto-${id}.jpg` } }), { status: 200 });
    }
    if (u.startsWith('https://cdn.exemplo/foto-')) {
      return new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]), { status: 200 });
    }
    throw new Error(`fetch inesperado: ${u}`);
  };

  const briefingComFoto = {
    briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha.',
    whatsapp: '(62) 99999-1234',
    tom: 'Direto e simples',
    estilo: 'apple',
    fotos_usuario: [`data:image/jpeg;base64,${'A'.repeat(100)}`],
  };

  // Captura console.log durante a chamada e devolve as linhas lp_geracao
  // já parseadas (as lp_etapa da Task 3 continuam existindo — não são
  // linhas de geração e não entram aqui).
  const linhasGeracao = async (fn: () => Promise<unknown>) => {
    const linhas: unknown[] = [];
    const orig = console.log;
    console.log = (...a: unknown[]) => { linhas.push(...a); };
    try { await fn(); } finally { console.log = orig; }
    return linhas
      .map((l) => { try { return JSON.parse(String(l)); } catch { return null; } })
      .filter((o): o is Record<string, unknown> => Boolean(o) && o.evento === 'lp_geracao');
  };
  it('lp() bem-sucedida emite exatamente 1 linha lp_geracao com todos os campos F9', async () => {
    globalThis.fetch = mockFetchSucesso as typeof fetch;
    insertsPorTabela.length = 0;
    let r: Awaited<ReturnType<typeof lp>> = null;
    let linhas: Record<string, unknown>[] = [];
    try {
      linhas = await linhasGeracao(async () => { r = await lp('uid-teste', briefingComFoto, 0, '123e4567-e89b-12d3-a456-426614174000'); });
      expect(r).not.toBeNull();
    } finally {
      globalThis.fetch = fetchOriginal;
    }
    expect(linhas).toHaveLength(1);
    const l = linhas[0];
    // Chaves exatamente do formato F9 (além de evento/ts, postos por
    // linhaLogLP): nenhuma a mais, nenhuma a menos.
    expect(Object.keys(l).sort()).toEqual([
      'anon', 'base_chars', 'candidatas_total', 'downloads_falhados', 'efeito',
      'embedding_motivo', 'embedding_ms', 'embedding_ok', 'erro', 'espacos_sem_candidata',
      'estilo', 'etapas_ms', 'evento', 'fotos_por', 'fotos_usuario', 'links_nulos',
      'modelo', 'ms_gerar', 'ms_total', 'ok', 'progresso_id', 'prompt_hash',
      'prompt_sistema_chars', 'prompt_usuario_chars', 'receita_achou',
      'receita_arquivo', 'receita_chars', 'resposta_chars', 'resposta_hash',
      'tentativas', 'ts', 'user_id',
    ].sort());
    expect(l.progresso_id).toBe('123e4567-e89b-12d3-a456-426614174000');
    expect(l.user_id).toBe('uid-teste');
    expect(l.anon).toBe(false);
    expect(l.estilo).toBe('apple');
    expect(l.efeito).toBe('nenhum');
    expect(l.fotos_usuario).toBe(1);
    expect(l.receita_arquivo).toBe('lp-apple.md');
    expect(l.receita_achou).toBe(true);
    expect(l.receita_chars).toBe(2000);
    expect(l.base_chars).toBe('# base lp-livre'.length);
    expect(String(l.prompt_hash)).toMatch(hex64);
    expect(l.prompt_sistema_chars).toBeGreaterThan(0);
    expect(l.prompt_usuario_chars).toBeGreaterThan(0);
    expect(l.fotos_por).toBe('relevancia');
    expect(l.embedding_ok).toBe(false);
    expect(l.embedding_motivo).toBe('http_400');
    expect(typeof l.embedding_ms).toBe('number');
    expect(l.candidatas_total).toBe(9);
    expect(l.espacos_sem_candidata).toBe(0);
    expect(l.links_nulos).toBe(0);
    expect(l.downloads_falhados).toBe(0);
    // O modelo vencedor depende do descanso acumulado dos testes
    // anteriores (fila põe quem descansou por último), então só se
    // prova que é o modelo devolvido por lp() — não um nome fixo.
    expect(typeof l.modelo).toBe('string');
    expect(l.modelo).toBe(r?.modelo);
    expect(l.tentativas).toBe(r?.tentativas);
    expect(l.ok).toBe(true);
    expect(typeof l.ms_gerar).toBe('number');
    expect(typeof l.ms_total).toBe('number');
    expect(l.ms_total as number).toBeGreaterThanOrEqual(l.ms_gerar as number);
    const etapas = l.etapas_ms as Record<string, number>;
    expect(etapas.validando).toBe(0);
    for (const e of ['preparando', 'escrevendo', 'fotos', 'montando', 'pronto']) {
      expect(typeof etapas[e]).toBe('number');
      expect(etapas[e]).toBeGreaterThanOrEqual(0);
    }
    expect(String(l.resposta_hash)).toMatch(hex64);
    expect(l.resposta_hash).toBe(await sha256Hex(saidaIA));
    expect(l.resposta_chars).toBe(saidaIA.length);
    expect(l.erro).toBeNull();
    // O prompt_hash é o sha256 do prompt guardado em ia_prompt_resposta_v3.
    const pr = insertsPorTabela.find((i) => i.tabela === 'ia_prompt_resposta_v3');
    expect(pr).toBeDefined();
    expect(l.prompt_hash).toBe(await sha256Hex(String(pr!.obj.prompt_texto)));
    expect(l.prompt_sistema_chars).toBe(pr!.obj.prompt_sistema_chars);
    expect(l.prompt_usuario_chars).toBe(pr!.obj.prompt_usuario_chars);
  });

  it('linha lp_geracao nunca contém texto do briefing nem base64 (Review Focus 1)', async () => {
    globalThis.fetch = mockFetchSucesso as typeof fetch;
    let linhas: Record<string, unknown>[] = [];
    try {
      linhas = await linhasGeracao(async () => {
        const r = await lp('uid-teste', {
          briefing: 'Padaria FRASE-UNICA-DO-BRIEFING em Goiânia. Vendo pão francês a partir de R$ 12.',
          whatsapp: '(62) 99999-1234',
          tom: 'Direto e simples',
          estilo: 'apple',
          fotos_usuario: [`data:image/jpeg;base64,${'B'.repeat(100)}`],
        }, 0, '123e4567-e89b-12d3-a456-426614174000');
        expect(r).not.toBeNull();
      });
    } finally {
      globalThis.fetch = fetchOriginal;
    }
    // Exige exatamente 1 linha lp_geracao antes de inspecioná-la: sem
    // isso, as lp_etapa bastariam e o teste passaria mesmo sem a F9.
    expect(linhas).toHaveLength(1);
    const linha = JSON.stringify(linhas[0]);
    expect(linha.includes('FRASE-UNICA-DO-BRIEFING')).toBe(false);
    expect(linha.includes('data:image')).toBe(false);
    expect(linha.includes('B'.repeat(100))).toBe(false);
  });

  it('lp() que falha na IA emite a linha com ok false, modelo null e erro preenchido', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'Quota exceeded for quota metric PerDay' } }), { status: 429 })) as typeof fetch;
    insertsPorTabela.length = 0;
    let r: Awaited<ReturnType<typeof lp>> = null;
    let linhas: Record<string, unknown>[] = [];
    try {
      linhas = await linhasGeracao(async () => { r = await lp('uid-teste', briefingComFoto, 0, '123e4567-e89b-12d3-a456-426614174000'); });
      expect(r).toBeNull();
    } finally {
      globalThis.fetch = fetchOriginal;
    }
    expect(linhas).toHaveLength(1);
    const l = linhas[0];
    // Mesmo conjunto exato de chaves do teste de sucesso (Minor 4 da
    // revisão Task 11): nenhuma a mais, nenhuma a menos — nem só na falha.
    expect(Object.keys(l).sort()).toEqual([
      'anon', 'base_chars', 'candidatas_total', 'downloads_falhados', 'efeito',
      'embedding_motivo', 'embedding_ms', 'embedding_ok', 'erro', 'espacos_sem_candidata',
      'estilo', 'etapas_ms', 'evento', 'fotos_por', 'fotos_usuario', 'links_nulos',
      'modelo', 'ms_gerar', 'ms_total', 'ok', 'progresso_id', 'prompt_hash',
      'prompt_sistema_chars', 'prompt_usuario_chars', 'receita_achou',
      'receita_arquivo', 'receita_chars', 'resposta_chars', 'resposta_hash',
      'tentativas', 'ts', 'user_id',
    ].sort());
    expect(l.ok).toBe(false);
    expect(l.modelo).toBeNull();
    expect(l.resposta_hash).toBeNull();
    expect(l.resposta_chars).toBe(0);
    expect(typeof l.erro).toBe('string');
    expect((l.erro as string).length).toBeGreaterThan(0);
    expect((l.erro as string).length).toBeLessThanOrEqual(200);
    expect(l.fotos_por).toBe('relevancia');
    expect(l.candidatas_total).toBe(0);
    expect(l.espacos_sem_candidata).toBe(0);
    expect(l.links_nulos).toBe(0);
    expect(l.downloads_falhados).toBe(0);
    expect(l.embedding_ok).toBe(false);
    expect(l.embedding_motivo).toBeNull();
    expect(l.embedding_ms).toBe(0);
    expect(String(l.prompt_hash)).toMatch(hex64);
    expect(typeof l.tentativas).toBe('number');
    expect(l.tentativas as number).toBeGreaterThan(0);
    expect(typeof l.ms_gerar).toBe('number');
    expect(typeof l.ms_total).toBe('number');
    const etapas = l.etapas_ms as Record<string, number>;
    expect(etapas.validando).toBe(0);
    for (const e of ['preparando', 'escrevendo', 'erro']) {
      expect(typeof etapas[e]).toBe('number');
    }
    expect('fotos' in etapas).toBe(false);
    expect('montando' in etapas).toBe(false);
    expect('pronto' in etapas).toBe(false);
    expect(l.estilo).toBe('apple');
    expect(l.fotos_usuario).toBe(1);
    // O prompt_hash é o sha256 do prompt guardado (que existe, pois é
    // calculado antes de gerar()).
    const pr = insertsPorTabela.find((i) => i.tabela === 'ia_prompt_resposta_v3');
    expect(pr).toBeDefined();
    expect(l.prompt_hash).toBe(await sha256Hex(String(pr!.obj.prompt_texto)));
  });
});
