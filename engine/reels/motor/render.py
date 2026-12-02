"""Renderizador de los Reels de Navidad (Balloon Store, 30 nov 2026).

Lee un timeline JSON (cortes, zooms, textos, efectos) y genera un MP4
vertical 1080x1920 a 30 fps con la música original de audio.py.

Requisitos: python3 con numpy + pillow, ffmpeg.
Uso:
  python3 render.py timeline_A_viral.json --frames <carpeta_cuadros> \
      --fonts <carpeta_fuentes> --logo <logo.png> --out A_viral.mp4

<carpeta_cuadros> = cuadros del video original a 30 fps, ya con la corrección
de color (ver README.md, paso 1). El video original nunca se modifica.
"""
import argparse
import json
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audio  # noqa: E402

W, H, FPS = 1080, 1920, 30
SRC_FPS = 30

BRAND = {
    "navy": (18, 45, 80),
    "blue": (84, 193, 250),
    "pink": (234, 69, 102),
    "yellow": (255, 212, 0),
    "green": (126, 217, 87),
    "white": (255, 255, 255),
    "ink": (26, 26, 26),
}

FONT_FILES = {
    "baloo800": "baloo-2-latin-800-normal.woff",
    "poppins500": "poppins-latin-500-normal.woff",
    "poppins600": "poppins-latin-600-normal.woff",
    "poppins700": "poppins-latin-700-normal.woff",
    "poppins800": "poppins-latin-800-normal.woff",
    "pacifico": "pacifico-latin-400-normal.woff",
}
EMOJI_FILE = "NotoColorEmoji.ttf"  # bitmap font: only renders at size 109
_font_cache = {}
FONT_DIR = "."


def font(name, size):
    key = (name, size)
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(os.path.join(FONT_DIR, FONT_FILES[name]), size)
    return _font_cache[key]


# ---------------- rich text (text + color emoji) ----------------
def _is_emoji(ch):
    cp = ord(ch)
    return cp >= 0x1F000 or 0x2600 <= cp <= 0x27BF or cp in (0xFE0F, 0x200D)


def _runs(text):
    runs, cur, kind = [], "", None
    for ch in text:
        k = _is_emoji(ch)
        if kind is None or k == kind:
            cur += ch
        else:
            runs.append((kind, cur))
            cur = ch
        kind = k
    if cur:
        runs.append((kind, cur))
    return runs


_emoji_cache = {}


def emoji_img(seq, size):
    key = (seq, size)
    if key not in _emoji_cache:
        f = ImageFont.truetype(os.path.join(FONT_DIR, EMOJI_FILE), 109)
        im = Image.new("RGBA", (160 * len(seq), 160), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((0, 0), seq.replace("️", ""), font=f, embedded_color=True)
        im = im.crop(im.getbbox())
        s = size / im.height
        _emoji_cache[key] = im.resize((max(1, int(im.width * s)), size), Image.LANCZOS)
    return _emoji_cache[key]


def rich_width(text, fnt, size):
    w = 0
    for is_e, s in _runs(text):
        if is_e:
            w += emoji_img(s, int(size * 0.92)).width + int(size * 0.08)
        else:
            b = fnt.getbbox(s)
            w += fnt.getlength(s)
    return int(w)


def draw_rich(img, x, y_top, text, fnt, size, fill, shadow=None):
    """Draws text with emoji; y_top = top of the line box (ascent-based)."""
    d = ImageDraw.Draw(img)
    asc, desc = fnt.getmetrics()
    for is_e, s in _runs(text):
        if is_e:
            e = emoji_img(s, int(size * 0.92))
            img.alpha_composite(e, (int(x + size * 0.04), int(y_top + (asc + desc - e.height) / 2)))
            x += e.width + int(size * 0.08)
        else:
            if shadow:
                d.text((x + shadow[0], y_top + shadow[1]), s, font=fnt, fill=shadow[2])
            d.text((x, y_top), s, font=fnt, fill=fill)
            x += fnt.getlength(s)


def build_native(spec):
    """Instagram-native looking text.
    style 'highlight': each line on its own tight rounded box (like IG's text background).
    style 'shadow': plain white text with a soft drop shadow, no box."""
    style = spec.get("style", "highlight")
    rows = []
    for ln in spec["lines"]:
        f = font(ln.get("font", "poppins700"), ln["size"])
        asc, desc = f.getmetrics()
        rows.append((ln, f, rich_width(ln["text"], f, ln["size"]), asc + desc))
    padx, pady, gap = spec.get("padx", 26), spec.get("pady", 8), spec.get("gap", 0)
    cw = max(r[2] for r in rows) + 2 * padx + 40
    ch = sum(r[3] + 2 * pady for r in rows) + gap * (len(rows) - 1) + 40
    img = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    y = 20
    for ln, f, w, lh in rows:
        x = (cw - w) / 2
        if style == "highlight":
            bg = col(ln.get("bg", spec.get("bg", "white"))) + (int(255 * spec.get("bg_alpha", 1.0)),)
            d.rounded_rectangle((x - padx, y, x + w + padx, y + lh + 2 * pady), radius=spec.get("radius", 18), fill=bg)
            draw_rich(img, x, y + pady, ln["text"], f, ln["size"], col(ln.get("color", "ink")))
        else:
            sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
            draw_rich(sh, x, y + pady, ln["text"], f, ln["size"], (0, 0, 0, 235))
            soft = sh.filter(ImageFilter.GaussianBlur(9))
            img.alpha_composite(soft, (0, 4))
            img.alpha_composite(soft, (0, 4))
            tight = sh.filter(ImageFilter.GaussianBlur(2.5))
            img.alpha_composite(tight, (0, 2))
            draw_rich(img, x, y + pady, ln["text"], f, ln["size"], col(ln.get("color", "white")))
        y += lh + 2 * pady + gap
    # pad to the shared SHPAD convention so top-anchoring works like other layers
    out = Image.new("RGBA", (cw + 2 * (SHPAD - 20), ch + 2 * (SHPAD - 20)), (0, 0, 0, 0))
    out.alpha_composite(img, (SHPAD - 20, SHPAD - 20))
    return out


def col(c):
    if isinstance(c, str):
        if c.startswith("#"):
            return tuple(int(c[i : i + 2], 16) for i in (1, 3, 5))
        return BRAND[c]
    return tuple(c)


# ---------------- easing ----------------
def ease_out_cubic(x):
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    return 0.5 - 0.5 * math.cos(math.pi * x)


def ease_out_back(x, s=1.6):
    x -= 1
    return 1 + (s + 1) * x**3 + s * x**2


# ---------------- layer builders (RGBA images) ----------------
SHPAD = 46  # transparent margin added around every shadowed layer


def shadowed(img, radius=18, offset=(0, 10), alpha=70):
    pad = SHPAD
    out = Image.new("RGBA", (img.width + pad * 2, img.height + pad * 2), (0, 0, 0, 0))
    a = img.split()[3].point(lambda v: v * alpha // 255)
    sh = Image.new("RGBA", img.size, (18, 45, 80, 0))
    sh.putalpha(a)
    out.alpha_composite(sh, (pad + offset[0], pad + offset[1]))
    out = out.filter(ImageFilter.GaussianBlur(radius))
    out.alpha_composite(img, (pad, pad))
    return out


def text_size(fnt, s):
    b = fnt.getbbox(s)
    return b[2] - b[0], b


def build_card(spec):
    """Rounded card with stacked lines. spec.lines = [{text,font,size,color}]"""
    padx, pady = spec.get("padx", 54), spec.get("pady", 34)
    gap = spec.get("gap", 6)
    rows = []
    maxw = 0
    for ln in spec["lines"]:
        f = font(ln.get("font", "baloo800"), ln["size"])
        w, b = text_size(f, ln["text"])
        asc, desc = f.getmetrics()
        h = ln.get("lh", int((asc + desc) * ln.get("lh_k", 0.92)))
        rows.append((ln, f, w, b, h))
        maxw = max(maxw, w)
    cw = max(spec.get("min_w", 0), maxw + 2 * padx)
    ch = sum(r[4] for r in rows) + gap * (len(rows) - 1) + 2 * pady
    img = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    bg = spec.get("bg", "white")
    if bg is not None:
        d.rounded_rectangle((0, 0, cw - 1, ch - 1), radius=spec.get("radius", 40), fill=col(bg) + (spec.get("bg_alpha", 255),))
    y = pady
    for ln, f, w, b, h in rows:
        asc, desc = f.getmetrics()
        x = (cw - w) // 2 - b[0]
        ty = y + (h - (asc + desc)) // 2 + ln.get("dy", 0)
        stroke = ln.get("stroke", 0)
        d.text((x, ty), ln["text"], font=f, fill=col(ln.get("color", "navy")),
               stroke_width=stroke, stroke_fill=col(ln.get("stroke_color", "white")) if stroke else None)
        y += h + gap
    return shadowed(img) if spec.get("shadow", True) else img


def build_counter(spec):
    n, total = spec["n"], spec["total"]
    size = spec.get("size", 150)
    img = Image.new("RGBA", (size * 2 + 40, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f_big = font("baloo800", int(size * 0.62))
    f_small = font("baloo800", int(size * 0.34))
    big, small = str(n), f"/{total}"
    wb, bb = text_size(f_big, big)
    ws, bs = text_size(f_small, small)
    pillw = wb + ws + 80
    d.rounded_rectangle((0, 0, pillw, size - 1), radius=size // 2, fill=col("navy"))
    asc, desc = f_big.getmetrics()
    d.text((40 - bb[0], (size - (asc + desc)) // 2 + 6), big, font=f_big, fill=col("white"))
    asc2, desc2 = f_small.getmetrics()
    d.text((40 + wb + 6 - bs[0], (size - (asc + desc)) // 2 + 6 + (asc - asc2) - 4), small, font=f_small, fill=col("blue"))
    img = img.crop((0, 0, pillw + 1, size))
    label = spec.get("label")
    if label:
        fl = font("baloo800", int(size * 0.46))
        wl, bl = text_size(fl, label)
        lw = wl + 72
        row = Image.new("RGBA", (pillw + 16 + lw, size), (0, 0, 0, 0))
        row.alpha_composite(img, (0, 0))
        dr = ImageDraw.Draw(row)
        x0 = pillw + 16
        dr.rounded_rectangle((x0, 0, x0 + lw - 1, size - 1), radius=size // 2, fill=col("white"))
        a3, d3 = fl.getmetrics()
        dr.text((x0 + 36 - bl[0], (size - (a3 + d3)) // 2 + 4), label, font=fl, fill=col("navy"))
        img = row
    return shadowed(img)


def build_logo(spec, logo_path):
    lg = Image.open(logo_path).convert("RGBA")
    lg = lg.crop(lg.getbbox())
    h = spec.get("size", 300)
    w = int(lg.width * h / lg.height)
    lg = lg.resize((w, h), Image.LANCZOS)
    pad = spec.get("pad", 26)
    if spec.get("backing", True):
        img = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        ImageDraw.Draw(img).ellipse((0, 0, img.width - 1, img.height - 1), fill=(255, 255, 255, 255))
        img.alpha_composite(lg, (pad, pad))
        return shadowed(img)
    return lg


def build_layer(spec, logo_path):
    t = spec["type"]
    if t in ("card", "pill"):
        return build_card(spec)
    if t == "native":
        return build_native(spec)
    if t == "gradient":  # soft dark fade at the top so light text reads over busy backgrounds
        g = Image.new("L", (1, H), 0)
        hpx = spec.get("height", 760)
        for yy in range(hpx):
            g.putpixel((0, yy), int(255 * spec.get("alpha", 0.45) * (1 - yy / hpx) ** 1.6))
        img = Image.new("RGBA", (W, H), (10, 18, 30, 0))
        img.putalpha(g.resize((W, H)))
        return img
    if t == "counter":
        return build_counter(spec)
    if t == "logo":
        return build_logo(spec, logo_path)
    if t == "scrim":
        img = Image.new("RGBA", (W, H), col(spec.get("color", "navy")) + (int(255 * spec.get("alpha", 0.45)),))
        return img
    raise ValueError(t)


# ---------------- compositing ----------------
def layer_state(spec, t):
    """Returns (alpha, scale, dy) for a text layer at time t, or None if hidden."""
    s, e = spec["start"], spec["end"]
    if t < s or t >= e:
        return None
    anim_in = spec.get("in", "pop")
    din = spec.get("in_dur", 0.22)
    dout = spec.get("out_dur", 0.14)
    u = (t - s) / din if din > 0 else 1
    a, sc, dy = 1.0, 1.0, 0.0
    if anim_in != "none" and u < 1:
        if anim_in == "pop":
            a = min(1, u * 2.2)
            sc = 0.78 + 0.22 * ease_out_back(u)
        elif anim_in == "fade":
            a = ease_out_cubic(u)
        elif anim_in == "up":
            a = ease_out_cubic(u)
            dy = 60 * (1 - ease_out_cubic(u))
    if spec.get("out", "fade") != "none" and e - t < dout:
        a *= max(0, (e - t) / dout)
    return a, sc, dy


def composite(frame, layer_img, spec, st):
    a, sc, dy = st
    img = layer_img
    if abs(sc - 1) > 1e-3:
        img = img.resize((max(1, int(img.width * sc)), max(1, int(img.height * sc))), Image.BICUBIC)
    if a < 0.999:
        alpha = img.split()[3].point(lambda v: int(v * a))
        img = img.copy()
        img.putalpha(alpha)
    cx = spec.get("x", W // 2)
    if spec["type"] in ("scrim", "gradient"):
        x, y = 0, 0
    else:
        if "y" in spec:  # visible top edge at spec.y (shadow pad excluded), scale around centre
            yc = spec["y"] - SHPAD + layer_img.height / 2
        else:
            yc = spec["cy"]
        y = int(yc - img.height / 2 + dy)
        x = int(cx - img.width / 2)
    # clip to frame (alpha_composite needs non-negative offsets)
    sx, sy = max(0, -x), max(0, -y)
    if sx or sy:
        img = img.crop((sx, sy, img.width, img.height))
    frame.alpha_composite(img, (max(0, x), max(0, y)))


# ---------------- video ----------------
class Frames:
    def __init__(self, folder):
        self.folder = folder
        self.n = len([f for f in os.listdir(folder) if f.endswith(".jpg")])
        self.cache = {}

    def get(self, idx):
        idx = int(min(max(idx, 0), self.n - 1))
        if idx not in self.cache:
            if len(self.cache) > 90:
                self.cache.pop(next(iter(self.cache)))
            self.cache[idx] = np.asarray(Image.open(os.path.join(self.folder, f"{idx + 1:05d}.jpg")).convert("RGB"), dtype=np.float32)
        return self.cache[idx]


def segment_at(segs, t):
    for s in segs:
        if s["out_start"] <= t < s["out_start"] + s["out_dur"]:
            return s
    return segs[-1]


def src_progress(seg, u):
    """Maps output progress u (0..1) to source progress. 'ramp' = speed ramp:
    starts near real speed (hand reaching) and accelerates into the fling."""
    c = seg.get("curve", "linear")
    if c == "ramp":
        p = seg.get("ramp_power", 1.8)
        return u**p
    if c == "ramp_out":  # used reversed for the loop tail: fast start, gentle landing
        p = seg.get("ramp_power", 1.8)
        return 1 - (1 - u) ** p
    return u


def source_frame(frames, seg, t):
    u = (t - seg["out_start"]) / seg["out_dur"]
    u = min(max(u, 0), 1)
    span = seg["src_out"] - seg["src_in"]
    us = src_progress(seg, u)
    st = seg["src_out"] - us * span if seg.get("reverse") else seg["src_in"] + us * span
    # instantaneous speed (for motion blur on the fast part of a ramp)
    du = 1e-3
    speed = abs(span) * (src_progress(seg, min(1, u + du)) - src_progress(seg, max(0, u - du))) / (2 * du) / seg["out_dur"]
    idx = st * SRC_FPS
    k = max(1, int(round(speed)))
    if k == 1:
        img = frames.get(round(idx))
    else:  # motion blur for sped-up parts: average k consecutive frames
        step = -1 if seg.get("reverse") else 1
        img = sum(frames.get(round(idx) + step * j) for j in range(k)) / k
    return Image.fromarray(img.astype(np.uint8)), u


def zoom_crop(img, seg, u):
    z0, z1 = seg.get("zoom", [1.0, 1.0])
    ease = {"linear": lambda x: x, "out": ease_out_cubic, "inout": ease_in_out}[seg.get("ease", "out")]
    z = z0 + (z1 - z0) * ease(u)
    cx, cy = seg.get("center", [0.5, 0.5])
    if seg.get("shake"):  # subtle hand-held feel (never distorts: crop moves, scale stays uniform)
        a = seg["shake"]
        tt = seg["out_start"] + u * seg["out_dur"]
        cx += a * math.sin(tt * 11.3) * 0.6
        cy += a * math.sin(tt * 8.7 + 1.3)
        z = max(z, 1 + 3 * a)  # keep a margin so the moving crop never leaves the frame
    sw, sh = img.width / z, img.height / z
    x0 = min(max(cx * img.width - sw / 2, 0), img.width - sw)
    y0 = min(max(cy * img.height - sh / 2, 0), img.height - sh)
    out = img.resize((W, H), Image.LANCZOS, box=(x0, y0, x0 + sw, y0 + sh))
    return out.filter(ImageFilter.UnsharpMask(radius=2.2, percent=55, threshold=2))


def render(tl, frames_dir, logo_path, out_path, keep_wav=False, preview_every=0, natural_wav=None, no_music_copy=False):
    frames = Frames(frames_dir)
    layers = [(spec, build_layer(spec, logo_path)) for spec in tl["texts"]]
    total = tl["duration"]
    nfr = int(round(total * FPS))
    wav = out_path.replace(".mp4", ".wav")
    audio.render(tl, wav, music=True, natural_wav=natural_wav)
    cmd = [
        "ffmpeg", "-v", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", wav,
        "-map", "0:v", "-map", "1:a",
        "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-maxrate", "5M", "-bufsize", "10M",
        "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:a", "aac", "-b:a", "192k", "-ar", "44100",
        "-movflags", "+faststart", "-shortest", out_path,
    ]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(nfr):
        t = i / FPS
        seg = segment_at(tl["segments"], t)
        img, u = source_frame(frames, seg, t)
        fr = zoom_crop(img, seg, u).convert("RGBA")
        for spec, limg in layers:
            st = layer_state(spec, t)
            if st:
                composite(fr, limg, spec, st)
        rgb = fr.convert("RGB")
        p.stdin.write(rgb.tobytes())
        if preview_every and i % preview_every == 0:
            rgb.save(out_path.replace(".mp4", f"_f{i:04d}.jpg"), quality=88)
    p.stdin.close()
    p.wait()
    if p.returncode:
        raise SystemExit("ffmpeg failed")
    if no_music_copy:  # same picture, soundtrack without music (natural sound + subtle effects)
        wav2 = out_path.replace(".mp4", "_sinmusica.wav")
        audio.render(tl, wav2, music=False, natural_wav=natural_wav)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out_path, "-i", wav2, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest",
                        out_path.replace(".mp4", "_sinmusica.mp4")], check=True)
        if not keep_wav:
            os.remove(wav2)
    if not keep_wav:
        os.remove(wav)


def render_cover(tl, frames_dir, logo_path, out_path):
    c = tl["cover"]
    frames = Frames(frames_dir)
    img = Image.fromarray(frames.get(round(c["src_t"] * SRC_FPS)).astype(np.uint8))
    fr = zoom_crop(img, {"zoom": [c.get("zoom", 1.0)] * 2, "center": c.get("center", [0.5, 0.5])}, 1).convert("RGBA")
    for spec in c["texts"]:
        composite(fr, build_layer(spec, logo_path), spec, (1, 1, 0))
    fr.convert("RGB").save(out_path, quality=92)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("timeline")
    ap.add_argument("--frames", required=True)
    ap.add_argument("--fonts", required=True)
    ap.add_argument("--logo", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--cover", default=None)
    ap.add_argument("--preview-every", type=int, default=0)
    ap.add_argument("--natural", default=None, help="WAV limpio del audio original (ver README)")
    ap.add_argument("--no-music-copy", action="store_true", help="exporta tambien una version sin musica")
    args = ap.parse_args()
    FONT_DIR = args.fonts
    with open(args.timeline) as fh:
        tl = json.load(fh)
    if args.cover:
        render_cover(tl, args.frames, args.logo, args.cover)
    render(tl, args.frames, args.logo, args.out, preview_every=args.preview_every, natural_wav=args.natural, no_music_copy=args.no_music_copy)
    print("video ->", args.out)
