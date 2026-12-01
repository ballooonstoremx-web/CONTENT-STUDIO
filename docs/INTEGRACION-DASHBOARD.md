# Integrar «+ Nueva publicación» en el Content HQ que usas (plan, 1 dic 2026)

**Estado:** plan. No se modificó el Artifact publicado ni tus datos.

## De dónde a dónde

- **Versión publicada hoy:** `1796083204-eb2a`. Comprobado el 1 dic: no cambió. Su respaldo exacto está en `claude/recovery-content-hq-1dic` (`3eb0d3d`).
- **Versión nueva:** `claude/content-hq-republicar`. **Suma** todo lo anterior, sin quitar nada:

| Commit | Qué agrega |
|---|---|
| `b36c69a` | Aprobación única con huella, publicación segura, ZIP de Reels corregido y motor de Reels |
| `ce2f233` | Versión para iPhone: barra inferior, Inicio, Reels, Comparar y agenda |
| `508c00f` | Republicar con permiso |
| `2c16dc2` | «+ Nueva publicación» y «Subir mis fotografías» |
| siguiente | Reglas de Instagram: solo JPG y proporción de la primera foto |

Las pruebas `test_build`, `test_recuperado*` y `movil` comprueban que siguen todas las pantallas publicadas (37 vistas) y que el escritorio no cambia.

## Compatibilidad con tus datos reales

- **Mismas colecciones de datos.** Solo hay **campos nuevos** en las tarjetas (`originalMedia`, `rights`, `pubNetworks`, `pubAt`, `cropAck`, `origin`) y en la Biblioteca (`sha256`, `rights`, `usedIn`). No hace falta migrar nada.
- **Huellas de aprobación:** los campos nuevos solo cuentan si existen. Las piezas ya creadas conservan su huella.
- **Piezas aprobadas con el sistema anterior** (`approved` / `terminado` sin huella): se respetan tal cual.
- **Permisos de la página:** los mismos que hoy (`assets`, `db`, `downloads`, `mcp` de solo lectura y `sample` con imágenes). Al volver a publicar sin tocar `capabilities`, se conservan. **No hace falta ningún permiso nuevo** hasta el envío a Metricool.

## Pasos (cada uno con tu autorización)

1. **Revisión:** Pull Request en borrador de `claude/content-hq-republicar` hacia `claude/content-hq-mvp`, sin fusionar hasta que lo apruebes.
2. **Antes de publicar:** leer el Artifact publicado. Si cambió desde `eb2a`, respaldarlo en una rama `claude/recovery-*` nueva y llevar sus cambios a `web/src`.
3. **Construir y probar:** `python3 web/src/build.py` desde el commit aprobado, suite completa y vista previa para ti.
4. **Publicar en el mismo enlace:** tus datos viven con el Artifact y no se tocan.
5. **Prueba en tu iPhone con tus datos reales, sin aprobar ni programar nada:** Inicio, Calendario, una ficha y «+ Nueva publicación» hasta antes de crear.
6. **Si algo falla:** volver a publicar el respaldo `3eb0d3d`. Los datos siguen compatibles porque solo se agregaron campos.

## Uso diario en el iPhone

Abre el enlace del Artifact en Safari, con tu sesión de claude.ai, y toca Compartir › «Agregar a pantalla de inicio». Content HQ queda como un ícono, con tus datos reales y acceso privado.
