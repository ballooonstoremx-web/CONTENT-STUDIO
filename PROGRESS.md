# PROGRESS — Content HQ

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
