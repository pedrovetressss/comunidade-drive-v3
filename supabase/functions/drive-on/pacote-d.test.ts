// Pacote D da revisão de 2026-12-14 (itens 25, 27 e 33 no servidor):
// carrossel da manhã sem repetição nem cota em dobro, com dono, estado e
// escrita conferidos; foto sem repetir entre espaços; chat sem perder
// histórico em silêncio e nível fora de 1–5 sem "undefined".
// Mesmo padrão dos outros testes: Deno mínimo + Supabase com estado +
// fetch mocado; nada aqui chama rede de verdade.
import { describe, expect, it, mock } from 'bun:test';

// ---- Banco simulado com estado (a linha do rascunho muda de verdade) ----
type Linha = Record<string, unknown>;
const estado = {
  rascunho: null as Linha | null,
  nivel: 1 as unknown,
  falharSalvarChat: false,
  falharLerChat: false,
  falharGravarRascunho: false,
  cota: [] as number[],
  chatSalvo: [] as Linha[],
};
function reiniciar() {
  estado.rascunho = { id: 7, user_id: 'uid-dona', status: 'gerando', erro: null, resultado: null };
  estado.nivel = 1;
  estado.falharSalvarChat = false;
  estado.falharLerChat = false;
  estado.falharGravarRascunho = false;
  estado.cota = [];
  estado.chatSalvo = [];
}
function consulta(tabela: string) {
  const filtros: [string, unknown][] = [];
  let operacao: 'select' | 'update' | 'insert' = 'select';
  let obj: Linha | Linha[] | null = null;
  let querSelect = false;
  let unico = false;
  const casa = (l: Linha) => filtros.every(([k, v]) => l[k] === v);
  const executar = async (): Promise<{ data: unknown; error: unknown }> => {
    if (tabela === 'carrossel_rascunho_v3') {
      const linha = estado.rascunho;
      if (operacao === 'update') {
        if (estado.falharGravarRascunho && (obj as Linha)?.status === 'rascunho') {
          return { data: null, error: { message: 'banco caiu' } };
        }
        if (!linha || !casa(linha)) return { data: querSelect ? [] : null, error: null };
        Object.assign(linha, obj);
        return { data: querSelect ? [{ id: linha.id }] : null, error: null };
      }
      const achou = linha && casa(linha) ? linha : null;
      return { data: unico ? achou : (achou ? [achou] : []), error: null };
    }
    if (tabela === 'carrossel_manha_v3') {
      return { data: { briefing: { negocio: 'Padaria Pão Dourado', briefing: 'Padaria em Goiânia que vende pão francês e bolo caseiro para famílias do bairro.', tom: 'Direto e simples' }, ativo: true }, error: null };
    }
    if (tabela === 'profiles') {
      return { data: { nome: 'Teste', nivel: estado.nivel, plano: 'pro', visitante: false, quiz_v3: {}, is_admin: false }, error: null };
    }
    if (tabela === 'progresso_v3') return { data: [], error: null };
    if (tabela === 'chat_v3') {
      if (operacao === 'insert') {
        if (estado.falharSalvarChat) return { data: null, error: { message: 'banco caiu' } };
        const linhas = (obj as Linha[]).map((l, k) => ({ ...l, id: k + 1 }));
        estado.chatSalvo.push(...linhas);
        return { data: linhas.map((l) => ({ id: l.id })), error: null };
      }
      if (estado.falharLerChat) return { data: null, error: { message: 'banco caiu' } };
      return { data: [], error: null };
    }
    if (operacao === 'insert') return { data: unico ? { id: 42 } : [{ id: 42 }], error: null };
    return { data: unico ? null : [], error: null };
  };
  const o: Record<string, unknown> = {};
  o.select = () => { querSelect = true; return o; };
  o.eq = (k: string, v: unknown) => { filtros.push([k, v]); return o; };
  o.is = (k: string, v: unknown) => { filtros.push([k, v]); return o; };
  o.order = () => o;
  o.limit = () => o;
  o.single = () => { unico = true; return o; };
  o.maybeSingle = () => { unico = true; return o; };
  o.update = (x: Linha) => { operacao = 'update'; obj = x; return o; };
  o.insert = (x: Linha | Linha[]) => { operacao = 'insert'; obj = x; return o; };
  o.upsert = () => o;
  o.delete = () => o;
  o.then = (ok: (v: unknown) => unknown, erro?: (e: unknown) => unknown) => executar().then(ok, erro);
  o.catch = (erro: (e: unknown) => unknown) => executar().catch(erro);
  return o;
}
mock.module('npm:@supabase/supabase-js@2', () => ({
  createClient: () => ({
    from: (tabela: string) => consulta(tabela),
    rpc: async (_nome: string, args: Record<string, unknown>) => {
      estado.cota.push(Number(args.p_delta));
      return { data: { permitido: true, pro: true }, error: null };
    },
    auth: { getUser: async () => ({ data: { user: { id: 'uid-dona' } } }) },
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

const { carrosselManha, fotosCarrossel, arteBanco, chat } = await import('./index.ts?pacote-d');

// ---- Fetch mocado: Gemini (carrossel e chat) e banco de imagens ----
const fetchOriginal = globalThis.fetch;
const sse = (texto: string) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } })}\n`;
const carrosselValido = JSON.stringify({
  pauta: 'Pão da manhã', titulo: 'Pão quentinho',
  capa: { titulo: 'Pão quentinho toda manhã', subtitulo: 'Sai do forno às 6h' },
  slides: [1, 2, 3, 4, 5].map((n) => ({
    titulo: `Slide ${n}`, texto: `Texto do slide ${n} sobre o pão.`, icone: 'sparkles',
    destaque: '', antes: '', foto: 'pão francês na padaria', busca: 'pão francês', foto_usuario: -1,
  })),
  final: { titulo: 'Passe aqui', texto: 'A padaria fica no bairro.', cta: 'Chamar no WhatsApp' },
  legenda: 'Pão quentinho toda manhã.', hashtags: ['#padaria', '#pao', '#goiania'],
  arte: { prompt: 'pão francês', busca: 'pão francês', svg: '', foto_usuario: -1 },
});
const corposGemini: string[] = [];
function mocarFetch() {
  corposGemini.length = 0;
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('batchEmbedContents')) return new Response('{}', { status: 429 });
    if (url.includes('generativelanguage')) {
      const corpo = String(init?.body || '');
      corposGemini.push(corpo);
      const texto = corpo.includes('instrução de teste') && corpo.includes('Perfil de quem está conversando')
        ? 'Resposta do chat.' : carrosselValido;
      return new Response(sse(texto), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }
    if (url.includes('/resources/') && url.includes('/download')) {
      return new Response(JSON.stringify({ data: { url: 'https://cdn.exemplo/foto-1.jpg' } }), { status: 200 });
    }
    if (url.startsWith('https://cdn.exemplo/')) return new Response(new TextEncoder().encode('foto-1'));
    if (url.includes('api.magnific.com/v1/resources?')) {
      // O banco só tem UMA foto para qualquer busca: sem trava, ela repete.
      return new Response(JSON.stringify({
        data: [{ id: 1, title: 'Pão francês', image: { source: { url: 'https://img.exemplo/foto-1.jpg' } } }],
      }), { status: 200 });
    }
    throw new Error(`fetch não mocado: ${url}`);
  }) as typeof fetch;
}

describe('item 25: carrossel da manhã sem repetição, dono, estado e escrita conferidos', () => {
  it('gerar uma vez consome 1 cota; repetir não consome de novo nem sobrescreve', async () => {
    reiniciar(); mocarFetch();
    try {
      const r1 = await (await carrosselManha('uid-dona', 7)).json() as Record<string, unknown>;
      expect(r1.ok).toBe(true);
      expect(estado.rascunho?.status).toBe('rascunho');
      expect(estado.cota).toEqual([1]);
      const r2 = await (await carrosselManha('uid-dona', 7)).json() as Record<string, unknown>;
      expect(r2.ok).toBe(true);
      expect(estado.cota).toEqual([1]); // repetição não cobra de novo
      expect(estado.rascunho?.status).toBe('rascunho');
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('rascunho de outra pessoa não gera nem consome cota', async () => {
    reiniciar(); mocarFetch();
    try {
      const r = await (await carrosselManha('uid-outra', 7)).json() as Record<string, unknown>;
      expect(r.ok).toBe(false);
      expect(estado.cota).toEqual([]);
      expect(estado.rascunho?.status).toBe('gerando');
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('duas chamadas ao mesmo tempo geram uma vez só', async () => {
    reiniciar(); mocarFetch();
    try {
      const [a, b] = await Promise.all([carrosselManha('uid-dona', 7), carrosselManha('uid-dona', 7)]);
      const corpos = [await a.json(), await b.json()] as Record<string, unknown>[];
      expect(corpos.filter((c) => c.ok)).toHaveLength(1);
      expect(estado.cota).toEqual([1]);
      expect(estado.rascunho?.status).toBe('rascunho');
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('escrita do rascunho que falha devolve a cota e não diz ok', async () => {
    reiniciar(); mocarFetch();
    estado.falharGravarRascunho = true;
    try {
      const r = await (await carrosselManha('uid-dona', 7)).json() as Record<string, unknown>;
      expect(r.ok).toBe(false);
      expect(estado.cota).toEqual([1, -1]); // consumiu e devolveu
      expect(estado.rascunho?.status).not.toBe('rascunho');
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 27: foto sem repetir entre espaços', () => {
  it('carrossel no caminho antigo: uma foto só no banco entra num espaço só', async () => {
    mocarFetch();
    try {
      const r = await fotosCarrossel('pão francês', [
        { busca: 'pão francês', titulo: 'Um', texto: 'Texto um' },
        { busca: 'pão francês', titulo: 'Dois', texto: 'Texto dois' },
      ]);
      const todas = [r.arte, ...r.fotos].filter(Boolean);
      expect(todas).toHaveLength(1);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('arteBanco com usados compartilhado não repete (motion e carrossel)', async () => {
    mocarFetch();
    try {
      const usados = new Set<number>();
      const [a, b] = await Promise.all([
        arteBanco('pão francês', undefined, usados),
        arteBanco('pão francês', undefined, usados),
      ]);
      expect([a, b].filter(Boolean)).toHaveLength(1);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 33: chat sem perda silenciosa e nível válido', () => {
  it('nível fora de 1–5 não vira undefined na instrução', async () => {
    reiniciar(); mocarFetch();
    estado.nivel = 9;
    try {
      const r = await chat('uid-dona', 'oi', { pro: true }, 0);
      expect(r?.resposta).toContain('Resposta do chat');
      expect(corposGemini.join(' ')).not.toContain('undefined');
      expect(corposGemini.join(' ')).toContain('Nível 5');
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('salvar a conversa falhando avisa em vez de sumir em silêncio', async () => {
    reiniciar(); mocarFetch();
    estado.falharSalvarChat = true;
    try {
      const r = await chat('uid-dona', 'oi', { pro: true }, 0);
      expect(r?.resposta).toContain('Resposta do chat');
      expect(String(r?.aviso || '')).toContain('não ficou salva');
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('ler o histórico falhando avisa em vez de fingir conversa nova', async () => {
    reiniciar(); mocarFetch();
    estado.falharLerChat = true;
    try {
      const r = await chat('uid-dona', 'oi', { pro: true }, 0);
      expect(String(r?.aviso || '')).toContain('histórico');
    } finally { globalThis.fetch = fetchOriginal; }
  });
});
