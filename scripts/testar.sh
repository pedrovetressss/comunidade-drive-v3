#!/usr/bin/env bash
# Rede de testes inteira (item 61): um comando só, o mesmo que o CI roda
# a cada PR (.github/workflows/testes.yml). Sem rede de verdade e sem
# segredo: a IA e o Supabase são mocados nos testes.
#
# Uso: bash scripts/testar.sh
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== frente (testes/) =="
bun test testes/

echo "== função drive-on (roteador, chat, posts, motion, clone, LP) =="
# --isolate é obrigatório: sem ele o mock do Supabase vaza entre arquivos.
(cd supabase/functions/drive-on && bun test --isolate)

echo "== pacote F (endereços, modal, service worker) =="
node scripts/teste_pacote_f.mjs

echo "== publicação (deploy, dados, sitemap, resumo, versão única) =="
python3 scripts/conferir_publicacao.py

echo "testar.sh: tudo verde"
