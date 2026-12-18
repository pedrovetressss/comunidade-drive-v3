// Pacote aprovado (backend): estrutura da migration final-aj8-pacote-aprovado.sql.
// Teste de string/estrutura — a prova de comportamento é no banco depois do deploy
// (roteiro no relatório). Rodar: bun test --isolate supabase/functions/drive-on/pacote-aj8-migration.test.ts
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const sql = readFileSync(join(import.meta.dir, '..', '..', 'final-aj8-pacote-aprovado.sql'), 'utf8');
const semComentarios = sql.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');

describe('aj8: forma da migration', () => {
  it('é única, idempotente, com begin/commit e registro', () => {
    expect(sql.trimStart().startsWith('--')).toBe(true);
    expect(sql).toContain('\nbegin;');
    expect(sql.trimEnd().endsWith('commit;')).toBe(true);
    expect(sql).toContain("insert into public.migracoes_v3 (nome) values ('final-aj8-pacote-aprovado')");
    expect(sql).not.toMatch(/drop table/i);
    expect(sql).not.toMatch(/truncate/i);
  });
  it('cria as tabelas novas sem leitura direta do conteúdo fechado/certificado/prova', () => {
    for (const t of ['provas_v3', 'creditos_bau_v3', 'premios_conquistados_v3', 'certificados_v3', 'conteudo_fechado_v3']) {
      expect(sql).toContain(`create table if not exists public.${t}`);
      expect(sql).toContain(`alter table public.${t} enable row level security`);
    }
    expect(sql).toContain('revoke all on public.conteudo_fechado_v3 from public, anon, authenticated');
    expect(sql).toContain('revoke all on public.certificados_v3 from public, anon, authenticated');
    expect(sql).toContain('unique (user_id, ref)'); // prova idempotente por pedido
    expect(sql).toContain('codigo_hash text not null unique'); // certificado só com hash
  });
});

describe('aj8: cotas do contrato', () => {
  it('anônimo 1 na vida, grátis 3+bônus, Pro 30; chat 8/100; posts 8/30', () => {
    expect(sql).toContain("v_lim_ger := case when v_pro then 30 when v_anon then 1 else 3 + v_bonus end");
    expect(sql).toContain("v_lim_msg := case when v_pro then 100 when v_anon then 0 else 8 end");
    expect(sql).toContain("v_lim_posts := case when v_pro then 30 when v_anon then 0 else 8 end");
    expect(sql).toContain('when v_anon then v_ger_vida < 1');
    expect(sql).toContain("if v_anon and p_tipo not like 'geracao%'");
  });
  it('uso devolve todos os campos do contrato', () => {
    for (const campo of ['permitido', 'pro', 'anonimo', 'mensagens', 'lim_mensagens', 'geracoes',
      'lim_geracoes', 'bonus', 'posts', 'lim_posts', 'restantes_criacoes', 'restantes_posts',
      'restantes_mensagens', 'geracoes_pagina', 'geracoes_cardapio', 'geracoes_perfil',
      'geracoes_carrossel', 'geracoes_motion']) {
      expect(sql).toContain(`'${campo}'`);
    }
  });
  it('devolução p_delta=-1 vale para posts também; bônus só grátis', () => {
    expect(sql).toContain("posts = greatest(0, posts + case when p_tipo = 'posts' then p_delta else 0 end)");
    expect(sql).toContain('case when v_pro or v_anon then 0 else public.ia_bonus_v3(p_uid) end');
  });
});

describe('aj8: baú, prova e marcos', () => {
  it('teto de 5 comuns de ilha conta baus_v3 antigo; marcos 7/25/60', () => {
    expect(sql).toContain('public.comuns_de_ilha_v3(p_uid) >= 5');
    expect(sql).toContain('from public.baus_v3 where user_id = p_uid');
    expect(sql).toContain("when 'comeco' then 7 when 'meio' then 25 else 60 end");
  });
  it('opções: comum sem Engenharia, fim com curso inteiro', () => {
    const comum = sql.slice(sql.indexOf("'comum', null"), sql.indexOf("'especial', 'comeco'"));
    expect(comum).not.toContain('engenharia');
    for (const ref of ['jarvis-3', 'pagina-de-vendas-2', 'openbot-2', 'video-e-motion-2',
      'anuncios-com-ia-2', 'claude-do-zero-3', 'nota-fiscal-automatica', 'seguranca-do-app']) {
      expect(comum).toContain(`'${ref}'`);
    }
    expect(sql).toContain("'curso', 'engenharia-de-ia'");
    for (const ilha of ['engenharia-de-ia-2', 'engenharia-de-ia-7']) expect(sql).toContain(ilha);
    // comeco/meio nunca listam ilha de Engenharia
    const comecoMeio = sql.slice(sql.indexOf("'especial', 'comeco'"), sql.indexOf("'especial', 'fim'"));
    expect(comecoMeio).not.toContain('engenharia-de-ia-');
  });
  it('assinatura antiga do abrir_bau sai; nova exige crédito e barra Pro pago/anônimo', () => {
    expect(sql).toContain('drop function if exists public.abrir_bau_v3(text, text[])');
    expect(sql).toContain('create or replace function public.abrir_bau_v3(p_classe text, p_escolha text, p_marco text default null)');
    expect(sql).toContain('if public.pro_pago_v3(v_uid) then raise exception');
    expect(sql).toContain('create or replace function public.opcoes_bau_v3(p_classe text, p_marco text default null)');
    expect(sql).toContain('create or replace function public.reivindicar_creditos_bau_v3()');
  });
  it('prova só service_role e consome prova de até 30 dias', () => {
    expect(sql).toContain('grant execute on function public.registrar_prova_geracao_v3(uuid, text, text) to service_role');
    expect(sql).toContain("criado_em > now() - interval '30 days'");
  });
});

describe('aj8: temporada, certificado, fechado, sinal e push', () => {
  it('prêmios materializam com expira fim+30 e baú vira crédito com prova; Pro empilha', () => {
    expect(sql).toContain("'bau:temporada:' || v_t.id");
    expect(sql).toContain("'pro:temporada:' || v_t.id");
    expect(sql).toContain('(v_t.fim + 31)::timestamp');
    expect(sql).toContain("jsonb_build_object('credito', 'comum'");
    expect(sql).toContain("greatest(coalesce(pro_ate, now()), now()) + interval '3 days'");
    expect(sql).not.toContain('Seu Pro já está ligado');
    expect(sql).not.toContain('No Pro tudo já está aberto.\';\n  end if;\n  if p_escolha');
  });
  it('certificado: verificação anon sem uid/email; emissão exige confirmada + Pro ativo', () => {
    expect(sql).toContain('grant execute on function public.verificar_certificado_v3(text) to anon, authenticated');
    expect(sql).toContain('if not public.conta_confirmada_v3(v_uid)');
    expect(sql).toContain('if not public.pro_ativo_v3(v_uid)');
    const verificar = sql.slice(sql.indexOf('function public.verificar_certificado_v3'),
      sql.indexOf('function public.conteudo_fechado_v3'));
    expect(verificar).not.toContain('user_id');
    expect(verificar).not.toContain('email');
  });
  it('conteúdo fechado: seed com 12 negócios e 11 projetos, sem campo de vitrine', () => {
    const seed = sql.slice(sql.indexOf('insert into public.conteudo_fechado_v3'));
    expect((seed.match(/\('negocio',/g) || []).length).toBe(12);
    expect((seed.match(/\('projeto',/g) || []).length).toBe(11);
    expect(seed).toContain('"primeiro_cliente"');
    expect(seed).toContain('"primeiro_passo"');
    expect(sql).toContain("jsonb_build_object('permitido', false, 'motivo', 'pro')");
  });
  it('sinal usa missao/missao_antiga e missoes_*/verde_missoes, mantendo a trava do verde', () => {
    expect(semComentarios).not.toContain('eng_etapa');
    expect(semComentarios).not.toContain('etapas_14');
    expect(sql).toContain('v_m.missoes_14');
    expect(sql).toContain('verde_missoes');
    expect(sql).toContain("tipo in ('missao', 'missao_antiga')");
    expect(sql).toContain('not v_conta_ok');
    expect(sql).toContain('geracoes > 0');
  });
  it('push 21h respeita ritmo 1/semana cumprido', () => {
    expect(sql).toContain("p.quiz_v3->>'p5' = 'pouco'");
    expect(sql).toContain("date_trunc('week', public.hoje_br())");
  });
  it('concluir e acessos devolvem os campos novos do contrato', () => {
    for (const campo of ['credito_bau', 'pendente_prova', 'premios_conquistados', 'creditos_bau',
      'marcos_disponiveis', 'marcos_usados', 'proximo_marco']) {
      expect(sql).toContain(`'${campo}'`);
    }
  });
});
