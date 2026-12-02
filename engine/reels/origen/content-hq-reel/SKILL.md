---
name: content-hq-reel
description: Flujo predeterminado de Balloon Store para Reels. Úsalo cuando la dueña sube un video original y pide "Optimiza este video para hacerlo viral y publícalo", "optimízalo para ventas", "publica/programa este Reel", "procesa mis pedidos de Content HQ" o "analiza los resultados" de un Reel. Analiza, edita con los estilos probados, genera portada, copy, hashtags y comentario fijado, elige horario con Metricool, sube el video a Supabase (función content-hq-media), publica con Metricool tras aprobación, verifica enlaces, mide y aprende.
---

# Content HQ · Reel de principio a fin

Quién pide esto: la dueña de Balloon Store. No es programadora. Explícale todo paso a paso y en lenguaje sencillo, en español de México.

## Dónde vive cada cosa

| Qué | Dónde |
| --- | --- |
| Panel Content HQ | Artifact https://claude.ai/artifact/4Qa5AbTQRTHzo8MzABvcrc. Base de datos: `items` (tarjetas), `media` (archivos), `requests` (pedidos de la página), `settings` (`publish-policy`, `edit-styles`, comparativas con `kind:"comparativa"`). **Nunca** escribir comparativas en `reports`, porque rompe la sección Semanal |
| Motor de edición | `content/reels/motor/` (`pipeline.py`, `auto_edit.py`, `render.py`, `audio.py`, `check_overlap.py`, `subir_media.py`, `setup.sh`) |
| Estilos | `content/reels/estilos/estilos.json` (`viral_organico`, `ventas`, `asmr`, `pov`) |
| Publicación | `content/reels/motor/PUBLICACION.md`. Función Supabase `content-hq-media` y bucket privado `content-hq-media` del proyecto `zxceaoiujexosmmjtzrt` |
| Credencial | "Network secret" del entorno Default (encabezado `x-content-hq-key`, sin prefijo). La agrega el proxy; nunca está en archivos ni en memoria. **Nunca pedir ni usar `service_role`** |
| Metricool | brandId `5049598`, zona `America/Mexico_City`. Redes: Instagram `balloonstoremx`, Facebook, TikTok `balloonstore8` |
| Caso de referencia | Reel A2 del 30 nov 2026: `content/reels/2026-11-30-navidad-pila/` (`GUIA.md`, `GUIA_RONDA2.md`). Tarjeta `items/nav30-a2-viral-organico` |

## Reglas que no se rompen

- **Los globos no se modifican.** Solo cortes, velocidad y zoom uniforme (máx. ~1.17x). Sin IA generativa sobre el producto ni cambios de color, forma, texto o proporciones.
- **Música:** solo la original de `audio.py` (uso comercial libre) o ninguna. Siempre se entrega también la copia SIN MÚSICA, para que la dueña pueda poner audio en tendencia desde Instagram.
- **Nada de publicidad pagada:** sin `boost`, sin promoción y sin gastos.
- **No inventar** métricas, existencias, precios ni tendencias. Lo que no se pueda verificar se dice.
- **No duplicar:** antes de publicar o programar, revisa `getScheduledPosts` y la tarjeta en Content HQ. Antes de programar revisiones de métricas, revisa `list_triggers`.
- **Credenciales:** ninguna en GitHub, archivos, Content HQ ni memoria.

## Aprobación (obligatoria salvo autorización expresa)

Se publica sin preguntar **solo** si se cumple una de estas condiciones:

- (a) `settings/publish-policy.autoPublish == true` en Content HQ (interruptor "Publicar sin pedirme aprobación"), o
- (b) el mensaje actual dice expresamente que publique sin revisar, por ejemplo "publícalo sin pedirme aprobación".

En cualquier otro caso, incluido "Optimiza este video para hacerlo viral y publícalo":

1. Termina la edición.
2. Muestra la previsualización: MP4 con `SendUserFile`, portada y copy.
3. Marca la tarjeta en "Pendiente de aprobación".
4. Pregunta una sola vez: "¿La publico ahora o la programo para [hora]?"

Cuentan como aprobación: la respuesta afirmativa de la dueña en el chat, o los botones "Publicar ahora" / "Programar" de Content HQ (`items/<id>.publishRequest` con `approvedBy:"owner"`).

## Procedimiento

### 1. Preparar y analizar

```bash
bash content/reels/motor/setup.sh
```

Instala fuentes, emoji y logotipo en `~/.cache/content-hq`; tarda menos de 1 minuto.

- El video llega como archivo adjunto del chat (en `/root/.claude/uploads/...`) o como pedido de Content HQ (`requests`, `kind:"autoedit"`). En ese caso se descarga con `Artifact read` usando `path` = `assetId`.
- Copia el original a la carpeta de trabajo de la sesión. El original nunca se modifica.

### 2. Investigar (sin inventar)

- **Aprendizaje acumulado:** lee primero `settings/aprendizaje-resumen` en Content HQ (vista "Aprendizaje"). Se genera con `content/reels/aprendizaje/aprendizaje.py` a partir de `historial_instagram.json` (55 Reels reales, jun-nov 2026) y de `settings/aprendizaje-propios`. Usa sus `senales` (patrones con 3 Reels o más) para elegir categoría, gancho, llamado a la acción y horario. Las `hipótesis` son solo ideas.
- **Métricas propias recientes:** si el resumen tiene más de 30 días, consulta `getAnalyticsDataByMetrics` de Metricool (reels: IGRE02, 03, 06, 23, 11, 24, 28, 30, 21, 12, 07, 10) y vuelve a generar el resumen.
- **Aprendizajes:** campo `aprendizaje` de las tarjetas publicadas en Content HQ y `resultados_reales` en `estilos.json`.
- **Tendencias:** si hace falta, búsqueda web breve (Firecrawl). Cita solo lo que encuentres.

### 3. Elegir el gancho

- Escribe de 5 a 10 ganchos y elige 1 según el punto anterior.
- Patrón ganador al 30 nov 2026: producto atractivo desde el segundo 1, pregunta corta, nada de "SPOILER" ni "Comenta CATÁLOGO".
- Usa `--hook "..."`; para cortar en dos líneas, usa una coma o `|`.

### 4 y 5. Editar y optimizar

```bash
python3 content/reels/motor/pipeline.py VIDEO.mp4 --objetivo viral|ventas --tema "<tema>" --hook "<gancho>" --salida <dir>
```

- `viral` usa el estilo Viral orgánico (A2). `ventas` usa el mismo ritmo y cierra con tarjeta de marca y "Escríbenos por WhatsApp".
- Genera: MP4, MP4 sin música, portada, timeline JSON editable, `hoja_cuadros.jpg` y `resultado.json` (detección, textos sobre el producto y control técnico).
- **Revisa antes de seguir:**
  - Mira `hoja_cuadros.jpg` con Read.
  - `textos_ok` debe ser verdadero (≤ 2 % del texto sobre el producto).
  - Cero cuadros negros.
  - Volumen entre −16 y −13 LUFS.
  - El loop debe verse sin costura (compara el primer y el último cuadro).
  - Corrige solo lo indispensable.
- Si la detección no encuentra al menos 2 productos (por ejemplo, un video de un solo producto o con cámara en movimiento), avisa y propone otro tratamiento. No fuerces el estilo.
- Si el video original pesa más de 50 MB al subirlo, recomprime el MP4 final (`-crf 22 -maxrate 5M`) sin cambiar la edición.

### 6. Portada y textos

- **Portada:** `*_portada.jpg` (gancho en la zona central segura).
- **Copy de Instagram:** 2 a 4 líneas, una pregunta que invite a comentar, palabras clave (globos, el tema, decoración, fiestas) y 4 o 5 hashtags.
- **Copy de Facebook:** el mismo, sin hashtags.
- **Copy de TikTok:** corto, en minúsculas y con 4 hashtags.
- **Primer comentario (Instagram):** suave y sin precios, por ejemplo: "Si quieres alguno para tu decoración o tu tienda, escríbenos por WhatsApp y te confirmamos existencias 🎈".
- Sin guiones largos ni frases de anuncio.

### 7. Horario

- `getBestTimeToPostByNetwork` (instagram, facebook, tiktok) para el día.
- "Publicar ahora" = hora actual + 2 minutos.
- Si la dueña no indica hora, propón la mejor del día. Referencia de tus datos: pico a las 10:00, después 12:00 y 18:00. En TikTok, 18:00.

### 8. Subir a Supabase (solo después de la aprobación)

```bash
python3 content/reels/motor/subir_media.py <video.mp4> --ruta reels/AAAA-MM-DD/<nombre>.mp4 --horas 6
python3 content/reels/motor/subir_media.py <portada.jpg> --ruta portadas/AAAA-MM-DD/<nombre>.jpg --horas 6
```

- Antes de subir, prueba la conexión: POST a `https://zxceaoiujexosmmjtzrt.supabase.co/functions/v1/content-hq-media` con `{"action":"test","path":"pruebas/diagnostico.mp4"}`. Debe responder **400 «Acción no permitida»**.
- Si responde 401: la credencial del entorno no coincide con `CONTENT_HQ_KEY`. Explícalo y, solo si la dueña lo pide, abre `request_credential` (host `zxceaoiujexosmmjtzrt.supabase.co`, encabezado `x-content-hq-key`, sin prefijo). No modifiques la función ni el bucket.
- Las rutas van en minúsculas y no se repiten, porque la función no sobrescribe.
- Comprueba que el enlace de lectura (`readUrl`) descargue el archivo completo, con la misma SHA-256.

### 9. Publicar con Metricool

- Una publicación **por red**: Instagram `type:"REEL"` con `firstCommentText`; Facebook `type:"REEL"`; TikTok `privacyOption:"PUBLIC_TO_EVERYONE"`.
- Campos: `media:[readUrl]`, `videoThumbnailUrl:` portada (solo Instagram y Facebook), `autoPublish:true`, `draft:false`.
- Sin `boost`. Marca `isAiGenerated:false` (el producto es real).
- Metricool copia el video a sus servidores en la misma solicitud.

### 10. Verificar

- `getScheduledPosts` → `status:"PUBLISHED"` y `publicUrl` por red.
- Abre el enlace de Instagram con Firecrawl para confirmar el copy y que sea público. Facebook no se puede abrir así: di que la confirmación es de Metricool.
- Si una red falla, da el motivo exacto, sigue con las demás y no dupliques.

### 11. Registrar y medir

- **En Content HQ**, tarjeta `items/<id>`:
  - `status:"terminado"`;
  - `publicacion` por red: `metricoolId`, `uuid`, `estado`, `enlace` y hora real;
  - `aprendizaje`: `hook`, `estructura`, `duracion_s`, `estilo`, `musica`, `horario` y `copy`.
  - Los archivos van a `media` con etiquetas `reel-final`, `sin-musica` y `portada`.
- **Revisiones de métricas:** crea `seguimiento.plan` = lista de `{checkpoint, due, done:false}` a 1 h, 3 h, 6 h, 24 h, 48 h y 7 días de la hora real. Las ejecuta el procesador automático (`PROCESADOR.md`), así que **no uses `send_later`** para Reels nuevos. Si la dueña pide la revisión de 30 min, hazla tú en la misma conversación.
  - Cada revisión guarda **solo métricas reales**, con su hora de consulta, en `seguimiento["<checkpoint>"]`.
  - Lo que Metricool no da por publicación se marca "no disponible": alcance de no seguidores, nuevos seguidores, visitas al perfil, clics y ventas.
  - Desde las 24 h, compara con `settings/aprendizaje-resumen` (mediana de alcance y de vista >3 s).
  - El Reel del 30 nov (`nav30-a2-viral-organico`) ya tiene sus revisiones con `send_later`: no le agregues `seguimiento.plan`.

### 12. Aprender

En la revisión de 7 días:

- Escribe `aprendizaje.resultados` (números reales) y `aprendizaje.conclusiones` (separando hechos de hipótesis).
- Agrega `resultados_reales` al estilo usado en `estilos.json` y haz commit.
- Actualiza la nota de memoria `content-hq-autoedit` con una línea del aprendizaje (sin datos personales ni credenciales).

## Sistema de aprendizaje (reglas)

- **Historial acumulado:**
  - En el repositorio: `content/reels/aprendizaje/historial_instagram.json` (Reels anteriores).
  - En Content HQ: `settings/aprendizaje-propios.registros` (Reels hechos con este sistema).
  - Cada registro: gancho, estilo, vistas, alcance, tiempo medio, vista >3 s, salto, compartidos, guardados, comentarios, fecha y hora, categoría, duración, ritmo y si fue pagado.
- **Cómo se resume:** con medianas. Un grupo de menos de 3 Reels es hipótesis. Orgánico y pagado se comparan por separado.
- **Las plantillas (`estilos.json`) no se cambian solas:**
  - Solo se proponen cambios en `propuestas_de_plantilla`, cuando hay 3 Reels propios o más del mismo estilo.
  - La dueña aprueba el cambio, y entonces se hace en una rama y una solicitud de cambios (pull request).

## Pedidos desde la página ("procesa mis pedidos de Content HQ")

Un procesador automático (tarea programada de Claude Code) revisa Content HQ cada hora de 8:00 a 22:00, hora del centro de México, siguiendo `PROCESADOR.md`. Cuando la dueña lo pide en el chat, sigue ese mismo archivo.



Lee `requests` donde `kind=="autoedit"` y `status=="pendiente"`; cada pedido trae `objetivo` (`viral` o `ventas`), `assetId`, `tema`, `hook` y `final`.

1. Ejecuta los pasos 1 a 7.
2. Sube los resultados a la Biblioteca (assets del artifact y documentos `media`).
3. Crea la tarjeta en `items` (`type:"reel"`, `status:"revision"`) con `title`, `caption`, `captionFb`, `firstComment`, `hook`, `suggestedAt` (`AAAA-MM-DDTHH:MM`, hora de México) y los IDs de `media` en `finalMediaId`, `noMusicMediaId` y `coverMediaId`. Así aparece en la sección **Publicar video** con su video, copy y botones.
4. Marca el pedido como `listo`.

Para publicar, revisa `items` con `publishRequest.approvedBy=="owner"` y `publishRequest.status=="pendiente"`:

- `mode:"now"`: publica.
- `mode:"schedule"` con `at`: programa en Metricool para esa hora.

Después, pon `publishRequest.status:"hecho"` y registra los enlaces. Si `publishRequest.at` ya pasó cuando lo procesas, pregunta a la dueña antes de publicar.

La sección **Publicar video** de Content HQ (`#publicar`) muestra los 7 pasos: Subir video, Optimizar para viralidad / ventas, Previsualizar, Publicar ahora, Programar y Analizar resultados (lee `publicacion` y `seguimiento`). El interruptor guarda `settings/publish-policy` y está apagado por defecto.
