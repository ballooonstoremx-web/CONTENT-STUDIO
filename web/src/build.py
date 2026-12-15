"""Reconstruye web/content-hq.html desde las fuentes por módulos (base.html + intel*.js).
Uso: python3 web/src/build.py [salida]  (por defecto, web/content-hq.html)
"""
import os, sys
D = os.path.dirname(os.path.abspath(__file__)) + '/'
p = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, '..', 'content-hq.html')
s = open(D + 'base.html', encoding='utf-8').read()
def rep(a, b, count=1):
    global s
    n = s.count(a)
    assert n == count, (a[:100], n)
    s = s.replace(a, b)

# fuentes del editor
rep('family=Inter:wght@400..800&display=swap', 'family=Inter:wght@400..800&family=Bebas+Neue&family=Poppins:wght@400;500;600;700;800&family=Pacifico&display=swap')
# estilos
rep('</style>', open(D + 'intel.css', encoding='utf-8').read() + '</style>')
# botón global «+ Guardar inspiración» (visible en todas las pantallas, también en el teléfono)
rep('<div class="storage" id="storageInfo">Conectando almacenamiento…</div>',
    '<div class="row" style="gap:8px;flex-wrap:nowrap"><button class="qsave primary" id="qsave" type="button">+ Guardar inspiración</button><div class="storage" id="storageInfo">Conectando almacenamiento…</div></div>')
# menú: nuevo grupo Investigar
rep('''        <a href="#hoy" data-r="hoy">Hoy</a>
        <span class="grp"><span class="sec">Planear</span>''', '''        <a href="#hoy" data-r="hoy">Hoy</a>
        <span class="grp"><span class="sec">Investigar</span>
        <a href="#intel" data-r="intel" title="Centro de inteligencia">Inteligencia</a>
        <a href="#semanal" data-r="semanal" title="Investigador semanal con IA">Semanal</a>
        <a href="#analisis" data-r="analisis" title="Mis resultados en Metricool">Resultados IG</a>
        <a href="#diagnostico" data-r="diagnostico" title="Qué estoy haciendo bien / Qué debo mejorar">Diagnóstico</a>
        <a href="#competencia" data-r="competencia">Competencia</a>
        <a href="#inspiracion" data-r="inspiracion">Inspiración</a>
        <a href="#banco" data-r="banco" title="Banco de ideas y hooks">Banco de ideas</a></span>
        <span class="grp"><span class="sec">Planear</span>''')
# almacenamiento: nuevas colecciones (sin tocar las existentes)
NEW = ["competitors", "inspo", "ideabank", "metrics", "learnings", "plans", "settings", "reports"]
rep('const COLS=["items","media","campaigns","series","catalog","weeks","requests"];',
    'const COLS=["items","media","campaigns","series","catalog","weeks","requests",' + ','.join(f'"{c}"' for c in NEW) + '];')
rep('const r=indexedDB.open("bs-content-hq",3);', 'const r=indexedDB.open("bs-content-hq",5);')
rep('["items","media","blobs","campaigns","series","catalog","weeks","requests"].forEach(n=>', '["items","media","blobs","campaigns","series","catalog","weeks","requests",' + ','.join(f'"{c}"' for c in NEW) + '].forEach(n=>')
rep('const S={items:[],media:[],campaigns:[],series:[],catalog:[],weeks:[],requests:[],', 'const S={items:[],media:[],campaigns:[],series:[],catalog:[],weeks:[],requests:[],' + ''.join(f'{c}:[],' for c in NEW))
rep('S.weeks=d.weeks||[];S.requests=d.requests||[];', 'S.weeks=d.weeks||[];S.requests=d.requests||[];' + ''.join(f'S.{c}=d.{c}||[];' for c in NEW))
# respaldo: incluir las nuevas colecciones al exportar y restaurar
rep('items:S.items,campaigns:S.campaigns,series:S.series,weeks:S.weeks,media:', 'items:S.items,campaigns:S.campaigns,series:S.series,weeks:S.weeks,' + ''.join(f'{c}:S.{c},' for c in NEW) + 'media:')
rep('for(const [col,key] of [["campaigns","campaigns"],["series","series"],["weeks","weeks"]])', 'for(const [col,key] of [["campaigns","campaigns"],["series","series"],["weeks","weeks"]' + ''.join(f',["{c}","{c}"]' for c in NEW) + '])')
# rutas internas que no están en el menú y enlace directo #guardar?u=<enlace>
rep('function route(){const r=(location.hash||"#hoy").slice(1);',
    'function route(){let r=(location.hash||"#hoy").slice(1);if(r.startsWith("guardar")){const u=new URLSearchParams(r.split("?")[1]||"").get("u")||"";try{history.replaceState(null,"","#inspiracion")}catch(e){}r="inspiracion";setTimeout(()=>quickSaveDlg({url:u}),0)}')
rep('const v=VIEWS[r]?r:"hoy";$$("nav.rail a").forEach(a=>{const on=a.dataset.r===v;',
    'const v=VIEWS[r]?r:"hoy";const navR=v==="ficha"||v==="disenar"?"calendario":v==="insp"?"inspiracion":v;$$("nav.rail a").forEach(a=>{const on=a.dataset.r===navR;')
# código nuevo antes del arranque
rep('''        <a href="#calendario" data-r="calendario">Calendario</a></span>''', '''        <a href="#flujo" data-r="flujo" title="Marca → Hooks → Semana → Todo">Estudio</a>
        <a href="#guias" data-r="guias" title="Estilos visuales reutilizables por campaña">Guías visuales</a>
        <a href="#calendario" data-r="calendario">Calendario</a></span>''')
rep('''        <a href="#reel" data-r="reel">Reel</a>''', '''        <a href="#reel" data-r="reel">Reel</a>
        <a href="#video" data-r="video" title="Vista previa, recortes, subtítulos, portada, versiones y exportación">Editor de Reel</a>''')
rep('`<button id="newR">Nuevo Reel</button>`', '`<a class="btn primary" href="#video">Vista previa y video</a><button id="newR">Nuevo Reel</button>`')
code = "\n".join(open(D + f'intel{i}.js', encoding='utf-8').read() for i in [*range(1, 11), 12, 13, 14, 15, 16])
rep('/* ================= Boot ================= */', code + '\n/* ================= Boot ================= */')
rep('  route();\n})();\n</script>', '  route();$("#qsave").onclick=()=>quickSaveDlg();\n})();\n</script>')

# --- Vistas de la sesión del 30 nov (Estilos de edición, Comparar, Publicar video y Aprendizaje).
# Recuperadas del Artifact publicado 1796083204-eb2a; respaldo en la rama claude/recovery-content-hq-1dic.
# Se insertan en el mismo lugar que en la versión publicada para reconstruirla byte por byte.
rep('        <a href="#hoy" data-r="hoy">Hoy</a>', '        <a href="#hoy" data-r="hoy">Hoy</a>\n        <a href="#publicar" data-r="publicar" title="Subir, optimizar, aprobar y publicar un Reel">Publicar video</a>')
rep('        <a href="#video" data-r="video" title="Vista previa, recortes, subtítulos, portada, versiones y exportación">Editor de Reel</a>', '        <a href="#video" data-r="video" title="Vista previa, recortes, subtítulos, portada, versiones y exportación">Editor de Reel</a>\n        <a href="#estilos" data-r="estilos" title="Estilos de edición automática: Viral orgánico, ASMR y POV">Estilos de edición</a>')
rep('        <a href="#panel" data-r="panel">Tablero</a>', '        <a href="#panel" data-r="panel">Tablero</a>\n        <a href="#comparar" data-r="comparar" title="Comparar versiones de un Reel">Comparar</a>\n        <a href="#aprendizaje" data-r="aprendizaje" title="Historial acumulado y patrones de tus Reels">Aprendizaje</a>')
rep('  const ty=S.catType||"";const list=S.catalog.filter(p=>!ty||p.type===ty).sort((a,b)=>a.title.localeCompare(b.title,"es"));\n  const last=S.catalog.reduce((m,p)=>p.catalogDate>m?p.catalogDate:m,"");const reqs=S.requests.filter(r=>r.status!=="importado");', '  const ty=S.catType||"";const list=S.catalog.filter(p=>!ty||p.type===ty).sort((a,b)=>a.title.localeCompare(b.title,"es"));\n  const last=S.catalog.reduce((m,p)=>p.catalogDate>m?p.catalogDate:m,"");const reqs=S.requests.filter(r=>r.status!=="importado"&&r.kind!=="autoedit");')
rep('      catch(err){out.innerHTML=`<p class="err">${esc(MCP_ERR[err&&err.code]||"No se pudo consultar Shopify ("+((err&&err.code)||"error")+").")}</p>`}}});\n', '      catch(err){out.innerHTML=`<p class="err">${esc(MCP_ERR[err&&err.code]||"No se pudo consultar Shopify ("+((err&&err.code)||"error")+").")}</p>`}}});\n' + open(D + 'intel11.js', encoding='utf-8').read())
# Aprobación oficial: toda pieza que cambie después de aprobarla vuelve a revisión (intel12.js)
rep('function touch(it,immediate){it.updatedAt=', 'function touch(it,immediate){approvalGuard(it);it.updatedAt=')
# --- Content HQ en el teléfono (intel13.js + movil.css): barra inferior, Inicio, Reels, agenda y comparar una por una.
rep('</style>', open(D + 'movil.css', encoding='utf-8').read() + '</style>')
rep('function route(){let r=(location.hash||"#hoy").slice(1);', 'function route(){let r=(location.hash||(isMobile()?"#inicio":"#hoy")).slice(1);')
rep('VIEWS[v](main);main.focus?.()}', 'VIEWS[v](main);main.focus?.();mTabsSync(v)}')
rep('  route();$("#qsave").onclick=()=>quickSaveDlg();', '  mInit();route();$("#qsave").onclick=()=>quickSaveDlg();')
# --- Republicar con permiso (intel14.js + republicar.css): fotos originales autorizadas, permiso, vista previa y aprobación.
rep('</style>', open(D + 'republicar.css', encoding='utf-8').read() + '</style>')
rep('<a href="#carrusel" data-r="carrusel">Carrusel</a>', '<a href="#carrusel" data-r="carrusel">Carrusel</a>\n        <a href="#republicar" data-r="republicar" title="Fotos originales autorizadas, sin modificar">Republicar</a>')
# Los carruseles de fotos originales no pasan por el editor de diseño (no se redibujan ni recomprimen)
rep('const list=S.items.filter(i=>i.type==="carrusel");', 'const list=S.items.filter(i=>i.type==="carrusel"&&!(i.originalMedia||[]).length);')
# --- «+ Nueva publicación»: un solo punto de entrada (fotos propias, inspiración, carrusel con plantillas o Reel)
rep('<button class="qsave primary" id="qsave" type="button">+ Guardar inspiración</button>', '<a class="btn qnew" href="#nueva">+ Nueva publicación</a><button class="qsave primary" id="qsave" type="button">+ Guardar inspiración</button>')
rep('<a href="#carrusel" data-r="carrusel">Carrusel</a>', '<a href="#nueva" data-r="nueva" title="Subir mis fotografías, desde una inspiración, carrusel o Reel">Nueva publicación</a>\n        <a href="#carrusel" data-r="carrusel">Carrusel</a>')
open(p, 'w', encoding='utf-8').write(s)
print('ok', len(s))
