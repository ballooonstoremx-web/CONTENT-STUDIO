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

## 4. Fase 1: implementada en la rama (sin Metricool)

- **Código:** `web/src/intel14.js` y `web/src/republicar.css`.
- **Pruebas:** `tests/test_republicar.py`.
- **Dónde está en el menú:** Crear › **Republicar**. En el iPhone: Más › Republicar, o desde la ficha de cualquier inspiración.

| Paso | Dónde | Qué hace |
|---|---|---|
| 1. Pegar el enlace | Asistente, paso 1, o «+ Guardar inspiración» › ficha › «Republicar con permiso» | Guarda el enlace en Inspiración, sin duplicados, y lo liga a la publicación. |
| 2. Fotos originales | Paso 2 | Guarda los archivos tal cual, con su huella SHA-256, en el orden elegido. Se pueden ordenar con ↑ y ↓. Máximo 10 fotos. |
| 3. Permiso | Paso 3 | Titular, en qué se basa el permiso, evidencia, comprobante opcional y confirmación de la dueña. Sin esto no se puede crear la publicación. |
| 4. Originales sin modificar | Paso 4 | Casilla obligatoria. Estas piezas nunca pasan por el editor de diseño. |
| 5. Crear carrusel | «Crear publicación para Balloon Store» | Tarjeta `carrusel` en estado «Por aprobar», con `originalMedia`, `rights` y `credit`. |
| 6. Descripción | «Generar descripción con Claude» | Usa `sample` con las reglas de marca. Sin Claude, usa la plantilla. Siempre exige el crédito y bloquea precios, existencias y promociones (`AI_RISK`). |
| 7. Vista previa | Pantalla de la publicación | Carrusel deslizable como en Instagram, con vista de Instagram y de Facebook. Avisa si Instagram fuera a recortar alguna foto. |
| 8. Redes y fecha | Pantalla de la publicación | Instagram y Facebook, con fecha y hora de la Ciudad de México. |
| 9. Aprobar | Pantalla de la publicación | `approveContent` oficial. La huella incluye fotos, orden, permiso, descripción de cada red, redes y fecha. Cualquier cambio anula la aprobación. **No crea ningún pedido de publicación.** |

## 5. Metricool: cómo se protegerá (para revisión de la dueña; no está activado)

**Credenciales**

- La página nunca tendrá claves. Usaría el conector de Metricool de tu cuenta de claude.ai (capacidad `mcp` del Artifact): claude.ai hace la llamada con tu sesión, y la página no ve ningún token.
- Solo se declararían tres herramientas:
  - `getBestTimeToPostByNetwork`, de lectura;
  - `createScheduledPost`;
  - `getScheduledPosts`, de lectura.
- Ninguna otra herramienta de Metricool estaría disponible para la página.
- El permiso del conector lo concedes tú la primera vez, y se puede retirar desde el menú de permisos del Artifact.
- La clave dedicada de Supabase (`x-content-hq-key`) no se mueve ni se copia a la página.

**Subida de las fotos**

- Metricool exige una URL pública o un archivo de Google Drive o Dropbox.
- **Propuesta:** carpeta propia en tu Google Drive, subida con tu conector de Drive.
  - Se sube cada archivo original sin cambios.
  - Antes de enviar se comprueba que su huella SHA-256 sea la misma.
- Hay que probar primero que Metricool importe el archivo desde Drive, lo que requiere tener Drive vinculado en Metricool.
- **Alternativa:** la función de Supabase existente, con una clave que solo sirva para subir, distinta de la de publicar (ver `docs/PUBLICACION-SEGURA.md`).

**Verificación de la aprobación (`metricoolPreflight`, ya escrita y probada)**

Antes de enviar, cada vez:

1. Aprobación de la dueña (`approval.by == "owner"`).
2. La huella actual es igual a la aprobada.
3. Sin pendientes: fotos, permiso, descripciones sin precios y con crédito, redes y fecha futura.
4. Cada foto conserva su huella SHA-256 original.
5. No es modo de prueba.
6. Envío activado por la dueña.

Si algo falla, no se envía nada.

**Después de enviar**

- `getScheduledPosts` busca la publicación por fecha, texto y redes.
- Se guardan `metricoolId` y `plannerUrl`.
- La pieza se marca como «Programado (verificado en Metricool)».
- Si no se encuentra, queda como «No confirmado». Nunca se reintenta sola.

**Qué se enviaría**

- `metricoolPayloads(it)` muestra exactamente qué se enviaría, sin enviarlo.
- Si los textos de Instagram y Facebook son distintos, se mandan dos publicaciones, una por cada texto.

## 6. «+ Nueva publicación» › «Subir mis fotografías» (implementado en la rama)

Es el mismo asistente y la misma pantalla de publicación que «Republicar con permiso», sin enlace de Instagram. No hay un sistema aparte.

**Dónde está:**

- **Computadora:** botón **+ Nueva publicación** arriba, o Crear › Nueva publicación.
- **iPhone:** Inicio › **+ Nueva publicación**.

**La pantalla «Nueva publicación» ofrece cuatro caminos:**

- Subir mis fotografías (`repStart(null,"propias")`).
- Desde una inspiración de Instagram.
- Diseñar un carrusel con plantillas (el editor existente).
- Reel con video («Publicar video»).

**Flujo de «Subir mis fotografías»**

1. **Fotos:**
   - Se suben desde el iPhone o la computadora, o se eligen en la **Biblioteca** sin volver a subirlas.
   - Un archivo idéntico (misma SHA-256) se reutiliza en lugar de duplicarse.
   - Se guardan tal cual en la Biblioteca y se pueden ordenar con ↑ y ↓.
2. **¿De quién son?**
   - **Propias de Balloon Store:** sin crédito.
   - **De terceros:** titular, base del permiso, evidencia y confirmación obligatorios. El crédito es obligatorio en la descripción.
3. **«Usar originales sin modificar»:** obligatorio. Sin recortes, filtros, textos, marcas de agua ni IA.
4. **«Crear publicación»:** carrusel en estado «Por aprobar», con `origin: "fotos"`.

**Derechos guardados en cada foto de la Biblioteca (`media.rights`, `media.credit`, `media.usedIn`).** Al reutilizar una foto, el asistente propone esos mismos derechos.

**Descripción con Claude**

- Usa lo que escribas sobre las fotos.
- Si la página tiene permiso para enviar imágenes a Claude, también le manda las fotos para que describa solo lo que se ve.
- Sin Claude, usa la plantilla.

**Recorte de Instagram**

- Si la primera foto está fuera de 4:5 a 1.91:1, o las demás tienen otra proporción, aparece un aviso.
- La vista previa muestra el recorte, y con «Ver fotos completas» se ve el archivo entero.
- Para poder aprobar tienes que **aceptar el recorte** (`cropAck`).
- Cambiar las fotos o su orden anula esa decisión.

**Aprobación**

- Usa el sistema oficial.
- La huella incluye fotos, orden, derechos, descripción de cada red, redes, fecha y la decisión sobre el recorte.
- Aprobar no crea pedidos de publicación.
- Metricool sigue **desactivado** (sección 5).

**Pruebas:** `tests/test_nueva.py`, en escritorio, iPhone 13 e iPhone SE de 320 px.
