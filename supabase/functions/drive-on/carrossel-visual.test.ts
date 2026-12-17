// Versão boa do carrossel: texto interno curto, ícone sem repetir,
// selo/layout alternando e paleta escolhida devolvida inteira (inclusive
// a principal, que os estilos 2027 usam). Importa carrossel.ts com o
// mesmo Deno mínimo e Supabase mocado do teste de fotos; nada aqui chama
// a geração de verdade.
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
};

const { iconeSemRepetir, paletaCarrossel, textoCurto, variacaoVisualSlide } = await import('./carrossel.ts');
const { ICONES_CAR } = await import('./briefing.ts');

describe('texto interno curto do carrossel', () => {
  it('corta em fronteira de palavra, sem partir palavra nem deixar reticências', () => {
    const longo = 'Quando o cliente compara só o preço, ele não enxerga o cuidado que existe por trás do atendimento inteiro';
    const curto = textoCurto(longo, 56);
    expect(curto.length).toBeLessThanOrEqual(56);
    expect(longo.startsWith(curto)).toBe(true);
    expect(curto.endsWith('…')).toBe(false);
    expect(textoCurto('Texto já curto', 175)).toBe('Texto já curto');
  });
});

describe('ícone sem repetir no carrossel', () => {
  it('mantém o escolhido livre e troca repetido ou inválido por outro do ICONES_CAR', () => {
    const usados = new Set<string>();
    const pedidos = ['target', 'target', 'nao-existe', 'sparkles', 'sparkles', 'check', 'check', 'wallet'];
    const icones = pedidos.map((p, i) => iconeSemRepetir(p, usados, i, `Slide ${i}`));
    expect(new Set(icones).size).toBe(pedidos.length);
    expect(icones[0]).toBe('target');
    expect(icones[3]).toBe('sparkles');
    expect(icones[5]).toBe('check');
    for (const icone of icones) expect(ICONES_CAR).toContain(icone);
    // Troca nunca cai nos selos de certo/erro nem no genérico.
    expect(['check', 'x', 'sparkles']).not.toContain(icones[1]);
    expect(['check', 'x', 'sparkles']).not.toContain(icones[2]);
    expect(['check', 'x', 'sparkles']).not.toContain(icones[4]);
    expect(['check', 'x', 'sparkles']).not.toContain(icones[6]);
  });
});

describe('selo e layout alternando por slide', () => {
  it('slide vizinho nunca repete layout, elemento, lado nem forma do selo', () => {
    const variacoes = Array.from({ length: 8 }, (_, i) => variacaoVisualSlide(i));
    for (let i = 1; i < variacoes.length; i++) {
      expect(variacoes[i].layout).not.toBe(variacoes[i - 1].layout);
      expect(variacoes[i].elemento).not.toBe(variacoes[i - 1].elemento);
      expect(variacoes[i].selo.posicao).not.toBe(variacoes[i - 1].selo.posicao);
      expect(variacoes[i].selo.forma).not.toBe(variacoes[i - 1].selo.forma);
    }
    expect(new Set(variacoes.map((v) => v.layout)).size).toBe(3);
    expect(new Set(variacoes.map((v) => v.elemento)).size).toBe(5);
  });
});

describe('paleta escolhida nos estilos 2027', () => {
  it('devolve todas as cores escolhidas, inclusive a principal', () => {
    const p = paletaCarrossel({
      preset: 'azul-laranja', fundo: '#0f1f33', fundo2: '#1a2f4a', texto: '#f2f6fb',
      suave: '#9db1c7', principal: '#2563EB', destaque: '#f97316',
    });
    expect(p).toMatchObject({
      fundo: '#0f1f33', fundo2: '#1a2f4a', texto: '#f2f6fb', suave: '#9db1c7',
      principal: '#2563eb', destaque: '#f97316', preset: 'azul-laranja',
    });
  });

  it('sem principal escolhida, o campo cai no destaque e nunca vem vazio', () => {
    const p = paletaCarrossel({ fundo: '#1b0039', fundo2: '#3a0b78', texto: '#ffffff', destaque: '#dfff3f' });
    expect(p?.principal).toBe('#dfff3f');
    expect(paletaCarrossel(null)).toBeNull();
  });
});

describe('estilo educacional', () => {
  it('é aceito como estilo visual e limpa o painel sem inventar número', async () => {
    const { ESTILOS_VISUAIS_CARROSSEL, ehEstiloVisualCarrossel, limparPainelEducacional } = await import('./carrossel.ts');
    expect(ESTILOS_VISUAIS_CARROSSEL).toContain('educacional');
    expect(ehEstiloVisualCarrossel('educacional')).toBe(true);
    const fix = (s: unknown, max: number) => String(s || '').slice(0, max);
    const numeros = new Set(['10', '25']);
    const barras = limparPainelEducacional({ variante: 'barras', rotulo: 'Custo', linhas: [
      { nome: 'A', valor: 10 }, { nome: 'B', valor: 25 }, { nome: 'C', valor: 99 },
    ] }, numeros, fix);
    expect(barras?.linhas.map((l) => l.nome)).toEqual(['A', 'B']);
    expect(limparPainelEducacional({ variante: 'barras', linhas: [{ nome: 'A', valor: 99 }] }, numeros, fix)).toBeNull();
    expect(limparPainelEducacional({ variante: 'inventada', linhas: [] }, numeros, fix)).toBeNull();
    const cards = limparPainelEducacional({ variante: 'cards', cards: [
      { titulo: 'Antes', texto: 'x' }, { titulo: 'Agora', texto: 'y', destaque: true },
    ] }, numeros, fix);
    expect(cards?.cards).toHaveLength(2);
  });
});
