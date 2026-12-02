"""Vista previa funcional de Content HQ para computadora e iPhone, con DATOS DE EJEMPLO (nunca datos reales).

Uso: python3 web/preview/build_preview.py SALIDA.html

- Construye la página desde web/src (build.py) y la envuelve con el mismo esqueleto que usa el Artifact (viewport del iPhone).
- Agrega demo-seed.js: si el almacenamiento local está vacío, crea contenido de ejemplo y muestra un aviso fijo.
- Fuera de claude.ai la página guarda solo en el navegador (IndexedDB) y no llega a Metricool, Shopify ni a Claude.
"""
import os
import subprocess
import sys
import tempfile

D = os.path.dirname(os.path.abspath(__file__))
SKELETON = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
            'html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}'
            'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n')

out = sys.argv[1] if len(sys.argv) > 1 else "content-hq-vista-previa.html"
with tempfile.TemporaryDirectory() as tmp:
    page = os.path.join(tmp, "page.html")
    subprocess.run([sys.executable, os.path.join(D, "..", "src", "build.py"), page], check=True, capture_output=True)
    src = open(page, encoding="utf-8").read()
seed = open(os.path.join(D, "demo-seed.js"), encoding="utf-8").read()
open(out, "w", encoding="utf-8").write(SKELETON + src + "\n<script>\n" + seed + "\n</script>\n</body></html>")
print("ok", out)
