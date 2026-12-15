"""Analiza clips propios y videos de referencia antes de editar (paso 1 de la skill).

Uso: python3 analizar.py --clips C1.MOV C2.MOV ... [--refs REF1.mp4 ...] --salida carpeta/

Genera en la carpeta:
- hojas/<nombre>.jpg  hoja de cuadros con la marca de tiempo de cada cuadro (para elegir tomas a ojo);
- analisis.json       duración, resolución, rotación, fps, nivel de audio y si parece haber voz;
- resumen.md          tabla para leer rápido; en las referencias, el ritmo de cortes.
Las referencias son SOLO para estudiar estilo: nunca se usa su imagen ni su audio en el reel.
"""
import argparse
import json
import os
import re
import subprocess

FUENTE = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def probe(ruta):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", ruta],
                                  check=True, capture_output=True, text=True).stdout)
    v = next(s for s in j["streams"] if s["codec_type"] == "video")
    rot = 0
    for sd in v.get("side_data_list", []):
        rot = int(sd.get("rotation", rot))
    rot = int(v.get("tags", {}).get("rotate", rot))
    w, h = v["width"], v["height"]
    if abs(rot) == 90:
        w, h = h, w
    num, den = v.get("avg_frame_rate", "0/1").split("/")
    return {"duracion": round(float(j["format"]["duration"]), 2), "ancho": w, "alto": h, "rotacion": rot,
            "fps": round(int(num) / max(1, int(den)), 2), "codec": v["codec_name"],
            "audio": any(s["codec_type"] == "audio" for s in j["streams"])}


def hoja(ruta, dur, destino, n=40):
    paso = max(0.25, round(dur / n, 2))
    txt = r"%{pts\:hms}"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ruta, "-vf",
                    f"fps=1/{paso},scale=180:320:force_original_aspect_ratio=decrease,pad=180:320:(ow-iw)/2:(oh-ih)/2,"
                    f"drawtext=fontfile={FUENTE}:text='{txt}':x=4:y=4:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=10x4",
                    "-frames:v", "1", destino], check=True)
    return paso


def voz(ruta):
    """Proporción de ventanas con energía en la banda de voz (>0.25 sugiere voz o sonido útil)."""
    r = subprocess.run(["ffmpeg", "-i", ruta, "-vn", "-af",
                        "highpass=200,lowpass=3500,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level",
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    v = [float(x) for x in re.findall(r"RMS_level=(-?[0-9.]+)", r)]
    if not v:
        return {"rms_medio_db": None, "proporcion_fuerte": 0}
    return {"rms_medio_db": round(sum(v) / len(v), 1), "proporcion_fuerte": round(sum(x > -35 for x in v) / len(v), 2)}


def cortes(ruta, umbral=0.3):
    r = subprocess.run(["ffmpeg", "-i", ruta, "-vf", f"select='gt(scene,{umbral})',showinfo", "-an", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return [round(float(t), 2) for t in re.findall(r"pts_time:([0-9.]+)", r)]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--clips", nargs="+", required=True)
    ap.add_argument("--refs", nargs="*", default=[])
    ap.add_argument("--salida", required=True)
    a = ap.parse_args()
    os.makedirs(os.path.join(a.salida, "hojas"), exist_ok=True)
    out = {"clips": {}, "referencias": {}}
    filas = ["| Archivo | Tipo | Duración | Formato | Rotación | Audio útil | Ritmo de cortes |", "|---|---|---|---|---|---|---|"]
    for tipo, lista in (("clips", a.clips), ("referencias", a.refs)):
        for ruta in lista:
            nombre = os.path.splitext(os.path.basename(ruta))[0]
            info = probe(ruta)
            info["hoja"] = f"hojas/{tipo[:3]}_{nombre}.jpg"
            info["segundos_por_cuadro_en_hoja"] = hoja(ruta, info["duracion"], os.path.join(a.salida, info["hoja"]))
            info["voz"] = voz(ruta) if info["audio"] else None
            ritmo = "—"
            if tipo == "referencias":
                c = cortes(ruta)
                info["cortes"] = c
                tomas = len(c) + 1
                info["toma_promedio_s"] = round(info["duracion"] / tomas, 2)
                ritmo = f"{tomas} tomas, {info['toma_promedio_s']} s por toma"
            out[tipo][nombre] = info
            util = "sí" if info["voz"] and info["voz"]["proporcion_fuerte"] > 0.25 else "no"
            filas.append(f"| {nombre} | {tipo[:-1]} | {info['duracion']} s | {info['ancho']}×{info['alto']} @ {info['fps']} | {info['rotacion']}° | {util} | {ritmo} |")
    json.dump(out, open(os.path.join(a.salida, "analisis.json"), "w"), ensure_ascii=False, indent=1)
    open(os.path.join(a.salida, "resumen.md"), "w").write("\n".join(filas) + "\n")
    print("\n".join(filas))


if __name__ == "__main__":
    main()
