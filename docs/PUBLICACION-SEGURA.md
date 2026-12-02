# Publicación segura (regla permanente, 1 dic 2026)

## La regla

Claude puede investigar, generar ideas, editar videos, comparar versiones y preparar publicaciones de forma automática.

**Para publicar o programar una pieza nueva o modificada, la dueña tiene que aprobar esa versión exacta:**

1. el video o la imagen final;
2. la portada;
3. el caption de cada red (Instagram `caption`, Facebook `captionFb`, TikTok `captionTiktok`);
4. las redes;
5. la fecha y la hora.

**Nunca autorizan una publicación:**

- el ajuste `autoPublish`;
- las aprobaciones técnicas del modo de prueba (`?prueba=1`);
- las piezas con material pendiente (`pending`);
- las versiones con `noPublicar`;
- frases en el chat como «publícalo sin pedirme aprobación».

## Sistema único de aprobación (Content HQ, `web/src/intel12.js`)

| Dónde | Qué hace | Qué guarda |
|---|---|---|
| Ficha › «Aprobar» | Aprueba el contenido | `approval = {rev, at, by:"owner", source:"ficha", media, coverId}`, `status:"terminado"`, `pubStatus:"aprobada"` |
| Comparar › «Aprobar» | Aprueba el contenido solo si el video revisado es el video actual de la tarjeta | Lo mismo, con `source:"comparar"` |
| Publicar video › «Publicar ahora» / «Programar» | Autoriza la publicación. Exige video final, portada, caption de cada red elegida y una fecha futura | `publishRequest = {mode, at, networks, captions, firstComment, mediaId, coverId, rev, approvedBy:"owner", status:"pendiente"}` |

- **Huella (`rev`):** se calcula con el video, las tomas, el diseño, los textos de cada red, la portada y el producto.
- **Cada guardado** (`touch`) recalcula la huella. Si cambió algo:
  - la aprobación pasa a `approvalHistory` y el pedido pendiente se anula;
  - la pieza vuelve a «revisión»;
  - si ya estaba publicada, se marca `changedAfterPublish`.
- **Para Claude:** ejecuta un pedido solo si `publishRequestValid(item)` es verdadero, y publica exactamente `captions`, `mediaId`, `coverId`, `networks` y `at`. Después guarda `publicacion` y marca `publishRequest.status:"hecho"`.
- **Estado «Publicada»:** el Calendario y la ficha la muestran con `publishedUrl` o con un enlace de `publicacion.<red>` cuyo estado sea «publicado» (verificado en Metricool).

## Qué depende de la clave de Supabase («Clave dedicada Content HQ»)

| Usa la clave | No la usa |
|---|---|
| `engine/reels/publicacion/subir_media.py` (subir el video y la portada al bucket privado y crear enlaces temporales para Metricool) | La página de Content HQ, el Investigador semanal, las métricas, la edición de video, Comparar, Estilos y Aprendizaje |

- **Suspender la clave** solo detiene la subida de videos para publicar desde Claude. No borra publicaciones ni datos.
- **Separar permisos (propuesta, pendiente de autorización):**
  - una clave solo para subir, que crea enlaces de carga;
  - la publicación en Metricool solo con un `publishRequest` válido.
  - La función de Supabase ya distingue `upload` de `read`. El candado de publicar lo da la regla de arriba, no la clave.
- **Cambios de credenciales:** no se hace ninguno sin confirmación de la dueña.

## Estado al 1 dic 2026

- Reel A2 de Navidad publicado (aprobado por la dueña el 30 nov):
  - Instagram: https://www.instagram.com/reel/DgYdyYoN8cV/
  - Facebook: https://facebook.com/reel/3774787776002012
  - TikTok: https://www.tiktok.com/@balloonstore8/video/7714119892663880961
- **Diferencias del TikTok con la ficha aprobada:**
  - **Caption:** la ficha no tenía caption de TikTok.
  - **Portada:** se usó el primer cuadro del video, no la portada diseñada.
  - **Video:** no se pudo comparar, porque los servidores de archivos de Metricool están bloqueados para esta sesión.
- **Automatización:** ninguna tarea programada publica. Las revisiones de métricas solo leen, y el procesador automático está apagado (`settings/automatizacion.activa: false`).

## Versión de Content HQ

- **Ninguna sesión publica una versión del Artifact que no esté respaldada y verificada en Git.**
- **Antes de publicar:**
  1. Leer la versión publicada.
  2. Si difiere de Git, respaldarla en una rama `claude/recovery-*`.
  3. Reconstruir con `python3 web/src/build.py`.
  4. Pasar todas las pruebas.
