#!/usr/bin/env python3
"""Confere a publicação inteira sem escrever nada (itens 57 e 58).

Uso: python3 scripts/conferir_publicacao.py
Sai com código 1 e nomeia o problema se algo estiver fora do lugar:
  - lista de deploy da drive-on × imports e leituras do código;
  - data/*.json válido;
  - sitemap.xml × páginas públicas no repo;
  - .gitignore cobrindo segredo (*.key, *.pem, .env, secrets.json, segredo, token);
  - uma versão ?v=AAAAMMDDHHMM só na landing, no app, nos módulos e nas
    páginas públicas (termos, privacidade, jornada/**), com a constante
    VERSAO de assets/js/app.js na mesma versão (divergência é CSS/JS velho
    servido do cache, e o cache de um apaga o do outro — item 12);
  - resumo leve da landing igual às fontes (item 29).
"""
import json
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FUNCAO = RAIZ / "supabase/functions/drive-on"
sys.path.insert(0, str(Path(__file__).resolve().parent))
from versao import PADRAO_CONSTANTE_VERSAO, PADRAO_VERSAO, arquivos_versao  # noqa: E402


def conferir_versoes() -> list[str]:
    por_versao: dict[str, list[str]] = {}
    for arquivo in arquivos_versao():
        texto = arquivo.read_text(encoding="utf-8")
        for versao in PADRAO_VERSAO.findall(texto):
            por_versao.setdefault(versao, []).append(str(arquivo.relative_to(RAIZ)))
        # A constante VERSAO (assets/js/app.js) entra na mesma conferência:
        # ela decide a versão dos módulos que o adiantar() aquece.
        for constante in PADRAO_CONSTANTE_VERSAO.finditer(texto):
            por_versao.setdefault(constante.group(2), []).append(
                f"constante VERSAO de {arquivo.relative_to(RAIZ)}")
    if len(por_versao) <= 1:
        return []
    detalhe = "; ".join(f"versão {v} em {sorted(set(a))}" for v, a in sorted(por_versao.items()))
    return [f"versões divergentes na landing/app/módulos: {detalhe} "
            f"(rode python3 scripts/versao.py --so-versao)"]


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
        # Import dinâmico por estilo (formatos da LP, item 65) também entra
        # na lista de deploy: sem ele, o estilo escolhido quebra no ar.
        fila += re.findall(r"import\('\./([^']+)'\)", fonte)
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
    problemas = conferir_deploy() + conferir_versoes()
    for arquivo in sorted((RAIZ / "data").glob("*.json")):
        try:
            json.loads(arquivo.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            problemas.append(f"{arquivo.name} não é JSON válido: {e}")
    resultado = subprocess.run([sys.executable, str(RAIZ / "scripts/build_publicas.py"), "--conferir"],
                               capture_output=True, text=True)
    if resultado.returncode:
        problemas.append(resultado.stdout.strip() or "sitemap fora de sincronia")
    resumo = subprocess.run([sys.executable, str(RAIZ / "scripts/build_resumo_landing.py"), "--conferir"],
                            capture_output=True, text=True)
    if resumo.returncode:
        problemas.append(resumo.stdout.strip() or "resumo da landing fora de sincronia")
    gitignore = (RAIZ / ".gitignore").read_text(encoding="utf-8")
    for padrao in ("*.key", "*.pem", ".env", "secrets.json", "*segredo*", "*token*.txt", "*token*.json"):
        if padrao not in gitignore:
            problemas.append(f".gitignore sem {padrao}")
    if problemas:
        print("conferir_publicacao: PROBLEMAS")
        for problema in problemas:
            print(f"  - {problema}")
        return 1
    print("conferir_publicacao: tudo certo (deploy, dados, sitemap, resumo da landing, .gitignore e versão única)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
