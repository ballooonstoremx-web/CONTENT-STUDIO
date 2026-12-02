# Actualización segura del Content HQ que usas (plan, 1 dic 2026)

**Objetivo:** una sola versión oficial. Al terminar quedan **un enlace** (el Artifact de siempre) y **una rama** (`claude/content-hq-mvp`). Las demás ramas quedan solo como respaldo histórico.

## Qué se publicaría

`claude/content-hq-republicar` reúne todo, sin quitar nada:

| Versión | Qué agrega |
|---|---|
| `eb2a` (publicada hoy) | Todas tus pantallas actuales |
| `b36c69a` | Aprobación única, publicación segura y ZIP de Reels corregido |
| `ce2f233` | Versión para iPhone |
| `508c00f` | Republicar con permiso |
| `2c16dc2` | «+ Nueva publicación» |
| `51cbea2` | Reglas de Instagram |
| siguiente | Fotos JPG, PNG y HEIC, con copias compatibles aprobadas por ti |

Las pruebas comprueban que siguen las 37 pantallas publicadas, los Reels (Publicar video, Comparar, Estilos y Aprendizaje), Inspiración y Calendario, y que el escritorio no cambió.

## Tus datos

- **Dónde viven:** en la base de datos del Artifact (inspiraciones, Reels, tarjetas, Biblioteca, ajustes). **Volver a publicar en el mismo enlace no los toca.**
- **Qué cambia:** solo se agregan campos nuevos. No hace falta migrar nada, no se borra ni se renombra nada.
- **Aprobaciones:** las piezas ya aprobadas conservan su estado. Las aprobadas con el sistema anterior se respetan tal cual.
- **Permisos de la página:** los mismos de hoy, que se conservan al publicar sin tocar `capabilities`. Los de Metricool para programar se agregan después, solo con tu autorización.

## Pasos (cada uno con tu autorización)

1. **Respaldo de tus datos.** En Content HQ › **Respaldo** › Exportar, descargas una copia completa. Yo, por mi parte, leo las colecciones solo para contar cuántos registros hay, sin modificar nada ni guardar tus datos en Git.
2. **Revisión del código.** Pull Request en borrador de `claude/content-hq-republicar` hacia `claude/content-hq-mvp`.
3. **Vista previa funcional.** Para computadora y iPhone, con datos de ejemplo (nunca tus datos reales), y suite completa de pruebas.
4. **Comprobar lo publicado.** Leer el Artifact. Si ya no es `eb2a`, respaldarlo en `claude/recovery-*` y llevar sus cambios a `web/src` antes de seguir.
5. **Fusionar y publicar.** Fusionar el Pull Request (con tu aprobación) y volver a publicar el Artifact **en el mismo enlace**, construido desde `claude/content-hq-mvp`.
6. **Comprobar con tus datos.** Abrir el Artifact y contar de nuevo los registros: deben ser los mismos. Revisas en tu iPhone Inicio, Calendario, Inspiración, Reels y «+ Nueva publicación», sin aprobar nada.
7. **Si algo falla:** volver a publicar la versión anterior (respaldo `3eb0d3d`). Tus datos siguen ahí y son compatibles.

## Después

- Todo cambio nuevo sale de `claude/content-hq-mvp`, pasa pruebas y vista previa, y se publica en el mismo enlace. **No más versiones paralelas.**
- **En el iPhone:** Safari › el enlace del Artifact › Compartir › «Agregar a pantalla de inicio».

## Estado al 1 dic 2026 (preparado, sin publicar)

- **Versión publicada:** sigue siendo `1796083204-eb2a`. Su código es idéntico, byte por byte, al respaldo `3eb0d3d` (`claude/recovery-content-hq-1dic`).
- **Respaldo de datos:** se leyeron, sin modificar nada, las 15 colecciones del Artifact. Las que tienen datos son:

  | Colección | Registros |
  |---|---|
  | `items` | 21 |
  | `media` | 26 |
  | `catalog` | 33 |
  | `inspo` | 2 |
  | `reports` | 4 |
  | `settings` | 6 |
  | `series` | 5 |
  | `competitors` | 5 |
  | `metrics` | 2 |
  | `learnings` | 3 |
  | `ideabank` | 1 |
  | `weeks` | 1 |

  `campaigns`, `plans` y `requests` están vacías. El respaldo está fuera de Git y se le entrega a la dueña.
- **Archivos del Artifact:** hay 60 (173 MB), con su SHA-256 en el inventario del Artifact. Se descargarán uno por uno justo antes de publicar. Publicar en el mismo enlace no los borra.
- **Compatibilidad:** la versión nueva, cargada con una copia de esos datos (sin imágenes) en un navegador local de escritorio e iPhone:
  - carga todos los registros;
  - abre las 39 pantallas sin errores;
  - no invalida ninguna aprobación existente;
  - conserva el Reel A2 como «Publicado»;
  - muestra Inspiración, Catálogo, Investigador semanal, Comparar, Aprendizaje, Calendario y Biblioteca.
