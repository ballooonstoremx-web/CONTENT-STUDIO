"""Tres direcciones completas (5 diapositivas) para «Un cumpleaños, tres niveles», en el formato de capas de Content HQ.
A · Editorial   B · Comercial   C · Híbrida (portada B, interiores A, cierre con llamada a la acción clara).
Reglas: fotos reales sin deformar (contain); las de fondo blanco van sobre superficies blancas; el Tie Dye (PNG transparente) va directo.
Ningún elemento se superpone a los productos. Sin titulares que sugieran que Balloon Store vende paquetes o arreglos armados."""
import json, itertools, math
OUT = '/tmp/claude-0/-home-user/6c271afc-df4b-54d5-970c-c7ba47c776cb/scratchpad/visual/'
NAVY, PINK, BLUE, YEL, BEIGE, WHITE, INK2 = "#122D50", "#EA4566", "#54C1FA", "#FFD400", "#F7F2E9", "#FFFFFF", "#4A5A70"
TIE, STAR, NUM = "mwl39862wc2hgk", "mwl3985ke44m4q", "mwl3985v3sbxpd"
CLEAR = "rgba(0,0,0,0)"
ids = (f"q{i}" for i in itertools.count())
M = 80
CTA = "Consulta el catálogo disponible en balloonstoreco.com"   # CTA por defecto de BRAND-BRAIN.md
SAVE = "Guarda este post para tu próxima decoración"
LV = [  # nivel, etiqueta, línea 1, línea 2 (cursiva), texto, producto, pie de foto
    (1, "DETALLE DE MESA", "Empieza por", "la mesa.", "Un globo redondo 17\" Tie Dye Happy Birthday para la mesa de regalos.", TIE, "Globo redondo 17\" Tie Dye Happy Birthday"),
    (2, "CENTRO DE MESA", "Suma un centro", "de mesa.", "La estrella 18\" iridiscente pastel acompaña al nivel 1 y lleva la vista al centro.", STAR, "Estrella 18\" iridiscente pastel"),
    (3, "FOTO", "Cierra con", "la foto.", "El número 34\" Rosa Gold con la edad del festejado.", NUM, "Número 34\" Rosa Gold"),
]


def T(text, x, y, w, **o):
    d = dict(id=next(ids), type="text", text=text, x=x, y=y, w=w, font="Inter", size=44, weight=600, color=NAVY, align="left", lh=1.2)
    d.update(o); return d


def R(x, y, w, h, color, radius=0, opacity=None):
    d = dict(id=next(ids), type="rect", x=x, y=y, w=w, h=h, color=color, radius=radius)
    if opacity is not None: d["opacity"] = opacity
    return d


def IMG(mid, x, y, w, h, bg=WHITE):
    return dict(id=next(ids), type="image", mediaId=mid, x=x, y=y, w=w, h=h, fit="contain", radius=0, bgColor=CLEAR if mid == TIE else bg)


def spot(mid, cx, cy, d):
    s = int(d / math.sqrt(2) * 0.98)  # foto inscrita: el círculo nunca recorta el producto
    return [R(cx - d / 2, cy - d / 2, d, d, WHITE, d / 2), IMG(mid, cx - s / 2, cy - s / 2, s, s)]


def pill(text, x, y, w, bg, ink, size=30, align="center"):
    return T(text, x, y, w, size=size, weight=800, color=ink, bgColor=bg, radius=40, align=align, lh=1.0)


def badge(n, x, y, bg, ink, size=70):
    return T(str(n), x, y, size, font="Bebas Neue", size=size, color=ink, bgColor=bg, radius=size / 2, align="center", lh=1.0)


def foot(n, dark=False):
    c = WHITE if dark else NAVY
    return [R(M, 1238, 920, 2, c, 0, .25), T("Balloon Store", M, 1256, 400, size=24, weight=600, color=c, opacity=.7),
            T(f"{n:02d} / 05", 600, 1256, 400, size=24, weight=600, color=c, align="right", opacity=.7)]


def interior_a(n, tag, l1, l2, body, mid, cap, bridge=False):
    """Diapositiva interior editorial. bridge=True agrega el número de nivel amarillo de la portada comercial (versión C)."""
    L = [T(f"NIVEL {n:02d} · {tag}", M, 88, 700, size=24, weight=700, color=PINK), R(M, 132, 920, 2, NAVY, 0, .2),
         T(l1, M, 176, 920, font="Fraunces", size=84, weight=700, lh=1.02),
         T(l2, M, 262, 920, font="Fraunces", size=84, weight=400, italic=True, color=PINK, lh=1.02),
         T(body, M, 392, 640, size=34, weight=500, color=INK2, lh=1.4),
         IMG(mid, 340, 540, 660, 560),
         R(M, 1130, 300, 2, PINK), T(cap, M, 1150, 700, size=26, weight=600), *foot(n + 1)]
    if bridge:
        L[1] = R(M, 132, 800, 2, NAVY, 0, .2)  # el filete se acorta para dejar sitio al número
        L.insert(0, badge(n, 930, 96, YEL, NAVY, 70))
    return {"bg": WHITE, "layers": L}


def cover_b(sub):
    return {"bg": YEL, "layers": [
        pill("IDEAS DE MONTAJE PARA DECORADORAS", M + 24, 96, 640, NAVY, WHITE, 28, "left"),
        T("3 NIVELES", M, 170, 940, font="Bebas Neue", size=250, color=NAVY, lh=.9),
        T("PARA UN CUMPLEAÑOS", M, 395, 940, font="Bebas Neue", size=104, color=PINK, lh=.95),
        *spot(TIE, 230, 930, 300), *spot(STAR, 540, 850, 300), *spot(NUM, 850, 770, 300),
        badge(1, 70, 715, PINK, WHITE), badge(2, 380, 635, PINK, WHITE), badge(3, 690, 555, PINK, WHITE),
        T(sub, M, 1190, 640, size=34, weight=800, color=NAVY),
        pill("DESLIZA  →", 760, 1190, 216, NAVY, YEL, 30)]}


# ---------- A · Editorial ----------
A = [{"bg": WHITE, "layers": [
        T("GUÍA DE MONTAJE · CUMPLEAÑOS", M, 88, 920, size=24, weight=700, color=PINK), R(M, 132, 920, 2, NAVY, 0, .2),
        IMG(NUM, 470, 190, 530, 530), IMG(STAR, M, 250, 330, 330), IMG(TIE, M + 40, 600, 250, 250),
        T("Un cumpleaños,", M, 900, 920, font="Fraunces", size=104, weight=700, lh=1.0),
        T("en tres niveles.", M, 1004, 920, font="Fraunces", size=104, weight=400, italic=True, color=PINK, lh=1.0),
        T("Ideas de montaje para decoradoras.", M, 1140, 920, size=34, weight=500, color=INK2), *foot(1)]}]
A += [interior_a(*lv) for lv in LV]
A.append({"bg": NAVY, "layers": [
    T("IDEAS DE MONTAJE", M, 88, 920, size=24, weight=700, color=YEL), R(M, 132, 920, 2, WHITE, 0, .25),
    T("Tres niveles,", M, 176, 920, font="Fraunces", size=96, weight=700, color=WHITE, lh=1.0),
    T("una sola mesa.", M, 272, 920, font="Fraunces", size=96, weight=400, italic=True, color=YEL, lh=1.0),
    R(0, 470, 1080, 420, WHITE), IMG(TIE, 110, 520, 260, 320), IMG(STAR, 410, 520, 260, 320), IMG(NUM, 710, 520, 260, 320),
    *[T(f"{n:02d}", x, 850, 260, size=24, weight=700, color=NAVY, align="center", opacity=.6) for n, x in [(1, 110), (2, 410), (3, 710)]],
    T(SAVE, M, 960, 920, font="Fraunces", size=44, weight=400, italic=True, color=WHITE),
    T("balloonstoreco.com", M, 1040, 920, size=28, weight=600, color=YEL), *foot(5, dark=True)]})

# ---------- B · Comercial ----------
def interior_b(n, tag, l1, l2, body, mid, cap):
    return {"bg": [BLUE, PINK, NAVY][n - 1] if n != 2 else PINK, "layers": [
        T(f"{n:02d}", 560, 60, 440, font="Bebas Neue", size=440, color=WHITE, opacity=.22, align="right", lh=1.0),
        pill(f"NIVEL {n}", M + 24, 110, 170, YEL, NAVY, 30),
        T(tag.replace(" DE ", "\nDE "), M, 190, 940, font="Bebas Neue", size=190, color=WHITE, lh=.88),
        *spot(mid, 690, 790, 540),
        T(body, M, 1100, 400, size=34, weight=800, color=WHITE, lh=1.25)]}


B = [cover_b("Del detalle de mesa a la foto")] + [interior_b(*lv) for lv in LV] + [{"bg": NAVY, "layers": [
    T("ELIGE LOS GLOBOS", M, 90, 940, font="Bebas Neue", size=170, color=YEL, lh=.9),
    T("DE CADA NIVEL", M, 240, 940, font="Bebas Neue", size=170, color=WHITE, lh=.9),
    *spot(TIE, 230, 690, 280), *spot(STAR, 540, 690, 280), *spot(NUM, 850, 690, 280),
    badge(1, 100, 470, YEL, NAVY, 64), badge(2, 410, 470, YEL, NAVY, 64), badge(3, 720, 470, YEL, NAVY, 64),
    pill("GUARDA ESTE POST", M + 160, 900, 600, PINK, WHITE, 52),
    T("balloonstoreco.com", M, 1060, 920, size=32, weight=700, color=YEL, align="center")]}]

# ---------- C · Híbrida ----------
C = [cover_b("Del detalle de mesa a la foto")]
C += [interior_a(*lv, bridge=True) for lv in LV]
C.append({"bg": NAVY, "layers": [
    T("TU PRÓXIMO MONTAJE", M, 88, 920, size=24, weight=700, color=YEL), R(M, 132, 920, 2, WHITE, 0, .25),
    T("Elige los globos", M, 176, 920, font="Fraunces", size=96, weight=700, color=WHITE, lh=1.0),
    T("de cada nivel.", M, 272, 920, font="Fraunces", size=96, weight=400, italic=True, color=YEL, lh=1.0),
    R(0, 440, 1080, 400, WHITE), IMG(TIE, 110, 480, 260, 300), IMG(STAR, 410, 480, 260, 300), IMG(NUM, 710, 480, 260, 300),
    *[T(f"NIVEL {n}", x, 795, 260, size=22, weight=800, color=PINK, align="center") for n, x in [(1, 110), (2, 410), (3, 710)]],
    pill("VER CATÁLOGO EN BALLOONSTORECO.COM", M + 24, 912, 872, YEL, NAVY, 38),
    T(SAVE, M, 1040, 920, size=30, weight=600, color=WHITE, align="center", opacity=.85),
    *foot(5, dark=True)]})

json.dump({k: {"w": 1080, "h": 1350, "slides": v} for k, v in {"A": A, "B": B, "C": C}.items()}, open(OUT + 'propuestas3.json', 'w'), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in {"A": A, "B": B, "C": C}.items()})
