// Pacote G da revisão de 2026-12-14 (itens 61 e 65 no servidor): rede de
// testes além da LP — roteador, chat, posts, motion e clone — e formatos da
// LP carregados só no estilo escolhido, com hash conferido.
// Mesmo padrão dos outros testes: Deno mínimo + Supabase mocado + fetch
// mocado; nada aqui chama rede de verdade.
// Rodar: bun test --isolate supabase/functions/drive-on/pacote-g.test.ts
import { describe, expect, it, mock } from 'bun:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Linha = Record<string, unknown>;
const estado = {
  usuario: { id: 'uid-teste' } as Linha | null,
  perfil: { plano: 'free', is_admin: false, pro_ate: null, nome: 'Teste', nivel: 9, visitante: false, quiz_v3: {} } as Linha,
  historico: [] as Linha[],
  inserts: [] as { tabela: string; obj: unknown }[],
  rpc: [] as { nome: string; args: Linha }[],
  permitido: true,
};
function reiniciar() {
  estado.usuario = { id: 'uid-teste' };
  estado.perfil = { plano: 'free', is_admin: false, pro_ate: null, nome: 'Teste', nivel: 9, visitante: false, quiz_v3: {} };
  estado.historico = [];
  estado.inserts = [];
  estado.rpc = [];
  estado.permitido = true;
}
function elo(tabela: string, inseriu = false): Record<string, unknown> {
  const resultado = inseriu && tabela === 'ia_chamadas_v3'
    ? { data: { id: 42 }, error: null }
    : inseriu && tabela === 'chat_v3'
      ? { data: [{ id: 1 }, { id: 2 }], error: null }
      : tabela === 'profiles'
        ? { data: estado.perfil, error: null }
        : tabela === 'chat_v3'
          ? { data: estado.historico, error: null }
          : tabela === 'progresso_v3'
            ? { data: [], error: null }
            : { data: null, error: null };
  const p = Promise.resolve(resultado);
  const o: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'neq', 'is', 'lt', 'lte', 'gt', 'gte', 'order', 'limit', 'single', 'maybeSingle', 'delete']) {
    o[m] = () => elo(tabela, inseriu);
  }
  o.insert = (obj: unknown) => { estado.inserts.push({ tabela, obj }); return elo(tabela, true); };
  o.upsert = (obj: unknown) => { estado.inserts.push({ tabela, obj }); return elo(tabela, inseriu); };
  o.update = () => elo(tabela, inseriu);
  o.then = p.then.bind(p);
  o.catch = p.catch.bind(p);
  return o;
}
mock.module('npm:@supabase/supabase-js@2', () => ({
  createClient: () => ({
    from: (tabela: string) => elo(tabela),
    rpc: async (nome: string, args: Linha) => {
      estado.rpc.push({ nome, args });
      return { data: { permitido: estado.permitido, pro: false }, error: null };
    },
    auth: { getUser: async () => ({ data: { user: estado.usuario } }) },
  }),
}));
(globalThis as unknown as { Deno: unknown }).Deno = {
  env: {
    get: (k: string) =>
      ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', GEMINI_API_KEY: 'chave-teste', MAGNIFIC_API_KEY: 'm', CARROSSEL_MANHA_SEGREDO: 'segredo-cron-teste' } as Record<string, string>)[k] ?? '',
  },
  serve: (_h: unknown) => {},
  readTextFile: () => Promise.resolve('# instrução de teste'),
  resolveDns: () => Promise.resolve(['93.184.216.34']),
};

const indice = await import('./index.ts?pacote-g');
const atender = (indice as Record<string, unknown>).atender as (r: Request) => Promise<Response>;

const fetchOriginal = globalThis.fetch;
const sse = (texto: string) =>
  `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: texto }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } })}\n`;
// IA mocada: devolve o texto combinado; banco de imagens vazio.
function mocarIA(textoIA: string, corpos?: Linha[]) {
  globalThis.fetch = (async (url: unknown, init?: RequestInit) => {
    const endereco = String(url);
    if (endereco.includes('generativelanguage.googleapis.com')) {
      if (corpos && init?.body) corpos.push(JSON.parse(String(init.body)));
      return new Response(sse(textoIA), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    }
    return new Response(JSON.stringify({ data: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
}
const pedido = (corpo: Linha, cabecalhos: Record<string, string> = {}) => new Request('https://x/f', {
  method: 'POST',
  headers: { authorization: 'Bearer token-teste', 'content-type': 'application/json', ...cabecalhos },
  body: JSON.stringify(corpo),
});

describe('item 61: roteador da função', () => {
  it('OPTIONS responde, método errado e sem sessão param antes da IA', async () => {
    reiniciar();
    const opcoes = await atender(new Request('https://x/f', { method: 'OPTIONS' }));
    expect(opcoes.status).toBe(200);
    const get = await atender(new Request('https://x/f', { method: 'GET' }));
    expect(get.status).toBe(405);
    estado.usuario = null;
    const semSessao = await atender(pedido({ acao: 'chat', texto: 'oi' }));
    expect(semSessao.status).toBe(401);
  });

  it('ação inválida é 400 e anônimo não entra no chat, nos posts nem no clone', async () => {
    reiniciar();
    expect((await atender(pedido({ acao: 'inventada' }))).status).toBe(400);
    estado.usuario = { id: 'anon', is_anonymous: true };
    for (const acao of ['chat', 'posts', 'clone-site', 'lp-assets']) {
      const r = await atender(pedido({ acao, texto: 'oi', briefing: {} }));
      expect(r.status).toBe(403);
    }
  });

  it('limite estourado responde motivo limite sem chamar a IA', async () => {
    reiniciar();
    estado.permitido = false;
    let chamouIA = false;
    globalThis.fetch = (async () => { chamouIA = true; return new Response('{}'); }) as typeof fetch;
    try {
      const r = await atender(pedido({ acao: 'chat', texto: 'oi' }));
      const corpo = await r.json();
      expect(corpo.ok).toBe(false);
      expect(corpo.motivo).toBe('limite');
      expect(chamouIA).toBe(false);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 61: chat', () => {
  it('responde, salva a conversa e o nível fora da faixa não vira undefined', async () => {
    reiniciar();
    estado.historico = [
      { papel: 'model', texto: 'resposta anterior' },
      { papel: 'user', texto: 'pergunta anterior' },
    ];
    const corpos: Linha[] = [];
    mocarIA('Resposta da DRIVE AI.', corpos);
    try {
      const r = await atender(pedido({ acao: 'chat', texto: 'Como vendo mais?' }));
      const corpo = await r.json();
      expect(corpo.ok).toBe(true);
      expect(corpo.resposta).toBe('Resposta da DRIVE AI.');
      const sistema = JSON.stringify(corpos[0]);
      expect(sistema).not.toContain('undefined');
      expect(sistema).toContain('Nível 5');
      expect(sistema).toContain('pergunta anterior');
      const salvo = estado.inserts.find((i) => i.tabela === 'chat_v3');
      expect(salvo).toBeTruthy();
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('mensagem vazia ou gigante é recusada antes da cota', async () => {
    reiniciar();
    expect((await atender(pedido({ acao: 'chat', texto: '   ' }))).status).toBe(400);
    expect((await atender(pedido({ acao: 'chat', texto: 'a'.repeat(2001) }))).status).toBe(400);
    expect(estado.rpc).toHaveLength(0);
  });
});

describe('item 61: posts', () => {
  const ganchos = Array.from({ length: 10 }, (_, i) => ({
    formato: `Formato ${i}`, gancho: `Gancho número ${i} para a padaria`, primeira_frase: `Primeira frase ${i} do post`,
  }));
  const anuncios = ['dor', 'desejo', 'prova', 'objeção', 'oferta'].map((angulo) => ({
    angulo, titulo: `Anúncio de ${angulo}`, texto: `Texto do anúncio de ${angulo} da padaria.`, cta: 'Chamar no WhatsApp',
  }));

  it('devolve 10 ganchos e 5 anúncios, um por ângulo, no teto próprio de posts', async () => {
    reiniciar();
    mocarIA(JSON.stringify({ ganchos, anuncios }));
    try {
      const r = await atender(pedido({
        acao: 'posts',
        briefing: { briefing: 'Padaria em Goiânia que vende pão francês para famílias do bairro.', rede: 'Instagram', tom: 'Direto e simples' },
      }));
      const corpo = await r.json();
      expect(corpo.ok).toBe(true);
      expect(corpo.ganchos).toHaveLength(10);
      expect(corpo.anuncios.map((a: Linha) => a.angulo)).toEqual(['dor', 'desejo', 'prova', 'objeção', 'oferta']);
      // Pacote aprovado: posts têm teto próprio (8 grátis / 30 Pro), sem consumir criação.
      expect(estado.rpc.filter((c) => c.nome === 'ia_consumir_v3').map((c) => c.args.p_tipo)).toEqual(['posts']);
      expect(estado.rpc.some((c) => c.nome === 'registrar_prova_geracao_v3')).toBe(true);
    } finally { globalThis.fetch = fetchOriginal; }
  });

  it('briefing sem campo obrigatório volta como erro para a pessoa, sem chamar a IA', async () => {
    reiniciar();
    let chamouIA = false;
    globalThis.fetch = (async () => { chamouIA = true; return new Response('{}'); }) as typeof fetch;
    try {
      const r = await atender(pedido({ acao: 'posts', briefing: { briefing: 'Padaria em Goiânia.' } }));
      const corpo = await r.json();
      expect(corpo.ok).toBe(false);
      expect(corpo.erro).toBeTruthy();
      expect(chamouIA).toBe(false);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 61: motion', () => {
  it('monta cenas com tempos fechando na duração pedida', async () => {
    reiniciar();
    const frases = ['Pão quente toda manhã', 'Bolo caseiro no fim de semana', 'Peça pelo WhatsApp'];
    mocarIA(JSON.stringify({
      titulo: 'Padaria Pão Dourado',
      frases,
      cta: 'Peça agora',
      paleta: { fundo: '#1b0039', fundo2: '#2a1503', texto: '#ffffff', destaque: '#dfff3f' },
      cenas: frases.map((_, i) => ({
        frase: i, cena: 'manchete', efeito: 'slide up', transicao: 'cortina', icone: 'sparkles', foto_usuario: -1,
      })),
    }));
    try {
      const r = await atender(pedido({
        acao: 'motion',
        briefing: {
          briefing: 'Padaria em Goiânia que vende pão francês e bolo caseiro para famílias do bairro.',
          cta: 'Peça agora', tom: 'Direto e simples', formato: '9:16', duracao: 9, estilo: 'Texto cinético',
        },
      }));
      const corpo = await r.json();
      expect(corpo.ok).toBe(true);
      expect(corpo.w).toBe(1080);
      expect(corpo.h).toBe(1920);
      expect(corpo.textos).toEqual([...frases, 'Peça agora']);
      const cenas = corpo.cenas as Linha[];
      expect(cenas[0].cena).toBe('abertura');
      expect(cenas[cenas.length - 1].cena).toBe('encerramento');
      expect(cenas[cenas.length - 1].fim).toBe(9);
      for (let i = 1; i < cenas.length; i++) expect(cenas[i].inicio).toBe(cenas[i - 1].fim);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 61: clone', () => {
  it('só administrador clona; endereço que não é https público é recusado sem IA', async () => {
    reiniciar();
    const negado = await atender(pedido({
      acao: 'clone-site', briefing: { url: 'https://exemplo.com.br/', briefing: 'Padaria em Goiânia.' },
    }));
    expect(negado.status).toBe(403);

    estado.perfil = { ...estado.perfil, is_admin: true };
    let chamouIA = false;
    globalThis.fetch = (async () => { chamouIA = true; return new Response('{}'); }) as typeof fetch;
    try {
      for (const url of ['http://exemplo.com.br/', 'https://127.0.0.1/', 'https://localhost/']) {
        const r = await atender(pedido({ acao: 'clone-site', briefing: { url, briefing: 'Padaria em Goiânia.' } }));
        const corpo = await r.json();
        expect(corpo.ok).toBe(false);
        expect(corpo.erro).toBeTruthy();
      }
      expect(chamouIA).toBe(false);
    } finally { globalThis.fetch = fetchOriginal; }
  });
});

describe('item 65: formatos da LP leves na partida, com hash', () => {
  it('lp-formato não importa o pacote inteiro de formatos na partida', () => {
    const aqui = import.meta.dir;
    const fonte = readFileSync(join(aqui, 'lp-formato.ts'), 'utf8');
    expect(fonte).not.toContain('FORMATOS_LP');
    expect(fonte).toContain('carregarFormato');
    expect(fonte).toContain('garantirFormato');
    const registro = readFileSync(join(aqui, 'formatos-lp.ts'), 'utf8');
    // O registro é leve: só hashes e import dinâmico por estilo.
    expect(registro.length).toBeLessThan(10 * 1024);
    expect(registro).toContain('import(');
  });

  it('cada formato carrega sozinho e o hash confere com o aprovado', async () => {
    const formatos = await import('./formatos-lp.ts?pacote-g');
    const carregar = (formatos as Record<string, unknown>).carregarFormato as (e: string) => Promise<string>;
    const hashes = (formatos as Record<string, unknown>).HASHES_FORMATOS_LP as Record<string, string>;
    expect(Object.keys(hashes).sort()).toEqual(['apple', 'cardapio', 'follow-mouse', 'parallax', 'perfil-expert', 'popcorn', 'sillage', 'veltra', 'xray']);
    for (const [estilo, hash] of Object.entries(hashes)) {
      const html = await carregar(estilo);
      expect(html).toContain('data-texto=');
      expect(createHash('sha256').update(html).digest('hex')).toBe(hash);
    }
  });
});
