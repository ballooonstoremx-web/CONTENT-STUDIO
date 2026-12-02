# Propuestas visuales A, B y C (en revisión, sin aprobar)

Campaña de prueba: «Un cumpleaños, tres niveles». Son 5 diapositivas de 1080×1350 por propuesta.

| Propuesta | Estilo | Estado |
|---|---|---|
| A · Editorial | Blanco, Fraunces, filetes finos | Se conserva |
| B · Comercial | Color sólido, Bebas Neue, círculos blancos | Se conserva |
| C · Híbrida | Portada de B, interiores de A, cierre con «Ver catálogo en balloonstoreco.com» | Elegida para refinar; se conserva sin cambios |
| C2 · Refinada | C con globos más grandes en la portada, concepto «3 ideas», textos ≥ 30 px, cierre con «Encuéntralos en» + balloonstoreco.com en línea propia | **En revisión; no aprobada como plantilla** |

**Archivos de esta carpeta:**

- `abc-diseno-por-capas.json`: las tres propuestas en el formato de capas del editor de Content HQ.
  - Solo hacen referencia a fotos reales de la Biblioteca por su id: Tie Dye `mwl39862wc2hgk`, Estrella `mwl3985ke44m4q` y Número `mwl3985v3sbxpd`.
  - No incluyen imágenes.
- `generar_abc.py`: genera ese JSON.
- `renderizar_abc.cjs`: lo dibuja con el motor real de la app (`renderDesign`) en una copia local. Usa rutas temporales de la sesión en que se creó.

**Reglas que cumple C:**

1. Portada llamativa con los productos reales como protagonistas.
2. Interiores limpios y fáciles de leer.
3. Fotos sin deformar: escala uniforme, y nada se superpone a los productos.
4. Las fotos con fondo blanco van sobre superficies blancas; el Tie Dye usa su transparencia.
5. Textos para inspirar a decoradoras, sin anunciar paquetes ni arreglos que no se venden.
6. Cierre comercial claro con balloonstoreco.com.

**Lo que no se ha hecho:**

- No está guardado en Content HQ ni reemplaza piezas existentes.
- «Crear guía visual» no está implementada.
- Las imágenes renderizadas no se suben a Git (son medios generados): la dueña las tiene en un ZIP.

## C2 (29 nov 2026)

**Archivos:**

- `c2-diseno-por-capas.json` y `generar_c2.py`: la propuesta C2.
- `renderizar_y_revisar_c2.cjs`: dibuja C2 con el motor de la app y revisa cada diapositiva:
  - ningún texto toca un producto;
  - las fotos conservan su proporción original;
  - los textos quedan dentro de un margen de 60 px;
  - el texto más pequeño mide al menos 30 px (≈ 10.8 pt en un teléfono de 390 pt);
  - los textos no se enciman.

**Concepto: tres productos, no montajes terminados.**

- «3 ideas para decorar un cumpleaños»: mesa de regalos, centro de mesa y edad.
- La foto del Número 34" Rosa Gold es la del surtido de dígitos. Se describe así: «La foto muestra los dígitos del 0 al 9».
