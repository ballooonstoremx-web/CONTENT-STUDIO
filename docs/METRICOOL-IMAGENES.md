# Cómo enviar las fotografías originales a Metricool (evaluación, 1 dic 2026)

**Estado:** evaluación. No se activó ninguna conexión ni se modificó ningún servicio.

## Lo que ya sabemos (con evidencia)

| Hecho | Fuente |
|---|---|
| Metricool solo acepta medios como **URL pública que no caduque**, salvo que los **copie a sus servidores** en el momento de programar (`saveExternalMediaFiles` o el endpoint `normalize`). Si no los copia, los enlaces privados o temporales se ignoran y la publicación queda **sin fotos**. | Guía oficial de la API de Metricool (help.metricool.com, «Basic Guide for API Integration», 20 nov 2026) |
| El conector de Metricool en claude.ai acepta URLs públicas, y Google Drive o Dropbox si Drive está **vinculado en la cuenta de Metricool**. | Descripción de la herramienta `createScheduledPost` |
| El 30 nov, Metricool copió el video A2 desde un **enlace firmado temporal de Supabase** y lo publicó. El archivo descargado era idéntico (SHA-256). | `engine/reels/publicacion/PUBLICACION.md` |
| Instagram (API oficial) **solo acepta JPG**, y la foto de un post debe estar entre **4:5 y 1.91:1**. Fuera de ese rango, la rechaza. Además, Instagram recomprime todas las fotos al publicarlas, con cualquier opción. | Meta for Developers, «Content Publishing» e «IG User Media» |
| Supabase gratis: 1 GB de archivos y 5 GB de transferencia al mes. **Un proyecto gratis se pausa tras 1 semana sin actividad.** Pro: 25 USD al mes. | supabase.com/pricing y guías de precios 2026 |
| Los archivos del Artifact (`/_blob/…`) son privados de tu sesión de claude.ai. Metricool no podría leerlos. | Diseño del Artifact privado (falta confirmarlo con una prueba) |

## Comparación

| | **A. Supabase Storage** (bucket privado + función `content-hq-media`, ya existe) | **B. Google Drive** (tu conector de Drive en claude.ai + Drive vinculado en Metricool) | **C. Opciones de Metricool** |
|---|---|---|---|
| **Seguridad y privacidad** | ⭐ La mejor. Bucket privado y enlaces firmados de 15 a 30 minutos. La función no lista, no borra ni sobrescribe. La llave maestra nunca sale de Supabase. | Buena si Metricool lee el archivo **sin enlace público**: hay que probarlo. Si exige «cualquiera con el enlace», el archivo queda público hasta que se borre. Metricool recibe acceso OAuth a tu Drive. | `normalize` igual necesita una URL pública. La app de Metricool en el iPhone sube fotos de forma privada, pero **a mano**. |
| **Costos** | Gratis hasta ~1 GB (~300 fotos de 3 MB) si se borran o vacían periódicamente. **Riesgo:** el plan gratis se pausa con 1 semana sin uso. Pro: 25 USD al mes. | Gratis: usa los 15 GB de tu cuenta de Google. | Incluido en tu plan de Metricool. |
| **Originales** | Idénticos, byte por byte (probado). | Idénticos si se suben sin conversión (`disableConversionToGoogleType`). | Idénticos al subirlos a la app. |
| **Desde el iPhone, sin Claude Code** | ❌ **Hoy no.** Alguien de confianza tiene que tener la clave para subir: hoy es Claude Code. Para hacerlo solo desde el teléfono haría falta un **proceso automático en la nube** que ejecute tus aprobaciones, y eso hoy está prohibido por tu regla. | ✅ **Sí.** La página sube las fotos a tu Drive con tu conector y programa con tu conector de Metricool. Todo pasa al tocar un botón. | Solo a mano en la app de Metricool. Duplica trabajo. |
| **Enlaces estables** | Los enlaces son temporales a propósito. Funcionan porque Metricool copia el archivo al programar (probado con A2). La verificación debe confirmar que la publicación quedó **con fotos**. | Estables mientras el archivo exista en Drive. | No aplica. |
| **Permisos y credenciales** | `CONTENT_HQ_KEY`, guardada como secreto de red del entorno de Claude y como secreto de la función. Propuesta pendiente: separar la clave de subir de la de publicar. | Sin claves: solo los conectores OAuth de claude.ai, que puedes revocar desde Configuración. La página declararía solo las herramientas necesarias de Drive y Metricool. Hay que vincular Drive en Metricool una vez. | Tu sesión de Metricool. |

**Descartadas:**

- **Archivos del Artifact:** son privados; Metricool no puede leerlos.
- **Shopify Files:** regla del proyecto, nunca escribir en Shopify.
- **Dropbox:** no hay conector disponible y sería igual que Drive.

## Recomendación técnica

**1. Objetivo: B (Google Drive), con tres condiciones.**

Es la única opción que funciona completa desde el iPhone, sin Claude Code, sin claves en ningún lado y sin crear un proceso automático. Solo se adopta si pasan estas pruebas controladas, que hoy no están autorizadas y no publican nada:

1. **T1.** Que la página pueda subir un JPG de 3 a 8 MB a tu Drive con el conector. Es un límite de tamaño por verificar.
2. **T2.** Que Metricool tome el archivo de Drive **sin enlace público**, en un **borrador** de Metricool con fecha lejana (`draft: true`), y lo copie a sus servidores. Luego se borra ese borrador, también con tu autorización.
3. **T3.** Que la verificación confirme que el borrador quedó **con las fotos**.

Si Metricool exigiera un enlace público, se usaría solo durante segundos: compartir, programar (Metricool copia) y mandar el archivo a la papelera de inmediato. Así nunca queda un enlace público abierto.

**2. Respaldo: A (Supabase).**

- Ya está probado y es el más privado.
- Para uso diario desde el iPhone necesita que **decidas** si permites un proceso en la nube que solo ejecute pedidos con aprobación válida (`publishRequestValid`). Hoy `AGENTS.md` lo prohíbe.
- Hay que resolver la pausa del plan gratis: pasar a Pro (25 USD al mes) o aceptar que a veces falle tras una semana sin uso.

**3. En cualquier opción:**

- Solo fotos JPG para Instagram.
- Primera foto entre 4:5 y 1.91:1. Content HQ ya lo bloquea antes de aprobar.
- Antes de enviar, `metricoolPreflight`: tu aprobación vigente y la misma huella SHA-256 de cada foto.
- Después de enviar, `getScheduledPosts` para confirmar la fecha, las redes y que tiene fotos.
