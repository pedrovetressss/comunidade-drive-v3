#!/usr/bin/env python3
"""Resumo leve da landing (item 29): data/resumo-landing.json.

Uso:
  python3 scripts/build_resumo_landing.py             # escreve o resumo
  python3 scripts/build_resumo_landing.py --conferir  # só confere, não escreve

A landing montava os resumos baixando ~779 KB de JSON (jornadas, projetos,
negócios, níveis, casos, planos e a Biblioteca inteira só para somar as
estrelas). Agora ela lê só este arquivo leve, gerado dos mesmos dados que o
app lê: número e texto são os das fontes, sem cópia digitada à mão. Quem
editar data/*.json roda este script depois; scripts/conferir_publicacao.py
falha se o resumo ficar fora de sincronia com as fontes.
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DADOS = RAIZ / "data"

# As jornadas que a seção "Uma jornada para cada objetivo" não repete (já
# estão nos cards de geração ou só em Negócios com IA) — mesma lista que a
# landing usava ao filtrar jornadas.json.
FORA_DA_SECAO = ["jarvis", "pagina-de-vendas", "carrosseis", "video-e-motion", "grupo-de-ofertas"]


def carregar(nome: str):
    return json.loads((DADOS / f"{nome}.json").read_text(encoding="utf-8"))


def resumo() -> dict:
    jornadas = carregar("jornadas")["jornadas"]
    projetos = carregar("projetos")["itens"]
    negocios = carregar("negocios")["modelos"]
    niveis = carregar("niveis")["niveis"]
    casos = carregar("casos")["casos"]
    biblioteca = carregar("biblioteca")["itens"]
    curso = next(x for x in jornadas if x.get("curso"))
    temporadas = carregar("temporadas")
    carrosseis = next(x for x in jornadas if x["id"] == "carrosseis")
    video = next(x for x in jornadas if x["id"] == "video-e-motion")
    # Projetos da vitrine: com vídeo primeiro, depois os com mídia, até 6 —
    # a mesma seleção que a landing fazia sobre projetos.json.
    com_video = [x for x in projetos if any(m.get("tipo") == "video" for m in x["midia"])]
    vitrine = (com_video + [x for x in projetos if x not in com_video and x["midia"]])[:6]
    # Season da LP: as temporadas com a jornada, as ilhas e os prêmios reais
    # (temporadas.json + jornadas.json). A landing escolhe a vigente pela
    # data, como o app (telas/temporada.js); regra e prêmio não mudam aqui.
    def season(t, n):
        j = next(x for x in jornadas if x["id"] == t["jornada"])
        metodo = t.get("metodo") or {}
        premio_metodo = next(x for x in temporadas["premios"]["pro"] if x["id"] == "metodo")
        return {
            "n": n, "titulo": t["titulo"], "inicio": t["inicio"], "fim": t["fim"],
            "jornada": {
                "id": j["id"], "titulo": j["titulo"], "subtitulo": j["subtitulo"], "capa": j["capa"],
                "missoes": sum(len(i["missoes"]) for i in j["ilhas"]),
                "ilhas": [
                    {"titulo": i["titulo"], "capa": i.get("capa"), "pro": bool(i.get("pro")),
                     "missoes": len(i["missoes"]),
                     "inicio": i["missoes"][0].get("numero", 1) if i.get("missoes") else 1}
                    for i in j["ilhas"]
                ],
            },
            "premios": temporadas["premios"]["gratis"],
            "metodo": {"titulo": metodo.get("titulo") or premio_metodo["titulo"],
                       "linha": metodo.get("linha") or premio_metodo["texto"]},
        }
    sequencia = [(j, i) for j in jornadas for i in j["ilhas"]]
    amostra = [sequencia[0], sequencia[len(sequencia) // 2], sequencia[-1]]
    capas = [i.get("capa") for _, i in amostra]
    capas[-1] = sequencia[-2][1].get("capa")
    return {
        "ilhas_amostra": [
            {"n": sequencia.index((j, i)) + 1, "total": len(sequencia),
             "jornada_id": j["id"], "jornada_titulo": j["titulo"],
             "titulo": i["titulo"], "capa": capas[k], "pro": bool(i.get("pro")),
             "inicio": i["missoes"][0].get("numero", 1) if i.get("missoes") else 1}
            for k, (j, i) in enumerate(amostra)
        ],
        "estrelas_total": sum(x.get("estrelas") or 0 for x in biblioteca),
        "geradores": {
            "carrosseis": {"titulo": carrosseis["titulo"]},
            "video": {"capa": video.get("capa")},
        },
        "jornadas": [
            {
                "id": x["id"],
                "titulo": x["titulo"],
                "subtitulo": x["subtitulo"],
                "capa": x["capa"],
                "missoes": sum(len(ilha["missoes"]) for ilha in x["ilhas"]),
                # Sem as ilhas das outras jornadas: na LP, ilha só aparece
                # dentro da Season vigente (campo "seasons"); aqui ninguém
                # consome, e o resumo fica leve.
            }
            for x in jornadas if not x.get("curso") and x["id"] not in FORA_DA_SECAO
        ],
        "seasons": [season(t, n + 1) for n, t in enumerate(
            sorted(temporadas["temporadas"], key=lambda x: x["inicio"]))],
        "curso": {
            "titulo": curso["titulo"],
            "subtitulo": curso["subtitulo"],
            "linha": curso["linha"],
            "capa": curso["capa"],
            "ilhas": [{"titulo": i["titulo"], "pro": bool(i.get("pro"))} for i in curso["ilhas"]],
        },
        "projetos_como_usar": carregar("projetos").get("como_usar", ""),
        "projetos": [
            {
                "slug": x["slug"],
                "titulo": x["titulo"],
                "linha": x["linha"],
                "ganho": x.get("ganho", ""),
                "capa": x.get("capa"),
                "capa_640": x.get("capa_640"),
                "video": next(
                    ({"src": m["src"], "poster": m.get("poster"), "legenda": m.get("legenda")}
                     for m in x["midia"] if m.get("tipo") == "video"),
                    None,
                ),
            }
            for x in vitrine
        ],
        "negocios": [
            {"id": x["id"], "nome": x["nome"], "linha": x["linha"], "capa": x["capa"]}
            for x in sorted(negocios, key=lambda m: m["ordem"])[:4]
        ],
        "niveis": [
            {"n": x["n"], "nome": x["nome"], "frase": x["frase"], "capa": x["capa"]}
            for x in niveis
        ],
        "casos": [
            {"titulo": c.get("titulo") or "", "resultado": c.get("resultado") or ""}
            for c in casos
        ],
        "planos": carregar("planos"),
    }


def texto_resumo() -> str:
    return json.dumps(resumo(), ensure_ascii=False, indent=1) + "\n"


def main() -> int:
    destino = DADOS / "resumo-landing.json"
    esperado = texto_resumo()
    if "--conferir" in sys.argv:
        atual = destino.read_text(encoding="utf-8") if destino.exists() else ""
        if atual != esperado:
            print("build_resumo_landing --conferir: resumo fora de sincronia "
                  "(rode python3 scripts/build_resumo_landing.py)")
            return 1
        print(f"build_resumo_landing --conferir: resumo com {len(esperado.encode())} bytes, igual às fontes")
        return 0
    destino.write_text(esperado, encoding="utf-8")
    print(f"build_resumo_landing: data/resumo-landing.json com {len(esperado.encode())} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
