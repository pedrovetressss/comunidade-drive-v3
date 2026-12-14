// Decisões do Pedro depois da revisão de 2026-12-14 (item 52): registro com
// briefing/prompt apaga com 2 dias, guardando só os dados do lead.
// Rodar: bun test --isolate supabase/functions/drive-on/pacote-h-retencao.test.ts
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const sql = readFileSync(join(import.meta.dir, '..', '..', 'final-aj7-retencao-prompt.sql'), 'utf8');
// Só as linhas que executam (sem os comentários que explicam o que fica).
const executa = sql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');

describe('item 52: retenção de 2 dias do prompt/briefing', () => {
  it('apaga só ia_prompt_resposta_v3 com mais de 2 dias, na hora e todo dia', () => {
    const deletes = executa.match(/delete from public\.(\w+)/g) || [];
    expect(deletes.length).toBe(2); // limpeza imediata + cron diário
    for (const d of deletes) expect(d).toBe('delete from public.ia_prompt_resposta_v3');
    expect(executa).toContain("criado_em < now() - interval '2 days'");
    expect(executa).toContain("cron.schedule('prompt-faxina-2-dias'");
  });
  it('não toca lead, cota nem custo agregado', () => {
    for (const tabela of ['profiles', 'ia_chamadas_v3', 'ia_uso_v3', 'carrossel_manha_v3', 'carrossel_rascunho_v3', 'chat_v3']) {
      expect(executa).not.toContain(`delete from public.${tabela}`);
      expect(executa).not.toContain(`update public.${tabela}`);
      expect(executa).not.toContain(`drop table`);
    }
  });
});
