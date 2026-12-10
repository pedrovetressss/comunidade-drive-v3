-- Comunidade DRIVE v3 · Ajustes 3 · Parte 3: IA DRIVE-ON (só aditivo).
-- O chat e os 2 geradores rodam na Edge Function `drive-on`, que é a única que grava aqui (service_role).
-- O navegador só lê o próprio histórico e o próprio uso do dia (RLS). O limite é conferido no servidor (ia_consumir_v3).

-- ---------- 1. Histórico do chat: cada pessoa lê (e apaga) só o seu ----------
create table if not exists public.chat_v3 (
  id        bigserial primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  papel     text not null check (papel in ('user', 'model')),
  texto     text not null check (char_length(texto) between 1 and 20000),
  modelo    text check (modelo is null or char_length(modelo) <= 60),
  criado_em timestamptz not null default now()
);
create index if not exists chat_v3_user_criado on public.chat_v3 (user_id, criado_em desc);
alter table public.chat_v3 enable row level security;
revoke all on public.chat_v3 from anon, authenticated, public;
grant select, delete on public.chat_v3 to authenticated;
drop policy if exists "chat v3: ler o próprio" on public.chat_v3;
create policy "chat v3: ler o próprio" on public.chat_v3 for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "chat v3: apagar o próprio" on public.chat_v3;
create policy "chat v3: apagar o próprio" on public.chat_v3 for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------- 2. Uso por dia (mensagens e gerações), no dia de Brasília ----------
create table if not exists public.ia_uso_v3 (
  user_id    uuid not null references auth.users (id) on delete cascade,
  dia        date not null default public.hoje_br(),
  mensagens  int not null default 0 check (mensagens >= 0),
  geracoes   int not null default 0 check (geracoes >= 0),
  geracoes_lp int not null default 0 check (geracoes_lp >= 0),
  geracoes_carrossel int not null default 0 check (geracoes_carrossel >= 0),
  geracoes_motion int not null default 0 check (geracoes_motion >= 0),
  primary key (user_id, dia)
);
alter table public.ia_uso_v3 enable row level security;
revoke all on public.ia_uso_v3 from anon, authenticated, public;
grant select on public.ia_uso_v3 to authenticated;
drop policy if exists "ia uso v3: ler o próprio" on public.ia_uso_v3;
create policy "ia uso v3: ler o próprio" on public.ia_uso_v3 for select to authenticated using ((select auth.uid()) = user_id);

-- ---------- 3. Registro de cada chamada (custo, modelo, fallback). Ninguém lê pelo navegador ----------
create table if not exists public.ia_chamadas_v3 (
  id          bigserial primary key,
  user_id     uuid references auth.users (id) on delete set null,
  tipo        text not null check (tipo in ('chat', 'lp', 'posts')),
  modelo      text,
  tentativas  jsonb not null default '[]'::jsonb,
  tokens_in   int, tokens_out int, tokens_cache int,
  custo_usd   numeric(10, 6),
  imagens     int,
  ms          int,
  ok          boolean not null,
  criado_em   timestamptz not null default now()
);
create index if not exists ia_chamadas_v3_tipo_criado on public.ia_chamadas_v3 (tipo, criado_em);
alter table public.ia_chamadas_v3 enable row level security;
revoke all on public.ia_chamadas_v3 from anon, authenticated, public;

-- ---------- 4. Limite do dia (Free: 5 mensagens e 1 geração de cada tipo, mais bônus; Pro: 100 mensagens e 10 gerações totais) ----------
-- O bônus (ia_bonus_v3) mora em schema-v3-temporada.sql, que roda antes deste arquivo.
-- p_tipo: 'mensagem', 'geracao_lp', 'geracao_carrossel' ou 'geracao_motion'. 'geracao' fica compatível com versões antigas.
-- Só a Edge Function (service_role) chama. A conta é atômica: duas abas ao mesmo tempo não passam do limite.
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
     where user_id = p_uid and dia = v_hoje returning mensagens, geracoes, geracoes_lp, geracoes_carrossel, geracoes_motion into v_msg, v_ger, v_lp, v_carrossel, v_motion;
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
    -- o limite alimenta os sinais (final-sinais.sql conta 'bateu_limite' em eventos_v3)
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

-- O app mostra o aviso de limite: quanto a pessoa já usou hoje e o teto do plano dela (só lê, não gasta)
create or replace function public.ia_uso_hoje_v3() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_plano text; v_admin boolean; v_pro_ate timestamptz; v_pro boolean;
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

-- ---------- 5. Medição (rodar com sql.py): custo médio por tipo ----------
-- select tipo, count(*) chamadas, round(avg(custo_usd), 5) custo_medio_usd, round(avg(ms)) ms_medio,
--        count(*) filter (where jsonb_array_length(tentativas) > 1) com_fallback
-- from public.ia_chamadas_v3 where ok group by tipo order by tipo;

-- A conversa só dura enquanto a pessoa está na tela da DRIVE AI (o app apaga ao abrir e ao sair).
-- Faxina diária para quem fechou a aba e não voltou: apaga o que tem mais de 1 dia.
select cron.unschedule('chat-faxina') where exists (select 1 from cron.job where jobname = 'chat-faxina');
select cron.schedule('chat-faxina', '30 6 * * *', $$delete from public.chat_v3 where criado_em < now() - interval '1 day'$$);
