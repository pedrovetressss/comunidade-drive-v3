-- =====================================================================
-- Comunidade DRIVE · banco de dados (Supabase / Postgres)
-- Rode este arquivo inteiro no SQL Editor do projeto e depois o seed.sql.
-- Todas as tabelas com RLS. O site usa só a chave publicável (anon).
-- XP, limite diário, streak e ranking são calculados no banco, não no navegador.
-- =====================================================================

-- ---------- Funções de apoio (fuso de Brasília) ----------
create or replace function public.hoje_br() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

create or replace function public.semana_br() returns text
language sql stable set search_path = '' as $$
  select to_char((now() at time zone 'America/Sao_Paulo')::date, 'IYYY-"S"IW')
$$;

-- ---------- 1. Perfis ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default 'Membro DRIVE' check (char_length(nome) between 1 and 60),
  plano text not null default 'free' check (plano in ('free','pro')),
  nivel_ia text check (nivel_ia in ('Básico','Pleno','Avançado')),
  trilha_recomendada text check (char_length(trilha_recomendada) <= 80),
  onboarding_ok boolean not null default false,
  xp integer not null default 0,
  streak integer not null default 0,
  melhor_streak integer not null default 0,
  ultimo_dia_streak date,
  visitante boolean not null default false,
  criado_em timestamptz not null default now()
);

-- ---------- 2. Catálogo: o que vale XP (seed.sql, gerado de trilhas.json e guias.json) ----------
create table if not exists public.catalogo (
  tipo text not null check (tipo in ('aula','missao','guia','trilha','quiz')),
  ref text not null,
  trilha text,
  pontos integer not null check (pontos > 0),
  primary key (tipo, ref)
);

-- ---------- 3. Progresso ----------
create table if not exists public.progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('aula','missao','guia','biblioteca')),
  ref text not null check (char_length(ref) between 1 and 160),
  feito_em timestamptz not null default now(),
  primary key (user_id, tipo, ref)
);

-- ---------- 4. Eventos de XP (um por usuário + tipo + referência) ----------
create table if not exists public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null,
  ref text not null,
  pontos integer not null default 0,
  criado_em timestamptz not null default now(),
  unique (user_id, tipo, ref)
);

-- ---------- 5. Badges ----------
create table if not exists public.badges (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  badge text not null check (badge ~ '^[a-z0-9-]{2,60}$'),
  ganho_em timestamptz not null default now(),
  primary key (user_id, badge)
);

-- ---------- 6. Resultados do diagnóstico de nível ----------
create table if not exists public.quiz_results (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pontos integer not null check (pontos between 0 and 33),
  nivel text not null check (nivel in ('Básico','Pleno','Avançado')),
  dimensoes jsonb not null,
  trilha text not null check (char_length(trilha) <= 80),
  respostas jsonb not null,
  criado_em timestamptz not null default now()
);

-- ---------- 7. Acessos do dia (freemium) ----------
create table if not exists public.acessos_diarios (
  user_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  ref text not null,
  primary key (user_id, dia, ref)
);

-- ---------- RLS ----------
alter table public.profiles        enable row level security;
alter table public.catalogo        enable row level security;
alter table public.progress        enable row level security;
alter table public.xp_events       enable row level security;
alter table public.badges          enable row level security;
alter table public.quiz_results    enable row level security;
alter table public.acessos_diarios enable row level security;

drop policy if exists "perfil: ler o próprio" on public.profiles;
create policy "perfil: ler o próprio" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "perfil: editar o próprio" on public.profiles;
create policy "perfil: editar o próprio" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "catálogo: leitura" on public.catalogo;
create policy "catálogo: leitura" on public.catalogo for select to authenticated using (true);

drop policy if exists "progresso: ler o próprio" on public.progress;
create policy "progresso: ler o próprio" on public.progress for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "progresso: gravar o próprio" on public.progress;
create policy "progresso: gravar o próprio" on public.progress for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "xp: ler o próprio" on public.xp_events;
create policy "xp: ler o próprio" on public.xp_events for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "xp: gravar o próprio" on public.xp_events;
create policy "xp: gravar o próprio" on public.xp_events for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "badges: ler os próprios" on public.badges;
create policy "badges: ler os próprios" on public.badges for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "badges: gravar os próprios" on public.badges;
create policy "badges: gravar os próprios" on public.badges for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "quiz: ler os próprios" on public.quiz_results;
create policy "quiz: ler os próprios" on public.quiz_results for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "quiz: gravar os próprios" on public.quiz_results;
create policy "quiz: gravar os próprios" on public.quiz_results for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "acessos: ler os próprios" on public.acessos_diarios;
create policy "acessos: ler os próprios" on public.acessos_diarios for select to authenticated using ((select auth.uid()) = user_id);

-- ---------- Permissões: o navegador só lê o que é seu e grava o mínimo ----------
revoke all on public.profiles, public.catalogo, public.progress, public.xp_events,
              public.badges, public.quiz_results, public.acessos_diarios from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (nome, nivel_ia, trilha_recomendada, onboarding_ok) on public.profiles to authenticated;
grant select on public.catalogo to authenticated;
grant select, insert on public.progress, public.xp_events, public.badges, public.quiz_results to authenticated;
grant select on public.acessos_diarios to authenticated;

-- ---------- Trigger: perfil criado junto com o usuário ----------
create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nome, visitante)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data->>'nome'), 60), ''),
             case when coalesce(new.is_anonymous, false) then 'Visitante' else 'Membro DRIVE' end),
    coalesce(new.is_anonymous, false)
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- Visitante que vira conta com e-mail deixa de ser visitante
create or replace function public.atualizar_visitante() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(old.is_anonymous, false) and not coalesce(new.is_anonymous, false) then
    update public.profiles set visitante = false where id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists ao_atualizar_usuario on auth.users;
create trigger ao_atualizar_usuario after update of is_anonymous on auth.users
  for each row execute function public.atualizar_visitante();

-- ---------- Missão semanal (rodízio pelo número da semana) ----------
-- 0: 5 aulas em 3 dias diferentes · 1: 2 missões · 2: 3 guias lidos · 3: missão da trilha Diagnóstico de empresa
create or replace function public.missao_semanal_de(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_hoje date := public.hoje_br();
  v_inicio date := date_trunc('week', v_hoje)::date;
  v_idx int := (extract(week from v_hoje)::int - 1) % 4;
  v_prog int := 0; v_meta int; v_extra int := 0; v_ok boolean;
begin
  if auth.uid() is not null and p_user is distinct from auth.uid() then
    raise exception 'Sem permissão.';
  end if;
  if v_idx = 0 then
    v_meta := 5;
    select count(*), count(distinct (p.feito_em at time zone 'America/Sao_Paulo')::date)
      into v_prog, v_extra
      from public.progress p
     where p.user_id = p_user and p.tipo = 'aula'
       and (p.feito_em at time zone 'America/Sao_Paulo')::date >= v_inicio;
    v_ok := v_prog >= 5 and v_extra >= 3;
  elsif v_idx = 1 then
    v_meta := 2;
    select count(*) into v_prog from public.progress p
     where p.user_id = p_user and p.tipo = 'missao'
       and (p.feito_em at time zone 'America/Sao_Paulo')::date >= v_inicio;
    v_ok := v_prog >= 2;
  elsif v_idx = 2 then
    v_meta := 3;
    select count(*) into v_prog from public.progress p
     where p.user_id = p_user and p.tipo = 'guia'
       and (p.feito_em at time zone 'America/Sao_Paulo')::date >= v_inicio;
    v_ok := v_prog >= 3;
  else
    v_meta := 1;
    -- missão da trilha 15 nesta semana; quem já fez as 3 antes vale qualquer missão da semana
    select count(*) into v_prog from public.progress p
     where p.user_id = p_user and p.tipo = 'missao' and p.ref like 'diagnostico-empresa/%'
       and (p.feito_em at time zone 'America/Sao_Paulo')::date >= v_inicio;
    if v_prog = 0 and (select count(*) from public.progress p
                        where p.user_id = p_user and p.tipo = 'missao'
                          and p.ref like 'diagnostico-empresa/%') >= 3 then
      select count(*) into v_prog from public.progress p
       where p.user_id = p_user and p.tipo = 'missao'
         and (p.feito_em at time zone 'America/Sao_Paulo')::date >= v_inicio;
    end if;
    v_ok := v_prog >= 1;
  end if;
  return jsonb_build_object(
    'semana', public.semana_br(), 'indice', v_idx, 'progresso', least(v_prog, v_meta),
    'meta', v_meta, 'dias', v_extra, 'cumprida', v_ok,
    'resgatada', exists (select 1 from public.xp_events x where x.user_id = p_user
                         and x.tipo = 'semanal' and x.ref = public.semana_br()));
end $$;

create or replace function public.missao_semanal() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.missao_semanal_de(auth.uid())
$$;

-- ---------- Trigger: valida o XP no servidor (pontos vêm do catálogo, nunca do navegador) ----------
create or replace function public.validar_xp() returns trigger
language plpgsql set search_path = '' as $$
declare v_pontos int; v_total int; v_feitos int;
begin
  if current_user in ('authenticated', 'anon') then
    new.user_id := auth.uid();
    if new.user_id is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
    if new.tipo in ('streak', 'streak7') then raise exception 'Tipo de XP reservado ao sistema.'; end if;
  end if;
  new.criado_em := now();

  if new.tipo in ('aula', 'missao', 'guia', 'trilha', 'quiz') then
    select c.pontos into v_pontos from public.catalogo c where c.tipo = new.tipo and c.ref = new.ref;
    if v_pontos is null then raise exception 'Referência de XP inválida: % %', new.tipo, new.ref; end if;
    new.pontos := v_pontos;

    if new.tipo in ('aula', 'missao', 'guia') and not exists (
      select 1 from public.progress p where p.user_id = new.user_id and p.tipo = new.tipo and p.ref = new.ref) then
      raise exception 'Conclua antes de ganhar o XP.';
    end if;

    if new.tipo = 'trilha' then
      select count(*) into v_total from public.catalogo c where c.trilha = new.ref and c.tipo in ('aula', 'missao');
      select count(*) into v_feitos from public.progress p
        join public.catalogo c on c.tipo = p.tipo and c.ref = p.ref
       where p.user_id = new.user_id and c.trilha = new.ref and c.tipo in ('aula', 'missao');
      if v_total = 0 or v_feitos < v_total then raise exception 'Trilha ainda incompleta.'; end if;
    end if;

    if new.tipo = 'quiz' and not exists (select 1 from public.quiz_results q where q.user_id = new.user_id) then
      raise exception 'Faça o diagnóstico antes.';
    end if;

  elsif new.tipo = 'semanal' then
    if new.ref <> public.semana_br() then raise exception 'Missão semanal fora da semana.'; end if;
    if not (public.missao_semanal_de(new.user_id)->>'cumprida')::boolean then
      raise exception 'Missão semanal ainda não cumprida.';
    end if;
    new.pontos := 150;
  elsif new.tipo = 'streak' then
    new.pontos := 10;
  elsif new.tipo = 'streak7' then
    new.pontos := 70;
  else
    raise exception 'Tipo de XP inválido: %', new.tipo;
  end if;
  return new;
end $$;

drop trigger if exists validar_xp on public.xp_events;
create trigger validar_xp before insert on public.xp_events
  for each row execute function public.validar_xp();

-- Soma o XP no perfil
create or replace function public.somar_xp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set xp = xp + new.pontos where id = new.user_id;
  return null;
end $$;

drop trigger if exists somar_xp on public.xp_events;
create trigger somar_xp after insert on public.xp_events
  for each row execute function public.somar_xp();

-- ---------- Trigger: valida o progresso ----------
create or replace function public.validar_progresso() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.user_id := coalesce(auth.uid(), new.user_id);
  new.feito_em := now();
  if new.tipo in ('aula', 'missao', 'guia') then
    if not exists (select 1 from public.catalogo c where c.tipo = new.tipo and c.ref = new.ref) then
      raise exception 'Conteúdo inexistente: % %', new.tipo, new.ref;
    end if;
    -- aula e guia só contam se foram liberados (limite diário do plano Free)
    if new.tipo in ('aula', 'guia') and not exists (
      select 1 from public.acessos_diarios a where a.user_id = new.user_id and a.ref = new.tipo || ':' || new.ref) then
      raise exception 'Abra o conteúdo antes de concluir.';
    end if;
  elsif new.tipo = 'biblioteca' then
    if new.ref !~ '^[A-Za-z0-9_.-]+(/[A-Za-z0-9_.-]+){1,2}$' then raise exception 'Item de biblioteca inválido.'; end if;
  end if;
  return new;
end $$;

drop trigger if exists validar_progresso on public.progress;
create trigger validar_progresso before insert on public.progress
  for each row execute function public.validar_progresso();

-- ---------- Trigger: o diagnóstico de nível atualiza o perfil ----------
create or replace function public.aplicar_quiz() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles
     set nivel_ia = new.nivel, trilha_recomendada = new.trilha, onboarding_ok = true
   where id = new.user_id;
  return null;
end $$;

drop trigger if exists aplicar_quiz on public.quiz_results;
create trigger aplicar_quiz after insert on public.quiz_results
  for each row execute function public.aplicar_quiz();

-- ---------- RPC: liberar aula ou guia (3 por dia no Free; reabrir no mesmo dia e revisar não contam) ----------
create or replace function public.registrar_acesso(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_hoje date := public.hoje_br();
  v_plano text; v_usados int; v_chave text := p_tipo || ':' || p_ref; v_limite int := 3;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if p_tipo not in ('aula', 'guia') then raise exception 'Tipo inválido.'; end if;
  if not exists (select 1 from public.catalogo c where c.tipo = p_tipo and c.ref = p_ref) then
    raise exception 'Conteúdo inexistente.';
  end if;
  select plano into v_plano from public.profiles where id = v_uid;
  select count(*) into v_usados from public.acessos_diarios where user_id = v_uid and dia = v_hoje;

  if exists (select 1 from public.acessos_diarios where user_id = v_uid and dia = v_hoje and ref = v_chave) then
    return jsonb_build_object('permitido', true, 'usados', v_usados, 'limite', v_limite, 'plano', v_plano, 'motivo', 'reaberto');
  end if;
  if exists (select 1 from public.progress where user_id = v_uid and tipo = p_tipo and ref = p_ref) then
    return jsonb_build_object('permitido', true, 'usados', v_usados, 'limite', v_limite, 'plano', v_plano, 'motivo', 'revisao');
  end if;
  if v_plano <> 'pro' and v_usados >= v_limite then
    return jsonb_build_object('permitido', false, 'usados', v_usados, 'limite', v_limite, 'plano', v_plano, 'motivo', 'limite');
  end if;
  insert into public.acessos_diarios (user_id, dia, ref) values (v_uid, v_hoje, v_chave);
  return jsonb_build_object('permitido', true, 'usados', v_usados + 1, 'limite', v_limite, 'plano', v_plano, 'motivo', 'novo');
end $$;

create or replace function public.acessos_hoje() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'usados', (select count(*) from public.acessos_diarios where user_id = auth.uid() and dia = public.hoje_br()),
    'limite', 3,
    'plano', (select plano from public.profiles where id = auth.uid()),
    'refs', coalesce((select jsonb_agg(ref) from public.acessos_diarios where user_id = auth.uid() and dia = public.hoje_br()), '[]'::jsonb),
    'dia', public.hoje_br())
$$;

-- ---------- RPC: streak (dia com pelo menos 1 aula concluída) ----------
create or replace function public.registrar_dia() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_hoje date := public.hoje_br();
  v_ultimo date; v_streak int; v_novo int; v_bonus boolean := false;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if not exists (select 1 from public.progress p where p.user_id = v_uid and p.tipo = 'aula'
                  and (p.feito_em at time zone 'America/Sao_Paulo')::date = v_hoje) then
    raise exception 'Conclua uma aula hoje para contar o dia.';
  end if;
  select ultimo_dia_streak, streak into v_ultimo, v_streak from public.profiles where id = v_uid for update;
  if v_ultimo = v_hoje then
    return jsonb_build_object('streak', v_streak, 'novo_dia', false, 'bonus', false);
  end if;
  v_novo := case when v_ultimo = v_hoje - 1 then v_streak + 1 else 1 end;
  update public.profiles
     set streak = v_novo, melhor_streak = greatest(melhor_streak, v_novo), ultimo_dia_streak = v_hoje
   where id = v_uid;
  insert into public.xp_events (user_id, tipo, ref) values (v_uid, 'streak', v_hoje::text) on conflict do nothing;
  if v_novo % 7 = 0 then
    insert into public.xp_events (user_id, tipo, ref) values (v_uid, 'streak7', v_hoje::text) on conflict do nothing;
    v_bonus := true;
  end if;
  return jsonb_build_object('streak', v_novo, 'novo_dia', true, 'bonus', v_bonus);
end $$;

-- ---------- RPC: ranking (só nome de exibição, nível e XP; nunca e-mail; visitantes fora) ----------
create or replace function public.ranking(p_periodo text default 'total', p_limite int default 20)
returns table (posicao bigint, nome text, nivel_ia text, xp bigint, eu boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_inicio timestamptz := (date_trunc('week', public.hoje_br())::timestamp at time zone 'America/Sao_Paulo');
begin
  if p_periodo = 'semana' then
    return query
      select rank() over (order by sum(x.pontos) desc), p.nome, p.nivel_ia, sum(x.pontos)::bigint, p.id = auth.uid()
        from public.xp_events x join public.profiles p on p.id = x.user_id
       where x.criado_em >= v_inicio and not p.visitante
       group by p.id, p.nome, p.nivel_ia
       order by 4 desc, p.nome
       limit least(greatest(p_limite, 1), 100);
  else
    return query
      select rank() over (order by p.xp desc), p.nome, p.nivel_ia, p.xp::bigint, p.id = auth.uid()
        from public.profiles p
       where p.xp > 0 and not p.visitante
       order by p.xp desc, p.nome
       limit least(greatest(p_limite, 1), 100);
  end if;
end $$;

-- ---------- Permissões das funções ----------
revoke execute on all functions in schema public from public, anon;
grant execute on function public.registrar_acesso(text, text), public.acessos_hoje(), public.registrar_dia(),
                          public.ranking(text, int), public.missao_semanal(), public.hoje_br(), public.semana_br()
  to authenticated;
-- usada pelo trigger de XP (que roda com o papel do membro); só responde sobre o próprio usuário
grant execute on function public.missao_semanal_de(uuid) to authenticated;
