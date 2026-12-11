-- Comunidade DRIVE v3 · Fase 4 (item 12): progresso da geração de LP.
-- A Edge Function `drive-on` (service_role) grava o passo atual de cada
-- geração; o navegador só lê o seu (RLS) enquanto espera a resposta, porque
-- o sb.functions.invoke devolve uma resposta só e não dá para o servidor
-- empurrar o avanço pela mesma chamada. O id é o UUID que o navegador gera
-- e manda no corpo como `progresso_id`. Sem esta tabela, a geração continua
-- igual e o app mostra o texto fixo de antes (o registro nunca quebra a
-- geração e a consulta falha em silêncio no app).
create table if not exists public.ia_progresso_v3 (
  id            uuid primary key,
  user_id       uuid not null references auth.users (id) on delete cascade,
  etapa         text not null check (etapa in ('validando', 'preparando', 'escrevendo', 'fotos', 'montando', 'pronto', 'erro')),
  atualizado_em timestamptz not null default now()
);
create index if not exists ia_progresso_v3_user_atualizado on public.ia_progresso_v3 (user_id, atualizado_em desc);
alter table public.ia_progresso_v3 enable row level security;
revoke all on public.ia_progresso_v3 from anon, authenticated, public;
grant select on public.ia_progresso_v3 to authenticated;
drop policy if exists "ia progresso v3: ler o próprio" on public.ia_progresso_v3;
create policy "ia progresso v3: ler o próprio" on public.ia_progresso_v3 for select to authenticated using ((select auth.uid()) = user_id);
