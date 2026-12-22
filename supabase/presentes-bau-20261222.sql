-- Presentes do bau (Pedro, 22/12): negocio Google/IAs e projeto Garimpo
-- entram nas opcoes do bau comum, primeiros. Resto igual.
create or replace function public.bau_opcoes_lista_v3(p_classe text, p_marco text)
returns table (tipo text, ref text, titulo text, de text, ordem int)
language sql stable security definer set search_path = '' as $$
  select t.tipo, t.ref, t.titulo, t.de, t.ordem from (values
    -- comum: presentes da gamificacao primeiro (Pedro, 22/12)
    ('comum', null, 'negocio', 'google-maps-e-ias', 'Seu negócio achado no Google e nas respostas das IAs', 'Presente · Negócios com IA', -1),
    ('comum', null, 'projeto', 'garimpo', 'Ache negócios sem site no Google', 'Presente · Projetos prontos', 0),
    ('comum', null, 'ilha', 'jarvis-3', 'JARVIS com memória', 'Crie seu JARVIS', 1),
    ('comum', null, 'ilha', 'pagina-de-vendas-2', 'Página montada', 'Monte sua página de vendas', 2),
    ('comum', null, 'ilha', 'openbot-2', 'Bots que você controla', 'Monte sua equipe de IA', 3),
    ('comum', null, 'ilha', 'video-e-motion-2', 'Mascote 3D no Blender', 'Crie vídeos e animações com Claude', 4),
    ('comum', null, 'ilha', 'anuncios-com-ia-2', '5 anúncios estáticos', 'Crie e analise seus anúncios com IA', 5),
    ('comum', null, 'ilha', 'claude-do-zero-3', 'Claude Code no seu computador', 'Aprenda a usar o Claude, do zero ao avançado', 6),
    ('comum', null, 'guia', 'nota-fiscal-automatica', 'Emita nota fiscal sozinho a cada venda', 'Guias', 7),
    ('comum', null, 'guia', 'seguranca-do-app', 'Deixe seu app seguro antes de publicar', 'Guias', 8),
    -- especial comeco/meio: importantes, sem Engenharia
    ('especial', 'comeco', 'ilha', 'pagina-de-vendas-3', 'Página que vende no celular', 'Monte sua página de vendas', 1),
    ('especial', 'comeco', 'ilha', 'carrosseis-2', 'Toda manhã, você só aprova', 'Carrosséis automáticos com IA', 2),
    ('especial', 'comeco', 'ilha', 'openbot-3', 'Equipe no automático', 'Monte sua equipe de IA', 3),
    ('especial', 'comeco', 'ilha', 'video-e-motion-3', 'Vídeo gravado editado pela IA', 'Crie vídeos e animações com Claude', 4),
    ('especial', 'comeco', 'ilha', 'venda-sites-locais-2', 'Feche e entregue', 'Venda sites para negócios locais', 5),
    ('especial', 'comeco', 'ilha', 'venda-sites-locais-3', 'Cliente no topo do Maps', 'Venda sites para negócios locais', 6),
    ('especial', 'comeco', 'ilha', 'atendimento-whatsapp-2', 'Do contato à venda', 'IA para atender seus clientes', 7),
    ('especial', 'comeco', 'ilha', 'anuncios-com-ia-3', 'Vídeo UGC com IA', 'Crie e analise seus anúncios com IA', 8),
    ('especial', 'comeco', 'ilha', 'grupo-de-ofertas-2', 'Grupo enchendo', 'Monte um grupo de ofertas que roda sozinho', 9),
    ('especial', 'comeco', 'ilha', 'crie-seu-app-2', 'App nas lojas', 'Crie seu app de celular', 10),
    ('especial', 'comeco', 'ilha', 'claude-do-zero-4', 'Criar com o Claude', 'Aprenda a usar o Claude, do zero ao avançado', 11),
    ('especial', 'meio', 'ilha', 'pagina-de-vendas-3', 'Página que vende no celular', 'Monte sua página de vendas', 1),
    ('especial', 'meio', 'ilha', 'carrosseis-2', 'Toda manhã, você só aprova', 'Carrosséis automáticos com IA', 2),
    ('especial', 'meio', 'ilha', 'openbot-3', 'Equipe no automático', 'Monte sua equipe de IA', 3),
    ('especial', 'meio', 'ilha', 'video-e-motion-3', 'Vídeo gravado editado pela IA', 'Crie vídeos e animações com Claude', 4),
    ('especial', 'meio', 'ilha', 'venda-sites-locais-2', 'Feche e entregue', 'Venda sites para negócios locais', 5),
    ('especial', 'meio', 'ilha', 'venda-sites-locais-3', 'Cliente no topo do Maps', 'Venda sites para negócios locais', 6),
    ('especial', 'meio', 'ilha', 'atendimento-whatsapp-2', 'Do contato à venda', 'IA para atender seus clientes', 7),
    ('especial', 'meio', 'ilha', 'anuncios-com-ia-3', 'Vídeo UGC com IA', 'Crie e analise seus anúncios com IA', 8),
    ('especial', 'meio', 'ilha', 'grupo-de-ofertas-2', 'Grupo enchendo', 'Monte um grupo de ofertas que roda sozinho', 9),
    ('especial', 'meio', 'ilha', 'crie-seu-app-2', 'App nas lojas', 'Crie seu app de celular', 10),
    ('especial', 'meio', 'ilha', 'claude-do-zero-4', 'Criar com o Claude', 'Aprenda a usar o Claude, do zero ao avançado', 11),
    -- especial fim: importantes + o curso de Engenharia inteiro
    ('especial', 'fim', 'ilha', 'pagina-de-vendas-3', 'Página que vende no celular', 'Monte sua página de vendas', 1),
    ('especial', 'fim', 'ilha', 'carrosseis-2', 'Toda manhã, você só aprova', 'Carrosséis automáticos com IA', 2),
    ('especial', 'fim', 'ilha', 'openbot-3', 'Equipe no automático', 'Monte sua equipe de IA', 3),
    ('especial', 'fim', 'ilha', 'video-e-motion-3', 'Vídeo gravado editado pela IA', 'Crie vídeos e animações com Claude', 4),
    ('especial', 'fim', 'ilha', 'venda-sites-locais-2', 'Feche e entregue', 'Venda sites para negócios locais', 5),
    ('especial', 'fim', 'ilha', 'venda-sites-locais-3', 'Cliente no topo do Maps', 'Venda sites para negócios locais', 6),
    ('especial', 'fim', 'ilha', 'atendimento-whatsapp-2', 'Do contato à venda', 'IA para atender seus clientes', 7),
    ('especial', 'fim', 'ilha', 'anuncios-com-ia-3', 'Vídeo UGC com IA', 'Crie e analise seus anúncios com IA', 8),
    ('especial', 'fim', 'ilha', 'grupo-de-ofertas-2', 'Grupo enchendo', 'Monte um grupo de ofertas que roda sozinho', 9),
    ('especial', 'fim', 'ilha', 'crie-seu-app-2', 'App nas lojas', 'Crie seu app de celular', 10),
    ('especial', 'fim', 'ilha', 'claude-do-zero-4', 'Criar com o Claude', 'Aprenda a usar o Claude, do zero ao avançado', 11),
    ('especial', 'fim', 'curso', 'engenharia-de-ia', 'Engenharia de IA completa (ilhas 2 a 7)', 'Vire engenheiro de IA', 12)
  ) as t(classe, marco, tipo, ref, titulo, de, ordem)
  where t.classe = p_classe and (p_classe = 'comum' or t.marco = p_marco)
$$;
revoke execute on function public.bau_opcoes_lista_v3(text, text) from public, anon, authenticated;
