-- Comunidade DRIVE v3 · gerador de carrossel e o rascunho de toda manhã com aprovação (parte 3.5). Só ADITIVO.
-- Roda na 4.4, depois de final-aj3-ia.sql e do deploy da drive-on com o secret CARROSSEL_MANHA_SEGREDO (está no .env).
-- Antes de rodar: guarde o mesmo valor no Vault
--   select vault.create_secret('<CARROSSEL_MANHA_SEGREDO do .env>', 'carrossel_manha_chave');

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- O registro de chamadas aceita o tipo 'carrossel'. No Free, há 1 geração diária por tipo, além dos bônus; no Pro, 10 no total.
alter table public.ia_chamadas_v3 drop constraint if exists ia_chamadas_v3_tipo_check;
alter table public.ia_chamadas_v3 add constraint ia_chamadas_v3_tipo_check check (tipo in ('chat', 'lp', 'posts', 'motion', 'carrossel'));

-- O briefing da manhã (1 por pessoa) e os rascunhos (1 por pessoa e dia). Só o Pro liga; a pessoa só lê os dela.
create table if not exists public.carrossel_manha_v3 (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  briefing  jsonb not null,
  ativo     boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists public.carrossel_rascunho_v3 (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  dia       date not null default public.hoje_br(),
  status    text not null default 'gerando' check (status in ('gerando', 'rascunho', 'aprovado', 'descartado', 'falhou')),
  resultado jsonb,
  erro      text,
  criado_em timestamptz not null default now(),
  unique (user_id, dia)
);
alter table public.carrossel_manha_v3 enable row level security;
alter table public.carrossel_rascunho_v3 enable row level security;
revoke all on public.carrossel_manha_v3, public.carrossel_rascunho_v3 from anon, authenticated;
grant select on public.carrossel_manha_v3, public.carrossel_rascunho_v3 to authenticated;
drop policy if exists carrossel_manha_dono on public.carrossel_manha_v3;
create policy carrossel_manha_dono on public.carrossel_manha_v3 for select to authenticated using (user_id = auth.uid());
drop policy if exists carrossel_rascunho_dono on public.carrossel_rascunho_v3;
create policy carrossel_rascunho_dono on public.carrossel_rascunho_v3 for select to authenticated using (user_id = auth.uid());

-- Ligar, trocar o briefing ou desligar (desligar não precisa ser Pro)
create or replace function public.carrossel_manha_salvar_v3(p_briefing jsonb, p_ativo boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_plano text; v_admin boolean; v_pro_ate timestamptz;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if not p_ativo then update public.carrossel_manha_v3 set ativo = false where user_id = v_uid; return; end if;
  select plano, is_admin, pro_ate into v_plano, v_admin, v_pro_ate from public.profiles where id = v_uid;
  if not (coalesce(v_plano = 'pro', false) or coalesce(v_admin, false) or coalesce(v_pro_ate > now(), false)) then
    raise exception 'O carrossel de toda manhã é do Pro.';
  end if;
  if jsonb_typeof(p_briefing) <> 'object' or length(p_briefing::text) > 3000 then raise exception 'Briefing inválido.'; end if;
  insert into public.carrossel_manha_v3 (user_id, briefing, ativo) values (v_uid, p_briefing, true)
  on conflict (user_id) do update set briefing = excluded.briefing, ativo = true;
end $$;

-- Aprovar ou descartar o rascunho do dia
create or replace function public.carrossel_rascunho_marcar_v3(p_id bigint, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_status not in ('aprovado', 'descartado') then raise exception 'Status inválido.'; end if;
  update public.carrossel_rascunho_v3 set status = p_status where id = p_id and user_id = auth.uid() and status in ('rascunho', 'aprovado', 'descartado');
end $$;
revoke execute on function public.carrossel_manha_salvar_v3(jsonb, boolean), public.carrossel_rascunho_marcar_v3(bigint, text) from public, anon;
grant execute on function public.carrossel_manha_salvar_v3(jsonb, boolean), public.carrossel_rascunho_marcar_v3(bigint, text) to authenticated;

-- A fila da manhã: a cada 10 min, das 7h às 8h50 de Brasília, até 3 pessoas Pro sem rascunho hoje.
-- A linha 'gerando' entra antes da chamada, então a próxima rodada não pega a mesma pessoa.
create or replace function public.carrossel_manha_rodar_v3() returns int
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in
    select m.user_id from public.carrossel_manha_v3 m join public.profiles p on p.id = m.user_id
     where m.ativo and (p.plano = 'pro' or p.is_admin or p.pro_ate > now())
       and not exists (select 1 from public.carrossel_rascunho_v3 x where x.user_id = m.user_id and x.dia = public.hoje_br())
     order by m.criado_em limit 3
  loop
    insert into public.carrossel_rascunho_v3 (user_id) values (r.user_id) on conflict (user_id, dia) do nothing;
    perform net.http_post(
      url     := 'https://sluvvqamblvdjutrbjbs.supabase.co/functions/v1/drive-on',
      headers := jsonb_build_object('Content-Type', 'application/json',
                   'x-drive-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'carrossel_manha_chave')),
      body    := jsonb_build_object('acao', 'carrossel-manha', 'uid', r.user_id,
                   'id', (select id from public.carrossel_rascunho_v3 where user_id = r.user_id and dia = public.hoje_br())),
      timeout_milliseconds := 150000);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.carrossel_manha_rodar_v3() from public, anon, authenticated;

-- 7h a 8h50 em Brasília = 10h a 11h50 UTC
select cron.unschedule('carrossel-manha') where exists (select 1 from cron.job where jobname = 'carrossel-manha');
select cron.schedule('carrossel-manha', '*/10 10-11 * * *', $cron$ select public.carrossel_manha_rodar_v3(); $cron$);
