-- Comunidade DRIVE v3 · O nível sobe por etapas concluídas (não mais por entregas)
-- Pedido do Pedro (07/12/2026): opções 1, 2 e 5 da gamificação.
--   1. O nível sobe concluindo etapas (dos mapas e do Mapa de Engenharia de IA): 4 / 7 / 12 / 20 etapas.
--      Com essa conta, quem segue só o curso de Engenharia nunca trava: terminar as fases abertas sempre abre as próximas
--      (fase 1 = 4 → Praticante; + fases 2 e 3 = 7 → Profissional; + fases 4 e 5 = 12 → Especialista; Referência pede 20).
--   2. Concluir a última etapa de uma fase devolve qual fase fechou, para a tela comemorar.
--   O registro de entrega saiu do site (Pedro: "excluir registrar no portfólio"); a tabela e a função antigas ficam no banco, sem uso.
-- O nível nunca desce: vale o maior entre as etapas, o quiz, a migração da v2 e o nível que a pessoa já tem.
-- Só cria ou troca funções; nenhuma tabela ou dado é apagado.

create or replace function public.nivel_por_etapas(p_uid uuid) returns smallint
language sql stable security definer set search_path = '' as $$
  select case when n >= 20 then 5 when n >= 12 then 4 when n >= 7 then 3 when n >= 4 then 2 else 1 end::smallint
  from (select count(*) as n from public.progresso_v3 where user_id = p_uid and tipo in ('etapa', 'eng_etapa')) t
$$;

create or replace function public.atualizar_nivel_v3(p_uid uuid) returns smallint
language plpgsql security definer set search_path = '' as $$
declare v_n smallint; v_quiz smallint; v_v2 text; v_atual smallint;
begin
  select nivel_quiz, nivel_ia, nivel into v_quiz, v_v2, v_atual from public.profiles where id = p_uid;
  v_n := greatest(public.nivel_por_etapas(p_uid), coalesce(v_quiz, 1), coalesce(v_atual, 1),
                  case when v_v2 in ('Pleno', 'Avançado') then 2 else 1 end);
  perform set_config('drive.interno', '1', true);
  update public.profiles set nivel = v_n where id = p_uid and nivel is distinct from v_n;
  perform set_config('drive.interno', '', true);
  return v_n;
end $$;

create or replace function public.concluir_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_cat record; v_nivel smallint; v_admin boolean; v_novo int := 0;
  v_dia jsonb; v_badges text[]; v_mapa_ok boolean := false; v_depois smallint; v_fase int;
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
  v_depois := public.atualizar_nivel_v3(v_uid);
  v_dia := public.registrar_dia_v3(v_uid);
  v_badges := public.conceder_badges_v3(v_uid);
  if p_tipo = 'etapa' then v_mapa_ok := public.mapa_concluido_v3(v_uid, v_cat.grupo); end if;
  if p_tipo = 'eng_etapa' and v_novo > 0 and public.fase_concluida_v3(v_uid, v_cat.grupo) then v_fase := v_cat.grupo::int; end if;
  return jsonb_build_object('novo', v_novo > 0, 'dia', v_dia, 'badges', to_jsonb(v_badges), 'mapa_concluido', v_mapa_ok,
                            'nivel_antes', v_nivel, 'nivel', v_depois, 'subiu', v_depois > v_nivel, 'fase_concluida', v_fase);
end $$;

-- ---------- Medalhas (antes "badges") da gamificação por etapas ----------
-- Saem as de entrega e de ajuda (não há mais entrega). Entram: níveis 2 a 5 e cada fase do curso de Engenharia.
-- As etapas passam a contar os mapas e o curso, como o nível.
create or replace function public.badge_v3_ok(p_uid uuid, p_badge text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v_etapas int; v_nivel smallint;
begin
  select count(*) into v_etapas from public.progresso_v3 where user_id = p_uid and tipo in ('etapa', 'eng_etapa');
  select nivel into v_nivel from public.profiles where id = p_uid;
  case p_badge
    when 'primeira-etapa' then return v_etapas >= 1;
    when 'dez-etapas' then return v_etapas >= 10;
    when 'trinta-etapas' then return v_etapas >= 30;
    when 'nivel-praticante' then return v_nivel >= 2;
    when 'nivel-profissional' then return v_nivel >= 3;
    when 'nivel-especialista' then return v_nivel >= 4;
    when 'nivel-referencia' then return v_nivel >= 5;
    when 'engenharia-completa' then
      return public.fase_concluida_v3(p_uid, '1') and public.fase_concluida_v3(p_uid, '2') and public.fase_concluida_v3(p_uid, '3')
         and public.fase_concluida_v3(p_uid, '4') and public.fase_concluida_v3(p_uid, '5') and public.fase_concluida_v3(p_uid, '6');
    else
      if p_badge ~ '^engenharia-fase-[1-7]$' then return public.fase_concluida_v3(p_uid, substr(p_badge, 17)); end if;
      if p_badge like 'mapa-%' then return public.mapa_concluido_v3(p_uid, substr(p_badge, 6)); end if;
      return null;  -- não é medalha da v3
  end case;
end $$;

create or replace function public.conceder_badges_v3(p_uid uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_lista text[] := array['nivel-praticante','nivel-profissional','nivel-especialista','nivel-referencia',
    'primeira-etapa','dez-etapas','trinta-etapas','mapa-comece-aqui','mapa-vender-mais','mapa-atendimento-automatico',
    'mapa-conteudo-que-traz-cliente','mapa-primeiro-dinheiro','mapa-seu-software',
    'engenharia-fase-1','engenharia-fase-2','engenharia-fase-3','engenharia-fase-4','engenharia-fase-5','engenharia-fase-6','engenharia-fase-7',
    'engenharia-completa','semana-em-chamas','mes-de-ferro'];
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

-- ---------- Ranking: quem mais concluiu etapas (mapas + curso), na semana ou desde o começo ----------
create or replace function public.ranking_v3(p_periodo text default 'total', p_aba text default 'etapas') returns jsonb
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
           count(*) as n, p.melhor_streak
      from public.profiles p join public.progresso_v3 g on g.user_id = p.id and g.tipo in ('etapa', 'eng_etapa')
     where not p.visitante and not p.is_admin and (p_periodo <> 'semana' or g.feito_em >= v_inicio)
     group by p.id, p.nome, p.melhor_streak
  ), ordenado as (
    select b.*, rank() over (order by n desc, melhor_streak desc) as posicao from base b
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

revoke execute on function public.nivel_por_etapas(uuid) from public, anon, authenticated;

-- Recalcula o nível de quem já tem etapas (só sobe; ninguém desce) e dá as medalhas que cada um já merece
select public.atualizar_nivel_v3(id) from public.profiles;
select public.conceder_badges_v3(id) from public.profiles;
