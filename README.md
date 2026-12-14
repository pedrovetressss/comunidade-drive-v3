# Comunidade DRIVE (v3)

Comunidade gratuita para aprender tudo sobre IA: ganhar dinheiro com ela, vender mais, criar automações, programas e apps. "Método DRIVE" é só slogan. O Pro, vendido pela Cakto, custa R$ 47,90 por mês ou R$ 297,90 por ano.
No ar: https://pedrovetressss.github.io/comunidade-drive-v3/ (repositório `pedrovetressss/comunidade-drive-v3`, publicado pelo GitHub Pages).
As regras do dono valem acima deste arquivo: `../08-revisao-v3/CORRECOES-DO-PEDRO.md`.

## Onde está cada coisa
- `index.html` e `assets/js/landing.js`: a LP.
- `app/index.html`: a comunidade, com rotas `#/...`. As telas ficam em `assets/js/telas/*.js`.
- `data/*.json`: todo texto e número que a pessoa lê. A LP e o app leem os mesmos arquivos.
- `assets/css/`: os 3 temas. `v3.css` é o comum; o que é de uma tela só fica em `css/telas/<tela>.css`, que a própria tela carrega. `assets/midia/`: capas e vídeos.
- `supabase/functions/drive-on`: a DRIVE AI. Roda no Gemini grátis (503 ou 429 é a cota, não erro do site); os prompts ficam na pasta e o deploy também envia `../lp-clone-site.md`.
  - O carrossel de toda manhã é o pg_cron chamando o drive-on: secret e Vault no topo de `schema-v3-carrossel.sql`.
  - Modularizada por domínio (base, modelos, logs, briefing, midia, chat, lp, clone, posts, carrossel, motion); `index.ts` é só entrada, roteamento e re-exports. Testes da função: `cd supabase/functions/drive-on && bun test --isolate` (o `--isolate` é obrigatório: sem ele o mock do Supabase vaza entre arquivos de teste).
- `supabase/functions/aviso-21h`: a notificação das 21h (deploy com `--no-verify-jwt`; secrets e Vault no topo de `schema-v3-aviso-21h.sql`).

## Dados
- Gerados por script, em `../08-revisao-v3/_conteudo/`:
  - `jornadas.json` (jornada → ilha → missão) e `temporadas.json`: `build_jornadas.py`, a partir de `jornadas/<id>.json` e `temporadas.json`; ele também gera `supabase/schema-v3-jornadas-catalogo.sql`;
  - `engenharia.json`: `build_engenharia.py` com `forbia_engenharia.py`; o curso está em `engenharia/e*.md`;
  - `biblioteca.json`: `build_biblioteca.py`.
  - as páginas públicas para o Google e as IAs (`jornada/`, `sitemap.xml`, `robots.txt`, `llms.txt`): `build_publicas.py`, depois do `build_jornadas.py`.
- Num JSON gerado, mude o texto na fonte do script. Senão, a próxima geração desfaz a mudança.
- Os outros JSON (guias, projetos, níveis, planos, negocios, quiz…) são editados à mão. Os geradores antigos deles estavam desatualizados e saíram.

## Ferramentas (`../08-revisao-v3/_p3/`)
- **Servidor local:** sirva esta pasta em http://127.0.0.1:4174/. Os testes usam esse endereço.
- **Testes:**
  - `crawl.py`: procura link quebrado;
  - `smoke.py`: procura erro nas telas, em 1440 e 390;
  - `ia_teste.py` e `motion_gate.py`: testam a IA.
- **Temporada do mês:** uns dias antes do fim, atualize os salvos do X e rode `temporada_proxima.py`; com o ok do Pedro, `--aprovar <jornada> --titulo "..."`.
- **Publicar banco e IA:** em `site-v3`, rode `python ../08-revisao-v3/_p3/sql.py supabase/final-aj4-cotas.sql` e depois `python ../08-revisao-v3/_p3/ia_deploy.py funcao`.
- **Publicar o site:**
  1. Rode `versao.py`, que troca o `?v=` e gera os `.min.css` (o site carrega o minificado; edite sempre o `.css` normal).
  2. Rode `chaves_busca.py`. Ele tem de dar 0.
  3. `gh auth switch -u pedrovetressss`.
  4. Faça commit e push, e espere o Pages mostrar `built`.
  5. Confira em produção abrindo a página com `?x=<aleatório>`.
- **Chaves:** ficam em `../API keys/*.txt` e `../.env`. Nunca vão para o git nem para o chat. Para testar a geração, use visitante.
