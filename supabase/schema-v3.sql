-- =====================================================================
-- Comunidade DRIVE v3 · níveis por entrega, entregas, progresso v3, badges e ranking por entregas,
-- limite do Free da v3, conta de administrador e o bucket do print da entrega.
-- Rodar DEPOIS de schema.sql, schema-v2.sql, schema-v3-cakto.sql e schema-v3-boas-vindas.sql.
-- SÓ ADITIVO: cria colunas, tabelas e funções novas. A única função existente que muda é validar_badge(),
-- que GANHA as regras das badges da v3 e mantém todas as da v2 iguais. A v1 e a v2 continuam funcionando.
-- Sem XP: nada aqui grava ou lê xp_events.
-- O seed do catálogo (catalogo_v3) e a migração de progresso estão em schema-v3-seed.sql (gerado dos JSON).
-- =====================================================================

-- ---------- 1. Perfil: nível, nível do quiz, respostas do quiz e admin ----------
alter table public.profiles add column if not exists nivel smallint not null default 1;
alter table public.profiles add column if not exists nivel_quiz smallint;
alter table public.profiles add column if not exists quiz_v3 jsonb;
alter table public.profiles add column if not exists is_admin boolean not null default false;
do $$ begin
  alter table public.profiles add constraint nivel_faixa check (nivel between 1 and 5);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.profiles add constraint nivel_quiz_faixa check (nivel_quiz is null or nivel_quiz between 1 and 2);
exception when duplicate_object then null; end $$;
-- O navegador só pode editar nome, nivel_ia, trilha_recomendada e onboarding_ok (grant da v1). nivel, is_admin e plano
-- ficam de fora do grant. Defesa extra: nenhum usuário logado muda essas colunas, nem por engano de grant futuro.
create or replace function public.proteger_colunas_v3() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and coalesce(current_setting('drive.interno', true), '') <> '1' and (
       new.is_admin is distinct from old.is_admin or new.nivel is distinct from old.nivel
    or new.nivel_quiz is distinct from old.nivel_quiz or new.plano is distinct from old.plano) then
    raise exception 'Esta coluna só muda pelo servidor.';
  end if;
  return new;
end $$;
drop trigger if exists proteger_colunas_v3 on public.profiles;
create trigger proteger_colunas_v3 before update on public.profiles
  for each row execute function public.proteger_colunas_v3();

-- ---------- 2. Catálogo da v3 (o que existe para concluir ou entregar) ----------
create table if not exists public.catalogo_v3 (
  tipo text not null check (tipo in ('etapa', 'guia', 'projeto', 'eng_etapa')),
  ref text not null,
  grupo text,                 -- etapa: id do mapa; eng_etapa: número da fase
  nivel_min smallint not null default 1,  -- eng_etapa: o nível que abre a fase (C-FASES)
  primary key (tipo, ref)
);
alter table public.catalogo_v3 enable row level security;
drop policy if exists "catalogo v3: leitura" on public.catalogo_v3;
create policy "catalogo v3: leitura" on public.catalogo_v3 for select to authenticated using (true);

-- ---------- 3. Progresso da v3 (etapa, guia, projeto e etapa da Engenharia concluídos) ----------
create table if not exists public.progresso_v3 (
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null,
  ref text not null,
  feito_em timestamptz not null default now(),
  primary key (user_id, tipo, ref)
);
alter table public.progresso_v3 enable row level security;
drop policy if exists "progresso v3: ler o próprio" on public.progresso_v3;
create policy "progresso v3: ler o próprio" on public.progresso_v3 for select to authenticated using ((select auth.uid()) = user_id);

-- ---------- 4. Entregas (S1: aceitas na hora; sem "reprovado"; sem campo de aprovação) ----------
create table if not exists public.entregas (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  ref_tipo text not null check (ref_tipo in ('etapa', 'guia', 'projeto', 'eng_etapa', 'livre')),
  ref text not null default '',
  tipo text not null check (tipo in ('qualquer', 'roda_sozinho', 'outra_pessoa_usa', 'ensinar')),
  link text check (link is null or char_length(link) <= 500),
  print_path text check (print_path is null or char_length(print_path) <= 300),
  fiz text not null check (char_length(fiz) <= 400),
  ia_fez text not null check (char_length(ia_fez) <= 400),
  conferi text not null check (char_length(conferi) <= 400),
  migrada boolean not null default false,
  criada_em timestamptz not null default now()
);
create index if not exists entregas_user on public.entregas (user_id, criada_em desc);
alter table public.entregas enable row level security;
drop policy if exists "entregas: ler as próprias" on public.entregas;
create policy "entregas: ler as próprias" on public.entregas for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.catalogo_v3, public.progresso_v3, public.entregas from anon, authenticated;
grant select on public.catalogo_v3, public.progresso_v3, public.entregas to authenticated;

-- ---------- 5. Nível: conta no servidor (regra de niveis.json: 2 / 5 / 9 / 13, com o tipo pedido) ----------
create or replace function public.nivel_por_entregas(p_uid uuid) returns smallint
language plpgsql stable security definer set search_path = '' as $$
declare v_total int; v_n smallint := 1;
begin
  select count(*) into v_total from public.entregas where user_id = p_uid;
  if v_total >= 2 then v_n := 2; else return v_n; end if;
  if v_total >= 5 and exists (select 1 from public.entregas where user_id = p_uid and tipo = 'roda_sozinho') then v_n := 3; else return v_n; end if;
  if v_total >= 9 and exists (select 1 from public.entregas where user_id = p_uid and tipo = 'outra_pessoa_usa') then v_n := 4; else return v_n; end if;
  if v_total >= 13 and exists (select 1 from public.entregas where user_id = p_uid and tipo = 'ensinar') then v_n := 5; end if;
  return v_n;
end $$;

-- nível = o maior entre: o das entregas, o do quiz (1 ou 2) e o da migração da v2 (Pleno/Avançado = 2)
create or replace function public.atualizar_nivel_v3(p_uid uuid) returns smallint
language plpgsql security definer set search_path = '' as $$
declare v_n smallint; v_quiz smallint; v_v2 text;
begin
  select nivel_quiz, nivel_ia into v_quiz, v_v2 from public.profiles where id = p_uid;
  v_n := greatest(public.nivel_por_entregas(p_uid), coalesce(v_quiz, 1),
                  case when v_v2 in ('Pleno', 'Avançado') then 2 else 1 end);
  perform set_config('drive.interno', '1', true);
  update public.profiles set nivel = v_n where id = p_uid and nivel is distinct from v_n;
  perform set_config('drive.interno', '', true);
  return v_n;
end $$;

-- ---------- 6. Sequência da v3: o dia conta com etapa, guia ou projeto concluído, ou com uma entrega ----------
-- Mesma regra e mesmas colunas da v2 (streak, melhor_streak, ultimo_dia_streak, escudos). Não grava XP.
create or replace function public.registrar_dia_v3(p_uid uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hoje date := public.hoje_br(); v_ultimo date; v_streak int; v_escudos int; v_novo int; v_perdidos int;
  v_usou int := 0; v_ganhou boolean := false;
begin
  select ultimo_dia_streak, streak, escudos into v_ultimo, v_streak, v_escudos from public.profiles where id = p_uid for update;
  if v_ultimo = v_hoje then
    return jsonb_build_object('streak', v_streak, 'novo_dia', false, 'escudos', v_escudos, 'escudos_usados', 0, 'ganhou_escudo', false);
  end if;
  v_perdidos := case when v_ultimo is null then null else v_hoje - v_ultimo - 1 end;
  if v_perdidos = 0 then v_novo := v_streak + 1;
  elsif v_perdidos between 1 and v_escudos and v_streak > 0 then
    v_novo := v_streak + 1; v_usou := v_perdidos; v_escudos := v_escudos - v_perdidos;
  else v_novo := 1;
  end if;
  if v_novo % 7 = 0 and v_escudos < 2 then v_escudos := v_escudos + 1; v_ganhou := true; end if;
  update public.profiles
     set streak = v_novo, melhor_streak = greatest(melhor_streak, v_novo), ultimo_dia_streak = v_hoje, escudos = v_escudos
   where id = p_uid;
  return jsonb_build_object('streak', v_novo, 'novo_dia', true, 'escudos', v_escudos, 'escudos_usados', v_usou, 'ganhou_escudo', v_ganhou);
end $$;

-- ---------- 7. Badges da v3 (conquistas.json): o servidor confere antes de gravar ----------
create or replace function public.mapa_concluido_v3(p_uid uuid, p_mapa text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.catalogo_v3 where tipo = 'etapa' and grupo = p_mapa)
     and not exists (select 1 from public.catalogo_v3 c where c.tipo = 'etapa' and c.grupo = p_mapa
                      and not exists (select 1 from public.progresso_v3 p where p.user_id = p_uid and p.tipo = 'etapa' and p.ref = c.ref))
$$;
create or replace function public.fase_concluida_v3(p_uid uuid, p_fase text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.catalogo_v3 where tipo = 'eng_etapa' and grupo = p_fase)
     and not exists (select 1 from public.catalogo_v3 c where c.tipo = 'eng_etapa' and c.grupo = p_fase
                      and not exists (select 1 from public.progresso_v3 p where p.user_id = p_uid and p.tipo = 'eng_etapa' and p.ref = c.ref))
$$;

create or replace function public.badge_v3_ok(p_uid uuid, p_badge text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_ent int; v_tipo int; v_etapas int; v_melhor int;
begin
  select count(*) into v_ent from public.entregas where user_id = p_uid;
  select count(*) into v_etapas from public.progresso_v3 where user_id = p_uid and tipo = 'etapa';
  case p_badge
    when 'primeira-entrega' then return v_ent >= 1;
    when 'cinco-entregas' then return v_ent >= 5;
    when 'treze-entregas' then return v_ent >= 13;
    when 'roda-sozinho' then return exists (select 1 from public.entregas where user_id = p_uid and tipo = 'roda_sozinho');
    when 'alguem-usa' then return exists (select 1 from public.entregas where user_id = p_uid and tipo = 'outra_pessoa_usa');
    when 'primeira-ajuda' then return exists (select 1 from public.entregas where user_id = p_uid and tipo = 'ensinar');
    when 'tres-ajudas' then
      select count(*) into v_tipo from public.entregas where user_id = p_uid and tipo = 'ensinar'; return v_tipo >= 3;
    when 'primeira-etapa' then return v_etapas >= 1;
    when 'dez-etapas' then return v_etapas >= 10;
    when 'trinta-etapas' then return v_etapas >= 30;
    when 'engenharia-fase-1' then return public.fase_concluida_v3(p_uid, '1');
    when 'engenharia-completa' then
      return public.fase_concluida_v3(p_uid, '1') and public.fase_concluida_v3(p_uid, '2') and public.fase_concluida_v3(p_uid, '3')
         and public.fase_concluida_v3(p_uid, '4') and public.fase_concluida_v3(p_uid, '5') and public.fase_concluida_v3(p_uid, '6');
    else
      if p_badge like 'mapa-%' then return public.mapa_concluido_v3(p_uid, substr(p_badge, 6)); end if;
      return null;  -- não é badge da v3
  end case;
end $$;

-- validar_badge(): mantém TODAS as regras da v2 e ganha as da v3 (badge_v3_ok). Sequência (mesmo id) já era da v2.
create or replace function public.validar_badge() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_ok boolean := false; v_slug text; v_total int; v_feitos int;
  v_melhor int; v_plano text;
  conta_tipo constant text := 'select count(*) from public.progress where user_id = $1 and tipo = $2';
  v_n int; v_v3 boolean;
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
  else
    v_v3 := public.badge_v3_ok(v_uid, new.badge);   -- v3 (conquistas.json)
    v_ok := coalesce(v_v3, false);
  end if;
  if not v_ok then raise exception 'Badge ainda não conquistado: %', new.badge; end if;
  return new;
end $$;

-- Dá ao usuário todas as badges da v3 que ele já merece; devolve as novas
create or replace function public.conceder_badges_v3(p_uid uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_lista text[] := array['primeira-entrega','cinco-entregas','treze-entregas','roda-sozinho','alguem-usa','primeira-ajuda',
    'tres-ajudas','primeira-etapa','dez-etapas','trinta-etapas','mapa-comece-aqui','mapa-vender-mais','mapa-atendimento-automatico',
    'mapa-conteudo-que-traz-cliente','mapa-primeiro-dinheiro','mapa-seu-software','engenharia-fase-1','engenharia-completa',
    'semana-em-chamas','mes-de-ferro'];
  v_b text; v_novas text[] := '{}'; v_melhor int;
begin
  select melhor_streak into v_melhor from public.profiles where id = p_uid;
  foreach v_b in array v_lista loop
    continue when exists (select 1 from public.badges where user_id = p_uid and badge = v_b);
    if (v_b = 'semana-em-chamas' and v_melhor >= 7) or (v_b = 'mes-de-ferro' and v_melhor >= 30)
       or coalesce(public.badge_v3_ok(p_uid, v_b), false) then
      begin
        insert into public.badges (user_id, badge) values (p_uid, v_b);
        v_novas := v_novas || v_b;
      exception when others then null;  -- o gatilho recusou: fica para a próxima
      end;
    end if;
  end loop;
  return v_novas;
end $$;

-- ---------- 8. RPC: concluir etapa, guia, projeto ou etapa da Engenharia ----------
create or replace function public.concluir_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_cat record; v_nivel smallint; v_admin boolean; v_novo int := 0;
  v_dia jsonb; v_badges text[]; v_mapa_ok boolean := false;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select * into v_cat from public.catalogo_v3 where tipo = p_tipo and ref = p_ref;
  if not found then raise exception 'Conteúdo inexistente.'; end if;
  select nivel, is_admin into v_nivel, v_admin from public.profiles where id = v_uid;
  if p_tipo = 'eng_etapa' and not v_admin and v_nivel < v_cat.nivel_min then
    raise exception 'Esta fase ainda não abriu para o seu nível.';
  end if;
  insert into public.progresso_v3 (user_id, tipo, ref) values (v_uid, p_tipo, p_ref) on conflict do nothing;
  get diagnostics v_novo = row_count;
  v_dia := public.registrar_dia_v3(v_uid);
  v_badges := public.conceder_badges_v3(v_uid);
  if p_tipo = 'etapa' then v_mapa_ok := public.mapa_concluido_v3(v_uid, v_cat.grupo); end if;
  return jsonb_build_object('novo', v_novo > 0, 'dia', v_dia, 'badges', to_jsonb(v_badges), 'mapa_concluido', v_mapa_ok);
end $$;

-- ---------- 9. RPC: registrar entrega (aceita na hora; só recusa vazia ou repetida) ----------
create or replace function public.registrar_entrega(
  p_ref_tipo text, p_ref text, p_tipo text, p_link text, p_print text, p_fiz text, p_ia_fez text, p_conferi text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_antes smallint; v_depois smallint; v_link text := nullif(trim(coalesce(p_link, '')), '');
  v_print text := nullif(trim(coalesce(p_print, '')), ''); v_fiz text := trim(coalesce(p_fiz, ''));
  v_ia text := trim(coalesce(p_ia_fez, '')); v_conf text := trim(coalesce(p_conferi, '')); v_id bigint;
  v_dia jsonb; v_badges text[]; v_total int; v_visitante boolean;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if (v_link is null and v_print is null) or char_length(v_fiz) < 3 or char_length(v_ia) < 3 or char_length(v_conf) < 3 then
    raise exception 'ENTREGA_VAZIA';
  end if;
  if p_tipo not in ('qualquer', 'roda_sozinho', 'outra_pessoa_usa', 'ensinar') then raise exception 'Tipo de entrega inválido.'; end if;
  if v_link is not null and v_link !~* '^https?://[^\s]{3,}$' then raise exception 'O link precisa começar com http:// ou https://.'; end if;
  if v_print is not null and v_print not like v_uid::text || '/%' then raise exception 'Print inválido.'; end if;
  if p_ref_tipo <> 'livre' and not exists (select 1 from public.catalogo_v3 where tipo = p_ref_tipo and ref = p_ref) then
    raise exception 'Conteúdo inexistente.';
  end if;
  if exists (select 1 from public.entregas e where e.user_id = v_uid and (
        (v_link is not null and lower(e.link) = lower(v_link))
     or lower(e.fiz || '|' || e.ia_fez || '|' || e.conferi) = lower(v_fiz || '|' || v_ia || '|' || v_conf))) then
    raise exception 'ENTREGA_REPETIDA';
  end if;
  select nivel into v_antes from public.profiles where id = v_uid;
  insert into public.entregas (user_id, ref_tipo, ref, tipo, link, print_path, fiz, ia_fez, conferi)
  values (v_uid, p_ref_tipo, coalesce(p_ref, ''), p_tipo, v_link, v_print, left(v_fiz, 400), left(v_ia, 400), left(v_conf, 400))
  returning id into v_id;
  if p_ref_tipo <> 'livre' then
    insert into public.progresso_v3 (user_id, tipo, ref) values (v_uid, p_ref_tipo, p_ref) on conflict do nothing;
  end if;
  v_depois := public.atualizar_nivel_v3(v_uid);
  v_dia := public.registrar_dia_v3(v_uid);
  v_badges := public.conceder_badges_v3(v_uid);
  select count(*) into v_total from public.entregas where user_id = v_uid;
  return jsonb_build_object('id', v_id, 'nivel_antes', v_antes, 'nivel', v_depois, 'subiu', v_depois > v_antes,
                            'total', v_total, 'dia', v_dia, 'badges', to_jsonb(v_badges));
end $$;

-- ---------- 10. RPC: quiz da v3 (o nível inicial é calculado aqui, não no navegador) ----------
create or replace function public.salvar_quiz_v3(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_p1 jsonb := coalesce(p->'p1', '[]'::jsonb); v_qtd int; v_forte boolean; v_nq smallint;
        v_mapa text := p->>'mapa'; v_n smallint;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if jsonb_typeof(v_p1) <> 'array' then v_p1 := '[]'::jsonb; end if;
  select count(*) into v_qtd from jsonb_array_elements_text(v_p1) x where x <> 'nenhuma';
  v_forte := v_p1 ? 'pagina' or v_p1 ? 'automatico';
  v_nq := case when v_qtd >= 3 or v_forte then 2 else 1 end;
  if v_mapa is null or not (v_mapa = 'engenharia-de-ia' or exists (select 1 from public.catalogo_v3 where tipo = 'etapa' and grupo = v_mapa)) then
    v_mapa := 'comece-aqui';
  end if;
  perform set_config('drive.interno', '1', true);
  update public.profiles set quiz_v3 = p, nivel_quiz = v_nq, trilha_recomendada = v_mapa, onboarding_ok = true where id = v_uid;
  perform set_config('drive.interno', '', true);
  v_n := public.atualizar_nivel_v3(v_uid);
  return jsonb_build_object('nivel', v_n, 'nivel_quiz', v_nq, 'mapa', v_mapa);
end $$;

-- ---------- 11. Limite do Free na v3: 3 conteúdos abertos por dia (etapa, guia ou projeto) ----------
create or replace function public.registrar_acesso_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_hoje date := public.hoje_br(); v_plano text; v_admin boolean; v_usados int;
  v_chave text := 'v3:' || p_tipo || ':' || p_ref; v_limite int := 3;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if p_tipo not in ('etapa', 'guia', 'projeto') then raise exception 'Tipo inválido.'; end if;
  if not exists (select 1 from public.catalogo_v3 where tipo = p_tipo and ref = p_ref) then raise exception 'Conteúdo inexistente.'; end if;
  select plano, is_admin into v_plano, v_admin from public.profiles where id = v_uid;
  select count(*) into v_usados from public.acessos_diarios where user_id = v_uid and dia = v_hoje and ref like 'v3:%';
  if exists (select 1 from public.acessos_diarios where user_id = v_uid and dia = v_hoje and ref = v_chave) then
    return jsonb_build_object('permitido', true, 'usados', v_usados, 'limite', v_limite, 'motivo', 'reaberto');
  end if;
  if exists (select 1 from public.progresso_v3 where user_id = v_uid and tipo = p_tipo and ref = p_ref) then
    return jsonb_build_object('permitido', true, 'usados', v_usados, 'limite', v_limite, 'motivo', 'revisao');
  end if;
  if v_plano <> 'pro' and not v_admin and v_usados >= v_limite then
    return jsonb_build_object('permitido', false, 'usados', v_usados, 'limite', v_limite, 'motivo', 'limite');
  end if;
  insert into public.acessos_diarios (user_id, dia, ref) values (v_uid, v_hoje, v_chave);
  return jsonb_build_object('permitido', true, 'usados', v_usados + 1, 'limite', v_limite, 'motivo', 'novo');
end $$;

create or replace function public.acessos_hoje_v3() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'usados', (select count(*) from public.acessos_diarios where user_id = auth.uid() and dia = public.hoje_br() and ref like 'v3:%'),
    'limite', 3,
    'refs', coalesce((select jsonb_agg(substr(ref, 4)) from public.acessos_diarios
                       where user_id = auth.uid() and dia = public.hoje_br() and ref like 'v3:%'), '[]'::jsonb))
$$;

-- ---------- 12. Ranking da v3: conta entregas (ou ajudas), nunca pontos; visitante e admin fora ----------
create or replace function public.ranking_v3(p_periodo text default 'total', p_aba text default 'entregas') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_inicio timestamptz := (date_trunc('week', public.hoje_br())::timestamp at time zone 'America/Sao_Paulo');
  v_lista jsonb; v_eu jsonb;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  with base as (
    select p.id,
           split_part(trim(p.nome), ' ', 1) || coalesce(' ' || nullif(left(split_part(trim(p.nome), ' ', 2), 1), '') || '.', '') as nome,
           count(e.id) filter (where p_periodo <> 'semana' or e.criada_em >= v_inicio) as entregas,
           count(e.id) filter (where e.tipo = 'ensinar' and (p_periodo <> 'semana' or e.criada_em >= v_inicio)) as ajudas,
           (select count(*) from public.progresso_v3 g where g.user_id = p.id and g.tipo = 'etapa') as etapas,
           p.melhor_streak
      from public.profiles p join public.entregas e on e.user_id = p.id
     where not p.visitante and not p.is_admin
     group by p.id, p.nome, p.melhor_streak
  ), filtrado as (
    select * from base where (case when p_aba = 'ajuda' then ajudas else entregas end) > 0
  ), ordenado as (
    select f.*, rank() over (order by (case when p_aba = 'ajuda' then ajudas else entregas end) desc,
                                      (case when p_aba = 'ajuda' then entregas else etapas end) desc, melhor_streak desc) as posicao,
           (case when p_aba = 'ajuda' then ajudas else entregas end) as n
      from filtrado f
  )
  select coalesce(jsonb_agg(jsonb_build_object('posicao', posicao, 'nome', nome, 'n', n, 'eu', id = v_uid) order by posicao, nome)
                  filter (where posicao <= 20), '[]'::jsonb),
         (select jsonb_build_object('posicao', o.posicao, 'n', o.n, 'total', (select count(*) from ordenado),
                   'acima_nome', (select a.nome from ordenado a where a.n > o.n order by a.n asc limit 1),
                   'faltam', (select min(a.n) - o.n + 1 from ordenado a where a.n > o.n))
            from ordenado o where o.id = v_uid)
    into v_lista, v_eu
    from ordenado;
  return jsonb_build_object('lista', coalesce(v_lista, '[]'::jsonb), 'eu', v_eu);
end $$;

-- ---------- 13. Bucket do print da entrega (privado; cada pessoa só lê e grava a própria pasta) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('entregas', 'entregas', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "entregas: gravar o próprio print" on storage.objects;
create policy "entregas: gravar o próprio print" on storage.objects for insert to authenticated
  with check (bucket_id = 'entregas' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "entregas: ler o próprio print" on storage.objects;
create policy "entregas: ler o próprio print" on storage.objects for select to authenticated
  using (bucket_id = 'entregas' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- Permissões ----------
revoke execute on function public.proteger_colunas_v3(), public.nivel_por_entregas(uuid), public.atualizar_nivel_v3(uuid),
  public.registrar_dia_v3(uuid), public.mapa_concluido_v3(uuid, text), public.fase_concluida_v3(uuid, text),
  public.badge_v3_ok(uuid, text), public.conceder_badges_v3(uuid) from public, anon, authenticated;
revoke execute on function public.concluir_v3(text, text), public.registrar_entrega(text, text, text, text, text, text, text, text),
  public.salvar_quiz_v3(jsonb), public.registrar_acesso_v3(text, text), public.acessos_hoje_v3(), public.ranking_v3(text, text)
  from public, anon;
grant execute on function public.concluir_v3(text, text), public.registrar_entrega(text, text, text, text, text, text, text, text),
  public.salvar_quiz_v3(jsonb), public.registrar_acesso_v3(text, text), public.acessos_hoje_v3(), public.ranking_v3(text, text)
  to authenticated;
revoke execute on function public.validar_badge() from public, anon, authenticated;
