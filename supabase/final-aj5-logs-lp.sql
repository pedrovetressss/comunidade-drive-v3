-- Comunidade DRIVE v3 · Ajustes 5 · Logs da geração de LP (só aditivo, só logging).
-- O que cria: 3 colunas novas em ia_chamadas_v3 (estilo, fotos_por, progresso_id),
-- 1 coluna nova em ia_progresso_v3 (erro) e a tabela ia_prompt_resposta_v3
-- (prompt e resposta de cada geração de LP, 1 linha por chamada).
-- Por que: instrumentação da geração de LP — F1 (estilo usado), F3 (origem das
-- fotos: embedding ou relevância), F4 (ligar chamada ao progresso da tela),
-- F5 (erro visível no progresso), F6/F8 (prompt e resposta guardados para
-- depurar o que a IA recebeu e devolveu). Nada muda no comportamento: nenhum
-- prompt, modelo, temperatura, validador, molde, receita, paleta ou clone é
-- alterado por esta migration.
-- Acesso: só service_role lê/escreve (a Edge Function `drive-on`). RLS ligado,
-- sem nenhuma policy, e revoke all para anon, authenticated e public.
-- NENHUM SEGREDO nos logs: sem chave de API, sem token, sem senha.

-- ---------- 1. ia_chamadas_v3: estilo, origem das fotos e ligação com o progresso ----------
alter table public.ia_chamadas_v3 add column if not exists estilo text;
alter table public.ia_chamadas_v3 add column if not exists fotos_por text check (fotos_por in ('embedding', 'relevancia'));
alter table public.ia_chamadas_v3 add column if not exists progresso_id uuid;
create index if not exists ia_chamadas_v3_progresso on public.ia_chamadas_v3 (progresso_id);

-- ---------- 2. ia_progresso_v3: erro da geração, para a tela mostrar o que falhou ----------
alter table public.ia_progresso_v3 add column if not exists erro text;

-- ---------- 3. ia_prompt_resposta_v3: prompt e resposta de cada geração de LP ----------
-- 1 linha por chamada (chamada_id único). prompt_texto e resposta_texto guardam o
-- conteúdo completo para depuração; os hashes e os contadores de caracteres
-- permitem conferir sem ler o texto inteiro.
create table if not exists public.ia_prompt_resposta_v3 (
  id                   bigserial primary key,
  chamada_id           bigint not null unique references ia_chamadas_v3 (id) on delete cascade,
  user_id              uuid,
  progresso_id         uuid,
  estilo               text,
  prompt_hash          text not null,
  prompt_sistema_chars int not null,
  prompt_usuario_chars int not null,
  prompt_texto         text,
  resposta_hash        text,
  resposta_chars       int default 0,
  resposta_texto       text,
  modelo               text,
  criado_em            timestamptz not null default now()
);
create unique index if not exists ia_prompt_resposta_chamada on public.ia_prompt_resposta_v3 (chamada_id);
create index if not exists ia_prompt_resposta_progresso on public.ia_prompt_resposta_v3 (progresso_id);
alter table public.ia_prompt_resposta_v3 enable row level security;
revoke all on public.ia_prompt_resposta_v3 from anon, authenticated, public;
