// Decisões do Pedro depois da revisão de 2026-12-14 (item 52): registro com
// briefing/prompt apaga com 2 dias, guardando só os dados do lead.
// Rodar: bun test --isolate supabase/functions/drive-on/pacote-h-retencao.test.ts
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const sql = readFileSync(join(import.meta.dir, '..', '..', 'final-aj7-retencao-prompt.sql'), 'utf8');
// Só as linhas que executam (sem os comentários que explicam o que fica).
const executa = sql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
// O único comando destrutivo permitido, inteiro: alvo + corte de 2 dias.
const DELETE_PERMITIDO = /delete\s+from\s+public\.ia_prompt_resposta_v3\s+where\s+criado_em\s*<\s*now\(\)\s*-\s*interval\s*'2 days'/gi;

describe('item 52: retenção de 2 dias do prompt/briefing', () => {
  it('cada delete, um por um, mira só ia_prompt_resposta_v3 com corte de 2 dias', () => {
    // Dois comandos: a limpeza imediata e a faxina diária do cron.
    const permitidos = executa.match(DELETE_PERMITIDO) || [];
    expect(permitidos.length).toBe(2);
    for (const comando of permitidos) {
      expect(comando.toLowerCase()).toContain('delete from public.ia_prompt_resposta_v3');
      expect(comando.toLowerCase()).toContain("criado_em < now() - interval '2 days'");
    }
    // Nenhum delete a mais escondido (sem alvo ou sem corte): o total de
    // ocorrências da palavra delete é exatamente o dos comandos permitidos.
    expect((executa.match(/\bdelete\b/gi) || []).length).toBe(2);
  });
  it('a faxina diária roda às 03:40 de Brasília (40 6 UTC), todo dia', () => {
    expect(executa).toContain("cron.schedule('prompt-faxina-2-dias', '40 6 * * *'");
  });
  it('fora do delete permitido, nenhum delete/update/truncate/drop em lugar nenhum', () => {
    // Proibição genérica e insensível a maiúsculas: tirando os dois deletes
    // permitidos, não sobra comando destrutivo nenhum — em tabela de lead,
    // cota, custo ou qualquer outra.
    const resto = executa.replace(DELETE_PERMITIDO, '');
    expect(resto).not.toMatch(/\b(delete|update|truncate|drop)\b/i);
    for (const tabela of ['profiles', 'ia_chamadas_v3', 'ia_uso_v3', 'carrossel_manha_v3', 'carrossel_rascunho_v3', 'chat_v3']) {
      expect(executa.toLowerCase()).not.toContain(`delete from public.${tabela}`);
      expect(executa.toLowerCase()).not.toContain(`update public.${tabela}`);
    }
  });
});
