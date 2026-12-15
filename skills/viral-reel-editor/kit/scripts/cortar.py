"""Corta tomas de los clips originales según un plan JSON y las deja listas para Remotion.

Uso: python3 cortar.py <plan.json> <carpeta_salida> [origen]   (salida: normalmente <public>/clips;
     origen reemplaza "origen" del plan; "fuentes" admite comodines como */IMG_1486.MOV)

Plan:
{"bpm": 128, "origen": "/ruta/a/los/clips", "fuentes": {"1486": "IMG_1486.MOV"},
 "color": "eq=contrast=1.06:brightness=0.012:gamma=1.02",       (opcional; nunca toca saturación ni tono)
 "clips": [{"id": "b0", "fuente": "1486", "t": 6.0, "velocidad": 2.5, "beats": 1}, ...]}
Cada toma dura `beats` (o `dur` en segundos) YA acelerada; `velocidad` > 1 = speed ramp.
La rotación del iPhone se aplica sola; el encuadre se llena a 1080×1920 sin deformar.
"""
import glob
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

COLOR = "eq=contrast=1.06:brightness=0.012:gamma=1.02"  # V1-V3: luz y contraste, sin cambiar el color de los globos


def cortar(c: dict, plan: dict, salida: str) -> str:
    b = 60 / plan["bpm"]
    dur = c["dur"] if "dur" in c else c["beats"] * b
    sp = c.get("velocidad", 1)
    patron = os.path.join(plan.get("origen", ""), plan["fuentes"][c["fuente"]])
    hallados = sorted(glob.glob(patron))  # admite comodines: las subidas llegan en carpetas con nombre aleatorio
    if not hallados:
        raise SystemExit(f"No encuentro la fuente {c['fuente']}: {patron}")
    fuente = hallados[0]
    n = round(dur * 30) + 2
    vf = (f"setpts=(PTS-STARTPTS)/{sp},fps=30,scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,"
          f"crop=1080:1920,{plan.get('color', COLOR)},unsharp=5:5:0.35,format=yuv420p")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(c["t"]), "-t", str(dur * sp + 0.6), "-i", fuente, "-an",
                    "-vf", vf, "-frames:v", str(n), "-c:v", "libx264", "-preset", "medium", "-crf", "14",
                    "-g", "1" if dur < 1 else "15", os.path.join(salida, f"{c['id']}.mp4")], check=True)
    return c["id"]


def main(ruta_plan: str, salida: str, origen: str | None = None) -> None:
    plan = json.load(open(ruta_plan))
    if origen:
        plan["origen"] = origen
    os.makedirs(salida, exist_ok=True)
    with ThreadPoolExecutor(4) as ex:
        hechos = list(ex.map(lambda c: cortar(c, plan, salida), plan["clips"]))
    print(f"{len(hechos)} tomas en {salida}: {' '.join(hechos)}")


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    main(*sys.argv[1:])
