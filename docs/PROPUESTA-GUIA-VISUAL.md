# Propuesta: calidad visual y «Crear guía visual» (29 nov 2026)

Estado: **propuesta y prueba visual, sin cambios de código.** Se implementa solo cuando la dueña lo apruebe.

## 1. Qué se pudo verificar de cada referencia

Ninguna página se pudo abrir desde esta sesión. La red de la sesión no permite esos dominios y la consulta DNS falla (`ENOTFOUND`) antes de enviar la petición. No se afirma nada sobre su contenido.

| Enlace | Resultado |
|---|---|
| samdespo.com/resources/design-inspiration-websites | No accesible (DNS bloqueado) |
| guipaulino.app/secret/ | No accesible |
| oodahost.ai | No accesible |
| cta-reel-19nov.lovable.app | No accesible |
| posts.design | No accesible |
| adfolio.design | No accesible. Tampoco se pudo confirmar cuál es el dominio de Adfolio. |
| 21st.dev | No accesible |
| pinterest.com | No accesible. Además suele pedir sesión iniciada. |

Hay dos maneras de usarlas sin inventar:

- **Capturas.** Guardarlas en Inspiración, como ya se hace con los Reels; «Analizar con Claude» lee la captura.
- **Red.** Permitir esos dominios en la configuración de red del entorno. Esto lo decide la dueña.

Firecrawl y Perplexity no se usaron porque consumen créditos.

## 2. Auditoría: lo que ya existe

| Necesidad | Ya existe en Content HQ | Falta |
|---|---|---|
| Guardar referencias | Guardar inspiración: captura, etiquetas, colecciones, detección de duplicados | Nada |
| Analizar una referencia | «Analizar con Claude»: hook, estructura, técnica, utilidad, observaciones y suposiciones | Análisis **visual** (composición, tipografía, jerarquía, color, ritmo) y de **2 a 4 referencias juntas** |
| Marca | Colores y tipografías de `profile.json`, paso Marca en Estudio, banco de imágenes | Reglas de diseño por campaña: retícula, escala tipográfica, tratamiento de foto, ritmo |
| Diseño editable | Editor por capas (#disenar): fondo de color o foto, bloques, fotos con recorte de blanco, texto con 5 tipografías, opacidad | Plantillas generadas a partir de una guía. Faltan además: espaciado entre letras, sombras, rotación y texto con contorno. |
| Portada de Reel | Portada desde una toma, con texto | Portada diseñada por capas con zonas seguras |
| Comparar | Cuadrícula IG del calendario (piezas planeadas junto a publicadas) | Comparar una muestra contra piezas anteriores lado a lado |
| Reel de varias escenas | Editor de Reel (tomas, recortes, subtítulos, hook, versiones, MP4) y render FFmpeg | Movimiento en fotos (zoom o paneo), transiciones, escenas diseñadas por capas y audio con licencia |

## 3. Prioridad 1: carruseles, portadas y Stories

La prueba visual está en el apartado 6. Reglas que se probaron, todas tomadas de la marca y no de las referencias bloqueadas:

- **Retícula** de 80 px de margen. Los textos de la portada de Reel quedan entre y=300 y y=1500: libres de la interfaz de Instagram y dentro del recorte de la cuadrícula.
- **Jerarquía:**
  1. Etiqueta corta en mayúsculas (Inter 800).
  2. Titular Fraunces de 88 a 128 px.
  3. Texto Inter 500 de 38 a 42 px.
  4. Una sola llamada a la acción por pieza.
- **Ritmo:** portada azul marino → niveles en beige con un acento distinto cada uno (azul, amarillo, rosa) → cierre rosa. Unas barras de progreso indican «desliza».
- **Tratamiento de foto:** producto completo sobre tarjeta blanca con un bloque de color desplazado (profundidad sin sombras). Siempre con foto real de la Biblioteca o del catálogo.
- **Composición «escalera»:** tres tarjetas iguales que suben. Se repite en la portada, el cierre y la portada del Reel.

## 4. Prioridad 2: componentes de 21st.dev

No se pudo abrir 21st.dev, así que no se verificó su catálogo ni su licencia. Lo que sí se sabe de Content HQ:

- Es un solo archivo HTML con JavaScript sin paso de compilación y funciona como Artifact.
- Los componentes de React y Tailwind necesitarían React, Tailwind y un empaquetador. Eso rompe la arquitectura actual y el funcionamiento como Artifact.

**Recomendación:**

- No instalar nada.
- Si la dueña comparte capturas de componentes concretos, se reproducen en CSS y JavaScript propios. Por ejemplo: una paleta de comandos, mejores pestañas o una tabla con filtros.
- Cada uno se audita antes con `skills/skill-auditor`, si trae código.

## 5. Prioridad 3: varias escenas sin Higgsfield

No se pudo verificar el flujo de Gui Paulino. Aun así, sin servicios de pago se puede lograr:

- **Escenas** = tomas del Editor de Reel, con fotos y clips reales.
- **Movimiento:**
  - En el navegador: zoom o paneo suave en el canvas.
  - En la nube: filtro `zoompan` de FFmpeg.
- **Transiciones:**
  - En el navegador: fundido entre tomas.
  - En la nube: `xfade` de FFmpeg.
- **Escenas diseñadas:** usar una diapositiva del editor por capas como escena; por ejemplo, la portada de esta prueba.
- **Audio:** importar audio original o de la biblioteca comercial de CapCut. Regla de marca 6.

**Lo que no se hace:**

- Generar imágenes o video con IA: Higgsfield, Kling, etc.
- Sustituir productos con imágenes generadas. Lo prohíbe la regla de marca 2.

## 6. Prueba visual (solo para revisión)

La prueba se hizo con la idea «Un cumpleaños, tres niveles» y tres fotos reales de la Biblioteca: Tie Dye Happy Birthday, Estrella iridiscente pastel y Número 34" Rosa Gold. Incluye un carrusel de 5 diapositivas de 1080×1350 y una portada de Reel de 1080×1920.

- Se construyó en el formato de capas de la app y se renderizó con su motor (`renderDesign`).
- Se abrió en el editor por capas de una copia local: cada texto, foto, número y barra es editable.
- **No se guardó en Content HQ** ni reemplaza el carrusel actual.

## 7. «Crear guía visual»: propuesta de función

Reutiliza Inspiración, Campañas y el editor por capas. No hay biblioteca nueva.

1. **Elegir.** En Inspiración se marcan de 2 a 4 referencias con captura y se pulsa «Crear guía visual».
2. **Analizar.** Claude recibe las capturas y devuelve, separando lo observado de lo supuesto:
   - composición (retícula, márgenes, posición de la foto);
   - tipografía (familia aproximada, tamaños relativos, peso);
   - jerarquía (orden de lectura);
   - colores (proporciones);
   - ritmo entre diapositivas.
3. **Traducir a la marca.**
   - Las reglas se convierten a los colores y tipografías de `profile.json`; nunca se copian textos ni diseños ajenos.
   - Se guardan en la campaña (`campaigns`, campo `visualGuide`), con referencias a las inspiraciones usadas.
4. **Muestra editable.**
   - Genera un carrusel, una portada de Reel y una Story por capas, con fotos reales elegidas de la Biblioteca o del catálogo.
   - Si falta una foto, la pieza queda «Incompleta · falta material».
5. **Comparar.** Vista lado a lado de la muestra y las últimas piezas, como `comparacion.png`. Las publicadas muestran sus métricas de Metricool con fuente y fecha.
6. **Aprobar.** La guía solo se aplica a nuevas piezas cuando la dueña la aprueba (no hay aprobación técnica).

**Fuera de alcance:** nuevas skills o conectores, generación de imágenes con IA y gastos.
