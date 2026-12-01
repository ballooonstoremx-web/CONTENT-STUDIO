# Prueba técnica Supabase → Metricool (1 dic 2026)

**Autorizada por la dueña.** Usó una imagen sintética, sin datos reales ni privados, y creó **un solo borrador**. No se publicó nada.

## Qué se hizo

1. **Imagen de prueba:** JPG sintético de 1080×1350, con el rótulo «PRUEBA TÉCNICA · NO PUBLICAR». SHA-256 `2d51adb83da81eac3d8baf5154d2e21d8cb117627d67c1d5ab07ffea968fb01e`.
2. **Subida:** al bucket **privado** `content-hq-media`, ruta `pruebas/2026-12-01/prueba-tecnica-metricool.jpg`. Se usó la función `content-hq-media` y la clave que ya existe. No se cambió ninguna credencial ni configuración.
3. **Enlace temporal:** enlace firmado de lectura válido **6 minutos**. Un primer intento falló porque se envió por error el texto de ejemplo en lugar del enlace; Metricool lo rechazó y **no creó nada**.
4. **Borrador:** se creó **uno solo** en Metricool, marca 5049598, con tres seguros:
   - `draft: true`: según la guía oficial de la API, «lo guarda como borrador en lugar de programarlo»;
   - `autoPublish: false`, en la publicación y en Instagram: aunque estuviera programado, solo enviaría un aviso al teléfono;
   - fecha **31 dic 2030 10:00** (Ciudad de México).

## Resultados

| Verificación | Resultado |
|---|---|
| Metricool recibe la imagen | ✅ La guardó en sus servidores: `static.metricool.com/planner/202612/5049598-file-459493503141526945.jpeg` (responde 200, `image/jpeg`). |
| La conserva correctamente | ✅ La copia de Metricool responde `image/jpeg`, y al leerla aparece el rótulo «PRUEBA TÉCNICA · NO PUBLICAR / Imagen sintética · Content HQ · 1 dic 2026» con las 6 barras de color: es la misma imagen. No se pudo comparar byte a byte porque el proxy de este entorno bloquea `static.metricool.com`. |
| El enlace temporal no impide publicar después | ✅ El enlace de Supabase **venció** (HTTP 400 a las 19:56:37 UTC). Después, el borrador seguía apuntando a la copia de Metricool y esa copia seguía respondiendo 200. |
| La imagen no se hace pública sin necesidad | ✅ En Supabase la URL pública y la petición sin firma responden **400**; solo el enlace firmado la descarga, y es idéntica (SHA-256). La copia que guarda Metricool tiene una dirección no listada, como cualquier publicación de Metricool. |
| El borrador no tiene automatización | ✅ `draft: true`, `autoPublish: false` e `instagramData.autoPublish: false`, confirmado al crearlo y al consultarlo con `getScheduledPosts`. |
| Se puede identificar para borrarlo | ✅ Id **449986616**, uuid `-1798949763381377753`. Texto «PRUEBA TÉCNICA · NO PUBLICAR…». Calendario de Metricool, 31 dic 2030. |

## Hallazgos para el diseño

- En la respuesta, `saveExternalMediaFiles` aparece como `false`, pero Metricool **igual copió la imagen** a sus servidores. La verificación de Content HQ debe fijarse en la **dirección de las fotos** en `getScheduledPosts`: deben estar en `static.metricool.com`, no en Supabase. No debe fiarse de ese campo.
- `getScheduledPosts` **sí lista los borradores** (`draft: true`), así que sirve para verificar.
- El conector de Metricool **no tiene herramienta para borrar**. Los borradores de prueba se eliminan a mano en Metricool.

## Pendiente (de la dueña)

- **Borrar el borrador 449986616** en el calendario de Metricool cuando quieras. También puedes mirar ahí la imagen para confirmar que se ve completa.
- La imagen sintética sigue en `pruebas/` del bucket privado. No se borró, porque la función actual no tiene permiso de borrar, y eso es a propósito.
