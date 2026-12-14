-- Comunidade DRIVE v3 · Ajustes 6 · Cota por tipo (item 72 da revisão).
-- Decisão do Pedro: a promessa "1 geração por dia de cada tipo" vira verdade
-- separando a cota, sem mudar o texto. Página, cardápio e perfil passam a
-- contar separados (antes dividiam geracoes_lp); carrossel e animação já
-- contavam separados. Grátis: 1/dia de cada tipo, mais os bônus de sequência
-- e temporada como extras (a soma do que passar de 1 em cada tipo não passa
-- do bônus). Pro: 10/dia de cada tipo. Posts continuam sem cota.
-- geracoes_lp continua existindo como soma de página+cardápio+perfil, para
-- quem lê o contador antigo não quebrar. Pode rodar de novo.
begin;

alter table public.ia_uso_v3
  add column if not exists geracoes_pagina int not null default 0 check (geracoes_pagina >= 0),
  add column if not exists geracoes_cardapio int not null default 0 check (geracoes_cardapio >= 0),
  add column if not exists geracoes_perfil int not null default 0 check (geracoes_perfil >= 0);

-- O uso de hoje não se perde na troca: o que já contou como LP hoje fica
-- como página (o tipo mais comum); cardápio e perfil começam zerados hoje,
-- que é justamente a promessa nova valendo já no dia da troca.
update public.ia_uso_v3
set geracoes_pagina = greatest(geracoes_pagina, geracoes_lp)
where dia = public.hoje_br() and geracoes_pagina = 0 and geracoes_cardapio = 0 and geracoes_perfil = 0;

create or replace function public.ia_consumir_v3(p_uid uuid, p_tipo text, p_delta int default 1) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_hoje date := public.hoje_br(); v_plano text; v_admin boolean; v_pro_ate timestamptz; v_pro boolean;
  v_lim_msg int; v_lim_total int; v_lim_tipo int; v_bonus int;
  v_msg int; v_ger int; v_lp int; v_pagina int; v_cardapio int; v_perfil int; v_carrossel int; v_motion int;
begin
  if p_uid is null then raise exception 'Sessão expirada.'; end if;
  -- 'geracao_lp' e 'geracao' ficam aceitos para função antiga ainda no ar
  -- durante a publicação: contam como página, nunca quebram a geração.
  if p_tipo not in ('mensagem', 'geracao', 'geracao_lp', 'geracao_pagina', 'geracao_cardapio', 'geracao_perfil', 'geracao_carrossel', 'geracao_motion') then raise exception 'Tipo inválido.'; end if;
  if p_tipo in ('geracao_lp', 'geracao') then p_tipo := 'geracao_pagina'; end if;
  select plano, is_admin, pro_ate into v_plano, v_admin, v_pro_ate from public.profiles where id = p_uid;
  v_pro := coalesce(v_plano = 'pro', false) or coalesce(v_admin, false) or coalesce(v_pro_ate > now(), false);
  v_bonus := case when v_pro then 0 else public.ia_bonus_v3(p_uid) end;
  v_lim_msg := case when v_pro then 100 else 5 end;
  v_lim_tipo := case when v_pro then 10 else 1 end;
  v_lim_total := case when v_pro then 50 else 5 + v_bonus end;
  insert into public.ia_uso_v3 (user_id, dia) values (p_uid, v_hoje) on conflict (user_id, dia) do nothing;
  if p_delta < 0 then
    update public.ia_uso_v3 set mensagens = greatest(0, mensagens + case when p_tipo = 'mensagem' then p_delta else 0 end),
      geracoes = greatest(0, geracoes + case when p_tipo <> 'mensagem' then p_delta else 0 end),
      geracoes_pagina = greatest(0, geracoes_pagina + case when p_tipo = 'geracao_pagina' then p_delta else 0 end),
      geracoes_cardapio = greatest(0, geracoes_cardapio + case when p_tipo = 'geracao_cardapio' then p_delta else 0 end),
      geracoes_perfil = greatest(0, geracoes_perfil + case when p_tipo = 'geracao_perfil' then p_delta else 0 end),
      geracoes_carrossel = greatest(0, geracoes_carrossel + case when p_tipo = 'geracao_carrossel' then p_delta else 0 end),
      geracoes_motion = greatest(0, geracoes_motion + case when p_tipo = 'geracao_motion' then p_delta else 0 end)
    where user_id = p_uid and dia = v_hoje
    returning mensagens, geracoes, geracoes_pagina, geracoes_cardapio, geracoes_perfil, geracoes_carrossel, geracoes_motion
      into v_msg, v_ger, v_pagina, v_cardapio, v_perfil, v_carrossel, v_motion;
    update public.ia_uso_v3 set geracoes_lp = v_pagina + v_cardapio + v_perfil where user_id = p_uid and dia = v_hoje;
    return jsonb_build_object('permitido', true, 'pro', v_pro, 'mensagens', v_msg, 'geracoes', v_ger,
      'geracoes_lp', v_pagina + v_cardapio + v_perfil,
      'geracoes_pagina', v_pagina, 'geracoes_cardapio', v_cardapio, 'geracoes_perfil', v_perfil,
      'geracoes_carrossel', v_carrossel, 'geracoes_motion', v_motion,
      'lim_mensagens', v_lim_msg, 'lim_geracoes', v_lim_total, 'lim_geracoes_por_tipo', v_lim_tipo);
  end if;
  -- Excesso do grátis (quanto já passou de 1 em cada tipo) é calculado
  -- dentro do próprio update, na mesma linha: duas abas ao mesmo tempo não
  -- passam do bônus. Sem bônus, cada tipo para em 1. No Pro, cada tipo em 10.
  update public.ia_uso_v3 set mensagens = mensagens + case when p_tipo = 'mensagem' then 1 else 0 end,
    geracoes = geracoes + case when p_tipo <> 'mensagem' then 1 else 0 end,
    geracoes_pagina = geracoes_pagina + case when p_tipo = 'geracao_pagina' then 1 else 0 end,
    geracoes_cardapio = geracoes_cardapio + case when p_tipo = 'geracao_cardapio' then 1 else 0 end,
    geracoes_perfil = geracoes_perfil + case when p_tipo = 'geracao_perfil' then 1 else 0 end,
    geracoes_carrossel = geracoes_carrossel + case when p_tipo = 'geracao_carrossel' then 1 else 0 end,
    geracoes_motion = geracoes_motion + case when p_tipo = 'geracao_motion' then 1 else 0 end
  where user_id = p_uid and dia = v_hoje
    and case
      when p_tipo = 'mensagem' then mensagens < v_lim_msg
      when v_pro then geracoes < v_lim_total and case p_tipo
        when 'geracao_pagina' then geracoes_pagina < 10
        when 'geracao_cardapio' then geracoes_cardapio < 10
        when 'geracao_perfil' then geracoes_perfil < 10
        when 'geracao_carrossel' then geracoes_carrossel < 10
        else geracoes_motion < 10 end
      else geracoes < v_lim_total and case p_tipo
        when 'geracao_pagina' then geracoes_pagina < 1 or (greatest(geracoes_pagina - 1, 0) + greatest(geracoes_cardapio - 1, 0) + greatest(geracoes_perfil - 1, 0) + greatest(geracoes_carrossel - 1, 0) + greatest(geracoes_motion - 1, 0)) < v_bonus
        when 'geracao_cardapio' then geracoes_cardapio < 1 or (greatest(geracoes_pagina - 1, 0) + greatest(geracoes_cardapio - 1, 0) + greatest(geracoes_perfil - 1, 0) + greatest(geracoes_carrossel - 1, 0) + greatest(geracoes_motion - 1, 0)) < v_bonus
        when 'geracao_perfil' then geracoes_perfil < 1 or (greatest(geracoes_pagina - 1, 0) + greatest(geracoes_cardapio - 1, 0) + greatest(geracoes_perfil - 1, 0) + greatest(geracoes_carrossel - 1, 0) + greatest(geracoes_motion - 1, 0)) < v_bonus
        when 'geracao_carrossel' then geracoes_carrossel < 1 or (greatest(geracoes_pagina - 1, 0) + greatest(geracoes_cardapio - 1, 0) + greatest(geracoes_perfil - 1, 0) + greatest(geracoes_carrossel - 1, 0) + greatest(geracoes_motion - 1, 0)) < v_bonus
        else geracoes_motion < 1 or (greatest(geracoes_pagina - 1, 0) + greatest(geracoes_cardapio - 1, 0) + greatest(geracoes_perfil - 1, 0) + greatest(geracoes_carrossel - 1, 0) + greatest(geracoes_motion - 1, 0)) < v_bonus end
    end
  returning mensagens, geracoes, geracoes_pagina, geracoes_cardapio, geracoes_perfil, geracoes_carrossel, geracoes_motion
    into v_msg, v_ger, v_pagina, v_cardapio, v_perfil, v_carrossel, v_motion;
  if not found then
    select mensagens, geracoes, geracoes_pagina, geracoes_cardapio, geracoes_perfil, geracoes_carrossel, geracoes_motion
      into v_msg, v_ger, v_pagina, v_cardapio, v_perfil, v_carrossel, v_motion
      from public.ia_uso_v3 where user_id = p_uid and dia = v_hoje;
    insert into public.eventos_v3 (user_id, tipo, ref) values (p_uid, 'bateu_limite', 'ia:' || p_tipo);
    return jsonb_build_object('permitido', false, 'pro', v_pro, 'mensagens', v_msg, 'geracoes', v_ger,
      'geracoes_lp', v_pagina + v_cardapio + v_perfil,
      'geracoes_pagina', v_pagina, 'geracoes_cardapio', v_cardapio, 'geracoes_perfil', v_perfil,
      'geracoes_carrossel', v_carrossel, 'geracoes_motion', v_motion,
      'lim_mensagens', v_lim_msg, 'lim_geracoes', v_lim_total, 'lim_geracoes_por_tipo', v_lim_tipo);
  end if;
  update public.ia_uso_v3 set geracoes_lp = v_pagina + v_cardapio + v_perfil where user_id = p_uid and dia = v_hoje;
  return jsonb_build_object('permitido', true, 'pro', v_pro, 'mensagens', v_msg, 'geracoes', v_ger,
    'geracoes_lp', v_pagina + v_cardapio + v_perfil,
    'geracoes_pagina', v_pagina, 'geracoes_cardapio', v_cardapio, 'geracoes_perfil', v_perfil,
    'geracoes_carrossel', v_carrossel, 'geracoes_motion', v_motion,
    'lim_mensagens', v_lim_msg, 'lim_geracoes', v_lim_total, 'lim_geracoes_por_tipo', v_lim_tipo);
end $$;
revoke execute on function public.ia_consumir_v3(uuid, text, int) from public, anon, authenticated;
grant execute on function public.ia_consumir_v3(uuid, text, int) to service_role;

create or replace function public.ia_uso_hoje_v3() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_plano text; v_admin boolean; v_pro_ate timestamptz; v_pro boolean;
  v_msg int := 0; v_ger int := 0; v_pagina int := 0; v_cardapio int := 0; v_perfil int := 0;
  v_carrossel int := 0; v_motion int := 0; v_bonus int := 0;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select plano, is_admin, pro_ate into v_plano, v_admin, v_pro_ate from public.profiles where id = v_uid;
  v_pro := coalesce(v_plano = 'pro', false) or coalesce(v_admin, false) or coalesce(v_pro_ate > now(), false);
  v_bonus := case when v_pro then 0 else public.ia_bonus_v3(v_uid) end;
  select coalesce(mensagens, 0), coalesce(geracoes, 0), coalesce(geracoes_pagina, 0), coalesce(geracoes_cardapio, 0),
         coalesce(geracoes_perfil, 0), coalesce(geracoes_carrossel, 0), coalesce(geracoes_motion, 0)
    into v_msg, v_ger, v_pagina, v_cardapio, v_perfil, v_carrossel, v_motion
    from public.ia_uso_v3 where user_id = v_uid and dia = public.hoje_br();
  return jsonb_build_object('pro', v_pro, 'mensagens', coalesce(v_msg, 0), 'geracoes', coalesce(v_ger, 0),
    'geracoes_lp', coalesce(v_pagina, 0) + coalesce(v_cardapio, 0) + coalesce(v_perfil, 0),
    'geracoes_pagina', coalesce(v_pagina, 0), 'geracoes_cardapio', coalesce(v_cardapio, 0),
    'geracoes_perfil', coalesce(v_perfil, 0),
    'geracoes_carrossel', coalesce(v_carrossel, 0), 'geracoes_motion', coalesce(v_motion, 0),
    'lim_mensagens', case when v_pro then 100 else 5 end,
    'lim_geracoes', case when v_pro then 50 else 5 + v_bonus end,
    'lim_geracoes_por_tipo', case when v_pro then 10 else 1 end);
end $$;
revoke execute on function public.ia_uso_hoje_v3() from public, anon;
grant execute on function public.ia_uso_hoje_v3() to authenticated;

commit;
