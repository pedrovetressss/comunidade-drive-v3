-- Comunidade DRIVE v3 · temporada e prêmios (parte 3.3, lote 6; planta 1.3 prêmios). Só roda na 4.4.
-- Ordem: schema-v3-jornadas.sql → este arquivo → schema-v3-jornadas-catalogo.sql (que grava as temporadas) → final-aj3-ia.sql (o limite da IA soma o bônus).
-- Prêmios grátis da temporada: 2 missões = +1 criação por dia na IA até o fim; ilha grátis completa = 3 dias de Pro; 5 missões = 1 baú.
-- Prêmios da sequência: 3 dias = +1 criação por dia enquanto durar; 7 dias = 1 baú extra; 30 dias = 3 dias de Pro (Pedro: "quero 3 dias").

-- As tabelas temporadas_v3 e premios_v3 ficam em schema-v3-jornadas.sql (acessos_hoje_v3 lê premios_v3).

create or replace function public.temporada_atual_v3() returns public.temporadas_v3
language sql stable security definer set search_path = '' as $$
  select * from public.temporadas_v3 where public.hoje_br() between inicio and fim order by inicio desc limit 1
$$;

create or replace function public.missoes_da_jornada_v3(p_uid uuid, p_jornada text) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.progresso_v3 p join public.catalogo_v3 c on c.tipo = 'missao' and c.ref = p.ref
   where p.user_id = p_uid and p.tipo = 'missao' and c.grupo = p_jornada
$$;

-- Todas as ilhas grátis da jornada conquistadas
create or replace function public.ilhas_gratis_v3(p_uid uuid, p_jornada text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.catalogo_v3 where tipo = 'missao' and grupo = p_jornada and not pro)
     and not exists (select 1 from (select distinct ilha from public.catalogo_v3 where tipo = 'missao' and grupo = p_jornada and not pro) i
                      where not public.ilha_concluida_v3(p_uid, i.ilha))
$$;

-- Sequência ainda viva: a mesma conta do conta.js (fez missão hoje ou ontem, ou os escudos cobrem os dias perdidos)
create or replace function public.sequencia_viva_v3(p_uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select case when ultimo_dia_streak >= public.hoje_br() - 1 - coalesce(escudos, 0) then coalesce(streak, 0) else 0 end
    from public.profiles where id = p_uid
$$;

-- Criações extras por dia na IA (o grátis tem 1 por gerador): +1 com a sequência de 3 dias viva, +1 com 2 missões da temporada do mês
create or replace function public.ia_bonus_v3(p_uid uuid) returns int
language plpgsql stable security definer set search_path = '' as $$
declare v_t public.temporadas_v3;
begin
  v_t := public.temporada_atual_v3();
  return (case when coalesce(public.sequencia_viva_v3(p_uid), 0) >= 3 then 1 else 0 end)
       + (case when v_t.id is not null and public.missoes_da_jornada_v3(p_uid, v_t.jornada) >= 2 then 1 else 0 end);
end $$;

revoke execute on function public.temporada_atual_v3() from public, anon;
revoke execute on function public.missoes_da_jornada_v3(uuid, text) from public, anon, authenticated;
revoke execute on function public.ilhas_gratis_v3(uuid, text) from public, anon, authenticated;
revoke execute on function public.sequencia_viva_v3(uuid) from public, anon, authenticated;
revoke execute on function public.ia_bonus_v3(uuid) from public, anon, authenticated;

-- Resgatar um prêmio: o servidor confere se a pessoa ganhou, se ainda vale e se não resgatou antes.
-- Baú: p_escolha = 'tipo:ref' de uma opção de baú (temporada: da jornada da temporada; 7 dias: de qualquer jornada).
-- Pro: 3 dias a partir do resgate (ou somados ao Pro de presente que já está correndo).
create or replace function public.resgatar_premio_v3(p_premio text, p_escolha text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_p record; v_t public.temporadas_v3; v_tipo text := split_part(p_premio, ':', 1);
  v_motivo text := substr(p_premio, length(split_part(p_premio, ':', 1)) + 2); v_ate timestamptz; v_jornada text;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select * into v_p from public.profiles where id = v_uid;
  if v_p.visitante or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'Crie sua conta grátis para resgatar o prêmio.'; end if;
  if exists (select 1 from public.premios_v3 where user_id = v_uid and premio = p_premio) then raise exception 'Este prêmio já foi resgatado.'; end if;
  if v_motivo like 'temporada:%' then
    select * into v_t from public.temporadas_v3 where id = substr(v_motivo, 11);
    if v_t.id is null then raise exception 'Temporada inexistente.'; end if;
    if public.hoje_br() not between v_t.inicio and v_t.fim then raise exception 'Esta temporada já acabou.'; end if;
    v_jornada := v_t.jornada;
  end if;
  if p_premio = 'bau:dias-7' then
    if coalesce(v_p.melhor_streak, 0) < 7 then raise exception 'Este baú abre com 7 dias seguidos.'; end if;
  elsif p_premio = 'pro:dias-30' then
    if coalesce(v_p.melhor_streak, 0) < 30 then raise exception 'Os 3 dias de Pro saem com 30 dias seguidos.'; end if;
  elsif v_tipo = 'bau' and v_jornada is not null then
    if public.missoes_da_jornada_v3(v_uid, v_jornada) < 5 then raise exception 'Este baú abre com 5 missões da temporada.'; end if;
  elsif v_tipo = 'pro' and v_jornada is not null then
    if not public.ilhas_gratis_v3(v_uid, v_jornada) then raise exception 'Os 3 dias de Pro saem quando você conquistar a ilha grátis da temporada.'; end if;
  else
    raise exception 'Prêmio inexistente.';
  end if;
  if v_tipo = 'bau' then
    if v_p.plano = 'pro' or v_p.is_admin then raise exception 'No Pro tudo já está aberto.'; end if;
    if p_escolha is null or not exists (select 1 from public.bau_opcoes_v3 where tipo || ':' || ref = p_escolha
                                         and (v_jornada is null or jornada = v_jornada)) then
      raise exception 'Esse conteúdo não está neste baú.';
    end if;
    insert into public.premios_v3 (user_id, premio, escolha) values (v_uid, p_premio, p_escolha);
    insert into public.liberados_v3 (user_id, tipo, ref, por_ilha)
      values (v_uid, split_part(p_escolha, ':', 1), split_part(p_escolha, ':', 2), p_premio) on conflict do nothing;
    return jsonb_build_object('liberado', p_escolha);
  end if;
  if v_p.plano = 'pro' or v_p.is_admin then raise exception 'Seu Pro já está ligado.'; end if;
  v_ate := greatest(coalesce(v_p.pro_ate, now()), now()) + interval '3 days';
  insert into public.premios_v3 (user_id, premio) values (v_uid, p_premio);
  perform set_config('drive.interno', '1', true);
  update public.profiles set pro_ate = v_ate where id = v_uid;
  perform set_config('drive.interno', '', true);
  return jsonb_build_object('pro_ate', v_ate);
end $$;
revoke execute on function public.resgatar_premio_v3(text, text) from public, anon;
grant execute on function public.resgatar_premio_v3(text, text) to authenticated;
