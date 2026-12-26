#!/usr/bin/env python3
"""Actualiza el último episodio de cada programa, por separado.

- INTEGILENTES: data/integilentes.json (y data/ultimo-episodio.json, que usa la web actual).
- Programa nuevo: data/programa-2.json. Su nombre, playlist y logo son secretos hasta el
  estreno, así que no están en este archivo: vienen del secreto PROGRAMA_2 de GitHub Actions.
  Mientras la playlist no tenga un video público, no se escribe nada.

La clave procede del secreto YOUTUBE_API_KEY de GitHub Actions.
"""
import base64
import datetime
import json
import os
import pathlib
import re
import sys
import urllib.parse
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parents[1]
INTEGILENTES = "PLZHzpYioa_lBN-dB_L0hJIlLtkgaJY1Vt"
CANAL = "@RecontraPavos"


def pedir(url):
    pedido = urllib.request.Request(url, headers={"User-Agent": "RecontraPavosSiteUpdater/1.0"})
    with urllib.request.urlopen(pedido, timeout=25) as respuesta:
        return json.load(respuesta)


def api(recurso, clave, **params):
    return pedir(f"https://www.googleapis.com/youtube/v3/{recurso}?" + urllib.parse.urlencode({**params, "key": clave}))


def ya_salio(video, clave):
    """Falso si es un estreno o directo programado que todavía no empieza."""
    datos = api("videos", clave, part="snippet,status", id=video["id"]).get("items", [])
    return bool(datos) and datos[0]["status"]["privacyStatus"] == "public" \
        and datos[0]["snippet"].get("liveBroadcastContent") in ("none", "live")


def ultimo(playlist, clave, canal=None):
    """Devuelve el video público más reciente de la playlist, o None si no hay.

    Con canal, solo cuentan los videos subidos por ese canal.
    """
    videos, token = [], ""
    for _ in range(30):
        params = {"part": "snippet,contentDetails,status", "playlistId": playlist, "maxResults": 50}
        if token:
            params["pageToken"] = token
        datos = api("playlistItems", clave, **params)
        for item in datos.get("items", []):
            sn, contenido = item.get("snippet", {}), item.get("contentDetails", {})
            video = contenido.get("videoId") or sn.get("resourceId", {}).get("videoId", "")
            titulo, fecha = sn.get("title", ""), contenido.get("videoPublishedAt")
            # Un video oculto o privado no cuenta: así no se adelanta el estreno.
            if item.get("status", {}).get("privacyStatus", "public") != "public":
                continue
            if canal and sn.get("videoOwnerChannelId") != canal:
                continue
            if not fecha or len(video) != 11 or titulo in ("Private video", "Deleted video"):
                continue
            try:
                cuando = datetime.datetime.fromisoformat(fecha.replace("Z", "+00:00"))
            except ValueError:
                continue
            videos.append((cuando, {"id": video, "title": titulo, "published": fecha}))
        token = datos.get("nextPageToken", "")
        if not token:
            break
    else:
        raise RuntimeError("La playlist excede el máximo de páginas permitido")
    videos.sort(key=lambda v: v[0], reverse=True)
    return next((v for _, v in videos[:20] if ya_salio(v, clave)), None)


def guardar(nombre, datos):
    ruta = RAIZ / "data" / nombre
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def integilentes(clave):
    video = ultimo(INTEGILENTES, clave)
    if not video:
        raise RuntimeError("No se encontró un episodio público; se conserva el anterior")
    guardar("integilentes.json", video)
    guardar("ultimo-episodio.json", video)
    print("INTEGILENTES:", video["id"])


def programa_nuevo(clave):
    secreto = os.environ.get("PROGRAMA_2", "").strip()
    if not secreto:
        print("Programa nuevo: falta el secreto PROGRAMA_2")
        return
    p = json.loads(secreto)
    canal = api("channels", clave, part="id", forHandle=CANAL)["items"][0]["id"]
    video = ultimo(p["playlist"], clave, canal)
    if not video:
        print("Programa nuevo: todavía sin episodio público")
        return
    logo = base64.b64decode(p["logo"], validate=True)
    if logo[:4] != b"RIFF" or logo[8:12] != b"WEBP":
        raise RuntimeError("El logo del programa nuevo no es WebP")
    (RAIZ / "img").mkdir(exist_ok=True)
    (RAIZ / "img" / "programa-2.webp").write_bytes(logo)
    guardar("programa-2.json", {
        "nombre": p["nombre"],
        "logo": "img/programa-2.webp",
        "playlist": "https://www.youtube.com/playlist?list=" + p["playlist"],
        "confirmacion": p.get("confirmacion"),
        "saludo": p.get("saludo"),
        **video,
    })
    print("Programa nuevo: estrenado")


def main():
    clave = os.environ.get("YOUTUBE_API_KEY")
    if not clave:
        raise SystemExit("Falta el secreto YOUTUBE_API_KEY")
    fallos = 0
    for tarea in (integilentes, programa_nuevo):
        try:
            tarea(clave)
        except Exception as error:  # si uno falla, el otro igual se actualiza
            fallos += 1
            detalle = re.sub(r"(key|playlistId)=[^&\s]+", r"\1=***", str(error))
            print(f"Falló {tarea.__name__}: {type(error).__name__} {detalle}", file=sys.stderr)
    if fallos == 2:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
