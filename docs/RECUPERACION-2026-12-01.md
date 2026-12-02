# Respaldo de Content HQ publicado (versión 1796083204-eb2a, 1 dic 2026)

Rama de respaldo: `claude/recovery-content-hq-1dic`. Parte de `613bbe8`, el respaldo del 30 nov, que se conserva intacto en `claude/recovery-content-hq-nov30`.

- **Versión respaldada sin cambios.** Esta rama guarda la versión publicada tal cual, **incluidos sus errores**, para poder restaurarla con exactitud.
- **Dónde van las correcciones:** en la rama de integración, no aquí.

## Recuperación

- **Comprobación previa.** Antes de copiar se confirmó que el Artifact seguía en `1796083204-eb2a` (SHA-256 del archivo publicado: `30425e57…`).
- **Fuente exacta.** Se quitaron los 531 caracteres de inicio y el cierre que agrega la publicación. Queda `web/content-hq.html` con SHA-256 `b179973e…`.
- **Código completo.** El JavaScript se interpreta sin errores y no hay scripts externos; solo Google Fonts.
- **Verificación independiente:**
  - Las 4 vistas nuevas coinciden con `balloon-store-designer/main:content/reels/motor/content_hq_vistas.js` (commit `6703873`).
  - Esa copia del repositorio **no incluye** la constante `EDIT_STYLES_DEFAULT`, así que la copia completa es la publicada.
- **Privacidad.** No hay correos, claves, tokens de acceso, imágenes incrustadas ni referencias a Supabase.
- **Conectores que usa la página.** Solo lectura: Metricool (`getBrandSettings` y `getAnalyticsDataByMetrics`) y Shopify (`search_products`). La página no publica ni programa en Metricool.

## Diferencias con `613bbe8` (solo agregados: 88 líneas, ninguna eliminada)

1. **Menú:**
   - «Publicar video» (`#publicar`), primer enlace del menú.
   - «Aprendizaje» (`#aprendizaje`).
2. **Bloque nuevo «Publicar video»:**
   - Pasos: subir el original, pedir la optimización (viralidad o ventas) y revisar.
   - «Publicar ahora» o «Programar» guardan una aprobación en `items[].publishRequest` (`approvedBy: "owner"` y `status: "pendiente"`).
   - Después, una sesión de Claude Code la ejecuta en Metricool. La página no publica.
   - Política `settings/publish-policy`, con `autoPublish: false` por defecto. El interruptor «Publicar sin pedirme aprobación» pide confirmación con `confirm()`.
3. **Bloque nuevo «Aprendizaje»:** muestra `settings/aprendizaje-resumen`, los patrones (solo si hay 3 Reels o más), las dimensiones y los Reels publicados desde Content HQ.

**Datos nuevos (no se modifican aquí):**

- `settings/aprendizaje-resumen`
- `settings/aprendizaje-propios`
- `settings/automatizacion` (`activa: false`)
- Campos en `items`: `publishRequest`, `finalMediaId`, `noMusicMediaId`, `coverMediaId`, `suggestedAt`, `noPublicar`
- `requests` con `objetivo`

## Errores encontrados en la versión publicada

1. **Regresión en el Editor de Reel.**
   - El bloque nuevo declara `function reelFiles(it)`, que **reemplaza** a la función del mismo nombre que ya existía: `async function reelFiles(it)`, usada para exportar el paquete del Reel.
   - Resultado: «Exportar paquete ZIP» en Crear › Reel ya no descarga nada.
   - Lo detectó `tests/test_web` (prueba de extremo a extremo), con el error «Timeout esperando la descarga».
2. **Contrato de la página.** Usa `confirm()`, que el contrato de la app prohíbe (`test_page_contract_and_no_external_scripts`). En un Artifact, los diálogos nativos pueden bloquearse.
3. **Vista Aprendizaje.** Si una fila de dimensiones llega sin el campo `nivel`, la vista falla. Con los datos reales sí viene ese campo.
4. **Tres modelos de aprobación.**
   - La ficha usa `status` y `pubStatus`.
   - Comparar usa `approved`.
   - Publicar video usa `approved` más `publishRequest`.
   - Ninguno guarda la huella exacta de lo aprobado (video, portada, caption, redes y fecha).

## Pruebas (copia aislada: `613bbe8` con la página publicada)

- **Total: 58 de 60 pruebas pasan.**
  - Pasan las 3 nuevas de `tests/test_recuperado_1dic.py` (24 comprobaciones en navegador), las 3 de `tests/test_recuperado.py` y el resto de la regresión.
  - **Fallan 2:** `test_web.test_page_contract_and_no_external_scripts` (por `confirm(`) y `test_web.test_browser_end_to_end_carousel_reel_persistence_and_downloads` (por la regresión de `reelFiles`).
- **Lo que cubren las comprobaciones nuevas:**
  - **Menú:** las 9 vistas tienen su enlace.
  - **Interruptor de publicación sin aprobación:** por defecto, publicar requiere aprobación; activar el interruptor exige confirmación y, si se cancela, sigue desactivado.
  - **Revisión y aprobación en «Publicar video»:**
    - solo aparecen los Reels listos para revisar;
    - sin red elegida o con fecha pasada no se aprueba;
    - «Programar» guarda la aprobación sin publicar, y «Cancelar» la quita.
  - **Pedidos de edición:** se rechaza un video que solo está en el navegador; se acepta la optimización para ventas.
  - **Resultados y Aprendizaje:** los resultados muestran enlaces y estados por red, y Aprendizaje muestra el resumen.
  - **Estabilidad:** las 9 vistas abren sin errores de página.

## Cómo restaurar esta versión exacta

Publicar `web/content-hq.html` de esta rama. Solo con autorización de la dueña.
