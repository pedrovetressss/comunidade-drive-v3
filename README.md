# Comunidade DRIVE (v3)

Comunidade gratuita para aprender tudo sobre IA: ganhar dinheiro com ela, vender mais, criar automações, programas e apps. "Método DRIVE" é só slogan. O Pro, vendido pela Cakto, custa R$ 47,90 por mês ou R$ 297,90 por ano.
No ar: https://pedrovetressss.github.io/comunidade-drive-v3/ (repositório `pedrovetressss/comunidade-drive-v3`, publicado pelo GitHub Pages).
As regras do dono valem acima deste arquivo: `../08-revisao-v3/CORRECOES-DO-PEDRO.md`.

## Onde está cada coisa
- `index.html` e `assets/js/landing.js`: a LP.
- `app/index.html`: a comunidade, com rotas `#/...`. As telas ficam em `assets/js/telas/*.js`.
- `data/*.json`: todo texto e número que a pessoa lê. A LP e o app leem os mesmos arquivos.
- `assets/css/`: os 3 temas. `assets/midia/`: capas e vídeos.
- `supabase/functions/drive-on`: a IA DRIVE-ON.
  - Ela roda no Gemini, no nível grátis, e os prompts ficam nos `*.md` da pasta.
  - Erro 503 ou 429 é a cota do nível grátis, não erro do site.
- `supabase/functions/boas-vindas`: o e-mail de boas-vindas.

## Dados
- Gerados por script, em `../08-revisao-v3/_conteudo/`:
  - `mapas.json`: `build_mapas.py`, que usa `mapa_do_zero.py` e `forbia_mapas.py`;
  - `engenharia.json`: `build_engenharia.py` com `forbia_engenharia.py`; o curso está em `engenharia/e*.md`;
  - `biblioteca.json`: `build_biblioteca.py`.
- Num JSON gerado, mude o texto na fonte do script. Senão, a próxima geração desfaz a mudança.
- Os outros JSON (guias, projetos, níveis, planos, renda, quiz…) são editados à mão. Os geradores antigos deles estavam desatualizados e saíram.

## Ferramentas (`../08-revisao-v3/_p3/`)
- **Servidor local:** sirva esta pasta em http://127.0.0.1:4174/. Os testes usam esse endereço.
- **Testes:**
  - `crawl.py`: procura link quebrado;
  - `smoke.py`: procura erro nas telas, em 1440 e 390;
  - `ia_teste.py` e `motion_gate.py`: testam a IA.
- **Publicar a IA:**
  - `ia_deploy.py funcao` publica o drive-on e regenera o catálogo da persona;
  - `boas_vindas_deploy.py` publica o e-mail.
- **Publicar o site:**
  1. Rode `versao.py`, que troca o `?v=`.
  2. Rode `chaves_busca.py`. Ele tem de dar 0.
  3. `gh auth switch -u pedrovetressss`.
  4. Faça commit e push, e espere o Pages mostrar `built`.
  5. Confira em produção abrindo a página com `?x=<aleatório>`.
- **Chaves:** ficam em `../API keys/*.txt` e `../.env`. Nunca vão para o git nem para o chat. Para testar a geração, use visitante.
