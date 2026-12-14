// Ordem dos modelos da LP e geração anônima. A estrutura livre da LP saiu
// com os formatos premium prontos (lp-formato.test.ts cobre a validação
// nova, só de textos). O index.ts é a função
// Deno, então o teste carrega ele com um Deno mínimo e o cliente do
// Supabase mocado — só para importar as funções puras; nada aqui chama a
// geração de verdade.
import { describe, expect, it, mock } from 'bun:test';

mock.module('npm:@supabase/supabase-js@2', () => ({
  // Fase 4: o `from` precisa existir porque o registro de módulos é
  // compartilhado na suíte e outro teste importa o index.ts, que usa
  // insert/upsert/delete em registrar() e no progresso — sem ler o resultado.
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

const { MODELOS, ORDEM_ANON, ACOES_ANONIMO, usuarioAnonimo } = await import('./index.ts');

describe('ordem dos modelos', () => {
  it('LP começa no 3.8-flash e os leves seguem como reserva', () => {
    expect(MODELOS.lp).toEqual(['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.1-flash-lite']);
    expect(MODELOS.lp[0]).toBe('gemini-3.8-flash');
  });

  it('chat, posts, motion e carrossel continuam com a ordem de antes', () => {
    const ordemAntiga = ['gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
    expect(MODELOS.chat).toEqual(ordemAntiga);
    expect(MODELOS.posts).toEqual(ordemAntiga);
    expect(MODELOS.motion).toEqual(ordemAntiga);
    expect(MODELOS.carrossel).toEqual(ordemAntiga);
  });
});

describe('geração anônima (sem cadastro)', () => {
  it('só usa os modelos leves, nunca o 3.8 nem o 3.6', () => {
    expect(ORDEM_ANON).toEqual(['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
    expect(ORDEM_ANON).not.toContain('gemini-3.8-flash');
    expect(ORDEM_ANON).not.toContain('gemini-3.6-flash');
  });

  it('tem reserva: nunca trava numa IA só', () => {
    expect(ORDEM_ANON.length).toBeGreaterThan(1);
  });

  it('só os 3 geradores abrem para anônimo', () => {
    expect(ACOES_ANONIMO).toEqual(['lp', 'carrossel', 'motion']);
  });

  it('reconhece o usuário anônimo pelo JWT', () => {
    expect(usuarioAnonimo({ is_anonymous: true })).toBe(true);
    expect(usuarioAnonimo({ app_metadata: { provider: 'anonymous' } })).toBe(true);
    expect(usuarioAnonimo({ is_anonymous: false, app_metadata: { provider: 'email' } })).toBe(false);
    expect(usuarioAnonimo({ id: 'x' })).toBe(false);
    expect(usuarioAnonimo(null)).toBe(false);
  });
});
