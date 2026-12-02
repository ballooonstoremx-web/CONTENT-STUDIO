"""Edición automática de Reels de producto para Balloon Store.

Toma un video vertical donde se muestran productos uno tras otro (destapar,
retirar, sacar de caja...), detecta solo:
  - los momentos en que el producto está quieto (para mostrarlo), y
  - los momentos en que la mano hace el cambio (para la transición),
y arma el Reel con uno de los estilos de ../estilos/estilos.json
(viral_organico, asmr o pov), con y sin música, portada y verificación de
que los textos no tapen el producto.

Uso:
  python3 auto_edit.py VIDEO.mp4 --estilo viral_organico --tema Navidad \
      --fonts <carpeta_fuentes> --logo logo.png --salida <carpeta>
Opcional: --hook "texto propio"  --final "texto propio"

No modifica el video original. No publica nada.
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import check_overlap  # noqa: E402
import render  # noqa: E402

GRADE = "fps=30,hqdn3d=1.5:1.5:3:3,colorchannelmixer=rr=0.985:gg=1.0:bb=1.035,eq=contrast=1.05:saturation=1.05:brightness=0.01:gamma=1.02"
CLEAN = "highpass=f=250,afftdn=nr=24:nf=-48:tn=1,agate=threshold=0.004:ratio=3:attack=5:release=120,volume=26dB,alimiter=limit=0.7"


def prepare(video, work):
    frames = os.path.join(work, "cuadros")
    os.makedirs(frames, exist_ok=True)
    if not os.listdir(frames):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", GRADE, "-q:v", "2", os.path.join(frames, "%05d.jpg")], check=True)
    wav = os.path.join(work, "natural_clean.wav")
    has_audio = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", video],
                               capture_output=True, text=True).stdout.strip()
    if has_audio and not os.path.exists(wav):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vn", "-ac", "1", "-ar", "44100", "-af", CLEAN, wav], check=True)
    return frames, (wav if has_audio else None)


def load_small(frames, i):
    return np.asarray(Image.open(os.path.join(frames, f"{i + 1:05d}.jpg")).convert("L").resize((144, 256)), dtype=np.float32)


def detect(frames, fps=30, still_thr=1.6, min_still=0.45, same_thr=7.0):
    """Returns (holds, changes): holds = [(a,b)] quiet windows showing a new product state;
    changes = [(a,b)] hand action between consecutive holds (hand entering -> product revealed)."""
    n = len([f for f in os.listdir(frames) if f.endswith(".jpg")])
    prev, motion, small = None, [], []
    for i in range(n):
        a = load_small(frames, i)[60:250]
        small.append(a)
        motion.append(0.0 if prev is None else float(np.abs(a - prev).mean()))
        prev = a
    motion = np.array(motion)
    still = motion < still_thr
    segs, s = [], None
    for i, v in enumerate(still):
        if v and s is None:
            s = i
        if not v and s is not None:
            if (i - s) / fps >= min_still:
                segs.append([s, i])
            s = None
    if s is not None and (n - s) / fps >= min_still:
        segs.append([s, n])
    def changed(i, j):  # share of the frame that changed strongly between two frames
        return float((np.abs(small[i] - small[j]) > 40).mean())

    def changed_rgb(i, j):
        a = np.asarray(Image.open(os.path.join(frames, f"{i + 1:05d}.jpg")).resize((144, 256)), np.float32)[60:250]
        b = np.asarray(Image.open(os.path.join(frames, f"{j + 1:05d}.jpg")).resize((144, 256)), np.float32)[60:250]
        return float((np.abs(a - b).max(2) > 40).mean())

    # group quiet windows into product "states". A new product needs BOTH a big movement
    # between the windows (the product flying out: peak >= peak_thr) and a visible change
    # (>= 10 % of the frame). A hand resting in the frame fails both and is merged.
    # Calibrated on the 30 nov video: hand resting peak ~2, real reveals 10-17.
    peak_thr = 8.0
    states = []
    for sg in segs:
        mid = (sg[0] + sg[1]) // 2
        if states:
            last = states[-1]["wins"][-1]
            gap_peak = float(motion[last[1]:sg[0] + 1].max()) if sg[0] > last[1] else 0.0
            if gap_peak < peak_thr or changed_rgb((last[0] + last[1]) // 2, mid) < 0.10:
                states[-1]["wins"].append(sg)
                continue
        states.append({"ref": mid, "wins": [sg]})
    # a last "state" with the same colours as the previous one is a re-arrangement, not a new product
    def hue_hist(i):
        a = np.asarray(Image.open(os.path.join(frames, f"{i + 1:05d}.jpg")).resize((144, 256)).convert("HSV"), np.float32)[70:250]
        s = a[..., 1] > 90
        h, _ = np.histogram(a[..., 0][s], bins=24, range=(0, 256))
        return h / max(1, h.sum())

    if len(states) >= 3 and np.minimum(hue_hist(states[-1]["ref"]), hue_hist(states[-2]["ref"])).sum() > 0.80:
        states[-2]["wins"].extend(states.pop()["wins"])
    # displayed window = first clean window of each state (the reveal), unless it is too short
    disp = []
    for stt in states:
        w = next((x for x in stt["wins"] if (x[1] - x[0]) / fps >= 0.8), max(stt["wins"], key=lambda x: x[1] - x[0]))
        disp.append(list(w))
    changes = []
    for k in range(1, len(disp)):
        a0, b0 = disp[k - 1]
        nxt = disp[k][0]
        # hand enters = first frame after the shown window that differs from it by > 0.8 %
        enter = next((i for i in range(a0 + int(0.6 * fps), nxt) if changed(i, a0) > 0.008), max(a0, nxt - int(1.6 * fps)))
        if (nxt - enter) / fps > 2.6:  # long fiddling before the reveal: keep only the last 1.6 s
            enter = nxt - int(1.6 * fps)
        changes.append((enter / fps, nxt / fps))
        disp[k - 1][1] = min(b0, enter - 1)  # never show the hand in a product window
    holds = [(a / fps, b / fps) for a, b in disp]
    return holds, changes, motion


def seg(src_in, src_out, start, dur, zoom=(1, 1), center=(0.5, 0.48), ease="out", reverse=False, curve="linear", power=1.7, shake=0.0):
    d = {"src_in": round(src_in, 3), "src_out": round(src_out, 3), "out_start": round(start, 3), "out_dur": round(dur, 3),
         "zoom": list(zoom), "center": list(center), "ease": ease, "reverse": reverse, "curve": curve, "ramp_power": power}
    if shake:
        d["shake"] = shake
    return d


def native(lines, start, end, y=250, style="highlight", anim="pop", **kw):
    d = {"type": "native", "style": style, "lines": lines, "y": y, "start": round(start, 3), "end": round(end, 3), "in": anim}
    d.update(kw)
    return d


def wrap_balanced(text, max_chars=26):
    """Split a line that would not fit (native text ~26 chars at 56 px) into balanced lines."""
    words = text.split()
    if len(text) <= max_chars or len(words) < 2:
        return [text]
    n = -(-len(text) // max_chars)
    target = len(text) / n
    lines, cur = [], ""
    for w in words:
        if cur and len(cur) + 1 + len(w) > target + 4 and len(lines) < n - 1:
            lines.append(cur)
            cur = w
        else:
            cur = f"{cur} {w}".strip()
    return lines + [cur]


def build(style_key, st, holds, changes, hook, final, prelast):
    segs, m, t = [], {}, 0.0
    h0a, h0b = holds[0]
    hook_dur = st["hook_dur"]
    a = max(h0a, h0b - hook_dur)  # end the hook right before the hand appears
    segs.append(seg(a, h0b, t, hook_dur, st["hook_zoom"], ease="inout"))
    t += hook_dur
    ch = st["cambio"]
    pd = st["producto"]
    for i, (ca, cb) in enumerate(changes):
        d = (cb - ca) if ch["dur"] == "real (1x)" else ch["dur"]
        segs.append(seg(ca, cb, t, d, (1, 1), curve=ch["curva"], power=ch.get("potencia", 1.7), shake=ch.get("vibracion_mano", 0)))
        m[f"c{i}"] = (t, t + d)
        t += d
        ha, hb = holds[i + 1]
        last = i == len(changes) - 1
        dd = st["ultimo_producto_dur"] if last else pd["dur"]
        segs.append(seg(ha, min(hb, ha + dd), t, dd, pd["zoom"]))
        m[f"h{i}"] = (t, t + dd)
        t += dd
    lp = st["loop"]
    ca, cb = changes[0]
    ld = (cb - h0b) if lp["dur"] == "real (1x)" else lp["dur"]
    segs.append(seg(h0b, cb, t, ld, (1, 1), reverse=True, curve=lp["curva"], power=ch.get("potencia", 1.7)))
    m["loop"] = (t, t + ld)
    t += ld
    total = round(t, 3)

    ts = st["estilo_texto"]
    texts = []
    if style_key == "pov":
        texts.append({"type": "gradient", "alpha": ts.get("degradado_superior", 0.4), "height": 720, "start": 0, "end": total, "in": "none", "out": "none"})
        parts = [p.strip() for p in hook.split("|")]
        lines = [{"text": p, "font": ts["fonts"][min(k, 2)], "size": ts["sizes"][min(k, 2)]} for k, p in enumerate(parts)]
        texts.append(native(lines, 0, m["h0"][0] + 0.9 if "h0" in m else 2.5, style="shadow", anim="none", gap=-6))
        if final:
            texts.append(native([{"text": final, "font": "pacifico", "size": 80}], m[f"h{len(changes) - 1}"][0] + 0.7, m["loop"][0] + 0.2, style="shadow", anim="up"))
    else:
        parts = [p.strip() for p in hook.split("|")]
        if len(parts) == 1 and len(hook) > 28 and "," in hook:
            parts = [hook.split(",")[0] + ",", hook.split(",", 1)[1].strip()]
        parts = [ln for p in parts for ln in wrap_balanced(p)]
        lines = [{"text": p, "font": ts.get("font", "poppins600"), "size": ts.get("size", 56)} for p in parts]
        hook_end = 1.6 if style_key == "asmr" else (m["h0"][0] + 0.9 if "h0" in m else 2.5)
        texts.append(native(lines, 0, hook_end, style=ts.get("style", "highlight"), anim="none"))
        if prelast and len(changes) >= 2:
            k = len(changes) - 1
            texts.append(native([{"text": prelast, "font": "poppins600", "size": 50}], m[f"c{k}"][0] + 0.1, m[f"h{k}"][0] + 0.35))
        if final:
            k = len(changes) - 1
            fin_end = m[f"h{k}"][0] + 2.0 if style_key == "ventas" else m["loop"][0] + 0.3
            texts.append(native([{"text": final, "font": "poppins600", "size": 54}], m[f"h{k}"][0] + 0.6, fin_end))
        if style_key == "ventas":  # closing card: brand + one clear action (pink only on the CTA); "cierre" layers sit on a scrim, so the overlap check skips them
            k = len(changes) - 1
            ec, end = m[f"h{k}"][0] + 2.0, m["loop"][0]
            cierre = st.get("cierre", "Surte tu temporada").replace("{tema}", st.get("_tema", ""))
            texts += [
                {"type": "scrim", "color": "navy", "alpha": 0.55, "start": ec, "end": end, "in": "fade", "in_dur": 0.3, "out": "fade"},
                {"type": "logo", "size": 240, "cy": 560, "start": ec + 0.1, "end": end, "in": "pop"},
                {"type": "card", "cierre": True, "y": 750, "start": ec + 0.25, "end": end, "in": "up",
                 "lines": [{"text": cierre, "size": 70, "color": "navy"},
                           {"text": st.get("subcierre", "Mayoreo y menudeo"), "font": "poppins700", "size": 42, "color": "#666666"}]},
                {"type": "pill", "cierre": True, "y": 1010, "start": ec + 0.5, "end": end, "in": "pop", "padx": 46, "pady": 22, "radius": 999, "bg": "pink",
                 "lines": [{"text": st.get("cta", "Escríbenos por WhatsApp"), "font": "poppins700", "size": 44, "color": "white"}]},
                {"type": "card", "cierre": True, "y": 1150, "start": ec + 0.7, "end": end, "in": "fade", "bg": None, "shadow": False,
                 "lines": [{"text": "balloonstoreco.com · Pregunta disponibilidad", "font": "poppins600", "size": 34, "color": "white"}]}]

    sfx = []
    fx = st["audio"].get("efectos", [])
    if style_key != "asmr":
        sfx.append({"type": "sparkle", "t": 0.0, "gain": 0.35})
    for i in range(len(changes)):
        a, b = m[f"c{i}"]
        if any(e.startswith("foil") for e in fx):
            sfx.append({"type": "foil", "t": a + 0.05, "dur": min(0.8, b - a), "gain": 0.55 if style_key == "asmr" else 0.8})
        if "whoosh" in fx:
            sfx.append({"type": "whoosh", "t": a + (0.5 if style_key == "viral_organico" else 0), "gain": 0.55})
        if "pop" in fx:
            sfx.append({"type": "pop", "t": b, "gain": 0.35})
        if style_key == "asmr":
            sfx.append({"type": "sparkle", "t": b + 0.05, "gain": 0.16})
    if "sparkle_final" in fx:
        sfx.append({"type": "sparkle", "t": m[f"h{len(changes) - 1}"][0], "gain": 0.7})
    au = st["audio"]
    audio_cfg = {"music": au["musica"], "bpm": au.get("bpm", 120), "energy": 0.95, "music_gain": 0.78, "sfx_gain": 0.8,
                 "natural_gain": au.get("natural_gain", 0.3), "natural_gain_nomusic": au.get("natural_gain", 1.0) if not au["musica"] else 1.0,
                 "sfx_gain_nomusic": 1.0 if not au["musica"] else 0.55}
    cover_t = holds[min(2, len(holds) - 1)][0] + 0.3
    return {"name": style_key, "title": st["nombre"], "duration": total, "segments": segs, "texts": texts, "sfx": sfx, "audio": audio_cfg,
            "cover": {"src_t": round(cover_t, 2), "zoom": 1.05, "center": [0.5, 0.48],
                      "texts": [dict(texts[1 if style_key == "pov" else 0], y=320, start=0, end=1)]}}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--estilo", required=True, choices=["viral_organico", "asmr", "pov", "ventas", "todos"])
    ap.add_argument("--tema", default="Navidad")
    ap.add_argument("--hook", default=None)
    ap.add_argument("--final", default=None)
    ap.add_argument("--fonts", required=True)
    ap.add_argument("--logo", required=True)
    ap.add_argument("--salida", required=True)
    a = ap.parse_args()
    render.FONT_DIR = a.fonts
    styles = json.load(open(os.path.join(HERE, "..", "estilos", "estilos.json")))["estilos"]
    os.makedirs(a.salida, exist_ok=True)
    frames, wav = prepare(a.video, os.path.join(a.salida, "_trabajo"))
    holds, changes, _ = detect(frames)
    det = {"productos_detectados": len(holds), "quietos": [[round(x, 2), round(y, 2)] for x, y in holds],
           "cambios": [[round(x, 2), round(y, 2)] for x, y in changes]}
    print(json.dumps(det, ensure_ascii=False))
    if len(changes) < 1:
        raise SystemExit("No encontré cambios de producto en este video: este modo necesita al menos 2 productos mostrados uno tras otro.")
    report = {"deteccion": det, "versiones": {}}
    keys = ["viral_organico", "asmr", "pov"] if a.estilo == "todos" else [a.estilo]
    for k in keys:
        st = dict(styles[k], _tema=a.tema)
        hook = a.hook or st["hook_por_defecto"].replace("{tema}", a.tema)
        final = st.get("texto_final", "") if a.final is None else a.final
        tl = build(k, st, holds, changes, hook, final, st.get("texto_previo_al_ultimo"))
        p = os.path.join(a.salida, f"{k}.json")
        json.dump(tl, open(p, "w"), ensure_ascii=False, indent=1)
        out = os.path.join(a.salida, f"{k}.mp4")
        render.render_cover(tl, frames, a.logo, out.replace(".mp4", "_portada.jpg"))
        render.render(tl, frames, a.logo, out, natural_wav=wav, no_music_copy=st["audio"]["musica"])
        ov = check_overlap.check(tl, frames, a.logo)
        still = [x for x in ov if x[2] == "globo quieto"]
        report["versiones"][k] = {"mp4": out, "duracion_s": tl["duration"],
                                  "texto_sobre_producto_max_pct": round(float(still[0][0]), 2) if still else 0.0,
                                  "aprobado_textos": bool((not still) or still[0][0] <= 2.0)}
        print(k, "->", out, report["versiones"][k])
    json.dump(report, open(os.path.join(a.salida, "reporte.json"), "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
