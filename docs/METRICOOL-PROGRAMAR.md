# Programar en Metricool desde Content HQ (diseño v2, 2 dic 2026)

**Estado:** preparado y probado con Metricool simulado. **No activado.** No se cambiaron permisos, credenciales ni Metricool.

## 1. Limitaciones reales (comprobadas)

| Pieza | Qué se comprobó | Consecuencia |
|---|---|---|
| Página publicada (Artifact) | Sus capacidades son `assets`, `db`, `downloads`, `mcp`, `sample` y otras de la plataforma. **No existe una capacidad de red** para llamar a otros sitios. | La página **no puede subir archivos a Supabase**. Sí puede llamar a Metricool con tu conector (`mcp`), si se agregan las herramientas al permiso. |
| Archivos del Artifact | Se sirven en `/_blob/…` solo a quien tiene sesión en claude.ai. | Metricool no puede descargarlos: hace falta un enlace público temporal (Supabase). |
| `createScheduledPost` | `media` acepta **solo URLs públicas** (o Google Drive/Dropbox). **Un solo `text` por publicación.** Fecha futura obligatoria. Instagram exige imagen o video. | Instagram y Facebook con textos distintos = **2 publicaciones**. No hay herramienta para subir archivos. |
| `getScheduledPosts` | **Solo lista lo que aún no se publica** (también borradores). | Sirve para verificar lo programado, **no** para confirmar que ya se publicó. |
| `updateScheduledPost` | Cambia el `id`; el `uuid` se conserva. | La verificación busca por `id` o `uuid`. |
| Borrar | No hay herramienta para borrar. | Cancelar después de programar se hace a mano en Metricool. |
| Publicado | Se confirma con la analítica (`getAnalyticsDataByMetrics`, ya permitido, solo lectura): fecha cercana + mismo inicio de texto + enlace. | Nada se marca «Publicado» sin enlace. |
| Competencia | `getAnalyticsDataByMetrics` con métricas de competidores devolvió **0 filas**: no hay competidores configurados en Metricool. | Las métricas de competencia llegan solo si la dueña los agrega en Metricool › Competidores. |

## 2. Arquitectura

```
Content HQ (iPhone o computadora)                Claude Code (cuando la dueña lo pide)
──────────────────────────────────               ───────────────────────────────────────────
Aprobar versión exacta  ─┐                       1. Lee la pieza (ArtifactData)
Autorizar programación ──┤ publishRequest        2. node engine/metricool/procesar.mjs preparar
  (fotos y orden por red, │  status: pendiente      → misma lógica de la página: huella, SHA-256,
   texto por red, redes,  │                          archivos por red, clave anti-duplicados
   fecha y hora)          │                       3. Bloqueo: status «enviando» (con if_version)
Estado: Pendiente de envío┘                       4. subir_archivo.py --sha256 → enlace temporal privado
                                                  5. getScheduledPosts: ¿ya existe? se adopta
                                                  6. createScheduledPost (una por grupo de red/texto)
                                                  7. getScheduledPosts + procesar.mjs verificar
                                                  8. Guarda «programado» o «error» con el motivo
```

La página nunca ve claves. Supabase usa su clave como *network secret* del entorno de Claude; Metricool, tu conector de claude.ai.

## 3. Estados (iguales en computadora e iPhone)

| Estado | Cuándo |
|---|---|
| Borrador | Sin enviar a revisión |
| Por aprobar | En revisión |
| Aprobado | Aprobaste esta versión exacta |
| **Pendiente de envío** | Autorizaste fecha, redes y textos; aún no está en Metricool (o el envío está bloqueado en curso) |
| Programado | Metricool confirmó: fecha, redes, texto, número de fotos, fotos ya copiadas y no borrador |
| Publicado | Con enlace: tuyo o encontrado en la analítica de Metricool |
| **Error de envío** | Metricool no confirmó todo o el envío falló; se muestra el motivo y nunca se reintenta solo |

Antes, una pieza solo autorizada aparecía como «Programado». Se corrigió.

## 4. Protecciones

- **Aprobación:** solo se envía si `publishRequestValid(item)`: la versión actual es exactamente la autorizada (huella), sin material pendiente ni «no publicar».
- **Archivos:** SHA-256 antes de subir, y otra vez al descargarlos de Supabase. Copias compatibles solo si están aprobadas y derivan del original actual.
- **Sin duplicados** (cuatro capas):
  1. Clave de envío (versión + fecha + redes + textos + archivos), que también detecta copias idénticas de una pieza.
  2. Bloqueo «enviando» guardado antes de subir.
  3. Antes de crear, se busca en Metricool una publicación igual y se adopta.
  4. Rutas de Supabase sin sobrescritura: un reintento reutiliza el archivo solo si su huella coincide.
- **Envío interrumpido:** queda bloqueado. «Comprobar en Metricool» adopta lo que exista o, si no hay nada, vuelve a «Pendiente de envío». Nunca crea.
- **Fotos de más de 20 MB:** quedan solo en un navegador, y se bloquean con una explicación.

## 5. Para activarlo (cada punto con autorización de la dueña)

1. **Supabase:** función `content-hq-media` desplegada (ya existe) y el network secret `x-content-hq-key` en el entorno de Claude. No se cambia nada sin autorización.
2. **Reglas del proyecto:** permitir que Claude Code ejecute pedidos de programación válidos cuando la dueña lo pida («programa mis publicaciones de Content HQ»). Las tareas automáticas siguen prohibidas, salvo autorización aparte.
3. **Opcional, para «Comprobar en Metricool» desde el iPhone:** agregar `getScheduledPosts` al permiso `mcp` del Artifact. No hace falta `createScheduledPost` en la página.
4. **Prueba controlada:** una publicación real de la dueña, aprobada, con fecha lejana. Se verifica en Metricool y se borra a mano.

## 6. Procedimiento de Claude Code (cuando esté autorizado)

1. `ArtifactData list items` y `media` con `out_dir`. Descargar los assets de la pieza (`Artifact read path=<assetId>`).
2. `node engine/metricool/procesar.mjs preparar --datos D --archivos A --item ID`. Si `ok:false`, **detener** y explicar los errores.
3. Escribir `bloqueo` con `ArtifactData update` y `if_version`. Si la versión cambió, detenerse.
4. Para cada archivo: `python3 engine/metricool/subir_archivo.py ARCHIVO --ruta RUTA --sha256 HUELLA --horas 24`.
5. `getScheduledPosts` del día. Si ya existe una publicación igual, adoptarla. Si no, `createScheduledPost` con los `payloads`: se reemplaza `{{url:ID}}` y `{{brandId}}`; `draft:false`, `autoPublish:true`.
6. `getScheduledPosts` otra vez. Luego `procesar.mjs verificar` y escribir `actualizar` (más la línea de `registro` al inicio de `log`).
7. Si algo falla: estado «error» con el motivo. No reintentar. Avisar a la dueña.
