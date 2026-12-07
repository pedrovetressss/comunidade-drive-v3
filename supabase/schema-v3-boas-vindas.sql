-- Comunidade DRIVE v3 · e-mail de boas-vindas (Etapa 6B)
-- Só ADITIVO: liga a extensão pg_net, cria 1 tabela, 1 função e 1 gatilho. Nada é apagado nem renomeado; v1 e v2 continuam iguais.
-- O gatilho só faz um pedido HTTP assíncrono para a Edge Function `boas-vindas`. Qualquer erro aqui é engolido:
-- o cadastro nunca falha por causa do e-mail.

create extension if not exists pg_net with schema extensions;

-- Uma linha por usuário que já recebeu (ou tentou receber) as boas-vindas. É a trava de idempotência.
create table if not exists public.boas_vindas_enviadas (
  user_id       uuid primary key,
  email         text not null,
  status        text not null,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.boas_vindas_enviadas enable row level security;
revoke all on public.boas_vindas_enviadas from anon, authenticated;

create or replace function public.tg_boas_vindas()
returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  -- conta com e-mail e que não é visitante: na criação ou quando o visitante vira conta
  if new.email is not null and coalesce(new.is_anonymous, false) = false
     and (tg_op = 'INSERT' or old.email is distinct from new.email or coalesce(old.is_anonymous, false) = true)
     and not exists (select 1 from public.boas_vindas_enviadas where user_id = new.id) then
    begin
      perform net.http_post(
        url     := 'https://sluvvqamblvdjutrbjbs.supabase.co/functions/v1/boas-vindas',
        body    := jsonb_build_object('user_id', new.id),
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 5000
      );
    exception when others then
      raise warning 'boas-vindas: %', sqlerrm;  -- nunca bloqueia o cadastro
    end;
  end if;
  return new;
end $$;
revoke execute on function public.tg_boas_vindas() from public, anon, authenticated;

drop trigger if exists boas_vindas_ao_criar_conta on auth.users;
create trigger boas_vindas_ao_criar_conta after insert or update of email, is_anonymous on auth.users
  for each row execute function public.tg_boas_vindas();
