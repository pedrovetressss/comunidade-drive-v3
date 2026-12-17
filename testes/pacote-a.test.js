// Regressões do Pacote A da revisão de 2026-12-14 (itens 2 a 5): telas que quebravam.
// Rodar: bun test testes/pacote-a.test.js
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const negocios = ler('assets/js/telas/negocios.js');
const perfil = ler('assets/js/telas/perfil.js');
const app = ler('assets/js/app.js');
const css = ler('assets/css/v3.css');
const entrada = ler('app/index.html');

describe('Jornadas fora de Negócios (Pedro, 17/12)', () => {
  test('sem aba nem conteúdo de jornadas em Negócios; rota antiga cai na Jornada', () => {
    expect(negocios).not.toContain('export async function jornadas');
    expect(app).toContain("location.replace('#/jornada')");
  });
});

describe('item 3: Planos não duplica por import sem versão', () => {
  test('perfil importa planos.js com o mesmo ?v= das rotas', () => {
    const versaoRota = app.match(/telas\/planos\.js\?v=(\d+)/)[1];
    expect(perfil).toContain(`import './planos.js?v=${versaoRota}'`);
    expect(perfil).not.toContain("import './planos.js';");
  });
});

describe('item 4: "Pular para o conteúdo" não quebra a rota e aparece no foco', () => {
  test('o atalho não usa href="#conteudo" (hash é a rota)', () => {
    expect(app).not.toContain('class="sr" href="#conteudo"');
    expect(app).toContain('data-pular');
  });
  test('o CSS mostra o atalho quando ele recebe foco', () => {
    expect(css).toMatch(/\.pular:focus[^{]*\{[^}]*clip:\s*auto/);
  });
});

describe('item 5: falha na abertura não prende em "Carregando"', () => {
  test('iniciar() tem tratamento de erro com tentar de novo', () => {
    expect(app).toMatch(/iniciar\(\)\.catch/);
    expect(app).toContain('Não carregou');
  });
  test('a página de entrada tem rede de segurança se o módulo nem carregar', () => {
    expect(entrada).toContain('drive-falha-abertura');
    expect(entrada).toContain('Tentar de novo');
  });
});

// Roda o script inline da rede de segurança contra uma página falsa: `ids` e
// `classes` dizem o que existe na tela; devolve o que a rede fez com o corpo.
function rodarRede({ ids = [], classes = [] }) {
  const script = entrada.match(/<script>(\s*\/\/ Rede de segurança[\s\S]*?)<\/script>/)[1];
  const ouvintes = {};
  let prazo = null;
  const corpo = { innerHTML: 'tela-original' };
  const documento = {
    body: corpo,
    getElementById: (id) => (ids.includes(id) ? {} : null),
    querySelector: (sel) => {
      if (sel.startsWith('#')) return ids.includes(sel.slice(1)) ? {} : null;
      if (sel.startsWith('.')) return classes.includes(sel.slice(1)) ? {} : null;
      return null;
    },
  };
  vm.runInNewContext(script, {
    document: documento,
    window: { addEventListener: (nome, fn) => { ouvintes[nome] = fn; } },
    setTimeout: (fn) => { prazo = fn; },
  });
  return { corpo, ouvintes, dispararPrazo: () => prazo() };
}

describe('item 5 (achado do quiz): a rede só olha a tela de abertura', () => {
  test('abertura travada: a rede troca o "Carregando" pela tela de erro', () => {
    const { corpo, dispararPrazo } = rodarRede({ ids: ['drive-carregando-abertura'], classes: ['carregando'] });
    dispararPrazo();
    expect(corpo.innerHTML).toContain('drive-falha-abertura');
    expect(corpo.innerHTML).toContain('Não carregou');
  });
  test('quiz em "Montando o seu plano": a rede não troca a página', () => {
    // O quiz usa a classe .carregando (quiz.js), mas não o id da abertura.
    const quiz = ler('assets/js/telas/quiz.js');
    expect(quiz).toContain('class="carregando"');
    expect(quiz).not.toContain('drive-carregando-abertura');
    const { corpo, ouvintes, dispararPrazo } = rodarRede({ ids: [], classes: ['carregando'] });
    dispararPrazo();
    ouvintes.unhandledrejection();
    expect(corpo.innerHTML).toBe('tela-original');
  });
});
