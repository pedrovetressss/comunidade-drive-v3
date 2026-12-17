// Formatos premium de LP: a IA escreve só os textos dos espaços
// [data-texto]; o HTML final nasce do formato aprovado embutido em
// formato-<estilo>.ts. Estes testes cobrem a parte pura (espaços, validação do
// JSON de textos e montagem), sem chamar IA nem banco.
import { describe, expect, it } from 'bun:test';
import { carregarFormato } from './formatos-lp.ts';
import {
  ESTILOS_FORMATO,
  avisoMidiaParcial,
  contarCandidatasUnicas,
  espacosFoto,
  espacosTexto,
  garantirFormato,
  instrucaoTextosFormato,
  montarFormatoLP,
  receitaTextual,
  schemaTextosFormato,
  semNumeroInventado,
  termoBuscaFoto,
  tipoDoFormato,
  validarTextosFormato,
} from './lp-formato.ts';

// Item 65: cada formato carrega sozinho; o teste carrega todos antes.
// Veltra, popcorn e sillage já estão aprovados e registrados no servidor,
// mas o HTML aprovado deles (formato-<estilo>.ts) vem de outra frente:
// enquanto ele não entra, o carregamento desses três falha aqui sem
// derrubar o resto — e passa a ser conferido sozinho quando entrar.
const formatosPendentes: string[] = [];
for (const estilo of ESTILOS_FORMATO) {
  try { await garantirFormato(estilo); } catch { formatosPendentes.push(estilo); }
}

const textosCompletos = (estilo: string) =>
  Object.fromEntries(espacosTexto(estilo).map((e) => [e.nome, `Texto de ${e.nome}`.slice(0, e.limite)]));

describe('formatos embutidos', () => {
  it('são os 9 aprovados: LP apple grátis + 6 Pro, cardápio preto giz grátis e perfil expert Pro', async () => {
    expect(ESTILOS_FORMATO).toEqual(['apple', 'xray', 'follow-mouse', 'parallax', 'cardapio', 'perfil-expert', 'veltra', 'popcorn', 'sillage']);
    // Só os três novos podem estar pendentes de HTML; formato antigo
    // que não carrega é regressão, não pendência.
    expect(formatosPendentes.every((e) => ['veltra', 'popcorn', 'sillage'].includes(e))).toBe(true);
    for (const estilo of ESTILOS_FORMATO) {
      if (formatosPendentes.includes(estilo)) continue;
      expect(await carregarFormato(estilo)).toContain('data-texto=');
    }
  });

  it('estilo novo no padrão de espaços: garantia opcional em par sem código por estilo', () => {
    // Sem o HTML dos novos, a prova é no apple (mesmo padrão de espaços
    // da LP): garantia fora do required e schema sem ela obrigatória.
    const schema = schemaTextosFormato('apple') as { required: string[] };
    expect(schema.required).not.toContain('garantia-valor');
    expect(schema.required).not.toContain('garantia-texto');
    expect(schema.required).toContain('hero-titulo');
  });

  it('espaços de texto: 45 no apple e 47 nos Pro (instagram-arroba é do servidor)', () => {
    expect(espacosTexto('apple')).toHaveLength(45);
    for (const estilo of ['xray', 'follow-mouse', 'parallax']) {
      expect(espacosTexto(estilo)).toHaveLength(47);
    }
    expect(espacosTexto('apple').map((e) => e.nome)).not.toContain('instagram-arroba');
    expect(espacosTexto('apple').map((e) => e.nome)).toContain('hero-titulo');
  });

  it('espaços de foto incluem a mídia do efeito de cada Pro', () => {
    expect(espacosFoto('apple')).toEqual(['hero', 'cozinha', 'quarto', 'sala']);
    expect(espacosFoto('xray')).toContain('hero-base');
    expect(espacosFoto('xray')).toContain('hero-revelada');
    expect(espacosFoto('parallax')).toEqual(
      expect.arrayContaining(['hero-fundo', 'hero-meio', 'hero-frente']),
    );
    expect(espacosFoto('follow-mouse')).toContain('final');
  });
});

describe('validarTextosFormato', () => {
  it('aceita o JSON completo e devolve os textos limpos', () => {
    const textos = validarTextosFormato(JSON.stringify(textosCompletos('apple')), 'apple');
    expect(textos['hero-titulo']).toBe('Texto de hero-titulo');
  });

  it('rejeita espaço faltando, vazio e título acima do limite, nomeando o campo', () => {
    const base = textosCompletos('xray');
    const semUm = { ...base };
    delete semUm['hero-titulo'];
    expect(() => validarTextosFormato(JSON.stringify(semUm), 'xray')).toThrow('hero-titulo');
    expect(() => validarTextosFormato(JSON.stringify({ ...base, marca: '  ' }), 'xray')).toThrow('marca');
    const limite = espacosTexto('xray').find((e) => e.nome === 'hero-titulo')!.limite;
    expect(() => validarTextosFormato(JSON.stringify({ ...base, 'hero-titulo': 'palavra '.repeat(30).trim() }), 'xray')).toThrow('hero-titulo');
    expect(limite).toBeGreaterThan(0);
    expect(() => validarTextosFormato('não é json', 'xray')).toThrow();
  });

  it('repara sem rejeitar: tira HTML e corta texto corrido longo em limite de palavra', () => {
    const base = textosCompletos('apple');
    const limite = espacosTexto('apple').find((e) => e.nome === 'hero-lead')!.limite;
    const longo = 'frase verdadeira sobre o trabalho '.repeat(30).trim();
    const textos = validarTextosFormato(JSON.stringify({ ...base, marca: '<b>Loja Boa</b>', 'hero-lead': longo }), 'apple');
    expect(textos.marca).toBe('Loja Boa');
    expect(textos['hero-lead'].length).toBeLessThanOrEqual(limite);
    expect(textos['hero-lead']).toEndWith('…');
    expect(textos['hero-lead']).not.toContain('trabalh…');
  });

  it('garantia é opcional em par: sem garantia no briefing, os dois espaços saem; um só rejeita', () => {
    const base = textosCompletos('apple');
    const semGarantia = { ...base };
    delete semGarantia['garantia-valor'];
    delete semGarantia['garantia-texto'];
    const textos = validarTextosFormato(JSON.stringify(semGarantia), 'apple');
    expect(textos['garantia-valor']).toBeUndefined();
    expect(textos['garantia-texto']).toBeUndefined();
    const soValor = { ...base };
    delete soValor['garantia-texto'];
    expect(() => validarTextosFormato(JSON.stringify(soValor), 'apple')).toThrow('garantia-texto');
  });
});

describe('montarFormatoLP', () => {
  const montar = (extra: Record<string, unknown> = {}) => montarFormatoLP('apple', {
    textos: textosCompletos('apple'),
    whatsapp: 'https://wa.me/5562999991234?text=Ol%C3%A1',
    instagram: 'https://www.instagram.com/minhaloja/',
    instagramArroba: '@minhaloja',
    corUsuario: '#123456',
    corUsuarioClara: '#abcdef',
    fotos: { hero: 'imagens/foto-hero.jpg', cozinha: 'imagens/foto-cozinha.jpg', quarto: 'imagens/foto-quarto.jpg', sala: 'imagens/foto-sala.jpg' },
    titulo: 'Minha Loja',
    descricao: 'Descrição da loja',
    ...extra,
  });

  it('preenche textos, links, cores, fotos, título e descrição', () => {
    const html = montar();
    expect(html).toContain('Texto de hero-titulo');
    expect(html).toContain('href="https://wa.me/5562999991234?text=Ol%C3%A1"');
    expect(html).toContain('href="https://www.instagram.com/minhaloja/"');
    expect(html).toContain('@minhaloja');
    expect(html).toContain('--cor-usuario:#123456');
    expect(html).toContain('--cor-usuario-clara:#abcdef');
    expect(html).toContain('src="imagens/foto-hero.jpg"');
    expect(html).toContain('.foto-heroi,.foto-tile{width:min(1024px,calc(100% - 44px))');
    expect(html).toContain('border-radius:28px');
    expect(html).toContain('.foto-tile[data-foto="quarto"]{width:min(620px,calc(100% - 44px));aspect-ratio:3/4');
    expect(html).toContain('<title>Minha Loja</title>');
    expect(html).toContain('content="Descrição da loja"');
  });

  it('não sobra nada do exemplo de teste do formato aprovado', () => {
    const html = montar();
    for (const resto of ['fotos-teste', 'midia-teste', 'exemplo.teste', '5511999999999', 'Móveis Planejados', '{{WHATSAPP}}']) {
      expect(html).not.toContain(resto);
    }
  });

  it('WhatsApp configurado igual ao número do exemplo não é resto do exemplo', () => {
    const html = montar({ whatsapp: 'https://wa.me/5511999999999?text=Ol%C3%A1' });
    expect(html).toContain('href="https://wa.me/5511999999999?text=Ol%C3%A1"');
  });

  it('sem WhatsApp e sem Instagram, os botões sem destino saem da página', () => {
    const html = montar({ whatsapp: '', instagram: '', instagramArroba: '' });
    expect(html).not.toContain('wa.me');
    expect(html).not.toContain('instagram.com');
    expect(html).not.toContain('data-config');
  });

  it('texto da IA entra escapado, sem injetar HTML', () => {
    const textos = { ...textosCompletos('apple'), marca: 'Loja & Cia <script>' };
    const html = montar({ textos });
    expect(html).toContain('Loja &amp; Cia &lt;script&gt;');
    expect(html).not.toContain('<script>alert');
  });

  it('follow-mouse sem vídeo degrada para foto estática no herói', () => {
    const html = montarFormatoLP('follow-mouse', {
      textos: textosCompletos('follow-mouse'),
      whatsapp: '', instagram: '', instagramArroba: '',
      corUsuario: '', corUsuarioClara: '',
      fotos: { hero: 'imagens/foto-hero.jpg', cozinha: 'imagens/a.jpg', quarto: 'imagens/b.jpg', sala: 'imagens/c.jpg', final: 'imagens/d.jpg' },
      titulo: 'Loja', descricao: 'Desc',
    });
    expect(html).not.toContain('midia-teste');
    expect(html).toContain('src="imagens/foto-hero.jpg"');
  });

  it('follow-mouse com vídeo do usuário usa o vídeo e o poster enviados', () => {
    const html = montarFormatoLP('follow-mouse', {
      textos: textosCompletos('follow-mouse'),
      whatsapp: '', instagram: '', instagramArroba: '',
      corUsuario: '', corUsuarioClara: '',
      fotos: { cozinha: 'imagens/a.jpg', quarto: 'imagens/b.jpg', sala: 'imagens/c.jpg', final: 'imagens/d.jpg' },
      video: 'data:video/mp4;base64,AAAA',
      poster: 'data:image/jpeg;base64,BBBB',
      titulo: 'Loja', descricao: 'Desc',
    });
    expect(html).toContain('src="data:video/mp4;base64,AAAA"');
    expect(html).toContain('poster="data:image/jpeg;base64,BBBB"');
  });

  it('nos 4 formatos não sobra rodapé de teste, prazo fixo nem garantia do exemplo', () => {
    for (const estilo of ['apple', 'xray', 'follow-mouse', 'parallax']) {
      const textos = { ...textosCompletos(estilo), 'garantia-valor': '7 anos', 'garantia-texto': 'de garantia escrita no contrato.' };
      const html = montarFormatoLP(estilo, {
        textos,
        whatsapp: 'https://wa.me/5562999991234', instagram: 'https://www.instagram.com/minhaloja/', instagramArroba: '@minhaloja',
        corUsuario: '', corUsuarioClara: '',
        fotos: { hero: 'imagens/hero.jpg', cozinha: 'imagens/a.jpg', quarto: 'imagens/b.jpg', sala: 'imagens/c.jpg', final: 'imagens/d.jpg', 'hero-base': 'imagens/base.jpg', 'hero-revelada': 'imagens/rev.jpg', 'hero-fundo': 'imagens/f.jpg', 'hero-meio': 'imagens/m.jpg', 'hero-frente': 'imagens/fr.jpg' },
        video: 'data:video/mp4;base64,AAAA', poster: 'imagens/poster.jpg',
        titulo: 'Minha Loja', descricao: 'Descrição da loja',
      });
      expect(html).not.toContain('Exemplo de teste');
      expect(html).not.toContain('Orçamento em 2 horas');
      expect(html).toContain('Pedir orçamento');
      expect(html).toContain('data-texto="garantia-valor">7 anos<');
      expect(html).not.toContain('5 <em>anos</em>');
    }
  });

  it('sem garantia nos textos, a seção de garantia sai inteira em vez de inventar prazo', () => {
    const textos = textosCompletos('apple');
    delete textos['garantia-valor'];
    delete textos['garantia-texto'];
    const html = montar({ textos });
    expect(html).not.toContain('class="garantia"');
    expect(html).not.toContain('5 <em>anos</em>');
  });

  it('texto com $& e $\' entra literal, sem quebrar a substituição', () => {
    const textos = { ...textosCompletos('apple'), marca: 'Loja $& Filhos', 'hero-titulo': "Preço $' fechado" };
    const html = montar({ textos, titulo: 'Loja $& Filhos', descricao: "Descrição $' da loja" });
    expect(html).toContain('<title>Loja $&amp; Filhos</title>');
    expect(html).toContain('content="Descrição $\' da loja"');
    expect(html).toContain('Loja $&amp; Filhos');
    expect(html).toContain("Preço $' fechado");
    expect(html).toContain('alt="Preço $\' fechado"');
  });

  it('sem contato não sobra barra fixa vazia nem separador solto no rodapé', () => {
    const html = montar({ whatsapp: '', instagram: '', instagramArroba: '' });
    expect(html).not.toContain('class="barra-fixa"');
    expect(html).not.toContain('<br> ·');
    expect(html).not.toContain('· </p>');
    const soZap = montar({ instagram: '', instagramArroba: '' });
    expect(soZap).toContain('class="barra-fixa"');
    expect(soZap).not.toContain('<br> ·');
    expect(soZap).not.toContain('· </p>');
  });

  it('alt da mídia do efeito e aria do Instagram usam o conteúdo real, não o exemplo', () => {
    const textos = { ...textosCompletos('xray'), 'hero-titulo': 'Cozinha da Ana' };
    const html = montarFormatoLP('xray', {
      textos,
      whatsapp: '', instagram: 'https://www.instagram.com/ana/', instagramArroba: '@ana',
      corUsuario: '', corUsuarioClara: '',
      fotos: { cozinha: 'imagens/a.jpg', quarto: 'imagens/b.jpg', sala: 'imagens/c.jpg', final: 'imagens/d.jpg', 'hero-base': 'imagens/base.jpg', 'hero-revelada': 'imagens/rev.jpg' },
      titulo: 'Ana', descricao: 'Desc',
    });
    expect(html).toContain('alt="Cozinha da Ana"');
    expect(html).not.toContain('em tratamento escuro');
    expect(html).toContain('aria-label="Instagram @ana"');
  });

  it('follow-mouse sem vídeo: foto cobre o palco, sem dica de mouse nem barra de progresso', () => {
    const html = montarFormatoLP('follow-mouse', {
      textos: textosCompletos('follow-mouse'),
      whatsapp: '', instagram: '', instagramArroba: '',
      corUsuario: '', corUsuarioClara: '',
      fotos: { hero: 'imagens/foto-hero.jpg', cozinha: 'imagens/a.jpg', quarto: 'imagens/b.jpg', sala: 'imagens/c.jpg', final: 'imagens/d.jpg' },
      titulo: 'Loja', descricao: 'Desc',
    });
    expect(html).toContain('class="hero-foto-estatica"');
    expect(html).toContain('object-fit:cover');
    expect(html).not.toContain('data-fixo="efeito-dica"');
    expect(html).not.toContain('class="video-progresso"');
  });

  it('follow-mouse com vídeo mantém dica, progresso e aria-label do título real', () => {
    const textos = { ...textosCompletos('follow-mouse'), 'hero-titulo': 'Robô acenando' };
    const html = montarFormatoLP('follow-mouse', {
      textos,
      whatsapp: '', instagram: '', instagramArroba: '',
      corUsuario: '', corUsuarioClara: '',
      fotos: { cozinha: 'imagens/a.jpg', quarto: 'imagens/b.jpg', sala: 'imagens/c.jpg', final: 'imagens/d.jpg' },
      video: 'data:video/mp4;base64,AAAA', poster: 'imagens/poster.jpg',
      titulo: 'Loja', descricao: 'Desc',
    });
    expect(html).toContain('data-fixo="efeito-dica"');
    expect(html).toContain('class="video-progresso"');
    expect(html).toContain('aria-label="Robô acenando"');
    expect(html).not.toContain('Video da cozinha planejada');
  });
});

describe('instrução e schema da chamada só de textos', () => {
  it('schema exige os espaços daquele estilo, menos o par opcional da garantia', () => {
    const schema = schemaTextosFormato('parallax') as { required: string[] };
    expect(schema.required).toHaveLength(45);
    expect(schema.required).toContain('hero-lead');
    expect(schema.required).not.toContain('garantia-valor');
    expect(schema.required).not.toContain('garantia-texto');
  });

  it('instrução traz receita só do estilo, limites e proibição de inventar', () => {
    const texto = instrucaoTextosFormato('xray', 'RECEITA-XRAY', 'Briefing da loja');
    expect(texto).toContain('RECEITA-XRAY');
    expect(texto).toContain('Briefing da loja');
    expect(texto).toContain('hero-titulo');
    expect(texto.toLowerCase()).toContain('não invente');
    expect(texto).toContain('garantia-valor');
    expect(texto.toLowerCase()).toContain('omita');
  });

  it('receita longa de design vira só a parte textual e de tom; receita curta vai inteira', () => {
    const longa = [
      '---', 'name: Exemplo', 'description: Galeria calma, foto protagonista e título confiante mas quieto.', 'colors:', '  primary: "#0066cc"', '---', '',
      '## Overview', '', 'A página é uma galeria: pouco ruído, produto falando sozinho.', '',
      '## Colors', '', 'Azul de ação #0066cc em tudo que é clicável, hex atrás de hex.', '',
      '## Typography', '', '### Principles', '', '- Título confiante mas quieto; corpo calmo e legível.', '',
      '## Components', '', 'Botão pílula de 44px com padding exato.',
    ].join('\n').padEnd(6000, ' x');
    const textual = receitaTextual(longa);
    expect(textual).toContain('Galeria calma');
    expect(textual).toContain('produto falando sozinho');
    expect(textual).toContain('confiante mas quieto');
    expect(textual).not.toContain('## Colors');
    expect(textual).not.toContain('## Components');
    expect(textual.length).toBeLessThan(longa.length / 2);
    expect(receitaTextual('receita curta do estilo')).toBe('receita curta do estilo');
    const instrucao = instrucaoTextosFormato('apple', longa, 'Briefing');
    expect(instrucao).not.toContain('## Colors');
  });
});

describe('guarda contra número e prazo inventados', () => {
  it('prazo sem fato no briefing vira [preencha: prazo real]', () => {
    const briefing = 'Marcenaria em São Paulo. Móveis sob medida para cozinha, quarto e sala.';
    expect(semNumeroInventado('Entrega em 30 dias e orçamento em 2 horas.', briefing))
      .toBe('Entrega em [preencha: prazo real] e orçamento em [preencha: prazo real].');
    expect(semNumeroInventado('Pronto em 3 semanas ou 2 meses, garantia de 5 anos.', briefing))
      .not.toMatch(/\d+\s?(semanas|meses|anos)/);
    expect(semNumeroInventado('Orçamento em duas horas.', briefing)).toContain('[preencha: prazo real]');
  });

  it('prazo que está no briefing fica, do jeito que está', () => {
    const briefing = 'Entrega em 30 dias, garantia de 5 anos e orçamento em 2 horas pelo WhatsApp.';
    expect(semNumeroInventado('Entrega em 30 dias, com garantia de 5 anos.', briefing))
      .toBe('Entrega em 30 dias, com garantia de 5 anos.');
    expect(semNumeroInventado('Orçamento em duas horas.', briefing)).toBe('Orçamento em duas horas.');
    // Número certo com unidade errada continua inventado.
    expect(semNumeroInventado('Entrega em 30 semanas.', briefing)).toContain('[preencha: prazo real]');
    expect(semNumeroInventado('São 30 clientes felizes.', briefing)).toContain('[preencha: número real]');
  });

  it('prazo abreviado inventado também vira [preencha: prazo real]', () => {
    const briefing = 'Marcenaria em São Paulo. Móveis sob medida para cozinha, quarto e sala.';
    expect(semNumeroInventado('Resposta em 24h e entrega em 30d.', briefing))
      .toBe('Resposta em [preencha: prazo real] e entrega em [preencha: prazo real].');
    expect(semNumeroInventado('Em 48h fica pronto, em 30d também.', briefing))
      .toBe('Em [preencha: prazo real] fica pronto, em [preencha: prazo real] também.');
    expect(semNumeroInventado('Orçamento em 48hs e retorno em 15min.', briefing))
      .toBe('Orçamento em [preencha: prazo real] e retorno em [preencha: prazo real].');
    // 3D é dimensão, não prazo de 3 dias.
    expect(semNumeroInventado('Efeito 3D na página.', briefing)).toBe('Efeito 3D na página.');
  });

  it('prazo abreviado e por extenso são o mesmo fato, dos dois lados', () => {
    expect(semNumeroInventado('Resposta em 24 horas.', 'Resposta em 24h pelo WhatsApp.'))
      .toBe('Resposta em 24 horas.');
    expect(semNumeroInventado('Resposta em 24h.', 'Resposta em 24 horas pelo WhatsApp.'))
      .toBe('Resposta em 24h.');
    expect(semNumeroInventado('Entrega em 30 dias.', 'Entrega em 30d.')).toBe('Entrega em 30 dias.');
    expect(semNumeroInventado('Entrega em 30d.', 'Entrega em 30 dias.')).toBe('Entrega em 30d.');
    expect(semNumeroInventado('Retorno em 30 minutos.', 'Retorno em 30min.')).toBe('Retorno em 30 minutos.');
    expect(semNumeroInventado('Retorno em 30min.', 'Retorno em 30 minutos.')).toBe('Retorno em 30min.');
    // Número certo com unidade errada continua inventado, mesmo abreviado.
    expect(semNumeroInventado('Resposta em 24d.', 'Resposta em 24h pelo WhatsApp.'))
      .toContain('[preencha: prazo real]');
  });

  it('por cento e mil clientes sem algarismo seguem a mesma regra', () => {
    const briefing = 'Marcenaria em São Paulo. Móveis sob medida para cozinha, quarto e sala.';
    expect(semNumeroInventado('São 50 por cento de desconto e mil clientes atendidos.', briefing))
      .toBe('São [preencha: número real] de desconto e [preencha: número real] atendidos.');
    expect(semNumeroInventado('São cinquenta por cento de desconto e cem clientes atendidos.', briefing))
      .toBe('São [preencha: número real] de desconto e [preencha: número real] atendidos.');
    // Presentes no briefing ficam, na mesma forma ou na forma equivalente.
    expect(semNumeroInventado('São 50 por cento de desconto.', 'Desconto de 50 por cento na primeira compra.'))
      .toBe('São 50 por cento de desconto.');
    expect(semNumeroInventado('São 50 por cento de desconto.', 'Desconto de 50% na primeira compra.'))
      .toBe('São 50 por cento de desconto.');
    expect(semNumeroInventado('Desconto de 50%.', 'Desconto de 50 por cento na primeira compra.'))
      .toBe('Desconto de 50%.');
    expect(semNumeroInventado('Mais de mil clientes atendidos.', 'Já atendemos mil clientes na cidade.'))
      .toBe('Mais de mil clientes atendidos.');
    expect(semNumeroInventado('Mais de mil clientes atendidos.', 'Já atendemos 1000 clientes na cidade.'))
      .toBe('Mais de mil clientes atendidos.');
    expect(semNumeroInventado('Mais de 1000 clientes atendidos.', 'Já atendemos mil clientes na cidade.'))
      .toBe('Mais de 1000 clientes atendidos.');
  });
});

describe('fotos do banco por espaço', () => {
  it('cada espaço busca com o termo dele, não 4 buscas iguais', () => {
    const textos = { 'hero-titulo': 'Cozinha dos sonhos', 'cozinha-titulo': 'Cozinha com ilha', 'quarto-titulo': 'Quarto com guarda-roupas', 'sala-titulo': 'Sala de estar ampla', 'final-titulo': 'Comece agora' };
    const termos = ['hero', 'cozinha', 'quarto', 'sala', 'final'].map((nome) => termoBuscaFoto('Marcenaria Boa', nome, textos));
    expect(new Set(termos).size).toBe(termos.length);
    expect(termos[1]).toContain('cozinha');
    expect(termos[2]).toContain('quarto');
  });

  it('candidatas_total conta candidatas únicas, sem repetir a mesma foto por espaço', () => {
    const listas = [[{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 3 }], [{ id: 1 }, { id: 2 }, { id: 3 }]];
    expect(contarCandidatasUnicas(listas)).toBe(3);
  });
});

describe('aviso de mídia parcial do efeito', () => {
  it('avisa quando o conjunto veio incompleto ou o efeito degradou', () => {
    expect(avisoMidiaParcial('xray', { xray: { base: 'data:image/png;base64,AA' } })).toContain('par alinhado');
    expect(avisoMidiaParcial('parallax', { parallax: { fundo: 'a', meio: 'b' } })).toContain('três camadas');
    expect(avisoMidiaParcial('follow-mouse', { video: '' })).toContain('sem o efeito');
    expect(avisoMidiaParcial('xray', { xray: { base: 'a', revelacao: 'b' } })).toBe('');
    expect(avisoMidiaParcial('apple', {})).toBe('');
    expect(avisoMidiaParcial('apple', { fotosBancoPedidas: 4, fotosBancoVindas: 0 })).toContain('4 de 4 fotos do banco');
    expect(avisoMidiaParcial('cardapio', { fotosBancoPedidas: 6, fotosBancoVindas: 4 })).toContain('2 de 6 fotos do banco');
    expect(avisoMidiaParcial('veltra', { fotosBancoPedidas: 3, fotosBancoVindas: 3 })).toBe('');
  });
});

describe('cardápio e perfil expert', () => {
  it('tipo de cada formato sai do servidor, sem o front adivinhar', () => {
    expect(tipoDoFormato('apple')).toBe('landing-page');
    expect(tipoDoFormato('cardapio')).toBe('cardapio');
    expect(tipoDoFormato('perfil-expert')).toBe('perfil-pessoal');
  });

  it('espaços e fotos dos dois formatos novos', () => {
    expect(espacosTexto('cardapio')).toHaveLength(67);
    expect(espacosFoto('cardapio')).toEqual(['hero', 'destaque', 'item-1-1', 'item-1-2', 'item-1-3', 'item-2-1', 'item-2-2', 'item-2-3', 'item-3-1', 'item-3-2', 'item-3-3']);
    expect(espacosTexto('perfil-expert')).toHaveLength(45);
    expect(espacosFoto('perfil-expert')).toEqual(['hero', 'metodo', 'final']);
  });

  it('cardápio mínimo: sem destaque, sem categorias 2/3, sem oferta e sem preço não inventa nada', () => {
    const base = textosCompletos('cardapio');
    const minimo = { ...base };
    for (const nome of Object.keys(minimo)) {
      if (/^(fato-|destaque-|categoria-[23]-|item-[23]-|item-1-[23]-|oferta-)/.test(nome) || nome.endsWith('-preco')) delete minimo[nome];
    }
    const textos = validarTextosFormato(JSON.stringify(minimo), 'cardapio');
    expect(textos['item-1-1-titulo']).toBeTruthy();
    expect(textos['item-1-1-preco']).toBeUndefined();
    const html = montarFormatoLP('cardapio', {
      textos, whatsapp: 'https://wa.me/5562999991234', instagram: '', instagramArroba: '',
      corUsuario: '', corUsuarioClara: '', fotos: { hero: 'imagens/hero.jpg', 'item-1-1': 'imagens/item.jpg' },
      titulo: 'Loja', descricao: 'Desc',
    });
    expect(html).not.toContain('Brasa');
    expect(html).not.toContain('R$ 34,90');
    expect(html).not.toContain('data-opcional="destaque"');
    expect(html).not.toContain('data-opcional="categoria-2"');
    expect(html).not.toContain('data-opcional="oferta"');
    expect(html).toContain('Texto de item-1-1-titulo');
  });

  it('grupo opcional pela metade rejeita nomeando o campo que falta', () => {
    const base = textosCompletos('cardapio');
    const parcial = { ...base };
    delete parcial['categoria-2-texto'];
    expect(() => validarTextosFormato(JSON.stringify(parcial), 'cardapio')).toThrow('categoria-2-texto');
    const parcialExpert = { ...textosCompletos('perfil-expert') };
    delete parcialExpert['depoimento-autor'];
    expect(() => validarTextosFormato(JSON.stringify(parcialExpert), 'perfil-expert')).toThrow('depoimento-autor');
  });

  it('perfil mínimo: sem prova, credencial, depoimento, passo 2/3 e FAQ 2/3 fecha sem buraco', () => {
    const base = textosCompletos('perfil-expert');
    const minimo = { ...base };
    for (const nome of Object.keys(minimo)) {
      if (/^(prova-|depoimento-|oferta-item-[23]-|passo-[23]-|faq-[23]-)/.test(nome) || nome === 'credencial') delete minimo[nome];
    }
    const textos = validarTextosFormato(JSON.stringify(minimo), 'perfil-expert');
    const html = montarFormatoLP('perfil-expert', {
      textos, whatsapp: 'https://wa.me/5562999991234', instagram: 'https://www.instagram.com/ana/', instagramArroba: '@ana',
      corUsuario: '', corUsuarioClara: '', fotos: { hero: 'imagens/hero.jpg' },
      titulo: 'Ana', descricao: 'Desc',
    });
    expect(html).not.toContain('Marina Costa');
    expect(html).not.toContain('Cliente de teste');
    expect(html).not.toContain('data-opcional="depoimento"');
    expect(html).not.toContain('data-opcional="passo-2"');
    expect(html).toContain('@ana');
  });

  it('schema não exige opcionais e instrução traz as travas de cada formato', () => {
    const schemaCardapio = schemaTextosFormato('cardapio') as { required: string[] };
    expect(schemaCardapio.required).toContain('item-1-1-titulo');
    expect(schemaCardapio.required).not.toContain('item-1-1-preco');
    expect(schemaCardapio.required).not.toContain('categoria-2-titulo');
    const instrucaoCardapio = instrucaoTextosFormato('cardapio', '', 'Briefing do restaurante');
    expect(instrucaoCardapio.toLowerCase()).toContain('cardápio');
    expect(instrucaoCardapio.toLowerCase()).toContain('preço');
    const instrucaoExpert = instrucaoTextosFormato('perfil-expert', '', 'Briefing da expert');
    expect(instrucaoExpert.toLowerCase()).toContain('depoimento');
    expect(instrucaoExpert.toLowerCase()).toContain('autoridade');
  });

  it('busca de foto do item usa o título do item, sem o nome técnico do espaço', () => {
    const termo = termoBuscaFoto('Brasa', 'item-1-1', { 'item-1-1-titulo': 'Smash duplo', 'hero-titulo': 'Fome' });
    expect(termo).toContain('Smash duplo');
    expect(termo).not.toContain('item-1-1');
  });
});

describe('guarda de preço do cardápio', () => {
  it('aceita as formas que a pessoa escreve e rejeita centavo trocado', () => {
    expect(semNumeroInventado('R$ 29,90', 'Smash por 29,90')).toBe('R$ 29,90');
    expect(semNumeroInventado('R$ 29,00', 'Smash por 29 reais')).toBe('R$ 29,00');
    expect(semNumeroInventado('34,90', 'Smash da casa')).toContain('[preencha');
    expect(semNumeroInventado('R$ 29,99', 'Smash por R$ 29,90')).toContain('[preencha');
    expect(semNumeroInventado('R$ 29,90', 'Smash por R$ 29,90')).toBe('R$ 29,90');
  });

  it('sem contato, a barra fixa nav dos formatos novos sai inteira', () => {
    for (const estilo of ['cardapio', 'perfil-expert']) {
      const html = montarFormatoLP(estilo, {
        textos: textosCompletos(estilo), whatsapp: '', instagram: '', instagramArroba: '',
        corUsuario: '', corUsuarioClara: '', fotos: {}, titulo: 'Loja', descricao: 'Desc',
      });
      expect(html).not.toContain('class="barra-fixa"');
    }
  });

  it('item de categoria ausente e salto de categoria rejeitam', () => {
    const base = textosCompletos('cardapio');
    const orfao = { ...base };
    for (const nome of Object.keys(orfao)) if (/^categoria-2-|^item-2-1-/.test(nome)) delete orfao[nome];
    expect(() => validarTextosFormato(JSON.stringify(orfao), 'cardapio')).toThrow('categoria-2');
    const salto = { ...base };
    for (const nome of Object.keys(salto)) if (/^categoria-2-|^item-2-/.test(nome)) delete salto[nome];
    expect(() => validarTextosFormato(JSON.stringify(salto), 'cardapio')).toThrow('categoria-2');
  });
});
