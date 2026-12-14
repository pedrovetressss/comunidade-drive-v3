# Comunidade DRIVE (v3)

Comunidade gratuita para aprender tudo sobre IA: ganhar dinheiro com ela, vender mais, criar automações, programas e apps. "Método DRIVE" é só slogan. O Pro, vendido pela Cakto, custa R$ 47,90 por mês ou R$ 297,90 por ano.
No ar: https://pedrovetressss.github.io/comunidade-drive-v3/ (repositório `pedrovetressss/comunidade-drive-v3`, publicado pelo GitHub Pages).
As regras do dono valem acima deste arquivo: `../08-revisao-v3/CORRECOES-DO-PEDRO.md`.

## Onde está cada coisa
- `index.html` e `assets/js/landing.js`: a LP.
- `app/index.html`: a comunidade, com rotas `#/...`. As telas ficam em `assets/js/telas/*.js`.
- `data/*.json`: todo texto e número que a pessoa lê. A LP e o app leem os mesmos arquivos.
- `assets/css/`: os 3 temas. `v3.css` é o comum; o que é de uma tela só fica em `css/telas/<tela>.css`, que a própria tela carrega. `assets/midia/`: capas e vídeos.
- `supabase/functions/drive-on`: a DRIVE AI. Roda no Gemini grátis (503 ou 429 é a cota, não erro do site); os prompts ficam na pasta e o deploy envia os arquivos de `scripts/deploy-drive-on.txt`.
  - O carrossel de toda manhã é o pg_cron chamando o drive-on: secret e Vault no topo de `schema-v3-carrossel.sql`.
  - Modularizada por domínio (base, modelos, logs, briefing, midia, chat, lp, clone, posts, carrossel, motion); `index.ts` é só entrada, roteamento e re-exports. Os formatos premium da LP moram um por arquivo (`formato-<estilo>.ts`, gerados por `gerar-formatos-lp.mjs` a partir da pasta de julgamento fora do repo) e só o estilo escolhido é carregado; `formatos-lp.ts` é o registro leve com os hashes conferidos em teste.
- `supabase/functions/aviso-21h`: a notificação das 21h (deploy com `--no-verify-jwt`; secrets e Vault no topo de `schema-v3-aviso-21h.sql`).

## Dados
- `data/*.json` e as páginas públicas (`jornada/**/index.html`, `llms.txt`) são a fonte versionada neste repo. Publicar continua exigindo o que não mora aqui: acesso ao GitHub Pages e os secrets do Supabase.
- `data/resumo-landing.json` é o resumo leve que a landing lê (gerado dos outros JSON por `scripts/build_resumo_landing.py`); editou dado que aparece na landing, rode o gerador — a conferência de publicação falha se o resumo ficar velho.
- `sitemap.xml` e `robots.txt` são gerados por `scripts/build_publicas.py` a partir das páginas que existem no repo.
- Os geradores antigos de conteúdo (jornadas, engenharia, biblioteca) moravam fora do repo e não vieram para cá: texto de dado se edita no próprio JSON, com a conferência de `scripts/conferir_publicacao.py` depois.

## Ferramentas e publicação (`scripts/`)
- **Servidor local:** sirva esta pasta em http://127.0.0.1:4174/. Os testes usam esse endereço.
- **Testes (tudo de uma vez):** `bash scripts/testar.sh` — frente (`bun test testes/`), função (`cd supabase/functions/drive-on && bun test --isolate`; o `--isolate` é obrigatório, sem ele o mock do Supabase vaza entre arquivos), pacote F (`node scripts/teste_pacote_f.mjs`) e publicação (`python3 scripts/conferir_publicacao.py`: lista de deploy × imports/leituras, JSON dos dados, sitemap × páginas, resumo da landing × fontes, versão única, `.gitignore` de segredo). Para rodar a cada PR no GitHub Actions, falta criar `.github/workflows/testes.yml` (o login atual não tem o escopo `workflow` para criá-lo por push): um workflow em `pull_request` e em push na `main`, com `actions/checkout@v4`, `oven-sh/setup-bun@v2` e o passo `bash scripts/testar.sh` — sem segredo, porque IA e Supabase são mocados nos testes.
- **Publicar o site:**
  1. `python3 scripts/build_publicas.py` (sitemap e robots a partir das páginas do repo) e `python3 scripts/build_resumo_landing.py` (resumo leve da landing a partir dos dados).
  2. `python3 scripts/versao.py`, que troca o `?v=` da landing, do app, dos módulos e das páginas públicas (termos, privacidade, `jornada/**`) e regenera os `.min.css` (o site carrega o minificado; edite sempre o `.css` normal). Se o CSS não mudou: `python3 scripts/versao.py --so-versao`.
  3. `bash scripts/testar.sh`, tudo verde.
  4. `gh auth switch -u pedrovetressss`, commit e push, e espere o Pages mostrar `built`.
  5. Confira em produção abrindo a página com `?x=<aleatório>`.
- **Publicar a função drive-on:** envie exatamente os arquivos de `scripts/deploy-drive-on.txt` (a lista é conferida contra os imports e as leituras do código pelo teste e pelo `conferir_publicacao.py`); segredos ficam nos secrets do Supabase, nunca no repo nem no chat.
