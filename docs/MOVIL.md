# Content HQ en el teléfono

En pantallas de hasta 760 px (cualquier iPhone), Content HQ muestra una capa móvil encima de la versión de escritorio. En la computadora no cambia nada.

- **Código:** `web/src/intel13.js` y `web/src/movil.css`.
- **Construcción:** se incluyen al construir con `python3 web/src/build.py`.

## Qué hay en el teléfono

| Pestaña | Qué hace |
|---|---|
| **Inicio** | Publicaciones de hoy, pendientes de aprobación y próximos horarios. Botones para guardar una inspiración y revisar Reels. |
| **Reels** | Listas «Por revisar», «Aprobados» y «Publicados». Al tocar un Reel se abre el video vertical completo, con sonido. Debajo están los captions de cada red y la portada. Ahí mismo se aprueba la versión o se autoriza la publicación. |
| **Inspiración** | La biblioteca de siempre, más el botón «Pegar enlace de Instagram». |
| **Calendario** | Agenda vertical por día. Cada estado tiene su color: borrador, por aprobar, aprobado, programado y publicado. Se puede filtrar por estado. «Ver por mes» abre la vista anterior, con metas, cuadrícula de Instagram y cambio de fecha. |
| **Más** | Todas las secciones del menú de escritorio. Ninguna función se quitó. |

**Comparar versiones** muestra un reproductor grande y una versión a la vez. Al cambiar de versión con el botón, o deslizando el video, sigue desde el mismo segundo. La cuadrícula de escritorio sigue disponible.

## Aprobación y publicación

El teléfono usa exactamente el mismo sistema oficial que el escritorio. Ver `docs/PUBLICACION-SEGURA.md` y `web/src/intel12.js`.

- **Aprobar esta versión** guarda la huella de la versión, pero no publica.
- **Autorizar publicación** exige el video final, la portada, el caption de cada red elegida y la fecha y hora. Si la pieza cambia después, vuelve a revisión.
- Nada en la capa móvil publica ni programa por sí solo.

## Pruebas

`tests/test_movil.py` corre `tests/e2e/movil_e2e.mjs` en cuatro tamaños de iPhone: 320×568, 375×667, 390×664 y 430×739. Comprueba:

- que no haya desplazamiento horizontal en ninguna de las 37 vistas;
- que no haya botones cortados ni botones de menos de 40 px en las vistas móviles;
- el video completo con audio;
- aprobar, autorizar y cancelar;
- Comparar;
- la agenda;
- el menú «Más»;
- pegar un enlace de inspiración;
- que el escritorio siga sin cambios.

Las pruebas usan videos WebM porque el navegador de pruebas no reproduce H.264. En el iPhone, los Reels son MP4.

## Ponerlo en la pantalla de inicio (recomendación)

**Recomendado: el Artifact privado de claude.ai.** Una vez publicada esta versión en el mismo enlace, con la autorización de la dueña:

1. Abre el enlace del Artifact en Safari, con tu sesión de claude.ai iniciada.
2. Toca Compartir › «Agregar a pantalla de inicio».
3. El ícono abre Content HQ con tus datos reales (la base de datos del Artifact) y sigue siendo privado, porque pide tu sesión de claude.ai.

**Compartir desde Instagram:**

- **Hoy:** Copiar enlace › Content HQ › «Pegar enlace de Instagram».
- **Pendiente de verificar:** Safari en iOS no deja que una página web aparezca como destino al compartir. La alternativa sería un Atajo de iOS que abra el Artifact con `#guardar?u=<enlace>`. Primero hay que comprobar si claude.ai pasa ese `#` a la página.

**No recomendado por ahora:** una app propia (PWA) en otro hosting. Exige sacar los datos de claude.ai, crear un inicio de sesión y pagar un servicio. Además, iOS tampoco la acepta como destino al compartir.
