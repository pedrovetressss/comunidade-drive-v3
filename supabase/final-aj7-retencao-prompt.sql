-- Comunidade DRIVE v3 · Ajustes 7 · Retenção do prompt/briefing: 2 dias.
-- Decisão do Pedro: registro com briefing/prompt apaga com 2 dias, guardando
-- só os dados do lead.
--
-- O que SAI (só isto): as linhas de ia_prompt_resposta_v3 com mais de 2 dias.
-- É a única tabela que guarda prompt e briefing em texto completo
-- (prompt_texto leva a instrução do sistema + o briefing da pessoa, com o
-- WhatsApp/Instagram que ela escreveu; resposta_texto leva a resposta crua).
--
-- O que FICA, de propósito:
-- - ia_chamadas_v3: registro agregado de cada chamada (user_id, tipo, estilo,
--   tokens, custo_usd, ok, ms) — é a prova de custo e de uso, sem texto nenhum.
-- - ia_uso_v3: contador de cota do dia.
-- - profiles, auth.users, quiz, assinaturas, salvos e progresso: dados do
--   lead/membro, intocados.
-- - carrossel_manha_v3.briefing: não é log, é a configuração ativa que a
--   pessoa Pro salvou para o rascunho de toda manhã; apagar quebraria o
--   recurso. carrossel_rascunho_v3.resultado é a entrega dela, também fica.
-- - chat_v3 já tem faxina própria de 1 dia (chat-faxina, final-aj3-ia.sql).
-- Pode rodar de novo: o cron é reagendado e a limpeza imediata só pega o
-- que já passou de 2 dias.
begin;

create extension if not exists pg_cron;

-- Limpeza imediata do que já passou do prazo no dia em que isto roda.
delete from public.ia_prompt_resposta_v3 where criado_em < now() - interval '2 days';

-- Faxina diária (06:40 UTC = 03:40 de Brasília, fora do horário de uso).
select cron.unschedule('prompt-faxina-2-dias') where exists (select 1 from cron.job where jobname = 'prompt-faxina-2-dias');
select cron.schedule('prompt-faxina-2-dias', '40 6 * * *',
  $$delete from public.ia_prompt_resposta_v3 where criado_em < now() - interval '2 days'$$);

commit;
