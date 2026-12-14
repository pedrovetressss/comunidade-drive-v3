// Decisões do Pedro depois da revisão de 2026-12-14 (item 50): conteúdo Pro
// fecha quando o servidor falhar, mostrando tentar de novo.
// Rodar: bun test testes/pacote-h-pro.test.js
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = new URL('..', import.meta.url).pathname;
const forbia = readFileSync(join(raiz, 'assets/js/telas/forbia.js'), 'utf8');
const conta = readFileSync(join(raiz, 'assets/js/conta.js'), 'utf8');

describe('item 50: conteúdo fecha quando o servidor falhar', () => {
  test('o veredito do servidor vem antes de abrir; falha devolve erro, não aberto', () => {
    const trecho = forbia.slice(forbia.indexOf('export async function abrirDireto'), forbia.indexOf('// Só explica um bloqueio real'));
    expect(trecho).toContain('C.abrir(tipo, ref)');
    expect(trecho).toContain('Promise.race'); // tempo limite da conferência
    expect(trecho).toContain("if (r?.permitido) return ''");
    expect(trecho).toContain("return 'erro'");
    // O fail-open antigo não volta: nada de abrir em segundo plano nem de
    // "o conteúdo segue aberto" quando a conferência falha.
    expect(trecho).not.toContain('C.abrir(tipo, ref).then');
    expect(forbia).not.toContain('o conteúdo segue aberto');
  });
  test('quem não espera conferência continua igual: Pro, já concluído, baú e missão', () => {
    const trecho = forbia.slice(forbia.indexOf('export async function abrirDireto'), forbia.indexOf('// Só explica um bloqueio real'));
    expect(trecho).toContain("if (C.pro()) return ''");
    expect(trecho).toContain("if (C.feito(tipo, ref)) return ''");
    expect(trecho).toContain("if (tipo === 'missao') return ''");
    expect(trecho).toContain("if (C.liberado(tipo, ref)) return ''");
    expect(trecho).toContain("if (pro) { bateuLimite(tipo, ref); return 'pro'; }");
    // Ordem dos atalhos: já concluído e liberado pelo baú entram direto,
    // antes da trava Pro, do cache de negado e da chamada ao servidor.
    const ordem = ["C.feito(tipo, ref)", "C.liberado(tipo, ref)", "if (pro)", "negadoPro.has(chave)", "C.abrir(tipo, ref)"].map((x) => trecho.indexOf(x));
    expect(ordem.every((v, i) => v >= 0 && (i === 0 || v > ordem[i - 1]))).toBe(true);
  });
  test('erro de conferência não registra métrica bateu_limite; só bloqueio Pro registra', () => {
    const trecho = forbia.slice(forbia.indexOf('export async function abrirDireto'), forbia.indexOf('// Só explica um bloqueio real'));
    // Dentro da conferência, bateuLimite só aparece no ramo motivo 'pro'.
    const conferencia = trecho.slice(trecho.indexOf('Promise.race'));
    expect(conferencia).toContain("if (r?.motivo === 'pro') { bateuLimite(tipo, ref);");
    expect((conferencia.match(/bateuLimite\(tipo, ref\)/g) || []).length).toBe(1);
  });
  test('a porta de erro usa o mesmo card e oferece tentar de novo', () => {
    const porta = forbia.slice(forbia.indexOf('export function porta'));
    expect(porta).toContain("estado === 'erro'");
    expect(porta).toContain('card porta');
    expect(porta).toContain('Tentar de novo');
    // A porta Pro aprovada não muda.
    expect(porta).toContain('Este conteúdo abre no Pro');
    expect(porta).toContain('Ver o Pro');
  });
  test('o veredito não espera a lista de acessos do dia', () => {
    const abrir = conta.slice(conta.indexOf('export async function abrir('), conta.indexOf('export async function abrirBau'));
    expect(abrir).toContain("rpc('acessos_hoje_v3').then");
    expect(abrir).not.toContain("E.acessos = await rpc('acessos_hoje_v3')");
  });
});
