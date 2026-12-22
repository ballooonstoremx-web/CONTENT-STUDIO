# PROGRESS — Content HQ

## 22 dic 2026 · «Programar» sin intervención manual (diseño; nada implementado ni desplegado)

**Ruta propuesta:** «Programar» → la página llama `fire_trigger` (conector Claude Code Remote) → una rutina de Claude sin horario valida el pedido, sube el video a `content-hq-media`, lo programa en Metricool y anota el resultado en la tarjeta. Claude sigue ejecutando, pero nadie le escribe.

**Descartado:** que la página programe sola. Metricool pide una URL que pueda descargar; los archivos de la app son privados y la página no puede enviarlos a Supabase.

**Falta implementar**
1. Autorización de la dueña para cambiar la regla «no activar procesadores automáticos».
2. App: llamada a `fire_trigger`, estado Enviado/Programado/Falló, reintentar, y declarar el conector.
3. Video de publicación de máximo 20 MB: hoy se exporta a 8 Mbps y, pasados unos 20 s, se queda solo en el dispositivo (Claude no puede leerlo).
4. Rutina publicadora con comprobación de la huella (`publishRequestValid`) y candado contra duplicados.

**Sin verificar:** que la página de la dueña reciba `fire_trigger`; que la rutina pueda leer el video y escribir en Metricool sin pedir permiso (hoy otras rutinas fallaron con `ACCESS_DENIED`).

**Instagram:** Metricool no tiene datos de la cuenta (ni seguidores) después del 5 dic. Probable autorización caída; no comprobado que afecte publicar. Reconectar antes de la prueba real.

**Pruebas del cambio (solo estas):** un clic = un pedido; doble clic no duplica; pieza modificada se rechaza; video >20 MB avisa; un borrador de extremo a extremo.

**Siguiente paso:** autorización para desarrollar en esta rama.

## 22 dic 2026 · Verificación de programar y publicar

App publicada: versión 1797377517-aa5c (commit 9e469ea). No se cambió código ni la app.

### Probado
- SIMULADO (navegador local): se autorizaron 3 Reels + 1 carrusel con fecha futura; los 4 pedidos quedaron válidos. Al cambiar el texto de uno, solo ese se anuló.
- SIMULADO: suite local, 80 pruebas: 1 error, 2 omitidas. El error es `test_intel`: falta `catalog/import/catalogo-balloon-store.json` en Git (no afecta publicar).
- REAL, sin publicar: subida de un video sintético al bucket privado `content-hq-media` (`pruebas/2026-12-22/`) y descarga idéntica con enlace temporal.
- REAL, solo lectura: Metricool conectado; 0 publicaciones programadas entre 1 dic y 31 ene.

### Pendiente
1. No hay ninguna tarjeta con video final y portada, ni pedidos de publicación.
2. No hay procesador automático (regla): tras pulsar «Programar», la dueña pide a Claude «procesa mis pedidos».
3. Sin probar de punta a punta: un video programado para más tarde (IG, FB, TikTok). El 30 nov sí se publicó uno inmediato en IG y FB.
4. Carruseles: la receta de publicación solo cubre video.
5. Las métricas de Instagram no llegan a Metricool desde el 4 dic. Revisar la conexión antes de programar (no se sabe si afecta publicar).

### Siguiente paso
La dueña prepara 1 Reel real y pulsa «Programar» (30 min o más adelante); Claude muestra la versión exacta, pide confirmación, lo programa y verifica. Luego, 2 o 3 piezas más.
