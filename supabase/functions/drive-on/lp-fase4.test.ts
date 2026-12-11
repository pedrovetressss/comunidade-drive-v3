// Fase 4 (item 12): etapas em paralelo + progresso na tela. O index.ts é a
// função Deno, então o teste carrega ele com um Deno mínimo e o cliente do
// Supabase mocado — só para importar as funções puras e a geração; nada aqui
// chama a IA nem o banco de verdade: o fetch é mocado com atrasos controlados.
import { describe, expect, it, mock } from 'bun:test';
import { deflateSync } from 'node:zlib';

// O handler do Deno.serve não é exportado: o Deno mocado captura ele aqui
// para os testes do caminho validando/erro da LP no handler.
let handlerReq: ((req: Request) => Promise<Response>) | null = null;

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
    rpc: async () => ({ data: { permitido: true }, error: null }),
    auth: { getUser: async () => ({ data: { user: { id: 'uid-teste' } } }) },
  }),
}));

(globalThis as unknown as { Deno: unknown }).Deno = {
  env: {
    get: (k: string) =>
      ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', GEMINI_API_KEY: '', MAGNIFIC_API_KEY: 'm' } as Record<string, string>)[k] ?? '',
  },
  serve: (h: unknown) => { handlerReq = h as (req: Request) => Promise<Response>; },
  readTextFile: (p: unknown) => Promise.resolve(String(p).includes('lp-follow-mouse') ? '# receita follow-mouse' : '# base lp-livre'),
};

const { ETAPAS_PROGRESSO_LP, progressoIdValido, prepararMidiaBancoLP, lp } = await import('./index.ts?fase4');
// O `?fase4` isola esta instância do index.ts na suíte: sem ele, o primeiro
// arquivo que importa o index.ts (lp-embedding.test.ts) fixa o mock do
// Supabase dele no registro compartilhado, e os upserts de progresso deste
// teste cairiam no mock do outro arquivo, sem serem registrados aqui.

// --- PNG 1x1 válido para os testes do pacote do banco ---
// As camadas precisam passar em decodificarMidia (assinatura PNG),
// pngTemTransparencia (pixel com alfa < 255) e dimensoesImagem (1x1).
// O `enchimento` põe bytes depois do IEND para simular camadas pesadas
// sem mudar nada do que as conferências lêem.
const CRC_TABELA = (() => {
  const tabela = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabela[n] = c >>> 0;
  }
  return tabela;
})();
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABELA[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function partePNG(tipo: string, dados: Uint8Array): Uint8Array {
  const tipoBytes = new TextEncoder().encode(tipo);
  const out = new Uint8Array(12 + dados.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, dados.length);
  out.set(tipoBytes, 4);
  out.set(dados, 8);
  view.setUint32(8 + dados.length, crc32(new Uint8Array([...tipoBytes, ...dados])));
  return out;
}
function png1x1(transparente: boolean, enchimento = 0): Uint8Array {
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, 1);
  view.setUint32(4, 1);
  ihdr[8] = 8; // profundidade 8
  ihdr[9] = 6; // RGBA
  const idat = deflateSync(new Uint8Array([0, 10, 20, 30, transparente ? 0 : 255]));
  const assinatura = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const partes = [assinatura, partePNG('IHDR', ihdr), partePNG('IDAT', new Uint8Array(idat)), partePNG('IEND', new Uint8Array(0))];
  const total = partes.reduce((n, p) => n + p.length, 0) + enchimento;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of partes) { out.set(p, pos); pos += p.length; }
  return out;
}
const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');

// Mock do download do conjunto do banco (resolverPacoteBanco): detalhe com
// a série, link de download PNG e o arquivo. O `atrasoMs` atrasa só o
// arquivo, para medir a sobreposição com a IA.
function mockBancoPacote(camadas: { id: number; bytes: Uint8Array }[], atrasoMs = 0) {
  const porId = new Map(camadas.map((c) => [c.id, c]));
  return async (url: unknown) => {
    const u = String(url);
    const detalhe = /\/v1\/resources\/(\d+)$/.exec(u);
    if (detalhe) {
      return new Response(JSON.stringify({ data: { related_resources: { same_series: { url: 'https://exemplo/serie-1' } }, meta: { available_formats: { png: {} } } } }), { status: 200 });
    }
    const down = /\/v1\/resources\/(\d+)\/download\/png$/.exec(u);
    if (down) {
      return new Response(JSON.stringify({ data: [{ url: `https://cdn.exemplo/camada-${down[1]}.png` }] }), { status: 200 });
    }
    const arquivo = /cdn\.exemplo\/camada-(\d+)\.png$/.exec(u);
    if (arquivo) {
      if (atrasoMs) await dormir(atrasoMs);
      return new Response(porId.get(Number(arquivo[1]))!.bytes, { status: 200 });
    }
    throw new Error(`fetch inesperado: ${u}`);
  };
}

// Briefing pesado para o teste do teto: fotos 2 MB + pôster 1 MB + vídeo
// 2,5 MB em data.length (o que as conferências somam) + camadas do banco.
// Sem o pôster e o vídeo na soma do banco, o total velho ficava abaixo de
// 6 MB e o pacote passava; com a correção, passa de 6 MB e é recusado.
function briefingPesadoPacote(estilo: 'parallax' | 'xray') {
  const posterBytes = new Uint8Array(750_000);
  posterBytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const videoBytes = new Uint8Array(1_875_000);
  videoBytes.set([0x66, 0x74, 0x79, 0x70], 4); // 'ftyp' no MP4
  const base = {
    estilo,
    fotos_usuario: [`data:image/jpeg;base64,${'A'.repeat(1_000_000)}`, `data:image/jpeg;base64,${'A'.repeat(1_000_000)}`],
    poster_usuario: `data:image/png;base64,${b64(posterBytes)}`,
    video_usuario: `data:video/mp4;base64,${b64(videoBytes)}`,
  };
  if (estilo === 'parallax') return { ...base, parallax_banco: { fundo: 11, meio: 12, frente: 13 } };
  return { ...base, xray_banco: { base: 21, revelacao: 22 } };
}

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

  // Teto de 6 MB (regressão da revisão da Fase 4): fotos 2 MB + pôster
  // 1 MB + vídeo 2,5 MB + camadas 2 MB = 7,5 MB. O prepararBriefingLP
  // sozinho soma 5,5 MB e passa; sem o pôster e o vídeo na soma do banco,
  // a conferência das camadas também passava (4,7 MB) e o total ia para a
  // IA acima do limite. Agora a conferência do banco recusa.
  it('parallax: fotos + pôster + vídeo + camadas do banco acima de 6 MB são recusadas', async () => {
    globalThis.fetch = mockBancoPacote([
      { id: 11, bytes: png1x1(false, 670_000) },
      { id: 12, bytes: png1x1(true, 670_000) },
      { id: 13, bytes: png1x1(true, 670_000) },
    ]) as typeof fetch;
    try {
      await expect(prepararMidiaBancoLP(briefingPesadoPacote('parallax')))
        .rejects.toThrow('passam de 6 MB juntos');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('xray: fotos + pôster + vídeo + camadas do banco acima de 6 MB são recusadas', async () => {
    globalThis.fetch = mockBancoPacote([
      { id: 21, bytes: png1x1(false, 670_000) },
      { id: 22, bytes: png1x1(true, 670_000) },
    ]) as typeof fetch;
    try {
      await expect(prepararMidiaBancoLP(briefingPesadoPacote('xray')))
        .rejects.toThrow('passam de 6 MB juntos');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  // O mesmo pacote, abaixo do teto, continua passando: a correção soma o
  // pôster e o vídeo, não bloqueia o conjunto do banco por si só.
  it('parallax: pacote do banco abaixo de 6 MB com pôster e vídeo resolve', async () => {
    globalThis.fetch = mockBancoPacote([
      { id: 11, bytes: png1x1(false) },
      { id: 12, bytes: png1x1(true) },
      { id: 13, bytes: png1x1(true) },
    ]) as typeof fetch;
    try {
      const posterBytes = new Uint8Array(300_000);
      posterBytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const videoBytes = new Uint8Array(750_000);
      videoBytes.set([0x66, 0x74, 0x79, 0x70], 4);
      const resolvido = await prepararMidiaBancoLP({
        estilo: 'parallax',
        fotos_usuario: [`data:image/jpeg;base64,${'A'.repeat(500_000)}`],
        poster_usuario: `data:image/png;base64,${b64(posterBytes)}`,
        video_usuario: `data:video/mp4;base64,${b64(videoBytes)}`,
        parallax_banco: { fundo: 11, meio: 12, frente: 13 },
      });
      const camadas = resolvido.parallax_usuario as Record<string, string>;
      expect(Object.keys(camadas).sort()).toEqual(['frente', 'fundo', 'meio']);
      expect(camadas.fundo).toMatch(/^data:image\/png;base64,/);
      expect(resolvido.parallax_banco).toBeNull();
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

  // Mock para os testes de pacote: Gemini lento (300 ms) + camadas do banco
  // com atraso (150 ms) + as fotos do banco da geração.
  const mockFetchPacote = (camadas: { id: number; bytes: Uint8Array }[]) => {
    const banco = mockBancoPacote(camadas, 150);
    return async (url: unknown) => {
      const u = String(url);
      if (u.includes('streamGenerateContent')) {
        marcar('gemini-inicio');
        await dormir(300);
        const sse = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: saidaIA }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 200 } })}\n`;
        marcar('gemini-fim');
        return new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
      }
      if (u.includes('/download?image_size=medium')) {
        const id = Number(/resources\/(\d+)\/download/.exec(u)?.[1] || 0);
        return new Response(JSON.stringify({ data: { url: `https://cdn.exemplo/foto-${id}.jpg` } }), { status: 200 });
      }
      if (u.includes('/v1/resources?')) {
        return new Response(JSON.stringify({
          data: [31, 32, 33].map((id) => ({ id, title: `Foto ${id}`, tags: ['padaria'], image: { source: { url: `https://img.exemplo/foto-${id}.jpg` } } })),
        }), { status: 200 });
      }
      if (u.includes('/v1/resources/') || u.includes('/cdn.exemplo/camada-')) {
        if (u.includes('/cdn.exemplo/camada-')) marcar('camada-inicio');
        const r = await banco(url);
        if (u.includes('/cdn.exemplo/camada-')) marcar('camada-fim');
        return r;
      }
      if (u.startsWith('https://cdn.exemplo/foto-')) {
        return new Response(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]), { status: 200 });
      }
      throw new Error(`fetch inesperado: ${u}`);
    };
  };
  const briefingPacote = (estilo: 'parallax' | 'xray') => ({
    briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha.',
    whatsapp: '(62) 99999-1234',
    tom: 'Direto e simples',
    estilo,
    ...(estilo === 'parallax'
      ? { parallax_banco: { fundo: 11, meio: 12, frente: 13 } }
      : { xray_banco: { base: 21, revelacao: 22 } }),
  });

  it('parallax: o conjunto do banco baixa enquanto a IA escreve', async () => {
    globalThis.fetch = mockFetchPacote([
      { id: 11, bytes: png1x1(false) },
      { id: 12, bytes: png1x1(true) },
      { id: 13, bytes: png1x1(true) },
    ]) as typeof fetch;
    progressoGravado.length = 0;
    eventos.length = 0;
    try {
      const r = await lp('uid-teste', briefingPacote('parallax'), 0, '123e4567-e89b-12d3-a456-426614174000');
      expect(r).not.toBeNull();
      expect(String(r.html)).toContain('lp-parallax');
      expect(String(r.html)).toContain('lp-camada');
      expect(progressoGravado).toEqual(['preparando', 'escrevendo', 'fotos', 'montando', 'pronto']);
      const t = (tipo: string) => eventos.find((e) => e.tipo === tipo)!.t;
      expect(t('camada-inicio')).toBeLessThan(t('gemini-fim'));
      expect(t('gemini-inicio')).toBeLessThan(t('camada-fim'));
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  it('xray: o par do banco baixa enquanto a IA escreve', async () => {
    globalThis.fetch = mockFetchPacote([
      { id: 21, bytes: png1x1(false) },
      { id: 22, bytes: png1x1(true) },
    ]) as typeof fetch;
    progressoGravado.length = 0;
    eventos.length = 0;
    try {
      const r = await lp('uid-teste', briefingPacote('xray'), 0, '123e4567-e89b-12d3-a456-426614174000');
      expect(r).not.toBeNull();
      expect(String(r.html)).toContain('lp-xray-base');
      expect(String(r.html)).toContain('lp-xray-revelada');
      expect(progressoGravado).toEqual(['preparando', 'escrevendo', 'fotos', 'montando', 'pronto']);
      const t = (tipo: string) => eventos.find((e) => e.tipo === tipo)!.t;
      expect(t('camada-inicio')).toBeLessThan(t('gemini-fim'));
      expect(t('gemini-inicio')).toBeLessThan(t('camada-fim'));
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });

  // montarLP × downloads: o único passo assíncrono do montarLP é o hash
  // SHA-256 do script, então o teste atrasa o digest (200 ms) e os
  // downloads das fotos (120 ms) e mede a sobreposição dos dois — o mesmo
  // padrão do teste do vídeo. Sem o paralelo, os downloads só começariam
  // depois do digest.
  it('montarLP × downloads: montar o HTML e baixar as fotos correm em paralelo', async () => {
    const digestOriginal = crypto.subtle.digest.bind(crypto.subtle);
    const tDigest: { tipo: string; t: number }[] = [];
    const tFoto: { tipo: string; t: number }[] = [];
    (crypto.subtle as unknown as { digest: typeof crypto.subtle.digest }).digest = (async (...args: Parameters<typeof crypto.subtle.digest>) => {
      tDigest.push({ tipo: 'digest-inicio', t: Date.now() });
      await dormir(200);
      const r = await digestOriginal(...args);
      tDigest.push({ tipo: 'digest-fim', t: Date.now() });
      return r;
    }) as typeof crypto.subtle.digest;
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url);
      if (u.startsWith('https://cdn.exemplo/foto-')) {
        tFoto.push({ tipo: 'foto-inicio', t: Date.now() });
        await dormir(120);
        const r = await mockFetch(url);
        tFoto.push({ tipo: 'foto-fim', t: Date.now() });
        return r;
      }
      return mockFetch(url);
    }) as typeof fetch;
    try {
      const briefing = {
        briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha.',
        whatsapp: '(62) 99999-1234',
        tom: 'Direto e simples',
        estilo: 'apple',
        // O digest só existe quando a página tem script: sem efeito, o
        // montarLP não chama crypto.subtle.digest e não há o que medir.
        efeito: 'reveal',
      };
      const r = await lp('uid-teste', briefing, 0, null);
      expect(r).not.toBeNull();
      expect(r.imagens.length).toBe(3);
      expect(String(r.html)).toContain('cdn.exemplo/foto-');
      const t = (lista: { tipo: string; t: number }[], tipo: string) => lista.find((e) => e.tipo === tipo)!.t;
      // Os downloads começaram antes do montarLP terminar, e o montarLP
      // começou antes dos downloads terminarem.
      expect(t(tFoto, 'foto-inicio')).toBeLessThan(t(tDigest, 'digest-fim'));
      expect(t(tDigest, 'digest-inicio')).toBeLessThan(t(tFoto, 'foto-fim'));
      // E os 3 downloads correm juntos, não um depois do outro.
      const inicios = tFoto.filter((e) => e.tipo === 'foto-inicio').map((e) => e.t);
      const primeiroFim = Math.min(...tFoto.filter((e) => e.tipo === 'foto-fim').map((e) => e.t));
      expect(inicios.length).toBe(3);
      expect(Math.max(...inicios)).toBeLessThan(primeiroFim);
    } finally {
      (crypto.subtle as unknown as { digest: typeof crypto.subtle.digest }).digest = digestOriginal;
      globalThis.fetch = fetchOriginal;
    }
  });

  // Caminho de erro do lp(): IA cheia (falhar=4 derruba os 4 modelos) e a
  // mídia do banco rejeita depois do retorno — sem o `.catch` na criação
  // da Promise, essa rejeição tardia seria uma rejeição não tratada.
  it('IA cheia: retorna null, grava erro e a mídia que rejeita depois não vaza', async () => {
    let rejeicaoNaoTratada = false;
    const ouvinte = () => { rejeicaoNaoTratada = true; };
    process.on('unhandledRejection', ouvinte);
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url);
      if (u.includes('/v1/videos?')) return new Response(JSON.stringify({ data: [{ active: true, premium: 0, id: 7, best_asset_for_ai: 7, name: 'Vídeo do banco' }] }), { status: 200 });
      if (u.includes('/v1/videos/7/download')) return new Response(JSON.stringify({ data: { filename: 'video.mp4', url: 'https://cdn.exemplo/v.mp4' } }), { status: 200 });
      if (u === 'https://cdn.exemplo/v.mp4') {
        await dormir(150);
        throw new Error('rede caiu');
      }
      throw new Error(`fetch inesperado: ${u}`);
    }) as typeof fetch;
    progressoGravado.length = 0;
    try {
      const briefing = {
        briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12.',
        whatsapp: '(62) 99999-1234',
        tom: 'Direto e simples',
        estilo: 'follow-mouse',
      };
      const r = await lp('uid-teste', briefing, 4, '123e4567-e89b-12d3-a456-426614174000');
      expect(r).toBeNull();
      expect(progressoGravado).toEqual(['preparando', 'escrevendo', 'erro']);
      await dormir(400);
      expect(rejeicaoNaoTratada).toBe(false);
    } finally {
      process.off('unhandledRejection', ouvinte);
      globalThis.fetch = fetchOriginal;
    }
  });

  // Handler (Deno.serve): 'validando' é gravado antes de preparar o
  // briefing e 'erro' quando a validação recusa — o handler não é
  // exportado, então o teste chama o handler capturado pelo Deno mocado.
  it('handler: briefing inválido grava validando e erro e responde motivo dados', async () => {
    expect(handlerReq).not.toBeNull();
    progressoGravado.length = 0;
    const req = new Request('https://x/', {
      method: 'POST',
      headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'lp', progresso_id: '123e4567-e89b-12d3-a456-426614174000', briefing: { estilo: 'inexistente' } }),
    });
    const j = await (await handlerReq!(req)).json();
    expect(j.ok).toBe(false);
    expect(j.motivo).toBe('dados');
    expect(progressoGravado).toEqual(['validando', 'erro']);
  });

  it('handler: briefing válido grava validando até pronto e responde ok', async () => {
    globalThis.fetch = mockFetch as typeof fetch;
    progressoGravado.length = 0;
    try {
      const req = new Request('https://x/', {
        method: 'POST',
        headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          acao: 'lp',
          progresso_id: '123e4567-e89b-12d3-a456-426614174000',
          briefing: {
            briefing: 'Padaria Pão Dourado em Goiânia. Vendo pão francês e bolo caseiro a partir de R$ 12 para famílias do bairro. Diferencial: forno a lenha.',
            whatsapp: '(62) 99999-1234',
            tom: 'Direto e simples',
            estilo: 'apple',
          },
        }),
      });
      const j = await (await handlerReq!(req)).json();
      expect(j.ok).toBe(true);
      expect(progressoGravado).toEqual(['validando', 'preparando', 'escrevendo', 'fotos', 'montando', 'pronto']);
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });
});
