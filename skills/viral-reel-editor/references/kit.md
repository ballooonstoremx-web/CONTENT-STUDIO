# El kit (`kit/`)

| Archivo | Para qué |
|---|---|
| `scripts/setup.sh` | Prepara la sesión: fuentes OFL del motor, Remotion 4.0.549 fijado (`npm ci`) y revisión de ffmpeg y numpy |
| `scripts/verificar.sh` | Autoprueba de punta a punta con material sintético |
| `scripts/analizar.py` | Ficha técnica, hojas de cuadros con tiempo, voz, ritmo de cortes de las referencias |
| `scripts/cortar.py` | Tomas desde los originales: velocidad, rotación, encuadre vertical y luz/contraste (sin tocar color) |
| `scripts/mezclar.py` | Música original y efectos de sonido en la rejilla de beats (usa `engine/reels/motor/audio.py`) |
| `scripts/marca_props.py` | Colores de marca desde `brand/profile.json` → props de Remotion |
| `scripts/render.sh` | Render de Remotion (`BORRADOR=1` a mitad de resolución) |
| `scripts/masterizar.sh` | Une audio y video, sonoridad, pico real y rango de color de entrega |
| `scripts/qa.py` | Revisión técnica automática y hoja de cuadros |
| `planes/arbol-v3.*.json` | Planes de corte y audio del caso de referencia |
| `planes/ano-nuevo-gala.*.json` | Planes del anuncio aspiracional de Año Nuevo (negro, dorado y plateado) |
| `planes/ano-nuevo-ia.audio.json` | Música del anuncio con escenas de inspiración IA (sin cortes: usa fotos fijas) |
| `planes/ano-nuevo-ventas.*.json` | Planes del Reel de ventas de Año Nuevo (catálogo con fichas de producto) |
| `remotion/src/kit/` | Piezas reutilizables (abajo) |
| `remotion/src/reels/` | Un archivo por Reel. `ArbolNavidadV3.tsx` es la referencia; `Demo.tsx` es la autoprueba |

## Piezas de `remotion/src/kit`
- **Tiempo:** `rejilla(bpm)` → `F(beat)` en cuadros, `clamp`, `ease`.
- **Marca:** `color('navy' | 'pink' | 'yellow' | 'green' | 'blue' | 'orange', respaldo)`. Los colores llegan por props; el kit no guarda colores de marca.
- **Imagen:**
  - `Clip`: zoom z0→z1, anclaje ox/oy, `punch` al beat, `whipIn`/`whipOut`, `start`, `rate`;
  - `Foto`;
  - `Empuje`: zoom con blur a blanco;
  - `temblor(f)`.
- **Efectos:** `Destellos`, `Flash`, `Barrido`, `Vineta`, `Rebobinado`.
- **Texto:** `Slam`, `Salida`, `Contorneado`, `PalabraGigante`, `Burbuja`, `Manuscrita`, `Etiqueta`, `Medida`, `MarcaDiscreta`, `Encuesta`, `Guardar`.
- **Venta:** `FichaProducto` (foto real del catálogo con nombre y medida), `MuroCatalogo`, `BotonCompra`. Fotos en `public/catalogo/`, descargadas de Shopify en solo lectura, sin filtros ni recortes.
- **Gala:** `FondoGala`, `TextoOro`, `Aparece`, `ConfetiOro`, `DestelloOro` y `Arreglo` (bouquets o centros de mesa de inspiración armados solo con fotos reales recortadas del catálogo; tamaño según la medida real en pulgadas). Rotúlalos como idea, no como foto de un trabajo real.
- **Escenas de inspiración IA** (`reels/AnoNuevoIA.tsx`): solo con autorización expresa de la dueña. Sobre cada globo metálico generado va el recorte oficial del catálogo (escala uniforme y giro, sin recolor). En Remotion solo se añade cámara (`Toma`: Ken Burns, enfoque, bucle al encuadre del hook), barrido de luz y bokeh encima. Cada escena lleva la etiqueta «Inspiración digital (IA)».
- **Fuentes:** `<Fuentes />`, con las familias Baloo, Pop (Poppins), Paci (Pacifico) y Emo (emoji).

## Agregar un Reel
1. Crea `src/reels/MiReel.tsx` y exporta `MI_REEL = {id, frames}` y el componente.
2. Regístralo en `src/Root.tsx`.
3. Comprueba que compile: `cd kit/remotion && npx tsc --noEmit`.
4. Haz un borrador, revisa, haz el final, masteriza y pasa el QA.

Los medios van en la carpeta `public` del trabajo (`clips/`, `foto.jpg`), nunca dentro de `kit/`.
