# Propuesta: de un enlace de Instagram a una publicación programada, sin salir de Content HQ

- **Fecha:** 1 dic 2026.
- **Ejemplo:** carrusel de @anagramballoons, https://www.instagram.com/p/DgYLy0njGEv/ («Frosted Friends», 2 fotos, publicado el 30 nov 2026).
- **Estado:** propuesta. No hay código, no se modificó el Artifact publicado ni hay datos reales en uso.

## 1. Auditoría: qué ya funciona y qué falta

| Paso | Hoy en Content HQ | Estado |
|---|---|---|
| 1. «+ Guardar inspiración» | Botón global en la computadora y en el iPhone (también en Inspiración). | ✅ |
| 2. Pegar el enlace | Detecta plataforma, creador y tipo, avisa si está duplicado, limpia `igsh` y otros parámetros, y deja agregar una captura. | ✅ |
| 3. Identificar la publicación y sus imágenes | La página no puede abrir Instagram: el inicio de sesión y las restricciones de origen (CORS) lo bloquean. Hoy solo guarda el enlace, tus notas y una captura. | ❌ |
| 4. «Usar imágenes originales sin modificar» | No existe. | ❌ |
| 5. Subir los archivos autorizados | La Biblioteca sube fotos desde el teléfono o la computadora, pero no las liga a la inspiración ni conserva el orden del carrusel. | ⚠️ Parcial |
| 6. Derechos de uso | No hay ningún campo ni comprobación. | ❌ |
| 7. «Crear publicación para Balloon Store» | La ficha solo ofrece «Crear idea original», que a propósito **no** copia el contenido. No hay camino para republicar con permiso. | ❌ |
| 8. Caption comercial en español | Plantilla sin IA (`genCaption`) y Copies con hooks y CTAs. La página ya puede pedirle a Claude con `sample` (lo usa la vista IA), pero no para captions. | ⚠️ Parcial |
| 9. Vista previa del carrusel | El editor de carruseles redibuja cada foto sobre plantillas con texto y vuelve a comprimirla al exportar, así que la foto deja de ser la original. No hay vista «como en Instagram». | ❌ |
| 10. Editar texto, redes y fecha | La ficha edita el caption de cada red y la fecha. La autorización con redes y fecha («Publicar video») solo existe para Reels y exige portada de video. | ⚠️ Parcial |
| 11. Aprobar la versión final | Hay aprobación oficial con huella (`intel12.js`). Para carruseles exige un diseño del editor, no fotos originales. | ⚠️ Parcial |
| 12. Enviar a Metricool y comprobar | Lo hace Claude Code al procesar los pedidos. La página solo tiene permiso de **lectura** en Metricool (`getBrandSettings` y `getAnalyticsDataByMetrics`). | ❌ |
| iPhone | Capa móvil lista en la rama `claude/content-hq-movil` (sin subir ni publicar). | ✅ en rama |

## 2. Implementación propuesta (reutiliza lo que existe)

**A. Ficha de inspiración → panel «Republicar con permiso»**

- Subir los archivos originales (varios, desde el teléfono o la computadora) a la Biblioteca, tal cual, sin recomprimirlos.
- Se guardan en el orden del carrusel, con flechas para corregirlo, y se registra la huella SHA-256 de cada archivo.
- Campo **Derechos** (`rights`), obligatorio:
  - quién es el titular (por ejemplo @anagramballoons);
  - en qué se basa el permiso: permiso escrito, material de prensa para distribuidores, contenido propio u otro;
  - la evidencia: nota o archivo;
  - fecha;
  - «Confirmado por la dueña».
- Sin derechos confirmados, el botón «Crear publicación para Balloon Store» queda desactivado.
- **Identificación automática (opcional):** se haría con el conector de Firecrawl que ya tienes, llamado desde la página con tu permiso. Solo mostraría cuántas fotos tiene la publicación, el texto y el autor, como referencia. Nunca usaría esas imágenes como material para publicar: los archivos siempre son los que tú subes o autorizas.

**B. Pieza tipo carrusel con fotos originales**

- Campo nuevo `originalMedia: [mediaId…]` en la misma tarjeta (`items`).
- Se agrega a `APPROVAL_FIELDS`: cambiar una foto o su orden anula la aprobación.
- `finalMediaOf` lo reconoce.
- No pasa por el editor de diseño.

**C. Caption**

- Botón «Generar caption con Claude» usando `sample` (el mismo permiso de la vista IA), con estas reglas:
  - sin precios, existencias ni disponibilidad;
  - acreditar al creador;
  - CTA de Balloon Store;
  - hashtags en español.
- Si `sample` no está disponible, se usa la plantilla `genCaption`.
- El caption es editable para cada red.

**D. Vista previa «como en Instagram»**

- Marco del post: perfil @balloonstore, carrusel deslizable con puntos, caption recortado con «más».
- Las fotos se muestran completas, sin recortarlas.
- Aviso si las proporciones de las fotos no coinciden, porque Instagram recorta todas a la de la primera.

**E. Autorizar: el mismo flujo de «Publicar video», extendido a carruseles**

- Redes: Instagram y Facebook.
- Fecha y hora, con los mejores horarios de Metricool. Hay que agregar `getBestTimeToPostByNetwork` a los permisos de la página: es de solo lectura.
- `authorizePublication` funciona igual. Para carruseles se cambia la portada obligatoria por la lista exacta de fotos.

**F. Enviar a Metricool desde la página**

- Botón «Enviar a Metricool», solo cuando `publishRequestValid(item)` es verdadero y siempre con un toque tuyo.
- Llama `createScheduledPost` con exactamente lo autorizado:
  - fotos y su orden;
  - captions;
  - redes;
  - fecha y hora en `America/Mexico_City`.
- Después llama `getScheduledPosts` para comprobar que quedó programada.
- Guarda `metricoolId` y `plannerUrl`, y marca la pieza como **Programado (verificado en Metricool)**.
- Si la verificación falla, la pieza queda como «No confirmado» y nunca se reintenta sola.

**Lo que hay que decidir antes de construir F:**

1. **Permisos nuevos de escritura para la página.** Hay que agregar `createScheduledPost` y `getScheduledPosts` a los conectores que la página puede usar. Esto cambia la regla actual, en la que solo Claude ejecuta los pedidos. Necesita tu autorización y actualizar `AGENTS.md` y `docs/PUBLICACION-SEGURA.md`.
2. **Las fotos necesitan una URL pública.** Metricool solo acepta URLs públicas o archivos de Google Drive o Dropbox. Los archivos del Artifact son privados. Opciones:
   - (a) La página sube las fotos a tu Google Drive con tu conector. Requiere que Drive esté vinculado en Metricool, y hay que probarlo.
   - (b) La función de Supabase que ya existe. Hoy usa una clave que no debe estar en la página, así que habría que rediseñar su autenticación.
   - Recomiendo probar (a) primero.

## 3. Orden de trabajo propuesto

Todo en la rama `claude/content-hq-republicar`, sin datos reales:

1. A + B + D (sin conexiones externas).
2. C.
3. E.
4. F, solo tras resolver los puntos 1 y 2.

Cada fase lleva pruebas de escritorio y de iPhone, y la página se arma con `web/src/build.py`.
