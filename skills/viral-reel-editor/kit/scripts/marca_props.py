"""Genera los inputProps de marca para Remotion a partir de la fuente única de marca.

Uso: python3 marca_props.py <balloon-store|joy-lab> <salida.json>
No copia ni inventa datos: Balloon Store lee brand/profile.json. Joy Lab necesita
su propio perfil confirmado por la dueña (brand/joy-lab/profile.json); si no existe, se detiene.
"""
import json
import pathlib
import sys

REPO = pathlib.Path(__file__).resolve().parents[4]
PERFILES = {"balloon-store": REPO / "brand/profile.json", "joy-lab": REPO / "brand/joy-lab/profile.json"}


def main(marca: str, salida: str) -> None:
    ruta = PERFILES.get(marca)
    if ruta is None:
        sys.exit(f"Marca desconocida: {marca}. Opciones: {', '.join(PERFILES)}")
    if not ruta.exists():
        sys.exit(f"No hay perfil confirmado para {marca} ({ruta.relative_to(REPO)}). "
                 "Pide a la dueña colores, logo y handle; no los inventes.")
    p = json.loads(ruta.read_text())
    props = {"marca": {"nombre": p["name"], "colores": p.get("colors", {})}}
    pathlib.Path(salida).write_text(json.dumps(props, ensure_ascii=False, indent=1))
    print(f"props de {p['name']}: {', '.join(props['marca']['colores'])}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
