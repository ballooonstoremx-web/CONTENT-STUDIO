"""Versión para programar en Metricool (basada en engine/reels/publicacion/subir_media.py, que no se modifica):
agrega --sha256 (compara antes de subir y al descargar de vuelta) y reutiliza un archivo ya subido solo si su huella coincide.

Sube un video o imagen aprobado al bucket privado content-hq-media de Supabase y
devuelve un enlace temporal de lectura que Metricool puede descargar sin autenticación.

Requisitos (una sola vez, ver PUBLICACION.md):
  - Función Edge "content-hq-media" desplegada en el proyecto de Supabase.
  - Clave dedicada CONTENT_HQ_KEY guardada como secreto de esa función y como
    "Network secret" del entorno de Claude (host <ref>.supabase.co, encabezado x-content-hq-key).
    El proxy del entorno agrega ese encabezado: este script nunca ve ni guarda la clave.

Uso:
  python3 engine/metricool/subir_archivo.py ARCHIVO.jpg --ruta programar/2026-12-05/<pieza>/<foto>.jpg --sha256 HUELLA [--horas 24]
Imprime un JSON con readUrl (enlace temporal) y la ruta en el bucket.
"""
import argparse
import hashlib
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
    ap.add_argument("--sha256", default="", help="huella esperada: se descarga de vuelta y se compara")
    a = ap.parse_args()
    ctype = mimetypes.guess_type(a.archivo)[0] or "application/octet-stream"
    with open(a.archivo, "rb") as fh:
        data = fh.read()
    if a.sha256 and hashlib.sha256(data).hexdigest() != a.sha256:
        sys.exit("El archivo local no coincide con la huella aprobada: no se sube.")
    reused = False
    try:
        up = call("upload", a.ruta)
        req = urllib.request.Request(abs_url(up["signedUrl"]), data=data, method="PUT",
                                     headers={"Content-Type": ctype, "x-upsert": "false"})
        with urllib.request.urlopen(req, timeout=300) as r:
            r.read()
    except urllib.error.HTTPError as e:
        # Ya existe en esa ruta (reintento): no se sobrescribe; se reutiliza solo si su huella coincide (abajo).
        if e.code not in (400, 409) or not a.sha256:
            raise
        reused = True
    rd = call("read", a.ruta, expiresIn=int(a.horas * 3600))
    url = abs_url(rd["signedUrl"])
    if a.sha256:
        with urllib.request.urlopen(url, timeout=300) as r:
            back = hashlib.sha256(r.read()).hexdigest()
        if back != a.sha256:
            sys.exit("El archivo en Supabase no coincide con la huella aprobada: no se usa.")
    out = {"ruta": a.ruta, "readUrl": url, "expiraEnSegundos": rd["expiresIn"], "bytes": len(data), "reutilizado": reused, "verificado": bool(a.sha256)}
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except urllib.error.HTTPError as e:
        sys.exit(f"Error {e.code}: {e.read().decode()[:300]}")
