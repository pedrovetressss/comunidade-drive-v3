-- Comunidade DRIVE AI · Ajustes 8 · Pacote aprovado (backend)
-- Base: origin/main 7437fa70 (PR #270). Migration única e idempotente: pode rodar de novo.
-- NÃO editar migrations antigas; esta substitui as funções vivas conferidas por SELECT
-- (concluir_v3/acessos_hoje_v3/abrir_bau_v3/resgatar_premio_v3/ia_*/sinal_*/aviso_21h_lista_v3).
--
-- Decisões declaradas (onde o contrato deixava escolha):
-- * Anônimo = auth.users.is_anonymous OU profiles.visitante. Conta grátis = não anônimo sem Pro.
-- * Pro ativo = plano='pro' OU pro_ate>now() OU is_admin. Pro pago = plano='pro' OU is_admin
--   (admin tem tudo aberto, então também não abre baú). Pro temporário = só pro_ate>now().
-- * Cotas: anônimo 1 criação NA VIDA (soma de ia_uso_v3.geracoes de todos os dias), só geradores;
--   grátis 3 criações/dia + bônus existentes por cima; Pro/admin 30/dia. Chat 8 grátis / 100 Pro.
--   Posts: teto separado 8 grátis / 30 Pro, não consome criação. Bônus só para grátis.
--   ia_uso_hoje_v3.permitido = restantes_criacoes > 0. Devolução p_delta=-1 vale p/ todos os tipos.
-- * Baú: teto de 5 créditos comuns de ilha na vida conta créditos origem 'ilha:%' (usados+disponíveis)
--   MAIS as linhas antigas de baus_v3 (baú já aberto no modelo velho); ilha já creditada ou já em
--   baus_v3 nunca gera crédito novo. Crédito de prêmio/temporada/sequência não conta no teto de 5.
-- * Prova: 1 crédito consome 1 prova não consumida dos últimos 30 dias (a mais antiga primeiro).
-- * Temporada: critério atingido DENTRO do período pelo feito_em; expira no fim do dia fim+30.
--   Prêmios de sequência (bau:dias-7, pro:dias-30) também materializam em premios_conquistados_v3
--   (expira_em null) quando a sincronização vê melhor_streak suficiente.
-- * Certificado: emissão exige conta confirmada + Pro ativo (pago ou temporário; admin conta como Pro).
--   Uma linha por usuário+tipo+snapshot; reemitir com o mesmo snapshot gira o código (o antigo morre)
--   e mantém emitido_em — o código em claro nunca é guardado, só o sha256.
-- * Conteúdo fechado de projetos: tudo além da vitrine (slug/titulo/linha/capa/tipos/ganho/pro/jornada),
--   ou seja: acao, capa_640, categoria, cenario, cuidados, detalhes_tecnicos, midia, negocio, nivel,
--   o_que_faz, passos, pdf, precisa, primeiro_passo, primeiros_testes, quem_usa.
--   Negócios: primeiro_cliente, prompt, cuidados, projetos. Seed dos data/*.json de origin/main.
-- * Ritmo 1/semana = quiz_v3.p5='pouco' (ou quiz_v3.ritmo.missoes_por_semana=1): sem push das 21h
--   se já concluiu 1+ missão na semana ISO atual.
begin;

create table if not exists public.migracoes_v3 (
  nome text primary key, aplicada_em timestamptz not null default now());
alter table public.migracoes_v3 enable row level security;
revoke all on public.migracoes_v3 from public, anon, authenticated;

-- ---------- Tabelas novas ----------
alter table public.ia_uso_v3
  add column if not exists posts int not null default 0 check (posts >= 0);

create table if not exists public.provas_v3 (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  acao text not null check (acao in ('lp', 'carrossel', 'motion', 'posts')),
  ref text not null check (char_length(ref) between 1 and 160),
  criado_em timestamptz not null default now(),
  consumida_em timestamptz,
  consumida_por text,
  unique (user_id, ref));
create index if not exists provas_v3_user on public.provas_v3 (user_id, criado_em);
alter table public.provas_v3 enable row level security;
revoke all on public.provas_v3 from public, anon, authenticated;

create table if not exists public.creditos_bau_v3 (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  classe text not null check (classe in ('comum', 'especial')),
  marco text check (marco in ('comeco', 'meio', 'fim')),
  origem text not null,
  criado_em timestamptz not null default now(),
  usado_em timestamptz,
  escolha text,
  unique (user_id, origem),
  check ((classe = 'especial') = (marco is not null)));
create index if not exists creditos_bau_v3_user on public.creditos_bau_v3 (user_id, usado_em);
alter table public.creditos_bau_v3 enable row level security;
revoke all on public.creditos_bau_v3 from public, anon, authenticated;
drop policy if exists creditos_bau_v3_ler on public.creditos_bau_v3;
create policy creditos_bau_v3_ler on public.creditos_bau_v3 for select to authenticated using (user_id = auth.uid());
grant select on public.creditos_bau_v3 to authenticated;

create table if not exists public.premios_conquistados_v3 (
  user_id uuid not null references auth.users (id) on delete cascade,
  premio text not null,
  conquistado_em timestamptz not null,
  expira_em timestamptz,
  primary key (user_id, premio));
alter table public.premios_conquistados_v3 enable row level security;
revoke all on public.premios_conquistados_v3 from public, anon, authenticated;
drop policy if exists premios_conquistados_v3_ler on public.premios_conquistados_v3;
create policy premios_conquistados_v3_ler on public.premios_conquistados_v3 for select to authenticated using (user_id = auth.uid());
grant select on public.premios_conquistados_v3 to authenticated;

create table if not exists public.certificados_v3 (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('progresso', 'engenharia')),
  codigo_hash text not null unique,
  nome text not null,
  titulo text not null,
  detalhe jsonb not null default '{}'::jsonb,
  snapshot text not null,
  emitido_em timestamptz not null default now(),
  unique (user_id, tipo, snapshot));
alter table public.certificados_v3 enable row level security;
revoke all on public.certificados_v3 from public, anon, authenticated;

create table if not exists public.conteudo_fechado_v3 (
  tipo text not null check (tipo in ('negocio', 'projeto', 'metodo')),
  ref text not null,
  conteudo jsonb not null,
  primary key (tipo, ref));
alter table public.conteudo_fechado_v3 enable row level security;
revoke all on public.conteudo_fechado_v3 from public, anon, authenticated;

-- liberados_v3 passa a aceitar 'negocio' (conteúdo fechado liberado por baú futuro)
alter table public.liberados_v3 drop constraint if exists liberados_v3_tipo_check;
alter table public.liberados_v3 add constraint liberados_v3_tipo_check
  check (tipo in ('ilha', 'guia', 'projeto', 'negocio'));

-- ---------- Ajudantes internos ----------
create or replace function public.eh_anonimo_v3(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select u.is_anonymous from auth.users u where u.id = p_uid), false)
      or coalesce((select p.visitante from public.profiles p where p.id = p_uid), false)
$$;
create or replace function public.pro_pago_v3(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select plano = 'pro' or is_admin from public.profiles where id = p_uid), false)
$$;
create or replace function public.pro_ativo_v3(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select plano = 'pro' or is_admin or coalesce(pro_ate > now(), false)
                     from public.profiles where id = p_uid), false)
$$;
revoke execute on function public.eh_anonimo_v3(uuid), public.pro_pago_v3(uuid), public.pro_ativo_v3(uuid)
  from public, anon, authenticated;

-- Uso no formato do contrato com o frontend (uma fonte só: ia_consumir e ia_uso_hoje leem daqui)
create or replace function public.uso_json_v3(p_uid uuid, p_permitido boolean) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_anon boolean := public.eh_anonimo_v3(p_uid);
  v_pro boolean := public.pro_ativo_v3(p_uid) and not v_anon;
  v_bonus int := case when v_pro or v_anon then 0 else public.ia_bonus_v3(p_uid) end;
  v_lim_msg int := case when v_pro then 100 when v_anon then 0 else 8 end;
  v_lim_ger int := case when v_pro then 30 when v_anon then 1 else 3 + v_bonus end;
  v_lim_posts int := case when v_pro then 30 when v_anon then 0 else 8 end;
  v_msg int := 0; v_ger int := 0; v_posts int := 0; v_ger_vida int := 0;
  v_pagina int := 0; v_cardapio int := 0; v_perfil int := 0; v_carrossel int := 0; v_motion int := 0;
begin
  select coalesce(mensagens,0), coalesce(geracoes,0), coalesce(posts,0), coalesce(geracoes_pagina,0),
         coalesce(geracoes_cardapio,0), coalesce(geracoes_perfil,0), coalesce(geracoes_carrossel,0),
         coalesce(geracoes_motion,0)
    into v_msg, v_ger, v_posts, v_pagina, v_cardapio, v_perfil, v_carrossel, v_motion
    from public.ia_uso_v3 where user_id = p_uid and dia = public.hoje_br();
  v_msg := coalesce(v_msg,0); v_ger := coalesce(v_ger,0); v_posts := coalesce(v_posts,0);
  if v_anon then
    select coalesce(sum(geracoes),0)::int into v_ger_vida from public.ia_uso_v3 where user_id = p_uid;
  end if;
  return jsonb_build_object(
    'permitido', p_permitido, 'pro', v_pro, 'anonimo', v_anon,
    'mensagens', v_msg, 'lim_mensagens', v_lim_msg,
    'geracoes', case when v_anon then v_ger_vida else v_ger end, 'lim_geracoes', v_lim_ger,
    'bonus', v_bonus, 'posts', v_posts, 'lim_posts', v_lim_posts,
    'restantes_criacoes', greatest(0, v_lim_ger - case when v_anon then v_ger_vida else v_ger end),
    'restantes_posts', greatest(0, v_lim_posts - v_posts),
    'restantes_mensagens', greatest(0, v_lim_msg - v_msg),
    'geracoes_pagina', coalesce(v_pagina,0), 'geracoes_cardapio', coalesce(v_cardapio,0),
    'geracoes_perfil', coalesce(v_perfil,0), 'geracoes_carrossel', coalesce(v_carrossel,0),
    'geracoes_motion', coalesce(v_motion,0));
end $$;
revoke execute on function public.uso_json_v3(uuid, boolean) from public, anon, authenticated;

create or replace function public.ia_consumir_v3(p_uid uuid, p_tipo text, p_delta int default 1) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hoje date := public.hoje_br(); v_anon boolean; v_pro boolean; v_bonus int;
  v_lim_msg int; v_lim_ger int; v_lim_posts int; v_ger_vida int; v_ok boolean;
begin
  if p_uid is null then raise exception 'Sessão expirada.'; end if;
  if p_tipo not in ('mensagem','posts','geracao','geracao_lp','geracao_pagina','geracao_cardapio',
                    'geracao_perfil','geracao_carrossel','geracao_motion') then raise exception 'Tipo inválido.'; end if;
  if p_tipo in ('geracao_lp','geracao') then p_tipo := 'geracao_pagina'; end if;
  perform pg_advisory_xact_lock(hashtext('ia_consumir:' || p_uid::text));
  v_anon := public.eh_anonimo_v3(p_uid);
  v_pro := public.pro_ativo_v3(p_uid) and not v_anon;
  v_bonus := case when v_pro or v_anon then 0 else public.ia_bonus_v3(p_uid) end;
  v_lim_msg := case when v_pro then 100 when v_anon then 0 else 8 end;
  v_lim_ger := case when v_pro then 30 when v_anon then 1 else 3 + v_bonus end;
  v_lim_posts := case when v_pro then 30 when v_anon then 0 else 8 end;
  insert into public.ia_uso_v3 (user_id, dia) values (p_uid, v_hoje) on conflict (user_id, dia) do nothing;
  if p_delta < 0 then
    update public.ia_uso_v3 set
      mensagens = greatest(0, mensagens + case when p_tipo = 'mensagem' then p_delta else 0 end),
      posts = greatest(0, posts + case when p_tipo = 'posts' then p_delta else 0 end),
      geracoes = greatest(0, geracoes + case when p_tipo like 'geracao%' then p_delta else 0 end),
      geracoes_pagina = greatest(0, geracoes_pagina + case when p_tipo = 'geracao_pagina' then p_delta else 0 end),
      geracoes_cardapio = greatest(0, geracoes_cardapio + case when p_tipo = 'geracao_cardapio' then p_delta else 0 end),
      geracoes_perfil = greatest(0, geracoes_perfil + case when p_tipo = 'geracao_perfil' then p_delta else 0 end),
      geracoes_carrossel = greatest(0, geracoes_carrossel + case when p_tipo = 'geracao_carrossel' then p_delta else 0 end),
      geracoes_motion = greatest(0, geracoes_motion + case when p_tipo = 'geracao_motion' then p_delta else 0 end)
    where user_id = p_uid and dia = v_hoje;
    update public.ia_uso_v3 set geracoes_lp = geracoes_pagina + geracoes_cardapio + geracoes_perfil
     where user_id = p_uid and dia = v_hoje;
    return public.uso_json_v3(p_uid, true);
  end if;
  if v_anon and p_tipo not like 'geracao%' then
    return public.uso_json_v3(p_uid, false);
  end if;
  select coalesce(sum(geracoes),0)::int into v_ger_vida from public.ia_uso_v3 where user_id = p_uid;
  update public.ia_uso_v3 set
    mensagens = mensagens + case when p_tipo = 'mensagem' then 1 else 0 end,
    posts = posts + case when p_tipo = 'posts' then 1 else 0 end,
    geracoes = geracoes + case when p_tipo like 'geracao%' then 1 else 0 end,
    geracoes_pagina = geracoes_pagina + case when p_tipo = 'geracao_pagina' then 1 else 0 end,
    geracoes_cardapio = geracoes_cardapio + case when p_tipo = 'geracao_cardapio' then 1 else 0 end,
    geracoes_perfil = geracoes_perfil + case when p_tipo = 'geracao_perfil' then 1 else 0 end,
    geracoes_carrossel = geracoes_carrossel + case when p_tipo = 'geracao_carrossel' then 1 else 0 end,
    geracoes_motion = geracoes_motion + case when p_tipo = 'geracao_motion' then 1 else 0 end
  where user_id = p_uid and dia = v_hoje
    and case when p_tipo = 'mensagem' then mensagens < v_lim_msg
             when p_tipo = 'posts' then posts < v_lim_posts
             when v_anon then v_ger_vida < 1
             else geracoes < v_lim_ger end;
  v_ok := found;
  if not v_ok then
    insert into public.eventos_v3 (user_id, tipo, ref) values (p_uid, 'bateu_limite', 'ia:' || p_tipo);
    return public.uso_json_v3(p_uid, false);
  end if;
  update public.ia_uso_v3 set geracoes_lp = geracoes_pagina + geracoes_cardapio + geracoes_perfil
   where user_id = p_uid and dia = v_hoje;
  return public.uso_json_v3(p_uid, true);
end $$;
revoke execute on function public.ia_consumir_v3(uuid, text, int) from public, anon, authenticated;
grant execute on function public.ia_consumir_v3(uuid, text, int) to service_role;

create or replace function public.ia_uso_hoje_v3() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_uso jsonb;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  v_uso := public.uso_json_v3(v_uid, false);
  return v_uso || jsonb_build_object('permitido', (v_uso->>'restantes_criacoes')::int > 0);
end $$;
revoke execute on function public.ia_uso_hoje_v3() from public, anon;
grant execute on function public.ia_uso_hoje_v3() to authenticated;

-- ---------- Prova de geração + sequência (só a edge, service_role) ----------
create or replace function public.registrar_prova_geracao_v3(p_uid uuid, p_acao text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_dia jsonb; v_nova int := 0;
begin
  if p_uid is null then raise exception 'Sessão expirada.'; end if;
  if p_acao not in ('lp','carrossel','motion','posts') then raise exception 'Ação inválida.'; end if;
  if p_ref is null or char_length(p_ref) not between 1 and 160 then raise exception 'Referência inválida.'; end if;
  insert into public.provas_v3 (user_id, acao, ref) values (p_uid, p_acao, p_ref)
    on conflict (user_id, ref) do nothing;
  get diagnostics v_nova = row_count;
  v_dia := public.registrar_dia_v3(p_uid);
  return jsonb_build_object('prova', true, 'nova', v_nova > 0,
    'dia', jsonb_build_object('streak', v_dia->'streak', 'novo_dia', v_dia->'novo_dia',
                              'ganhou_escudo', v_dia->'ganhou_escudo'));
end $$;
revoke execute on function public.registrar_prova_geracao_v3(uuid, text, text) from public, anon, authenticated;
grant execute on function public.registrar_prova_geracao_v3(uuid, text, text) to service_role;

-- Consome 1 prova disponível (não consumida, últimos 30 dias, a mais antiga). true se consumiu.
create or replace function public.consumir_prova_v3(p_uid uuid, p_por text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  select id into v_id from public.provas_v3
   where user_id = p_uid and consumida_em is null and criado_em > now() - interval '30 days'
   order by criado_em asc limit 1 for update skip locked;
  if v_id is null then return false; end if;
  update public.provas_v3 set consumida_em = now(), consumida_por = p_por where id = v_id;
  return true;
end $$;
create or replace function public.tem_prova_v3(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.provas_v3 where user_id = p_uid and consumida_em is null
                  and criado_em > now() - interval '30 days')
$$;
revoke execute on function public.consumir_prova_v3(uuid, text), public.tem_prova_v3(uuid)
  from public, anon, authenticated;

-- Etapas concluídas (missões) e marcos do baú especial
create or replace function public.etapas_concluidas_v3(p_uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.progresso_v3 where user_id = p_uid and tipo in ('missao','missao_antiga')
$$;
revoke execute on function public.etapas_concluidas_v3(uuid) from public, anon, authenticated;

-- Ilhas grátis concluídas que ainda podem virar crédito comum (sem crédito e sem baú antigo),
-- na ordem em que fecharam. Ilha liberada por baú não entra (opções de baú são Pro; a trava fica).
create or replace function public.ilhas_elegiveis_bau_v3(p_uid uuid) returns table (ilha text, fechou_em timestamptz)
language sql stable security definer set search_path = '' as $$
  select i.ilha, max(p.feito_em)
    from (select distinct ilha from public.catalogo_v3
           where tipo = 'missao' and ilha is not null
             and not exists (select 1 from public.catalogo_v3 c2
                              where c2.tipo = 'missao' and c2.ilha = catalogo_v3.ilha and c2.pro)) i
    join public.catalogo_v3 c on c.tipo = 'missao' and c.ilha = i.ilha
    join public.progresso_v3 p on p.user_id = p_uid and p.tipo = 'missao' and p.ref = c.ref
   where public.ilha_concluida_v3(p_uid, i.ilha)
     and not exists (select 1 from public.creditos_bau_v3 cb
                      where cb.user_id = p_uid and cb.origem = 'ilha:' || i.ilha)
     and not exists (select 1 from public.baus_v3 b where b.user_id = p_uid and b.ilha = i.ilha)
     and not exists (select 1 from public.liberados_v3 l
                      where l.user_id = p_uid and l.tipo = 'ilha' and l.ref = i.ilha)
   group by i.ilha order by 2, 1
$$;
revoke execute on function public.ilhas_elegiveis_bau_v3(uuid) from public, anon, authenticated;

-- Quantos créditos comuns de ilha a pessoa já teve na vida (teto 5), incluindo baú antigo.
create or replace function public.comuns_de_ilha_v3(p_uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (select count(*)::int from public.creditos_bau_v3
           where user_id = p_uid and classe = 'comum' and origem like 'ilha:%')
       + (select count(*)::int from public.baus_v3 where user_id = p_uid)
$$;
revoke execute on function public.comuns_de_ilha_v3(uuid) from public, anon, authenticated;

-- Pendente de prova: existe crédito por nascer (ilha elegível dentro do teto ou marco atingido)
-- e nenhuma prova disponível para fazê-lo nascer agora.
create or replace function public.pendente_prova_v3(p_uid uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_etapas int := public.etapas_concluidas_v3(p_uid);
begin
  if public.eh_anonimo_v3(p_uid) then return false; end if;
  if public.tem_prova_v3(p_uid) then return false; end if;
  if public.comuns_de_ilha_v3(p_uid) < 5
     and exists (select 1 from public.ilhas_elegiveis_bau_v3(p_uid)) then return true; end if;
  return (v_etapas >= 7 and not exists (select 1 from public.creditos_bau_v3 where user_id = p_uid and origem = 'marco:comeco'))
      or (v_etapas >= 25 and not exists (select 1 from public.creditos_bau_v3 where user_id = p_uid and origem = 'marco:meio'))
      or (v_etapas >= 60 and not exists (select 1 from public.creditos_bau_v3 where user_id = p_uid and origem = 'marco:fim'));
end $$;
revoke execute on function public.pendente_prova_v3(uuid) from public, anon, authenticated;

create or replace function public.creditos_bau_json_v3(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_etapas int := public.etapas_concluidas_v3(p_uid); v_proximo jsonb;
begin
  -- próximo marco = primeiro ainda sem crédito (atingido e pendente de prova continua sendo ele)
  select case when not exists (select 1 from public.creditos_bau_v3 where user_id = p_uid and origem = 'marco:comeco')
                then jsonb_build_object('marco','comeco','meta',7,'feitas',v_etapas)
              when not exists (select 1 from public.creditos_bau_v3 where user_id = p_uid and origem = 'marco:meio')
                then jsonb_build_object('marco','meio','meta',25,'feitas',v_etapas)
              when not exists (select 1 from public.creditos_bau_v3 where user_id = p_uid and origem = 'marco:fim')
                then jsonb_build_object('marco','fim','meta',60,'feitas',v_etapas)
              else null end into v_proximo;
  return jsonb_build_object(
    'comum', (select count(*)::int from public.creditos_bau_v3
               where user_id = p_uid and classe = 'comum' and usado_em is null),
    'especial', (select count(*)::int from public.creditos_bau_v3
                  where user_id = p_uid and classe = 'especial' and usado_em is null),
    'marcos_disponiveis', coalesce((select jsonb_agg(marco order by criado_em) from public.creditos_bau_v3
               where user_id = p_uid and classe = 'especial' and usado_em is null), '[]'::jsonb),
    'marcos_usados', coalesce((select jsonb_agg(marco order by usado_em) from public.creditos_bau_v3
               where user_id = p_uid and classe = 'especial' and usado_em is not null), '[]'::jsonb),
    'proximo_marco', v_proximo,
    'pendente_prova', public.pendente_prova_v3(p_uid));
end $$;
revoke execute on function public.creditos_bau_json_v3(uuid) from public, anon, authenticated;

-- Faz nascer os créditos que já são devidos e têm prova (ilhas grátis dentro do teto de 5
-- e marcos atingidos). Devolve os novos: [{classe, origem, marco}].
create or replace function public.conceder_creditos_bau_v3(p_uid uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_novos jsonb := '[]'::jsonb; v_ilha text; v_marco text; v_meta int; v_etapas int;
begin
  if public.eh_anonimo_v3(p_uid) then return v_novos; end if;
  perform pg_advisory_xact_lock(hashtext('bau:' || p_uid::text));
  for v_ilha in select ilha from public.ilhas_elegiveis_bau_v3(p_uid) loop
    exit when public.comuns_de_ilha_v3(p_uid) >= 5;
    exit when not public.consumir_prova_v3(p_uid, 'ilha:' || v_ilha);
    insert into public.creditos_bau_v3 (user_id, classe, origem) values (p_uid, 'comum', 'ilha:' || v_ilha)
      on conflict (user_id, origem) do nothing;
    if found then
      v_novos := v_novos || jsonb_build_object('classe','comum','origem','ilha:' || v_ilha,'marco',null);
    end if;
  end loop;
  v_etapas := public.etapas_concluidas_v3(p_uid);
  foreach v_marco in array array['comeco','meio','fim'] loop
    v_meta := case v_marco when 'comeco' then 7 when 'meio' then 25 else 60 end;
    continue when v_etapas < v_meta;
    continue when exists (select 1 from public.creditos_bau_v3
                           where user_id = p_uid and origem = 'marco:' || v_marco);
    exit when not public.consumir_prova_v3(p_uid, 'marco:' || v_marco);
    insert into public.creditos_bau_v3 (user_id, classe, marco, origem)
      values (p_uid, 'especial', v_marco, 'marco:' || v_marco)
      on conflict (user_id, origem) do nothing;
    if found then
      v_novos := v_novos || jsonb_build_object('classe','especial','origem','marco:' || v_marco,'marco',v_marco);
    end if;
  end loop;
  return v_novos;
end $$;
revoke execute on function public.conceder_creditos_bau_v3(uuid) from public, anon, authenticated;

create or replace function public.reivindicar_creditos_bau_v3() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_novos jsonb;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if public.eh_anonimo_v3(v_uid) then raise exception 'Crie sua conta grátis para reivindicar o baú.'; end if;
  v_novos := public.conceder_creditos_bau_v3(v_uid);
  return jsonb_build_object('creditos_bau', public.creditos_bau_json_v3(v_uid), 'novos', v_novos,
                            'pendente_prova', public.pendente_prova_v3(v_uid));
end $$;
revoke execute on function public.reivindicar_creditos_bau_v3() from public, anon;
grant execute on function public.reivindicar_creditos_bau_v3() to authenticated;

-- ---------- Opções do baú (listas fechadas do pacote aprovado) ----------
-- Engenharia nunca entra em comum/comeco/meio; só no fim, como curso inteiro (ilhas Pro 2–7).
create or replace function public.bau_opcoes_lista_v3(p_classe text, p_marco text)
returns table (tipo text, ref text, titulo text, de text, ordem int)
language sql stable security definer set search_path = '' as $$
  select t.tipo, t.ref, t.titulo, t.de, t.ordem from (values
    -- comum: conteúdos comuns
    ('comum', null, 'ilha', 'jarvis-3', 'JARVIS com memória', 'Crie seu JARVIS', 1),
    ('comum', null, 'ilha', 'pagina-de-vendas-2', 'Página montada', 'Monte sua página de vendas', 2),
    ('comum', null, 'ilha', 'openbot-2', 'Bots que você controla', 'Monte sua equipe de IA', 3),
    ('comum', null, 'ilha', 'video-e-motion-2', 'Mascote 3D no Blender', 'Crie vídeos e animações com Claude', 4),
    ('comum', null, 'ilha', 'anuncios-com-ia-2', '5 anúncios estáticos', 'Crie e analise seus anúncios com IA', 5),
    ('comum', null, 'ilha', 'claude-do-zero-3', 'Claude Code no seu computador', 'Aprenda a usar o Claude, do zero ao avançado', 6),
    ('comum', null, 'guia', 'nota-fiscal-automatica', 'Emita nota fiscal sozinho a cada venda', 'Guias', 7),
    ('comum', null, 'guia', 'seguranca-do-app', 'Deixe seu app seguro antes de publicar', 'Guias', 8),
    -- especial comeco/meio: importantes, sem Engenharia
    ('especial', 'comeco', 'ilha', 'pagina-de-vendas-3', 'Página que vende no celular', 'Monte sua página de vendas', 1),
    ('especial', 'comeco', 'ilha', 'carrosseis-2', 'Toda manhã, você só aprova', 'Carrosséis automáticos com IA', 2),
    ('especial', 'comeco', 'ilha', 'openbot-3', 'Equipe no automático', 'Monte sua equipe de IA', 3),
    ('especial', 'comeco', 'ilha', 'video-e-motion-3', 'Vídeo gravado editado pela IA', 'Crie vídeos e animações com Claude', 4),
    ('especial', 'comeco', 'ilha', 'venda-sites-locais-2', 'Feche e entregue', 'Venda sites para negócios locais', 5),
    ('especial', 'comeco', 'ilha', 'venda-sites-locais-3', 'Cliente no topo do Maps', 'Venda sites para negócios locais', 6),
    ('especial', 'comeco', 'ilha', 'atendimento-whatsapp-2', 'Do contato à venda', 'IA para atender seus clientes', 7),
    ('especial', 'comeco', 'ilha', 'anuncios-com-ia-3', 'Vídeo UGC com IA', 'Crie e analise seus anúncios com IA', 8),
    ('especial', 'comeco', 'ilha', 'grupo-de-ofertas-2', 'Grupo enchendo', 'Monte um grupo de ofertas que roda sozinho', 9),
    ('especial', 'comeco', 'ilha', 'crie-seu-app-2', 'App nas lojas', 'Crie seu app de celular', 10),
    ('especial', 'comeco', 'ilha', 'claude-do-zero-4', 'Criar com o Claude', 'Aprenda a usar o Claude, do zero ao avançado', 11),
    ('especial', 'meio', 'ilha', 'pagina-de-vendas-3', 'Página que vende no celular', 'Monte sua página de vendas', 1),
    ('especial', 'meio', 'ilha', 'carrosseis-2', 'Toda manhã, você só aprova', 'Carrosséis automáticos com IA', 2),
    ('especial', 'meio', 'ilha', 'openbot-3', 'Equipe no automático', 'Monte sua equipe de IA', 3),
    ('especial', 'meio', 'ilha', 'video-e-motion-3', 'Vídeo gravado editado pela IA', 'Crie vídeos e animações com Claude', 4),
    ('especial', 'meio', 'ilha', 'venda-sites-locais-2', 'Feche e entregue', 'Venda sites para negócios locais', 5),
    ('especial', 'meio', 'ilha', 'venda-sites-locais-3', 'Cliente no topo do Maps', 'Venda sites para negócios locais', 6),
    ('especial', 'meio', 'ilha', 'atendimento-whatsapp-2', 'Do contato à venda', 'IA para atender seus clientes', 7),
    ('especial', 'meio', 'ilha', 'anuncios-com-ia-3', 'Vídeo UGC com IA', 'Crie e analise seus anúncios com IA', 8),
    ('especial', 'meio', 'ilha', 'grupo-de-ofertas-2', 'Grupo enchendo', 'Monte um grupo de ofertas que roda sozinho', 9),
    ('especial', 'meio', 'ilha', 'crie-seu-app-2', 'App nas lojas', 'Crie seu app de celular', 10),
    ('especial', 'meio', 'ilha', 'claude-do-zero-4', 'Criar com o Claude', 'Aprenda a usar o Claude, do zero ao avançado', 11),
    -- especial fim: importantes + o curso de Engenharia inteiro
    ('especial', 'fim', 'ilha', 'pagina-de-vendas-3', 'Página que vende no celular', 'Monte sua página de vendas', 1),
    ('especial', 'fim', 'ilha', 'carrosseis-2', 'Toda manhã, você só aprova', 'Carrosséis automáticos com IA', 2),
    ('especial', 'fim', 'ilha', 'openbot-3', 'Equipe no automático', 'Monte sua equipe de IA', 3),
    ('especial', 'fim', 'ilha', 'video-e-motion-3', 'Vídeo gravado editado pela IA', 'Crie vídeos e animações com Claude', 4),
    ('especial', 'fim', 'ilha', 'venda-sites-locais-2', 'Feche e entregue', 'Venda sites para negócios locais', 5),
    ('especial', 'fim', 'ilha', 'venda-sites-locais-3', 'Cliente no topo do Maps', 'Venda sites para negócios locais', 6),
    ('especial', 'fim', 'ilha', 'atendimento-whatsapp-2', 'Do contato à venda', 'IA para atender seus clientes', 7),
    ('especial', 'fim', 'ilha', 'anuncios-com-ia-3', 'Vídeo UGC com IA', 'Crie e analise seus anúncios com IA', 8),
    ('especial', 'fim', 'ilha', 'grupo-de-ofertas-2', 'Grupo enchendo', 'Monte um grupo de ofertas que roda sozinho', 9),
    ('especial', 'fim', 'ilha', 'crie-seu-app-2', 'App nas lojas', 'Crie seu app de celular', 10),
    ('especial', 'fim', 'ilha', 'claude-do-zero-4', 'Criar com o Claude', 'Aprenda a usar o Claude, do zero ao avançado', 11),
    ('especial', 'fim', 'curso', 'engenharia-de-ia', 'Engenharia de IA completa (ilhas 2 a 7)', 'Vire engenheiro de IA', 12)
  ) as t(classe, marco, tipo, ref, titulo, de, ordem)
  where t.classe = p_classe and (p_classe = 'comum' or t.marco = p_marco)
$$;
revoke execute on function public.bau_opcoes_lista_v3(text, text) from public, anon, authenticated;

create or replace function public.opcoes_bau_v3(p_classe text, p_marco text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if p_classe not in ('comum','especial') then raise exception 'Classe inválida.'; end if;
  if p_classe = 'especial' and coalesce(p_marco,'') not in ('comeco','meio','fim') then
    raise exception 'Marco inválido.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('tipo', o.tipo, 'ref', o.ref, 'titulo', o.titulo, 'de', o.de,
                                        'classe', p_classe, 'marco', case when p_classe = 'especial' then p_marco end)
                     order by o.ordem)
      from public.bau_opcoes_lista_v3(p_classe, p_marco) o
     where case when o.tipo = 'curso' then
             exists (select 1 from unnest(array['engenharia-de-ia-2','engenharia-de-ia-3','engenharia-de-ia-4',
                                                'engenharia-de-ia-5','engenharia-de-ia-6','engenharia-de-ia-7']) ilha
                      where not exists (select 1 from public.liberados_v3 l
                                         where l.user_id = v_uid and l.tipo = 'ilha' and l.ref = ilha))
           else not exists (select 1 from public.liberados_v3 l
                             where l.user_id = v_uid and l.tipo = o.tipo and l.ref = o.ref) end
  ), '[]'::jsonb);
end $$;
revoke execute on function public.opcoes_bau_v3(text, text) from public, anon;
grant execute on function public.opcoes_bau_v3(text, text) to authenticated;

-- Assinatura antiga sai (front novo usa classe/escolha/marco); sem ambiguidade de overload.
drop function if exists public.abrir_bau_v3(text, text[]);
create or replace function public.abrir_bau_v3(p_classe text, p_escolha text, p_marco text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_credito record; v_tipo text := split_part(coalesce(p_escolha,''), ':', 1);
  v_ref text := substr(coalesce(p_escolha,''), length(split_part(coalesce(p_escolha,''), ':', 1)) + 2);
  v_marco text := p_marco;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if public.eh_anonimo_v3(v_uid) then raise exception 'Crie sua conta grátis para abrir o baú.'; end if;
  if public.pro_pago_v3(v_uid) then raise exception 'No Pro tudo já está aberto. Seu crédito fica guardado.'; end if;
  if p_classe not in ('comum','especial') then raise exception 'Classe inválida.'; end if;
  if p_classe = 'especial' and v_marco is not null and v_marco not in ('comeco','meio','fim') then
    raise exception 'Marco inválido.';
  end if;
  perform pg_advisory_xact_lock(hashtext('bau:' || v_uid::text));
  -- crédito disponível (especial sem marco: o mais antigo; o marco dele manda nas opções)
  select * into v_credito from public.creditos_bau_v3
   where user_id = v_uid and classe = p_classe and usado_em is null
     and (p_classe = 'comum' or v_marco is null or marco = v_marco)
   order by criado_em asc limit 1 for update;
  if not found then raise exception 'Você não tem crédito de baú % disponível.', p_classe; end if;
  if p_classe = 'especial' then v_marco := v_credito.marco; end if;
  if not exists (select 1 from public.bau_opcoes_lista_v3(p_classe, v_marco) o
                  where o.tipo = v_tipo and o.ref = v_ref) then
    raise exception 'Esse conteúdo não está neste baú.';
  end if;
  if v_tipo <> 'curso' and exists (select 1 from public.liberados_v3
                                    where user_id = v_uid and tipo = v_tipo and ref = v_ref) then
    raise exception 'Esse conteúdo já está liberado para você.';
  end if;
  if v_tipo = 'curso' then
    insert into public.liberados_v3 (user_id, tipo, ref, por_ilha)
      select v_uid, 'ilha', ilha, 'bau:especial:fim' from unnest(
        array['engenharia-de-ia-2','engenharia-de-ia-3','engenharia-de-ia-4',
              'engenharia-de-ia-5','engenharia-de-ia-6','engenharia-de-ia-7']) ilha
      on conflict do nothing;
  else
    insert into public.liberados_v3 (user_id, tipo, ref, por_ilha)
      values (v_uid, v_tipo, v_ref, 'bau:' || p_classe || coalesce(':' || v_marco, ''))
      on conflict do nothing;
  end if;
  update public.creditos_bau_v3 set usado_em = now(), escolha = p_escolha where id = v_credito.id;
  return jsonb_build_object('liberado', p_escolha, 'classe', p_classe, 'marco', v_marco,
                            'creditos_bau', public.creditos_bau_json_v3(v_uid));
end $$;
revoke execute on function public.abrir_bau_v3(text, text, text) from public, anon;
grant execute on function public.abrir_bau_v3(text, text, text) to authenticated;

-- ---------- Prêmios conquistados (materializa temporada passada também, p/ resgate tardio) ----------
create or replace function public.sincronizar_premios_v3(p_uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_t record; v_quando timestamptz; v_melhor int;
begin
  if public.eh_anonimo_v3(p_uid) then return; end if;
  for v_t in select * from public.temporadas_v3 loop
    -- baú da temporada: 5 missões da jornada feitas dentro do período
    select feito_em into v_quando from (
      select p.feito_em, row_number() over (order by p.feito_em) n
        from public.progresso_v3 p join public.catalogo_v3 c
          on c.tipo = 'missao' and c.ref = p.ref and c.grupo = v_t.jornada
       where p.user_id = p_uid and p.tipo = 'missao'
         and (p.feito_em at time zone 'America/Sao_Paulo')::date between v_t.inicio and v_t.fim
    ) s where n = 5;
    if v_quando is not null then
      insert into public.premios_conquistados_v3 (user_id, premio, conquistado_em, expira_em)
      values (p_uid, 'bau:temporada:' || v_t.id, v_quando,
              ((v_t.fim + 31)::timestamp at time zone 'America/Sao_Paulo'))
      on conflict (user_id, premio) do nothing;
    end if;
    -- Pro da temporada: ilhas grátis da jornada completas, fechando dentro do período
    select max(p.feito_em) into v_quando
      from public.catalogo_v3 c join public.progresso_v3 p
        on p.user_id = p_uid and p.tipo = 'missao' and p.ref = c.ref
     where c.tipo = 'missao' and c.grupo = v_t.jornada and not c.pro;
    if v_quando is not null and public.ilhas_gratis_v3(p_uid, v_t.jornada)
       and (v_quando at time zone 'America/Sao_Paulo')::date between v_t.inicio and v_t.fim then
      insert into public.premios_conquistados_v3 (user_id, premio, conquistado_em, expira_em)
      values (p_uid, 'pro:temporada:' || v_t.id, v_quando,
              ((v_t.fim + 31)::timestamp at time zone 'America/Sao_Paulo'))
      on conflict (user_id, premio) do nothing;
    end if;
  end loop;
  select coalesce(melhor_streak, 0) into v_melhor from public.profiles where id = p_uid;
  if v_melhor >= 7 then
    insert into public.premios_conquistados_v3 (user_id, premio, conquistado_em, expira_em)
    values (p_uid, 'bau:dias-7', now(), null) on conflict (user_id, premio) do nothing;
  end if;
  if v_melhor >= 30 then
    insert into public.premios_conquistados_v3 (user_id, premio, conquistado_em, expira_em)
    values (p_uid, 'pro:dias-30', now(), null) on conflict (user_id, premio) do nothing;
  end if;
end $$;
revoke execute on function public.sincronizar_premios_v3(uuid) from public, anon, authenticated;

create or replace function public.premios_conquistados_json_v3(p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('premio', pc.premio, 'conquistado_em', pc.conquistado_em,
                                               'expira_em', pc.expira_em) order by pc.conquistado_em), '[]'::jsonb)
    from public.premios_conquistados_v3 pc
   where pc.user_id = p_uid
     and (pc.expira_em is null or pc.expira_em > now())
     and not exists (select 1 from public.premios_v3 pr where pr.user_id = p_uid and pr.premio = pc.premio)
$$;
revoke execute on function public.premios_conquistados_json_v3(uuid) from public, anon, authenticated;

-- Resgate: baú vira crédito comum (exige e consome prova); Pro empilha em pro_ate mesmo já sendo Pro.
create or replace function public.resgatar_premio_v3(p_premio text, p_escolha text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_tipo text := split_part(coalesce(p_premio,''), ':', 1); v_ate timestamptz;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if public.eh_anonimo_v3(v_uid) then raise exception 'Crie sua conta grátis para resgatar o prêmio.'; end if;
  if p_premio is null or v_tipo not in ('bau','pro') then raise exception 'Prêmio inexistente.'; end if;
  perform pg_advisory_xact_lock(hashtext('bau:' || v_uid::text));
  perform public.sincronizar_premios_v3(v_uid);
  if exists (select 1 from public.premios_v3 where user_id = v_uid and premio = p_premio) then
    raise exception 'Este prêmio já foi resgatado.';
  end if;
  if not exists (select 1 from public.premios_conquistados_v3
                  where user_id = v_uid and premio = p_premio
                    and (expira_em is null or expira_em > now())) then
    raise exception 'Este prêmio ainda não foi conquistado ou já expirou.';
  end if;
  if v_tipo = 'bau' then
    if not public.consumir_prova_v3(v_uid, 'premio:' || p_premio) then
      raise exception 'Gere algo com a IA primeiro: o baú pede uma prova dos últimos 30 dias.';
    end if;
    insert into public.premios_v3 (user_id, premio, escolha) values (v_uid, p_premio, p_escolha);
    insert into public.creditos_bau_v3 (user_id, classe, origem)
      values (v_uid, 'comum', 'premio:' || p_premio) on conflict (user_id, origem) do nothing;
    return jsonb_build_object('credito', 'comum', 'creditos_bau', public.creditos_bau_json_v3(v_uid));
  end if;
  select greatest(coalesce(pro_ate, now()), now()) + interval '3 days' into v_ate
    from public.profiles where id = v_uid;
  insert into public.premios_v3 (user_id, premio) values (v_uid, p_premio);
  perform set_config('drive.interno', '1', true);
  update public.profiles set pro_ate = v_ate where id = v_uid;
  perform set_config('drive.interno', '', true);
  return jsonb_build_object('pro_ate', v_ate);
end $$;
revoke execute on function public.resgatar_premio_v3(text, text) from public, anon;
grant execute on function public.resgatar_premio_v3(text, text) to authenticated;

-- ---------- Concluir (corpo vivo + crédito de baú, pendência de prova e prêmios) ----------
create or replace function public.concluir_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_cat record; v_nivel smallint; v_admin boolean; v_novo int := 0;
  v_dia jsonb; v_badges text[]; v_depois smallint; v_ilha text; v_jornada text;
  v_plano text; v_pro_ate timestamptz; v_novos jsonb := '[]'::jsonb; v_credito jsonb;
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
  if v_novo > 0 then
    perform public.sincronizar_premios_v3(v_uid);
    v_novos := public.conceder_creditos_bau_v3(v_uid);
    if jsonb_array_length(v_novos) > 0 then v_credito := v_novos->0; end if;
  end if;
  return jsonb_build_object('novo', v_novo > 0, 'dia', v_dia, 'badges', to_jsonb(v_badges), 'ilha_concluida', v_ilha,
                            'jornada_concluida', v_jornada, 'nivel_antes', v_nivel, 'nivel', v_depois, 'subiu', v_depois > v_nivel,
                            'credito_bau', v_credito, 'pendente_prova', public.pendente_prova_v3(v_uid),
                            'premios_conquistados', public.premios_conquistados_json_v3(v_uid));
end $$;
revoke execute on function public.concluir_v3(text, text) from public, anon;
grant execute on function public.concluir_v3(text, text) to authenticated;

-- ---------- Acessos de hoje (campos atuais + créditos do baú + prêmios conquistados) ----------
create or replace function public.acessos_hoje_v3() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  perform public.sincronizar_premios_v3(v_uid);
  return jsonb_build_object(
    'refs', coalesce((select jsonb_agg(substr(ref, 4)) from public.acessos_diarios
                       where user_id = v_uid and dia = public.hoje_br() and ref like 'v3:%'), '[]'::jsonb),
    'liberados', coalesce((select jsonb_agg(tipo || ':' || ref) from public.liberados_v3 where user_id = v_uid), '[]'::jsonb),
    'baus', coalesce((select jsonb_agg(ilha) from public.baus_v3 where user_id = v_uid), '[]'::jsonb),
    'premios', coalesce((select jsonb_agg(premio) from public.premios_v3 where user_id = v_uid), '[]'::jsonb),
    'creditos_bau', public.creditos_bau_json_v3(v_uid),
    'premios_conquistados', public.premios_conquistados_json_v3(v_uid));
end $$;
revoke execute on function public.acessos_hoje_v3() from public, anon;
grant execute on function public.acessos_hoje_v3() to authenticated;

-- ---------- Certificado ----------
create or replace function public.emitir_certificado_v3(p_tipo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_nome text; v_nivel smallint; v_titulo text; v_detalhe jsonb;
  v_snapshot text; v_codigo text; v_hash text; v_linha record; v_ilhas int;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if p_tipo not in ('progresso','engenharia') then raise exception 'Tipo de certificado inválido.'; end if;
  if not public.conta_confirmada_v3(v_uid) then
    raise exception 'Confirme seu e-mail para emitir o certificado.';
  end if;
  if not public.pro_ativo_v3(v_uid) then
    raise exception 'O certificado abre no Pro.';
  end if;
  select nullif(trim(nome), ''), nivel into v_nome, v_nivel from public.profiles where id = v_uid;
  if v_nome is null then raise exception 'Coloque seu nome no perfil para emitir o certificado.'; end if;
  if p_tipo = 'progresso' then
    if coalesce(v_nivel, 1) < 2 then raise exception 'O certificado de progresso sai a partir do nível 2.'; end if;
    v_titulo := 'Progresso Drive AI — Nível ' || v_nivel;
    v_detalhe := jsonb_build_object('nivel', v_nivel, 'etapas', public.etapas_concluidas_v3(v_uid));
    v_snapshot := v_nome || '|nivel:' || v_nivel;
  else
    select count(*)::int into v_ilhas from unnest(
      array['engenharia-de-ia-1','engenharia-de-ia-2','engenharia-de-ia-3',
            'engenharia-de-ia-4','engenharia-de-ia-5','engenharia-de-ia-6']) ilha
     where public.ilha_concluida_v3(v_uid, ilha);
    if v_ilhas < 6 then raise exception 'O certificado de Engenharia sai com as ilhas 1 a 6 completas.'; end if;
    v_titulo := 'Engenharia de IA — Drive AI';
    v_detalhe := jsonb_build_object('ilhas', 6, 'etapas', public.etapas_concluidas_v3(v_uid));
    v_snapshot := v_nome || '|engenharia:6';
  end if;
  -- Código novo a cada emissão (só o hash fica guardado); mesmo snapshot = mesma linha,
  -- emitido_em original, código antigo deixa de valer.
  v_codigo := 'DRIVE-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4))
           || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4))
           || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4))
           || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
  v_hash := encode(sha256(convert_to(v_codigo, 'UTF8')), 'hex');
  insert into public.certificados_v3 (user_id, tipo, codigo_hash, nome, titulo, detalhe, snapshot)
  values (v_uid, p_tipo, v_hash, v_nome, v_titulo, v_detalhe, v_snapshot)
  on conflict (user_id, tipo, snapshot) do update
    set codigo_hash = excluded.codigo_hash, detalhe = excluded.detalhe
  returning * into v_linha;
  return jsonb_build_object('codigo', v_codigo, 'nome', v_linha.nome, 'tipo', v_linha.tipo,
                            'titulo', v_linha.titulo, 'emitido_em', v_linha.emitido_em, 'detalhe', v_linha.detalhe);
end $$;
revoke execute on function public.emitir_certificado_v3(text) from public, anon;
grant execute on function public.emitir_certificado_v3(text) to authenticated;

create or replace function public.verificar_certificado_v3(p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_linha record;
begin
  if p_codigo is null or char_length(trim(p_codigo)) < 8 then
    return jsonb_build_object('valido', false);
  end if;
  select nome, tipo, titulo, emitido_em, detalhe into v_linha from public.certificados_v3
   where codigo_hash = encode(sha256(convert_to(upper(trim(p_codigo)), 'UTF8')), 'hex');
  if not found then return jsonb_build_object('valido', false); end if;
  return jsonb_build_object('valido', true, 'nome', v_linha.nome, 'tipo', v_linha.tipo,
                            'titulo', v_linha.titulo, 'emitido_em', v_linha.emitido_em, 'detalhe', v_linha.detalhe);
end $$;
revoke execute on function public.verificar_certificado_v3(text) from public;
grant execute on function public.verificar_certificado_v3(text) to anon, authenticated;

-- ---------- Negócios/projetos fechados ----------
create or replace function public.conteudo_fechado_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_conteudo jsonb;
begin
  if p_tipo not in ('negocio','projeto','metodo') then raise exception 'Tipo inválido.'; end if;
  select conteudo into v_conteudo from public.conteudo_fechado_v3 where tipo = p_tipo and ref = p_ref;
  if not found then raise exception 'Conteúdo inexistente.'; end if;
  if v_uid is null or public.eh_anonimo_v3(v_uid) then
    return jsonb_build_object('permitido', false, 'motivo', 'pro');
  end if;
  if public.pro_ativo_v3(v_uid) or public.liberado_v3(v_uid, p_tipo, p_ref) then
    return jsonb_build_object('permitido', true, 'conteudo', v_conteudo);
  end if;
  return jsonb_build_object('permitido', false, 'motivo', 'pro');
end $$;
revoke execute on function public.conteudo_fechado_v3(text, text) from public;
grant execute on function public.conteudo_fechado_v3(text, text) to anon, authenticated;

-- ---------- Aviso das 21h: ritmo 1/semana cumprido não recebe empurrão ----------
create or replace function public.aviso_21h_lista_v3() returns table (endpoint text, p256dh text, auth text, streak int)
language sql stable security definer set search_path = '' as $$
  select s.endpoint, s.p256dh, s.auth, p.streak
    from public.push_v3 s join public.profiles p on p.id = s.user_id
   where coalesce(p.streak, 0) > 0 and p.ultimo_dia_streak is distinct from public.hoje_br()
     and not (
       coalesce(p.quiz_v3->>'p5' = 'pouco' or p.quiz_v3->'ritmo'->>'missoes_por_semana' = '1', false)
       and exists (select 1 from public.progresso_v3 g
                    where g.user_id = p.id and g.tipo in ('missao','missao_antiga')
                      and (g.feito_em at time zone 'America/Sao_Paulo')::date
                          >= date_trunc('week', public.hoje_br())::date)
     )
$$;
revoke execute on function public.aviso_21h_lista_v3() from public, anon, authenticated;
grant execute on function public.aviso_21h_lista_v3() to service_role;

-- ---------- Sinal: missões no lugar de etapas/eng_etapa (definição viva corrigida) ----------
-- A viva lia v_m.etapas_* de sinal_metricas_v3 (que já devolve missoes_*) e contava
-- progresso 'etapa'/'eng_etapa'. Agora: missao/missao_antiga e missoes_*/verde_missoes
-- (verde_etapas antigo segue como reserva). Regra do sinal verde preservada: só conta
-- confirmada + primeira geração (final-sinal-verde-geracao.sql).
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
revoke execute on function public.sinal_metricas_v3() from public, anon, authenticated;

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
       or coalesce(v_m.missoes_14, 0) >= coalesce((v_cfg #>> '{fixos,verde_missoes}')::int, (v_cfg #>> '{fixos,verde_etapas}')::int, 3) then v_cor := 'verde';
    else v_cor := 'amarelo'; end if;
  else
    v_motivo := 'percentil';
    v_cor := case when v_m.user_id is null or v_pct < coalesce((v_cfg #>> '{cortes,vermelho_abaixo}')::int, 33) then 'vermelho'
                  when v_pct >= coalesce((v_cfg #>> '{cortes,verde_a_partir}')::int, 67) then 'verde' else 'amarelo' end;
  end if;

  -- Sinal verde só depois do cadastro (e-mail confirmado) e da primeira geração (Pedro, 18/12)
  if v_cor = 'verde' and (not v_conta_ok
      or not exists (select 1 from public.ia_uso_v3 where user_id = v_uid and geracoes > 0)) then
    return jsonb_build_object('mostrar', false);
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
      'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'etapas', v_minhas, 'missoes', v_minhas, 'oferta', null, 'pausa', true,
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
      'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'etapas', v_minhas, 'missoes', v_minhas, 'pausa', false,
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
    'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'etapas', v_minhas, 'missoes', v_minhas, 'pausa', false,
    'metricas', to_jsonb(v_m) - 'user_id' - 'pontos' - 'membro',
    'oferta', case when v_of.id is null then null else jsonb_strip_nulls(jsonb_build_object('id', v_of.id, 'tipo', v_of.tipo, 'valido_ate', v_of.valido_ate,
      'horas', coalesce((v_cfg #>> '{pro24,horas}')::int, 24),
      'preco', case when v_of.tipo = 'preco' then v_seg #>> array[v_of.preco_de, 'preco'] end,
      'link', case when v_of.tipo = 'preco' and coalesce((v_cfg ->> 'link_no_cartao')::boolean, false)
                   then v_seg #>> array[v_of.preco_de, 'link'] end)) end);
end $function$;
revoke execute on function public.sinal_v3(text) from public, anon;
grant execute on function public.sinal_v3(text) to authenticated;

-- Seed do conteúdo fechado (data/negocios.json e data/projetos.json de origin/main 7437fa70;
-- só os campos fechados declarados no cabeçalho — a vitrine continua nos JSONs do front)
insert into public.conteudo_fechado_v3 (tipo, ref, conteudo) values
('negocio','site-negocio-local','{"primeiro_cliente": ["Escolha um nicho e uma cidade: clínicas de estética da sua cidade, por exemplo.", "Rode o buscador de negócios sem site e separe 10 que só têm Instagram.", "Gere a página-prévia de cada um com o gerador de página e publique num link.", "Mande no WhatsApp: o link da prévia, uma frase e o preço. Sem textão.", "Quem responder, combine por escrito o que entra, o prazo e a manutenção."], "prompt": "Você é um vendedor educado de sites para pequenos negócios. Escreva uma mensagem de WhatsApp de até 4 linhas para o dono da [negócio] em [cidade]. Diga que eu montei uma prévia do site dele (link: [link]), que ela já mostra o WhatsApp e o endereço, e que o site no ar custa R$ [preço] com R$ [manutenção]/mês de manutenção. Termine com uma pergunta simples. Sem emoji e sem exagero.", "cuidados": ["Combine por escrito o que entra, o prazo e quantas mudanças estão incluídas.", "O domínio fica no nome do cliente, não no seu."], "projetos": ["garimpo", "pagecraft", "chicote", "cara-propria"]}'::jsonb),
('negocio','atendente-whatsapp','{"primeiro_cliente": ["Escolha um negócio que você conhece e que responde tarde no WhatsApp.", "Suba o atendente com o cardápio ou a tabela de serviços dele.", "Ofereça 7 dias de teste. Combine que, se ele gostar, paga a mensalidade.", "No fim dos 7 dias, mostre quantas conversas o atendente respondeu fora do horário."], "prompt": "Você é o atendente do WhatsApp da [negócio]. Responda só com as informações abaixo. Se a pergunta não estiver aqui, diga que um humano responde no horário comercial e pergunte o nome da pessoa. Tom: [tom]. Informações: [cardápio, preços, horários, endereço, formas de pagamento].", "cuidados": ["Mandar mensagem em massa para quem não pediu leva o número a ser bloqueado.", "A API oficial do WhatsApp cobra por conversa: inclua esse custo no preço."], "projetos": ["zapflow"]}'::jsonb),
('negocio','sistema-clinica','{"primeiro_cliente": ["Monte uma demonstração com dados de exemplo: agenda, sinal no Pix e lembrete.", "Grave 2 minutos de tela mostrando a TV chamando um paciente.", "Mande o vídeo para 3 clínicas da sua cidade, com o preço da implantação e da mensalidade.", "Comece pela TV, que é mais simples, e ofereça o sistema depois."], "prompt": "Escreva um roteiro de 2 minutos para eu gravar a tela do sistema de clínica. Mostre, nesta ordem: o paciente marcando pelo link, o sinal pago no Pix, o lembrete no WhatsApp na véspera e a TV da recepção chamando o nome dele. Uma frase por cena, falando com a dona da clínica.", "cuidados": ["Prontuário é dado de saúde: antes de vender esse módulo, resolva onde fica guardado, o backup e o contrato.", "Use só dados de exemplo na demonstração."], "projetos": ["pulse", "painel", "zapflow"]}'::jsonb),
('negocio','grupo-de-ofertas','{"primeiro_cliente": ["Cadastre-se nos dois programas de afiliado.", "Configure o robô para um nicho só.", "Abra 1 grupo com amigos e família e poste 3 ofertas por dia durante 2 semanas.", "Veja no painel de cada loja quais ofertas venderam e ajuste o nicho."], "prompt": "Reescreva esta oferta para um grupo de WhatsApp de [nicho]. Até 3 linhas: o produto, o preço de antes e o de agora, e por que vale a pena. No fim, o link [link]. Sem CAIXA ALTA e sem \"corre que acaba\" se não houver prazo.", "cuidados": ["A comissão depende de quantas pessoas compram: não há ganho garantido.", "Confira nos termos de cada programa se a divulgação em grupo é permitida.", "Grupo que recebe spam esvazia: poucas ofertas boas por dia."], "projetos": []}'::jsonb),
('negocio','agente-de-voz','{"primeiro_cliente": ["Ligue para 5 clínicas ou imobiliárias fora do horário e anote quantas não atendem.", "Monte um agente de voz de demonstração com os dados de uma delas.", "Mostre ao dono a ligação sendo atendida e o horário caindo na agenda.", "Cobre a implantação e uma mensalidade que cubra o custo do software."], "prompt": "Escreva o roteiro de um agente de voz que atende o telefone da [negócio]. Ele se apresenta como assistente virtual, pergunta o nome e o que a pessoa precisa, oferece 2 horários livres e confirma. Se a pessoa pedir um humano, anota o telefone e avisa que retornam até [prazo]. Frases curtas, como se fala ao telefone.", "cuidados": ["Avise no começo da ligação que quem atende é uma IA.", "Combine o que o agente nunca decide sozinho, como preço fora da tabela."], "projetos": ["zapflow"]}'::jsonb),
('negocio','criativos-carrosseis','{"primeiro_cliente": ["Escolha uma marca real do seu nicho que posta pouco.", "Faça 3 carrosséis de amostra com o visual dela.", "Mande por mensagem direta com a proposta de um pacote mensal.", "Feche o primeiro mês com número de peças e dia de entrega por escrito."], "prompt": "Monte o roteiro de um carrossel de 7 slides para [marca], que vende [produto] para [público]. Slide 1: um gancho que para a rolagem. Slides 2 a 6: uma ideia por slide, no máximo 20 palavras cada. Slide 7: uma chamada para [ação]. Diga também que imagem vai em cada slide.", "cuidados": ["Combine quantas rodadas de ajuste estão no preço.", "Use foto real do produto do cliente sempre que houver."], "projetos": ["cara-propria", "pagecraft"]}'::jsonb),
('negocio','video-curto-ugc','{"primeiro_cliente": ["Escolha 1 produto de uma loja local.", "Grave e edite 3 versões de anúncio de 15 segundos, em pé (9:16).", "Ofereça um teste pago de 3 vídeos.", "Se a loja anunciar, peça o resultado do anúncio para mostrar aos próximos clientes."], "prompt": "Escreva 3 roteiros de anúncio de 15 segundos, em pé, para [produto] da [loja]. Cada um com: gancho falado nos 2 primeiros segundos, 3 cenas descritas (o que aparece na tela) e a frase final. Ângulos diferentes: problema, demonstração, comparação.", "cuidados": ["Avatar ou \"cliente\" feito por IA não pode se passar por depoimento real.", "Combine se o cliente pode usar o vídeo em anúncio pago: isso muda o preço."], "projetos": ["scroll-video"]}'::jsonb),
('negocio','prospeccao-servico','{"primeiro_cliente": ["Escolha 1 nicho B2B e levante 50 empresas com o buscador.", "Ofereça a uma empresa que vende para esse nicho um piloto de 2 semanas.", "Cobre só por reunião marcada no piloto.", "No fim, mostre a planilha: contatos, respostas, reuniões."], "prompt": "Você é um SDR. Para cada empresa da lista abaixo, escreva uma primeira mensagem de até 3 linhas que cite algo específico do site dela e faça uma pergunta sobre [problema]. Não venda na primeira mensagem. Lista: [empresas e sites].", "cuidados": ["Contato frio em massa no WhatsApp leva a bloqueio. Prefira poucos contatos bem escolhidos.", "Lista de contatos tem dado pessoal: guarde com cuidado e não revenda."], "projetos": ["garimpo", "skill-prospeccao", "zapflow"]}'::jsonb),
('negocio','automacao-empresas','{"primeiro_cliente": ["Escolha 1 processo repetitivo de um negócio conhecido, como confirmar pedidos.", "Meça quanto tempo ele leva por semana, à mão.", "Automatize só esse processo e meça de novo.", "Leve a diferença de horas para o dono: esse número é a sua proposta."], "prompt": "Vou automatizar este processo de uma empresa: [descreva o passo a passo como é feito hoje]. Me devolva: 1) quanto tempo por semana ele deve levar à mão; 2) quais passos dá para automatizar e com que ferramenta; 3) o que precisa continuar com uma pessoa; 4) como eu meço o antes e o depois.", "cuidados": ["Comece por 1 processo pequeno e mostre o número antes de vender o resto.", "Combine por escrito quem cuida do sistema quando algo quebrar."], "projetos": ["central", "zapflow", "skill-prospeccao"]}'::jsonb),
('negocio','google-maps-e-ias','{"primeiro_cliente": ["Audite o perfil do Google de 5 negócios do nicho na sua cidade: fotos, horário, avaliações, site.", "Pergunte ao ChatGPT e ao Gemini por esse tipo de negócio na sua cidade e veja quem aparece.", "Mande a cada dono um diagnóstico de 1 página com o que falta.", "Ofereça arrumar o perfil num preço fechado e cuidar dele por mês."], "prompt": "Faça um diagnóstico de 1 página do perfil do Google da [negócio]: [cole as informações do perfil]. Liste o que falta em 5 itens (fotos, horário, categoria, respostas às avaliações, site), em ordem de impacto, e para cada um escreva o que eu faria em 1 frase.", "cuidados": ["Nunca compre avaliação nem escreva avaliação falsa: o Google derruba o perfil.", "Mostre o antes e o depois com print da busca."], "projetos": ["chicote", "garimpo", "pagecraft"]}'::jsonb),
('negocio','freelancer-claude-code','{"primeiro_cliente": ["Instale e adapte 2 projetos prontos para um negócio fictício. É o que você mostra ao cliente.", "Grave 1 minuto de tela de cada um funcionando.", "Responda 5 pedidos por dia no 99Freelas com o vídeo do projeto parecido.", "Cobre por entrega com prazo, não por hora, no primeiro trabalho."], "prompt": "Li este pedido de freelance: [cole o pedido]. Me devolva: 1) o que o cliente quer de verdade, em 2 linhas; 2) as perguntas que eu preciso fazer antes de dar preço; 3) um plano de entrega em 3 fases com prazo; 4) uma resposta curta para eu mandar, citando meu projeto parecido: [link do vídeo].", "cuidados": ["Revise todo código que o agente escreve antes de entregar: o problema é seu, não da IA.", "Senhas e chaves do cliente nunca vão para o código nem para o GitHub."], "projetos": ["pulse", "zapflow", "central", "pagecraft"]}'::jsonb),
('negocio','produto-digital','{"primeiro_cliente": ["Escolha 1 coisa que você já usa toda semana e que outra pessoa pagaria para ter.", "Escreva o \"como usar\" em 1 página e grave 1 minuto mostrando o resultado.", "Monte a página de venda com preço de teste.", "Mostre para 10 pessoas do seu nicho antes de anunciar."], "prompt": "Quero vender [produto] para [público]. Escreva a página de venda em 6 blocos curtos: o resultado que a pessoa tem, para quem é e para quem não é, o que vem dentro, como usar em 3 passos, o preço e a garantia de 7 dias. Sem depoimento inventado e sem prazo falso.", "cuidados": ["O que se vende é a adaptação, o suporte e o nicho: deixe claro o que o comprador recebe.", "Nada de depoimento inventado ou escassez falsa na página."], "projetos": ["cara-propria", "pagecraft", "scroll-video", "chicote"]}'::jsonb),
('projeto','painel','{"o_que_faz": "Sua recepção chama o cliente na TV, com a voz, sem papel. Você sobe fotos, vídeos e avisos pelo computador e eles aparecem na TV, mesmo se a internet cair.", "cenario": "Antes: a recepcionista grita o nome do paciente e troca cartaz de papel na parede. Depois: a TV chama o nome com voz e passa os avisos que você sobe pelo computador.", "negocio": {"id": "sistema-clinica", "nome": "Sistema para clínica", "link": "#/negocios/sistema-clinica"}, "quem_usa": ["clínica", "consultório", "laboratório de exames", "loja", "restaurante", "quem instala para clientes"], "categoria": "Operação e atendimento", "nivel": "Praticante", "capa_640": "assets/midia/projetos/painel/capa-640.webp", "midia": [{"tipo": "imagem", "src": "assets/midia/projetos/painel/tv-chamando.webp", "src_640": "assets/midia/projetos/painel/tv-chamando-640.webp", "legenda": "A TV da recepção chamando o próximo da fila"}], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/painel"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/painel"}], "precisa": "Um computador com Node.js 20.9 ou mais novo, uma TV Box ou TV Android e os dois na mesma rede Wi-Fi. Não tem custo.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale o Painel Digital (https://github.com/matheusmongarde/painel) neste computador. Siga o README: clone o repositório, rode o instalador do meu sistema (install.bat no Windows, install.sh no Mac/Linux) e inicie o painel. Confira cada passo pela mensagem esperada (\"Instalação concluída.\" e o painel abrindo em http://localhost:3000). Depois me explique como instalar o app na TV e parear pelo código de 6 dígitos. Não abra a porta 3000 para a internet.", "resultado": "O painel abre em http://localhost:3000 e a TV mostra um código de 6 dígitos para você aceitar."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/painel.git\ncd painel", "como_saber": "Aparece a pasta painel no seu computador."}, {"n": 2, "titulo": "Instale", "acao": "Windows: install.bat\nMac/Linux: chmod +x install.sh && ./install.sh", "como_saber": "Termina com a mensagem \"Instalação concluída.\""}, {"n": 3, "titulo": "Ligue o painel", "acao": "Windows: INICIAR_PAINEL.bat\nMac/Linux: npm start", "como_saber": "Abrindo http://localhost:3000 aparece o painel, ainda sem telas."}, {"n": 4, "titulo": "Instale o app na TV", "texto": "Na TV Box, instale \"APLICATIVO PRONTO/Painel Digital Player.apk\" e escolha \"localizar o Painel\".", "como_saber": "A TV mostra um código de 6 dígitos (vale 15 min)."}, {"n": 5, "titulo": "Aceite a TV e publique", "texto": "No painel: aceite o aparelho, crie a tela, envie uma foto, monte a playlist e clique em Publicar.", "como_saber": "A foto aparece na TV. Salvar rascunho não manda nada: precisa publicar."}], "primeiros_testes": ["Suba uma foto e um vídeo MP4 e publique numa tela horizontal.", "Ponha um aviso com a sua logo por cima do conteúdo.", "Chame a senha A001 com voz e depois desligue o Wi-Fi: a TV continua tocando."], "cuidados": ["Feito para rede local: não abra a porta 3000 para a internet. Para acessar de fora, use VPN.", "De outro aparelho da rede, o painel pede a senha que aparece na janela do servidor e em painel/storage/senha-do-painel.txt.", "A pasta painel/storage guarda as mídias e os acessos: faça backup.", "Rede de convidados pode impedir a TV de achar o painel sozinha. Aí use a conexão manual com o IP do computador."], "detalhes_tecnicos": {"codinome": "Painel Digital", "repositorio": "https://github.com/matheusmongarde/painel", "clone": "git clone https://github.com/matheusmongarde/painel.git", "stack": "Next.js 16, React 19, TypeScript; app da TV em Expo/React Native", "linguagem": "TypeScript", "estrelas": 17, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb),
('projeto','pulse','{"o_que_faz": "O paciente marca pelo site e paga o sinal no Pix; a recepção vê o caixa do dia, o médico abre o prontuário e o WhatsApp responde com IA. Roda no seu computador ou servidor, sem mensalidade.", "cenario": "Antes: agenda no caderno, paciente que marca e não aparece e retorno esquecido. Depois: o paciente marca pelo site, paga o sinal no Pix e recebe lembrete; o retorno vira tarefa no CRM.", "negocio": {"id": "sistema-clinica", "nome": "Sistema para clínica", "link": "#/negocios/sistema-clinica"}, "quem_usa": ["clínica particular", "clínica que atende SUS", "consultório", "agência que monta sistema para clínicas"], "categoria": "Sistemas de gestão (SaaS)", "nivel": "Profissional", "capa_640": "assets/midia/projetos/pulse/capa-640.webp", "midia": [{"tipo": "imagem", "src": "assets/midia/projetos/pulse/conversas.webp", "src_640": "assets/midia/projetos/pulse/conversas-640.webp", "legenda": "Conversas de WhatsApp por setor, com IA"}, {"tipo": "imagem", "src": "assets/midia/projetos/pulse/financeiro.webp", "src_640": "assets/midia/projetos/pulse/financeiro-640.webp", "legenda": "Financeiro: recebido, sobra do mês e repasse"}, {"tipo": "imagem", "src": "assets/midia/projetos/pulse/prontuario.webp", "src_640": "assets/midia/projetos/pulse/prontuario-640.webp", "legenda": "Prontuário com o corpo em 3D"}, {"tipo": "imagem", "src": "assets/midia/projetos/pulse/sinal-pix.webp", "src_640": "assets/midia/projetos/pulse/sinal-pix-640.webp", "legenda": "Recepção recebendo no Pix"}, {"tipo": "imagem", "src": "assets/midia/projetos/painel/tv-chamando.webp", "src_640": "assets/midia/projetos/painel/tv-chamando-640.webp", "legenda": "TV da recepção chamando o paciente"}], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/pulse"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/pulse"}], "precisa": "Node.js 22.13 ou mais novo (ou Docker) e a chave Pix da clínica. WhatsApp e IA são opcionais e pagos ao provedor que você escolher, com teto de gasto configurável.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale o Pulso (https://github.com/matheusmongarde/pulse) neste computador. Siga o README: clone, rode o instalador do meu sistema (instalar.ps1 no Windows, instalar.sh no Mac/Linux) e inicie com npm start. Confira que aparece \"Pronto! Inicie com: npm start\" e que http://127.0.0.1:4320/admin abre. Antes de criar a conta, me mostre o modo demonstração (/admin?demo). Não publique a pasta data/ nem coloque chave de API em arquivo que vá para o GitHub.", "resultado": "O sistema abre em http://127.0.0.1:4320 com uma clínica de exemplo com 3 meses de dados para você explorar."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/pulse.git\ncd pulse", "como_saber": "Aparece a pasta pulse."}, {"n": 2, "titulo": "Instale", "acao": "Windows: powershell -ExecutionPolicy Bypass -File instalar.ps1\nMac/Linux: ./instalar.sh", "como_saber": "Termina com \"Pronto! Inicie com: npm start (http://127.0.0.1:4320)\"."}, {"n": 3, "titulo": "Ligue o sistema", "acao": "npm start", "como_saber": "O terminal fica rodando, sem erro vermelho."}, {"n": 4, "titulo": "Veja a clínica de exemplo", "acao": "Abra http://127.0.0.1:4320/admin?demo", "como_saber": "Aparece uma clínica com 3 meses de dados. Troque para ?demo=recepcao, ?demo=enfermagem e ?demo=medico."}, {"n": 5, "titulo": "Crie a sua clínica", "texto": "Abra http://127.0.0.1:4320/admin, crie a conta do dono e siga o assistente: clínica, horário, equipe, serviços e Pix.", "como_saber": "O painel abre com a sua clínica. Cada passo do assistente pode ser pulado."}], "primeiros_testes": ["No modo demonstração, troque entre recepção, enfermagem e médico e veja o que cada um enxerga.", "Cadastre a chave Pix e gere um QR na recepção, no botão Receber.", "Abra o site da clínica em http://127.0.0.1:4320, marque um horário e veja chegar na agenda."], "cuidados": ["Dado de saúde é sensível: a clínica responde por ele. O sistema traz aviso de privacidade pronto e os botões \"Baixar dados\" e \"Remover\" na ficha do paciente.", "Use disco e backup criptografados para a pasta data/. Nunca publique data/, chaves ou a sessão do WhatsApp.", "WhatsApp por QR, Evolution, Z-API, UAZAPI e WAHA podem ter o número bloqueado. Só a API oficial da Meta não tem esse risco."], "detalhes_tecnicos": {"codinome": "Pulso", "repositorio": "https://github.com/matheusmongarde/pulse", "clone": "git clone https://github.com/matheusmongarde/pulse.git", "stack": "React 19, TypeScript, Vite, three.js; Node.js + Express 5; SQLite; Baileys; Pix", "linguagem": "TypeScript", "estrelas": 91, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb),
('projeto','scroll-video','{"o_que_faz": "Converte o vídeo do imóvel, do carro ou do produto numa página em que o vídeo avança com a rolagem, no estilo das páginas da Apple. Você pede ao Claude Code e ele converte o vídeo, monta a página e testa.", "cenario": "Antes: o vídeo do imóvel fica parado num player que ninguém aperta. Depois: o vídeo avança conforme a pessoa rola a página, e ela vê o imóvel inteiro sem clicar em nada.", "negocio": {"id": "site-negocio-local", "nome": "Site para negócio local", "link": "#/negocios/site-negocio-local"}, "quem_usa": ["imobiliária e corretor", "arquiteto", "concessionária", "pousada e hotel", "cafeteria", "agência e freelancer"], "categoria": "LP e criativos", "nivel": "Praticante", "capa_640": "assets/midia/projetos/scroll-video/capa-640.webp", "midia": [{"tipo": "video", "src": "assets/midia/video/scrollvideo-landing-rolagem.mp4", "poster": "assets/midia/video/scrollvideo-landing-rolagem-poster.webp", "legenda": "A página rolando: o vídeo anda junto"}, {"tipo": "video", "src": "assets/midia/video/scrollvideo-casa-mirante.mp4", "poster": "assets/midia/video/scrollvideo-casa-mirante-poster.webp", "legenda": "Tour de apartamento"}, {"tipo": "video", "src": "assets/midia/video/scrollvideo-rosso.mp4", "poster": "assets/midia/video/scrollvideo-rosso-poster.webp", "legenda": "Carro com a velocidade ligada à rolagem"}], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/scroll-video"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/scroll-video"}], "precisa": "Claude Code, Node 18 ou mais novo e o ffmpeg. Os comandos do repositório são de Mac; no Windows, peça ao Claude Code para adaptar. Grátis, fora o uso do seu plano do Claude.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale a skill Scroll Video (https://github.com/matheusmongarde/scroll-video) no meu Claude Code. Clone o repositório, copie a pasta skills/scroll-video para a minha pasta de skills do Claude Code (~/.claude/skills/) e confira se o ffmpeg está instalado; se não estiver, me diga como instalar no meu sistema. Depois rode /scroll-video para montar uma landing de [o que você vende] com [o seu vídeo ou um do Pexels], e abra a página no navegador.", "resultado": "No Claude Code aparece o comando /scroll-video e você vê as 6 páginas de exemplo."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/scroll-video.git\ncd scroll-video", "como_saber": "Aparece a pasta scroll-video."}, {"n": 2, "titulo": "Instale a skill", "acao": "cp -R skills/scroll-video ~/.claude/skills/", "como_saber": "No Claude Code, ao digitar /scroll aparece a skill /scroll-video."}, {"n": 3, "titulo": "Veja os exemplos", "acao": "cd demos && python3 -m http.server 8787\nAbra http://127.0.0.1:8787", "como_saber": "Aparece a lista com 6 páginas de exemplo para rolar."}, {"n": 4, "titulo": "Faça a sua página", "acao": "/scroll-video landing de imobiliária com tour do apartamento", "como_saber": "Sai uma pasta com index.html, scroll-video.js, scroll-video.css e media/."}], "primeiros_testes": ["Abra os 6 exemplos e role no computador e no celular.", "Use um vídeo seu de câmera andando, sem cortes, e confira a versão do celular.", "Junte 3 vídeos num filme com make-film.sh e ajuste o texto de cada capítulo."], "cuidados": ["Vídeo com corte ou câmera parada fica estranho. O ideal é movimento lento e contínuo, de gimbal ou drone.", "A pasta media/ tem de subir junto na hospedagem. Vídeo acima de 25 MB deixa a página lenta.", "O Safari é o navegador mais sensível: teste nele.", "Vídeo do Pexels leva crédito no rodapé (a skill já põe)."], "detalhes_tecnicos": {"codinome": "Scroll Video", "repositorio": "https://github.com/matheusmongarde/scroll-video", "clone": "git clone https://github.com/matheusmongarde/scroll-video.git", "stack": "JavaScript puro, sem dependências; scripts com ffmpeg; Node", "linguagem": "JavaScript", "estrelas": 32, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb),
('projeto','garimpo','{"o_que_faz": "Busca negócios no Google Maps (por exemplo, os que não têm site), gera uma prévia de site para cada um, conversa no WhatsApp, mostra quem abriu a prévia e cobra por link ou Pix.", "cenario": "Antes: você procura negócio no Maps, copia telefone para planilha e manda a mesma mensagem para todos. Depois: a lista sai pronta, cada negócio recebe uma prévia de site e você vê quem abriu.", "negocio": {"id": "prospeccao-servico", "nome": "Marque reuniões de venda para outras empresas", "link": "#/negocios/prospeccao-servico"}, "quem_usa": ["agência", "freelancer de site", "social media", "consultor que vende para negócio local"], "categoria": "Vendas e prospecção", "nivel": "Praticante", "capa_640": "assets/midia/projetos/garimpo/capa-640.webp", "midia": [{"tipo": "imagem", "src": "assets/midia/projetos/garimpo/inicio.webp", "src_640": "assets/midia/projetos/garimpo/inicio-640.webp", "legenda": "Visão geral dos negócios em andamento"}], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/garimpo"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/garimpo"}], "precisa": "Node.js 20.19 ou mais novo. Banco local já vem pronto. WhatsApp, busca, IA, e-mail e cobrança são opcionais, com as suas contas; vários têm opção grátis.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale o Garimpo (https://github.com/matheusmongarde/garimpo) neste computador seguindo o README: clone, npm install, npm run setup (escolha o banco local SQLite) e npm run tudo. Confira que o setup termina com \"Tudo pronto.\" e que http://localhost:3000 abre a tela de criar conta. Ligue o modo teste do WhatsApp antes de qualquer envio e não mande mensagem para ninguém sem eu aprovar.", "resultado": "O sistema abre na tela de criar conta, com a busca no Maps e o WhatsApp prontos para conectar."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/garimpo.git\ncd garimpo", "como_saber": "Aparece a pasta garimpo."}, {"n": 2, "titulo": "Instale", "acao": "npm install", "como_saber": "Termina sem erro vermelho."}, {"n": 3, "titulo": "Configure", "acao": "npm run setup", "como_saber": "Escolha 1 (SQLite). Termina com \"✓ .env escrito\" e \"Tudo pronto.\""}, {"n": 4, "titulo": "Ligue tudo", "acao": "npm run tudo", "como_saber": "Sobem o sistema, a busca no Maps, o WhatsApp e a voz."}, {"n": 5, "titulo": "Crie a conta", "acao": "Abra http://localhost:3000", "como_saber": "Aparece a tela de criar conta e depois os passos de conexão, todos com \"pular por agora\"."}], "primeiros_testes": ["Busque \"pet shop\" na sua cidade marcando \"só sem site\" e veja o mapa de oportunidades.", "Gere a prévia de um negócio e abra o link /p/...: a visita aparece no rastreamento.", "Conecte o WhatsApp por QR com o modo teste ligado e mande uma mensagem simulada."], "cuidados": ["Mensagem fria em volume pode bloquear o número de WhatsApp. Use o modo teste, o limite por dia, o intervalo e a lista negra.", "O Google pode pedir captcha na busca: resolva na janela do navegador e diminua o limite por hora.", "Ponha um teto de gasto diário de IA nas travas e acompanhe em Custos.", "Nunca publique dados/, .env ou a sessão do WhatsApp. Faça backup de dados/ antes de atualizar."], "detalhes_tecnicos": {"codinome": "Garimpo", "repositorio": "https://github.com/matheusmongarde/garimpo", "clone": "git clone https://github.com/matheusmongarde/garimpo.git", "stack": "Next.js 16, React 19, TypeScript, Tailwind 4, Prisma 7, Playwright, Baileys", "linguagem": "TypeScript", "estrelas": 444, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": "https://mamaevireidev.com.br/p/garimpo"}, "pdf": true}'::jsonb),
('projeto','zapflow','{"o_que_faz": "O cliente fala no WhatsApp e a IA responde; a conversa vira card no funil, a proposta aceita vira contrato e o contrato vira processo com prazos. Cada funcionário vê só os clientes e tarefas dele, e várias empresas ou unidades cabem num painel só, sem mensalidade.", "cenario": "Antes: cliente esquecido no WhatsApp, proposta perdida no e-mail e cada funcionário perguntando o que fazer. Depois: a IA responde, a conversa vira card, a proposta aceita vira contrato com prazos e cada funcionário vê só o que é dele.", "negocio": {"id": "atendente-whatsapp", "nome": "Atendente de WhatsApp com IA", "link": "#/negocios/atendente-whatsapp"}, "quem_usa": ["clínica", "loja", "prestador de serviço", "infoprodutor", "agência", "empresa com várias unidades"], "categoria": "Vendas e prospecção", "nivel": "Praticante", "capa_640": "assets/midia/projetos/zapflow/capa-640.webp", "midia": [], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/zapflow"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/zapflow"}], "precisa": "Node.js 22.13 ou mais novo (o instalador cuida disso) ou Docker. WhatsApp, IA, Google Agenda e Pix são opcionais; IA e API da Meta são pagas ao provedor.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale o ZapFlow (https://github.com/matheusmongarde/zapflow) neste computador. Siga o README: clone, rode o instalador do meu sistema (instalar.ps1 no Windows, instalar.sh no Mac/Linux) e inicie com npm start. Confira que aparece \"OK ZapFlow instalado.\" e que http://127.0.0.1:4180 abre o cadastro. Para o WhatsApp, use um número secundário pelo QR só para teste e não ligue disparo em massa.", "resultado": "O painel abre em http://127.0.0.1:4180 no cadastro do administrador e, depois do WhatsApp de teste, a mensagem de boas-vindas chega."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/zapflow.git\ncd zapflow", "como_saber": "Aparece a pasta zapflow."}, {"n": 2, "titulo": "Instale", "acao": "Windows: powershell -ExecutionPolicy Bypass -File instalar.ps1\nMac/Linux: ./instalar.sh", "como_saber": "Termina com \"OK ZapFlow instalado.\""}, {"n": 3, "titulo": "Ligue", "acao": "npm start", "como_saber": "Abrindo http://127.0.0.1:4180 aparece o cadastro do administrador."}, {"n": 4, "titulo": "Configure a empresa", "texto": "Crie a conta, preencha o perfil (tom de voz, palavras proibidas) e vá em Conexões.", "como_saber": "O painel abre com o funil vazio."}, {"n": 5, "titulo": "Conecte o WhatsApp de teste", "acao": "Em Conexões, leia o QR com um número secundário.", "como_saber": "Mandando mensagem de outro celular, chega a boas-vindas."}], "primeiros_testes": ["Mande uma mensagem de outro celular e veja a resposta de boas-vindas.", "Crie uma regra para a palavra \"preço\", teste, e depois ligue a IA com a sua chave.", "Mova um contato no funil e gere uma cobrança Pix copia e cola.", "Aceite uma proposta na ficha do cliente e veja ela virar contrato e processo com prazos."], "cuidados": ["WhatsApp por QR não é oficial: disparo em massa pode bloquear o número. Para produção, use a API oficial; o QR fica para teste ou volume baixo num número secundário.", "No Docker, crie a conta de administrador logo depois de subir: até lá, qualquer pessoa que abrir o endereço cria.", "Nunca publique a pasta data/. Na VPS: HTTPS, senha forte e só as portas 443 e SSH abertas.", "Já usava o ZapFlow? Faça backup da pasta data/ antes de atualizar."], "detalhes_tecnicos": {"codinome": "ZapFlow", "repositorio": "https://github.com/matheusmongarde/zapflow", "clone": "git clone https://github.com/matheusmongarde/zapflow.git", "stack": "React 19, TypeScript, Vite; Node.js + Express 5; SQLite; Baileys, Meta Cloud API, Google Calendar", "linguagem": "JavaScript", "estrelas": 440, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-08", "demo": null}, "pdf": true}'::jsonb),
('projeto','pega-oferta','{"o_que_faz": "Garimpa promoções, troca o link pela sua tag de afiliado e posta no WhatsApp, no Telegram e nas redes, respeitando limite e horário. Mostra de qual grupo veio cada comissão.", "cenario": "Antes: horas por dia caçando promoção, trocando link à mão e postando grupo por grupo. Depois: as ofertas chegam, o link já sai com a sua tag e os posts saem no horário que você marcou.", "negocio": {"id": "grupo-de-ofertas", "nome": "Ganhe comissão com um grupo de ofertas", "link": "#/negocios/grupo-de-ofertas"}, "quem_usa": ["afiliado Amazon, Mercado Livre, Shopee, AliExpress e Awin", "dono de grupo ou canal de ofertas"], "categoria": "Afiliados e ofertas", "nivel": "Praticante", "capa_640": "assets/midia/projetos/pega-oferta/capa-640.webp", "midia": [{"tipo": "imagem", "src": "assets/midia/projetos/pega-oferta/acesso.webp", "src_640": "assets/midia/projetos/pega-oferta/acesso-640.webp", "legenda": "Os módulos: espelho de grupos, trocador de links, cupons e monitor de preço"}, {"tipo": "imagem", "src": "assets/midia/projetos/pega-oferta/inicio.webp", "src_640": "assets/midia/projetos/pega-oferta/inicio-640.webp", "legenda": "A tela inicial do painel"}], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/pega-oferta"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/pega-oferta"}], "precisa": "Node.js 22.5 ou mais novo, as suas contas de afiliado e uma máquina ligada para o WhatsApp. Telegram e Buffer são opcionais. Grátis.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale o Pega Oferta (https://github.com/matheusmongarde/pega-oferta) neste computador seguindo o README: clone e rode o instalador do meu sistema (instalar.bat no Windows, instalar.sh no Mac/Linux). Confira que ele abre sozinho http://localhost:3000/instalar. Me guie no assistente (WhatsApp, tags de afiliado, fontes) e deixe o modo teste ligado: nada é enviado de verdade até eu mandar.", "resultado": "O painel abre em http://localhost:3000 com a Esteira e as ofertas passando em modo de teste, sem enviar nada."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/pega-oferta.git\ncd pega-oferta", "como_saber": "Aparece a pasta pega-oferta."}, {"n": 2, "titulo": "Instale e ligue", "acao": "Windows: instalar.bat\nMac/Linux: ./instalar.sh", "como_saber": "Mostra [1/3], [2/3], [3/3] e abre http://localhost:3000/instalar."}, {"n": 3, "titulo": "Siga o assistente", "texto": "Crie a conta e siga: WhatsApp (QR) → Afiliados (suas tags) → Fontes BR → Pronto.", "como_saber": "O painel abre com a Esteira vazia."}, {"n": 4, "titulo": "Teste sem enviar", "acao": "Ligue o Modo Simulação (ele vem desligado) e depois clique em Ofertas → Sincronizar agora.", "como_saber": "As ofertas entram na Esteira (Chegaram → Na fila → Enviadas) com envio simulado."}, {"n": 5, "titulo": "Nas próximas vezes", "acao": "npm run tudo", "como_saber": "O painel volta a abrir em http://localhost:3000."}], "primeiros_testes": ["Cole as suas tags em Contas de Afiliado e teste o extrator com um link do portal da loja.", "Sincronize as ofertas em modo teste e acompanhe a Esteira.", "Adicione um canal público do Telegram em Fontes e crie um Monitor de Preço para um produto."], "cuidados": ["O risco de bloqueio no WhatsApp é seu: comece no modo teste e use intervalo, limite diário e janela de horário.", "O envio é bloqueado se o link não tiver a sua tag. Só domínios oficiais das lojas passam.", "Na VPS, não abra a porta 3000. Faça cópia de dados/ e da sessão do WhatsApp antes de atualizar."], "detalhes_tecnicos": {"codinome": "Pega Oferta", "repositorio": "https://github.com/matheusmongarde/pega-oferta", "clone": "git clone https://github.com/matheusmongarde/pega-oferta.git", "stack": "Next.js 15, React 19, TypeScript, Tailwind 4, SQLite; Baileys; extensão do Chrome", "linguagem": "TypeScript", "estrelas": 249, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb),
('projeto','central','{"o_que_faz": "Sete agentes acham a sua empresa no Google Maps e comparam com os vizinhos, planejam as redes, escrevem mensagens de venda e propostas, avaliam preço e leem os números do mês. Tudo cai numa tela de Decisões: nada sai sem você aprovar.", "cenario": "Antes: marketing, proposta e números do mês dependem de você sentar e fazer. Depois: os agentes deixam tudo pronto numa tela de decisões e você só aprova ou pede ajuste.", "negocio": {"id": "automacao-empresas", "nome": "Automatize a tarefa que mais toma tempo das empresas", "link": "#/negocios/automacao-empresas"}, "quem_usa": ["pequeno negócio que vende pelas redes e pelo WhatsApp", "loja", "clínica", "academia", "agência que adapta para clientes"], "categoria": "Agentes e operação", "nivel": "Profissional", "capa_640": "assets/midia/projetos/central/capa-640.webp", "midia": [{"tipo": "imagem", "src": "assets/midia/projetos/central/decisoes.webp", "src_640": "assets/midia/projetos/central/decisoes-640.webp", "legenda": "Decisões: aprovar, ajustar ou passar"}, {"tipo": "imagem", "src": "assets/midia/projetos/central/post.webp", "src_640": "assets/midia/projetos/central/post-640.webp", "legenda": "Post com as métricas contra a média da conta"}, {"tipo": "imagem", "src": "assets/midia/projetos/central/vendas.webp", "src_640": "assets/midia/projetos/central/vendas-640.webp", "legenda": "As ações do agente de vendas"}], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/central"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/central"}], "precisa": "Node.js 20.19 ou mais novo e uma chave de IA sua (Claude, OpenAI, Gemini, DeepSeek, xAI ou OpenRouter), paga ao provedor. O sistema é grátis.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale a Central (https://github.com/matheusmongarde/central) neste computador seguindo o README: clone, npm install, npm run setup (escolha o banco local SQLite e aceite instalar o Rastro) e npm run tudo. Confira que o setup termina com \"Tudo pronto.\" e que http://localhost:3000 abre a tela de criar conta. Me guie no onboarding e me peça a chave de IA só na hora de colar no painel, nunca em arquivo.", "resultado": "A Central abre na tela de criar conta e o onboarding pede, um por vez, a chave de IA, as redes e a empresa."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/central.git\ncd central", "como_saber": "Aparece a pasta central."}, {"n": 2, "titulo": "Instale", "acao": "npm install", "como_saber": "Termina sem erro vermelho."}, {"n": 3, "titulo": "Configure", "acao": "npm run setup", "como_saber": "Escolha 1 (SQLite). Termina com \"✓ .env escrito\", \"✓ Rastro pronto\" e \"Tudo pronto.\""}, {"n": 4, "titulo": "Ligue", "acao": "npm run tudo", "como_saber": "Sobem a Central e o Rastro (a busca no Maps)."}, {"n": 5, "titulo": "Crie a conta e siga o onboarding", "acao": "Abra http://localhost:3000", "como_saber": "Depois da conta vêm, um por vez: chave de IA, redes, empresa e Buffer. Todos podem ser pulados."}], "primeiros_testes": ["No onboarding, deixe o Rastro achar a sua empresa no Google Maps e preencher a ficha.", "Peça o plano do mês das redes e aprove ou peça ajuste em Decisões.", "Em Conexões › API e MCP, crie uma chave e teste a API com curl."], "cuidados": ["As chaves de IA ficam cifradas no banco. O .env nunca vai para o GitHub.", "A busca no Maps abre um navegador de verdade, com limite de 20 buscas por hora. Na Vercel ela não roda; lá, use a chave do Google Places.", "O Buffer só publica imagem com a Central num endereço público. No seu computador, só o texto vai.", "Dê a cada chave de API só o escopo que ela precisa."], "detalhes_tecnicos": {"codinome": "Central", "repositorio": "https://github.com/matheusmongarde/central", "clone": "git clone https://github.com/matheusmongarde/central.git", "stack": "Next.js 16, React 19, Prisma 7 (SQLite ou Postgres), Playwright; PM2 ou Docker", "linguagem": "TypeScript", "estrelas": 161, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb),
('projeto','skill-prospeccao','{"o_que_faz": "Ensina o seu agente a prospectar por WhatsApp, LinkedIn, e-mail e Direct: pesquisa o cliente, escreve a primeira mensagem sem empurrar venda, responde objeção e faz follow-up, parando no primeiro \"não\".", "cenario": "Antes: prospecção parada porque não dá tempo, ou mensagem genérica que vira spam. Depois: o agente pesquisa cada cliente, escreve a primeira mensagem e o follow-up, e você só aprova.", "negocio": {"id": "prospeccao-servico", "nome": "Marque reuniões de venda para outras empresas", "link": "#/negocios/prospeccao-servico"}, "quem_usa": ["agência", "consultoria", "software para empresas", "profissional liberal", "serviço local", "comércio B2B"], "categoria": "Vendas e prospecção", "nivel": "Aprendiz", "capa_640": "assets/midia/projetos/skill-prospeccao/capa-640.webp", "midia": [], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/skill-prospeccao"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/skill-prospeccao"}], "precisa": "Um agente que leia arquivos (Claude Code, Codex, Cursor ou OpenBot). Não tem código para instalar: são 8 arquivos de texto. Uns 3 minutos.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale a skill de prospecção (https://github.com/matheusmongarde/skill-prospeccao) no meu agente: clone o repositório e copie a pasta skills/ para a minha pasta de skills. Confira que as skills 01-prospeccao-fria até 08-arquitetura-operacao-24-7 aparecem. Depois me entreviste para preencher o bloco de configuração da skill 06 (minha oferta, ticket, canais, nichos, região bloqueada e limites diários). Toda primeira mensagem passa por mim antes de sair.", "resultado": "O seu agente lista as 8 skills de prospecção e responde qual é a sua oferta e o seu limite diário."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/skill-prospeccao.git", "como_saber": "Aparece a pasta skill-prospeccao com a pasta skills/."}, {"n": 2, "titulo": "Instale no seu agente", "acao": "Copie a pasta skills/ para a pasta de skills do seu agente (no Claude Code: ~/.claude/skills/).", "como_saber": "O agente lista as skills 01-prospeccao-fria até 08-arquitetura-operacao-24-7."}, {"n": 3, "titulo": "Configure a sua oferta", "acao": "Preencha o bloco no início de skills/06-lista-negra-e-governanca/SKILL.md: oferta, ticket, canais, nichos, região bloqueada e limite por dia.", "como_saber": "Pergunte ao agente \"qual é a minha oferta e o meu limite diário?\" e ele responde com o que você preencheu."}], "primeiros_testes": ["Peça o dossiê de 5 minutos de um cliente real (skill 02) e confira se ele marca [não verificado] no que não achou.", "Peça a primeira mensagem de WhatsApp para esse cliente: sem link, sem preço, sem jargão.", "Responda \"tá caro\" e veja a resposta. Depois diga \"me tira da lista\": o agente encerra e bloqueia o contato."], "cuidados": ["Risco de bloqueio no WhatsApp: aqueça o número por 14 a 21 dias e só então vá para 10 a 20 contatos novos por dia, no máximo 1 a 3 por hora, das 8h às 20h.", "Nada de link ou anexo no primeiro contato. Varie o texto e espere de 15 a 45 minutos entre contatos novos.", "Quem pediu para sair entra na lista negra de todos os canais, para sempre.", "A base guarda telefone e e-mail: proteja esse banco."], "detalhes_tecnicos": {"codinome": "Prospecção (skill)", "repositorio": "https://github.com/matheusmongarde/skill-prospeccao", "clone": "git clone https://github.com/matheusmongarde/skill-prospeccao.git", "stack": "Só Markdown (8 SKILL.md)", "linguagem": "Markdown", "estrelas": 108, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb),
('projeto','pagecraft','{"o_que_faz": "Abre a sua página no navegador para editar como no Canva: texto, cor, fonte, seções prontas, efeitos e ícones. Editar não gasta nada de IA; ela só entra quando você pede para refazer um elemento.", "cenario": "Antes: cada vírgula da página vira um pedido para a IA, que às vezes muda o que não devia. Depois: você clica no texto, na cor ou na seção e ajusta com o mouse, sem gastar IA.", "negocio": {"id": "site-negocio-local", "nome": "Site para negócio local", "link": "#/negocios/site-negocio-local"}, "quem_usa": ["dono de negócio com página em HTML", "afiliado", "agência e freelancer que entregam landing page"], "categoria": "LP e criativos", "nivel": "Praticante", "capa_640": "assets/midia/projetos/pagecraft/capa-640.webp", "midia": [], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/pagecraft"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/pagecraft"}], "precisa": "Node 18 ou mais novo e o Claude Code ou o Codex. Editar é grátis; pedidos à IA gastam do seu plano.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale o PageCraft (https://github.com/matheusmongarde/pagecraft) neste computador: clone o repositório e rode node scripts/install-skill.mjs. Confira que aparece \"PageCraft instalado:\" e \"Use: Claude Code → /pagecraft\". Depois abra a minha página [caminho do arquivo .html] com /pagecraft e me mostre onde fica o botão Salvar e o histórico.", "resultado": "O editor abre em http://127.0.0.1:4174 com a sua página pronta para editar."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/pagecraft.git\ncd pagecraft", "como_saber": "Aparece a pasta pagecraft."}, {"n": 2, "titulo": "Instale a skill", "acao": "node scripts/install-skill.mjs", "como_saber": "Aparece \"PageCraft instalado:\" e \"Use: Claude Code → /pagecraft\"."}, {"n": 3, "titulo": "Abra a sua página", "acao": "No Claude Code: /pagecraft caminho/da/pagina.html", "como_saber": "O editor abre em http://127.0.0.1:4174 com a sua página."}], "primeiros_testes": ["Troque um texto e uma cor, clique em Salvar e confira o backup em .pagecraft/history.", "Aplique uma das 194 paletas ou troque uma seção por uma das 248 prontas.", "Rode \"Tirar slop\" → \"Corrigir tudo\" e depois peça à IA para refazer um elemento: vêm 2 versões."], "cuidados": ["O servidor precisa rodar fora do sandbox do agente, porque chama o Claude ou o Codex com a sua conta.", "O modo terminal custa mais: cada pedido leva a conversa inteira.", "O editor só escuta no seu computador (127.0.0.1)."], "detalhes_tecnicos": {"codinome": "PageCraft", "repositorio": "https://github.com/matheusmongarde/pagecraft", "clone": "git clone https://github.com/matheusmongarde/pagecraft.git", "stack": "React 19, Vite 6, TypeScript; servidor em Node puro", "linguagem": "TypeScript", "estrelas": 68, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb),
('projeto','chicote','{"o_que_faz": "O Claude Code faz a página com botão de WhatsApp sempre à vista no celular, letra legível para quem tem mais idade e carregamento rápido. Depois testa num navegador de verdade, num celular de 360 px com internet ruim, e refaz até a nota chegar a 100 de 100.", "cenario": "Antes: a página fica bonita no computador e quebrada no celular do cliente, com o botão escondido. Depois: a página abre rápido no 4G, a letra se lê sem zoom e o botão do WhatsApp está sempre à vista.", "negocio": {"id": "site-negocio-local", "nome": "Site para negócio local", "link": "#/negocios/site-negocio-local"}, "quem_usa": ["negócio local que recebe cliente pelo Maps e pelo WhatsApp", "clínica com público mais velho", "agência e freelancer"], "categoria": "LP e criativos", "nivel": "Praticante", "capa_640": "assets/midia/projetos/chicote/capa-640.webp", "midia": [{"tipo": "video", "src": "assets/midia/video/chicote-pagina-celular.mp4", "poster": "assets/midia/video/chicote-pagina-celular-poster.webp", "legenda": "A página que o Chicote gerou, no celular"}, {"tipo": "video", "src": "assets/midia/video/chicote-antes-depois.mp4", "poster": "assets/midia/video/chicote-antes-depois-poster.webp", "legenda": "Antes e depois"}, {"tipo": "imagem", "src": "assets/midia/projetos/chicote/antes-celular.webp", "src_640": "assets/midia/projetos/chicote/antes-celular-640.webp", "legenda": "Antes: a página genérica no celular"}, {"tipo": "imagem", "src": "assets/midia/projetos/chicote/depois-celular.webp", "src_640": "assets/midia/projetos/chicote/depois-celular-640.webp", "legenda": "Depois: a página do Chicote no celular"}], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/chicote"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/chicote"}], "precisa": "Node.js 18 ou mais novo e o Claude Code (ou Codex/Cursor apontando para o SKILL.md). Fotos do Pexels saem sem chave.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale o Chicote (https://github.com/matheusmongarde/chicote) no meu Claude Code seguindo o README: clone, npm install e npm run instalar. Confira que aparece \"Pronto. Abra uma conversa nova no Claude Code\". Depois rode npm run teste e me mostre a nota dos 3 exemplos. Por fim, me pergunte a história do meu negócio (nicho, público, o que conta como venda, provas reais) para eu usar o /chicote.", "resultado": "O Claude Code mostra \"Pronto\" e, no teste dos exemplos, cada página termina com a nota e o que falta."}, "passos": [{"n": 1, "titulo": "Baixe o projeto", "acao": "git clone https://github.com/matheusmongarde/chicote.git ~/chicote\ncd ~/chicote", "como_saber": "Aparece a pasta chicote na sua pasta de usuário."}, {"n": 2, "titulo": "Instale", "acao": "npm install", "como_saber": "Termina sem erro vermelho."}, {"n": 3, "titulo": "Ligue no Claude Code", "acao": "npm run instalar", "como_saber": "Aparece \"Pronto. Abra uma conversa nova no Claude Code…\"."}, {"n": 4, "titulo": "Teste a régua", "acao": "npm run teste", "como_saber": "Cada exemplo termina com \"100. Pode entregar.\" ou com a nota e o que falta."}, {"n": 5, "titulo": "Faça a sua página", "acao": "/chicote Clínica de fisioterapia no Cambuí, Campinas. Pacientes de 25 a 70 anos… (conte a história completa)", "como_saber": "Sai a página, com o relatório de medição."}], "primeiros_testes": ["Meça o site que você já tem: node scripts/chicotada.mjs https://seusite.com.br --publico geral", "Baixe fotos: node scripts/pexels.mjs --busca \"physiotherapy clinic warm light\" --quantos 6 --larguras 640,1280", "Peça \"/chicote chicoteia o hero de https://seusite.com.br\" e compare com os exemplos da pasta exemplos/ do projeto."], "cuidados": ["Ele faz no máximo 5 rodadas. Se não chegar a 100, diz o que faltou.", "No Windows, o instalador cria um atalho que pode pedir permissão extra.", "Não invente prova: use só avaliações e números reais."], "detalhes_tecnicos": {"codinome": "Chicote", "repositorio": "https://github.com/matheusmongarde/chicote", "clone": "git clone https://github.com/matheusmongarde/chicote.git", "stack": "Node (scripts .mjs) e Playwright; efeitos em CSS/JS puro", "linguagem": "JavaScript", "estrelas": 54, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb),
('projeto','cara-propria','{"o_que_faz": "Faz o agente criar ou refazer sites, painéis e telas com identidade visual própria, sem o roxo e os três cards iguais de todo site de IA. Deixa um DESIGN.md no projeto para tudo seguir igual daqui para frente.", "cenario": "Antes: o site sai com gradiente roxo e três cards iguais, e o cliente percebe que foi feito por IA. Depois: a página tem identidade própria e um DESIGN.md que mantém tudo igual nas próximas telas.", "negocio": {"id": "freelancer-claude-code", "nome": "Crie sistemas e automações sob encomenda com o Claude Code", "link": "#/negocios/freelancer-claude-code"}, "quem_usa": ["dono de negócio com site ou painel genérico", "agência", "freelancer", "quem tem sistema interno com cara de template"], "categoria": "Design system", "nivel": "Praticante", "capa_640": "assets/midia/projetos/cara-propria/capa-640.webp", "midia": [{"tipo": "imagem", "src": "assets/midia/projetos/cara-propria/celular.webp", "src_640": "assets/midia/projetos/cara-propria/celular-640.webp", "legenda": "Um site feito com o método, no celular"}, {"tipo": "imagem", "src": "assets/midia/projetos/cara-propria/deidegraca.webp", "src_640": "assets/midia/projetos/cara-propria/deidegraca-640.webp", "legenda": "deidegraca.com.br, feito com o método"}], "acao": [{"tipo": "link", "rotulo": "Abrir no GitHub", "url": "https://github.com/matheusmongarde/cara-propria"}, {"tipo": "copiar", "rotulo": "Copiar link", "texto": "https://github.com/matheusmongarde/cara-propria"}], "precisa": "Um agente (Claude Code, Codex, Cursor, Windsurf, Gemini CLI) e Node 18 ou mais novo para os scripts. Sem npm install.", "primeiro_passo": {"rotulo": "Copiar", "prompt": "Instale a skill Cara Própria (https://github.com/matheusmongarde/cara-propria) no meu agente: clone o repositório e ligue na minha pasta de skills (no Claude Code, ~/.claude/skills/cara-propria; no Windows, faça o equivalente ao comando ln -s do README). Depois rode node scripts/varredura.mjs no meu projeto [pasta] e me mostre o que denuncia cara de IA. Por fim, use /cara-propria para escrever o DESIGN.md do projeto a partir do código.", "resultado": "Ao digitar /cara no Claude Code aparece /cara-propria, e ele lista o que hoje denuncia IA na sua tela."}, "passos": [{"n": 1, "titulo": "Baixe e ligue no Claude Code", "acao": "git clone https://github.com/matheusmongarde/cara-propria.git ~/cara-propria\nln -s ~/cara-propria ~/.claude/skills/cara-propria", "como_saber": "Ao digitar /cara no Claude Code aparece /cara-propria."}, {"n": 2, "titulo": "Veja o que denuncia IA", "acao": "node ~/cara-propria/scripts/varredura.mjs ./meu-projeto", "como_saber": "Sai a lista: gradiente roxo, emoji como ícone, fonte pequena e o resto."}, {"n": 3, "titulo": "Peça a identidade", "acao": "/cara-propria painel de agendamento para estúdio de tatuagem. O dono usa no celular entre uma sessão e outra. Odeio cara de template e roxo.", "como_saber": "O agente escreve a ficha e o \"mundo\" antes de desenhar e termina gravando o DESIGN.md."}], "primeiros_testes": ["Rode a varredura num projeto seu e conte os erros.", "Cole scripts/medir-no-navegador.js no console da página em 360, 390 e 1440 px.", "Peça \"/cara-propria escreve o DESIGN.md deste projeto a partir do código\"."], "cuidados": ["A varredura sai com erro quando acha problema: se puser no CI, ela quebra o build de propósito.", "Se o projeto já tem DESIGN.md, AGENTS.md ou CLAUDE.md, a skill segue esses arquivos como regra.", "Sem navegador, a conferência visual não acontece (a skill avisa).", "Os scripts só leem: não mudam a página nem mandam dados para fora."], "detalhes_tecnicos": {"codinome": "Cara Própria", "repositorio": "https://github.com/matheusmongarde/cara-propria", "clone": "git clone https://github.com/matheusmongarde/cara-propria.git", "stack": "Markdown e Node puro; tokens em variáveis CSS, compatíveis com Tailwind", "linguagem": "JavaScript", "estrelas": 36, "autor": "Matheus Mongarde", "licenca": "MIT", "atualizado": "2026-12-05", "demo": null}, "pdf": true}'::jsonb)
on conflict (tipo, ref) do update set conteudo = excluded.conteudo;

-- Seed do método da temporada (execução fora do JSON público; vitrine fica em temporadas.json)
insert into public.conteudo_fechado_v3 (tipo, ref, conteudo) values
('metodo','2026-12','{"oferta": "Um pacote mensal de 4 vídeos curtos animados, em pé (9:16), com a logo e o produto do cliente, para Reels e anúncios.", "quem_paga": "E-commerce, infoprodutores, lojas locais e marcas que anunciam no Instagram e no TikTok e não têm quem faça vídeo.", "precos": [{"texto": "Edição de Reels em pacote: 4 vídeos R$ 600–900; 8 vídeos R$ 1.200–2.000.", "fonte": "Clapbase", "data": "27/09/2026", "url": "https://clapbase.com.br/blog/quanto-cobrar-por-edicao-de-video/"}, {"texto": "Edição com motion graphics e efeitos: R$ 600–2.000 por vídeo.", "fonte": "Freela Sem Crise", "data": "2026", "url": "https://www.freelasemcrise.com.br/quanto-cobrar/edicao-video"}, {"texto": "Vinheta de abertura e encerramento: R$ 300–3.000 por projeto.", "fonte": "Freela Sem Crise", "data": "2026", "url": "https://www.freelasemcrise.com.br/quanto-cobrar/motion-abertura-video"}], "passos": [{"titulo": "Faça 3 amostras com a marca de um cliente real", "texto": "Escolha uma loja ou marca do seu nicho que posta pouco vídeo. Faça 3 animações curtas com a logo e o produto dela usando as etapas da temporada: o loop animado, o mascote 3D e o vídeo explicativo.", "link": {"href": "#/jornada/video-e-motion", "rotulo": "Abrir as etapas da temporada"}}, {"titulo": "Monte o pacote e o preço", "texto": "Comece pelo pacote de 4 vídeos por mês, na faixa de R$ 600–900 (o que se cobra por 4 Reels editados). Vinheta com a logo pode entrar como extra. Se o cliente quiser usar o vídeo em anúncio pago, combine por escrito: isso muda o preço."}, {"titulo": "Mande a primeira mensagem", "texto": "Cole o prompt no Claude, troque os colchetes e mande a mensagem com o link das 3 amostras.", "prompt": "Escreva uma mensagem curta de Instagram ou WhatsApp para o dono da [marca], que vende [produto]. Diga que eu fiz 3 vídeos animados com a marca dele (link: [link das amostras]) e ofereça um teste pago de 3 vídeos por R$ [valor]. Termine com uma pergunta simples. Até 4 linhas, sem emoji e sem exagero."}, {"titulo": "Feche com um teste pago", "texto": "Ofereça o teste de 3 vídeos. Se aprovar, feche o primeiro mês com o número de vídeos, o dia de entrega e quantas rodadas de ajuste estão no preço, tudo por escrito."}, {"titulo": "Use o resultado para o próximo cliente", "texto": "Se a marca anunciar com o seu vídeo, peça o resultado do anúncio. Ele vira a sua prova para os próximos clientes."}], "cuidados": ["Avatar ou \"cliente\" feito por IA não pode se passar por depoimento real.", "Combine se o cliente pode usar o vídeo em anúncio pago: isso muda o preço.", "Combine quantas rodadas de ajuste estão no preço."], "primeiro_cliente": ["Escolha 1 produto de uma loja local.", "Grave e edite 3 versões de anúncio de 15 segundos, em pé (9:16).", "Ofereça um teste pago de 3 vídeos.", "Se a loja anunciar, peça o resultado do anúncio para mostrar aos próximos clientes."], "prompt": "Escreva 3 roteiros de anúncio de 15 segundos, em pé, para [produto] da [loja]. Cada um com: gancho falado nos 2 primeiros segundos, 3 cenas descritas (o que aparece na tela) e a frase final. Ângulos diferentes: problema, demonstração, comparação."}'::jsonb),
('metodo','2027-01','{"primeiro_cliente": ["Escolha um nicho e uma cidade: clínicas de estética da sua cidade, por exemplo.", "Rode o buscador de negócios sem site e separe 10 que só têm Instagram.", "Gere a página-prévia de cada um com o gerador de página e publique num link.", "Mande no WhatsApp: o link da prévia, uma frase e o preço. Sem textão.", "Quem responder, combine por escrito o que entra, o prazo e a manutenção."], "prompt": "Você é um vendedor educado de sites para pequenos negócios. Escreva uma mensagem de WhatsApp de até 4 linhas para o dono da [negócio] em [cidade]. Diga que eu montei uma prévia do site dele (link: [link]), que ela já mostra o WhatsApp e o endereço, e que o site no ar custa R$ [preço] com R$ [manutenção]/mês de manutenção. Termine com uma pergunta simples. Sem emoji e sem exagero.", "cuidados": ["Combine por escrito o que entra, o prazo e quantas mudanças estão incluídas.", "O domínio fica no nome do cliente, não no seu."], "quem_paga": "Negócio sem site, ou com um site que não abre direito no celular: clínica, escritório, academia, imobiliária, profissional liberal.", "precos": [{"texto": "Página de vendas (landing page): freelancer iniciante R$ 500–1.500; experiente R$ 1.500–3.000.", "fonte": "Studio Artemis", "data": "28/02/2026", "url": "https://studioartemis.co/blog/quanto-custa-uma-landing-page/"}, {"texto": "Site simples com freelancer R$ 400–2.000; manutenção mensal R$ 150–400.", "fonte": "Incuca, citando Cronoshare e GetNinjas", "data": "2026", "url": "https://incuca.net/sites/quanto-custa-um-site/"}]}'::jsonb)
on conflict (tipo, ref) do update set conteudo = excluded.conteudo;

insert into public.migracoes_v3 (nome) values ('final-aj8-pacote-aprovado')
  on conflict (nome) do nothing;

commit;
