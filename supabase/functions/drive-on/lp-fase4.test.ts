// Fase 4 (item 12): etapas em paralelo + progresso na tela. O index.ts é a
// função Deno, então o teste carrega ele com um Deno mínimo e o cliente do
// Supabase mocado — só para importar as funções puras e a geração; nada aqui
// chama a IA nem o banco de verdade: o fetch é mocado com atrasos controlados.
import { describe, expect, it, mock } from 'bun:test';

// --- Cliente do Supabase mocado: grava os upserts de progresso e os inserts ---
const progressoGravado: string[] = [];
const chamadasDb: unknown[] = [];
function elo(resultado: unknown = { data: null, error: null }) {
  const p = Promise.resolve(resultado);
  const o: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'neq', 'lt', 'lte', 'gt', 'gte', 'order', 'limit', 'single', 'maybeSingle', 'upsert', 'insert', 'delete', 'update']) {
    o[m] = (...args: unknown[]) => {
      if (m === 'upsert') progressoGravado.push((args[0] as { etapa: string }).etapa);
      if (m === 'insert') chamadasDb.push(args[0]);
      return elo(resultado);
    };
  }
  o.then = p.then.bind(p);
  o.catch = p.catch.bind(p);
  return o;
}
mock.module('npm:@supabase/supabase-js@2', () => ({
  createClient: () => ({
    from: () => elo(),
    rpc: async () => ({ data: null, error: null }),
    auth: { getUser: async () => ({ data: { user: null } }) },
  }),
}));

(globalThis as unknown as { Deno: unknown }).Deno = {
  env: {
    get: (k: string) =>
      ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', GEMINI_API_KEY: '', MAGNIFIC_API_KEY: 'm' } as Record<string, string>)[k] ?? '',
  },
  serve: (_h: unknown) => {},
  readTextFile: (p: unknown) => Promise.resolve(String(p).includes('lp-follow-mouse') ? '# receita follow-mouse' : '# base lp-livre'),
};

const { ETAPAS_PROGRESSO_LP, progressoIdValido, prepararMidiaBancoLP, lp } = await import('./index.ts?fase4');
// O `?fase4` isola esta instância do index.ts na suíte: sem ele, o primeiro
// arquivo que importa o index.ts (lp-embedding.test.ts) fixa o mock do
// Supabase dele no registro compartilhado, e os upserts de progresso deste
// teste cairiam no mock do outro arquivo, sem serem registrados aqui.

const dormir = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

// --- Saída da IA válida (mesmo corpo do lp-livre.test.ts) ---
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

describe('progresso da LP', () => {
  it('as etapas têm ordem fixa e o erro é terminal, fora da contagem', () => {
    expect([...ETAPAS_PROGRESSO_LP]).toEqual(['validando', 'preparando', 'escrevendo', 'fotos', 'montando', 'pronto', 'erro']);
    expect(new Set(ETAPAS_PROGRESSO_LP).size).toBe(ETAPAS_PROGRESSO_LP.length);
    expect(ETAPAS_PROGRESSO_LP.indexOf('erro')).toBe(ETAPAS_PROGRESSO_LP.length - 1);
  });

  it('progressoIdValido só aceita UUID', () => {
    expect(progressoIdValido('123e4567-e89b-12d3-a456-426614174000')).toBe(true);
    expect(progressoIdValido('123E4567-E89B-12D3-A456-426614174000')).toBe(true);
    expect(progressoIdValido('')).toBe(false);
    expect(progressoIdValido('123e4567-e89b-12d3-a456-42661417400')).toBe(false);
    expect(progressoIdValido('123e4567e89b12d3a456426614174000')).toBe(false);
    expect(progressoIdValido('não-um-uuid')).toBe(false);
    expect(progressoIdValido(null)).toBe(false);
    expect(progressoIdValido(123)).toBe(false);
  });
});

describe('prepararMidiaBancoLP', () => {
  const fetchOriginal = globalThis.fetch;

  it('sem mídia de banco, devolve o briefing igual e não chama a rede', async () => {
    let chamadas = 0;
    globalThis.fetch = (async () => { chamadas++; throw new Error('não devia chamar a rede'); }) as typeof fetch;
    try {
      const briefing = { estilo: 'apple', briefing: 'Padaria em Goiânia.' };
      const resolvido = await prepararMidiaBancoLP(briefing);
      expect(resolvido).toBe(briefing);
      expect(chamadas).toBe(0);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('follow-mouse sem vídeo busca o vídeo no banco e preenche o briefing', async () => {
    const bytesVideo = new Uint8Array([0, 0, 0, 0, ...'ftyp'.split('').map((c) => c.charCodeAt(0)), 0, 0, 0, 0]);
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url);
      if (u.includes('/v1/videos?')) return new Response(JSON.stringify({ data: [{ active: true, premium: 0, id: 7, best_asset_for_ai: 7, name: 'Vídeo do banco' }] }), { status: 200 });
      if (u.includes('/v1/videos/7/download')) return new Response(JSON.stringify({ data: { filename: 'video.mp4', url: 'https://cdn.exemplo/v.mp4' } }), { status: 200 });
      if (u === 'https://cdn.exemplo/v.mp4') return new Response(bytesVideo, { status: 200 });
      throw new Error(`fetch inesperado: ${u}`);
    }) as typeof fetch;
    try {
      const resolvido = await prepararMidiaBancoLP({ estilo: 'follow-mouse', briefing: 'Robô azul vira o rosto.' });
      expect(String(resolvido.video_usuario)).toMatch(/^data:video\/mp4;base64,/);
      expect(resolvido.poster_usuario).toBeNull();
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('follow-mouse sem vídeo e sem resultado no banco mantém o erro de antes', async () => {
    globalThis.fetch = (async (url: unknown) => {
      if (String(url).includes('/v1/videos?')) return new Response(JSON.stringify({ data: [] }), { status: 200 });
      throw new Error(`fetch inesperado: ${String(url)}`);
    }) as typeof fetch;
    try {
      await expect(prepararMidiaBancoLP({ estilo: 'follow-mouse', briefing: 'Robô azul vira o rosto.' }))
        .rejects.toThrow('não encontrou um vídeo compatível');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });
});

describe('lp() com progresso e mídia em paralelo', () => {
  const fetchOriginal = globalThis.fetch;
  const eventos: { tipo: string; t: number }[] = [];
  const marcar = (tipo: string) => eventos.push({ tipo, t: Date.now() });

  // Gemini lento (300 ms) e vídeo do banco com atraso (150 ms): se a mídia
  // esperasse a IA, o vídeo só começaria depois dos 300 ms. Em paralelo, os
  // dois intervalos se sobrepõem.
  const mockFetch = async (url: unknown) => {
    const u = String(url);
    if (u.includes('streamGenerateContent')) {
      marcar('gemini-inicio');
      await dormir(300);
      const sse = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: saidaIA }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 200 } })}\n`;
      marcar('gemini-fim');
      return new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }
    if (u.includes('/v1/videos?')) {
      marcar('video-inicio');
      await dormir(150);
      marcar('video-fim');
      return new Response(JSON.stringify({ data: [{ active: true, premium: 0, id: 7, best_asset_for_ai: 7, name: 'Vídeo do banco' }] }), { status: 200 });
    }
    if (u.includes('/v1/videos/7/download')) return new Response(JSON.stringify({ data: { filename: 'video.mp4', url: 'https://cdn.exemplo/v.mp4' } }), { status: 200 });
    if (u === 'https://cdn.exemplo/v.mp4') {
      return new Response(new Uint8Array([0, 0, 0, 0, ...'ftyp'.split('').map((c) => c.charCodeAt(0)), 0, 0, 0, 0]), { status: 200 });
    }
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

  it('follow-mouse: busca o vídeo enquanto a IA escreve e grava as etapas em ordem', async () => {
    globalThis.fetch = mockFetch as typeof fetch;
    progressoGravado.length = 0;
    eventos.length = 0;
    try {
      const briefing = {
        briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha. Prova: 200 clientes por semana. Quero levar a pessoa a chamar no WhatsApp.',
        whatsapp: '(62) 99999-1234',
        tom: 'Direto e simples',
        estilo: 'follow-mouse',
      };
      const r = await lp('uid-teste', briefing, 0, '123e4567-e89b-12d3-a456-426614174000');
      expect(r).not.toBeNull();
      expect(r.titulo).toBe('Padaria Pão Dourado');
      expect(r.modelo).toBe('gemini-3.8-flash');
      expect(r.fotosPor).toBe('relevancia');
      expect(r.imagens.length).toBe(3);
      expect(String(r.html)).toContain('wa.me');
      expect(String(r.html)).toContain('<video');
      // As etapas reais, na ordem do fluxo — sem 'validando', que é do handler.
      expect(progressoGravado).toEqual(['preparando', 'escrevendo', 'fotos', 'montando', 'pronto']);
      // Sobreposição de verdade: o vídeo começou antes da IA terminar, e a IA
      // começou antes do vídeo terminar.
      const t = (tipo: string) => eventos.find((e) => e.tipo === tipo)!.t;
      expect(t('video-inicio')).toBeLessThan(t('gemini-fim'));
      expect(t('gemini-inicio')).toBeLessThan(t('video-fim'));
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('apple sem mídia de banco: gera e grava as mesmas etapas', async () => {
    globalThis.fetch = mockFetch as typeof fetch;
    progressoGravado.length = 0;
    try {
      const briefing = {
        briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha.',
        whatsapp: '(62) 99999-1234',
        tom: 'Direto e simples',
        estilo: 'apple',
      };
      const r = await lp('uid-teste', briefing, 0, '123e4567-e89b-12d3-a456-426614174000');
      expect(r).not.toBeNull();
      expect(r.titulo).toBe('Padaria Pão Dourado');
      expect(progressoGravado).toEqual(['preparando', 'escrevendo', 'fotos', 'montando', 'pronto']);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('sem progresso_id, gera igual e não grava nada', async () => {
    globalThis.fetch = mockFetch as typeof fetch;
    progressoGravado.length = 0;
    try {
      const briefing = {
        briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12.',
        whatsapp: '(62) 99999-1234',
        tom: 'Direto e simples',
        estilo: 'apple',
      };
      const r = await lp('uid-teste', briefing, 0, null);
      expect(r).not.toBeNull();
      expect(progressoGravado).toEqual([]);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });
});
