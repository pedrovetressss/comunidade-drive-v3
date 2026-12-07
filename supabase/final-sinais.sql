-- Comunidade DRIVE v3 · Coleta de uso e sinais VERMELHO, AMARELO e VERDE (Workflow final, Parte 2)
-- Pedido do Pedro: "crie ou encontre uma feature de código que consiga entender o uso e comportamento do usuário no app"
-- e "3 tipos de ofertas inteligentes: SINAL VERMELHO, SINAL AMARELO E SINAL VERDE"; Pro "por 24h".
-- Só ADITIVO: 3 tabelas novas, 1 coluna nova (profiles.pro_ate), 1 gatilho novo e funções novas.
-- A única função trocada é registrar_acesso_v3 (mesma assinatura): o Pro por 24 h também tira o limite do dia.
-- v1 e v2 não usam nada daqui. Os links e os preços especiais ficam em sinal_config_v3.segredo, que o navegador
-- não lê: chegam à pessoa só pela sinal_v3(), para a conta elegível. Os cortes vêm de site-v3/data/ofertas.json
-- (08-revisao-v3/_p3/sinais_cfg.py copia para sinal_config_v3.cfg; sem a cópia, valem os padrões abaixo).

-- ---------- 1. Pro por 24 h ----------
alter table public.profiles add column if not exists pro_ate timestamptz;

-- O navegador não muda pro_ate (o grant de update da v1 já não inclui a coluna; esta é a defesa extra)
create or replace function public.proteger_pro_ate() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null and coalesce(current_setting('drive.interno', true), '') <> '1'
     and new.pro_ate is distinct from old.pro_ate then
    raise exception 'Esta coluna só muda pelo servidor.';
  end if;
  return new;
end $$;
drop trigger if exists proteger_pro_ate on public.profiles;
create trigger proteger_pro_ate before update on public.profiles
  for each row execute function public.proteger_pro_ate();

-- ---------- 2. Eventos de uso ----------
create table if not exists public.eventos_v3 (
  id        bigserial primary key,
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo      text not null check (tipo in ('sessao', 'abriu', 'concluiu', 'copiou_prompt', 'bateu_limite', 'viu_planos',
                                          'clicou_checkout', 'sinal_visto', 'sinal_clicou', 'sinal_fechou', 'sinal_resgatou')),
  ref       text check (ref is null or length(ref) <= 200),
  criado_em timestamptz not null default now()
);
create index if not exists eventos_v3_user_criado on public.eventos_v3 (user_id, criado_em);
create index if not exists eventos_v3_tipo_criado on public.eventos_v3 (tipo, criado_em);
alter table public.eventos_v3 enable row level security;
revoke all on public.eventos_v3 from anon, authenticated;
grant select, insert on public.eventos_v3 to authenticated;
grant usage on sequence public.eventos_v3_id_seq to authenticated;
drop policy if exists "eventos v3: gravar os próprios" on public.eventos_v3;
create policy "eventos v3: gravar os próprios" on public.eventos_v3 for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "eventos v3: ler os próprios" on public.eventos_v3;
create policy "eventos v3: ler os próprios" on public.eventos_v3 for select to authenticated
  using ((select auth.uid()) = user_id);
-- A data é sempre a do servidor (ninguém grava evento no passado para parecer mais ativo)
create or replace function public.eventos_v3_agora() returns trigger
language plpgsql set search_path = '' as $$
begin new.criado_em := now(); return new; end $$;
drop trigger if exists eventos_v3_agora on public.eventos_v3;
create trigger eventos_v3_agora before insert on public.eventos_v3 for each row execute function public.eventos_v3_agora();

-- ---------- 3. Configuração e ofertas (privadas: só as funções leem) ----------
create table if not exists public.sinal_config_v3 (
  id      int primary key default 1 check (id = 1),
  cfg     jsonb not null default '{}'::jsonb,   -- cópia de ofertas.json › motor
  segredo jsonb not null default '{}'::jsonb    -- {"amarelo": {"preco", "link"}, "verde": {...}}: nunca vai para o navegador inteiro
);
insert into public.sinal_config_v3 (id) values (1) on conflict do nothing;
create table if not exists public.sinal_ofertas_v3 (
  id           bigserial primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  cor          text not null check (cor in ('vermelho', 'amarelo', 'verde')),
  tipo         text not null check (tipo in ('pro24', 'preco')),
  preco_de     text,                            -- de qual cor é o preço especial (o vermelho pode cair no preço do amarelo)
  criado_em    timestamptz not null default now(),
  valido_ate   timestamptz not null,
  resgatado_em timestamptz
);
create index if not exists sinal_ofertas_v3_user on public.sinal_ofertas_v3 (user_id, criado_em);
alter table public.sinal_config_v3 enable row level security;
alter table public.sinal_ofertas_v3 enable row level security;
revoke all on public.sinal_config_v3, public.sinal_ofertas_v3 from anon, authenticated;
revoke all on sequence public.sinal_ofertas_v3_id_seq from anon, authenticated;

-- ---------- 4. Pontuação de engajamento (recência, frequência, profundidade) nos últimos 14 dias ----------
-- membro = conta com e-mail. A base da comparação (percentil, "quem entrou junto") conta só membros: visitante sem
-- cadastro recebe o cartão, mas não entra na régua dos outros.
drop function if exists public.sinal_metricas_v3();
create function public.sinal_metricas_v3() returns table (
  user_id uuid, dias_14 int, dias_7 int, dias_ant int, etapas_14 int, etapas_7 int, etapas_ant int, prompts_14 int,
  abertos_14 int, abertos_7 int, limite_14 int, planos_14 int, checkout_14 int, ultimo_dia date, dia_anterior date, pontos numeric, membro boolean)
language sql stable security definer set search_path = '' as $$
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
         from public.progresso_v3 p where p.tipo in ('etapa', 'eng_etapa') and p.feito_em > now() - interval '14 days' group by p.user_id),
  ab as (select a.user_id, count(*) a14, count(*) filter (where a.dia > hoje.d - 7) a7
         from public.acessos_diarios a, hoje where a.dia > hoje.d - 14 group by a.user_id),
  ev as (select e.user_id, count(*) filter (where tipo = 'copiou_prompt') pr, count(*) filter (where tipo = 'bateu_limite') li,
           count(*) filter (where tipo = 'viu_planos') pl, count(*) filter (where tipo = 'clicou_checkout') ck
         from public.eventos_v3 e where e.criado_em > now() - interval '14 days' group by e.user_id)
  select d.user_id, d.d14::int, d.d7::int, d.dant::int, coalesce(et.e14, 0)::int, coalesce(et.e7, 0)::int, coalesce(et.eant, 0)::int,
         coalesce(ev.pr, 0)::int, coalesce(ab.a14, 0)::int, coalesce(ab.a7, 0)::int, coalesce(ev.li, 0)::int, coalesce(ev.pl, 0)::int,
         coalesce(ev.ck, 0)::int, d.ult, d.ant,
         -- frequência pesa 3, etapa concluída 4, conteúdo aberto 1 (até 20), prompt copiado 1 (até 10), recência até 7
         (3 * d.d14 + 4 * coalesce(et.e14, 0) + least(coalesce(ab.a14, 0), 20) + least(coalesce(ev.pr, 0), 10)
          + greatest(0, 7 - ((select h.d from hoje h) - d.ult)))::numeric,
         not coalesce(u.is_anonymous, false)
  from d left join et using (user_id) left join ab using (user_id) left join ev using (user_id)
  join public.profiles pf on pf.id = d.user_id and not pf.is_admin
  join auth.users u on u.id = d.user_id
$$;
revoke execute on function public.sinal_metricas_v3() from public, anon, authenticated;

-- ---------- 5. O motor: cor, variante, métricas, percentil real e oferta ligada à conta ----------
-- p_momento: entrada (login ou volta depois de 30 min), limite (acabou de bater o limite), nivel (subiu de nível ou fechou fase)
create or replace function public.sinal_v3(p_momento text default 'entrada') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_p record; v_m record; v_cfg jsonb; v_seg jsonb; v_hoje date := public.hoje_br();
  v_ativos int; v_pct int := 0; v_cor text; v_motivo text; v_fixos boolean; v_var text; v_x int; v_base text := 'coorte';
  v_coorte int; v_minhas int; v_fechou int; v_ult_clique timestamptz; v_tipo text; v_preco_de text; v_of record;
  v_pro24_ok boolean; v_va record; v_vb record; v_melhor text; v_prob numeric := 0.5; v_idade int; v_volta int;
begin
  if v_uid is null then return jsonb_build_object('mostrar', false); end if;
  select * into v_p from public.profiles where id = v_uid;
  if not found or v_p.is_admin or v_p.plano = 'pro' or coalesce(v_p.pro_ate > now(), false) then
    return jsonb_build_object('mostrar', false);
  end if;
  if p_momento not in ('entrada', 'limite', 'nivel') then p_momento := 'entrada'; end if;
  select cfg, segredo into v_cfg, v_seg from public.sinal_config_v3 where id = 1;
  v_cfg := coalesce(v_cfg, '{}'::jsonb); v_seg := coalesce(v_seg, '{}'::jsonb);

  select * into v_m from public.sinal_metricas_v3() m where m.user_id = v_uid;
  select count(*), coalesce((100 * count(*) filter (where m.pontos < v_m.pontos) / nullif(count(*), 0))::int, 0)
    into v_ativos, v_pct from public.sinal_metricas_v3() m where m.membro;
  v_idade := v_hoje - (v_p.criado_em at time zone 'America/Sao_Paulo')::date;
  -- último dia em que usou antes de hoje (sem janela: quem sumiu 20 dias também conta)
  select v_hoje - max(d) into v_volta from (
    select max(dia) d from public.acessos_diarios where user_id = v_uid and dia < v_hoje
    union all select max((feito_em at time zone 'America/Sao_Paulo')::date) from public.progresso_v3
      where user_id = v_uid and (feito_em at time zone 'America/Sao_Paulo')::date < v_hoje
    union all select max((criado_em at time zone 'America/Sao_Paulo')::date) from public.eventos_v3
      where user_id = v_uid and (criado_em at time zone 'America/Sao_Paulo')::date < v_hoje) t;
  v_volta := coalesce(v_volta, 0);
  v_fixos := v_ativos < coalesce((v_cfg->>'min_base')::int, 20);

  -- a cor, nesta ordem
  if v_volta >= coalesce((v_cfg->>'volta_dias')::int, 3) then v_cor := 'vermelho'; v_motivo := 'sumiu';
  elsif v_idade < coalesce((v_cfg->>'boas_vindas_dias')::int, 3) then v_cor := 'verde'; v_motivo := 'boas_vindas';
  elsif p_momento = 'limite' or coalesce(v_m.limite_14, 0) + coalesce(v_m.planos_14, 0) + coalesce(v_m.checkout_14, 0) > 0 then
    v_cor := 'verde'; v_motivo := 'intencao';
  elsif coalesce(v_m.dias_ant + v_m.etapas_ant, 0) >= coalesce((v_cfg->>'queda_min')::int, 3)
        and (v_m.dias_7 + v_m.etapas_7) <= (v_m.dias_ant + v_m.etapas_ant) * coalesce((v_cfg->>'queda_forte')::numeric, 0.5) then
    v_cor := 'vermelho'; v_motivo := 'caiu';
  elsif v_fixos then
    v_motivo := 'uso';
    if coalesce(v_m.dias_7, 0) <= coalesce((v_cfg #>> '{fixos,vermelho_dias_7}')::int, 1)
       and coalesce(v_m.abertos_7, 0) < coalesce((v_cfg #>> '{fixos,vermelho_abertos_7}')::int, 2) then v_cor := 'vermelho';
    elsif coalesce(v_m.dias_7, 0) >= coalesce((v_cfg #>> '{fixos,verde_dias_7}')::int, 4)
       or coalesce(v_m.limite_14, 0) >= coalesce((v_cfg #>> '{fixos,verde_limite}')::int, 2)
       or coalesce(v_m.etapas_14, 0) >= coalesce((v_cfg #>> '{fixos,verde_etapas}')::int, 3) then v_cor := 'verde';
    else v_cor := 'amarelo'; end if;
  else
    v_motivo := 'percentil';
    v_cor := case when v_m.user_id is null or v_pct < coalesce((v_cfg #>> '{cortes,vermelho_abaixo}')::int, 33) then 'vermelho'
                  when v_pct >= coalesce((v_cfg #>> '{cortes,verde_a_partir}')::int, 67) then 'verde' else 'amarelo' end;
  end if;

  -- número do vermelho: % de quem entrou junto (±15 dias) que já concluiu mais etapas
  select count(*) into v_minhas from public.progresso_v3 where user_id = v_uid and tipo in ('etapa', 'eng_etapa');
  select count(*) into v_coorte from public.profiles q join auth.users u on u.id = q.id and not coalesce(u.is_anonymous, false)
   where not q.is_admin and q.id <> v_uid and q.criado_em between v_p.criado_em - interval '15 days' and v_p.criado_em + interval '15 days';
  if v_coorte >= 5 then
    select (100 * count(*) filter (where n > v_minhas) / count(*))::int into v_x from (
      select (select count(*) from public.progresso_v3 g where g.user_id = q.id and g.tipo in ('etapa', 'eng_etapa')) n
      from public.profiles q join auth.users u on u.id = q.id and not coalesce(u.is_anonymous, false)
     where not q.is_admin and q.id <> v_uid and q.criado_em between v_p.criado_em - interval '15 days' and v_p.criado_em + interval '15 days') t;
  else
    v_base := 'ativos';
    select (100 * count(*) filter (where n > v_minhas) / greatest(count(*), 1))::int into v_x from (
      select (select count(*) from public.progresso_v3 g where g.user_id = m.user_id and g.tipo in ('etapa', 'eng_etapa')) n
      from public.sinal_metricas_v3() m where m.membro and m.user_id <> v_uid) t;
  end if;

  -- variante: 50/50 até as duas terem 30 vistas; depois a que converte mais aparece em 80% das vezes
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

  -- sem cansar: fechou a oferta desta cor 2 vezes em 3 dias (desde o último clique) → só o sinal e o progresso, na entrada
  select max(criado_em) into v_ult_clique from public.eventos_v3 where user_id = v_uid and tipo in ('sinal_clicou', 'sinal_resgatou');
  select count(*) into v_fechou from public.eventos_v3 where user_id = v_uid and tipo = 'sinal_fechou'
     and ref like v_cor || ':%' and ref not like '%:nenhuma'
     and criado_em > greatest(now() - make_interval(days => coalesce((v_cfg #>> '{fadiga,pausa_dias}')::int, 3)), coalesce(v_ult_clique, '-infinity'));
  if p_momento = 'entrada' and v_fechou >= coalesce((v_cfg #>> '{fadiga,fechou}')::int, 2) then
    return jsonb_build_object('mostrar', true, 'cor', v_cor, 'variante', v_var, 'motivo', v_motivo, 'momento', p_momento,
      'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'etapas', v_minhas, 'oferta', null, 'pausa', true,
      'metricas', to_jsonb(v_m) - 'user_id' - 'pontos' - 'membro');
  end if;

  -- a oferta: vermelho = Pro por 24 h; amarelo e verde = preço especial (só com o link da Cakto configurado)
  v_pro24_ok := not exists (select 1 from public.sinal_ofertas_v3 where user_id = v_uid and tipo = 'pro24'
    and resgatado_em > now() - make_interval(days => coalesce((v_cfg #>> '{pro24,intervalo_dias}')::int, 30)));
  if v_cor = 'vermelho' then
    if v_pro24_ok then v_tipo := 'pro24';
    elsif v_seg #>> '{amarelo,link}' is not null then v_tipo := 'preco'; v_preco_de := 'amarelo'; end if;
  elsif v_seg #>> array[v_cor, 'link'] is not null then v_tipo := 'preco'; v_preco_de := v_cor;
  elsif v_pro24_ok then v_tipo := 'pro24';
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

  return jsonb_build_object('mostrar', true, 'cor', v_cor, 'variante', v_var, 'motivo', v_motivo, 'momento', p_momento,
    'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'etapas', v_minhas, 'pausa', false,
    'metricas', to_jsonb(v_m) - 'user_id' - 'pontos' - 'membro',
    'oferta', case when v_of.id is null then null else jsonb_build_object('id', v_of.id, 'tipo', v_of.tipo, 'valido_ate', v_of.valido_ate,
      'horas', coalesce((v_cfg #>> '{pro24,horas}')::int, 24),
      'preco', case when v_of.tipo = 'preco' then v_seg #>> array[v_of.preco_de, 'preco'] end,
      'link', case when v_of.tipo = 'preco' then v_seg #>> array[v_of.preco_de, 'link'] end) end);
end $$;
revoke execute on function public.sinal_v3(text) from public, anon;
grant execute on function public.sinal_v3(text) to authenticated;

-- ---------- 6. Resgate do Pro por 24 h: confere dono, validade, uso único e 1 vez a cada 30 dias ----------
create or replace function public.resgatar_sinal(p_oferta bigint, p_variante text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_of record; v_p record; v_cfg jsonb; v_ate timestamptz;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select cfg into v_cfg from public.sinal_config_v3 where id = 1; v_cfg := coalesce(v_cfg, '{}'::jsonb);
  select * into v_p from public.profiles where id = v_uid;
  if v_p.is_admin or v_p.plano = 'pro' or coalesce(v_p.pro_ate > now(), false) then raise exception 'Seu Pro já está ligado.'; end if;
  select * into v_of from public.sinal_ofertas_v3 where id = p_oferta and user_id = v_uid for update;
  if not found or v_of.tipo <> 'pro24' then raise exception 'Esta oferta não é da sua conta.'; end if;
  if v_of.resgatado_em is not null then raise exception 'Esta oferta já foi usada.'; end if;
  if v_of.valido_ate <= now() then raise exception 'Esta oferta venceu.'; end if;
  if exists (select 1 from public.sinal_ofertas_v3 where user_id = v_uid and tipo = 'pro24'
             and resgatado_em > now() - make_interval(days => coalesce((v_cfg #>> '{pro24,intervalo_dias}')::int, 30))) then
    raise exception 'O Pro por 24 h volta a valer 30 dias depois do último resgate.';
  end if;
  v_ate := now() + make_interval(hours => coalesce((v_cfg #>> '{pro24,horas}')::int, 24));
  update public.sinal_ofertas_v3 set resgatado_em = now() where id = v_of.id;
  perform set_config('drive.interno', '1', true);
  update public.profiles set pro_ate = v_ate where id = v_uid;
  perform set_config('drive.interno', '', true);
  insert into public.eventos_v3 (user_id, tipo, ref)
  values (v_uid, 'sinal_resgatou', v_of.cor || ':' || coalesce(left(p_variante, 1), '?') || ':pro24');
  return jsonb_build_object('pro_ate', v_ate);
end $$;
revoke execute on function public.resgatar_sinal(bigint, text) from public, anon;
grant execute on function public.resgatar_sinal(bigint, text) to authenticated;

-- ---------- 7. Limite do dia: o Pro por 24 h também não tem limite (o resto igual ao schema-v3.sql) ----------
create or replace function public.registrar_acesso_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_hoje date := public.hoje_br(); v_plano text; v_admin boolean; v_usados int; v_pro_ate timestamptz;
  v_chave text := 'v3:' || p_tipo || ':' || p_ref; v_limite int := 3;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if p_tipo not in ('etapa', 'guia', 'projeto') then raise exception 'Tipo inválido.'; end if;
  if not exists (select 1 from public.catalogo_v3 where tipo = p_tipo and ref = p_ref) then raise exception 'Conteúdo inexistente.'; end if;
  select plano, is_admin, pro_ate into v_plano, v_admin, v_pro_ate from public.profiles where id = v_uid;
  select count(*) into v_usados from public.acessos_diarios where user_id = v_uid and dia = v_hoje and ref like 'v3:%';
  if exists (select 1 from public.acessos_diarios where user_id = v_uid and dia = v_hoje and ref = v_chave) then
    return jsonb_build_object('permitido', true, 'usados', v_usados, 'limite', v_limite, 'motivo', 'reaberto');
  end if;
  if exists (select 1 from public.progresso_v3 where user_id = v_uid and tipo = p_tipo and ref = p_ref) then
    return jsonb_build_object('permitido', true, 'usados', v_usados, 'limite', v_limite, 'motivo', 'revisao');
  end if;
  if v_plano <> 'pro' and not v_admin and not coalesce(v_pro_ate > now(), false) and v_usados >= v_limite then
    return jsonb_build_object('permitido', false, 'usados', v_usados, 'limite', v_limite, 'motivo', 'limite');
  end if;
  insert into public.acessos_diarios (user_id, dia, ref) values (v_uid, v_hoje, v_chave);
  return jsonb_build_object('permitido', true, 'usados', v_usados + 1, 'limite', v_limite, 'motivo', 'novo');
end $$;

-- ---------- 8. Medição (rodar com sql.py): conversão por cor e variante ----------
-- select split_part(replace(ref, 'sinal:', ''), ':', 1) cor, split_part(replace(ref, 'sinal:', ''), ':', 2) variante,
--        count(*) filter (where tipo = 'sinal_visto') vistos, count(*) filter (where tipo = 'sinal_clicou') cliques,
--        count(*) filter (where tipo = 'sinal_resgatou') resgates, count(*) filter (where tipo = 'clicou_checkout') checkouts,
--        round(100.0 * count(*) filter (where tipo in ('sinal_resgatou', 'clicou_checkout'))
--              / nullif(count(*) filter (where tipo = 'sinal_visto'), 0), 1) conversao_pct
-- from public.eventos_v3 where tipo like 'sinal_%' or ref like 'sinal:%' group by 1, 2 order by 1, 2;
