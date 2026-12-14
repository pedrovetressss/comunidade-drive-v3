// Regressões da revisão do PR #58 (2026-12-14):
// 1) CSS de tela que falha tenta de novo de verdade no fluxo real — o topo
//    do módulo da tela só roda uma vez (e o pré-carregamento importa antes
//    da visita), então a recuperação tem que morar no cssDaTela e na
//    montagem da tela, sem recarregar a página.
// 2) Landing: biblioteca.json fora do ar não põe cartão de erro dentro do
//    selo de estrelas; casos.json fora do ar mantém "Casos reais" escondida.
// Rodar: bun test testes/revisao-pr58.test.js
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const app = ler('assets/js/app.js');
const landing = ler('assets/js/landing.js');

// DOM mínimo: cada <link> criado é registrado e responde conforme o plano
// (quantas falhas antes do sucesso, por endereço).
const links = [];
const falhasAntesDoSucesso = new Map();
globalThis.document = {
  addEventListener() {},
  createElement: () => ({ remove() { this.removido = true; } }),
  head: {
    append(l) {
      links.push(l);
      const restantes = falhasAntesDoSucesso.get(l.href) || 0;
      queueMicrotask(() => {
        if (restantes > 0) { falhasAntesDoSucesso.set(l.href, restantes - 1); l.onerror(); }
        else l.onload();
      });
    },
  },
  querySelector: () => null,
  querySelectorAll: () => [],
};
const ui = await import('../assets/js/ui.js');
const urlTela = (nome) => `https://exemplo.test/assets/js/telas/${nome}.js?v=1`;
const hrefCss = (nome) => `https://exemplo.test/assets/css/telas/${nome}.min.css?v=1`;
const linksDe = (nome) => links.filter((l) => l.href === hrefCss(nome));

describe('revisão PR #58 · CSS de tela que falha', () => {
  test('falha uma vez e acerta na segunda tentativa dentro da mesma chamada', async () => {
    falhasAntesDoSucesso.set(hrefCss('inicio'), 1);
    await ui.cssDaTela(urlTela('inicio'));
    expect(linksDe('inicio')).toHaveLength(2);
    expect(linksDe('inicio')[0].removido).toBe(true);
    expect(linksDe('inicio')[1].removido).toBeUndefined();
  });

  test('falhando nas duas, a tela abre mesmo assim e a revisita recupera sem recarregar', async () => {
    falhasAntesDoSucesso.set(hrefCss('jornada'), 2);
    await ui.cssDaTela(urlTela('jornada')); // resolve mesmo sem o estilo
    expect(linksDe('jornada')).toHaveLength(2);
    // Revisita: a montagem da tela chama a nova tentativa do que falhou.
    expect(typeof ui.retentarCssQueFalhou).toBe('function');
    await ui.retentarCssQueFalhou();
    expect(linksDe('jornada')).toHaveLength(3);
    expect(linksDe('jornada')[2].removido).toBeUndefined();
    // Recuperado: não pede de novo a cada montagem.
    await ui.retentarCssQueFalhou();
    await ui.cssDaTela(urlTela('jornada'));
    expect(linksDe('jornada')).toHaveLength(3);
  });

  test('o render do app chama a nova tentativa na montagem de cada tela', () => {
    expect(app).toContain('retentarCssQueFalhou');
    const render = app.slice(app.indexOf('export async function render()'));
    expect(render).toContain('retentarCssQueFalhou()');
  });
});

describe('revisão PR #58 · landing sem cartão de erro no selo nem seção vazia aberta', () => {
  const bloco = (nome) => {
    const inicio = landing.indexOf(`\n  ${nome}: { alvo:`);
    const resto = landing.slice(inicio + 1);
    const fim = resto.search(/\n  \w+: \{ alvo:|\n\};/);
    return resto.slice(0, fim < 0 ? undefined : fim);
  };

  test('estrelas e casos são seções silenciosas: sem cartão de erro dentro delas', () => {
    expect(bloco('estrelas')).toContain('silenciosa: true');
    expect(bloco('casos')).toContain('silenciosa: true');
    // montarSecao só injeta o cartão nas seções que não são silenciosas
    expect(landing).toMatch(/if \(alvo && !secao\.silenciosa\) alvo\.innerHTML = erroSecaoHTML\(nome\)/);
    // a falha continua registrada no console
    expect(landing).toContain('console.error(`Não carregou a seção ${nome} da landing:`, erro)');
  });

  test('se biblioteca.json falhar, o selo de estrelas continua escondido', () => {
    expect(bloco('estrelas')).not.toContain('est.hidden = false; } },');
    expect(bloco('estrelas')).toMatch(/aoFalhar:[\s\S]*?hidden = true/);
  });

  test('se casos.json falhar, "Casos reais" continua escondida', () => {
    expect(bloco('casos')).not.toContain("$('#casos').hidden = false");
    expect(bloco('casos')).toMatch(/aoFalhar:[\s\S]*?\$\('#casos'\)\.hidden = true/);
  });

  test('as demais seções seguem com cartão de erro e tentar de novo', () => {
    for (const secao of ['dentro', 'jornadas', 'projetos', 'negocios', 'curso', 'niveis', 'planos']) {
      expect(bloco(secao)).not.toContain('silenciosa');
    }
    expect(landing).toContain('data-repetir-secao');
  });
});
