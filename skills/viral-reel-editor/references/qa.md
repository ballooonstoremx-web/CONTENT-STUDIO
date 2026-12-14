# Paso 8: control de calidad antes de entregar

## Automático (`qa.py`): todo debe salir OK
- 1080×1920, 30 fps, H.264 High, yuv420p en rango TV (bt709);
- AAC a 48 kHz;
- duración dentro del rango pedido;
- se decodifica completo, sin errores;
- de -16 a -13 LUFS y pico real ≤ -1 dBTP;
- con `--loop`: diferencia entre el primer y el último cuadro ≤ 0.06.

## A ojo, con la hoja de cuadros (4 por segundo) y cuadros sueltos donde haga falta
- [ ] **Hook:** el cuadro 0 ya engancha y el texto se lee completo antes de 1.5 s.
- [ ] **Textos:**
  - no tocan los bordes;
  - no se enciman;
  - no hay signos sueltos ni faltas de ortografía;
  - las tildes y la «ñ» se ven bien (fuentes cargadas, no letra con serifas de respaldo);
  - quedan dentro de la zona segura (y de 250 a 1500).
- [ ] **Encuadre:** no hay mesa o pared vacía ocupando más de un tercio del cuadro, y la acción está centrada.
- [ ] **Producto:**
  - los colores y las formas de los globos son iguales al original (compara un cuadro con el clip original);
  - no hay deformaciones por el zoom o el crop.
- [ ] **Revelación:** sin manos. Si se usó una foto, la foto es real y de la dueña.
- [ ] **Ritmo:**
  - los cortes caen en el beat (revisa la forma de onda contra la hoja);
  - no hay tomas repetidas ni tiempos muertos.
- [ ] **Datos:** cada medida o cantidad en pantalla está confirmada (anota la fuente).
- [ ] **Material ajeno:** ningún cuadro ni sonido viene de la referencia.
- [ ] **Loop:** el salto del final al inicio no se nota.
- [ ] **Versiones:** el nombre del archivo es nuevo y las versiones anteriores siguen intactas.

Si algo falla, corrige, vuelve a renderizar y repite la revisión. Nunca entregues con un fallo conocido sin decirlo.
