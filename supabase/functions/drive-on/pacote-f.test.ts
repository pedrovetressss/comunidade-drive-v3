// Pacote F da revisão de 2026-12-14 (itens 53, 58, 60 e 51 no servidor):
// saneamento do clone por lista branca, lista de deploy conferida contra
// imports/leituras, segredo do cron, chave ausente, progresso de outra
// pessoa, CORS só das origens reais e log de falha com rastro e ação certa.
// Mesmo padrão dos outros testes: Deno mínimo + Supabase simulado.
import { describe, expect, it, mock } from 'bun:test';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

type Linha = Record<string, unknown>;
const estado = {
  progresso: null as Linha | null,
  falharRegistro: false,
  falharPrompt: false,
};
function reiniciar() {
  estado.progresso = null;
  estado.falharRegistro = false;
  estado.falharPrompt = false;
}
function consulta(tabela: string) {
  const filtros: [string, unknown][] = [];
  let operacao: 'select' | 'update' | 'insert' | 'upsert' | 'delete' = 'select';
  let obj: Linha | null = null;
  let querSelect = false;
  let unico = false;
  const casa = (l: Linha) => filtros.every(([k, v]) => l[k] === v);
  const executar = async (): Promise<{ data: unknown; error: unknown }> => {
    if (tabela === 'ia_progresso_v3') {
      const linha = estado.progresso;
      if (operacao === 'insert') {
        if (linha && linha.id === obj?.id) return { data: null, error: { message: 'duplicate key' } };
        estado.progresso = { ...obj };
        return { data: querSelect ? [{ id: obj?.id }] : null, error: null };
      }
      if (operacao === 'upsert') { estado.progresso = { ...obj }; return { data: null, error: null }; }
      if (operacao === 'update') {
        if (!linha || !casa(linha)) return { data: querSelect ? [] : null, error: null };
        Object.assign(linha, obj);
        return { data: querSelect ? [{ id: linha.id }] : null, error: null };
      }
      if (operacao === 'delete') return { data: null, error: null };
      const achou = linha && casa(linha) ? linha : null;
      return { data: unico ? achou : (achou ? [achou] : []), error: null };
    }
    if (tabela === 'ia_chamadas_v3' && operacao === 'insert') {
      if (estado.falharRegistro) return { data: null, error: { message: 'banco caiu' } };
      return { data: { id: 42 }, error: null };
    }
    if (tabela === 'ia_prompt_resposta_v3' && operacao === 'insert') {
      if (estado.falharPrompt) return { data: null, error: { message: 'banco caiu' } };
      return { data: null, error: null };
    }
    if (operacao === 'insert') return { data: unico ? { id: 42 } : [{ id: 42 }], error: null };
    return { data: unico ? null : [], error: null };
  };
  const o: Record<string, unknown> = {};
  o.select = () => { querSelect = true; return o; };
  o.eq = (k: string, v: unknown) => { filtros.push([k, v]); return o; };
  o.neq = () => o;
  o.lt = () => o;
  o.is = (k: string, v: unknown) => { filtros.push([k, v]); return o; };
  o.order = () => o;
  o.limit = () => o;
  o.single = () => { unico = true; return o; };
  o.maybeSingle = () => { unico = true; return o; };
  o.update = (x: Linha) => { operacao = 'update'; obj = x; return o; };
  o.insert = (x: Linha) => { operacao = 'insert'; obj = x; return o; };
  o.upsert = (x: Linha) => { operacao = 'upsert'; obj = x; return o; };
  o.delete = () => { operacao = 'delete'; return o; };
  o.then = (ok: (v: unknown) => unknown, erro?: (e: unknown) => unknown) => executar().then(ok, erro);
  o.catch = (erro: (e: unknown) => unknown) => executar().catch(erro);
  return o;
}
mock.module('npm:@supabase/supabase-js@2', () => ({
  createClient: () => ({
    from: (tabela: string) => consulta(tabela),
    rpc: async () => ({ data: { permitido: true, pro: true }, error: null }),
    auth: { getUser: async () => ({ data: { user: null } }) },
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

const base = await import('./base.ts?pacote-f');
const clone = await import('./clone.ts?pacote-f');
const logs = await import('./logs.ts?pacote-f');
const indice = await import('./index.ts?pacote-f');

describe('item 53: saneamento do clone por lista branca', () => {
  const sanear = (clone as Record<string, unknown>).sanearClone as (h: string) => string;
  it('exporta o saneador e mantém página legítima', () => {
    expect(typeof sanear).toBe('function');
    const html = '<!DOCTYPE html><html lang="pt-BR"><head><title>Padaria</title><style>.hero{color:red}</style></head>'
      + '<body><section class="hero" style="background:#fff"><h1>Pão quente</h1><p>Texto <strong>bom</strong></p>'
      + '<img src="{{IMG_1}}" alt="Foto" width="800"><a href="{{WHATSAPP}}" class="btn">Pedir</a>'
      + '<a href="https://exemplo.com.br/x">Site</a><a href="#precos">Preços</a></section></body></html>';
    const saida = sanear(html);
    expect(saida.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(sanear('<!DoCtYpE html><html><body><p>oi</p></body></html>').startsWith('<!DOCTYPE html>')).toBe(true);
    expect(saida).toContain('<h1>Pão quente</h1>');
    expect(saida).toContain('src="{{IMG_1}}"');
    expect(saida).toContain('href="{{WHATSAPP}}"');
    expect(saida).toContain('href="https://exemplo.com.br/x"');
    expect(saida).toContain('.hero{color:red}');
  });
  it('remove svg, math e conteúdo executável dentro deles', () => {
    const saida = sanear('<body><svg><animate onbegin="alert(1)"/><a xlink:href="javascript:alert(1)"><text>x</text></a></svg>'
      + '<math><annotation-xml encoding="text/html"><script>alert(1)</script></annotation-xml></math><p>ok</p></body>');
    expect(saida).not.toContain('<svg');
    expect(saida).not.toContain('<math');
    expect(saida).not.toContain('alert');
    expect(saida).toContain('<p>ok</p>');
  });
  it('atributo sem aspas executável não escapa', () => {
    const saida = sanear('<body><img src={{IMG_1}} onerror=alert(1)><a href=javascript:alert(1)>x</a>'
      + '<div onclick=alert(1) class=hero>y</div><a href = javascript:alert(2)>z</a></body>');
    expect(saida).not.toContain('onerror');
    expect(saida).not.toContain('onclick');
    expect(saida).not.toContain('javascript:');
    expect(saida).toContain('src="{{IMG_1}}"');
    expect(saida).toContain('class="hero"');
  });
  it('entidade e controle não disfarçam javascript: nem data:', () => {
    const saida = sanear('<body><a href="&#106;avascript:alert(1)">a</a><a href="java\tscript:alert(1)">b</a>'
      + '<a href="data:text/html,<script>alert(1)</script>">c</a><img src="data:image/svg+xml,<svg onload=alert(1)>"></body>');
    expect(saida).not.toContain('javascript');
    expect(saida).not.toContain('data:text');
    expect(saida).not.toContain('<svg');
    expect(saida).not.toContain('alert');
  });
  it('script, iframe, form, base, meta refresh e style com url/import saem', () => {
    const saida = sanear('<head><base href="https://mau.exemplo/"><meta http-equiv="refresh" content="0;url=https://mau.exemplo">'
      + '<style>@import "https://mau.exemplo/x.css";.a{background:url(javascript:alert(1))}</style></head>'
      + '<body><script>alert(1)</script><iframe src="https://mau.exemplo"></iframe>'
      + '<form action="https://mau.exemplo"><input name="x"><button formaction="javascript:alert(1)">Enviar</button></form>'
      + '<p style="background:url(https://mau.exemplo/x)">oi</p></body>');
    expect(saida).not.toContain('<script');
    expect(saida).not.toContain('<iframe');
    expect(saida).not.toContain('<form');
    expect(saida).not.toContain('<base');
    expect(saida).not.toContain('refresh');
    expect(saida).not.toContain('@import');
    expect(saida).not.toContain('mau.exemplo');
    expect(saida).not.toContain('alert');
    expect(saida).toContain('oi');
  });
});

describe('item 60: segredo do cron, chave ausente, progresso alheio e CORS', () => {
  it('segredo comparado sem vazar por tamanho nem aceitar vazio', () => {
    const confere = (base as Record<string, unknown>).segredoConfere as (a: string, b: string) => boolean;
    expect(typeof confere).toBe('function');
    expect(confere('segredo-cron-teste', 'segredo-cron-teste')).toBe(true);
    expect(confere('segredo-cron-testf', 'segredo-cron-teste')).toBe(false);
    expect(confere('curto', 'segredo-cron-teste')).toBe(false);
    expect(confere('', '')).toBe(false);
    expect(confere('x', '')).toBe(false);
  });
  it('cron com segredo certo entra no caminho do cron; errado cai na sessão', async () => {
    const atender = (indice as Record<string, unknown>).atender as (r: Request) => Promise<Response>;
    const certo = await atender(new Request('https://x/f', { method: 'POST', headers: { 'x-drive-cron': 'segredo-cron-teste', 'content-type': 'application/json' }, body: JSON.stringify({ acao: 'outra' }) }));
    expect(certo.status).toBe(400);
    const errado = await atender(new Request('https://x/f', { method: 'POST', headers: { 'x-drive-cron': 'errado', 'content-type': 'application/json' }, body: JSON.stringify({ acao: 'carrossel-manha', uid: 'u', id: 1 }) }));
    expect(errado.status).toBe(401);
  });
  it('chave ausente é nomeada para falhar rápido', () => {
    const faltando = (base as Record<string, unknown>).chavesFaltando as (g: (k: string) => string) => string[];
    expect(typeof faltando).toBe('function');
    expect(faltando(() => '')).toEqual(['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'GEMINI_API_KEY']);
    expect(faltando((k) => (k === 'GEMINI_API_KEY' ? '' : 'x'))).toEqual(['GEMINI_API_KEY']);
    expect(faltando(() => 'x')).toEqual([]);
  });
  it('segredo do cron ausente deixa aviso nomeando a chave', async () => {
    const deno = (globalThis as unknown as { Deno: { env: { get: (k: string) => string } } }).Deno;
    const getOriginal = deno.env.get;
    const linhas: string[] = [];
    const erroOriginal = console.error;
    deno.env.get = (k: string) => (k === 'CARROSSEL_MANHA_SEGREDO' ? '' : getOriginal(k));
    console.error = (...a: unknown[]) => { linhas.push(a.join(' ')); };
    try { await import('./base.ts?sem-segredo-cron'); } finally {
      deno.env.get = getOriginal;
      console.error = erroOriginal;
    }
    const aviso = linhas.map((l) => { try { return JSON.parse(l); } catch { return null; } })
      .find((e) => e?.evento === 'config_ausente' && e?.chave === 'CARROSSEL_MANHA_SEGREDO');
    expect(aviso).toBeTruthy();
  });
  it('progresso com UUID de outra pessoa não sobrescreve', async () => {
    reiniciar();
    const id = '123e4567-e89b-12d3-a456-426614174000';
    estado.progresso = { id, user_id: 'uid-dona', etapa: 'escrevendo' };
    await logs.registrarProgressoLP('uid-outra', id, 'pronto');
    expect(estado.progresso).toEqual({ id, user_id: 'uid-dona', etapa: 'escrevendo' });
    await logs.registrarProgressoLP('uid-outra', id, 'erro', 'falhou');
    expect(estado.progresso.etapa).toBe('escrevendo');
    // A dona continua gravando normalmente.
    await logs.registrarProgressoLP('uid-dona', id, 'pronto');
    expect(estado.progresso.etapa).toBe('pronto');
  });
  it('CORS só devolve origem real do app, da landing e do servidor local', async () => {
    const atender = (indice as Record<string, unknown>).atender as (r: Request) => Promise<Response>;
    const ok = await atender(new Request('https://x/f', { method: 'OPTIONS', headers: { Origin: 'https://pedrovetressss.github.io' } }));
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://pedrovetressss.github.io');
    const local = await atender(new Request('https://x/f', { method: 'OPTIONS', headers: { Origin: 'http://127.0.0.1:4174' } }));
    expect(local.headers.get('access-control-allow-origin')).toBe('http://127.0.0.1:4174');
    const mau = await atender(new Request('https://x/f', { method: 'OPTIONS', headers: { Origin: 'https://mau.exemplo' } }));
    expect(mau.headers.get('access-control-allow-origin')).toBeNull();
    const semOrigem = await atender(new Request('https://x/f', { method: 'GET' }));
    expect(semOrigem.status).toBe(405);
    expect(semOrigem.headers.get('access-control-allow-origin')).toBeNull();
  });
});

describe('item 51: log de falha com rastro e ação certa', () => {
  it('erro fora da LP não é registrado como lp_erro', () => {
    const logErro = (logs as Record<string, unknown>).logErro as (a: string, f: string, c: Record<string, unknown>) => void;
    expect(typeof logErro).toBe('function');
    const linhas: string[] = [];
    const original = console.error;
    console.error = (...a: unknown[]) => { linhas.push(a.join(' ')); };
    try { logErro('chat', 'chat_salvar', { user_id: 'u1', erro: 'banco caiu' }); } finally { console.error = original; }
    const evento = JSON.parse(linhas[0]);
    expect(evento.evento).toBe('erro');
    expect(evento.acao).toBe('chat');
    expect(evento.fase).toBe('chat_salvar');
  });
  it('registro de chamada que falha deixa rastro com o tipo', async () => {
    reiniciar();
    estado.falharRegistro = true;
    const linhas: string[] = [];
    const original = console.error;
    console.error = (...a: unknown[]) => { linhas.push(a.join(' ')); };
    try {
      const g = { valor: { ok: true }, modelo: 'm', tentativas: [], ms: 1, uso: {}, custoUsd: 0 } as never;
      expect(await logs.registrar('u1', 'posts', g)).toBeNull();
    } finally { console.error = original; }
    expect(linhas.length).toBeGreaterThan(0);
    const evento = JSON.parse(linhas[0]);
    expect(evento.evento).toBe('registro_falhou');
    expect(evento.acao).toBe('posts');
  });
  it('prompt/resposta que falha deixa rastro', async () => {
    reiniciar();
    estado.falharPrompt = true;
    const linhas: string[] = [];
    const original = console.error;
    console.error = (...a: unknown[]) => { linhas.push(a.join(' ')); };
    try {
      await logs.registrarPromptResposta(42, { user_id: 'u1', promptTexto: 'p', promptSistemaChars: 1, promptUsuarioChars: 1 });
    } finally { console.error = original; }
    expect(linhas.length).toBeGreaterThan(0);
    expect(JSON.parse(linhas[0]).evento).toBe('registro_falhou');
  });
});

describe('item 58: lista de deploy confere com imports e leituras', () => {
  it('scripts/deploy-drive-on.txt é exatamente o que index.ts alcança', () => {
    const aqui = import.meta.dir;
    const lista = readFileSync(join(aqui, '../../../scripts/deploy-drive-on.txt'), 'utf8')
      .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    const alcancados = new Set<string>();
    const fila = ['index.ts'];
    while (fila.length) {
      const arquivo = fila.pop() as string;
      if (alcancados.has(arquivo)) continue;
      alcancados.add(arquivo);
      const fonte = readFileSync(join(aqui, arquivo), 'utf8');
      for (const m of fonte.matchAll(/from\s+'\.\/([^']+)'/g)) fila.push(m[1]);
      // Import dinâmico por estilo (formatos da LP, item 65).
      for (const m of fonte.matchAll(/import\('\.\/([^']+)'\)/g)) fila.push(m[1]);
      for (const m of fonte.matchAll(/texto\('([^']+)'\)/g)) alcancados.add(m[1]);
      // Receitas da LP: valores do mapa RECEITAS_LP em lp.ts.
      const receitas = fonte.match(/RECEITAS_LP[^=]*=\s*\{([\s\S]*?)\};/);
      if (receitas) for (const m of receitas[1].matchAll(/'([^']+\.md)'/g)) alcancados.add(m[1]);
    }
    expect([...alcancados].sort()).toEqual([...lista].sort());
    for (const arquivo of lista) expect(existsSync(join(aqui, arquivo))).toBe(true);
  });
});
