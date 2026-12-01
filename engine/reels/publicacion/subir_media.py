"""Sube un video o imagen aprobado al bucket privado content-hq-media de Supabase y
devuelve un enlace temporal de lectura que Metricool puede descargar sin autenticación.

Requisitos (una sola vez, ver PUBLICACION.md):
  - Función Edge "content-hq-media" desplegada en el proyecto de Supabase.
  - Clave dedicada CONTENT_HQ_KEY guardada como secreto de esa función y como
    "Network secret" del entorno de Claude (host <ref>.supabase.co, encabezado x-content-hq-key).
    El proxy del entorno agrega ese encabezado: este script nunca ve ni guarda la clave.

Uso:
  python3 subir_media.py ARCHIVO.mp4 --ruta reels/2026-11-30/a2.mp4 [--horas 2]
Imprime un JSON con readUrl (enlace temporal) y la ruta en el bucket.
"""
import argparse
import json
import mimetypes
import os
import sys
import urllib.request

REF = os.environ.get("SUPABASE_PROJECT_REF", "zxceaoiujexosmmjtzrt")
FUNC = f"https://{REF}.supabase.co/functions/v1/content-hq-media"


def call(action, path, **extra):
    body = json.dumps({"action": action, "path": path, **extra}).encode()
    req = urllib.request.Request(FUNC, data=body, method="POST", headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


def abs_url(u):
    return u if u.startswith("http") else f"https://{REF}.supabase.co/storage/v1{u}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("archivo")
    ap.add_argument("--ruta", required=True, help="ruta dentro del bucket, ej. reels/2026-11-30/a2.mp4")
    ap.add_argument("--horas", type=float, default=2.0)
    a = ap.parse_args()
    ctype = mimetypes.guess_type(a.archivo)[0] or "application/octet-stream"
    up = call("upload", a.ruta)
    with open(a.archivo, "rb") as fh:
        data = fh.read()
    req = urllib.request.Request(abs_url(up["signedUrl"]), data=data, method="PUT",
                                 headers={"Content-Type": ctype, "x-upsert": "false"})
    with urllib.request.urlopen(req, timeout=300) as r:
        r.read()
    rd = call("read", a.ruta, expiresIn=int(a.horas * 3600))
    out = {"ruta": a.ruta, "readUrl": abs_url(rd["signedUrl"]), "expiraEnSegundos": rd["expiresIn"], "bytes": len(data)}
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except urllib.error.HTTPError as e:
        sys.exit(f"Error {e.code}: {e.read().decode()[:300]}")
