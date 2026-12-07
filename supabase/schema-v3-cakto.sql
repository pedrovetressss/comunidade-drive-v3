-- Comunidade DRIVE v3 · liberação automática do Pro pela Cakto (Etapa 6A)
-- Só ADITIVO: cria 2 tabelas, 2 funções e 1 gatilho. Nada é apagado nem renomeado; v1 e v2 continuam iguais.
-- Quem escreve aqui é só a Edge Function `cakto-webhook` (service role). O navegador não lê nem escreve.
-- Privacidade: guarda só e-mail, evento, oferta e status. Nome, CPF, telefone e endereço do comprador NÃO são guardados.

create table if not exists public.cakto_eventos (
  id          bigserial primary key,
  pedido_id   text not null,
  evento      text not null,
  email       text,
  oferta_id   text,
  oferta_nome text,
  status      text,
  recebido_em timestamptz not null default now(),
  unique (pedido_id, evento)          -- a Cakto pode reenviar o mesmo evento: deduplica aqui
);

create table if not exists public.assinaturas_pro (
  email         text primary key,      -- sempre em minúsculas
  ativo         boolean not null,
  oferta        text,
  ultimo_evento text not null,
  pedido_id     text,
  atualizado_em timestamptz not null default now()
);

alter table public.cakto_eventos   enable row level security;
alter table public.assinaturas_pro enable row level security;
revoke all on public.cakto_eventos, public.assinaturas_pro from anon, authenticated;
revoke all on sequence public.cakto_eventos_id_seq from anon, authenticated;

-- Aplica o estado da assinatura ao perfil da conta que tem esse e-mail (se a conta já existir).
create or replace function public.aplicar_pro_por_email(p_email text)
returns integer
language plpgsql security definer set search_path = public, auth as $$
declare v_n integer;
begin
  update public.profiles p
     set plano = case when a.ativo then 'pro' else 'free' end
    from auth.users u
    join public.assinaturas_pro a on a.email = lower(u.email)
   where p.id = u.id
     and lower(u.email) = lower(p_email);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke execute on function public.aplicar_pro_por_email(text) from public, anon, authenticated;

-- Quem comprou antes de criar a conta (ou com a conta de visitante) vira Pro quando o e-mail aparece na conta.
create or replace function public.tg_pro_por_email()
returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if new.email is not null and exists (select 1 from public.assinaturas_pro where email = lower(new.email)) then
    perform public.aplicar_pro_por_email(new.email);
  end if;
  return new;
end $$;
revoke execute on function public.tg_pro_por_email() from public, anon, authenticated;

drop trigger if exists pro_por_email on auth.users;
create trigger pro_por_email after insert or update of email on auth.users
  for each row execute function public.tg_pro_por_email();
