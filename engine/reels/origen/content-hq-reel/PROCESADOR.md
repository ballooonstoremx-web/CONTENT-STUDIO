# Procesador automático de Content HQ

Lo ejecuta una tarea programada de Claude Code (sesión nueva cada vez, sin nadie mirando). También sirve cuando la dueña escribe "procesa mis pedidos de Content HQ". Sigue el skill `content-hq-reel` (`SKILL.md`) para cada paso técnico; este archivo solo dice **qué** revisar y **en qué orden**.

Content HQ: `https://claude.ai/artifact/4Qa5AbTQRTHzo8MzABvcrc` (lee y escribe con `ArtifactData`; los archivos se bajan con `Artifact` `action:"read"` y `path` = id del asset).

## Reglas de seguridad (sin excepciones)

- Nunca publiques un Reel que ya tenga `publicacion` (ni el Reel de Navidad del 30 nov, `nav30-a2-viral-organico`).
- Nunca publiques una tarjeta con `noPublicar`: son versiones alternativas de un video que ya se publicó.
- Nunca crees revisiones de métricas con `send_later` ni tareas programadas: las revisiones las hace este procesador con `seguimiento.plan`. Los Reels sin `seguimiento.plan` (por ejemplo, el del 30 nov) ya tienen sus revisiones y no se tocan.
- Publica **solo** si se cumple una de estas condiciones:
  - `publishRequest.approvedBy=="owner"` y `publishRequest.status=="pendiente"`;
  - `settings/publish-policy.autoPublish==true`.
- Nada de publicidad pagada, de inventar métricas, de modificar los diseños de los globos ni de cambiar `estilos.json`.
- Antes de publicar, revisa `getScheduledPosts` para no duplicar.
- Si algo falla, no reintentes en bucle. Escribe el motivo en el documento (`error`, `errorAt`) y sigue con lo demás.
- Sesión sin nadie: no hagas preguntas. Lo que necesite a la dueña queda escrito en Content HQ (`settings/automatizacion.avisos`).

## Orden de trabajo

0. **Bloqueo.**
   - Lee `settings/automatizacion`. Si `enCurso` tiene menos de 50 minutos, termina: otra ejecución está trabajando.
   - Si no, escribe `enCurso` = ahora (con `if_version`).
1. **Pedidos de edición.**
   - Busca `requests` con `kind:"autoedit"`, `status:"pendiente"` y `objetivo` (`viral` o `ventas`). Procesa como máximo 2 por ejecución.
   - Por cada pedido:
     1. Pon `status:"procesando"`.
     2. Baja el video y ejecuta `setup.sh` y `pipeline.py`, con el gancho elegido según `settings/aprendizaje-resumen` (paso 3 del skill).
     3. Revisa la calidad (paso 4-5 del skill).
     4. Sube a la Biblioteca el MP4, la versión sin música y la portada (assets + documentos `media` con etiquetas `reel-final`, `sin-musica` y `portada`).
     5. Crea la tarjeta `items` con `status:"revision"`, `finalMediaId`, `noMusicMediaId`, `coverMediaId`, `caption`, `captionFb`, `captionTiktok`, `firstComment`, `hook`, `suggestedAt` (mejor horario de Metricool) y `aprendizaje` inicial (`estilo`, `hook`, `duracion_s`, `ritmo`, `categoria`).
     6. Pon el pedido en `status:"listo"` con `itemId`.
   - Si la calidad no pasa, por ejemplo menos de 2 productos detectados: pon `status:"revisar"` y una `note` en lenguaje sencillo.
   - Si `autoPublish` está activo, programa la tarjeta como en el punto 2, con `mode:"schedule"` en `suggestedAt`.
2. **Publicaciones aprobadas.**
   - Busca `items` con `publishRequest.status=="pendiente"`.
   - Si `mode:"schedule"` y `at` ya pasó por más de 30 min, no publiques: pon `publishRequest.status:"vencido"` y deja un aviso.
   - En los demás casos, sigue los pasos 8 a 10 del skill: subir a Supabase y publicar o programar en Metricool solo en `networks`. "Ahora" = hora actual + 3 min.
   - Guarda `publicacion` (por red: `metricoolId`, `uuid`, `estado`, `enlace`, `programado`), `publishRequest.status:"hecho"` y `status:"terminado"`.
   - Crea `seguimiento.plan`: lista de `{checkpoint, due, done:false}` a 1 h, 3 h, 6 h, 24 h, 48 h y 7 días de la hora de publicación.
3. **Enlaces pendientes.** Para publicaciones con `estado` "programado" cuya hora ya pasó: `getScheduledPosts` → guarda `publicUrl` y `estado`.
4. **Revisiones de métricas.**
   - Para cada `items` con `seguimiento.plan` y algún punto con `due <= ahora` y `done:false`:
     1. Consulta Metricool: reels de Instagram (IGRE23 vistas, IGRE11 alcance, IGRE24 tiempo medio, IGRE28 vista >3 s, IGRE30 salto, IGRE21 compartidos, IGRE12 guardados, IGRE07 comentarios, IGRE10 likes) y lo equivalente para Facebook y TikTok si existe.
     2. Guarda los números reales con `consultado` en `seguimiento[checkpoint]` y marca `done:true`.
   - Si varios puntos vencieron juntos, haz una sola consulta y márcalos todos.
5. **Aprendizaje** (cuando una tarjeta completa su revisión de 7 días).
   1. Agrega su registro a `settings/aprendizaje-propios.registros`. Usa los mismos campos que `content/reels/aprendizaje/historial_instagram.json`, más `estilo`, `gancho_pantalla`, `duracion_s`, `ritmo` y `pagado:false`.
   2. Exporta esos registros a un archivo y ejecuta `python3 content/reels/aprendizaje/aprendizaje.py --propios <archivo>`.
   3. Guarda el resultado en `settings/aprendizaje-resumen`, con `id` y `kind:"aprendizaje"`.
   4. Escribe `aprendizaje.conclusiones` en la tarjeta, separando hechos de hipótesis.
   5. Si el resumen trae `propuestas_de_plantilla`, solo déjalas en el resumen y en `avisos`; **no** edites plantillas.
6. **Cierre.**
   - En `settings/automatizacion`: `ultimaRevision` = ahora y `enCurso` = "".
   - `resumenUltima`: una línea, por ejemplo "1 pedido editado, 0 publicados, 2 revisiones de métricas".
   - Si no había nada que hacer, termina en ese momento sin más consultas.
