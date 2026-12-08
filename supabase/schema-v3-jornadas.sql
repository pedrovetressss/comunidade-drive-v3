-- Comunidade DRIVE v3 · Jornada → ilha → missão (WORKFLOW-conteudo-real, parte 2.0; planta 1.3 e 1.5)
-- Ordem: 1) este arquivo; 2) schema-v3-jornadas-catalogo.sql (gerado por build_jornadas.py); 3) schema-v3-jornadas-migracao.sql.
-- Nada é apagado: as linhas antigas de progresso ('etapa') ficam, mas deixam de contar; o nível nunca desce.
-- A Engenharia é uma jornada como as outras (parte 3.3): o progresso 'eng_etapa' vira missão no catálogo gerado.

-- ---------- Catálogo: missões, com a ilha de cada uma ----------
alter table public.catalogo_v3 add column if not exists ilha text;
-- pro (parte 3.1, planta 1.4 "premium"): só abre no Pro. Missões: a ilha toda (vem do build_jornadas.py); guias e projetos: a lista abaixo
alter table public.catalogo_v3 add column if not exists pro boolean not null default false;
update public.catalogo_v3 set pro = (tipo = 'guia' and ref in ('nota-fiscal-automatica', 'seguranca-do-app'))
                                 or (tipo = 'projeto' and ref in ('pulse', 'central'))
 where tipo in ('guia', 'projeto');
alter table public.catalogo_v3 drop constraint if exists catalogo_v3_tipo_check;
alter table public.catalogo_v3 add constraint catalogo_v3_tipo_check check (tipo in ('etapa', 'guia', 'projeto', 'eng_etapa', 'missao'));
alter table public.salvos_v3 drop constraint if exists salvos_v3_tipo_check;
alter table public.salvos_v3 add constraint salvos_v3_tipo_check
  check (tipo in ('mapa', 'etapa', 'eng_etapa', 'engenharia', 'guia', 'projeto', 'ferramenta', 'renda', 'negocio', 'insight', 'jornada', 'missao'));

-- ---------- De-para: cada etapa antiga vira a missão equivalente; sem equivalente, vira 'missao_antiga' (conta para o nível) ----------
create table if not exists public.migracao_etapas_v3 (
  ref_antigo text primary key,
  ref_novo text            -- null: conteúdo cortado ou sem missão equivalente
);
alter table public.migracao_etapas_v3 enable row level security;
insert into public.migracao_etapas_v3 (ref_antigo, ref_novo) values
('do-zero-1', 'claude-do-zero-1-1'), ('do-zero-2', 'claude-do-zero-1-2'), ('do-zero-3', null), ('do-zero-4', null), ('do-zero-5', null),
('comece-aqui-1', null), ('comece-aqui-2', 'claude-do-zero-2-1'), ('comece-aqui-3', null),
('vender-mais-1', null), ('vender-mais-2', 'pagina-de-vendas-1-2'), ('vender-mais-3', null), ('vender-mais-4', 'pagina-de-vendas-3-3'),
('vender-mais-5', null), ('vender-mais-6', null), ('vender-mais-7', null), ('vender-mais-8', null),
('atendimento-1', null), ('atendimento-2', null), ('atendimento-3', null), ('atendimento-4', 'atendimento-whatsapp-1-2'),
('atendimento-5', null), ('atendimento-6', null), ('atendimento-7', null),
('conteudo-1', null), ('conteudo-2', null), ('conteudo-3', null), ('conteudo-4', 'carrosseis-1-4'), ('conteudo-5', null),
('conteudo-6', 'anuncios-com-ia-2-3'), ('conteudo-7', null),
('primeiro-dinheiro-1', null), ('primeiro-dinheiro-2', null), ('primeiro-dinheiro-3', 'venda-sites-locais-1-1'),
('primeiro-dinheiro-4', 'venda-sites-locais-1-2'), ('primeiro-dinheiro-5', 'venda-sites-locais-1-4'), ('primeiro-dinheiro-6', null),
('primeiro-dinheiro-7', 'grupo-de-ofertas-1-1'),
('seu-software-1', null), ('seu-software-2', null), ('seu-software-3', null), ('seu-software-4', null), ('seu-software-5', 'crie-seu-jogo-1-4'),
('seu-software-6', null), ('seu-software-7', null)
on conflict (ref_antigo) do update set ref_novo = excluded.ref_novo;

-- ---------- Nível: conta missões ----------
create or replace function public.nivel_por_missoes(p_uid uuid) returns smallint
language sql stable security definer set search_path = '' as $$
  select case when n >= 20 then 5 when n >= 12 then 4 when n >= 7 then 3 when n >= 4 then 2 else 1 end::smallint
  from (select count(*) as n from public.progresso_v3 where user_id = p_uid and tipo in ('missao', 'missao_antiga')) t
$$;
revoke execute on function public.nivel_por_missoes(uuid) from public, anon, authenticated;

create or replace function public.atualizar_nivel_v3(p_uid uuid) returns smallint
language plpgsql security definer set search_path = '' as $$
declare v_n smallint; v_quiz smallint; v_v2 text; v_atual smallint;
begin
  select nivel_quiz, nivel_ia, nivel into v_quiz, v_v2, v_atual from public.profiles where id = p_uid;
  v_n := greatest(public.nivel_por_missoes(p_uid), coalesce(v_quiz, 1), coalesce(v_atual, 1),
                  case when v_v2 in ('Pleno', 'Avançado') then 2 else 1 end);
  perform set_config('drive.interno', '1', true);
  update public.profiles set nivel = v_n where id = p_uid and nivel is distinct from v_n;
  perform set_config('drive.interno', '', true);
  return v_n;
end $$;
drop function if exists public.nivel_por_etapas(uuid);

-- ---------- Ilha e jornada concluídas ----------
create or replace function public.ilha_concluida_v3(p_uid uuid, p_ilha text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.catalogo_v3 where tipo = 'missao' and ilha = p_ilha)
     and not exists (select 1 from public.catalogo_v3 c where c.tipo = 'missao' and c.ilha = p_ilha
                      and not exists (select 1 from public.progresso_v3 p where p.user_id = p_uid and p.tipo = 'missao' and p.ref = c.ref))
$$;
create or replace function public.jornada_concluida_v3(p_uid uuid, p_jornada text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.catalogo_v3 where tipo = 'missao' and grupo = p_jornada)
     and not exists (select 1 from public.catalogo_v3 c where c.tipo = 'missao' and c.grupo = p_jornada
                      and not exists (select 1 from public.progresso_v3 p where p.user_id = p_uid and p.tipo = 'missao' and p.ref = c.ref))
$$;
revoke execute on function public.ilha_concluida_v3(uuid, text) from public, anon;
revoke execute on function public.jornada_concluida_v3(uuid, text) from public, anon;

-- ---------- Concluir: devolve a ilha e a jornada que fecharam ----------
create or replace function public.concluir_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_cat record; v_nivel smallint; v_admin boolean; v_novo int := 0;
  v_dia jsonb; v_badges text[]; v_depois smallint; v_ilha text; v_jornada text;
  v_plano text; v_pro_ate timestamptz;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select * into v_cat from public.catalogo_v3 where tipo = p_tipo and ref = p_ref;
  if not found then raise exception 'Conteúdo inexistente.'; end if;
  select nivel, is_admin, plano, pro_ate into v_nivel, v_admin, v_plano, v_pro_ate from public.profiles where id = v_uid;
  if v_cat.pro and not v_admin and not (v_plano = 'pro' or coalesce(v_pro_ate > now(), false)) and not public.liberado_v3(v_uid, p_tipo, p_ref) then
    raise exception 'Este conteúdo abre no Pro.';
  end if;
  insert into public.progresso_v3 (user_id, tipo, ref) values (v_uid, p_tipo, p_ref) on conflict do nothing;
  get diagnostics v_novo = row_count;
  v_depois := public.atualizar_nivel_v3(v_uid);
  v_dia := public.registrar_dia_v3(v_uid);
  v_badges := public.conceder_badges_v3(v_uid);
  if p_tipo = 'missao' and v_novo > 0 and public.ilha_concluida_v3(v_uid, v_cat.ilha) then v_ilha := v_cat.ilha; end if;
  if p_tipo = 'missao' and v_novo > 0 and public.jornada_concluida_v3(v_uid, v_cat.grupo) then v_jornada := v_cat.grupo; end if;
  return jsonb_build_object('novo', v_novo > 0, 'dia', v_dia, 'badges', to_jsonb(v_badges), 'ilha_concluida', v_ilha,
                            'jornada_concluida', v_jornada, 'nivel_antes', v_nivel, 'nivel', v_depois, 'subiu', v_depois > v_nivel);
end $$;

-- ---------- Medalhas (parte 3.3, planta 1.3): ilhas (1, 5, 10), missões (10, 25, 50), dias seguidos (3, 7, 30) e temporada concluída ----------
create or replace function public.ilhas_conquistadas_v3(p_uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from (select distinct ilha from public.catalogo_v3 where tipo = 'missao' and ilha is not null) i
   where public.ilha_concluida_v3(p_uid, i.ilha)
$$;
revoke execute on function public.ilhas_conquistadas_v3(uuid) from public, anon, authenticated;
create or replace function public.badge_v3_ok(p_uid uuid, p_badge text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_missoes int; v_melhor int;
begin
  select count(*) into v_missoes from public.progresso_v3 where user_id = p_uid and tipo in ('missao', 'missao_antiga');
  select coalesce(melhor_streak, 0) into v_melhor from public.profiles where id = p_uid;
  case p_badge
    when 'ilha-1' then return public.ilhas_conquistadas_v3(p_uid) >= 1;
    when 'ilhas-5' then return public.ilhas_conquistadas_v3(p_uid) >= 5;
    when 'ilhas-10' then return public.ilhas_conquistadas_v3(p_uid) >= 10;
    when 'missoes-10' then return v_missoes >= 10;
    when 'missoes-25' then return v_missoes >= 25;
    when 'missoes-50' then return v_missoes >= 50;
    when 'dias-3' then return v_melhor >= 3;
    when 'dias-7' then return v_melhor >= 7;
    when 'dias-30' then return v_melhor >= 30;
    when 'temporada' then return exists (select 1 from public.temporadas_v3 t where public.jornada_concluida_v3(p_uid, t.jornada));
    else return null;  -- não é medalha da v3
  end case;
end $$;

create or replace function public.conceder_badges_v3(p_uid uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_lista text[] := array['ilha-1', 'ilhas-5', 'ilhas-10', 'missoes-10', 'missoes-25', 'missoes-50', 'dias-3', 'dias-7', 'dias-30', 'temporada'];
  v_b text; v_novas text[] := '{}';
begin
  foreach v_b in array v_lista loop
    continue when exists (select 1 from public.badges where user_id = p_uid and badge = v_b);
    if coalesce(public.badge_v3_ok(p_uid, v_b), false) then
      begin
        insert into public.badges (user_id, badge) values (p_uid, v_b);
        v_novas := v_novas || v_b;
      exception when others then null;  -- o gatilho recusou: fica para a próxima
      end;
    end if;
  end loop;
  return v_novas;
end $$;
drop function if exists public.mapa_concluido_v3(uuid, text);

-- ---------- Baú (parte 3.3, planta 1.3): ilha conquistada → escolhe 1 de 3 conteúdos Pro da jornada (2 na 1ª semana), liberado para sempre ----------
create table if not exists public.bau_opcoes_v3 (       -- gerado por build_jornadas.py (schema-v3-jornadas-catalogo.sql)
  jornada text not null, tipo text not null check (tipo in ('ilha', 'guia', 'projeto')), ref text not null,
  primary key (jornada, tipo, ref));
alter table public.bau_opcoes_v3 enable row level security;
create table if not exists public.baus_v3 (
  user_id uuid not null references auth.users on delete cascade, ilha text not null, aberto_em timestamptz not null default now(),
  primary key (user_id, ilha));
alter table public.baus_v3 enable row level security;
drop policy if exists baus_v3_ler on public.baus_v3;
create policy baus_v3_ler on public.baus_v3 for select to authenticated using (user_id = auth.uid());
create table if not exists public.liberados_v3 (
  user_id uuid not null references auth.users on delete cascade, tipo text not null check (tipo in ('ilha', 'guia', 'projeto')),
  ref text not null, por_ilha text, em timestamptz not null default now(), primary key (user_id, tipo, ref));
alter table public.liberados_v3 enable row level security;
drop policy if exists liberados_v3_ler on public.liberados_v3;
create policy liberados_v3_ler on public.liberados_v3 for select to authenticated using (user_id = auth.uid());

-- Temporada e prêmios resgatados (as funções ficam em schema-v3-temporada.sql)
create table if not exists public.temporadas_v3 (
  id text primary key, titulo text not null, jornada text not null, inicio date not null, fim date not null check (inicio < fim));
alter table public.temporadas_v3 enable row level security;
drop policy if exists temporadas_v3_ler on public.temporadas_v3;
create policy temporadas_v3_ler on public.temporadas_v3 for select to anon, authenticated using (true);

-- Prêmio resgatado: uma linha por pessoa e prêmio (bau:dias-7, pro:dias-30, bau:temporada:<id>, pro:temporada:<id>)
create table if not exists public.premios_v3 (
  user_id uuid not null references auth.users on delete cascade, premio text not null, escolha text, em timestamptz not null default now(),
  primary key (user_id, premio));
alter table public.premios_v3 enable row level security;
drop policy if exists premios_v3_ler on public.premios_v3;
create policy premios_v3_ler on public.premios_v3 for select to authenticated using (user_id = auth.uid());

-- O conteúdo Pro que o baú já liberou para a pessoa (missão: a ilha dela)
create or replace function public.liberado_v3(p_uid uuid, p_tipo text, p_ref text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when p_tipo = 'missao' then exists (select 1 from public.liberados_v3 l join public.catalogo_v3 c
                on c.tipo = 'missao' and c.ref = p_ref and l.tipo = 'ilha' and l.ref = c.ilha where l.user_id = p_uid)
         else exists (select 1 from public.liberados_v3 where user_id = p_uid and tipo = p_tipo and ref = p_ref) end
$$;
revoke execute on function public.liberado_v3(uuid, text, text) from public, anon, authenticated;

create or replace function public.abrir_bau_v3(p_ilha text, p_escolhas text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_jornada text; v_max int; v_n int := coalesce(array_length(p_escolhas, 1), 0); v_e text;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select grupo into v_jornada from public.catalogo_v3 where tipo = 'missao' and ilha = p_ilha limit 1;
  if v_jornada is null then raise exception 'Ilha inexistente.'; end if;
  if not public.ilha_concluida_v3(v_uid, p_ilha) then raise exception 'Conclua todas as missões da ilha para abrir o baú.'; end if;
  if exists (select 1 from public.baus_v3 where user_id = v_uid and ilha = p_ilha) then raise exception 'Este baú já foi aberto.'; end if;
  select case when criado_em > now() - interval '7 days' then 2 else 1 end into v_max from public.profiles where id = v_uid;
  if v_n < 1 or v_n > coalesce(v_max, 1) then raise exception 'Escolha % do baú.', case when v_max = 2 then 'até 2 conteúdos' else '1 conteúdo' end; end if;
  foreach v_e in array p_escolhas loop
    if not exists (select 1 from public.bau_opcoes_v3 where jornada = v_jornada and tipo || ':' || ref = v_e) then
      raise exception 'Esse conteúdo não está neste baú.';
    end if;
  end loop;
  insert into public.baus_v3 (user_id, ilha) values (v_uid, p_ilha);
  insert into public.liberados_v3 (user_id, tipo, ref, por_ilha)
    select v_uid, split_part(x, ':', 1), split_part(x, ':', 2), p_ilha from unnest(p_escolhas) x on conflict do nothing;
  return jsonb_build_object('liberados', to_jsonb(p_escolhas));
end $$;
revoke execute on function public.abrir_bau_v3(text, text[]) from public, anon;
grant execute on function public.abrir_bau_v3(text, text[]) to authenticated;

-- ---------- Abrir conteúdo (parte 3.1): sem o limite de 3 por dia ----------
-- Grátis: cada guia e projeto abre 1 visita por dia (Pedro 08/12); a tela guarda a visita, o servidor registra a abertura do dia.
-- Missão nunca gasta nada (planta 1.3). Conteúdo pro: só no Pro (pago, presente ou admin).
create or replace function public.registrar_acesso_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_hoje date := public.hoje_br(); v_plano text; v_admin boolean; v_pro_ate timestamptz;
  v_chave text := 'v3:' || p_tipo || ':' || p_ref; v_pro boolean;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if p_tipo not in ('missao', 'guia', 'projeto') then raise exception 'Tipo inválido.'; end if;
  select pro into v_pro from public.catalogo_v3 where tipo = p_tipo and ref = p_ref;
  if not found then raise exception 'Conteúdo inexistente.'; end if;
  select plano, is_admin, pro_ate into v_plano, v_admin, v_pro_ate from public.profiles where id = v_uid;
  if v_pro and not v_admin and not (v_plano = 'pro' or coalesce(v_pro_ate > now(), false)) and not public.liberado_v3(v_uid, p_tipo, p_ref) then
    return jsonb_build_object('permitido', false, 'motivo', 'pro');
  end if;
  if p_tipo = 'missao' then return jsonb_build_object('permitido', true, 'motivo', 'missao'); end if;
  if exists (select 1 from public.acessos_diarios where user_id = v_uid and dia = v_hoje and ref = v_chave) then
    return jsonb_build_object('permitido', true, 'motivo', 'reaberto');
  end if;
  insert into public.acessos_diarios (user_id, dia, ref) values (v_uid, v_hoje, v_chave);
  return jsonb_build_object('permitido', true, 'motivo', 'novo');
end $$;

-- O que a pessoa já abriu hoje (a visita única do dia), o que o baú liberou, os baús já abertos e os prêmios resgatados (schema-v3-temporada.sql)
create or replace function public.acessos_hoje_v3() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('refs', coalesce((select jsonb_agg(substr(ref, 4)) from public.acessos_diarios
                       where user_id = auth.uid() and dia = public.hoje_br() and ref like 'v3:%'), '[]'::jsonb),
    'liberados', coalesce((select jsonb_agg(tipo || ':' || ref) from public.liberados_v3 where user_id = auth.uid()), '[]'::jsonb),
    'baus', coalesce((select jsonb_agg(ilha) from public.baus_v3 where user_id = auth.uid()), '[]'::jsonb),
    'premios', coalesce((select jsonb_agg(premio) from public.premios_v3 where user_id = auth.uid()), '[]'::jsonb))
$$;

-- ---------- Quiz: a jornada recomendada tem de existir; sem ela, o JARVIS (planta 1.5) ----------
create or replace function public.salvar_quiz_v3(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_p1 jsonb := coalesce(p->'p1', '[]'::jsonb); v_qtd int; v_forte boolean; v_nq smallint;
        v_jornada text := p->>'jornada'; v_n smallint;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if jsonb_typeof(v_p1) <> 'array' then v_p1 := '[]'::jsonb; end if;
  select count(*) into v_qtd from jsonb_array_elements_text(v_p1) x where x <> 'nenhuma';
  v_forte := v_p1 ? 'pagina' or v_p1 ? 'automatico';
  v_nq := case when v_qtd >= 3 or v_forte then 2 else 1 end;
  if v_jornada is null or not exists (select 1 from public.catalogo_v3 where tipo = 'missao' and grupo = v_jornada) then
    v_jornada := 'jarvis';
  end if;
  perform set_config('drive.interno', '1', true);
  update public.profiles set quiz_v3 = p, nivel_quiz = v_nq, trilha_recomendada = v_jornada, onboarding_ok = true where id = v_uid;
  perform set_config('drive.interno', '', true);
  v_n := public.atualizar_nivel_v3(v_uid);
  return jsonb_build_object('nivel', v_n, 'nivel_quiz', v_nq, 'jornada', v_jornada);
end $$;

-- ---------- Sinal e ranking: as mesmas contas, agora com missões (corpo igual ao de produção em 08/12, só a lista de tipos muda) ----------
drop function if exists public.sinal_metricas_v3();  -- as colunas etapas_* viraram missoes_*
CREATE OR REPLACE FUNCTION public.sinal_metricas_v3()
 RETURNS TABLE(user_id uuid, dias_14 integer, dias_7 integer, dias_ant integer, missoes_14 integer, missoes_7 integer, missoes_ant integer, prompts_14 integer, abertos_14 integer, abertos_7 integer, limite_14 integer, planos_14 integer, checkout_14 integer, ultimo_dia date, dia_anterior date, pontos numeric, membro boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with hoje as (select public.hoje_br() as d),
  dias as (
    select a.user_id, a.dia from public.acessos_diarios a, hoje where a.dia > hoje.d - 14
    union select p.user_id, (p.feito_em at time zone 'America/Sao_Paulo')::date from public.progresso_v3 p where p.feito_em > now() - interval '14 days'
    union select e.user_id, (e.criado_em at time zone 'America/Sao_Paulo')::date from public.eventos_v3 e where e.criado_em > now() - interval '14 days'),
  d as (select dias.user_id, count(*) filter (where dia > hoje.d - 14) d14, count(*) filter (where dia > hoje.d - 7) d7,
          count(*) filter (where dia <= hoje.d - 7) dant, max(dia) ult, max(dia) filter (where dia < hoje.d) ant
        from dias, hoje group by dias.user_id),
  et as (select p.user_id, count(*) e14, count(*) filter (where p.feito_em > now() - interval '7 days') e7,
           count(*) filter (where p.feito_em <= now() - interval '7 days') eant
         from public.progresso_v3 p where p.tipo in ('missao', 'missao_antiga') and p.feito_em > now() - interval '14 days' group by p.user_id),
  ab as (select a.user_id, count(*) a14, count(*) filter (where a.dia > hoje.d - 7) a7
         from public.acessos_diarios a, hoje where a.dia > hoje.d - 14 group by a.user_id),
  ev as (select e.user_id, count(*) filter (where tipo = 'copiou_prompt') pr, count(*) filter (where tipo = 'bateu_limite') li,
           count(*) filter (where tipo = 'viu_planos') pl, count(*) filter (where tipo = 'clicou_checkout') ck
         from public.eventos_v3 e where e.criado_em > now() - interval '14 days' group by e.user_id)
  select d.user_id, d.d14::int, d.d7::int, d.dant::int, coalesce(et.e14, 0)::int, coalesce(et.e7, 0)::int, coalesce(et.eant, 0)::int,
         coalesce(ev.pr, 0)::int, coalesce(ab.a14, 0)::int, coalesce(ab.a7, 0)::int, coalesce(ev.li, 0)::int, coalesce(ev.pl, 0)::int,
         coalesce(ev.ck, 0)::int, d.ult, d.ant,
         -- frequência pesa 3, missão concluída 4, conteúdo aberto 1 (até 20), prompt copiado 1 (até 10), recência até 7
         (3 * d.d14 + 4 * coalesce(et.e14, 0) + least(coalesce(ab.a14, 0), 20) + least(coalesce(ev.pr, 0), 10)
          + greatest(0, 7 - ((select h.d from hoje h) - d.ult)))::numeric,
         not coalesce(u.is_anonymous, false)
  from d left join et using (user_id) left join ab using (user_id) left join ev using (user_id)
  join public.profiles pf on pf.id = d.user_id and not pf.is_admin
  join auth.users u on u.id = d.user_id
$function$;

CREATE OR REPLACE FUNCTION public.sinal_v3(p_momento text DEFAULT 'entrada'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid(); v_p record; v_m record; v_cfg jsonb; v_seg jsonb; v_hoje date := public.hoje_br();
  v_ativos int; v_pct int := 0; v_cor text; v_motivo text; v_fixos boolean; v_var text; v_x int; v_base text := 'coorte';
  v_coorte int; v_minhas int; v_fechou int; v_ult_clique timestamptz; v_tipo text; v_preco_de text; v_of record;
  v_pro24_ok boolean; v_va record; v_vb record; v_melhor text; v_prob numeric := 0.5; v_idade int; v_volta int;
  v_conta_ok boolean;
begin
  if v_uid is null then return jsonb_build_object('mostrar', false); end if;
  select * into v_p from public.profiles where id = v_uid;
  if not found or v_p.is_admin or v_p.plano = 'pro' or coalesce(v_p.pro_ate > now(), false) then
    return jsonb_build_object('mostrar', false);
  end if;
  if p_momento not in ('entrada', 'limite', 'nivel') then p_momento := 'entrada'; end if;
  select cfg, segredo into v_cfg, v_seg from public.sinal_config_v3 where id = 1;
  v_cfg := coalesce(v_cfg, '{}'::jsonb); v_seg := coalesce(v_seg, '{}'::jsonb);
  v_conta_ok := public.conta_confirmada_v3(v_uid);  -- AJ2 (B.1)

  select * into v_m from public.sinal_metricas_v3() m where m.user_id = v_uid;
  select count(*), coalesce((100 * count(*) filter (where m.pontos < v_m.pontos) / nullif(count(*), 0))::int, 0)
    into v_ativos, v_pct from public.sinal_metricas_v3() m where m.membro;
  v_idade := v_hoje - (v_p.criado_em at time zone 'America/Sao_Paulo')::date;
  select v_hoje - max(d) into v_volta from (
    select max(dia) d from public.acessos_diarios where user_id = v_uid and dia < v_hoje
    union all select max((feito_em at time zone 'America/Sao_Paulo')::date) from public.progresso_v3
      where user_id = v_uid and (feito_em at time zone 'America/Sao_Paulo')::date < v_hoje
    union all select max((criado_em at time zone 'America/Sao_Paulo')::date) from public.eventos_v3
      where user_id = v_uid and (criado_em at time zone 'America/Sao_Paulo')::date < v_hoje) t;
  v_volta := coalesce(v_volta, 0);
  v_fixos := v_ativos < coalesce((v_cfg->>'min_base')::int, 20);

  if v_volta >= coalesce((v_cfg->>'volta_dias')::int, 3) then v_cor := 'vermelho'; v_motivo := 'sumiu';
  elsif v_idade < coalesce((v_cfg->>'boas_vindas_dias')::int, 3) then v_cor := 'verde'; v_motivo := 'boas_vindas';
  elsif p_momento = 'limite' or coalesce(v_m.limite_14, 0) + coalesce(v_m.planos_14, 0) + coalesce(v_m.checkout_14, 0) > 0 then
    v_cor := 'verde'; v_motivo := 'intencao';
  elsif coalesce(v_m.dias_ant + v_m.missoes_ant, 0) >= coalesce((v_cfg->>'queda_min')::int, 3)
        and (v_m.dias_7 + v_m.missoes_7) <= (v_m.dias_ant + v_m.missoes_ant) * coalesce((v_cfg->>'queda_forte')::numeric, 0.5) then
    v_cor := 'vermelho'; v_motivo := 'caiu';
  elsif v_fixos then
    v_motivo := 'uso';
    if coalesce(v_m.dias_7, 0) <= coalesce((v_cfg #>> '{fixos,vermelho_dias_7}')::int, 1)
       and coalesce(v_m.abertos_7, 0) < coalesce((v_cfg #>> '{fixos,vermelho_abertos_7}')::int, 2) then v_cor := 'vermelho';
    elsif coalesce(v_m.dias_7, 0) >= coalesce((v_cfg #>> '{fixos,verde_dias_7}')::int, 4)
       or coalesce(v_m.limite_14, 0) >= coalesce((v_cfg #>> '{fixos,verde_limite}')::int, 2)
       or coalesce(v_m.missoes_14, 0) >= coalesce((v_cfg #>> '{fixos,verde_missoes}')::int, 3) then v_cor := 'verde';
    else v_cor := 'amarelo'; end if;
  else
    v_motivo := 'percentil';
    v_cor := case when v_m.user_id is null or v_pct < coalesce((v_cfg #>> '{cortes,vermelho_abaixo}')::int, 33) then 'vermelho'
                  when v_pct >= coalesce((v_cfg #>> '{cortes,verde_a_partir}')::int, 67) then 'verde' else 'amarelo' end;
  end if;

  select count(*) into v_minhas from public.progresso_v3 where user_id = v_uid and tipo in ('missao', 'missao_antiga');
  select count(*) into v_coorte from public.profiles q join auth.users u on u.id = q.id and not coalesce(u.is_anonymous, false)
   where not q.is_admin and q.id <> v_uid and q.criado_em between v_p.criado_em - interval '15 days' and v_p.criado_em + interval '15 days';
  if v_coorte >= 5 then
    select (100 * count(*) filter (where n > v_minhas) / count(*))::int into v_x from (
      select (select count(*) from public.progresso_v3 g where g.user_id = q.id and g.tipo in ('missao', 'missao_antiga')) n
      from public.profiles q join auth.users u on u.id = q.id and not coalesce(u.is_anonymous, false)
     where not q.is_admin and q.id <> v_uid and q.criado_em between v_p.criado_em - interval '15 days' and v_p.criado_em + interval '15 days') t;
  else
    v_base := 'ativos';
    select (100 * count(*) filter (where n > v_minhas) / greatest(count(*), 1))::int into v_x from (
      select (select count(*) from public.progresso_v3 g where g.user_id = m.user_id and g.tipo in ('missao', 'missao_antiga')) n
      from public.sinal_metricas_v3() m where m.membro and m.user_id <> v_uid) t;
  end if;

  select count(*) filter (where tipo = 'sinal_visto') vistos,
         count(*) filter (where tipo in ('sinal_resgatou', 'clicou_checkout')) conv into v_va
    from public.eventos_v3 where criado_em > now() - interval '60 days'
     and (ref like v_cor || ':a%' or ref like 'sinal:' || v_cor || ':a%');
  select count(*) filter (where tipo = 'sinal_visto') vistos,
         count(*) filter (where tipo in ('sinal_resgatou', 'clicou_checkout')) conv into v_vb
    from public.eventos_v3 where criado_em > now() - interval '60 days'
     and (ref like v_cor || ':b%' or ref like 'sinal:' || v_cor || ':b%');
  if v_va.vistos >= coalesce((v_cfg #>> '{aprende,min_vistos}')::int, 30) and v_vb.vistos >= coalesce((v_cfg #>> '{aprende,min_vistos}')::int, 30)
     and v_va.conv::numeric / v_va.vistos <> v_vb.conv::numeric / v_vb.vistos then
    v_melhor := case when v_va.conv::numeric / v_va.vistos > v_vb.conv::numeric / v_vb.vistos then 'a' else 'b' end;
    v_prob := coalesce((v_cfg #>> '{aprende,melhor}')::numeric, 0.8);
    v_var := case when random() < v_prob then v_melhor else case v_melhor when 'a' then 'b' else 'a' end end;
  else
    v_var := case when random() < 0.5 then 'a' else 'b' end;
  end if;

  select max(criado_em) into v_ult_clique from public.eventos_v3 where user_id = v_uid and tipo in ('sinal_clicou', 'sinal_resgatou');
  select count(*) into v_fechou from public.eventos_v3 where user_id = v_uid and tipo = 'sinal_fechou'
     and ref like v_cor || ':%' and ref not like '%:nenhuma'
     and criado_em > greatest(now() - make_interval(days => coalesce((v_cfg #>> '{fadiga,pausa_dias}')::int, 3)), coalesce(v_ult_clique, '-infinity'));
  if p_momento = 'entrada' and v_fechou >= coalesce((v_cfg #>> '{fadiga,fechou}')::int, 2) then
    return jsonb_build_object('mostrar', true, 'cor', v_cor, 'variante', v_var, 'motivo', v_motivo, 'momento', p_momento,
      'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'missoes', v_minhas, 'oferta', null, 'pausa', true,
      'metricas', to_jsonb(v_m) - 'user_id' - 'pontos' - 'membro');
  end if;

  v_pro24_ok := not exists (select 1 from public.sinal_ofertas_v3 where user_id = v_uid and tipo = 'pro24'
    and resgatado_em > now() - make_interval(days => coalesce((v_cfg #>> '{pro24,intervalo_dias}')::int, 30)));
  if v_cor = 'vermelho' then
    if v_pro24_ok then v_tipo := 'pro24';
    elsif v_seg #>> '{amarelo,link}' is not null then v_tipo := 'preco'; v_preco_de := 'amarelo'; end if;
  elsif v_seg #>> array[v_cor, 'link'] is not null then v_tipo := 'preco'; v_preco_de := v_cor;
  elsif v_pro24_ok then v_tipo := 'pro24';
  end if;
  -- AJ2 (B.1): visitante anônimo não ganha Pro por 24 h; o cartão pede a conta. Nada é gravado para ele.
  if v_tipo = 'pro24' and not v_conta_ok then
    return jsonb_build_object('mostrar', true, 'cor', v_cor, 'variante', v_var, 'motivo', v_motivo, 'momento', p_momento,
      'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'missoes', v_minhas, 'pausa', false,
      'metricas', to_jsonb(v_m) - 'user_id' - 'pontos' - 'membro',
      'oferta', jsonb_build_object('tipo', 'conta', 'horas', coalesce((v_cfg #>> '{pro24,horas}')::int, 24)));
  end if;
  if v_tipo is not null then
    select * into v_of from public.sinal_ofertas_v3 where user_id = v_uid and cor = v_cor and tipo = v_tipo
       and coalesce(preco_de, '') = coalesce(v_preco_de, '') and resgatado_em is null and valido_ate > now()
     order by criado_em desc limit 1;
    if not found then
      insert into public.sinal_ofertas_v3 (user_id, cor, tipo, preco_de, valido_ate)
      values (v_uid, v_cor, v_tipo, v_preco_de, now() + make_interval(hours => coalesce((v_cfg #>> array['validade_h', v_cor])::int, 48)))
      returning * into v_of;
    end if;
  end if;

  -- AJ2 (B.2): sem 'link' aqui. O link da Cakto sai só depois do clique, pela sinal_link_v3().
  -- Transição: enquanto o site publicado for o antigo (que lê oferta.link), cfg.link_no_cartao = true mantém o link no
  -- cartão para o botão não quebrar em produção. A Parte D desliga (remove a chave) logo depois de publicar o sinal.js novo.
  return jsonb_build_object('mostrar', true, 'cor', v_cor, 'variante', v_var, 'motivo', v_motivo, 'momento', p_momento,
    'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'missoes', v_minhas, 'pausa', false,
    'metricas', to_jsonb(v_m) - 'user_id' - 'pontos' - 'membro',
    'oferta', case when v_of.id is null then null else jsonb_strip_nulls(jsonb_build_object('id', v_of.id, 'tipo', v_of.tipo, 'valido_ate', v_of.valido_ate,
      'horas', coalesce((v_cfg #>> '{pro24,horas}')::int, 24),
      'preco', case when v_of.tipo = 'preco' then v_seg #>> array[v_of.preco_de, 'preco'] end,
      'link', case when v_of.tipo = 'preco' and coalesce((v_cfg ->> 'link_no_cartao')::boolean, false)
                   then v_seg #>> array[v_of.preco_de, 'link'] end)) end);
end $function$;

-- Sem ranking (Pedro: "nao quero porra de ranking"): a função antiga sai do banco.
drop function if exists public.ranking_v3(text, text);
