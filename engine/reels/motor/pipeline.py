"""Orquestador de Content HQ: de un video original a un Reel listo para aprobar.

  python3 pipeline.py VIDEO.mp4 --objetivo viral|ventas --tema Navidad --salida DIR [--hook "..."] [--final "..."]

Hace: preparación de herramientas (setup.sh), análisis del original (duración, audio, voz),
detección de productos, edición con el estilo del objetivo (viral → viral_organico,
ventas → ventas), copia sin música, portada, verificación de textos sobre el producto,
control técnico (cuadros negros, volumen, especificaciones) y una hoja de cuadros para
revisión visual. Escribe DIR/resultado.json. No sube ni publica nada: eso lo hace el
skill después de la aprobación (ver PUBLICACION.md).
"""
import argparse
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STYLE_BY_GOAL = {"viral": "viral_organico", "ventas": "ventas"}


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def analyze_source(video):
    pr = json.loads(sh(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", video]).stdout)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    rot = 0
    for sd in v.get("side_data_list", []) or []:
        rot = int(sd.get("rotation", 0) or 0)
    w, h = int(v["width"]), int(v["height"])
    if abs(rot) == 90:
        w, h = h, w
    has_audio = any(s["codec_type"] == "audio" for s in pr["streams"])
    vol = sh(["ffmpeg", "-i", video, "-af", "volumedetect", "-vn", "-f", "null", "-"]).stderr if has_audio else ""
    mean = re.search(r"mean_volume: (-?[\d.]+)", vol)
    return {"duracion_s": round(float(pr["format"]["duration"]), 2), "ancho": w, "alto": h, "vertical": h > w,
            "audio": has_audio, "volumen_medio_db": float(mean.group(1)) if mean else None,
            "probable_voz": bool(mean and float(mean.group(1)) > -35)}


def qc(mp4):
    blacks = sh(["ffmpeg", "-i", mp4, "-vf", "blackdetect=d=0.05:pix_th=0.10", "-an", "-f", "null", "-"]).stderr.count("black_start")
    lo = sh(["ffmpeg", "-i", mp4, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"]).stderr
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", lo)
    pk = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", lo)
    pr = json.loads(sh(["ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=width,height,codec_name",
                        "-of", "json", mp4]).stdout)
    vs = next(s for s in pr["streams"] if "width" in s)
    return {"cuadros_negros": blacks, "lufs": float(i[-1]) if i else None, "pico_dbfs": float(pk[-1]) if pk else None,
            "resolucion": f'{vs["width"]}x{vs["height"]}', "duracion_s": round(float(pr["format"]["duration"]), 2),
            "mb": round(int(pr["format"]["size"]) / 1048576, 1)}


def contact_sheet(mp4, out, every=0.5):
    from PIL import Image
    dur = float(sh(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4]).stdout)
    ts = [round(k * every, 2) for k in range(int(dur / every) + 1)]
    W, H, cols = 160, 284, 12
    sheet = Image.new("RGB", (W * cols, H * ((len(ts) + cols - 1) // cols)), "white")
    tmp = out + ".tmp.png"
    for k, t in enumerate(ts):
        sh(["ffmpeg", "-v", "error", "-y", "-ss", str(min(t, dur - 0.04)), "-i", mp4, "-frames:v", "1", "-vf", f"scale={W}:{H}", tmp])
        if os.path.exists(tmp):
            sheet.paste(Image.open(tmp), ((k % cols) * W, (k // cols) * H))
    if os.path.exists(tmp):
        os.remove(tmp)
    sheet.save(out, quality=85)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--objetivo", choices=list(STYLE_BY_GOAL), default="viral")
    ap.add_argument("--tema", default="Navidad")
    ap.add_argument("--hook", default=None)
    ap.add_argument("--final", default=None)
    ap.add_argument("--salida", required=True)
    a = ap.parse_args()
    os.makedirs(a.salida, exist_ok=True)

    env = dict(os.environ)
    out = sh(["bash", os.path.join(HERE, "setup.sh")], env=env)
    if out.returncode:
        sys.exit("setup.sh falló:\n" + out.stdout + out.stderr)
    paths = dict(l.split("=", 1) for l in out.stdout.splitlines() if "=" in l)

    fuente = analyze_source(a.video)
    style = STYLE_BY_GOAL[a.objetivo]
    cmd = [sys.executable, os.path.join(HERE, "auto_edit.py"), a.video, "--estilo", style, "--tema", a.tema,
           "--fonts", paths["FONTS"], "--logo", paths["LOGO"], "--salida", a.salida]
    if a.hook:
        cmd += ["--hook", a.hook]
    if a.final is not None:
        cmd += ["--final", a.final]
    r = sh(cmd)
    if r.returncode:
        sys.exit("auto_edit falló:\n" + r.stdout[-2000:] + r.stderr[-2000:])
    rep = json.load(open(os.path.join(a.salida, "reporte.json")))
    v = rep["versiones"][style]
    mp4 = v["mp4"]
    nomusic = mp4.replace(".mp4", "_sinmusica.mp4")
    contact_sheet(mp4, os.path.join(a.salida, "hoja_cuadros.jpg"))
    res = {"objetivo": a.objetivo, "estilo": style, "fuente": fuente, "deteccion": rep["deteccion"],
           "video": mp4, "video_sin_musica": nomusic if os.path.exists(nomusic) else None,
           "portada": mp4.replace(".mp4", "_portada.jpg"), "hoja_cuadros": os.path.join(a.salida, "hoja_cuadros.jpg"),
           "timeline": os.path.join(a.salida, f"{style}.json"),
           "textos_sobre_producto_pct": v["texto_sobre_producto_max_pct"], "textos_ok": v["aprobado_textos"],
           "qc": qc(mp4), "qc_sin_musica": qc(nomusic) if os.path.exists(nomusic) else None}
    json.dump(res, open(os.path.join(a.salida, "resultado.json"), "w"), ensure_ascii=False, indent=1)
    print(json.dumps(res, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
