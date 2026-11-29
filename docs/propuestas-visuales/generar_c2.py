"""C2: refinamiento de la propuesta C (portada amarilla, tipografías e interiores editoriales de C).
Cambios: globos más grandes en la portada, textos secundarios ≥ 32 px, concepto «3 ideas» (productos, no montajes terminados),
foto de surtido del Número descrita como tal, cierre azul marino con CTA breve y balloonstoreco.com en línea propia.
Fotos originales sin modificar: escala uniforme (contain), sin recortes ni elementos encima; las de fondo blanco sobre superficies blancas."""
import json, itertools
OUT = '/tmp/claude-0/-home-user/6c271afc-df4b-54d5-970c-c7ba47c776cb/scratchpad/visual/'
NAVY, PINK, YEL, WHITE, INK2 = "#122D50", "#EA4566", "#FFD400", "#FFFFFF", "#3E4E64"
TIE, STAR, NUM = "mwl39862wc2hgk", "mwl3985ke44m4q", "mwl3985v3sbxpd"
CLEAR = "rgba(0,0,0,0)"
ids = (f"c2_{i}" for i in itertools.count())
M = 80


def T(text, x, y, w, **o):
    d = dict(id=next(ids), type="text", text=text, x=x, y=y, w=w, font="Inter", size=44, weight=600, color=NAVY, align="left", lh=1.2)
    d.update(o); return d


def R(x, y, w, h, color, radius=0, opacity=None):
    d = dict(id=next(ids), type="rect", x=x, y=y, w=w, h=h, color=color, radius=radius)
    if opacity is not None: d["opacity"] = opacity
    return d


def IMG(mid, x, y, w, h):
    return dict(id=next(ids), type="image", mediaId=mid, x=x, y=y, w=w, h=h, fit="contain", radius=0, bgColor=CLEAR if mid == TIE else WHITE)


def pill(text, x, y, w, bg, ink, size=34, align="center", weight=800):
    return T(text, x, y, w, size=size, weight=weight, color=ink, bgColor=bg, radius=40, align=align, lh=1.0)


def foot(n, dark=False):
    c = WHITE if dark else NAVY
    return [R(M, 1236, 920, 2, c, 0, .25), T("Balloon Store", M, 1256, 400, size=30, weight=600, color=c, opacity=.75),
            T(f"{n} / 5", 600, 1256, 400, size=30, weight=600, color=c, align="right", opacity=.75)]


IDEAS = [
    (1, "MESA DE REGALOS", "Empieza por", "la mesa.", "Un globo redondo 17\" Tie Dye Happy Birthday le da color a la mesa de regalos.", TIE,
     "Globo redondo 17\" Tie Dye Happy Birthday"),
    (2, "CENTRO DE MESA", "Suma un centro", "de mesa.", "La estrella 18\" iridiscente pastel funciona como centro de mesa.", STAR,
     "Estrella 18\" iridiscente pastel"),
    (3, "LA EDAD", "Dile la edad", "con un número.", "Elige los dígitos de la edad del festejado en el Número 34\" Rosa Gold.", NUM,
     "La foto muestra los dígitos del 0 al 9 del Número 34\" Rosa Gold."),
]


def interior(n, tag, l1, l2, body, mid, cap):
    return {"bg": WHITE, "layers": [
        T(f"IDEA {n} · {tag}", M, 88, 780, size=32, weight=800, color=PINK),
        T(str(n), 924, 76, 76, font="Bebas Neue", size=76, color=NAVY, bgColor=YEL, radius=38, align="center", lh=1.0),
        R(M, 146, 780, 2, NAVY, 0, .2),
        T(l1, M, 184, 920, font="Fraunces", size=88, weight=700, lh=1.02),
        T(l2, M, 274, 920, font="Fraunces", size=88, weight=400, italic=True, color=PINK, lh=1.02),
        T(body, M, 410, 920, size=40, weight=500, color=INK2, lh=1.35),
        IMG(mid, 240, 560, 600, 540),
        R(M, 1124, 120, 4, PINK, 2),
        T(cap, M, 1146, 920, size=32, weight=600, lh=1.25),
        *foot(n + 1)]}


slides = [{"bg": YEL, "layers": [
    pill("PARA DECORADORAS", M + 24, 92, 380, NAVY, WHITE, 34, "center"),
    T("3 IDEAS", M, 158, 940, font="Bebas Neue", size=230, color=NAVY, lh=.88),
    T("PARA DECORAR UN CUMPLEAÑOS", M, 362, 940, font="Bebas Neue", size=92, color=PINK, lh=.95),
    R(M, 476, 920, 660, WHITE, 44),                        # panel blanco: los márgenes blancos de las fotos desaparecen
    IMG(TIE, 112, 520, 300, 300), IMG(STAR, 112, 820, 300, 290), IMG(NUM, 440, 540, 530, 560),
    T("Mesa, centro y edad", M, 1180, 600, size=40, weight=800, color=NAVY),
    pill("DESLIZA  →", 744, 1180, 232, NAVY, YEL, 34)]}]
slides += [interior(*i) for i in IDEAS]
slides.append({"bg": NAVY, "layers": [
    T("TU PRÓXIMO CUMPLEAÑOS", M, 88, 920, size=32, weight=800, color=YEL),
    R(M, 146, 920, 2, WHITE, 0, .25),
    T("Elige los globos", M, 184, 920, font="Fraunces", size=92, weight=700, color=WHITE, lh=1.0),
    T("de cada idea.", M, 278, 920, font="Fraunces", size=92, weight=400, italic=True, color=YEL, lh=1.0),
    R(0, 420, 1080, 390, WHITE),
    IMG(TIE, 110, 450, 260, 280), IMG(STAR, 410, 450, 260, 280), IMG(NUM, 710, 450, 260, 280),
    *[T(f"IDEA {n}", x, 742, 260, size=30, weight=800, color=PINK, align="center") for n, x in [(1, 110), (2, 410), (3, 710)]],
    pill("Encuéntralos en", M + 220, 880, 432, YEL, NAVY, 40),
    T("balloonstoreco.com", M, 966, 920, size=76, weight=800, color=WHITE, align="center", lh=1.0),
    T("Guarda este post para tu próxima decoración", M, 1092, 920, size=32, weight=500, color=WHITE, align="center", opacity=.85),
    *foot(5, dark=True)]})
json.dump({"w": 1080, "h": 1350, "slides": slides}, open(OUT + 'c2.json', 'w'), ensure_ascii=False, indent=1)
print('C2', len(slides), 'diapositivas; texto más pequeño:', min(L['size'] for s in slides for L in s['layers'] if L['type'] == 'text'), 'px')
