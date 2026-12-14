# Decisiones aprobadas y reglas vigentes

Memoria compartida para Claude Code, Codex y ChatGPT. Cada decisión la tomó la dueña o salió
de una instrucción suya en una fecha concreta. **Agrega entradas nuevas arriba y no reescribas
las anteriores:** si una decisión cambia, registra la nueva y marca la anterior como «sustituida».
En la app, la colección `learnings` («Memoria» en Inteligencia) guarda los aprendizajes de datos.
Este archivo guarda las decisiones de trabajo.

| Fecha | Decisión | Origen |
|---|---|---|
| 2026-12-14 | La V3 del Reel del árbol de Navidad es la referencia inicial de calidad. Sus aprendizajes de V1, V2 y V3 quedan en la skill `viral-reel-editor` (Balloon Store y Joy Lab). Cada Reel debe adaptarse a su contenido y objetivo, no repetir una plantilla. Se conservan todas las versiones para comparar resultados. | Indicación de la dueña |
| 2026-11-20 | Instalar solo skills revisadas con `skill-auditor` que aporten una función nueva. Se copian sin modificar, con licencia y suma de verificación. | Indicación de la dueña |
| 2026-11-20 | Una sola fuente de marca para todas las herramientas: `brand/BRAND-BRAIN.md`, `brand/profile.json` y `catalog/catalog.json`. | Indicación de la dueña |
| 2026-11-20 | No instalar herramientas en las computadoras de la dueña. Se trabaja en el entorno de la nube. | Indicación de la dueña |
| 2026-11-19 | El investigador semanal no se programa solo. Para activarlo se necesita autorización expresa de una tarea programada de Claude Code. | Indicación de la dueña |
| 2026-11-18 | Investigar antes de producir. No generar publicaciones en lote: la dueña elige qué ideas se producen. | Indicación de la dueña |
| 2026-11-18 | Metricool es el sistema de programación. Content HQ investiga, diseña y aprueba. No conectar Planoly ni comprar herramientas nuevas. | Indicación de la dueña |
| 2026-11-18 | Las métricas se muestran solo con su fuente y su fecha. Nunca se afirma que una publicación generó ventas sin evidencia. | Indicación de la dueña |
| 2026-11-17 | Solo borradores. No publicar, programar, enviar mensajes a clientes ni modificar Shopify, Zoho, Omnisend o Meta Ads. | Indicación de la dueña |
| 2026-11-17 | El PR #2 de CONTENT-STUDIO no se fusiona sin aprobación. | Indicación de la dueña |
| 2026-11-17 | Usar solo fotos reales de productos; las imágenes generadas nunca sustituyen un producto. | `brand/BRAND-BRAIN.md` |

## Reglas para herramientas de video
- Remotion es gratuito para personas y para empresas de hasta 3 personas. Con 4 o más se necesita licencia de empresa. Antes de usarlo en producción hay que confirmar el tamaño del equipo.
- El render en la nube con servicios de pago (Shotstack, Creatomate, Remotion Lambda) requiere autorización de costo.
- No descargar ni republicar videos ajenos sin autorización.

## Aprobaciones y piezas incompletas (25 nov 2026, decisión de la dueña)

- **Aprobar es solo de la dueña.** Claude no cambia ideas ni piezas reales a «Aprobada» sin su confirmación.
- **Pruebas:** se hacen en una copia local o con el modo de prueba (`?prueba=1`).
  - En modo de prueba, «Aprobar» guarda una aprobación técnica separada (`testApproval`). Nunca escribe `approvedAt`.
  - El registro queda como «prueba técnica», no como «decisión».
  - El Banco de ideas muestra «Aprobación técnica de prueba · no es tu aprobación».
- **Piezas incompletas:** si una pieza tiene material pendiente (`pending`), se muestra como «Incompleta · falta material», con la lista exacta de fotos que faltan. No se puede aprobar ni marcar como publicada hasta completarla.
  - Solo se usan productos y fotos reales de Balloon Store. No se inventan fotos ni montajes.
- **Navegación:** cada pieza con referencia tiene el botón «Ver inspiración original», que abre la ficha dentro de Content HQ, y conserva el enlace a la publicación original.

## Guías visuales (30 nov 2026, autorizado por la dueña)

- C2 es el primer estilo base de «Crear guía visual». No es obligatorio para otras campañas.
- Una guía solo se aplica cuando la dueña aprueba una de sus dos propuestas. Las pruebas usan aprobación técnica (`?prueba=1`).
- Aplicar una guía crea piezas nuevas en borrador. Nunca reemplaza ni aprueba piezas existentes.
- Ajustar el estilo crea una versión nueva y conserva las anteriores.
- Se usan solo productos y fotos reales, en modo completo (sin recortar ni deformar). Si falta una foto, la pieza queda incompleta.

## Publicación segura y versión de Content HQ (1 dic 2026, decisión de la dueña)

**Qué puede hacer Claude y qué requiere aprobación**

- Claude puede investigar, generar ideas, editar videos, comparar versiones y preparar publicaciones de forma automática.
- **Ninguna pieza nueva o modificada se publica sin la aprobación explícita de la dueña** de esa versión: video o imagen final, portada, caption de cada red, redes y fecha y hora.

**Cómo funciona la aprobación**

- Hay un solo sistema oficial de aprobación, compartido por la ficha, Comparar versiones y Publicar video.
- La aprobación guarda la huella exacta de lo aprobado. Si la pieza cambia, la aprobación deja de valer y la pieza vuelve a revisión.
- **Nunca cuentan como aprobación:**
  - piezas con material pendiente;
  - versiones marcadas «no publicar»;
  - aprobaciones técnicas en modo de prueba.
- «Publicar sin pedirme aprobación» queda deshabilitado. El procesador automático de publicación no se activa.

**Versión de Content HQ**

- Ninguna sesión publica una versión de Content HQ que no esté respaldada y verificada en Git.
- La página se reconstruye desde `web/src`.
- Las versiones publicadas fuera de Git se respaldan en ramas `claude/recovery-*`.

**Motor de edición**

- La fuente controlada es `engine/reels/`: una copia de `balloon-store-designer`, con su origen y SHA-256 en `engine/reels/PROVENANCE.json`.
- El original no se modifica.
