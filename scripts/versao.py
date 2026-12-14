#!/usr/bin/env python3
"""Publicação do site: troca o ?v= e regenera os .min.css (item 57).

Uso:
  python3 scripts/versao.py              # versão nova = agora (São Paulo)
  python3 scripts/versao.py 202612142100 # versão escolhida
  python3 scripts/versao.py --conferir   # só confere, não escreve nada
  python3 scripts/versao.py --so-versao  # só troca o ?v= (CSS não mudou)

O que ele faz, na ordem:
  1. Regenera cada assets/css/**/*.min.css a partir do .css ao lado
     (o site carrega o minificado; edite sempre o .css normal).
  2. Troca a versão atual do app/landing (?v=AAAAMMDDHHMM mais recente em
     index.html, app/index.html e assets/js) pela versão nova, em todos os
     arquivos que usam essa versão. Versões antigas de páginas públicas não
     são tocadas aqui.

Minificação conservadora: tira comentários e espaços repetidos e os espaços
ao redor de { } ; — nunca mexe dentro de texto entre aspas nem de url(),
para não quebrar calc(), content nem fonte.
"""
import re
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parent.parent


def minificar(css: str) -> str:
    partes = re.split(r"('(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\"|url\([^)]*\))", css)
    saida = []
    for parte in partes:
        if parte.startswith(("'", '"', "url(")):
            saida.append(parte)
            continue
        parte = re.sub(r"/\*.*?\*/", "", parte, flags=re.S)
        parte = re.sub(r"\s+", " ", parte)
        parte = re.sub(r"\s*([{};])\s*", r"\1", parte)
        parte = parte.replace(";}", "}")
        saida.append(parte)
    return "".join(saida).strip() + "\n"


def arquivos_versao():
    arquivos = [RAIZ / "index.html", RAIZ / "app/index.html"]
    arquivos += sorted((RAIZ / "assets/js").rglob("*.js"))
    return [a for a in arquivos if a.exists()]


def versao_atual() -> str:
    versoes = []
    for arquivo in arquivos_versao():
        versoes += re.findall(r"\?v=(2026\d{8})", arquivo.read_text(encoding="utf-8"))
    if not versoes:
        raise SystemExit("Nenhum ?v= encontrado em index.html, app/index.html e assets/js")
    return max(versoes)


def main() -> int:
    conferir = "--conferir" in sys.argv
    so_versao = "--so-versao" in sys.argv
    argumentos = [a for a in sys.argv[1:] if not a.startswith("--")]
    nova = argumentos[0] if argumentos else datetime.now(ZoneInfo("America/Sao_Paulo")).strftime("%Y%m%d%H%M")
    if not re.fullmatch(r"\d{12}", nova):
        raise SystemExit(f"Versão inválida: {nova} (esperado AAAAMMDDHHMM)")
    atual = versao_atual()

    mudancas = []
    for css in ([] if so_versao else sorted((RAIZ / "assets/css").rglob("*.css"))):
        if css.name.endswith(".min.css"):
            continue
        destino = css.with_name(css.name.replace(".css", ".min.css"))
        novo = minificar(css.read_text(encoding="utf-8"))
        if not destino.exists() or destino.read_text(encoding="utf-8") != novo:
            mudancas.append(destino.relative_to(RAIZ))
            if not conferir:
                destino.write_text(novo, encoding="utf-8")

    trocas = 0
    if nova != atual:
        for arquivo in arquivos_versao():
            texto = arquivo.read_text(encoding="utf-8")
            if f"?v={atual}" in texto:
                trocas += texto.count(f"?v={atual}")
                if not conferir:
                    arquivo.write_text(texto.replace(f"?v={atual}", f"?v={nova}"), encoding="utf-8")

    acao = "conferiria" if conferir else "feito"
    print(f"versao.py ({acao}): ?v={atual} -> ?v={nova} em {trocas} lugares; "
          f"{len(mudancas)} .min.css {'a regenerar' if conferir else 'regenerados'}"
          + (f": {', '.join(str(m) for m in mudancas)}" if mudancas else ""))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
