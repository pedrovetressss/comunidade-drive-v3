-- Comunidade DRIVE v3 · Ajustes 2, Parte B: os 2 riscos que ficaram dos sinais (pedido do Pedro: "corrija os riscos que ficam").
-- B.1 Pro de 24 h com várias contas: resgatar_sinal() só concede o Pro para conta com e-mail confirmado. O visitante anônimo
--     recebe, no lugar do Pro, a oferta "conta" (crie sua conta e libere 24 h de Pro), que não grava nada e não se resgata.
-- B.2 Link especial repassado: a sinal_v3() deixa de mandar o link da Cakto junto com o cartão. O link só sai depois do
--     clique, pela sinal_link_v3(), para o dono da oferta, enquanto a oferta vale. Depois da validade, nada sai.
-- Só ADITIVO: 1 função nova (sinal_link_v3) e 2 trocadas com a mesma assinatura (sinal_v3, resgatar_sinal).
-- Aplicar com: python 08-revisao-v3/_p3/sql.py site-v3/supabase/final-aj2-riscos.sql (depois do final-sinais.sql).

-- ---------- 0. Conta com e-mail confirmado (nunca visitante anônimo) ----------
create or replace function public.conta_confirmada_v3(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u where u.id = p_uid and not coalesce(u.is_anonymous, false)
                 and u.email is not null and u.email_confirmed_at is not null)
$$;
revoke execute on function public.conta_confirmada_v3(uuid) from public, anon, authenticated;

-- ---------- 1. O motor (igual ao final-sinais.sql, com 2 mudanças marcadas "AJ2") ----------
create or replace function public.sinal_v3(p_momento text default 'entrada') returns jsonb
language plpgsql security definer set search_path = '' as $$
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

  -- Sinal verde só depois do cadastro (e-mail confirmado) e da primeira geração (Pedro, 18/12)
  if v_cor = 'verde' and (not v_conta_ok
      or not exists (select 1 from public.ia_uso_v3 where user_id = v_uid and geracoes > 0)) then
    return jsonb_build_object('mostrar', false);
  end if;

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
      'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'etapas', v_minhas, 'oferta', null, 'pausa', true,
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
      'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'etapas', v_minhas, 'pausa', false,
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
    'percentil', v_pct, 'x', v_x, 'base', v_base, 'ativos', v_ativos, 'fixos', v_fixos, 'volta', v_volta, 'etapas', v_minhas, 'pausa', false,
    'metricas', to_jsonb(v_m) - 'user_id' - 'pontos' - 'membro',
    'oferta', case when v_of.id is null then null else jsonb_strip_nulls(jsonb_build_object('id', v_of.id, 'tipo', v_of.tipo, 'valido_ate', v_of.valido_ate,
      'horas', coalesce((v_cfg #>> '{pro24,horas}')::int, 24),
      'preco', case when v_of.tipo = 'preco' then v_seg #>> array[v_of.preco_de, 'preco'] end,
      'link', case when v_of.tipo = 'preco' and coalesce((v_cfg ->> 'link_no_cartao')::boolean, false)
                   then v_seg #>> array[v_of.preco_de, 'link'] end)) end);
end $$;
revoke execute on function public.sinal_v3(text) from public, anon;
grant execute on function public.sinal_v3(text) to authenticated;

-- ---------- 2. Link do preço especial: só depois do clique, só para o dono, só enquanto a oferta vale ----------
create or replace function public.sinal_link_v3(p_oferta bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_of record; v_p record; v_seg jsonb; v_link text;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select * into v_p from public.profiles where id = v_uid;
  if v_p.is_admin or v_p.plano = 'pro' then raise exception 'Seu Pro já está ligado.'; end if;
  select * into v_of from public.sinal_ofertas_v3 where id = p_oferta and user_id = v_uid;
  if not found or v_of.tipo <> 'preco' then raise exception 'Esta oferta não é da sua conta.'; end if;
  if v_of.valido_ate <= now() then raise exception 'Esta oferta venceu.'; end if;
  select segredo into v_seg from public.sinal_config_v3 where id = 1;
  v_link := coalesce(v_seg, '{}'::jsonb) #>> array[v_of.preco_de, 'link'];
  if v_link is null then raise exception 'Oferta indisponível agora.'; end if;
  return jsonb_build_object('link', v_link, 'valido_ate', v_of.valido_ate);
end $$;
revoke execute on function public.sinal_link_v3(bigint) from public, anon;
grant execute on function public.sinal_link_v3(bigint) to authenticated;

-- ---------- 3. Resgate do Pro por 24 h: AJ2 (B.1) só conta com e-mail confirmado; o resto igual ----------
create or replace function public.resgatar_sinal(p_oferta bigint, p_variante text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_of record; v_p record; v_cfg jsonb; v_ate timestamptz;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  if not public.conta_confirmada_v3(v_uid) then
    raise exception 'Crie sua conta e confirme o e-mail para liberar o Pro por 24 h.';
  end if;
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
