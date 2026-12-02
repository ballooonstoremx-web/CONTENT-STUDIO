# Guías visuales (30 nov 2026)

Estilos reutilizables por campaña. Se construyen sobre la Biblioteca de inspiración, el editor por capas, las Campañas y las piezas de Content HQ.

- Las guías se guardan en `settings` con `kind: "visualGuide"`. No hay colecciones nuevas.
- Nada se publica, se programa ni reemplaza piezas existentes.

## Estilo inicial: C2

- La dueña autorizó **C2 · 3 ideas** como primer estilo base. Está incluido en la app y no es obligatorio para otras campañas.
- Genera un carrusel de 5 diapositivas: portada amarilla, interiores editoriales y cierre azul marino con «Encuéntralos en» y balloonstoreco.com.
- También genera una portada de Reel (1080×1920) y Stories (3 cuadros de 1080×1920).
- Para cambiar su estilo, se pulsa «Duplicar para ajustarla». C2 no se modifica.
- A, B y C siguen en `docs/propuestas-visuales/` como referencias anteriores.

## Cómo se usa

1. **Elegir inspiraciones.** En Investigar › Inspiración, marca «Para guía visual» en 2 a 4 tarjetas y pulsa «Crear guía visual».
2. **Indicar qué te gusta.** Por referencia: portada, tipografía, composición, colores o estilo, más un comentario opcional.
3. **Contenido de la muestra.** Hasta 3 productos reales del catálogo y textos. La foto es la de la Biblioteca o la oficial del catálogo, que se agrega a la Biblioteca sin modificarla.
4. **Analizar y crear 2 propuestas.**
   - Claude analiza solo las capturas y los datos de cada referencia, separando lo que se ve de lo que supone.
   - Propone dos direcciones originales con la paleta y las tipografías de la marca. Los colores fuera de la paleta se descartan.
   - Sin Claude no hay análisis. La app lo dice y ofrece dos variaciones base.
5. **Aprobar.** Solo la dueña aprueba una dirección. En modo de prueba (`?prueba=1`) la aprobación queda como técnica y no cuenta como suya.
6. **Usar en una campaña.** Se elige en «Usar en campaña». Cada campaña puede tener su propio estilo.
7. **Aplicar a nuevas piezas.**
   - Crea en borrador un carrusel, una portada de Reel y Stories. Se pueden desmarcar formatos.
   - El Reel recibe como tomas iniciales las fotos reales de cada idea.
   - Si falta una foto, la pieza queda «Incompleta · falta material» y no se puede aprobar.
   - Todo se edita en el editor por capas: textos, fotos, colores, tipografías y CTA. La portada del Reel se abre con «Editar portada».
8. **Versiones.** «Ajustar estilo» guarda una versión nueva y «Restaurar» crea otra; nunca se borran. Las piezas ya creadas no cambian.
9. **Comparar.** La guía muestra su muestra junto a las portadas de las últimas piezas con diseño.

## Prueba completa (30 nov 2026)

- **Pruebas automáticas:** `tests/test_guias.py` (42 comprobaciones en navegador, con datos sintéticos). Suite total: 54 pruebas en verde.
- **Copia local con datos reales:**
  - **Cumpleaños con C2:** carrusel, portada de Reel y Stories completos, con las fotos reales de la Biblioteca.
  - **Navidad con una guía nueva:**
    - Inspiraciones: la captura real de @clarmstrong y dos capturas de prueba (portadas A y B).
    - Productos reales del catálogo: Látex Surtido Navideño Perla, Estrella Roja 18" y Estrella Blanco y Dorado 18".
    - Aprobación técnica, porque la dueña no la ha aprobado.
  - Las dos campañas tienen estilos distintos y no se reemplazó ninguna pieza.
- **En Content HQ:** solo se agregó la muestra editable de C2 (3 borradores, sin campaña). La guía de Navidad no se creó: necesita inspiraciones elegidas y aprobadas por la dueña.
