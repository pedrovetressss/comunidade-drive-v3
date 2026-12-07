-- =====================================================================
-- Comunidade DRIVE · mudanças da versão 2 (rodar DEPOIS de schema.sql)
-- Tudo aditivo: a versão 1 continua funcionando com o mesmo banco.
-- =====================================================================

-- ---------- 1. Escudo de sequência (1 a cada 7 dias seguidos, no máximo 2) ----------
alter table public.profiles add column if not exists escudos integer not null default 0;
do $$ begin
  alter table public.profiles add constraint escudos_faixa check (escudos between 0 and 2);
exception when duplicate_object then null; end $$;

-- ---------- 2. Entregável da missão (link ou descrição curta) ----------
alter table public.progress add column if not exists evidencia text;
do $$ begin
  alter table public.progress add constraint evidencia_so_missao
    check (evidencia is null or (tipo = 'missao' and char_length(evidencia) between 3 and 600));
exception when duplicate_object then null; end $$;

-- ---------- 3. Sequência: o dia conta com aula, guia ou missão; escudo cobre dias perdidos ----------
create or replace function public.registrar_dia() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_hoje date := public.hoje_br();
  v_ultimo date; v_streak int; v_escudos int; v_novo int; v_perdidos int;
  v_bonus boolean := false; v_usou int := 0; v_ganhou boolean := false;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if not exists (select 1 from public.progress p where p.user_id = v_uid and p.tipo in ('aula', 'missao', 'guia')
                  and (p.feito_em at time zone 'America/Sao_Paulo')::date = v_hoje) then
    raise exception 'Conclua uma aula, um guia ou uma missão hoje para contar o dia.';
  end if;
  select ultimo_dia_streak, streak, escudos into v_ultimo, v_streak, v_escudos
    from public.profiles where id = v_uid for update;
  if v_ultimo = v_hoje then
    return jsonb_build_object('streak', v_streak, 'novo_dia', false, 'bonus', false, 'escudos', v_escudos, 'escudos_usados', 0, 'ganhou_escudo', false);
  end if;
  v_perdidos := case when v_ultimo is null then null else v_hoje - v_ultimo - 1 end;
  if v_perdidos = 0 then
    v_novo := v_streak + 1;
  elsif v_perdidos between 1 and v_escudos and v_streak > 0 then
    v_novo := v_streak + 1; v_usou := v_perdidos; v_escudos := v_escudos - v_perdidos;
  else
    v_novo := 1;
  end if;
  if v_novo % 7 = 0 then
    v_bonus := true;
    if v_escudos < 2 then v_escudos := v_escudos + 1; v_ganhou := true; end if;
  end if;
  update public.profiles
     set streak = v_novo, melhor_streak = greatest(melhor_streak, v_novo), ultimo_dia_streak = v_hoje, escudos = v_escudos
   where id = v_uid;
  insert into public.xp_events (user_id, tipo, ref) values (v_uid, 'streak', v_hoje::text) on conflict do nothing;
  if v_bonus then
    insert into public.xp_events (user_id, tipo, ref) values (v_uid, 'streak7', v_hoje::text) on conflict do nothing;
  end if;
  return jsonb_build_object('streak', v_novo, 'novo_dia', true, 'bonus', v_bonus, 'escudos', v_escudos,
                            'escudos_usados', v_usou, 'ganhou_escudo', v_ganhou);
end $$;

-- ---------- 4. Badges conferidos no servidor (o navegador não consegue se dar badge) ----------
create or replace function public.validar_badge() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_ok boolean := false; v_slug text; v_total int; v_feitos int;
  v_melhor int; v_plano text;
  conta_tipo constant text := 'select count(*) from public.progress where user_id = $1 and tipo = $2';
  v_n int;
begin
  if v_uid is null then return new; end if;  -- SQL Editor / service role: liberação manual
  new.user_id := v_uid;
  new.ganho_em := now();
  select melhor_streak, plano into v_melhor, v_plano from public.profiles where id = v_uid;
  if new.badge in ('primeiro-passo', 'construtor', 'fabrica', 'curador', 'open-source') then
    execute conta_tipo into v_n using v_uid,
      case new.badge when 'primeiro-passo' then 'aula' when 'curador' then 'guia' when 'open-source' then 'biblioteca' else 'missao' end;
    v_ok := v_n >= case new.badge when 'primeiro-passo' then 1 when 'construtor' then 5 when 'fabrica' then 20 else 10 end;
  elsif new.badge = 'diagnosticado' then
    v_ok := exists (select 1 from public.quiz_results q where q.user_id = v_uid);
  elsif new.badge = 'semana-em-chamas' then v_ok := v_melhor >= 7;
  elsif new.badge = 'mes-de-ferro' then v_ok := v_melhor >= 30;
  elsif new.badge = 'nivel-pleno' then
    v_ok := exists (select 1 from public.quiz_results q where q.user_id = v_uid and q.nivel in ('Pleno', 'Avançado'));
  elsif new.badge = 'nivel-avancado' then
    v_ok := exists (select 1 from public.quiz_results q where q.user_id = v_uid and q.nivel = 'Avançado');
  elsif new.badge = 'pro' then v_ok := v_plano = 'pro';
  elsif new.badge like 'trilha-%' then
    v_slug := substr(new.badge, 8);
    select count(*) into v_total from public.catalogo c where c.trilha = v_slug and c.tipo in ('aula', 'missao');
    select count(*) into v_feitos from public.progress p
      join public.catalogo c on c.tipo = p.tipo and c.ref = p.ref
     where p.user_id = v_uid and c.trilha = v_slug and c.tipo in ('aula', 'missao');
    v_ok := v_total > 0 and v_feitos >= v_total;
  end if;
  if not v_ok then raise exception 'Badge ainda não conquistado: %', new.badge; end if;
  return new;
end $$;

drop trigger if exists validar_badge on public.badges;
create trigger validar_badge before insert on public.badges
  for each row execute function public.validar_badge();

-- ---------- 5. Sua posição no ranking e quem está logo acima ----------
create or replace function public.minha_posicao(p_periodo text default 'total') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_inicio timestamptz := (date_trunc('week', public.hoje_br())::timestamp at time zone 'America/Sao_Paulo');
  v_meu bigint; v_pos bigint; v_total bigint; v_acima_nome text; v_acima_xp bigint;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if (select visitante from public.profiles where id = v_uid) then
    return jsonb_build_object('visitante', true);
  end if;
  with t as (
    select x.user_id, sum(x.pontos)::bigint as xp
      from public.xp_events x join public.profiles p on p.id = x.user_id
     where p_periodo = 'semana' and x.criado_em >= v_inicio and not p.visitante
     group by x.user_id
    union all
    select p.id, p.xp::bigint from public.profiles p
     where p_periodo <> 'semana' and p.xp > 0 and not p.visitante
  ), eu as (select coalesce((select t.xp from t where t.user_id = v_uid), 0) as xp),
  acima as (
    select p.nome, t.xp from t join public.profiles p on p.id = t.user_id, eu
     where t.xp > eu.xp order by t.xp asc, p.nome limit 1)
  select eu.xp, (select count(*) from t), (select count(*) + 1 from t where t.xp > eu.xp),
         (select a.nome from acima a), (select a.xp from acima a)
    into v_meu, v_total, v_pos, v_acima_nome, v_acima_xp
    from eu;
  return jsonb_build_object('visitante', false, 'xp', v_meu, 'posicao', case when v_meu > 0 then v_pos end,
                            'total', v_total, 'acima_nome', v_acima_nome, 'acima_xp', v_acima_xp,
                            'faltam', case when v_acima_xp is not null then v_acima_xp - v_meu + 1 end);
end $$;

-- ---------- Permissões ----------
revoke execute on function public.validar_badge() from public, anon, authenticated;
revoke execute on function public.minha_posicao(text) from public, anon;
grant execute on function public.minha_posicao(text) to authenticated;
revoke execute on function public.registrar_dia() from public, anon;
grant execute on function public.registrar_dia() to authenticated;
