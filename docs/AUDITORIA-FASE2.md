# Auditoría y fase 2 (2 dic 2026) · rama `claude/content-hq-metricool-v2`

Base: `bae7f87`, la versión publicada. Nada de esta rama está publicado.

## Qué existía, qué faltaba y qué se hizo

| Área | Ya existía | Incompleto o con error | Hecho en esta rama |
|---|---|---|---|
| Programar en Metricool | Aprobación con huella, autorización, textos por red, copias aprobadas, envío y verificación (solo simulado) | Sin forma real de subir fotos; sin protección contra duplicados ni envíos interrumpidos; «error» sin salida | Diseño real (página + procesador de Claude Code), clave anti-duplicados, bloqueo, adopción, «Comprobar en Metricool», motivo de error, confirmación de publicado por analítica · `docs/METRICOOL-PROGRAMAR.md` |
| Estados | 5 estados | Una pieza **solo autorizada** se mostraba como «Programado» | 7 estados: borrador, por aprobar, aprobado, pendiente de envío, programado, publicado, error |
| Nueva publicación + Biblioteca | Subida con SHA-256 y sin duplicados (asistente) | Fotos subidas desde Biblioteca: **sin huella** y con medidas en otro campo, así que Instagram no comprobaba su proporción y la verificación fallaba | Al elegirlas se registran su huella y medidas (el archivo no se toca) |
| Biblioteca | Subida | HEIC sin tipo (computadora) rechazado; duplicados; archivos de más de 20 MB solo en un navegador, sin aviso | HEIC por extensión, sin duplicados, huella al subir, aviso y bloqueo al programar |
| Rutas de Supabase | Ruta `.jpg` fija | Los PNG se subían como `.jpg` | Extensión real y ruta en minúsculas |
| Subida a Supabase | `subir_media.py` (copia registrada del motor; no se modifica) | Sin comprobar el archivo subido; un reintento fallaba | Nuevo `engine/metricool/subir_archivo.py` con `--sha256`: compara antes y después; reutiliza solo si la huella coincide |
| Competencia | Importar desde Metricool y observaciones manuales | Sin patrones ni nivel de evidencia; Metricool tiene **0 competidores** configurados | Patrones de hooks por tipo (sin copiar textos), nivel Comprobado / Dato público / Hipótesis, «Idea para Balloon Store» |
| Banco de ideas | Ideas con evidencia, aprobación y «Todos los formatos» (Reel, carrusel, Stories, copies y email) | Sin estructuras de hooks ni preguntas de clientes | 21 estructuras con redacción propia y productos reales del catálogo; preguntas reales con canal y fecha, y conteo de repeticiones |
| Análisis | Diagnóstico con Metricool | Sin una decisión clara de qué repetir o dejar | «Qué repetir, mejorar o dejar», con reglas explícitas y evidencia |
| Investigador semanal | Referencias, metas, ideas y plan | — | Sin cambios: usa las mismas fuentes |

## Pruebas

`tests/test_metricool_v2.py`, que ejecuta `tests/e2e/metricool_v2_e2e.mjs` (30 comprobaciones), más la suite completa.
