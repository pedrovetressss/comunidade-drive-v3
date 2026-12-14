// Regressões do Pacote A da revisão de 2026-12-14 (itens 2 a 5): telas que quebravam.
// Rodar: bun test testes/pacote-a.test.js
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const negocios = ler('assets/js/telas/negocios.js');
const perfil = ler('assets/js/telas/perfil.js');
const app = ler('assets/js/app.js');
const css = ler('assets/css/v3.css');
const entrada = ler('app/index.html');

describe('item 2: aba Jornadas sem jornada em destaque', () => {
  test('a capa do cabeçalho não usa destaque nulo direto', () => {
    expect(negocios).not.toContain('img(destaque.capa');
    expect(negocios).toContain('destaque?.capa');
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
