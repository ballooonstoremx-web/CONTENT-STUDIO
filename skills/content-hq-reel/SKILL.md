---
name: content-hq-reel
description: Flujo de Reels de Balloon Store en Content HQ. De un video original a un Reel optimizado (viralidad o ventas), listo para que la dueña lo apruebe. Úsalo cuando la dueña suba un video y pida optimizarlo, preparar o publicar un Reel, o «procesa mis pedidos de Content HQ». Publica solo con una autorización válida de la dueña por pieza y versión.
---

# Reels de Content HQ (versión controlada de CONTENT-STUDIO)

Adaptado de `engine/reels/origen/content-hq-reel/SKILL.md` (balloon-store-designer, commit `6703873`). El cambio es uno: **se quitaron todas las formas de publicar sin aprobación.** La regla permanente de la dueña está en `AGENTS.md` y `docs/PUBLICACION-SEGURA.md`, y tiene prioridad sobre este archivo.

## Qué puede hacer Claude solo

1. **Leer los pedidos.** En Content HQ, colección `requests` con `kind:"autoedit"` y `status:"pendiente"`. Descargar el video con Artifact read (`path` = `assetId`).
2. **Editar.** `python3 engine/reels/motor/pipeline.py VIDEO.mp4 --objetivo viral|ventas --tema … --salida …` (antes, `bash engine/reels/motor/setup.sh`).
3. **Revisar el resultado.** Usar `hoja_cuadros.jpg` y `resultado.json`. Si `textos_ok` es falso, o si la detección de productos falla, corregir antes de entregar.
4. **Entregar para revisión.**
   - Subir el MP4 (con y sin música) y la portada como assets de Content HQ, con documentos en `media` (etiquetas `reel-final` y `sin-musica`).
   - Crear una tarjeta en `items` con `status:"revision"` y estos campos: `finalMediaId`, `noMusicMediaId`, `coverMediaId`, `caption`, `captionFb`, `captionTiktok`, `firstComment`, `hook` y `suggestedAt`.
   - Marcar el pedido como `status:"listo"`.

Claude también puede investigar resultados en Metricool, en solo lectura, y actualizar `aprendizaje`.

## Publicar (solo con autorización válida)

1. **Comprobar la autorización.** Solo se publica una tarjeta con `publishRequest.approvedBy:"owner"` y `status:"pendiente"`, y únicamente si `publishRequestValid(item)` es verdadero (ver `web/src/intel12.js`):
   - la huella `rev` coincide con la versión actual;
   - coinciden el video, la portada y los captions;
   - no hay pendientes ni `noPublicar`.
2. **Publicar exactamente lo aprobado:** `publishRequest.networks`, `captions[red]`, `mediaId`, `coverId` y la fecha y hora `at`. Nada más.
3. **No duplicar.** Antes, revisar `getScheduledPosts`.
4. **Subir el video.** Para la subida temporal, ver `engine/reels/publicacion/PUBLICACION.md`. La portada aprobada va en cada red que la acepte.
5. **Registrar.** Guardar `publicacion` por red (`metricoolId`, `estado`, `enlace`) y marcar `publishRequest.status:"hecho"`.

**Nunca autorizan una publicación:**

- `autoPublish`;
- la aprobación técnica del modo de prueba;
- una frase en el chat;
- una tarjeta aprobada que cambió después;
- versiones alternativas (`noPublicar`).

Si falta algo de la lista (por ejemplo, el caption de TikTok), no publiques: pídeselo a la dueña.
