#!/usr/bin/env python3
"""Confere a publicação inteira sem escrever nada (itens 57 e 58).

Uso: python3 scripts/conferir_publicacao.py
Sai com código 1 e nomeia o problema se algo estiver fora do lugar:
  - lista de deploy da drive-on × imports e leituras do código;
  - data/*.json válido;
  - sitemap.xml × páginas públicas no repo;
  - .gitignore cobrindo segredo (*.key, *.pem, .env).
"""
import json
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FUNCAO = RAIZ / "supabase/functions/drive-on"


def conferir_deploy() -> list[str]:
    lista = [linha.strip() for linha in (RAIZ / "scripts/deploy-drive-on.txt").read_text(encoding="utf-8").splitlines()
             if linha.strip() and not linha.strip().startswith("#")]
    alcancados, fila = set(), ["index.ts"]
    while fila:
        arquivo = fila.pop()
        if arquivo in alcancados:
            continue
        alcancados.add(arquivo)
        fonte = (FUNCAO / arquivo).read_text(encoding="utf-8")
        fila += re.findall(r"from\s+'\./([^']+)'", fonte)
        alcancados.update(re.findall(r"texto\('([^']+)'\)", fonte))
        receitas = re.search(r"RECEITAS_LP[^=]*=\s*\{([\s\S]*?)\};", fonte)
        if receitas:
            alcancados.update(re.findall(r"'([^']+\.md)'", receitas.group(1)))
    problemas = []
    if set(lista) != alcancados:
        problemas.append(f"deploy-drive-on.txt fora de sincronia: faltando={sorted(alcancados - set(lista))} "
                         f"sobrando={sorted(set(lista) - alcancados)}")
    for arquivo in lista:
        if not (FUNCAO / arquivo).exists():
            problemas.append(f"arquivo da lista de deploy não existe: {arquivo}")
    return problemas


def main() -> int:
    problemas = conferir_deploy()
    for arquivo in sorted((RAIZ / "data").glob("*.json")):
        try:
            json.loads(arquivo.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            problemas.append(f"{arquivo.name} não é JSON válido: {e}")
    resultado = subprocess.run([sys.executable, str(RAIZ / "scripts/build_publicas.py"), "--conferir"],
                               capture_output=True, text=True)
    if resultado.returncode:
        problemas.append(resultado.stdout.strip() or "sitemap fora de sincronia")
    gitignore = (RAIZ / ".gitignore").read_text(encoding="utf-8")
    for padrao in ("*.key", "*.pem", ".env"):
        if padrao not in gitignore:
            problemas.append(f".gitignore sem {padrao}")
    if problemas:
        print("conferir_publicacao: PROBLEMAS")
        for problema in problemas:
            print(f"  - {problema}")
        return 1
    print("conferir_publicacao: tudo certo (deploy, dados, sitemap e .gitignore)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
