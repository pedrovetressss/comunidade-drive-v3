// Pacote LP ilhas/passos (pedido do Pedro, 14/12): a seção de jornadas
// mostra as ilhas reais, projetos viram sequência de passos com ganho, e o
// botão da Engenharia ganha respiro depois do item 7.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const ler = (p) => readFileSync(new URL(p, raiz), 'utf8');
const resumo = JSON.parse(ler('data/resumo-landing.json'));
const landing = ler('assets/js/landing.js');
const index = ler('index.html');
const css = ler('assets/css/landing-v3.css');

describe('LP ilhas e passos', () => {
  test('resumo traz as ilhas reais de cada jornada da seção', () => {
    expect(resumo.jornadas.length).toBeGreaterThan(0);
    for (const j of resumo.jornadas) {
      expect(Array.isArray(j.ilhas)).toBe(true);
      expect(j.ilhas.length).toBeGreaterThan(0);
      for (const i of j.ilhas) {
        expect(i.titulo.length).toBeGreaterThan(0);
        expect(i.capa).toContain('capas/ilhas/');
        expect(i.missoes).toBeGreaterThan(0);
        expect(i.inicio).toBeGreaterThan(0);
      }
    }
  });

  test('resumo traz o ganho real de cada projeto e o como usar', () => {
    expect(resumo.projetos_como_usar).toContain('Cole o prompt');
    for (const p of resumo.projetos) expect(p.ganho.length).toBeGreaterThan(20);
  });

  test('landing monta ilhas e passos, sem a frase sem valor', () => {
    expect(landing).toContain('lp-ilha');
    expect(landing).toContain('lp-passos');
    expect(index).not.toContain('O Claude instala o sistema para você');
  });

  test('botão da Engenharia tem respiro depois da lista de ilhas', () => {
    expect(css).toMatch(/#curso \.acoes \{ margin-top: (2[0-9]|3[0-9])px/);
  });
});
