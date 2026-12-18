// LP jornadas/projetos/espera (pedido do Pedro, 14/12): correção profunda —
// a jornada como caminho de ilhas com traço curvado (desenho do app), Season
// resolvida no fim do caminho com recompensas e prêmio final reais, outras
// jornadas em índice curto, projetos dentro do passo 1 de uma sequência só,
// e o aviso de espera da geração do site em 30 segundos.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const ler = (p) => readFileSync(new URL(p, raiz), 'utf8');
const resumo = JSON.parse(ler('data/resumo-landing.json'));
const landing = ler('assets/js/landing.js');
const ia = ler('assets/js/telas/ia.js');
const index = ler('index.html');
const css = ler('assets/css/landing-v3.css');

describe('LP Season, projetos e espera', () => {
  test('resumo traz as Seasons com jornada, ilhas e prêmios reais das fontes', () => {
    expect(resumo.seasons.length).toBeGreaterThan(0);
    const temporadas = JSON.parse(ler('data/temporadas.json'));
    for (const s of resumo.seasons) {
      expect(s.jornada.ilhas.length).toBeGreaterThan(0);
      for (const i of s.jornada.ilhas) {
        expect(i.capa).toContain('capas/ilhas/');
        expect(i.missoes).toBeGreaterThan(0);
        expect(i.inicio).toBeGreaterThan(0);
      }
      expect(s.premios).toEqual(temporadas.premios.gratis);
      expect(s.metodo.titulo.length).toBeGreaterThan(0);
    }
  });

  test('jornadas: ilhas só dentro da Season, outras em lista sem card', () => {
    expect(landing).toContain('lp-season-trilha');
    expect(landing).toContain('lp-jornadas-lista');
    expect(landing).not.toContain('resumo.jornadas.map((x) => `<article class="lp-jornada">');
    expect(landing).not.toContain('x.ilhas.map');
    expect(css).not.toContain('.lp-jornada-cab');
  });

  test('projetos: passos em faixa e grade de projetos abaixo (pedido do Pedro, 16/12)', () => {
    expect(index).toContain('Você recebe cada prompt pronto, cola no Claude ou ChatGPT e ele monta pra você.');
    // Titulos aprovados pelo Pedro (16/12): habilidade + subtitulo de uso.
    expect(landing).toContain('CRM completo pra clínicas');
    expect(landing).toContain('Venda sites pra negócios sem site');
    expect(landing).toContain('<small>${esc(l)}</small>');
    expect(landing).not.toContain('lp-projeto"');
    expect(landing).not.toContain("['chicote', 'painel', 'pulse']");
    expect(index).not.toContain('id="lp-passos"');
    expect(index).not.toContain('lp-estrelas');
    expect(index).not.toContain('O Claude instala o sistema para você');
    expect(landing).toContain('<div class="lp-escolhas">${escolhas}</div>');
    const regra = css.match(/\.lp-escolha \{[^}]*\}/)[0];
    expect(regra).toContain('background');
    expect(css).not.toContain('cab-estrelas');
  });

  test('espera da geração do site: 30 segundos, sem os 3 minutos', () => {
    expect(landing).toContain('Seu site pronto em 30 segundos.');
    expect(ia).toContain("leva: 'Seu site pronto em 30 segundos.'");
    expect(landing).not.toContain('Pode levar até 3 minutos');
    expect(ia).not.toContain('Pode levar até 3 minutos');
  });

  test('revisão: ilha inteira com traço curvado, sem caixa em volta da Season', () => {
    // Arte flutuante do app: contida, nunca recortada em círculo.
    const arte = css.match(/\.lp-ilha-arte img \{[^}]*\}/)[0];
    expect(arte).toContain('object-fit: contain');
    expect(arte).not.toContain('border-radius: 50%');
    // Traço curvado ligando as ilhas, deitado e em pé.
    expect(landing).toContain('lp-ilha-grande'); // Jornada da Season: uma ilha só, grande (Pedro, 16/12)
    expect(css).toMatch(/\.lp-traco path \{[^}]*stroke-dasharray/);
    // Season sem caixa: nada de borda/fundo de card em volta do caminho.
    const season = css.match(/\.lp-season \{[^}]*\}/)[0];
    expect(season).not.toContain('border');
    expect(season).not.toContain('background');
    expect(landing).not.toContain('lp-season-arte');
    // Outras jornadas: índice curto, sem subtítulo despejado.
    expect(landing).not.toContain('esc(x.subtitulo)');
  });

  test('revisão: Season vigente sai da data e os destinos apontam para o conteúdo clicado', () => {
    // A mesma seleção do landing.js, com datas fixas nas duas Seasons.
    const vigente = (hoje) => (resumo.seasons || [])
      .filter((x) => x.inicio <= hoje && hoje <= x.fim)
      .sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
    expect(vigente('2026-12-14')?.n).toBe(1);
    expect(vigente('2027-01-07')?.n).toBe(1);
    expect(vigente('2027-01-08')?.n).toBe(2);
    expect(vigente('2026-12-01')).toBeUndefined();
    expect(landing).toContain('x.inicio <= hoje && hoje <= x.fim');
    expect(landing).toContain("timeZone: 'America/Sao_Paulo'");
    // Destinos gravados para cair no conteúdo depois do cadastro.
    expect(landing).toContain('dest(`#/jornada/${i.jornada_id}/${i.inicio}`)');
    // Imagem do método acima do Começar saiu a pedido do Pedro (17/12).
    expect(landing).not.toContain('lp-season-metodo-arte');
    expect(landing).toContain('dest(`#/jornada/${j.id}/1`)');
    expect(landing).toContain('dest(`#/jornada/${x.id}/1`)');
    expect(landing).toContain('dest(`#/projetos/${x.slug}`)');
    // Dado morto fora: ilha das outras jornadas não vai mais no resumo.
    for (const j of resumo.jornadas) expect(j).not.toHaveProperty('ilhas');
  });

  test('revisão: clonador continua em 60 segundos, sem virar 30', () => {
    expect(ia).toContain('Pode levar até 60 segundos. Não feche esta tela.');
    expect(ia).not.toContain('Pode levar até 30 segundos');
  });

  test('botão da Engenharia tem respiro depois da lista de ilhas', () => {
    expect(css).toMatch(/#curso \.acoes \{ margin-top: (2[0-9]|3[0-9])px/);
  });

  test('seções leves: repetição fora, o importante continua', () => {
    const temporada = ler('assets/js/telas/temporada.js');
    // O passo 1 não repete o título; a trilha do app não repete as etiquetas.
    expect(landing).not.toContain('Escolha o que você quer entregar:');
    expect(temporada).not.toContain('sem moeda, sem sorteio');
    // Mapa da LP organizado como no app: caminho das ilhas sem contagem
    // repetida e prêmios em bloco próprio, sem chamar de trilha na LP.
    expect(landing).not.toContain('${i.missoes} missões');
    expect(landing).toContain('lp-season-premios-bloco');
    expect(landing).toContain('<h4>Recompensas</h4>');
    expect(landing).not.toContain('Trilha de recompensas');
    expect(landing).toContain('Método do mês · aberto no Pro');
    expect(landing).not.toContain('Recompensa final');
    expect(temporada).not.toContain('Recompensa final');
    expect(temporada).toContain('Recompensa da temporada');
    expect(temporada).toContain('Próximo marco');
    // Card do Em alta pelo mapa: sem chamar de trilha também no app, meta
    // numa linha só no mobile e recompensa da temporada sem parágrafo competindo.
    expect(temporada).not.toContain('Trilha de recompensas');
    expect(temporada).toContain('<h3>Recompensas</h3>');
    expect(temporada).toContain('passe-faltam');
    // Ilhas menores que as de antes (230/168), traço curvado mantido.
    expect(css).toContain('width: 188px; height: 188px');
    expect(css).toContain('width: 128px; height: 128px');
    expect(landing).toContain('lp-season-uma');
  });
});

describe('LP ilhas com nome aprovado e espaçamento (pedido do Pedro)', () => {
  test('sem título nem subtítulo de vídeos animados na seção', () => {
    expect(landing).not.toContain('<h3>${esc(season.titulo)}</h3>');
    expect(landing).not.toContain('lp-season-sub');
    expect(landing).not.toContain('esc(j.subtitulo)');
  });
  test('ilhas amostra 1, meio e última de todas, sem mini card de Pro vendendo', () => {
    expect(landing).toContain('resumo.ilhas_amostra');
    expect(landing).toContain('Ilha 38 · o destino final');
    // Bullets de engenharia: selo é "Pro" por exceção do Pedro (17/12).
    expect(landing).toContain("i.pro ? 'Pro' : 'grátis'");
    expect(landing).not.toContain('Prêmio final · Pro');
  });
  test('Season AI na LP sem mês, data nem aviso de prazo (pedido do Pedro, 16/12)', () => {
    expect(landing).not.toContain('hype global');
    expect(landing).not.toContain('Faltam poucos dias');
    expect(landing).not.toContain('Season ${season.n} · ${esc(mes)}');
    expect(landing).not.toContain('${esc(periodo)}');
    expect(landing).not.toContain('faltam ${dias} dias');
    expect(landing).not.toContain('const mes =');
  });
  test('espaçamento das ilhas e itens com respiro', () => {
    expect(css).toMatch(/\.lp-caminho \{[^}]*margin-top: (1[6-9]|2[0-9])px/);
    expect(css).toMatch(/\.lp-season-trilha \{[^}]*gap: (2[4-9]|3[0-9])px/);
  });
});
