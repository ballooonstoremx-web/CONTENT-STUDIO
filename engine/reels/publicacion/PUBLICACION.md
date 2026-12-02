# Publicación automática de videos de Content HQ (sin subir archivos a mano)

## Cómo funciona

1. Claude sube el video aprobado al bucket **privado** `content-hq-media` de Supabase, con un enlace de carga temporal.
2. Claude pide un **enlace de lectura temporal** (2 horas por defecto, máximo 24 horas).
3. Metricool recibe ese enlace, **copia el video a sus servidores** (`saveExternalMediaFiles`) y publica en Instagram, Facebook y TikTok.

Los dos enlaces los crea la función de Supabase `content-hq-media` (`supabase/functions/content-hq-media/index.ts`).

## Qué puede y qué no puede hacer la clave dedicada

| Puede | No puede |
| --- | --- |
| Crear un enlace temporal para subir un archivo `.mp4`, `.jpg` o `.png` al bucket `content-hq-media` | Listar, borrar ni sobrescribir archivos |
| Crear un enlace temporal para leer un archivo de ese bucket | Tocar otros buckets, tablas, usuarios o datos de Supabase |

- La llave `service_role` la inyecta Supabase solo dentro de la función; nunca sale de ahí.
- El bucket no tiene políticas RLS, así que nadie más (anónimo o con sesión) puede leerlo ni escribir en él.

## Configuración (una sola vez)

1. **Crear el bucket.** Supabase → SQL Editor → pega el contenido de `supabase/content_hq_media_bucket.sql` → Run.
2. **Crear la clave dedicada.** Genera una contraseña aleatoria de al menos 40 caracteres, por ejemplo con el generador de contraseñas de tu navegador o de tu gestor de contraseñas. No la escribas en el chat.
3. **Guardar la clave en Supabase.** Edge Functions → Secrets → Add new secret. Nombre: `CONTENT_HQ_KEY`. Valor: la clave del paso 2.
4. **Crear la función.** Edge Functions → Deploy a new function → Via Editor.
   - Nombre: `content-hq-media`.
   - Pega el contenido de `supabase/functions/content-hq-media/index.ts` y despliega.
   - En los ajustes de la función, desactiva **"Verify JWT with legacy secret"** / **"Enforce JWT verification"**. La función ya revisa su propia clave.
5. **Guardar la clave en el entorno de Claude.** Cuando Claude abra el formulario seguro, escribe la misma clave del paso 2.
   - Host: `zxceaoiujexosmmjtzrt.supabase.co`.
   - Encabezado: `x-content-hq-key`, sin prefijo.
   - Queda como "Network secret" del entorno: el proxy la agrega a cada solicitud y Claude nunca ve su valor.

Para cambiar la clave, repite los pasos 3 y 5 con un valor nuevo; la anterior deja de funcionar de inmediato.

## Uso en cada publicación (lo hace Claude)

```bash
python3 subir_media.py VIDEO.mp4 --ruta reels/AAAA-MM-DD/nombre.mp4
```

Con el `readUrl` que devuelve, Claude crea la publicación en Metricool: `media: [readUrl]`, y `videoCoverMilliseconds` o `videoThumbnailUrl` para la portada. Después verifica la publicación y registra el estado en Content HQ.

## Estado: activa y probada (30 nov 2026)

- Credencial: "Network secret" del entorno Default de Claude. Host `zxceaoiujexosmmjtzrt.supabase.co`, encabezado `x-content-hq-key`, sin prefijo. Claude nunca ve el valor.
- Prueba de autenticación: `{"action":"test","path":"pruebas/diagnostico.mp4"}` debe responder **400 «Acción no permitida»**. Si responde 401, la clave guardada en el entorno y `CONTENT_HQ_KEY` no coinciden.
- Pruebas de seguridad que pasaron:
  - GET → 405.
  - `list` y `delete` → 400.
  - Rutas con `../`, `/` inicial, `//`, mayúsculas, `.exe`, `.html` u otro bucket → 400.
  - Bucket sin la función → no se puede listar ni leer (es privado).
  - Volver a subir a una ruta existente → rechazado (no sobrescribe).
- Primer uso real: Reel A2 de Navidad.
  - Archivo subido: `reels/2026-11-30/navidad-a2-viral-organico.mp4`. La descarga por enlace firmado es idéntica (SHA-256) y no pide autenticación.
  - Metricool lo copió a sus servidores y publicó Instagram (https://www.instagram.com/reel/DgYdyYoN8cV/) y Facebook (https://facebook.com/reel/3774787776002012) a las 16:21 (hora del centro de México). TikTok quedó programado para las 18:00.
- La versión desplegada en Supabase incluye el diagnóstico de registros `AUTH: …` que agregó la dueña. Los mensajes de error pueden variar ligeramente respecto a `supabase/functions/content-hq-media/index.ts`; las reglas son las mismas.

## Receta para cada video nuevo (Claude)

1. Prueba de autenticación (`action: test`).
2. `python3 subir_media.py VIDEO.mp4 --ruta reels/AAAA-MM-DD/nombre.mp4 --horas 6`, y lo mismo para la portada en `portadas/…`.
3. `createScheduledPost` de Metricool, una publicación por red (el texto de Facebook va sin hashtags): `media: [readUrl]`, `videoThumbnailUrl: readUrl de la portada`, `autoPublish: true` y la hora unos 2 minutos en el futuro. Nunca usar `boost`.
4. `getScheduledPosts` para confirmar `PUBLISHED` y obtener `publicUrl`.
5. Actualizar la tarjeta en Content HQ (`publicacion`) y programar las revisiones de métricas.
