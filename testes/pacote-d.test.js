// Regressões do Pacote D da revisão de 2026-12-14 (itens 21, 30, 31 e 32 no
// navegador; 25, 27 e 33 têm teste de comportamento no servidor).
// Rodar: bun test testes/pacote-d.test.js
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const ler = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const app = ler('assets/js/app.js');
const jornada = ler('assets/js/telas/jornada.js');
const lista = ler('assets/js/telas/lista.js');
const planos = ler('assets/js/telas/planos.js');
const ia = ler('assets/js/telas/ia.js');

describe('item 21: etapas e filtro por conta, sem vazar e sem perder progresso', () => {
  test('etapas moram na chave da conta (lembrar/lembrado), não numa chave única', () => {
    expect(jornada).toContain("C.lembrado('etapas')");
    expect(jornada).toContain("C.lembrar('etapas'");
    expect(jornada).not.toMatch(/localStorage\.setItem\(CHAVE_ETAPAS/);
  });
  test('progresso antigo da chave única migra para a conta e a chave antiga sai', () => {
    expect(jornada).toContain("localStorage.getItem(CHAVE_ETAPAS_LEGADA)");
    expect(jornada).toContain('localStorage.removeItem(CHAVE_ETAPAS_LEGADA)');
  });
  test('filtro salvo leva o id da conta na chave', () => {
    expect(lista).toMatch(/drive-filtro:\$\{C\.E\.usuario\?\.id \|\| 'anon'\}:\$\{hash\}/);
  });
});

describe('item 30: destino pós-login aceita ? e ponto, sem virar redirecionamento externo', () => {
  test('a conferência do destino aceita interrogação e ponto', () => {
    const bloco = app.slice(app.indexOf('const DESTINO'), app.indexOf('// ---------- Voltar'));
    expect(bloco).toContain('destinoValido');
    expect(bloco).toMatch(/\\\?/);
    expect(bloco).not.toContain('/^#\\/[\\w/-]+$/');
  });
  test('destino externo ou com travessia não passa', () => {
    const bloco = app.slice(app.indexOf('function destinoValido'), app.indexOf('function guardarDestino'));
    expect(bloco).toContain("startsWith('#/')");
    expect(bloco).toMatch(/\.\./); // barra ".."
    expect(bloco).toMatch(/:/); // barra esquema (http:, javascript:)
  });
});

describe('item 31: menu acende nas telas certas e #/season/<jornada> existe', () => {
  test('temporada acende Em alta; creditos e bem-vindo-pro acendem Você', () => {
    const bloco = app.slice(app.indexOf('function secaoAtiva'), app.indexOf('// ---------- Shell'));
    expect(bloco).toMatch(/secao === 'temporada'.*return 'em-alta'/);
    expect(bloco).toMatch(/'creditos'.*'bem-vindo-pro'.*return 'voce'/);
  });
  test('#/season/<jornada> e #/season/<jornada>/<n> levam à jornada certa', () => {
    expect(app).toMatch(/#\\\/season\\\/\(\[\\w-\]\+\)/);
    expect(app).toContain('#/jornada/${id}');
  });
});

describe('item 32: confirmar pagamento para após o prazo, com saída', () => {
  test('a consulta tem prazo e para de consultar ao vencer', () => {
    expect(planos).toContain('PRAZO_CONFIRMAR_MS');
    const bloco = planos.slice(planos.indexOf('export async function bemVindoPro'));
    expect(bloco).toMatch(/Date\.now\(\) - inicio > PRAZO_CONFIRMAR_MS[\s\S]*?parar\(\)/);
    expect(bloco).toContain('clearInterval(espera)');
  });
  test('ao parar, mostra a saída (suporte e conferir de novo) e sair da tela limpa o relógio', () => {
    const bloco = planos.slice(planos.indexOf('export async function bemVindoPro'));
    expect(bloco).toContain('bv-demora');
    expect(bloco).toContain('data-conferir-de-novo');
    expect(bloco).toMatch(/sinal\?\.addEventListener\('abort'/);
  });
});

describe('item 33 (tela): conversa não salva avisa, não some em silêncio', () => {
  test('o chat mostra o aviso que o servidor manda quando o histórico falha', () => {
    expect(ia).toContain('if (r.aviso) toast(r.aviso');
  });
});
