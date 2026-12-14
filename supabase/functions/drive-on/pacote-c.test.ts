// Item 28 do Pacote C: erro interno cru não vai para a tela da pessoa;
// mensagem escrita para a pessoa continua indo, detalhe fica no log.
// briefing.ts não importa nada do projeto, então o teste é direto.
// Rodar: bun test --isolate supabase/functions/drive-on/pacote-c.test.ts
import { describe, expect, it } from 'bun:test';
import { erroParaPessoa, lerBriefing, mensagemParaPessoa } from './briefing.ts';

describe('item 28: mensagem para a pessoa', () => {
  it('erro interno (com HTML do formato) vira mensagem amigável', () => {
    const cru = new Error('formato montado com resto do exemplo: {{nome}} em …<section class="topo">…');
    const msg = mensagemParaPessoa(cru);
    expect(msg).not.toContain('<section');
    expect(msg).not.toContain('{{nome}}');
    expect(msg).toContain('Tente de novo');
  });

  it('erro de validação do briefing continua específico', () => {
    let erro: unknown;
    try { lerBriefing({}, [['briefing', 1200, true]]); } catch (e) { erro = e; }
    expect(mensagemParaPessoa(erro)).toBe('Preencha o campo "briefing".');
  });

  it('mensagem marcada para a pessoa passa inteira', () => {
    expect(mensagemParaPessoa(erroParaPessoa('Este estilo é Pro.'))).toBe('Este estilo é Pro.');
  });
});
