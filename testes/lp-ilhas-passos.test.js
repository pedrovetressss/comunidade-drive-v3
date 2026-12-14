// LP jornadas/projetos/espera (pedido do Pedro, 14/12): a Season vigente em
// destaque com as ilhas dela e os prêmios reais, as outras jornadas em lista
// editorial sem despejar ilhas, projetos sem caixa de card com exemplos por
// função, e o aviso de espera da geração do site em 30 segundos.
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

  test('projetos: passos aprovados, exemplos por função e sem caixa de card', () => {
    expect(landing).toContain('São sistemas prontos: você instala com um prompt, usa no seu negócio ou vende para empresas e pequenos negócios.');
    expect(landing).toContain("['chicote', 'painel', 'pulse']");
    expect(index).not.toContain('O Claude instala o sistema para você');
    const regra = css.match(/\.lp-projeto \{[^}]*\}/)[0];
    expect(regra).not.toContain('background');
    expect(regra).not.toContain('border:');
  });

  test('espera da geração do site: 30 segundos, sem os 3 minutos', () => {
    expect(landing).toContain('Seu site pronto em 30 segundos.');
    expect(ia).toContain("leva: 'Seu site pronto em 30 segundos.'");
    expect(landing).not.toContain('Pode levar até 3 minutos');
    expect(ia).not.toContain('Pode levar até 3 minutos');
  });

  test('botão da Engenharia tem respiro depois da lista de ilhas', () => {
    expect(css).toMatch(/#curso \.acoes \{ margin-top: (2[0-9]|3[0-9])px/);
  });
});
