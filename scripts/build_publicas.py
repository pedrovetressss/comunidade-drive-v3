#!/usr/bin/env python3
"""Páginas públicas: regenera sitemap.xml e robots.txt (item 57).

Uso:
  python3 scripts/build_publicas.py             # escreve sitemap.xml e robots.txt
  python3 scripts/build_publicas.py --conferir  # só confere, não escreve nada

O sitemap sai das páginas que existem no repo: a raiz, jornada/ e cada
jornada/<id>/ e jornada/<id>/<missão>/ com index.html. Prioridade: raiz 1.0,
índice e jornadas 0.9, missões 0.8. O lastmod é a data da geração (São
Paulo); com --conferir, a data é ignorada e só a lista de endereços conta.

As páginas em si (jornada/**/index.html) e os data/*.json são a fonte
versionada no repo: este script não reescreve conteúdo, só o mapa que o
Google e as IAs leem. llms.txt continua editado à mão junto dos dados.
"""
import re
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parent.parent
BASE = "https://pedrovetressss.github.io/comunidade-drive-v3"


def enderecos():
    lista = [(f"{BASE}/", "1.0")]
    if (RAIZ / "jornada/index.html").exists():
        lista.append((f"{BASE}/jornada/", "0.9"))
    jornadas = sorted(p for p in (RAIZ / "jornada").iterdir() if p.is_dir())
    for jornada in jornadas:
        if (jornada / "index.html").exists():
            lista.append((f"{BASE}/jornada/{jornada.name}/", "0.9"))
    for jornada in jornadas:
        missoes = sorted(
            (p for p in jornada.iterdir() if p.is_dir() and (p / "index.html").exists()),
            key=lambda p: (len(p.name), p.name),
        )
        for missao in missoes:
            lista.append((f"{BASE}/jornada/{jornada.name}/{missao.name}/", "0.8"))
    return lista


def sitemap(data: str) -> str:
    linhas = ['<?xml version="1.0" encoding="UTF-8"?>',
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for endereco, prioridade in enderecos():
        linhas.append(f"  <url><loc>{endereco}</loc><lastmod>{data}</lastmod>"
                      f"<priority>{prioridade}</priority></url>")
    linhas.append("</urlset>")
    return "\n".join(linhas) + "\n"


ROBOTS = f"""User-agent: *
Allow: /
Disallow: /comunidade-drive-v3/app/

Sitemap: {BASE}/sitemap.xml
"""


def main() -> int:
    conferir = "--conferir" in sys.argv
    hoje = datetime.now(ZoneInfo("America/Sao_Paulo")).strftime("%Y-%m-%d")
    esperado = {endereco for endereco, _ in enderecos()}
    atual = set(re.findall(r"<loc>([^<]+)</loc>", (RAIZ / "sitemap.xml").read_text(encoding="utf-8")))
    faltando, sobrando = sorted(esperado - atual), sorted(atual - esperado)
    if conferir:
        if faltando or sobrando:
            print(f"build_publicas --conferir: sitemap fora de sincronia; faltando={faltando} sobrando={sobrando}")
            return 1
        print(f"build_publicas --conferir: sitemap com {len(esperado)} endereços, todos com página no repo")
        return 0
    (RAIZ / "sitemap.xml").write_text(sitemap(hoje), encoding="utf-8")
    (RAIZ / "robots.txt").write_text(ROBOTS, encoding="utf-8")
    print(f"build_publicas: sitemap.xml com {len(esperado)} endereços e robots.txt escritos")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
