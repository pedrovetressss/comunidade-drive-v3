// Pacote B da revisão de 2026-12-14 (itens 7, 8, 9, 10, 22, 23, 24, 26):
// erro definitivo da IA para na hora, prazo depois do primeiro pedaço,
// orçamento único desde a entrada com cota devolvida e progresso em erro,
// download único com timeout/teto/https, Magnific com timeout, corpo do
// pedido com limite, devolução de cota conferida e custo verdadeiro.
// Mesmo padrão dos outros testes: Deno mínimo + Supabase mocado + fetch
// mocado; nada aqui chama rede de verdade.
import { describe, expect, it, mock } from 'bun:test';

const rpcChamadas: { nome: string; args: Record<string, unknown> }[] = [];
const inserts: { tabela: string; obj: Record<string, unknown> }[] = [];
const upserts: Record<string, unknown>[] = [];
const updates: { tabela: string; obj: Record<string, unknown> }[] = [];
const updatesConcluidos: { tabela: string; obj: Record<string, unknown> }[] = [];
let falharDevolucao = false;
let travarConsumo = false;
let etapaAtualProgresso: string | null = null;
let atrasarUpdateRascunhoMs = 0;

function elo(tabela: string, inseriu = false, objUpdate?: Record<string, unknown>): Record<string, unknown> {
  const resultado = inseriu && tabela === 'ia_chamadas_v3'
    ? { data: { id: 42 }, error: null }
    : inseriu && tabela === 'chat_v3'
      ? { data: [{ id: 1 }, { id: 2 }], error: null }
      : tabela === 'profiles'
        ? { data: { plano: 'free', is_admin: false, pro_ate: null, nome: 'Teste', nivel: 1, visitante: false, quiz_v3: {} }, error: null }
        : tabela === 'chat_v3'
          ? { data: [], error: null }
          : tabela === 'progresso_v3'
            ? { data: [], error: null }
            : tabela === 'carrossel_manha_v3'
              ? { data: { briefing: { negocio: 'Padaria Pão Dourado', briefing: 'Padaria em Goiânia que vende pão francês e bolo caseiro para famílias do bairro.', tom: 'Direto e simples' }, ativo: true }, error: null }
              // Item 25 (Pacote D): a linha do rascunho existe, é da dona e
              // está 'gerando'; escrita condicional devolve a linha alterada.
              : tabela === 'carrossel_rascunho_v3'
                ? { data: objUpdate ? [{ id: 7 }] : { id: 7, user_id: 'uid-teste', status: 'gerando', erro: null }, error: null }
              : tabela === 'ia_progresso_v3' && etapaAtualProgresso
                ? { data: { etapa: etapaAtualProgresso, user_id: 'uid-teste' }, error: null }
                : { data: null, error: null };
  const p = objUpdate && tabela === 'carrossel_rascunho_v3' && objUpdate.status && atrasarUpdateRascunhoMs > 0
    ? new Promise((ok) => setTimeout(() => { updatesConcluidos.push({ tabela, obj: objUpdate }); ok(resultado); }, atrasarUpdateRascunhoMs))
    : Promise.resolve(resultado);
  const o: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'neq', 'is', 'lt', 'lte', 'gt', 'gte', 'order', 'limit', 'single', 'maybeSingle', 'delete']) {
    o[m] = () => elo(tabela, inseriu, objUpdate);
  }
  o.insert = (obj: unknown) => { inserts.push({ tabela, obj: obj as Record<string, unknown> }); if (tabela === 'ia_progresso_v3') upserts.push(obj as Record<string, unknown>); return elo(tabela, true); };
  o.upsert = (obj: unknown) => { upserts.push(obj as Record<string, unknown>); return elo(tabela, inseriu); };
  o.update = (obj: unknown) => { updates.push({ tabela, obj: obj as Record<string, unknown> }); if (tabela === 'ia_progresso_v3') upserts.push(obj as Record<string, unknown>); return elo(tabela, inseriu, obj as Record<string, unknown>); };
  o.then = p.then.bind(p);
  o.catch = p.catch.bind(p);
  return o;
}
mock.module('npm:@supabase/supabase-js@2', () => ({
  createClient: () => ({
    from: (tabela: string) => elo(tabela),
    rpc: async (nome: string, args: Record<string, unknown>) => {
      rpcChamadas.push({ nome, args });
      if (args.p_delta === 1 && travarConsumo) return new Promise(() => {});
      if (args.p_delta === -1 && falharDevolucao) return { data: null, error: { message: 'rpc caiu' } };
      return { data: { permitido: true, pro: false, mensagens: 1, geracoes: 1 }, error: null };
    },
    auth: { getUser: async () => ({ data: { user: { id: 'uid-teste' } } }) },
  }),
}));
(globalThis as unknown as { Deno: unknown }).Deno = {
  env: {
    get: (k: string) =>
      ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', GEMINI_API_KEY: 'chave-teste', MAGNIFIC_API_KEY: 'm' } as Record<string, string>)[k] ?? '',
  },
  serve: (_h: unknown) => {},
  readTextFile: () => Promise.resolve('# instrução de teste'),
  resolveDns: () => Promise.resolve(['93.184.216.34']),
};

const { gerar, embedsEmLote, buscarCandidatas, baixarBytes, lerCorpoJson, devolverCota, registrar, atender, carrosselManha, registrarProgressoLP, prazoChat, TETO_CHAT_MS } =
  await import('./index.ts?pacote-b');

const fetchOriginal = globalThis.fetch;
const sse = (texto: string, uso = { promptTokenCount: 100, candidatesTokenCount: 50 }) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] }, finishReason: 'STOP' }], usageMetadata: uso })}\n`;
const respostaSse = (texto: string) => new Response(sse(texto), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
// Stream que entrega o primeiro pedaço e depois trava: só o aborto do
// prazo/silêncio solta a leitura.
function streamTravado(init: unknown) {
  const sinal = (init as RequestInit)?.signal;
  const corpo = new ReadableStream<Uint8Array>({
    start(ctrl) {
      ctrl.enqueue(new TextEncoder().encode(sse('começou')));
      sinal?.addEventListener('abort', () => { try { ctrl.error(new Error('abortado')); } catch { /* já fechado */ } });
    },
  });
  return new Response(corpo, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}
const fetchTravado = (init: unknown) => new Promise<Response>((_ok, rejeita) => {
  const sinal = (init as RequestInit)?.signal;
  sinal?.addEventListener('abort', () => rejeita(new Error('abortado')));
});

describe('item 7: erro definitivo da IA para na hora', () => {
  it('HTTP 400 não repete em outro modelo nem em outra rodada', async () => {
    let chamadas = 0;
    globalThis.fetch = (async () => { chamadas++; return new Response('{"error":{"status":"INVALID_ARGUMENT"}}', { status: 400 }); }) as typeof fetch;
    try {
      const g = await gerar('lp', {}, (t: string) => JSON.parse(t));
      expect(g.valor).toBeNull();
      expect(chamadas).toBe(1);
      expect(g.tentativas).toHaveLength(1);
      expect(g.tentativas[0].status_http).toBe(400);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('HTTP 403 não repete', async () => {
    let chamadas = 0;
    globalThis.fetch = (async () => { chamadas++; return new Response('{"error":{"status":"PERMISSION_DENIED"}}', { status: 403 }); }) as typeof fetch;
    try {
      const g = await gerar('chat', {}, (t: string) => t);
      expect(g.valor).toBeNull();
      expect(chamadas).toBe(1);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('bloqueio de segurança (finishReason SAFETY) não repete e o custo da tentativa entra', async () => {
    let chamadas = 0;
    globalThis.fetch = (async () => {
      chamadas++;
      const linha = `data: ${JSON.stringify({ candidates: [{ content: { parts: [] }, finishReason: 'SAFETY' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 0 } })}\n`;
      return new Response(linha, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }) as typeof fetch;
    try {
      const g = await gerar('posts', {}, (t: string) => JSON.parse(t));
      expect(g.valor).toBeNull();
      expect(chamadas).toBe(1);
      expect(g.custoUsd).toBeGreaterThan(0);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('erro passageiro (503) continua caindo para o próximo modelo', async () => {
    let chamadas = 0;
    globalThis.fetch = (async () => {
      chamadas++;
      if (chamadas === 1) return new Response('{}', { status: 503 });
      return respostaSse(JSON.stringify({ ok: true }));
    }) as typeof fetch;
    try {
      const g = await gerar('lp', {}, (t: string) => JSON.parse(t));
      expect(g.valor).toEqual({ ok: true });
      expect(chamadas).toBe(2);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 8: prazo também depois do primeiro pedaço', () => {
  it('modelo que trava no meio do stream é cortado pelo prazo, sem esperar o teto da função', async () => {
    globalThis.fetch = (async (_url: unknown, init: unknown) => streamTravado(init)) as typeof fetch;
    const t0 = Date.now();
    try {
      const g = await gerar('chat', {}, (t: string) => t, 0, false, Date.now() + 3500);
      expect(g.valor).toBeNull();
      expect(g.tentativas).toHaveLength(1);
      expect(g.tentativas[0].erro).toContain('prazo');
      expect(Date.now() - t0).toBeGreaterThanOrEqual(3000);
      expect(Date.now() - t0).toBeLessThan(6000);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 26: custo verdadeiro', () => {
  it('tentativa com saída inválida entra no custo e nos tokens do total', async () => {
    let chamadas = 0;
    globalThis.fetch = (async () => {
      chamadas++;
      return respostaSse(chamadas === 1 ? 'isto não é json' : JSON.stringify({ ok: true }));
    }) as typeof fetch;
    try {
      const g = await gerar('lp', {}, (t: string) => JSON.parse(t));
      expect(g.valor).toEqual({ ok: true });
      expect(g.tentativas).toHaveLength(2);
      const somaTentativas = g.tentativas.reduce((n, t) => n + (t.custo_usd || 0), 0);
      expect(g.custoUsd).toBeCloseTo(somaTentativas, 12);
      expect(g.custoUsd).toBeGreaterThan(g.tentativas[1].custo_usd || 0);
      expect(g.uso.promptTokenCount).toBe(200);
      expect(g.uso.candidatesTokenCount).toBe(100);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('embedding devolve custo e tokens estimados; erro do provedor custa zero', async () => {
    globalThis.fetch = (async () => new Response(JSON.stringify({ embeddings: [{ values: [1, 0] }, { values: [0, 1] }] }), { status: 200 })) as typeof fetch;
    try {
      const r = await embedsEmLote(['padaria artesanal com forno a lenha', 'bolo caseiro de aniversário']);
      expect(r.vetores).toHaveLength(2);
      expect(r.tokensEstimados).toBeGreaterThan(0);
      expect(r.custoUsd).toBeGreaterThan(0);
    } finally { globalThis.fetch = fetchOriginal; }
    globalThis.fetch = (async () => new Response('{}', { status: 429 })) as typeof fetch;
    try {
      const r = await embedsEmLote(['padaria']);
      expect(r.vetores).toBeNull();
      expect(r.custoUsd).toBe(0);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('registrar soma o custo das tentativas com o do embedding', async () => {
    inserts.length = 0;
    const g = {
      valor: { ok: true }, modelo: 'gemini-3.5-flash-lite', custoUsd: 0.01,
      uso: { promptTokenCount: 100, candidatesTokenCount: 50, thoughtsTokenCount: 0, cachedContentTokenCount: 0 },
      tentativas: [{ modelo: 'gemini-3.5-flash-lite', ok: true, ms: 10 }], ms: 10,
    };
    const id = await registrar('uid-teste', 'lp', g, 0, { estilo: 'apple', fotosPor: 'embedding', custoExtraUsd: 0.002, tokensExtraIn: 40 });
    expect(id).toBe(42);
    const linha = inserts.find((i) => i.tabela === 'ia_chamadas_v3');
    expect(linha?.obj.custo_usd).toBeCloseTo(0.012, 12);
    expect(linha?.obj.tokens_in).toBe(140);
  });
});

describe('item 10: download único com timeout, teto e https', () => {
  it('recusa endereço sem https sem chamar a rede', async () => {
    let chamadas = 0;
    globalThis.fetch = (async () => { chamadas++; return new Response(new Uint8Array([1])); }) as typeof fetch;
    try {
      await expect(baixarBytes('http://cdn.exemplo/foto.jpg', { limiteBytes: 100 })).rejects.toThrow(/https/);
      expect(chamadas).toBe(0);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('corta arquivo acima do teto de bytes durante a leitura', async () => {
    globalThis.fetch = (async () => new Response(new Uint8Array(5000), { status: 200 })) as typeof fetch;
    try {
      await expect(baixarBytes('https://cdn.exemplo/foto.jpg', { limiteBytes: 100 })).rejects.toThrow(/grande|limite/);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('download travado cai pelo timeout', async () => {
    globalThis.fetch = (async (_url: unknown, init: unknown) => fetchTravado(init)) as typeof fetch;
    const t0 = Date.now();
    try {
      await expect(baixarBytes('https://cdn.exemplo/foto.jpg', { limiteBytes: 100, tetoMs: 200 })).rejects.toThrow(/prazo|demorou/);
      expect(Date.now() - t0).toBeLessThan(3000);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('download dentro do teto devolve os bytes', async () => {
    globalThis.fetch = (async () => new Response(new Uint8Array([0xff, 0xd8, 0xff]), { status: 200 })) as typeof fetch;
    try {
      const bytes = await baixarBytes('https://cdn.exemplo/foto.jpg', { limiteBytes: 100 });
      expect([...bytes]).toEqual([0xff, 0xd8, 0xff]);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 22: buscas no Magnific com timeout', () => {
  it('busca travada devolve lista vazia com motivo timeout, sem segurar a geração', async () => {
    globalThis.fetch = (async (_url: unknown, init: unknown) => fetchTravado(init)) as typeof fetch;
    const info: { motivo?: string } = {};
    const t0 = Date.now();
    try {
      const lista = await buscarCandidatas('padaria', false, new Set(), info, Date.now() + 200);
      expect(lista).toEqual([]);
      expect(info.motivo).toBe('timeout');
      expect(Date.now() - t0).toBeLessThan(3000);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 23: limite de tamanho do corpo do pedido', () => {
  it('corpo acima do limite é recusado na leitura, antes de virar JSON', async () => {
    const req = new Request('https://funcao.exemplo/', { method: 'POST', body: 'x'.repeat(500) });
    await expect(lerCorpoJson(req, 100)).rejects.toThrow(/grande/);
  });

  it('corpo válido dentro do limite lê igual a antes', async () => {
    const req = new Request('https://funcao.exemplo/', { method: 'POST', body: JSON.stringify({ acao: 'chat', texto: 'oi' }) });
    expect(await lerCorpoJson(req, 1000)).toEqual({ acao: 'chat', texto: 'oi' });
  });

  it('handler recusa pedido gigante com 413 sem consumir cota', async () => {
    rpcChamadas.length = 0;
    const req = new Request('https://funcao.exemplo/', {
      method: 'POST',
      headers: { Authorization: 'Bearer token-teste', 'Content-Type': 'application/json' },
      body: ' '.repeat(10 * 1024 * 1024 + 1),
    });
    const r = await atender(req);
    expect(r.status).toBe(413);
    expect(rpcChamadas).toHaveLength(0);
  });
});

describe('itens 9 e 24: orçamento único, cota devolvida e conferida', () => {
  it('devolução que falha é registrada em log e não lança', async () => {
    falharDevolucao = true;
    const linhas: unknown[] = [];
    const orig = console.error;
    console.error = (...a: unknown[]) => { linhas.push(...a); };
    try {
      const volta = await devolverCota('uid-teste', 'geracao_lp');
      expect(volta).toBeNull();
    } finally {
      console.error = orig;
      falharDevolucao = false;
    }
    expect(linhas.some((l) => String(l).includes('cota_devolucao_falhou'))).toBe(true);
  });

  it('chat com erro definitivo devolve a cota uma vez e responde sem repetir a IA', async () => {
    rpcChamadas.length = 0;
    let chamadasIA = 0;
    globalThis.fetch = (async () => { chamadasIA++; return new Response('{"error":{"status":"INVALID_ARGUMENT"}}', { status: 400 }); }) as typeof fetch;
    try {
      const req = new Request('https://funcao.exemplo/', {
        method: 'POST',
        headers: { Authorization: 'Bearer token-teste', 'Content-Type': 'application/json' },
        body: JSON.stringify({ acao: 'chat', texto: 'oi' }),
      });
      const r = await atender(req);
      const corpo = await r.json() as Record<string, unknown>;
      expect(corpo.ok).toBe(false);
      expect(chamadasIA).toBe(1);
      expect(rpcChamadas.filter((c) => c.args.p_delta === -1)).toHaveLength(1);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('LP que estoura o orçamento devolve a cota e o progresso termina em erro', async () => {
    rpcChamadas.length = 0;
    upserts.length = 0;
    globalThis.fetch = (async (_url: unknown, init: unknown) => streamTravado(init)) as typeof fetch;
    const t0 = Date.now();
    try {
      const req = new Request('https://funcao.exemplo/', {
        method: 'POST',
        headers: { Authorization: 'Bearer token-teste', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          acao: 'lp',
          progresso_id: '123e4567-e89b-12d3-a456-426614174000',
          briefing: {
            briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro para famílias do bairro.',
            whatsapp: '(62) 99999-1234', tom: 'Direto e simples', estilo: 'apple',
          },
        }),
      });
      const r = await atender(req, 7000);
      const corpo = await r.json() as Record<string, unknown>;
      expect(corpo.ok).toBe(false);
      expect(Date.now() - t0).toBeLessThan(8000);
      expect(rpcChamadas.filter((c) => c.args.p_delta === -1)).toHaveLength(1);
      const etapas = upserts.map((u) => u.etapa);
      expect(etapas[etapas.length - 1]).toBe('erro');
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

// Revisão independente do PR #57: timeout ao consumir cota não devolve no
// escuro, cron da manhã com reserva de finalização, leitura do corpo com
// prazo, teto do chat desde a entrada e trava do progresso em erro.
describe('revisão PR #57: cota, cron, corpo, chat e progresso', () => {
  const capturarErros = () => {
    const linhas: unknown[] = [];
    const orig = console.error;
    console.error = (...a: unknown[]) => { linhas.push(...a); };
    return { linhas, restaurar: () => { console.error = orig; } };
  };

  it('achado 1: timeout ao consumir cota registra o episódio e não devolve no escuro', async () => {
    rpcChamadas.length = 0;
    travarConsumo = true;
    const { linhas, restaurar } = capturarErros();
    try {
      const req = new Request('https://funcao.exemplo/', {
        method: 'POST',
        headers: { Authorization: 'Bearer token-teste', 'Content-Type': 'application/json' },
        body: JSON.stringify({ acao: 'chat', texto: 'oi' }),
      });
      const r = await atender(req, 300);
      expect(r.status).toBe(500);
      expect(rpcChamadas.filter((c) => c.args.p_delta === 1)).toHaveLength(1);
      // Sem certeza de que o consumo entrou, devolver abateria uso legítimo.
      expect(rpcChamadas.filter((c) => c.args.p_delta === -1)).toHaveLength(0);
      expect(linhas.some((l) => String(l).includes('cota_conferencia_timeout'))).toBe(true);
    } finally {
      restaurar();
      travarConsumo = false;
    }
  });

  it('achado 3: timeout ao consumir cota no cron não vira "limite do dia" nem devolve no escuro', async () => {
    rpcChamadas.length = 0;
    updates.length = 0;
    travarConsumo = true;
    const { linhas, restaurar } = capturarErros();
    try {
      const r = await carrosselManha('uid-teste', 7, Date.now() + 300, Date.now() + 10300);
      const corpo = await r.json() as Record<string, unknown>;
      expect(corpo.ok).toBe(false);
      expect(corpo.erro).not.toBe('limite do dia');
      expect(String(corpo.erro)).toContain('cota');
      expect(rpcChamadas.filter((c) => c.args.p_delta === -1)).toHaveLength(0);
      expect(linhas.some((l) => String(l).includes('cota_conferencia_timeout'))).toBe(true);
      const falha = updates.find((u) => u.tabela === 'carrossel_rascunho_v3' && u.obj.status === 'falhou');
      expect(falha?.obj.status).toBe('falhou');
      expect(falha?.obj.erro).not.toBe('limite do dia');
    } finally {
      restaurar();
      travarConsumo = false;
    }
  });

  it('achado 2: gravação de falha do cron completa dentro da reserva de finalização', async () => {
    rpcChamadas.length = 0;
    updates.length = 0;
    updatesConcluidos.length = 0;
    atrasarUpdateRascunhoMs = 800;
    globalThis.fetch = (async () => new Response('{"error":{"status":"INVALID_ARGUMENT"}}', { status: 400 })) as typeof fetch;
    const t0 = Date.now();
    try {
      // Orçamento de trabalho curto já vencido na finalização; a reserva
      // de 10 s é o que deixa devolução e gravação de falha completarem.
      const r = await carrosselManha('uid-teste', 7, t0 + 200, t0 + 10200);
      const corpo = await r.json() as Record<string, unknown>;
      expect(corpo.ok).toBe(false);
      expect(corpo.erro).toBe('IA cheia');
      expect(Date.now() - t0).toBeGreaterThanOrEqual(700);
      expect(updatesConcluidos.some((u) => u.tabela === 'carrossel_rascunho_v3' && u.obj.status === 'falhou')).toBe(true);
      expect(rpcChamadas.filter((c) => c.args.p_delta === -1)).toHaveLength(1);
    } finally {
      globalThis.fetch = fetchOriginal;
      atrasarUpdateRascunhoMs = 0;
    }
  });

  it('achado 4: leitura do corpo travada cai pelo prazo restante do orçamento', async () => {
    const stream = new ReadableStream<Uint8Array>({ start() { /* nunca entrega */ } });
    const req = { headers: new Headers(), body: stream } as unknown as Request;
    const resultado = await Promise.race([
      lerCorpoJson(req, 1000, Date.now() + 200).then(() => 'leu', (e: unknown) => String((e as Error).message || e)),
      new Promise<string>((ok) => setTimeout(() => ok('travou'), 1500)),
    ]);
    expect(resultado).toContain('prazo');
  });

  it('achado 4: handler com corpo travado responde 408 sem consumir cota', async () => {
    rpcChamadas.length = 0;
    const stream = new ReadableStream<Uint8Array>({ start() { /* nunca entrega */ } });
    const req = {
      method: 'POST',
      headers: new Headers({ Authorization: 'Bearer token-teste' }),
      body: stream,
    } as unknown as Request;
    const resultado = await Promise.race([
      atender(req, 300).then((r) => r.status),
      new Promise<string>((ok) => setTimeout(() => ok('travou'), 2000)),
    ]);
    expect(resultado).toBe(408);
    expect(rpcChamadas).toHaveLength(0);
  });

  it('achado 5: teto de 25 s do chat conta desde a entrada da função', () => {
    expect(TETO_CHAT_MS).toBe(25000);
    const t0 = 1000000;
    expect(prazoChat(t0, t0 + 135000)).toBe(t0 + 25000);
    expect(prazoChat(t0, t0 + 10000)).toBe(t0 + 10000);
  });

  it('achado 6: progresso em erro não é sobrescrito por pronto de trabalho de fundo', async () => {
    upserts.length = 0;
    etapaAtualProgresso = 'erro';
    try {
      await registrarProgressoLP('uid-teste', '123e4567-e89b-12d3-a456-426614174000', 'pronto', undefined, Date.now() + 5000);
      expect(upserts.filter((u) => u.etapa === 'pronto')).toHaveLength(0);
    } finally { etapaAtualProgresso = null; }
  });

  it('achado 6: erro continua gravando por cima de pronto', async () => {
    upserts.length = 0;
    etapaAtualProgresso = 'pronto';
    try {
      await registrarProgressoLP('uid-teste', '123e4567-e89b-12d3-a456-426614174000', 'erro', 'estourou', Date.now() + 5000);
      expect(upserts.filter((u) => u.etapa === 'erro')).toHaveLength(1);
    } finally { etapaAtualProgresso = null; }
  });
});
