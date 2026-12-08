-- Comunidade DRIVE v3 · aviso das 21h pela notificação do navegador (parte 3.3, lote 4). Sem e-mail.
-- Só ADITIVO: 1 tabela, 3 funções e 1 agendamento. Roda na 4.4, depois do deploy da Edge Function `aviso-21h`
-- (--no-verify-jwt) e dos secrets AVISO_21H_SEGREDO, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT (estão no .env).
-- Antes de rodar: guarde o mesmo AVISO_21H_SEGREDO no Vault
--   select vault.create_secret('<AVISO_21H_SEGREDO do .env>', 'aviso_21h_chave');

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Um aparelho (navegador) por linha. Quem desliga o aviso ou troca de aparelho apaga a linha.
create table if not exists public.push_v3 (
  endpoint  text primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  p256dh    text not null,
  auth      text not null,
  criado_em timestamptz not null default now()
);
create index if not exists push_v3_user on public.push_v3 (user_id);
alter table public.push_v3 enable row level security;
revoke all on public.push_v3 from anon, authenticated;

create or replace function public.salvar_push_v3(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'Inscrição inválida.';
  end if;
  insert into public.push_v3 (endpoint, user_id, p256dh, auth) values (p_endpoint, v_uid, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = v_uid, p256dh = excluded.p256dh, auth = excluded.auth, criado_em = now();
end $$;

create or replace function public.apagar_push_v3(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_v3 where endpoint = p_endpoint and user_id = auth.uid();
$$;
revoke execute on function public.salvar_push_v3(text, text, text), public.apagar_push_v3(text) from public, anon;
grant execute on function public.salvar_push_v3(text, text, text), public.apagar_push_v3(text) to authenticated;

-- Quem recebe hoje: tem sequência e ainda não fez missão hoje (horário de Brasília). Só o servidor lê.
create or replace function public.aviso_21h_lista_v3() returns table (endpoint text, p256dh text, auth text, streak int)
language sql stable security definer set search_path = '' as $$
  select s.endpoint, s.p256dh, s.auth, p.streak
    from public.push_v3 s join public.profiles p on p.id = s.user_id
   where coalesce(p.streak, 0) > 0 and p.ultimo_dia_streak is distinct from public.hoje_br()
$$;
revoke execute on function public.aviso_21h_lista_v3() from public, anon, authenticated;
grant execute on function public.aviso_21h_lista_v3() to service_role;

-- 21h em Brasília = 00h UTC
select cron.unschedule('aviso-21h') where exists (select 1 from cron.job where jobname = 'aviso-21h');
select cron.schedule('aviso-21h', '0 0 * * *', $cron$
  select net.http_post(
    url     := 'https://sluvvqamblvdjutrbjbs.supabase.co/functions/v1/aviso-21h',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization',
                 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'aviso_21h_chave')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 30000);
$cron$);
