-- Comunidade DRIVE v3 · Ajustes 3, Parte 1 (07/12/2026)
-- Só ADITIVO: 1 tabela nova (salvos_v3), 1 gatilho novo, linhas novas no catálogo e a troca de 1 função (concluir_v3).
-- Pode rodar de novo (if not exists / on conflict / create or replace).

-- ---------- 1.1 Premium: quem é Pro (pago ou o Pro de 24 h) conclui etapa de qualquer fase do Mapa de Engenharia ----------
-- Decisão do Pedro: "Pro abre tudo já". O Free continua abrindo a fase pelo nível. Só muda a trava da fase; o resto é igual.
create or replace function public.concluir_v3(p_tipo text, p_ref text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_cat record; v_nivel smallint; v_admin boolean; v_novo int := 0;
  v_dia jsonb; v_badges text[]; v_mapa_ok boolean := false; v_depois smallint; v_fase int;
  v_plano text; v_pro_ate timestamptz;
begin
  if v_uid is null then raise exception 'Sessão expirada. Entre de novo.'; end if;
  select * into v_cat from public.catalogo_v3 where tipo = p_tipo and ref = p_ref;
  if not found then raise exception 'Conteúdo inexistente.'; end if;
  select nivel, is_admin, plano, pro_ate into v_nivel, v_admin, v_plano, v_pro_ate from public.profiles where id = v_uid;
  if p_tipo = 'eng_etapa' and not v_admin and v_nivel < v_cat.nivel_min
     and not (v_plano = 'pro' or coalesce(v_pro_ate > now(), false)) then
    raise exception 'Esta fase ainda não abriu para o seu nível. No Pro, ela abre na hora.';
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

-- ---------- 1.4 Salvos: cada pessoa (visitante também) guarda os conteúdos que quer rever ----------
create table if not exists public.salvos_v3 (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  tipo text not null check (tipo in ('mapa', 'etapa', 'eng_etapa', 'engenharia', 'guia', 'projeto', 'ferramenta', 'renda', 'insight')),
  ref text not null check (char_length(ref) between 1 and 120),
  titulo text not null check (char_length(titulo) between 1 and 200),
  href text not null check (href ~ '^#/[A-Za-z0-9/_.?=-]{1,200}$'),  -- só rota interna do app (nada de javascript: ou link de fora)
  criado_em timestamptz not null default now(),
  primary key (user_id, tipo, ref)
);
alter table public.salvos_v3 enable row level security;
drop policy if exists "salvos v3: ler os próprios" on public.salvos_v3;
create policy "salvos v3: ler os próprios" on public.salvos_v3 for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "salvos v3: salvar os próprios" on public.salvos_v3;
create policy "salvos v3: salvar os próprios" on public.salvos_v3 for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "salvos v3: tirar os próprios" on public.salvos_v3;
create policy "salvos v3: tirar os próprios" on public.salvos_v3 for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.salvos_v3 from anon, public;
grant select, insert, delete on public.salvos_v3 to authenticated;

-- Teto contra abuso: 500 salvos por pessoa
create or replace function public.salvos_v3_teto() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.salvos_v3 where user_id = new.user_id) >= 500 then
    raise exception 'Você chegou a 500 salvos. Tire alguns para salvar outros.';
  end if;
  return new;
end $$;
drop trigger if exists salvos_v3_teto on public.salvos_v3;
create trigger salvos_v3_teto before insert on public.salvos_v3 for each row execute function public.salvos_v3_teto();

-- ---------- 1.6 Mapa "Do zero": as 5 etapas entram no catálogo (contam no saldo, no "Deu certo" e no nível) ----------
insert into public.catalogo_v3 (tipo, ref, grupo, nivel_min) values
('etapa', 'do-zero-1', 'do-zero', 1),
('etapa', 'do-zero-2', 'do-zero', 1),
('etapa', 'do-zero-3', 'do-zero', 1),
('etapa', 'do-zero-4', 'do-zero', 1),
('etapa', 'do-zero-5', 'do-zero', 1)
on conflict (tipo, ref) do nothing;
