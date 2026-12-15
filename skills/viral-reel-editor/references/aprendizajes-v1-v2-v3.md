# Aprendizajes: árbol de Navidad con globos (V1 → V2 → V3, diciembre 2026)

Material: 6 clips de iPhone 12 Pro de la dueña (IMG_1486–1492, verticales por rotación, sin voz):
- 1486: racimos en la mesa;
- 1488: apilado;
- 1489: niveles;
- 1490: forma completa;
- 1491: acentos verdes;
- 1492: estrella.

También había una foto real del árbol terminado sin manos y 3 referencias de terceros, usadas solo para estudiar el estilo:
- A: timelapse con revelación en tienda;
- B: hook palabra por palabra, cortes de 0.4 a 2 s;
- C: etiquetas de medida por nivel y CTA de reserva.

| | V1 (publicada) | V2 | V3 (referencia de calidad) |
|---|---|---|---|
| Duración | 33 s | 22 s | 18.75 s (10 compases a 128 BPM) |
| Opinión de la dueña | «Demasiado básica, parece plantilla de tutorial» | «Mejoró, pero necesito todavía más creativa» | Elegida como referencia inicial de calidad |
| Hook | Título sobre la construcción | «¿Y si hacemos un árbol de Navidad con globos?» con palabras que entran de golpe | Empieza con **el resultado**: «¡Este árbol está hecho de GLOBOS!» sobre la foto final, con un golpe de zoom en cada beat |
| Paso del hook a la construcción | Corte normal | Corte | **Rebobinado**: desenfoque, líneas de VHS, «⏪ REWIND» y la música frenada como cinta |
| Ritmo | Tomas largas, tutorial | Cortes con la música, speed ramps | Un corte por beat en los racimos; los acentos verdes se aceleran a medio beat; el pop suena en cada corte |
| Encuadre | Mesa vacía visible | Mejor | Zoom de 1.5 a 2× sobre la acción: sin espacio vacío |
| Textos | Una sola etiqueta repetida | Varios estilos grandes | Un estilo distinto por sección: golpe, etiqueta, burbuja que se escribe, manuscrita con puntos y encuesta |
| Revelación | Clip con manos | Foto con flash, brillo y destellos | Silencio, luego impacto, flash, temblor, barrido de luz y destellos sobre la foto |
| Cierre / CTA | Guarda y comparte (pastillas) | «Guarda esta idea para Navidad» con un marcador que se rellena | Cierre de 2.8 s con la pregunta «¿Lo harías en rojo o en verde?» en botones de encuesta: invita a comentar |
| Loop | No | No | El último cuadro tiene el encuadre del primero y la música dura compases exactos |
| Marca | «con globos Sensacional» en la portada (la dueña pidió quitarlo) | — | «Látex Sensacional» pequeño y semitransparente durante la construcción |

## Qué funcionó, en orden de impacto
1. **Empezar con el resultado.** Lo más llamativo va en el segundo 0. El proceso se cuenta después, como un flashback.
2. **Todo pegado al beat.** El cerebro percibe la edición como «profesional» cuando los cortes, los golpes de zoom, los textos y los efectos de sonido caen en el mismo pulso.
3. **Acelerar hacia el clímax.** Los cortes se acortan (1 beat y luego ½ beat), hay silencio antes del impacto y la revelación explota.
4. **Encuadre lleno.** El zoom sobre la acción eliminó la sensación de video casero.
5. **Variedad de textos.** Ningún estilo se repite dos veces seguidas.
6. **El cierre pide una acción fácil.** Una pregunta de dos opciones invita a comentar más que «guarda y comparte».
7. **Loop.** El final se conecta con el inicio, así que la gente lo ve más de una vez.

## Errores que ya no se repiten
- **Textos que tocan los bordes o se encimaban.**
  - Títulos de 98 a 112 px como máximo por línea larga.
  - `display: inline-block` en los bloques con fondo.
  - `whiteSpace: nowrap` en las pastillas.
- **Rebotes del spring que cortaban el título.** Usar damping de 13 a 14 en textos grandes.
- **Signos huérfanos** («?» solo en una línea). Construir las líneas con la palabra pegada al signo: «verde?».
- **Mesa vacía al inicio de un clip.** Mover el punto de entrada y hacer zoom sobre la acción.
- **Estrella cortada arriba.** Revisar el encuadre del objeto más alto. Si el original ya viene cortado, decirlo.
- **El AAC sube el pico real unos 2.7 dB.** Masterizar con `masterizar.sh` (prelimitador, loudnorm en dos pasadas y AAC twoloop).
- **Remotion entrega rango de color completo (yuvj420p).** Convertir a rango TV bt709 (`masterizar.sh`).

## Pendientes de este caso
- Las medidas y cantidades reales del árbol no están confirmadas (el catálogo solo tiene Sensacional de 9″ perla/pastel). Agregarlas con `Medida` cuando la dueña las dé.
- Comparar los resultados reales de V1, V2 y V3 (Metricool, en solo lectura) unas 48 h después de publicar cada una y anotarlos en `registro-de-reels.md`.
