# Paso 1: analizar clips y referencias

1. Ejecuta `kit/scripts/analizar.py --clips … --refs … --salida trabajo/analisis`.
2. Abre cada `hojas/*.jpg`. Cada cuadro lleva su segundo en amarillo.
3. Para afinar un momento, saca más cuadros solo de ese tramo:

```bash
ffmpeg -ss 60 -t 8 -i CLIP -vf "fps=4,scale=120:213,tile=16x2" -frames:v 1 tramo.jpg
```

## Clips propios: inventario
Llena una tabla con estas columnas: clip, segundo de inicio y fin, acción, calidad (luz, foco, manos, mesa vacía) y uso posible (hook, paso, detalle, revelación, cierre).

Busca en especial:
- **El resultado terminado sin manos.**
  - Si existe, es el hook y la revelación.
  - Si no existe, usa una foto real de la dueña con movimiento y avísale.
- **Acciones con «golpe».** Por ejemplo, un globo que cae, un racimo que se coloca o algo que se infla. Esas tomas van en un beat, con pop.
- **Repeticiones.** Si una acción se repite (por ejemplo, 4 racimos), es material para una secuencia rápida de 1 beat por toma.
- **Voz.** Con `proporcion_fuerte` > 0.25 hay audio útil: escúchalo. Si hay voz, los subtítulos son obligatorios y la música va más baja.
- **Movimiento de cámara o mano** que sirva como transición natural (whip, empuje o match cut por forma o color).

## Referencias: qué extraer (solo técnica, nunca material)
| Aspecto | Pregunta |
|---|---|
| Hook | ¿Qué se ve en el cuadro 0? ¿Texto o imagen? ¿Cuántas palabras? ¿Cómo entran? |
| Ritmo | ¿Cuánto dura la toma promedio (`toma_promedio_s`)? ¿El ritmo acelera hacia el final? |
| Textos | ¿Cuántos estilos usa? ¿Tamaño, posición y animación? ¿Hay etiquetas que señalan partes del producto? |
| Transiciones | Cortes secos, whip, zoom, match cut, flash… |
| Revelación | ¿Cómo llega? ¿Hay silencio, impacto o cámara lenta? |
| CTA | ¿Pide guardar, comentar, comprar o reservar? ¿Cuánto dura? |
| Loop | ¿El final conecta con el inicio? |
| Audio | ¿Es tendencia, voz o ASMR? ¿Los efectos de sonido coinciden con las acciones? |

Escribe en `trabajo/analisis.md` de 3 a 5 técnicas para adaptar y por qué encajan con este contenido. **Adaptar** es aplicar la técnica a los clips propios. Nunca es copiar el texto, el orden exacto ni el audio de la referencia.

Si no hay referencia, usa `aprendizajes-v1-v2-v3.md` y `direccion-creativa.md` como punto de partida.
