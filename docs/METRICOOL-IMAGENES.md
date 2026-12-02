# Fotos originales, copias compatibles y envío a Metricool (versión 2, 1 dic 2026)

**Estado:** diseño y pruebas locales. No se activó ninguna conexión, no se hizo público ningún archivo y no se modificó ningún servicio.

## 1. Originales y copias (implementado en la rama)

- **Subida:** JPG, PNG y HEIC, desde el iPhone o la computadora. El **original se guarda tal cual**, con su huella SHA-256, y nunca se cambia.
- **Qué acepta cada red** (APIs oficiales):

  | Red | Formatos | Proporción |
  |---|---|---|
  | Instagram | Solo **JPG** | Primera foto entre 4:5 y 1.91:1 |
  | Facebook | JPG o PNG | — |

- **Cuando una red necesita otro formato o proporción:**
  1. Content HQ lo bloquea antes de aprobar.
  2. Ofrece **«Preparar copia compatible»**: una copia JPG aparte (calidad 95). Para la proporción eliges «márgenes blancos» (no se pierde nada) o «recorte al centro».
  3. Muestra el **original y la copia, lado a lado**, con formato y tamaño.
  4. La copia solo se guarda si marcas **«Revisé la copia y apruebo usarla para publicar»**.
- **Cómo se guarda la copia:** como archivo aparte en la Biblioteca (`copia-publicacion`), ligada a su original (`derivedFrom` con la huella del original). No aparece al elegir fotos.
- **Qué se publica en cada red:** el original si es compatible; si no, la copia aprobada. Por ejemplo, un PNG va a Instagram como copia JPG y a Facebook como PNG original.
- **Aprobación:** la huella incluye las copias (`pubCopies`). Rehacer o quitar una copia anula la aprobación y la publicación vuelve a revisión.
- **Límites conocidos:**
  - **HEIC:** Safari en el iPhone puede leerlo para preparar la copia. Chrome en la computadora no, y Content HQ te pide hacerlo desde el iPhone.
  - **Fotos muy grandes:** por encima de 16 megapíxeles (como las de 48 MP del iPhone), la copia se reduce porque Safari no puede procesar imágenes más grandes, y se avisa en la vista previa. Instagram de todos modos publica a un máximo de 1440 px.
  - **Almacenamiento en la nube:** falta comprobar si los archivos HEIC se guardan en el almacenamiento del Artifact. Si no, quedan solo en ese dispositivo y Content HQ lo indica.

## 2. Almacenamiento para enviar a Metricool: comparación

**Hechos de partida:**

- Metricool solo usa una **URL que pueda leer en ese momento**.
- Si **copia el archivo a sus servidores** al programar, un enlace temporal basta. Así funcionó el Reel A2 el 30 nov con un enlace firmado de Supabase.
- Si no lo copia, la publicación queda **sin fotos**. Por eso siempre hay que verificar.

| Criterio (tu prioridad) | **Google Drive + Metricool** | **Supabase Storage + enlaces temporales + función del lado del servidor** |
|---|---|---|
| **Seguridad** | Metricool necesita acceso OAuth a tu Drive. Si no puede leer el archivo privado, habría que compartirlo con enlace público. | ⭐ Bucket **privado**, sin reglas de acceso público. Enlaces firmados de minutos. La llave maestra nunca sale de Supabase. Nada se hace público. |
| **Automatización desde el iPhone** | Posible con tu conector de Drive, pero **depende del espacio de tu Drive** (ya ha fallado). | Posible si Content HQ puede hablar con la función de Supabase (prueba T0). Si no, con un conector propio en claude.ai (ver abajo). |
| **Costo** | Gratis mientras haya espacio. | Gratis hasta 1 GB de archivos y 5 GB de transferencia al mes; ~300 fotos de 3 MB si se limpian. **El plan gratis se pausa tras 1 semana sin uso.** Pro: 25 USD al mes. |
| **Mantenimiento** | Bajo, pero los archivos se acumulan en tu Drive. | Una función y un bucket que ya existen y están probados, más una limpieza programada. |
| **Originales** | Idénticos. | Idénticos (probado con SHA-256). |
| **Credenciales** | Conectores OAuth de claude.ai. | La página no guarda ninguna llave fija. Tu inicio de sesión en Supabase (código por correo) o el conector propio autoriza cada subida. La llave `service_role` solo vive en Supabase. |

**Recomendación: Supabase Storage con procesamiento del lado del servidor. Google Drive no se usa de forma automática.**

### Cómo funcionaría de forma segura (diseño)

1. **Subir.** Content HQ pide a la función `content-hq-media` (versión 2) un enlace temporal **de subida**, solo para la carpeta `programar/AAAA-MM-DD/<id>/`, y sube el archivo exacto: el original o la copia aprobada.
   - **Quién lo autoriza:** tu sesión de Supabase. Inicias sesión una vez con un código que llega a tu correo, y la función solo acepta tu usuario.
   - **Si la página no puede conectarse a Supabase** (prueba T0), el plan B es instalar la misma función como **conector propio** en claude.ai, que la página usa igual que Metricool.
2. **Comprobar.** La función compara la huella SHA-256 del archivo subido con la que le manda Content HQ. Si no coincide, lo rechaza.
3. **Leer.** Pide un enlace firmado **de lectura** de 2 horas para cada foto, en el orden aprobado.
4. **Programar.** Con tu conector de Metricool, `createScheduledPost` lleva exactamente lo aprobado: fotos y orden por red, caption por red, redes y fecha y hora (`America/Mexico_City`). Va con `autoPublish: true` solo para esa publicación.
5. **Verificar.** `getScheduledPosts` confirma la fecha, las redes, el texto y que **las fotos ya están en los servidores de Metricool**, no en el enlace temporal. Si falta algo, la pieza queda «No confirmado» y no se reintenta sola.
6. **Limpiar.**
   - **Nunca se borra un archivo temporal antes de que Metricool confirme que lo importó y que la publicación salió.**
   - La función solo borraría archivos de `programar/` cuyo post ya aparezca como publicado.
   - Una limpieza de respaldo borraría lo que tenga más de 30 días.

## 3. Prueba técnica que no publica contenido real (preparada, no ejecutada)

**Objetivo:** confirmar que Metricool copia fotos desde un enlace temporal de Supabase y que se puede verificar, sin publicar nada.

| Paso | Qué hace | Riesgo |
|---|---|---|
| 1 | Sube a `pruebas/` del bucket privado **una imagen sintética de prueba** (no es una foto tuya), con la función actual. | Ninguno: el bucket es privado. |
| 2 | Crea **un borrador** en Metricool, marca 5049598: `draft: true`, `autoPublish: false`, fecha **31 dic 2030 10:00**, texto «PRUEBA TÉCNICA · NO PUBLICAR», Instagram y Facebook. | Un borrador **nunca se publica**. |
| 3 | Lee el borrador con `getScheduledPosts` y comprueba que las fotos ya están en Metricool. | Solo lectura. Si los borradores no aparecen en esa consulta, también aprendemos eso. |
| 4 | **No se borra nada.** El conector de Metricool no tiene herramienta para borrar, así que el borrador lo borras tú en Metricool cuando quieras. La imagen de prueba queda en `pruebas/`. | — |

**Lo que generas en `metricoolPayloads(item,{test:true})`** se ve en la pantalla de la publicación: Metricool › «Comprobar sin enviar».

## 4. Qué permisos se necesitan

- **Para la prueba técnica (paso 3):**
  - tu autorización para crear **1 borrador** en Metricool;
  - tu autorización para subir **1 imagen sintética** a `pruebas/` en Supabase, con la clave que ya existe.

  No cambia nada en Content HQ ni en tus credenciales.
- **Para programar desde Content HQ (después):**
  1. **Página de Content HQ:** agregar a su lista de permisos de Metricool `createScheduledPost` y `getScheduledPosts` (y `getBestTimeToPostByNetwork`, de solo lectura). Tú lo aceptas la primera vez y puedes retirarlo desde el menú de permisos del Artifact.
  2. **Supabase:**
     - función `content-hq-media` v2 con tu inicio de sesión (o el conector propio);
     - carpeta `programar/`;
     - comprobación de huella;
     - limpieza segura.

     Necesita tu autorización para desplegarla, y nada se hace público.
  3. **Reglas del proyecto:** actualizar `AGENTS.md` y `docs/PUBLICACION-SEGURA.md`. Content HQ solo podrá programar una pieza con `publishRequestValid` y un toque tuyo. **No se activa ninguna publicación automática general.**
