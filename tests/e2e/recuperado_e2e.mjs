// Versión recuperada del 30 nov: pruebas de «Comparar versiones» y «Estilos de edición» con datos sintéticos.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [BASE, FIX] = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const clip = fs.readFileSync(path.join(FIX, "clip.mp4")).toString("base64");
const photo = fs.readFileSync(path.join(FIX, "photo.png")).toString("base64");
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
const go = async h => { await page.goto(BASE + "#hoy"); await page.goto(BASE + h); await page.waitForTimeout(900); };
await go("#hoy");

// Menú y vistas vacías
ok(await page.locator('nav a[data-r="estilos"]').count() === 1 && await page.locator('nav a[data-r="comparar"]').count() === 1, "Menú: «Estilos de edición» y «Comparar»");
await go("#comparar");
ok(/Todavía no hay comparativas/.test(await page.locator("main").innerText()), "Comparar sin datos: mensaje vacío");
await go("#estilos");
ok(await page.locator(".scard").count() === 3 && /Viral orgánico/.test(await page.locator("main").innerText()) && /Satisfying \/ ASMR/.test(await page.locator("main").innerText()) && /Tendencia POV/.test(await page.locator("main").innerText()), "Estilos: 3 estilos por defecto");
ok(await page.locator("#es_form button.primary").isDisabled() && /No hay videos sin editar/.test(await page.locator("main").innerText()), "Estilos sin videos: botón desactivado y aviso");

// Datos sintéticos: videos (uno con ref de Artifact, uno solo local, uno ya editado), foto, pieza y una comparativa
await page.evaluate(async ({ clip, photo }) => {
  const vb = await (await fetch("data:video/mp4;base64," + clip)).blob(), ib = await (await fetch("data:image/png;base64," + photo)).blob();
  const add = async m => { await Store.save("media", m); S.media.push(m); };
  const r1 = await Store.putBlob(vb), r2 = await Store.putBlob(vb), r3 = await Store.putBlob(ib);
  await add({ id: "v-a", name: "version-a.mp4", mime: "video/mp4", ref: r1, tags: ["reel-final"], createdAt: "2026-11-30T10:00:00Z", duration: 3 });
  await add({ id: "v-b", name: "version-b.mp4", mime: "video/mp4", ref: r2, tags: ["sin-musica"], createdAt: "2026-11-30T10:01:00Z", duration: 3 });
  await add({ id: "f3", name: "primeros3s.png", mime: "image/png", ref: r3, tags: [], createdAt: "2026-11-30T10:02:00Z" });
  await add({ id: "v-asset", name: "pila-globos.mp4", mime: "video/mp4", ref: { kind: "asset", id: "abc123" }, tags: [], createdAt: "2026-11-30T11:00:00Z", duration: 30 });
  await add({ id: "v-local", name: "solo-local.mp4", mime: "video/mp4", ref: r1, tags: [], createdAt: "2026-11-30T09:00:00Z", duration: 5 });
  await addItem(newItem({ id: "it-a", type: "reel", status: "revision", title: "Versión A", finalMediaId: "v-a" }));
  await saveDoc("settings", { id: "cmp-1", kind: "comparativa", title: "Comparativa de prueba", subtitle: "2 versiones", createdAt: "2026-11-30T12:00:00Z", recommendation: "A retiene más", scoreNote: "Estimaciones",
    first3sMediaId: "f3", first3sNote: "Cuadro de cada versión", insights: ["Los Reels con resultado al inicio retienen más"],
    versions: [{ label: "A · Viral", mediaId: "v-a", noMusicId: "v-b", itemId: "it-a", duration: "3.0", firstMotion: "0.2 s", overlapPct: "0.4", overlapOk: true, recommended: true, scores: { retencion: 8, curiosidad: 7, compartidos: 6, comentarios: 4, conversion: 5 } },
               { label: "B · Comercial", mediaId: "v-b", duration: "3.0", overlapPct: "3.1", overlapOk: false, scores: { retencion: 5 } }] });
  await saveDoc("settings", { id: "cmp-0", kind: "comparativa", title: "Comparativa anterior", createdAt: "2026-11-01T12:00:00Z", versions: [] });
  await saveDoc("requests", { id: "req-cat", status: "pendiente", product: "Producto de catálogo pedido", createdAt: "2026-11-30T00:00:00Z" });
}, { clip, photo });

// Comparar versiones
await go("#comparar"); await page.waitForTimeout(1500);
let t = await page.locator("main").textContent();
ok(/Comparativa de prueba/.test(t) && /Recomendada para publicar hoy/.test(t) && /A · Viral/.test(t), "Comparar: muestra la comparativa más reciente y la versión recomendada");
ok(/Texto sobre globo: 0\.4 %/.test(t) && /Texto sobre globo: 3\.1 %/.test(t) && await page.locator(".mcard .chip.s-revision", { hasText: "Texto sobre globo" }).count() === 1, "Comparar: verificación de texto sobre el globo (dentro y fuera del límite)");
ok(/Estimaciones, no métricas reales/.test(t) && await page.locator("table.tbl tbody tr").count() === 2, "Comparar: tabla de potencial marcada como estimación");
ok(/Los Reels con resultado al inicio retienen más/.test(t), "Comparar: aprendizajes de Reels históricos");
const srcs = await page.$$eval("video[data-vid]", v => v.map(x => x.src));
ok(srcs.length === 2 && srcs.every(s => s.startsWith("blob:")), "Comparar: los 2 videos cargan desde la Biblioteca");
ok(await page.locator("#cv_f3 img").count() === 1, "Comparar: imagen de los primeros 3 segundos");
await page.click("#cv_3s"); await page.waitForTimeout(3600);
ok(await page.$$eval("video[data-vid]", v => v.every(x => x.paused)), "«Solo primeros 3 s» reproduce y pausa");
const m0 = await page.$$eval("video[data-vid]", v => v.every(x => x.muted)); await page.click("#cv_mute");
ok(await page.$$eval("video[data-vid]", v => v.every(x => x.muted)) !== m0, "Silenciar / activar sonido");
const dl = page.waitForEvent("download", { timeout: 15000 }); await page.click('[data-dlnm="0"]'); const d = await dl;
ok(d.suggestedFilename() === "version-b.mp4", "Descargar la versión sin música");
await page.click('[data-item="0"]'); await page.waitForTimeout(700);
let it = await page.evaluate(() => S.items.find(i => i.id === "it-a"));
ok(it.approved === true && !!it.approvedAt && it.approval && it.approval.source === "comparar", "«Aprobar» usa la aprobación oficial (con huella)");
ok(it.status === "terminado" && it.pubStatus === "aprobada", "Comparar y la ficha comparten el mismo estado de aprobación");
await page.click('[data-item="0"]'); await page.waitForTimeout(700);
it = await page.evaluate(() => S.items.find(i => i.id === "it-a"));
ok(it.approved === false && it.approvedAt === "", "Se puede quitar la aprobación");
await page.click('[data-rep="cmp-0"]'); await page.waitForTimeout(800);
ok(/Comparativa anterior/.test(await page.locator("main").innerText()), "Cambiar entre comparativas");

// Estilos de edición
await go("#estilos");
const opts = await page.$$eval("#es_vid option", o => o.map(x => x.value));
ok(opts.length === 2 && opts[0] === "v-asset" && !opts.includes("v-a") && !opts.includes("v-b"), "Solo videos sin editar (excluye reel-final y sin-musica), el más reciente primero");
ok(/Video largo|Sugerencia/.test(await page.locator("#es_sug").innerText()), "Sugerencia de estilo según la duración");
for (const c of await page.$$("[data-es]")) await c.uncheck();
await page.click("#es_form button.primary"); await page.waitForTimeout(500);
ok(await page.evaluate(() => S.requests.filter(r => r.kind === "autoedit").length) === 0, "Sin estilos elegidos no se guarda pedido");
await page.check('[data-es="viral_organico"]'); await page.check('[data-es="pov"]');
await page.selectOption("#es_vid", "v-local"); await page.click("#es_form button.primary"); await page.waitForTimeout(500);
ok(await page.evaluate(() => S.requests.filter(r => r.kind === "autoedit").length) === 0, "Video solo local: se rechaza (Claude no podría descargarlo)");
await page.selectOption("#es_vid", "v-asset"); await page.fill("#es_hook", "Gancho de prueba"); await page.fill("#es_final", "¿Cuál te gusta?");
await page.click("#es_form button.primary"); await page.waitForTimeout(900);
const rq = await page.evaluate(() => S.requests.filter(r => r.kind === "autoedit"));
ok(rq.length === 1 && rq[0].status === "pendiente" && rq[0].assetId === "abc123" && rq[0].styles.join() === "viral_organico,pov" && rq[0].hook === "Gancho de prueba" && rq[0].tema === "Navidad", "Pedido de edición guardado (pendiente, asset, estilos, gancho, tema)");
t = await page.locator("main").innerText();
ok(/Pedidos de edición \(1\)/.test(t) && /Pendiente/.test(t) && /procesa mis pedidos de edición/.test(t), "Lista de pedidos con instrucción para procesarlos en Claude Code");
ok(await page.locator("main button", { hasText: /publicar|programar/i }).count() === 0 && await page.locator("main a", { hasText: /publicar|programar/i }).count() === 0, "Estilos no tiene botones para publicar ni programar");
await page.evaluate(async () => { await saveDoc("settings", { id: "edit-styles", kind: "editStyles", styles: [{ key: "x", name: "Estilo propio", base: "Z", use: "Prueba", hook: "Hola", traits: ["a"] }] }); });
await go("#estilos");
ok(await page.locator(".scard").count() === 1 && /Estilo propio/.test(await page.locator("main").innerText()), "Los estilos guardados en ajustes reemplazan a los de fábrica");

// Catálogo: los pedidos de edición no se mezclan con pedidos de catálogo (línea modificada)
await go("#catalogo");
ok(!/pila-globos\.mp4/.test(await page.locator("main").innerText()), "Catálogo no muestra pedidos de edición");

// Persistencia
await page.reload(); await page.waitForTimeout(1500);
ok(await page.evaluate(() => S.requests.some(r => r.kind === "autoedit") && S.settings.some(s => s.kind === "comparativa")), "Pedidos y comparativas persisten al recargar");
ok(errs.length === 0, "Sin errores de página " + errs.join(" | "));
await b.close();
console.log(fails ? fails + " fallas" : "recuperado OK"); process.exit(fails ? 1 : 0);
