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

  test('revisão: nenhum texto cortado com reticências nas jornadas e nos projetos', () => {
    const regraSub = css.match(/\.lp-jornada-txt small \{[^}]*\}/)[0];
    expect(regraSub).not.toContain('line-clamp');
    expect(regraSub).not.toContain('overflow: hidden');
    // O ganho não aparece cortado no desktop nem escondido só no mobile:
    // saiu da marcação e do CSS, a seção fica curta e limpa.
    expect(landing).not.toContain('lp-projeto-ganho');
    expect(css).not.toContain('lp-projeto-ganho');
  });

  test('revisão: arte da Season fraca e fora da zona de prêmios; método empilhado no mobile', () => {
    const arte = css.match(/\.lp-season-arte \{[^}]*\}/)[0];
    expect(arte).toContain('height: 62%');
    expect(arte).toContain('opacity: .34');
    expect(arte).toContain('mask-composite: intersect');
    const mobile = css.slice(css.indexOf('@media (max-width: 700px)'));
    expect(mobile).toMatch(/\.lp-season-arte \{[^}]*height: 380px; opacity: \.2;/);
    expect(mobile).toMatch(/\.lp-season-metodo \{ flex-direction: column;/);
    expect(mobile).toMatch(/\.lp-season-metodo img \{ width: 100%;[^}]*aspect-ratio: 16 \/ 9;/);
    expect(mobile).toMatch(/\.lp-season-metodo > span \{ width: 100%; \}/);
  });

  test('revisão: exemplos existem no resumo e completam até três sem sorteio', () => {
    const slugs = resumo.projetos.map((x) => x.slug);
    for (const slug of ['chicote', 'painel', 'pulse']) expect(slugs).toContain(slug);
    // A mesma conta do landing.js: escolhidos presentes + próximos da
    // vitrine na ordem dela, até três — mesmo se um exemplo sumir.
    const completar = (projetos) => {
      const escolhidos = ['chicote', 'painel', 'pulse']
        .map((slug) => projetos.find((x) => x.slug === slug)).filter(Boolean);
      return [...escolhidos, ...projetos.filter((x) => !escolhidos.includes(x))].slice(0, 3)
        .map((x) => x.slug);
    };
    expect(completar(resumo.projetos)).toEqual(['chicote', 'painel', 'pulse']);
    expect(completar(resumo.projetos.filter((x) => x.slug !== 'painel')))
      .toEqual(['chicote', 'pulse', 'scroll-video']);
    expect(completar([])).toEqual([]);
    expect(landing).toContain('...resumo.projetos.filter((x) => !escolhidos.includes(x))].slice(0, 3)');
    expect(landing).not.toContain('Math.random');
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
    expect(landing).toContain('dest(`#/jornada/${j.id}/${i.inicio}`)');
    expect(landing).toContain("dest('#/temporada/metodo')");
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
});
