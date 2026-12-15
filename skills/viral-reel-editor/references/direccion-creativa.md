# Paso 2: dirección creativa sin plantilla

Cada Reel se arma combinando **8 cartas**. Primero el objetivo, luego el contenido y al final la referencia.
Cambia al menos 3 cartas respecto al Reel anterior de la misma marca (ver `registro-de-reels.md`).

## 0. Objetivo → qué optimizar
| Objetivo | Optimiza | Cierre natural |
|---|---|---|
| Alcance (viral) | Hook de 0–1 s, ritmo, loop | Pregunta o loop sin CTA |
| Guardados | Pasos claros, «tutorial en 15 s» | «Guarda esta idea…» |
| Comentarios | Opinión dividida o elección | Encuesta de 2 opciones, «¿cuál eliges?» |
| Ventas B2B (decoradoras, tiendas, revendedores) | Producto real, medidas confirmadas, «por qué este globo» | «Pide tu cotización / mayoreo» (solo con un CTA aprobado; `brand/profile.json` → `cta`) |

## 1. Hook (0–1.5 s)
- **Resultado primero** (V3): el producto terminado más una afirmación sorprendente.
- **Pregunta** (V2): «¿Y si…?». Funciona si la imagen ya intriga.
- **Número o reto:** «1 bolsa de globos → ___». Solo con cantidades confirmadas.
- **Antes y después partido:** pantalla dividida o barrido.
- **Error común:** «Deja de hacer esto con tus globos…». Solo si el error es real y la dueña lo confirma.
- **POV:** «POV: tu clienta pidió…».
- **ASMR / sonido:** el primer sonido real (inflar, foil) sin texto, con texto al segundo 1.

## 2. Estructura
- **Flashback:** resultado → rebobinado → proceso → revelación (V3).
- **Lineal acelerado:** inicio → pasos que se aceleran → revelación (V2).
- **Lista:** 3 tips o 3 ideas, cada una con su propio golpe.
- **Comparación:** A frente a B, con la elección al final.
- **Loop puro:** el final es literalmente el inicio, sin CTA.

## 3. Tempo
- **Construcción / energía:** 120–128 BPM. Cortes de 1 beat que bajan a ½ beat antes del clímax.
- **Emocional / premium:** 96–110 BPM. Tomas de 2 beats, cámara lenta (velocidad < 1) y menos texto.
- **Antes y después rápido:** 140 BPM. Ráfagas de ½ beat.

## 4. Paleta de textos (elige 3 o 4, no todos)
Golpe (`Slam`), `Etiqueta`, `Burbuja` que se escribe, `Manuscrita` con puntos, `PalabraGigante` letra por letra, `Medida` con flecha (solo datos confirmados), `Encuesta` y `Guardar`.
- No repitas el mismo estilo en dos secciones seguidas.
- Máximo 3 o 4 palabras por pantalla.
- Zona segura: el texto entre y=250 y y=1500, para no chocar con la interfaz de Instagram y TikTok.
- Colores siempre de `brand/profile.json`. El blanco con contorno navy funciona sobre cualquier toma.

## 5. Transición firma (una por Reel, que sea memorable)
Rebobinado de cinta (V3), whip vertical, empuje con blur a blanco (V2/V3), match cut por forma o color, flash al beat, zoom punch en racha, barrido de luz.

## 6. Revelación
- **Impacto:** silencio de medio beat, boom, flash, temblor y destellos (V3).
- **Lenta premium:** cámara lenta, barrido de luz y sin texto los primeros 2 segundos.
- **Giro 360°:** solo si existe la toma.
- **Comparación:** antes y después lado a lado.

Si no existe una toma del resultado sin manos, usa una foto real y avisa. Nunca generes el producto con IA.

## 7. Cierre (máximo 3 s si el objetivo es alcance)
Encuesta de 2 opciones, «Guarda esta idea», pregunta abierta, CTA de venta aprobado o loop sin texto.

## 8. Loop
- Haz que el último cuadro coincida con el primero (mismo encuadre o misma foto) y que la música dure compases completos.
- Revisa con `qa.py --loop`: la diferencia debe ser ≤ 0.06.

## Higgsfield u otra IA de video
Evalúala solo para un efecto puntual que el kit no logre, por ejemplo un movimiento de cámara sobre la foto final. Antes, deben cumplirse las tres condiciones:
1. Está conectada y se probó en solo lectura.
2. El efecto no altera los globos.
3. La dueña aprobó proveedor, modelo, alcance y costo.

En V1, V2 y V3 no hizo falta.
