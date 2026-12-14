---
name: viral-reel-editor
description: Editor profesional de Reels/TikTok para Balloon Store y Joy Lab. Úsala cuando la dueña comparta sus clips (y, si quiere, un video de referencia) y pida un Reel o TikTok editado, «hazme un reel», «edítalo como este video», una V2/V3 más creativa o la portada del Reel. Analiza clips y referencias, decide la dirección creativa según el contenido y el objetivo, corta al ritmo de la música con Remotion y FFmpeg, agrega textos animados, música y efectos originales, CTA y loop, y entrega un MP4 1080×1920 verificado. No publica ni programa.
---

# viral-reel-editor

Convierte los clips originales de la dueña en un Reel terminado de nivel creador profesional.
La **V3 del árbol de Navidad (dic 2026)** es la referencia inicial de calidad: el piso, no el molde.
Cada video tiene que sentirse diferente.

**Entrada mínima:** los clips de la dueña y, si los comparte, uno o más videos de referencia.
**Salida:** un MP4 terminado, revisado y guardado en `generated/<fecha>-<tema>/`, con su portada si la pide,
y un mensaje corto en lenguaje sencillo. La dueña no es programadora: no le pidas comandos ni decisiones técnicas.

## Reglas que no se negocian

Estas reglas mandan sobre todo lo demás de esta skill. Se repiten de `AGENTS.md`, `docs/PUBLICACION-SEGURA.md`, `docs/DECISIONES.md` y `brand/BRAND-BRAIN.md`.

1. **No publicar ni programar.** Entregar no es publicar. Publicar requiere la aprobación de la dueña de esa versión exacta (`docs/PUBLICACION-SEGURA.md`).
2. **Material ajeno, solo para estudiar.** Las referencias se usan únicamente para analizar el estilo. Ni su imagen ni su audio entran al Reel.
3. **Los globos no se tocan.** No cambies sus colores, formas ni diseños. La corrección de color solo ajusta luz y contraste: sin saturación, sin tono, sin filtros de color. No uses IA generativa sobre el producto.
4. **No inventes.** Nada de cantidades, medidas, pasos, precios, productos ni resultados. Una medida aparece en pantalla solo si la dueña la confirmó o si está en `catalog/catalog.json`. Si falta un dato, entrega sin él y pregúntalo en una línea.
5. **Música con licencia comercial.** Por defecto, la música original que sintetiza el motor. Usa una pista externa solo si la dueña confirma que tiene licencia comercial para usarla.
6. **Nada de pagos sin autorización.** Higgsfield u otro servicio de pago se usa solo si:
   - está conectado y se probó en esta sesión;
   - aporta un efecto puntual que Remotion no logra;
   - la dueña aprobó proveedor, modelo, alcance y costo.

   Nunca lo reemplaces en silencio por otro servicio.
7. **Nada de medios en Git.** Clips, fotos, referencias y MP4 se quedan en `generated/` o en el scratchpad. En Git solo va código, planes y documentación.
8. **No sobrescribas versiones.** Cada versión lleva su propio nombre (`…-V2-…`, `…-V3-…`), para poder comparar resultados reales después.
9. **Remotion es gratuito** porque el equipo es de 2 personas (confirmado el 2026-12-07). Si el equipo llega a 4 o más, avisa antes de renderizar.

## Preparación (una vez por sesión)

```bash
bash skills/viral-reel-editor/kit/scripts/setup.sh
```

```bash
bash skills/viral-reel-editor/kit/scripts/verificar.sh
```

- `setup.sh` prepara las fuentes, instala Remotion 4.0.549 fijado y comprueba ffmpeg y numpy.
- `verificar.sh` es la autoprueba de punta a punta con material sintético. Debe terminar en `VERIFICACION_OK`.

Lee también `brand/BRAND-BRAIN.md` y `brand/profile.json`. Para **Joy Lab** no hay perfil de marca en el repositorio: antes de usar colores o logo, pide a la dueña su perfil confirmado (`brand/joy-lab/profile.json`). No lo inventes.

## Flujo

El detalle de cada paso está en `references/`. Trabaja en `generated/<AAAA-MM-DD>-<tema>/trabajo/`, que no entra en Git.

### 1. Analizar (references/analisis.md)

`kit/scripts/analizar.py --clips … --refs … --salida trabajo/analisis`. Mira **todas** las hojas de cuadros.

**De cada clip anota:**
- qué acción ocurre y en qué segundo;
- dónde hay manos;
- dónde hay mesa o espacio vacío;
- si existe una toma del resultado terminado sin manos;
- si hay voz.

**De cada referencia anota:**
- el hook (texto y primer cuadro);
- el ritmo de cortes;
- los estilos de texto;
- las transiciones;
- cómo revela el resultado;
- el CTA;
- si tiene loop.

Escribe en `trabajo/analisis.md` qué técnicas vas a adaptar, en tus palabras. Nunca copies sus textos.

### 2. Dirección creativa (references/direccion-creativa.md)

Define **objetivo** (alcance, guardados, comentarios o ventas) y **ángulo**. Después elige una combinación de estas cartas:

- hook;
- estructura;
- tempo;
- paleta de textos;
- transición firma;
- revelación;
- cierre;
- loop.

**Regla anti-plantilla:** revisa `references/registro-de-reels.md` y cambia al menos 3 de las 8 cartas respecto al Reel anterior de la misma marca. Anota la combinación en el registro.

### 3. Guion de tiempos

1. Elige el BPM según la energía:
   - 120–128 para construcción;
   - 100–110 para algo emocional o ASMR;
   - 140 para un antes y después rápido.
2. Fija la duración en compases completos, para que el loop cierre exacto. Ejemplo: 40 beats a 128 BPM = 18.75 s.
3. Escribe una tabla con estas columnas: beat de inicio, beat de fin, toma, encuadre, texto y efecto de sonido.

Todo cae en beats o medios beats: cortes, golpes de zoom, entradas de texto y efectos de sonido.

### 4. Cortar

1. Escribe `trabajo/cortes.json`. El ejemplo está en `kit/planes/arbol-v3.cortes.json`.
2. Ejecuta `kit/scripts/cortar.py trabajo/cortes.json trabajo/public/clips`.
3. Usa `velocidad` mayor que 1 para comprimir acciones largas (speed ramp). Quita los tiempos muertos.
4. Elimina el espacio vacío desde el encuadre: usa `z0`/`z1` de 1.5 a 2.0 y `ox`/`oy` sobre la acción.

### 5. Componer en Remotion

1. Crea `kit/remotion/src/reels/<Nombre>.tsx` con las piezas de `kit/remotion/src/kit/`. La lista de piezas está en `references/kit.md`.
2. Regístralo en `Root.tsx`.
3. `ArbolNavidadV3.tsx` es el ejemplo completo. Estúdialo, pero no lo copies con otros textos.
4. Si una pieza nueva sirve para el futuro, agrégala al kit en lugar de dejarla dentro de un solo Reel.
5. Genera los colores de la marca con `kit/scripts/marca_props.py <marca> trabajo/props.json`.

### 6. Audio (references/audio.md)

1. Escribe `trabajo/audio.json`. El ejemplo está en `kit/planes/arbol-v3.audio.json`.
2. Ejecuta `kit/scripts/mezclar.py`.
3. Estilos disponibles:
   - `navidad` (con cascabeles);
   - `pop`;
   - `suave`;
   - `pista` (solo con una licencia confirmada).
4. Cada efecto de sonido va pegado a una acción real o a un corte:
   - pop: un racimo o globo que aparece;
   - whoosh: un movimiento de cámara;
   - impact: la revelación;
   - sparkle: un brillo o la estrella.

   Usa el silencio (`silencios`) antes del impacto y el frenado de cinta (`cinta`) para el rebobinado.

### 7. Render y masterizado

1. Haz un borrador: `BORRADOR=1 kit/scripts/render.sh <Comp> trabajo/borrador.mp4 trabajo/public trabajo/props.json`.
2. Revisa el ritmo del borrador con su hoja de cuadros.
3. Haz el render final con el mismo comando sin `BORRADOR`.
4. Masteriza con `kit/scripts/masterizar.sh video.mp4 audio.wav final.mp4`.

### 8. Control de calidad (references/qa.md)

1. Ejecuta `kit/scripts/qa.py final.mp4 --min … --max … --loop --hoja trabajo/qa.jpg --reporte trabajo/qa.json`. Debe pasar todo.
2. **Revisa la hoja de cuadros a ojo** y corrige antes de entregar:
   - textos cortados, encimados o que tocan los bordes;
   - signos sueltos;
   - encuadres con mesa vacía;
   - manos en la revelación;
   - globos deformados;
   - saltos entre el final y el inicio.

### 9. Entregar

1. Copia el resultado a `generated/<fecha>-<tema>/reel-<tema>[-Vn]-1080x1920.mp4`. No sobrescribas versiones anteriores.
2. Envíalo a la dueña.
3. Escríbele en lenguaje sencillo:
   - una tabla de «lo que pediste → cómo quedó»;
   - lo que no se pudo hacer y por qué (datos sin confirmar, tomas que no existen);
   - los resultados de la revisión técnica;
   - que no se publicó nada.
4. Si lo pide, agrega la portada (`references/portada-y-texto.md`), la hora sugerida (Metricool en solo lectura: `getBestTimeToPostByNetwork`) y el caption.
5. Agrega una fila a `references/registro-de-reels.md`.

## Cuándo preguntar (máximo una pregunta corta)

Pregunta solo si no puedes producir sin el dato, por ejemplo: no hay clips o la marca no tiene perfil.
Si falta algo que no bloquea, entrega lo mejor posible y pregúntalo al final:
- medidas o cantidades sin confirmar;
- la toma del resultado terminado sin manos;
- la licencia de una canción.

Si no hay un video del resultado terminado sin manos, usa una foto real de la dueña con movimiento (como en V3) y avísale.
