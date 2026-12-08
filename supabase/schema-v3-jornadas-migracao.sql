-- Comunidade DRIVE v3 · Migração do progresso para missões (parte 2.0). Roda uma vez, depois de schema-v3-jornadas.sql e do catálogo.
-- Cada etapa feita vira a missão equivalente (migracao_etapas_v3); sem equivalente, vira 'missao_antiga', que conta para o nível.
insert into public.progresso_v3 (user_id, tipo, ref, feito_em)
select p.user_id, case when m.ref_novo is null then 'missao_antiga' else 'missao' end, coalesce(m.ref_novo, p.ref), p.feito_em
  from public.progresso_v3 p left join public.migracao_etapas_v3 m on m.ref_antigo = p.ref
 where p.tipo = 'etapa'
on conflict do nothing;

do $$ begin
  perform set_config('drive.interno', '1', true);
  update public.profiles set trilha_recomendada = case trilha_recomendada
    when 'comece-aqui' then 'jarvis' when 'do-zero' then 'claude-do-zero' when 'vender-mais' then 'pagina-de-vendas'
    when 'atendimento-automatico' then 'atendimento-whatsapp' when 'conteudo-que-traz-cliente' then 'carrosseis'
    when 'primeiro-dinheiro' then 'venda-sites-locais' when 'seu-software' then 'crie-seu-app' end
   where trilha_recomendada in ('comece-aqui', 'do-zero', 'vender-mais', 'atendimento-automatico', 'conteudo-que-traz-cliente',
                                'primeiro-dinheiro', 'seu-software');
  perform set_config('drive.interno', '', true);
end $$;

update public.salvos_v3 s set tipo = 'missao', ref = m.ref_novo, href = '#/jornada/' || c.grupo
  from public.migracao_etapas_v3 m join public.catalogo_v3 c on c.tipo = 'missao' and c.ref = m.ref_novo
 where s.tipo = 'etapa' and s.ref = m.ref_antigo;

-- Negócios com IA (parte 2.1): o salvo antigo de "Renda com IA" passa para o nome e a rota novos
update public.salvos_v3 set tipo = 'negocio', href = regexp_replace(href, '^#/renda', '#/negocios') where tipo = 'renda';

-- Nomes internos (parte 3.3): o salvo de mapa ou do curso vira jornada; links antigos apontam para #/jornada; o quiz guarda 'jornada'
update public.salvos_v3 s set tipo = 'jornada', ref = case when s.tipo = 'engenharia' then 'engenharia-de-ia' else s.ref end
 where s.tipo in ('mapa', 'engenharia')
   and not exists (select 1 from public.salvos_v3 x where x.user_id = s.user_id and x.tipo = 'jornada'
                    and x.ref = case when s.tipo = 'engenharia' then 'engenharia-de-ia' else s.ref end);
delete from public.salvos_v3 where tipo in ('mapa', 'engenharia', 'etapa');
update public.salvos_v3 set href = regexp_replace(regexp_replace(href, '^#/mapas', '#/jornada'), '^#/engenharia(/.*)?$', '#/jornada/engenharia-de-ia')
 where href ~ '^#/(mapas|engenharia)';
alter table public.salvos_v3 drop constraint if exists salvos_v3_tipo_check;
alter table public.salvos_v3 add constraint salvos_v3_tipo_check
  check (tipo in ('jornada', 'missao', 'guia', 'projeto', 'ferramenta', 'negocio', 'insight'));
delete from public.catalogo_v3 where tipo in ('etapa', 'eng_etapa');
alter table public.catalogo_v3 drop constraint if exists catalogo_v3_tipo_check;
alter table public.catalogo_v3 add constraint catalogo_v3_tipo_check check (tipo in ('guia', 'projeto', 'missao'));
drop function if exists public.fase_concluida_v3(uuid, text);
do $$ begin
  perform set_config('drive.interno', '1', true);
  update public.profiles set quiz_v3 = (quiz_v3 - 'mapa') || jsonb_build_object('jornada', quiz_v3 -> 'mapa') where quiz_v3 ? 'mapa';
  perform set_config('drive.interno', '', true);
end $$;

-- Recalcula (só sobe) e dá as medalhas que cada um já merece
select public.atualizar_nivel_v3(id) from public.profiles;
select public.conceder_badges_v3(id) from public.profiles;

-- Medalhas (parte 3.3): as 3 que têm equivalente trocam de nome; as outras novas saem pela conta de cada um (ilhas, missões, dias)
update public.badges b set badge = d.novo from (values ('dez-etapas', 'missoes-10'), ('semana-em-chamas', 'dias-7'), ('mes-de-ferro', 'dias-30')) d(velho, novo)
 where b.badge = d.velho and not exists (select 1 from public.badges x where x.user_id = b.user_id and x.badge = d.novo);
select count(*) as medalhas_novas from public.profiles p, lateral unnest(public.conceder_badges_v3(p.id)) x;

-- E-mail só para recuperação de senha (Pedro): sai o e-mail de boas-vindas ao criar conta
drop trigger if exists boas_vindas_ao_criar_conta on auth.users;
drop function if exists public.tg_boas_vindas();
