// Regressões do Pacote C da revisão de 2026-12-14 (itens 11, 13 a 20, 28 e 54):
// telas que congelam e mentem. Rodar: bun test testes/pacote-c.test.js
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const app = ler('assets/js/app.js');
const landing = ler('assets/js/landing.js');
const entrada = ler('assets/js/telas/entrada.js');
const quiz = ler('assets/js/telas/quiz.js');
const aprenda = ler('assets/js/telas/aprenda.js');
const forbia = ler('assets/js/telas/forbia.js');
const jornada = ler('assets/js/telas/jornada.js');
const perfil = ler('assets/js/telas/perfil.js');
const push = ler('assets/js/push.js');
const topo = ler('assets/js/topo.js');
const dados = ler('assets/js/dados.js');
const ui = ler('assets/js/ui.js');
const uso = ler('assets/js/uso.js');
const sinal = ler('assets/js/sinal.js');
const conta = ler('assets/js/conta.js');
const salvos = ler('assets/js/telas/salvos.js');
const ia = ler('assets/js/telas/ia.js');
const indiceServidor = ler('supabase/functions/drive-on/index.ts');

describe('item 11: landing falha por seção, com tentar de novo', () => {
  test('não busca os 7 JSON num Promise.all só', () => {
    expect(landing).not.toContain('Promise.all([D.jornadas(), D.projetos(), D.biblioteca(), D.negocios(), D.niveis(), D.planos(), D.casos()])');
  });
  test('cada seção tem erro próprio com botão de tentar de novo', () => {
    expect(landing).toContain('data-repetir-secao');
    expect(landing).toContain('Não carregou esta parte');
    for (const secao of ['dentro', 'jornadas', 'projetos', 'negocios', 'curso', 'niveis', 'planos', 'casos']) {
      expect(landing).toMatch(new RegExp(`\\n  ${secao}: \\{ alvo:`));
    }
  });
});

describe('item 13: login e quiz com erro tratado', () => {
  test('telas sem shell rodam dentro de try/catch com saída', () => {
    const inicio = app.indexOf('if (TELAS_SEM_SHELL.test(hash))');
    const bloco = app.slice(inicio, app.indexOf('atualizarShell(hash);', inicio));
    expect(bloco).toContain('try {');
    expect(bloco).toContain('catch');
    expect(bloco).toContain('Não carregou');
    expect(bloco).toContain('Tentar de novo');
  });
});

describe('item 14: olho de senha ao revisitar', () => {
  test('entrada não acumula listener no body persistente', () => {
    expect(entrada).not.toContain("document.body.addEventListener('click'");
  });
  test('perfil ouve o olho com o sinal da tela (aborta ao sair)', () => {
    expect(perfil).toMatch(/montar: \(el, sinal\)/);
    expect(perfil).toMatch(/data-mostrar[\s\S]*?\{ signal: sinal \}/);
  });
});

describe('item 15: listeners não acumulam; observer desconecta', () => {
  test('o render cria um AbortController por tela e passa o sinal ao montar', () => {
    expect(app).toContain('new AbortController()');
    expect(app).toMatch(/t\.montar\(main, \w+\.signal\)/);
    expect(app).toMatch(/_telaAbort\?\.abort\(\)/);
  });
  test('Aprenda, índice e etapas ouvem com o sinal da tela', () => {
    expect(aprenda).toMatch(/montar: \(el, sinal\)/);
    expect(forbia).toMatch(/function montarIndice\(raizEl, sinal\)/);
    expect(jornada).toMatch(/function ligarEtapas\(el, sinal\)/);
  });
  test('o IntersectionObserver do Aprenda desconecta ao sair da tela', () => {
    expect(aprenda).toContain('io?.disconnect()');
    expect(aprenda).toMatch(/sinal\?\.addEventListener\('abort'/);
  });
});

describe('item 16: aria-busy não fica preso', () => {
  test('o render remove o aria-busy num finally', () => {
    expect(app).toMatch(/finally \{[^}]*removeAttribute\('aria-busy'\)/);
  });
});

describe('item 17: quiz não trava em "Montando o seu plano"', () => {
  test('montar o plano roda dentro de try, com tentar de novo e pular', () => {
    const resultado = quiz.slice(quiz.indexOf('async function resultado()'));
    expect(resultado).toMatch(/try \{[\s\S]*?await plano\(r\)/);
    expect(resultado).toContain('Não consegui montar o seu plano');
    expect(resultado).toContain('Tentar de novo');
    expect(resultado).toContain('Pular por agora');
  });
});

describe('item 18: voltar não expulsa do app', () => {
  test('o voltar usa a pilha interna de telas, nunca history.back()', () => {
    expect(app).not.toContain('history.back()');
    expect(app).toContain('pilhaInterna');
  });
});

describe('item 19: push não mente o estado ligado', () => {
  test('se salvar no servidor falhar, a inscrição do navegador é desfeita', () => {
    expect(push).toMatch(/error[\s\S]*?sub\.unsubscribe\(\)/);
  });
  test('desligar desfaz no navegador antes e o topo restaura a caixa se falhar', () => {
    expect(push.indexOf('await sub.unsubscribe()')).toBeLessThan(push.indexOf("sb.rpc('apagar_push_v3'"));
    expect(push).toContain('console.error');
    expect(topo).toMatch(/caixa\.checked = !desejado/);
  });
});

describe('item 20: cache de JSON corrompido se recupera', () => {
  test('a leitura do cache espera o json e apaga a entrada corrompida', () => {
    expect(dados).toContain('await hit.json()');
    expect(dados).toContain('c.delete(url)');
  });
  test('só guarda no cache depois de conferir que o JSON abre', () => {
    const corpo = dados.slice(dados.indexOf('const r = await fetch(url)'));
    expect(corpo.indexOf('await r.json()')).toBeLessThan(corpo.indexOf('c.put(url'));
  });
});

describe('item 28: erro interno cru não vai para a tela', () => {
  test('o servidor responde com mensagem para a pessoa, detalhe só no log', () => {
    expect(indiceServidor).toContain('mensagemParaPessoa');
    // o detalhe cru só aparece dentro de logErroLP, nunca na resposta
    expect(indiceServidor).not.toMatch(/return json\([^)]*erro: detalhe/);
    expect(indiceServidor).toContain('erro: msgPessoa');
    expect(indiceServidor).toContain("const msg = mensagemParaPessoa(e, 'Revise os dados da página e tente de novo.');");
    expect(indiceServidor).not.toMatch(/return json\(200, \{ ok: false, erro: String/);
  });
  test('a tela de erro do app não mostra a mensagem crua', () => {
    expect(app).not.toContain('<p>${esc(erro.message)}</p>');
    expect(conta).not.toContain("m.replace(/^.*?ERROR:\\s*/, '')");
  });
});

describe('item 54: erros silenciosos no frontend', () => {
  test('"Copiado" só aparece se copiar de verdade', () => {
    expect(ui).toContain('Não copiou');
    expect(ui).toMatch(/return (true|false|ok)/);
    expect(app).toMatch(/await copiar\(/);
  });
  test('CSS de tela que falha sai do mapa para tentar de novo na próxima visita', () => {
    expect(ui).toMatch(/onerror[\s\S]*?cssCarregando\.delete\(href\)/);
  });
  test('eventos de uso conferem o erro do insert', () => {
    expect(uso).toMatch(/const \{ error \} = await sb\.from\('eventos_v3'\)\.insert\(lote\)/);
    expect(uso).toContain('console.warn');
  });
  test('salvos que falham ao carregar não viram "nada salvo"', () => {
    expect(conta).toContain('salvosErro');
    expect(salvos).toContain('salvosErro');
  });
  test('uso da IA confere o erro e avisa', () => {
    expect(ia).toMatch(/usoHoje[\s\S]*?if \(error\) throw/);
    expect(ia).toContain('Não deu para conferir o seu uso da IA');
  });
  test('topo e sinal registram a falha em vez de sumir em silêncio', () => {
    expect(sinal).toMatch(/catch \(erro\) \{[\s\S]*?console\.error\('Não deu para mostrar o cartão de sinal:'/);
    expect(topo).toContain('console.warn');
    expect(app).not.toContain('atualizarTopo().catch(() => {})');
  });
});

describe('versão e observações baixas do Pacote A', () => {
  test('landing usa a mesma versão de módulos do app', () => {
    const versaoApp = app.match(/const VERSAO = '(\d+)'/)[1];
    for (const m of landing.matchAll(/\?v=(\d+)/g)) expect(m[1]).toBe(versaoApp);
    expect(ler('index.html')).toContain(`landing.js?v=${versaoApp}`);
    expect(ler('app/index.html')).toContain(`app.js?v=${versaoApp}`);
  });
  test('o atalho da landing aparece no foco do teclado', () => {
    expect(ler('index.html')).toContain('class="sr pular" href="#principal"');
    expect(ler('assets/css/landing-v3.css')).toMatch(/\.pular:focus/);
    expect(ler('assets/css/landing-v3.min.css')).toContain('.pular:focus');
  });
  test('a rede de abertura avisa leitor de tela e foca o botão', () => {
    const entradaHtml = ler('app/index.html');
    expect(entradaHtml).toContain('role="alert"');
    expect(entradaHtml).toMatch(/querySelector\('#drive-falha-abertura button'\)\?\.focus\(\)/);
  });
});
