#!/usr/bin/env python3
"""Publicação do site: troca o ?v= e regenera os .min.css (item 57).

Uso:
  python3 scripts/versao.py              # versão nova = agora (São Paulo)
  python3 scripts/versao.py 202612142100 # versão escolhida
  python3 scripts/versao.py --conferir   # só confere, não escreve nada
  python3 scripts/versao.py --so-versao  # só troca versão (CSS não mudou)

O que ele faz, na ordem:
  1. Regenera cada assets/css/**/*.min.css a partir do .css ao lado
     (o site carrega o minificado; edite sempre o .css normal).
  2. Troca TODAS as versões ?v=AAAAMMDDHHMM de index.html, app/index.html,
     termos.html, privacidade.html, jornada/** e assets/js pela versão nova,
     qualquer que seja o ano ou a idade de cada uma (tokens/v3 da landing e
     das páginas públicas incluídos: versão esquecida ali é CSS velho no
     cache, e versão divergente faz o cache de JSON de um apagar o do outro
     — item 12), e também a constante VERSAO de assets/js/app.js, que o
     adiantar() usa para aquecer os módulos: constante velha aquece módulo
     que nenhuma rota pede. Versão curta de mídia (?v=3) não é tocada aqui.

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
    arquivos = [RAIZ / "index.html", RAIZ / "app/index.html",
                RAIZ / "termos.html", RAIZ / "privacidade.html"]
    arquivos += sorted((RAIZ / "jornada").rglob("*.html"))
    arquivos += sorted((RAIZ / "assets/js").rglob("*.js"))
    return [a for a in arquivos if a.exists()]


PADRAO_VERSAO = re.compile(r"\?v=(\d{12})\b")
# A constante que o adiantar() de assets/js/app.js usa nos imports aquecidos:
# ela tem que andar junto com os ?v=, senão o aquecimento baixa versão velha.
PADRAO_CONSTANTE_VERSAO = re.compile(r"(const VERSAO = ')(\d{12})(')")


def versoes_atuais() -> list[str]:
    versoes = set()
    for arquivo in arquivos_versao():
        texto = arquivo.read_text(encoding="utf-8")
        versoes.update(PADRAO_VERSAO.findall(texto))
        versoes.update(m.group(2) for m in PADRAO_CONSTANTE_VERSAO.finditer(texto))
    if not versoes:
        raise SystemExit("Nenhum ?v=AAAAMMDDHHMM encontrado nos HTML e em assets/js")
    return sorted(versoes)


def main() -> int:
    conferir = "--conferir" in sys.argv
    so_versao = "--so-versao" in sys.argv
    argumentos = [a for a in sys.argv[1:] if not a.startswith("--")]
    nova = argumentos[0] if argumentos else datetime.now(ZoneInfo("America/Sao_Paulo")).strftime("%Y%m%d%H%M")
    if not re.fullmatch(r"\d{12}", nova):
        raise SystemExit(f"Versão inválida: {nova} (esperado AAAAMMDDHHMM)")
    atuais = versoes_atuais()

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
    for arquivo in arquivos_versao():
        texto = arquivo.read_text(encoding="utf-8")
        novo_texto = PADRAO_VERSAO.sub(f"?v={nova}", texto)
        novo_texto = PADRAO_CONSTANTE_VERSAO.sub(rf"\g<1>{nova}\g<3>", novo_texto)
        # Só conta o que muda de verdade: versão já na nova fica como está.
        mudaram = sum(1 for v in PADRAO_VERSAO.findall(texto) if v != nova)
        mudaram += sum(1 for m in PADRAO_CONSTANTE_VERSAO.finditer(texto) if m.group(2) != nova)
        if mudaram:
            trocas += mudaram
            if not conferir:
                arquivo.write_text(novo_texto, encoding="utf-8")

    acao = "conferiria" if conferir else "feito"
    print(f"versao.py ({acao}): ?v={', '.join(atuais)} -> ?v={nova} em {trocas} lugares; "
          f"{len(mudancas)} .min.css {'a regenerar' if conferir else 'regenerados'}"
          + (f": {', '.join(str(m) for m in mudancas)}" if mudancas else ""))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
