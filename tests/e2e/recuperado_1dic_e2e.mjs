// Versión publicada 1796083204-eb2a: pruebas de «Publicar video» y «Aprendizaje» con datos sintéticos.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [BASE, FIX] = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const clip = fs.readFileSync(path.join(FIX, "clip.mp4")).toString("base64");
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
const dialogs = []; page.on("dialog", d => { dialogs.push(d.message()); d.dismiss(); });
const go = async h => { await page.goto(BASE + "#hoy"); await page.goto(BASE + h); await page.waitForTimeout(900); };
await go("#hoy");
ok(await page.locator('nav a[data-r="publicar"]').count() === 1 && await page.locator('nav a[data-r="aprendizaje"]').count() === 1, "Menú: «Publicar video» y «Aprendizaje»");
for (const v of ["guias", "inspiracion", "semanal", "calendario", "video", "estilos", "comparar"]) ok(await page.locator(`nav a[data-r="${v}"]`).count() === 1, `Menú conserva «${v}»`);

// Aprendizaje vacío
await go("#aprendizaje");
ok(/Todavía no hay resumen/.test(await page.locator("main").innerText()), "Aprendizaje sin datos: mensaje vacío");

// Publicar video: política por defecto (requiere aprobación)
await go("#publicar");
let t = await page.locator("main").innerText();
ok(/Activada:.*nada se publica hasta que presiones/s.test(t) && !(await page.locator("#pp_auto").isChecked()), "Por defecto se pide aprobación antes de publicar");
await page.click("#pp_auto"); await page.waitForTimeout(500);
ok(dialogs.some(m => /sin pedirte aprobación/.test(m)) && !(await page.evaluate(() => S.settings.some(s => s.id === "publish-policy" && s.autoPublish))), "Activar «Publicar sin pedirme aprobación» exige confirmación; al cancelar sigue desactivada");
ok(await page.locator("[data-goal]").first().isDisabled(), "Sin videos originales no se puede optimizar");

// Datos sintéticos
await page.evaluate(async clip => {
  const vb = await (await fetch("data:video/mp4;base64," + clip)).blob(); const ref = await Store.putBlob(vb);
  const add = async m => { await Store.save("media", m); S.media.push(m); };
  await add({ id: "orig-asset", name: "original.mp4", mime: "video/mp4", ref: { kind: "asset", id: "aa11" }, tags: ["original"], createdAt: "2026-12-01T10:00:00Z", duration: 20 });
  await add({ id: "orig-local", name: "local.mp4", mime: "video/mp4", ref, tags: ["original"], createdAt: "2026-12-01T09:00:00Z", duration: 20 });
  await add({ id: "fin", name: "final.mp4", mime: "video/mp4", ref, tags: ["reel-final"], createdAt: "2026-12-01T11:00:00Z" });
  await addItem(newItem({ id: "r-review", type: "reel", status: "revision", title: "Reel listo para revisar", caption: "Copy de prueba", finalMediaId: "fin", suggestedAt: "2030-01-01T10:00" }));
  await addItem(newItem({ id: "r-pub", type: "reel", status: "terminado", title: "Reel publicado", publicacion: { estado: "PUBLICADO", publicadoEn: "2026-11-30T16:21:00-06:00", instagram: { enlace: "https://www.instagram.com/reel/PRUEBA/", estado: "publicado" }, tiktok: { estado: "programado" } }, seguimiento: { "24h": { alcance: 100 } }, aprendizaje: { conclusiones: "Repetir el gancho" } }));
  await addItem(newItem({ id: "r-alt", type: "reel", status: "revision", title: "Alternativa", finalMediaId: "fin", noPublicar: "Versión alternativa" }));
  await saveDoc("settings", { id: "aprendizaje-resumen", generado: "2026-12-01", reels_analizados: 55, alcance_mediana_general: 240, vista_mas_3s_mediana: 42, senales: ["señal positiva: tutoriales"], propuestas_de_plantilla: ["Abrir con el resultado"], organico_vs_pagado: "Sin pagado", no_disponible: ["Ventas por Reel"],
    dimensiones: { categoria: [{ grupo: "Orbz", n: 3, alcance_mediana: 500, vs_general: 2.1, vista_mas_3s_mediana: 45, tiempo_medio_mediana_s: 6, guardar_compartir_mediana: 7, comentarios_mediana: 0, nivel: "señal positiva" }] } });
}, clip);
await go("#publicar"); await page.waitForTimeout(800);
t = await page.locator("main").innerText();
ok(await page.locator("[data-pi]").count() === 1 && /Reel listo para revisar/.test(t) && !/Alternativa/.test(t.split("Pasos 6 y 7")[0]), "Solo aparece para revisión el Reel listo (no las versiones marcadas «no publicar» ni las publicadas)");
ok(/Reel publicado/.test(t) && await page.locator('a[href="https://www.instagram.com/reel/PRUEBA/"]').count() === 1 && /TikTok: programado/.test(t) && /Repetir el gancho/.test(t), "Resultados: enlaces, estado por red, métricas y aprendizaje del Reel publicado");
for (const c of await page.$$("[data-pi] [data-net]")) await c.uncheck();
await page.click("[data-pi] [data-now]"); await page.waitForTimeout(500);
ok(!(await page.evaluate(() => S.items.find(i => i.id === "r-review").publishRequest)), "Sin redes elegidas no se guarda aprobación");
await page.check('[data-pi] [data-net="instagram"]'); await page.fill("[data-pi] [data-at]", "2020-01-01T10:00"); await page.click("[data-pi] [data-sched]"); await page.waitForTimeout(500);
ok(!(await page.evaluate(() => S.items.find(i => i.id === "r-review").publishRequest)), "No acepta programar en una fecha pasada");
await page.fill("[data-pi] [data-at]", "2030-01-01T10:00"); await page.click("[data-pi] [data-sched]"); await page.waitForTimeout(700);
let it = await page.evaluate(() => S.items.find(i => i.id === "r-review"));
ok(it.publishRequest && it.publishRequest.mode === "schedule" && it.publishRequest.networks.join() === "instagram" && it.publishRequest.status === "pendiente" && it.publishRequest.approvedBy === "owner", "«Programar» guarda la aprobación (red, fecha, pendiente); no publica");
ok(/Aprobado: programar 2030-01-01 10:00/.test(await page.locator("main").innerText()), "La tarjeta muestra la aprobación");
await page.click("[data-pi] [data-cancel]"); await page.waitForTimeout(600);
it = await page.evaluate(() => S.items.find(i => i.id === "r-review"));
ok(!it.publishRequest && it.approved === false, "«Cancelar» quita la aprobación");
await page.selectOption("#pv_vid", "orig-local"); await page.click('[data-goal="viral"]'); await page.waitForTimeout(500);
ok(await page.evaluate(() => S.requests.filter(r => r.kind === "autoedit").length) === 0, "Video solo local: no se crea pedido");
await page.selectOption("#pv_vid", "orig-asset"); await page.click('[data-goal="ventas"]'); await page.waitForTimeout(700);
const rq = await page.evaluate(() => S.requests.filter(r => r.kind === "autoedit"));
ok(rq.length === 1 && rq[0].objetivo === "ventas" && rq[0].assetId === "aa11" && rq[0].styles[0] === "ventas", "«Optimizar para ventas» guarda el pedido de edición");
ok(await page.evaluate(() => !S.settings.some(s => s.id === "publish-policy" && s.autoPublish)), "La publicación sin aprobación sigue desactivada");

// Aprendizaje con resumen
await go("#aprendizaje");
t = await page.locator("main").innerText();
ok(/55 Reels/i.test(t) && /tutoriales/.test(t) && /Abrir con el resultado/.test(t) && /Orbz/.test(t) && /Reels hechos con Content HQ \(1\)/i.test(t) && /Ventas por Reel/.test(t), "Aprendizaje muestra resumen, patrones, propuestas, dimensiones y Reels propios");

// Persistencia y otras vistas sin errores
await page.reload(); await page.waitForTimeout(1500);
for (const v of ["guias", "inspiracion", "semanal", "calendario", "video", "estilos", "comparar", "publicar", "aprendizaje"]) { await go("#" + v); }
ok(errs.length === 0, "Las 9 vistas abren sin errores de página " + errs.join(" | "));
await b.close();
console.log(fails ? fails + " fallas" : "recuperado 1 dic OK"); process.exit(fails ? 1 : 0);
