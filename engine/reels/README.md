# Motor de edición de Reels (fuente controlada en CONTENT-STUDIO)

- **Qué es:** una copia exacta del motor que creó la sesión del 30 nov en `ballooonstoremx-web/balloon-store-designer`, rama `main`, commit `6703873`.
- **El original:** no se modificó.
- **Verificación:** el origen y el SHA-256 de cada archivo están en `PROVENANCE.json`. Las pruebas de `tests/test_motor.py` comprueban que las copias no cambien.

| Carpeta | Contenido | Estado |
|---|---|---|
| `motor/` | `pipeline.py` (orquestador), `auto_edit.py`, `render.py`, `audio.py`, `check_overlap.py`, `setup.sh`, `README.md` | Activo. **No sube ni publica nada.** |
| `estilos/estilos.json` | Estilos Viral orgánico, ASMR, POV y Ventas | Activo |
| `publicacion/` | `subir_media.py`, `PUBLICACION.md` y la función y el bucket de Supabase | **Solo referencia.** Se usa únicamente con un `publishRequest` válido de la dueña; ver `docs/PUBLICACION-SEGURA.md` |
| `origen/content-hq-reel/` | La skill y el procesador originales, sin cambios | **Inactivos.** Permitían publicar con `autoPublish` o con una frase del chat, y eso ya no vale. La versión activa es `skills/content-hq-reel/SKILL.md` |

## Uso

Desde la raíz del repositorio:

```bash
CONTENT_HQ_CACHE=~/.cache/content-hq bash engine/reels/motor/setup.sh
```

```bash
python3 engine/reels/motor/pipeline.py VIDEO.mp4 --objetivo viral --tema Navidad --salida SALIDA/
```

**`setup.sh`:**

- Descarga fuentes libres (npm, licencia OFL) y el logotipo público desde el CDN de la tienda.
- No usa credenciales.

**Lo que genera el pipeline** en la carpeta de salida:

- el MP4 con música y el MP4 sin música;
- la portada;
- la hoja de cuadros;
- la línea de tiempo editable;
- `reporte.json` y `resultado.json`.

**Requisitos:**

- Python con `numpy` y `Pillow` (`requirements.txt`).
- `ffmpeg` y `ffprobe`.
- `npm`, solo la primera vez.
