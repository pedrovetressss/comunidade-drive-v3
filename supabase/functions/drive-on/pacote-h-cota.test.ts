// Decisões do Pedro depois da revisão de 2026-12-14: cota por tipo
// (página, cardápio e perfil separados — item 72).
// Mesmo padrão dos outros testes: Deno mínimo + Supabase mocado + fetch
// mocado; nada aqui chama rede de verdade.
// Rodar: bun test --isolate supabase/functions/drive-on/pacote-h-cota.test.ts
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
      if (nome === 'registrar_prova_geracao_v3') {
        return { data: { prova: true, nova: true, dia: { streak: 3, novo_dia: true, ganhou_escudo: false } }, error: null };
      }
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

const indice = await import('./index.ts?pacote-h-cota');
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
  headers: { authorization: 'Bearer x', 'content-type': 'application/json', ...cabecalhos },
  body: JSON.stringify(corpo),
});

describe('item 72: cota por tipo (página, cardápio, perfil)', () => {
  const briefingLP = (estilo: string) => ({ acao: 'lp', briefing: { estilo, briefing: 'Negócio de teste em São Paulo, oferta real por R$ 10.', tom: 'Direto e simples' } });
  it('cada formato pede a cota do seu tipo ao banco', async () => {
    reiniciar(); estado.permitido = false;
    for (const [estilo, tipo] of [['apple', 'geracao_pagina'], ['cardapio', 'geracao_cardapio']] as const) {
      estado.rpc = [];
      const r = await atender(pedido(briefingLP(estilo)));
      const corpo = await r.json();
      expect(corpo.motivo).toBe('limite');
      expect(estado.rpc.filter((x) => x.nome === 'ia_consumir_v3').map((x) => x.args.p_tipo)).toEqual([tipo]);
    }
    // Perfil é Pro: com perfil Pro, a cota pedida é a do perfil.
    estado.perfil = { ...estado.perfil, plano: 'pro' };
    estado.rpc = [];
    const r = await atender(pedido(briefingLP('perfil-expert')));
    expect((await r.json()).motivo).toBe('limite');
    expect(estado.rpc.map((x) => x.args.p_tipo)).toEqual(['geracao_perfil']);
  });
  it('carrossel e animação seguem nos tipos deles; posts com teto próprio', async () => {
    reiniciar(); estado.permitido = false;
    for (const [acao, tipo] of [['carrossel', 'geracao_carrossel'], ['motion', 'geracao_motion']] as const) {
      estado.rpc = [];
      await atender(pedido({ acao, briefing: {} }));
      expect(estado.rpc.filter((x) => x.nome === 'ia_consumir_v3').map((x) => x.args.p_tipo)).toEqual([tipo]);
    }
  });
  it('a migration separa os contadores: grátis 1/tipo e Pro 10/dia no total', () => {
    const sql = readFileSync(join(import.meta.dir, '..', '..', 'final-aj6-cota-por-tipo.sql'), 'utf8');
    for (const coluna of ['geracoes_pagina', 'geracoes_cardapio', 'geracoes_perfil']) expect(sql).toContain(coluna);
    // Pro NÃO vira 10 por tipo (50/dia): o teto aprovado é 10/dia no total,
    // somando página, cardápio, perfil, carrossel e animação.
    expect(sql).toContain('v_lim_total := case when v_pro then 10 else 5 + v_bonus end');
    expect(sql).toContain('when v_pro then geracoes < v_lim_total');
    expect(sql).not.toContain('then 50');
    expect(sql).not.toContain('lim_geracoes_por_tipo');
    expect(sql).toContain("'lim_geracoes', case when v_pro then 10 else 5 + v_bonus end");
    // Grátis: cada tipo para em 1, salvo o bônus como extra somado.
    expect(sql).toContain('geracoes_pagina < 1 or');
    expect(sql).toContain('geracoes_cardapio < 1 or');
    expect(sql).toContain('geracoes_perfil < 1 or');
    // A tela de limite do Pro mostra o teto total, não um teto por tipo.
    const ia = readFileSync(join(import.meta.dir, '..', '..', '..', 'assets', 'js', 'telas', 'ia.js'), 'utf8');
    expect(ia).toContain('as ${uso.lim_geracoes} gerações`');
    expect(ia).not.toContain('lim_geracoes_por_tipo');
    // Função antiga no ar durante a publicação não quebra: tipo velho vira página.
    expect(sql).toContain("p_tipo in ('geracao_lp', 'geracao')");
  });
});

describe('pacote aprovado: anônimo, posts e prova', () => {
  it('anônimo sem origem=lp é recusado antes da cota; com origem, passa pela cota', async () => {
    reiniciar(); estado.usuario = { id: 'anon-1', is_anonymous: true }; estado.permitido = false;
    const sem = await atender(pedido({ acao: 'lp', briefing: { estilo: 'apple', briefing: 'Negócio de teste em São Paulo, oferta real por R$ 10.', tom: 'Direto' } }));
    expect(sem.status).toBe(403);
    expect((await sem.json()).motivo).toBe('conta');
    expect(estado.rpc).toHaveLength(0);
    const outra = await atender(pedido({ acao: 'carrossel', origem: 'app', briefing: {} }));
    expect(outra.status).toBe(403);
    expect(estado.rpc).toHaveLength(0);
    const com = await atender(pedido({ acao: 'carrossel', origem: 'lp', briefing: {} }));
    expect((await com.json()).motivo).toBe('limite');
    expect(estado.rpc.map((x) => x.args.p_tipo)).toEqual(['geracao_carrossel']);
  });
  it('posts consome o teto de posts (não o de criações) e devolve uso no limite', async () => {
    reiniciar(); estado.permitido = false;
    const r = await atender(pedido({ acao: 'posts', briefing: { briefing: 'Padaria em Goiânia.', rede: 'Instagram', tom: 'Direto' } }));
    const corpo = await r.json();
    expect(corpo.motivo).toBe('limite');
    expect(corpo.uso).toBeDefined();
    expect(estado.rpc.map((x) => [x.nome, x.args.p_tipo])).toEqual([['ia_consumir_v3', 'posts']]);
  });
  it('sucesso de posts grava prova com o id do pedido e inclui o dia na resposta', async () => {
    reiniciar();
    const ganchos = Array.from({ length: 10 }, (_, i) => ({
      formato: `Formato ${i}`, gancho: `Gancho número ${i} para a padaria`, primeira_frase: `Primeira frase ${i} do post`,
    }));
    const anuncios = ['dor', 'desejo', 'prova', 'objeção', 'oferta'].map((angulo) => ({
      angulo, titulo: `Anúncio de ${angulo}`, texto: `Texto do anúncio de ${angulo} da padaria.`, cta: 'Chamar no WhatsApp',
    }));
    mocarIA(JSON.stringify({ ganchos, anuncios }));
    try {
      const r = await atender(pedido({
        acao: 'posts', pedido: 'pedido-teste-1',
        briefing: { briefing: 'Padaria em Goiânia que vende pão francês para famílias do bairro.', rede: 'Instagram', tom: 'Direto e simples' },
      }));
      const corpo = await r.json();
      expect(corpo.ok).toBe(true);
      expect(corpo.dia).toEqual({ streak: 3, novo_dia: true, ganhou_escudo: false });
      const prova = estado.rpc.find((x) => x.nome === 'registrar_prova_geracao_v3');
      expect(prova?.args).toEqual({ p_uid: 'uid-teste', p_acao: 'posts', p_ref: 'pedido-teste-1' });
    } finally { globalThis.fetch = fetchOriginal; }
  });
  it('chat não grava prova', async () => {
    reiniciar(); estado.permitido = false;
    await atender(pedido({ acao: 'chat', texto: 'oi' }));
    expect(estado.rpc.map((x) => x.nome)).toEqual(['ia_consumir_v3']);
    expect(estado.rpc[0].args.p_tipo).toBe('mensagem');
  });
});
