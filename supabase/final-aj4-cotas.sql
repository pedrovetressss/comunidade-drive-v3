-- DRIVE AI: 1 geração Free por tipo (LP, carrossel e animação), bônus extras; Pro tem 10 no total.
-- Conteúdos gratuitos não têm limite diário de abertura. Posts não consomem cota de geração.
begin;

alter table public.ia_uso_v3
  add column if not exists geracoes_lp int not null default 0 check (geracoes_lp >= 0),
  add column if not exists geracoes_carrossel int not null default 0 check (geracoes_carrossel >= 0),
  add column if not exists geracoes_motion int not null default 0 check (geracoes_motion >= 0);

-- Mantém a cota de hoje ao trocar o contador compartilhado pelos contadores por gerador.
update public.ia_uso_v3 u
set geracoes_lp = coalesce((select count(*)::int from public.ia_chamadas_v3 c
  where c.user_id = u.user_id and c.tipo = 'lp' and c.ok and (c.criado_em at time zone 'America/Sao_Paulo')::date = u.dia), 0),
    geracoes_carrossel = coalesce((select count(*)::int from public.ia_chamadas_v3 c
  where c.user_id = u.user_id and c.tipo = 'carrossel' and c.ok and (c.criado_em at time zone 'America/Sao_Paulo')::date = u.dia), 0),
    geracoes_motion = coalesce((select count(*)::int from public.ia_chamadas_v3 c
  where c.user_id = u.user_id and c.tipo = 'motion' and c.ok and (c.criado_em at time zone 'America/Sao_Paulo')::date = u.dia), 0),
    geracoes = coalesce((select count(*)::int from public.ia_chamadas_v3 c
  where c.user_id = u.user_id and c.tipo in ('lp', 'carrossel', 'motion') and c.ok and (c.criado_em at time zone 'America/Sao_Paulo')::date = u.dia), 0)
where u.dia = public.hoje_br();

create or replace function public.ia_consumir_v3(p_uid uuid, p_tipo text, p_delta int default 1) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hoje date := public.hoje_br(); v_plano text; v_admin boolean; v_pro_ate timestamptz; v_pro boolean;
  v_lim_msg int; v_lim_ger int; v_lim_legacy int; v_bonus int; v_msg int; v_ger int; v_lp int; v_carrossel int; v_motion int;
begin
  if p_uid is null then raise exception 'Sessão expirada.'; end if;
  if p_tipo not in ('mensagem', 'geracao', 'geracao_lp', 'geracao_carrossel', 'geracao_motion') then raise exception 'Tipo inválido.'; end if;
  select plano, is_admin, pro_ate into v_plano, v_admin, v_pro_ate from public.profiles where id = p_uid;
  v_pro := coalesce(v_plano = 'pro', false) or coalesce(v_admin, false) or coalesce(v_pro_ate > now(), false);
  v_bonus := case when v_pro then 0 else public.ia_bonus_v3(p_uid) end;
  v_lim_msg := case when v_pro then 100 else 5 end;
  v_lim_ger := case when v_pro then 10 else 3 + v_bonus end;
  v_lim_legacy := case when v_pro then 10 else 1 + v_bonus end;
  insert into public.ia_uso_v3 (user_id, dia) values (p_uid, v_hoje) on conflict (user_id, dia) do nothing;
  if p_delta < 0 then
    update public.ia_uso_v3 set mensagens = greatest(0, mensagens + case when p_tipo = 'mensagem' then p_delta else 0 end),
      geracoes = greatest(0, geracoes + case when p_tipo <> 'mensagem' then p_delta else 0 end),
      geracoes_lp = greatest(0, geracoes_lp + case when p_tipo = 'geracao_lp' then p_delta else 0 end),
      geracoes_carrossel = greatest(0, geracoes_carrossel + case when p_tipo = 'geracao_carrossel' then p_delta else 0 end),
      geracoes_motion = greatest(0, geracoes_motion + case when p_tipo = 'geracao_motion' then p_delta else 0 end)
    where user_id = p_uid and dia = v_hoje
    returning mensagens, geracoes, geracoes_lp, geracoes_carrossel, geracoes_motion into v_msg, v_ger, v_lp, v_carrossel, v_motion;
    return jsonb_build_object('permitido', true, 'pro', v_pro, 'mensagens', v_msg, 'geracoes', v_ger,
      'geracoes_lp', v_lp, 'geracoes_carrossel', v_carrossel, 'geracoes_motion', v_motion,
      'lim_mensagens', v_lim_msg, 'lim_geracoes', v_lim_ger);
  end if;
  update public.ia_uso_v3 set mensagens = mensagens + case when p_tipo = 'mensagem' then 1 else 0 end,
    geracoes = geracoes + case when p_tipo <> 'mensagem' then 1 else 0 end,
    geracoes_lp = geracoes_lp + case when p_tipo = 'geracao_lp' then 1 else 0 end,
    geracoes_carrossel = geracoes_carrossel + case when p_tipo = 'geracao_carrossel' then 1 else 0 end,
    geracoes_motion = geracoes_motion + case when p_tipo = 'geracao_motion' then 1 else 0 end
  where user_id = p_uid and dia = v_hoje
    and case
      when p_tipo = 'mensagem' then mensagens < v_lim_msg
      when p_tipo = 'geracao' then geracoes < v_lim_legacy
      when p_tipo = 'geracao_lp' then geracoes < v_lim_ger and (v_pro or geracoes_lp < 1 or greatest(geracoes_lp - 1, 0) + greatest(geracoes_carrossel - 1, 0) + greatest(geracoes_motion - 1, 0) < v_bonus)
      when p_tipo = 'geracao_carrossel' then geracoes < v_lim_ger and (v_pro or geracoes_carrossel < 1 or greatest(geracoes_lp - 1, 0) + greatest(geracoes_carrossel - 1, 0) + greatest(geracoes_motion - 1, 0) < v_bonus)
      else geracoes < v_lim_ger and (v_pro or geracoes_motion < 1 or greatest(geracoes_lp - 1, 0) + greatest(geracoes_carrossel - 1, 0) + greatest(geracoes_motion - 1, 0) < v_bonus)
    end
  returning mensagens, geracoes, geracoes_lp, geracoes_carrossel, geracoes_motion into v_msg, v_ger, v_lp, v_carrossel, v_motion;
  if not found then
    select mensagens, geracoes, geracoes_lp, geracoes_carrossel, geracoes_motion into v_msg, v_ger, v_lp, v_carrossel, v_motion
    from public.ia_uso_v3 where user_id = p_uid and dia = v_hoje;
    insert into public.eventos_v3 (user_id, tipo, ref) values (p_uid, 'bateu_limite', 'ia:' || p_tipo);
    return jsonb_build_object('permitido', false, 'pro', v_pro, 'mensagens', v_msg, 'geracoes', v_ger,
      'geracoes_lp', v_lp, 'geracoes_carrossel', v_carrossel, 'geracoes_motion', v_motion,
      'lim_mensagens', v_lim_msg, 'lim_geracoes', v_lim_ger);
  end if;
  return jsonb_build_object('permitido', true, 'pro', v_pro, 'mensagens', v_msg, 'geracoes', v_ger,
    'geracoes_lp', v_lp, 'geracoes_carrossel', v_carrossel, 'geracoes_motion', v_motion,
    'lim_mensagens', v_lim_msg, 'lim_geracoes', v_lim_ger);
end $$;
revoke execute on function public.ia_consumir_v3(uuid, text, int) from public, anon, authenticated;
grant execute on function public.ia_consumir_v3(uuid, text, int) to service_role;

create or replace function public.ia_uso_hoje_v3() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_plano text; v_admin boolean; v_pro_ate timestamptz; v_pro boolean;
  v_msg int := 0; v_ger int := 0; v_lp int := 0; v_carrossel int := 0; v_motion int := 0; v_bonus int := 0;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select plano, is_admin, pro_ate into v_plano, v_admin, v_pro_ate from public.profiles where id = v_uid;
  v_pro := coalesce(v_plano = 'pro', false) or coalesce(v_admin, false) or coalesce(v_pro_ate > now(), false);
  v_bonus := case when v_pro then 0 else public.ia_bonus_v3(v_uid) end;
  select coalesce(mensagens, 0), coalesce(geracoes, 0), coalesce(geracoes_lp, 0), coalesce(geracoes_carrossel, 0), coalesce(geracoes_motion, 0)
    into v_msg, v_ger, v_lp, v_carrossel, v_motion from public.ia_uso_v3 where user_id = v_uid and dia = public.hoje_br();
  return jsonb_build_object('pro', v_pro, 'mensagens', coalesce(v_msg, 0), 'geracoes', coalesce(v_ger, 0),
    'geracoes_lp', coalesce(v_lp, 0), 'geracoes_carrossel', coalesce(v_carrossel, 0), 'geracoes_motion', coalesce(v_motion, 0),
    'lim_mensagens', case when v_pro then 100 else 5 end, 'lim_geracoes', case when v_pro then 10 else 3 + v_bonus end);
end $$;
revoke execute on function public.ia_uso_hoje_v3() from public, anon;
grant execute on function public.ia_uso_hoje_v3() to authenticated;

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
  insert into public.acessos_diarios (user_id, dia, ref) values (v_uid, v_hoje, v_chave) on conflict do nothing;
  return jsonb_build_object('permitido', true, 'motivo', 'novo');
end $$;
revoke execute on function public.registrar_acesso_v3(text, text) from public, anon;
grant execute on function public.registrar_acesso_v3(text, text) to authenticated;

commit;
