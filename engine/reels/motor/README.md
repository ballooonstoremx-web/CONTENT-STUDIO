# Motor de edición de Reels · Balloon Store

Edición automática de videos donde se muestran productos uno tras otro.

## Estilos disponibles (`../estilos/estilos.json`)

| Clave | Nombre | Basado en |
| --- | --- | --- |
| `viral_organico` | Viral orgánico | A2 (30 nov 2026) |
| `asmr` | Satisfying / ASMR | A3 |
| `pov` | Tendencia POV | A4 |

## Uso

```bash
python3 auto_edit.py VIDEO.mp4 --estilo todos --tema Navidad --fonts <fuentes> --logo logo.png --salida <carpeta>
```

Genera, por estilo: MP4 con música, MP4 sin música, portada, timeline editable (JSON) y `reporte.json`, que incluye los productos detectados y la verificación de que los textos no tapan el producto.

## Cómo detecta los productos

1. Busca los tramos en los que la imagen está quieta.
2. Considera "producto nuevo" un tramo quieto cuando antes hubo un movimiento grande (pico ≥ 8, que es el producto saliendo del cuadro) y cambió más de 10 % de la imagen. Así, una mano quieta o un acomodo pequeño no cuentan como producto.
3. Un último cambio con los mismos colores que el anterior se toma como reacomodo y se descarta.
4. Cada transición empieza cuando la mano entra al cuadro (máximo 2.6 s; si la mano tarda más, se toman solo los últimos 1.6 s).

Probado con el video del 30 nov: detecta los 7 globos y los 6 destapes igual que el análisis manual.

**Limitaciones:** necesita al menos 2 productos mostrados uno tras otro con la cámara fija. Revisa siempre el resultado antes de publicar.

## Archivos

- `render.py`: renderizador (cortes, rampas de velocidad, zoom uniforme, textos nativos, emojis, portada).
- `audio.py`: música original sintetizada, efectos y sonido natural limpio sincronizado con los cortes.
- `check_overlap.py`: verificación de que los textos no tapen el producto.

La carpeta `2026-11-30-navidad-pila/` conserva la copia exacta del motor que produjo esas versiones.

## Pedidos desde Content HQ ("procesa mis pedidos de edición de Content HQ")

En Content HQ → **Estilos de edición**, la dueña elige un video de la Biblioteca y los estilos. La página guarda un documento en la colección `requests` con `kind: "autoedit"`, `status: "pendiente"`, `assetId`, `styles`, `tema`, `hook` y `final`. La página no puede renderizar video por sí misma; el render lo hace una sesión de Claude Code:

1. Leer los pedidos pendientes: `requests` donde `kind == "autoedit"` y `status == "pendiente"`.
2. Descargar el video con `Artifact read` (`path` = `assetId`).
3. Correr `auto_edit.py` con los estilos pedidos (`--estilo`, `--tema`, `--hook`, `--final`).
4. Revisar el resultado (hoja de cuadros + `reporte.json`). Si hay textos sobre el producto (> 2 %) o la detección se equivocó, ajustar antes de subir.
5. Subir los MP4 (con y sin música) y las portadas como assets, crear sus documentos en `media` (etiquetas `reel-final` o `sin-musica`) y una tarjeta en `items` con `status: "revision"`.
6. Marcar el pedido con `status: "listo"` y una `note` breve.

Nunca publicar en redes: la aprobación y la publicación las hace la dueña.

## Vista "Comparar" en Content HQ

Lee documentos de `settings` con `kind: "comparativa"` (no de `reports`, porque la sección Semanal asume que todo reporte es semanal). Cada versión lleva `mediaId`, `noMusicId`, `itemId`, `scores` (estimaciones, no métricas reales), `overlapPct`, `firstMotion` y `recommended`.
