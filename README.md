# Comunidade DRIVE

Comunidade gratuita para aprender IA aplicada a negócio fazendo, com o Método DRIVE (Diagnóstico, Referência, Implementação, Validação e Escala).

- **16 trilhas, 51 módulos** (Básico, Pleno e Avançado). Cada módulo tem aula, passo a passo, prompt pronto e missão com entregável.
- **Diagnóstico de nível de IA** no primeiro acesso: 12 situações reais, nível Básico (Júnior), Pleno ou Avançado (Sênior), nota em 5 dimensões, trilha recomendada e 3 primeiras missões.
- **Biblioteca GitHub** com 101 itens curados (90 repositórios), **11 projetos prontos** (MIT) e **16 guias**.
- **Qualificação** Júnior / Pleno / Sênior e **diagnóstico completo de empresa** com template de 7 blocos.
- **Gamificação:** XP e badges validados no servidor, 5 etapas com os nomes do DRIVE, 27 badges com progresso, sequência de dias com escudo, missão semanal, ranking com a sua posição e certificados.
- **Missões com entregável:** a missão só conta quando o membro cola o link ou descreve o que fez.
- **Freemium:** Free com 3 aulas ou guias novos por dia, com prévia antes de gastar o acesso; Pro sem limite, com certificados e extras.

## Estrutura

```
index.html            landing pública
app/index.html        área de membros (roteador por hash: #/inicio, #/trilhas, #/modulo/…)
assets/css/           tokens.css (design system DRIVE), base.css, components.css, pages/*.css
assets/js/            app.js, router.js, auth.js, membro.js, quiz.js, gamification.js, freemium.js,
                      data-loader.js, markdown.js, ui.js, config.js e pages/*.js (telas)
assets/img/           imagens da LP do Método DRIVE (WebP) e assets/img/arte/ (artes 3D da versão 2)
data/                 trilhas.json, quiz.json, biblioteca.json, projetos.json, guias.json,
                      planos.json, gamificacao.json
content/              aulas (trilhas/*.md), guias (guias/*.md) e a matriz de qualificação
supabase/             schema.sql (tabelas, RLS, funções), schema-v2.sql (mudanças da versão 2) e seed.sql (catálogo de XP)
```

## Rodar no computador

É um site estático. Sirva a pasta com qualquer servidor local, por exemplo:

```
python -m http.server 4173
```

e abra `http://localhost:4173/`. O login usa o Supabase de produção configurado em `assets/js/config.js`.

## Supabase

O site usa só a **chave publicável** (`assets/js/config.js`). Quem pode ler e gravar o quê é decidido pelo RLS no banco. A chave secreta (`service_role` / `sb_secret_…`) **nunca** entra neste repositório.

Para montar o banco num projeto novo:
1. No SQL Editor do Supabase, rode `supabase/schema.sql`, depois `supabase/schema-v2.sql` e por fim `supabase/seed.sql`.
2. Em Authentication: ative o login por e-mail, desative a confirmação de e-mail (o e-mail grátis do Supabase manda poucas mensagens por hora), ative os logins anônimos (modo visitante), senha mínima de 8 caracteres, e coloque a URL do site em Site URL e em Redirect URLs.
3. Troque `SUPABASE_URL` e `SUPABASE_CHAVE_PUBLICAVEL` em `assets/js/config.js`.

O que o banco garante:
- Cada membro só lê os próprios dados (RLS em todas as tabelas).
- O XP vem do catálogo (`catalogo`), não do navegador: cada aula, missão, guia e trilha vale XP uma única vez.
- O limite diário é contado no servidor (`registrar_acesso`), no fuso de Brasília.
- O membro não consegue mudar o próprio XP, ganhar badge que não conquistou nem virar Pro sozinho.
- A sequência conta o dia com uma aula, um guia ou uma missão; o escudo (1 a cada 7 dias, no máximo 2) cobre dias perdidos.
- O ranking devolve só nome de exibição, nível e XP; visitantes ficam fora. `minha_posicao` diz ao membro a posição dele e quanto falta para passar o próximo.

### Liberar o Pro para um membro

No SQL Editor:

```
update public.profiles set plano = 'pro'
where id = (select id from auth.users where email = 'email-do-membro@exemplo.com');
```

Para voltar ao Free, troque `'pro'` por `'free'`.

### Recuperação de senha em volume

"Esqueci a senha" usa o e-mail embutido do Supabase, que tem limite baixo de envios por hora. Para volume real, configure um SMTP próprio (por exemplo, Resend no plano grátis) em Authentication → SMTP Settings.

## Editar preços e textos

- Preços, itens dos planos e o WhatsApp de suporte: `data/planos.json`. O botão de compra abre o WhatsApp oficial com a mensagem pronta (plano escolhido e e-mail do cadastro); a equipe confirma o pagamento e libera o Pro pelo SQL acima.
- Badges, níveis de XP, missões semanais e regra de certificado: `data/gamificacao.json`.
- Aulas: `content/trilhas/*.md` (fonte), publicadas em `data/trilhas.json`. O script `06-conteudo/scripts/build_site.py` com `SITE_DIR=site-v2` regenera os dados e os blocos `<!--GERADO-->` da landing desta versão.

## Créditos

Veja `CREDITOS.md`.
