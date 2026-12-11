// Fase 3 (itens 9 e 10): estrutura livre da LP — higienizador de CSS,
// validador da saída e ordem dos modelos só para LP. O index.ts é a função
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

const { higienizarCssLP, validarLP, injetarHeroPro, MODELOS, ORDEM_ANON, ACOES_ANONIMO, usuarioAnonimo } = await import('./index.ts');

const corpoValido = `<header class="topo"><span>Padaria Pão Dourado</span><a class="btn" href="{{WHATSAPP}}">Chamar</a></header>
<section><div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"></div><h1>Pão fresco todo dia</h1></section>
<footer>Padaria Pão Dourado · São Paulo</footer>`;

const saidaValida = (trocar: Record<string, unknown> = {}) => JSON.stringify({
  titulo: 'Padaria Pão Dourado',
  descricao: 'Pão fresco todo dia em São Paulo.',
  cores: { principal: '#7c2d12', destaque: '#f59e0b', fundo: 'claro' },
  imagens: [{ id: 1, busca: 'pão fresco padaria', alt: 'Pães frescos', foto_usuario: -1 }],
  corpo: corpoValido,
  css: '.hero-foto img{border-radius:var(--r)}',
  ...trocar,
});

const optsWhats = { link: 'https://wa.me/5511999999999', contato: '', fotosUsuario: 0 };
const optsSemContato = { link: '', contato: '', fotosUsuario: 0 };

describe('higienizador de CSS da IA', () => {
  it('tira @import', () => {
    expect(higienizarCssLP(`@import url('https://malicioso.exemplo/f.css');.a{color:var(--p)}`)).toBe('.a{color:var(--p)}');
  });

  it('tira url(...)', () => {
    expect(higienizarCssLP('.a{background:url(https://malicioso.exemplo/x.png)}')).toBe('.a{background:}');
  });

  it('tira javascript:, expression( e behavior:', () => {
    const limpo = higienizarCssLP('.a{background:javascript:alert(1);width:expression(1);behavior:url(x.htc)}');
    expect(limpo).not.toMatch(/javascript:|expression\(|behavior:/i);
  });

  it('tira a sequência </style> e a tag <style>', () => {
    expect(higienizarCssLP('.a{color:red}</style><style>.b{color:blue}')).toBe('.a{color:red}.b{color:blue}');
  });

  it('CSS limpo passa igual', () => {
    const css = '.hero{padding:20px;background:var(--f);color:var(--t)}';
    expect(higienizarCssLP(css)).toBe(css);
  });

  it('decodifica escapes CSS antes de remover: u\\72l(...) some', () => {
    // `\72` é 'r': sem decodificar, o replace de url( não veria nada e o
    // navegador carregaria a imagem externa ao interpretar o escape.
    expect(higienizarCssLP('.a{background:u\\72l(https://malicioso.exemplo/x.png)}')).toBe('.a{background:}');
  });

  it('decodifica escapes CSS antes de remover: @imp\\6frt some', () => {
    // `\6f` é 'o': vira @import literal e cai na remoção de @import.
    expect(higienizarCssLP(`@imp\\6frt url('https://malicioso.exemplo/f.css');.a{color:var(--p)}`)).toBe('.a{color:var(--p)}');
  });

  it('decodifica escapes em javascript: e em </style>', () => {
    expect(higienizarCssLP('.a{background:java\\73cript:alert(1)}')).not.toMatch(/javascript:/i);
    expect(higienizarCssLP('.a{color:red}<\\2fstyle>')).toBe('.a{color:red}');
  });

  it('escapes legítimos viram o caractere literal e o resto sobrevive', () => {
    // Comportamento documentado: a decodificação acontece em todo o CSS,
    // antes das remoções — `\201C` vira a aspa curva literal “. Isso é
    // seguro aqui porque “ (U+201C) não é delimitador de string em CSS;
    // um escape de aspa ASCII (`\22` ou `\27`) dentro de `content:` não
    // é legítimo: ele fecharia a string ao ser decodificado. Detalhe da
    // regra do CSS: o espaço logo depois do escape hexadecimal é consumido
    // junto com ele, igual ao navegador (`\201C Olá` vira `“Olá`).
    expect(higienizarCssLP('.a::before{content:"\\201C Olá \\201D"}')).toBe('.a::before{content:"“Olá ”"}');
    expect(higienizarCssLP('.a{content:"\\201C"} .b{color:var(--t)}')).toBe('.a{content:"“"} .b{color:var(--t)}');
  });

  it('corta no teto de 20000 caracteres', () => {
    expect(higienizarCssLP('a'.repeat(25000))).toHaveLength(20000);
  });
});

describe('validarLP', () => {
  it('aceita uma saída válida com WhatsApp', () => {
    const d = validarLP(saidaValida(), optsWhats) as { titulo: string; css: string };
    expect(d.titulo).toBe('Padaria Pão Dourado');
    expect(d.css).toBe('.hero-foto img{border-radius:var(--r)}');
  });

  it('aceita uma saída válida sem contato e sem css', () => {
    const semCss = JSON.parse(saidaValida()) as Record<string, unknown>;
    delete semCss.css;
    const semContato = (semCss.corpo as string).replace(' href="{{WHATSAPP}}"', ' href="#contato"').replace('>Chamar<', '>Ver cardápio<');
    const d = validarLP(JSON.stringify({ ...semCss, corpo: semContato }), optsSemContato) as { css?: string };
    expect(d.css).toBeUndefined();
  });

  it('recusa sem </footer>', () => {
    expect(() => validarLP(saidaValida({ corpo: corpoValido.replace('</footer>', '') }), optsWhats)).toThrow('corpo incompleto');
  });

  it('recusa sem <h1', () => {
    expect(() => validarLP(saidaValida({ corpo: corpoValido.replace('<h1>', '<h2>').replace('</h1>', '</h2>') }), optsWhats)).toThrow('sem título principal');
  });

  it('recusa sem {{IMG_}} no corpo', () => {
    expect(() => validarLP(saidaValida({ corpo: corpoValido.replace('{{IMG_1}}', 'foto.jpg') }), optsWhats)).toThrow('sem imagem no corpo');
  });

  it('recusa sem a classe hero-foto', () => {
    expect(() => validarLP(saidaValida({ corpo: corpoValido.replace('hero-foto', 'foto-topo') }), optsWhats)).toThrow('sem hero-foto');
  });

  it('aceita header topo com aspas simples e atributos em outra ordem', () => {
    const corpo = corpoValido.replace('<header class="topo">', `<header id="topo-site" class='topo cont'>`);
    expect(() => validarLP(saidaValida({ corpo }), optsWhats)).not.toThrow();
  });

  it('recusa sem header com a classe topo', () => {
    const semTopo = corpoValido.replace('<header class="topo">', '<header class="cabecalho">');
    expect(() => validarLP(saidaValida({ corpo: semTopo }), optsWhats)).toThrow('sem cabeçalho topo');
    const semHeader = corpoValido.replace(/<header[^>]*>/, '').replace('</header>', '');
    expect(() => validarLP(saidaValida({ corpo: semHeader }), optsWhats)).toThrow('sem cabeçalho topo');
  });

  it('recusa com dois <h1>', () => {
    const doisH1 = corpoValido.replace('</h1>', '</h1><h1>Outro título</h1>');
    expect(() => validarLP(saidaValida({ corpo: doisH1 }), optsWhats)).toThrow('mais de um título principal');
  });

  it('recusa hero-foto vazio com a imagem em outra seção', () => {
    const foraDoHero = corpoValido.replace(
      '<div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"></div>',
      '<div class="hero-foto"></div><p><img src="{{IMG_1}}" alt="Pães frescos"></p>',
    );
    expect(() => validarLP(saidaValida({ corpo: foraDoHero }), optsWhats)).toThrow('hero-foto sem a primeira imagem');
  });

  it('recusa hero-foto com {{IMG_2}} em vez de {{IMG_1}}', () => {
    const imgErrada = corpoValido.replace('{{IMG_1}}', '{{IMG_2}}');
    expect(() => validarLP(saidaValida({ corpo: imgErrada }), optsWhats)).toThrow('hero-foto sem a primeira imagem');
  });

  it('aceita hero-foto com <div> aninhado depois da imagem', () => {
    const aninhado = corpoValido.replace(
      '<div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"></div>',
      '<div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"><div class="flutua">Fresco todo dia</div></div>',
    );
    expect(() => validarLP(saidaValida({ corpo: aninhado }), optsWhats)).not.toThrow();
  });

  it('recusa classe com hífen: topo-extra e meu-topo não são topo', () => {
    for (const classe of ['topo-extra', 'meu-topo']) {
      const corpo = corpoValido.replace('<header class="topo">', `<header class="${classe}">`);
      expect(() => validarLP(saidaValida({ corpo }), optsWhats)).toThrow('sem cabeçalho topo');
    }
  });

  it('recusa classe com hífen: hero-foto-extra e x-hero-foto não são hero-foto', () => {
    for (const classe of ['hero-foto-extra', 'x-hero-foto']) {
      const corpo = corpoValido.replace('hero-foto', classe);
      expect(() => validarLP(saidaValida({ corpo }), optsWhats)).toThrow('sem hero-foto');
    }
  });

  it('aceita topo exato sozinho ou com outras classes', () => {
    for (const classe of ['topo', 'topo cont', 'cont topo']) {
      const corpo = corpoValido.replace('<header class="topo">', `<header class="${classe}">`);
      expect(() => validarLP(saidaValida({ corpo }), optsWhats)).not.toThrow();
    }
  });

  it('ignora comentários: h1 só em comentário falha', () => {
    const corpo = corpoValido.replace('<h1>Pão fresco todo dia</h1>', '<!-- <h1>Pão fresco todo dia</h1> -->');
    expect(() => validarLP(saidaValida({ corpo }), optsWhats)).toThrow('sem título principal');
  });

  it('ignora comentários: segundo h1 em comentário passa', () => {
    const corpo = corpoValido.replace('</h1>', '</h1><!-- <h1>Outro título</h1> -->');
    expect(() => validarLP(saidaValida({ corpo }), optsWhats)).not.toThrow();
  });

  it('ignora comentários: header topo só em comentário falha', () => {
    const corpo = corpoValido.replace(/<header class="topo">[\s\S]*?<\/header>/, '<!-- <header class="topo"><span>Padaria Pão Dourado</span></header> -->');
    expect(() => validarLP(saidaValida({ corpo }), optsWhats)).toThrow('sem cabeçalho topo');
  });

  it('ignora comentários: hero-foto só em comentário falha', () => {
    const corpo = corpoValido.replace(
      '<div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"></div>',
      '<!-- <div class="hero-foto"><img src="{{IMG_1}}" alt="Pães frescos"></div> -->',
    ).replace('</h1>', '</h1><p><img src="{{IMG_2}}" alt="Outro"></p>');
    expect(() => validarLP(saidaValida({ corpo }), optsWhats)).toThrow('sem hero-foto');
  });

  it('aceita hero-foto com classe composta e aspas simples', () => {
    const corpo = corpoValido.replace('<div class="hero-foto">', `<div class='hero-foto cont'>`);
    expect(() => validarLP(saidaValida({ corpo }), optsWhats)).not.toThrow();
  });

  it('recusa sem o contato do briefing', () => {
    expect(() => validarLP(saidaValida({ corpo: corpoValido.replace('{{WHATSAPP}}', '#') }), optsWhats)).toThrow('sem botão de WhatsApp');
    const corpoEmail = corpoValido.replace('{{WHATSAPP}}', 'mailto:contato@exemplo.com');
    expect(() => validarLP(saidaValida({ corpo: corpoEmail }), { link: '', contato: 'contato@exemplo.com', fotosUsuario: 0 })).not.toThrow();
    expect(() => validarLP(saidaValida({ corpo: corpoValido.replace('{{WHATSAPP}}', '#') }), { link: '', contato: 'contato@exemplo.com', fotosUsuario: 0 })).toThrow('sem contato do briefing');
  });

  it('recusa sem imagens e com foto_usuario inválido', () => {
    expect(() => validarLP(saidaValida({ imagens: [] }), optsWhats)).toThrow('sem imagens');
    expect(() => validarLP(saidaValida({ imagens: [{ id: 1, busca: 'pão', alt: 'Pão', foto_usuario: 2 }] }), { ...optsWhats, fotosUsuario: 2 })).toThrow('foto_usuario');
    expect(() => validarLP(saidaValida({ imagens: [{ id: 1, busca: 'pão', alt: 'Pão', foto_usuario: -2 }] }), optsWhats)).toThrow('foto_usuario');
  });

  it('recusa JSON inválido e campos ausentes', () => {
    expect(() => validarLP('não é json', optsWhats)).toThrow();
    expect(() => validarLP(saidaValida({ titulo: '' }), optsWhats)).toThrow('sem título');
    expect(() => validarLP(saidaValida({ cores: { principal: '#000000' } }), optsWhats)).toThrow('sem cores');
  });
});

describe('injeções Pro no hero-foto', () => {
  // Mesmo corpo válido, mas com o hero de classe composta, aspas simples
  // e um <div> aninhado antes da imagem — o que o validador aceita, a
  // injeção Pro tem que consumir.
  const corpoPro = `<header class="topo"><span>Padaria Pão Dourado</span><a class="btn" href="{{WHATSAPP}}">Chamar</a></header>
<section><div class='hero-foto cont'><div class="selo">Novo</div><img src="{{IMG_1}}" alt="Pães frescos"></div><h1>Pão fresco todo dia</h1></section>
<footer>Padaria Pão Dourado · São Paulo</footer>`;

  it('follow-mouse troca img por vídeo com div aninhado antes da img', () => {
    const html = injetarHeroPro(corpoPro, { videoTag: '<video data-mouse muted playsinline><source src="data:video/mp4;base64,AAA" type="video/mp4"></video>' });
    expect(html).toContain('<video data-mouse');
    expect(html).not.toContain('<img src="{{IMG_1}}"');
    expect(html).toContain('<div class="selo">Novo</div>');
  });

  it('xray injeta base e revelada, nesta ordem, antes da imagem original', () => {
    const html = injetarHeroPro(corpoPro, { xrayBase: 'data:image/png;base64,BASE', xrayRevelacao: 'data:image/png;base64,REV' });
    expect(html).toContain('lp-xray-revelada');
    expect(html).toContain('lp-xray-base');
    expect(html.indexOf('lp-xray-revelada')).toBeLessThan(html.indexOf('lp-xray-base'));
    expect(html.indexOf('lp-xray-base')).toBeLessThan(html.indexOf('{{IMG_1}}'));
  });

  it('parallax injeta as três camadas dentro do hero', () => {
    const camadas = ['fundo', 'meio', 'frente'].map((s, i) => `<img src="data:image/png;base64,${s}" alt="" aria-hidden="true" class="lp-camada lp-camada-${i + 1}">`).join('');
    const html = injetarHeroPro(corpoPro, { camadasParallax: camadas });
    expect(html).toContain('<div class="lp-parallax">');
    expect(html).toContain('lp-camada-1');
    expect(html).toContain('lp-camada-2');
    expect(html).toContain('lp-camada-3');
  });

  it('sem hero-foto, devolve o html como veio', () => {
    const semHero = corpoPro.replace(/<div class='hero-foto cont'>[\s\S]*?<\/div>/, '');
    expect(injetarHeroPro(semHero, { videoTag: '<video></video>' })).toBe(semHero);
  });
});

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
