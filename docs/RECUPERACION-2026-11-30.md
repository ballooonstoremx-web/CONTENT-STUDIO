# Recuperación de Content HQ publicado (30 nov 2026)

Rama de respaldo **solo local**: `claude/recovery-content-hq-nov30`. Parte de `dc23317` (versión 15).

- Sin push ni merge.
- La rama de trabajo (`claude/content-hq-mvp`) y el Artifact no se tocaron.

## Qué se recuperó

- **Origen.** El Artifact `4Qa5AbTQRTHzo8MzABvcrc`, versión `1796064417-d7d5`. Es una sola página, sin archivos separados.
  - Archivo publicado: 466,539 bytes (SHA-256 `c9f810e6…`).
- **Envoltorio.** claude.ai agrega al publicar un inicio de 531 caracteres (`<!doctype html>`, `meta` y estilos base) y el cierre `</body></html>`.
  - Ninguno de los dos contiene código de la app.
  - Al quitarlos queda la fuente exacta: `web/content-hq.html`, 463,888 caracteres, SHA-256 `3fd64b84…`.
- **Recuperación completa.**
  - Todo el JavaScript se interpreta sin errores (`node --check`).
  - No hay scripts externos; solo Google Fonts, igual que en la versión 15.
  - **Verificación independiente:** el bloque nuevo es idéntico a `content/reels/motor/content_hq_vistas.js`, que la otra sesión subió al repositorio `balloon-store-designer`, rama `claude/bold-dirac-bqyyw1`. La única diferencia es dónde se corta una llave `};`.
- **Privacidad.** La página no tiene correos, claves, tokens de acceso ni imágenes incrustadas. Las palabras «token» son de diseño, con el mismo conteo que en la versión 15.

## Diferencias con la versión 15 (`dc23317`)

Solo cuatro bloques. Todo lo demás es idéntico.

1. **Menú (Crear):** enlace «Estilos de edición» (`#estilos`).
2. **Menú (Revisar):** enlace «Comparar» (`#comparar`).
3. **Catálogo:** los pedidos con `kind: "autoedit"` ya no se muestran como pedidos de catálogo (una condición agregada).
4. **Bloque nuevo de 58 líneas** («Comparar versiones + Estilos de edición automática»):
   - **`EDIT_STYLES_DEFAULT`:** Viral orgánico (A2), Satisfying / ASMR (A3) y Tendencia POV (A4). Se pueden reemplazar con `settings/edit-styles`.
   - **`VIEWS.comparar`:**
     - Lee comparativas de `settings` con `kind: "comparativa"`.
     - Reproduce todas las versiones desde 0 o solo los primeros 3 s; permite silenciar y descargar cada versión con y sin música.
     - Muestra la recomendada y el porcentaje de texto sobre el globo (límite 2 %).
     - Muestra una tabla de potencial marcada como estimación, la imagen de los primeros 3 s, aprendizajes y un botón «Aprobar».
   - **`VIEWS.estilos`:**
     - Muestra los estilos y el formulario «Pedir una edición»: video de la Biblioteca, estilos, tema, gancho y pregunta final.
     - Guarda un documento en `requests` con `kind: "autoedit"` y `status: "pendiente"`.
     - Rechaza videos que solo existen en el navegador.
     - No publica ni programa.

- **Dependencias:** ninguna nueva. Usa funciones que ya existen (`head`, `esc`, `item`, `mediaById`, `Store.url`, `Store.getBlob`, `saveFile`, `touch`, `uid`, `route`).
- **Lo que se conserva:** todas las funciones de la versión 15 (Guías visuales, Inspiración, Investigador semanal, Calendario, Editor de Reel y las demás).

## Cambios de datos y esquema (los creó la otra sesión; aquí no se modifican)

| Colección | Qué agregó |
|---|---|
| `items` | 7 piezas `nav30-*` (Reels de Navidad del 30 nov). Campos nuevos: `approved`, `estimacion`, `publicacion`, `seguimiento`, `firstComment`, `aprendizaje`. |
| `media` | 21 documentos `nav30-*`: 14 videos y 7 imágenes. Etiquetas nuevas: `reel-final`, `sin-musica`, `comparativa`. |
| `settings` | `cmp-nav30` (`kind: "comparativa"`) y `edit-styles` (`kind: "editStyles"`). |
| `requests` | Nuevo tipo `kind: "autoedit"`. Hoy no hay ninguno. |

- **Sin cambios de estructura:** la versión de la base local (IndexedDB) sigue en 5 y la lista de colecciones no cambia.
- **Publicación registrada:** la pieza `nav30-a2-viral-organico` dice que se publicó en Instagram y Facebook el 30 nov a las 16:21, con TikTok programado para las 18:00. Se hizo desde la otra sesión, con Metricool y una función de Supabase.

## Posibles incompatibilidades

1. **Dos formas de aprobar.**
   - «Aprobar» en Comparar solo cambia `approved` y `approvedAt`.
   - La ficha de la versión 15 aprueba con `status: "terminado"` y `pubStatus: "aprobada"`.
   - Además, Comparar no revisa el material pendiente (`pending`) ni el modo de prueba (`?prueba=1`).
2. **Piezas publicadas.** Las de la otra sesión guardan el enlace en `publicacion.instagram.enlace`, pero el Calendario de la versión 15 usa `publishedUrl`. Por eso aparecen como «Aprobada», no como «Publicada».
3. **Procesamiento de pedidos.** El render de los pedidos de edición no está en Content HQ. Vive en `balloon-store-designer/content/reels/motor/` (`auto_edit.py`, `render.py` y `audio.py`) y lo ejecuta una sesión de Claude Code. No está en este repositorio.
4. **Publicación automática.** `content/reels/motor/PUBLICACION.md` documenta la publicación con `autoPublish: true` vía Metricool y Supabase. Eso contradice la regla de este proyecto: «nunca publicar sin aprobación explícita de la dueña». Debe confirmarlo la dueña antes de integrarlo.

## Funciones que se perderían si se publicara desde `dc23317`

«Estilos de edición», «Comparar» y el filtro de pedidos del Catálogo. Los datos no se perderían, porque están en la base del Artifact, pero esas dos vistas desaparecerían.

## Pruebas (copia aislada: `dc23317` con la página recuperada)

- **Regresión:** las 54 pruebas de la versión 15 pasan con la página recuperada.
- **Nuevas:** `tests/test_recuperado.py`, 3 pruebas con 28 comprobaciones en navegador y datos sintéticos.
  - **Comparar:** vista vacía, comparativa reciente y recomendada, verificación de texto sobre el globo, tabla de estimaciones, aprendizajes, carga de videos, «Solo primeros 3 s», silenciar, descarga sin música, aprobar y quitar la aprobación, y cambio de comparativa. Se documenta que «Aprobar» no cambia `status` ni `pubStatus`.
  - **Estilos:** 3 estilos de fábrica, botón desactivado sin videos, filtro de videos ya editados, sugerencia por duración, validaciones (sin estilos o video solo local) y pedido guardado. También: no hay botones para publicar, los estilos de ajustes reemplazan a los de fábrica y el Catálogo excluye los pedidos de edición.
  - **Persistencia y menú:** los datos se conservan al recargar y aparecen los dos enlaces del menú.
- **Total:** 57 de 57.
- **Nota del entorno:** la prueba `test_intel` necesita `catalog/import/catalogo-balloon-store.json`, que `.gitignore` excluye; se copió solo a la carpeta de prueba.

## Procedimiento seguro para integrar (requiere autorización)

1. **Revisar.** Revisar esta rama y decidir:
   - qué modelo de aprobación vale (recomendado: que «Aprobar» de Comparar use el de la ficha y respete `pending` y el modo de prueba);
   - si se acepta la publicación automática documentada en `balloon-store-designer`.
2. **Integrar en la rama de trabajo, sin tocar `main`:**

   ```bash
   git merge --no-ff claude/recovery-content-hq-nov30
   ```

   No debe haber conflictos: la rama parte de `dc23317`, que es la punta actual de `claude/content-hq-mvp`.
3. **Pasar las fuentes a `intel11.js`.** Las fuentes por módulos (`intel*.js`) viven fuera del repositorio y no incluyen el bloque nuevo. Antes de cualquier cambio futuro hay que pasarlo a `intel11.js` y agregar el enlace del menú en `apply.py`. Si no, el siguiente rebuild lo borraría.
4. **Corregir las incompatibilidades 1 y 2** con pruebas, solo si la dueña lo aprueba.
5. **Probar antes de publicar.** Correr toda la suite; publicar el Artifact solo con aprobación y desde la rama integrada. Antes, comprobar que la versión publicada no cambió desde `1796064417-d7d5`. Si cambió, recuperarla de nuevo.
6. **Subir la rama.** Hacer push de `claude/content-hq-mvp` solo con autorización. El PR sigue en borrador.
