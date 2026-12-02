// Sistema único de aprobación (ficha, Comparar y Publicar video), invalidación por cambios y estado «publicada» verificado.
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
const get = id => page.evaluate(id => JSON.parse(JSON.stringify(S.items.find(i => i.id === id))), id);
await go("#hoy");
await page.evaluate(async clip => {
  const vb = await (await fetch("data:video/mp4;base64," + clip)).blob(); const ref = await Store.putBlob(vb);
  const add = async m => { await Store.save("media", m); S.media.push(m); };
  for (const [id, name, tags] of [["v-new", "final.mp4", ["reel-final"]], ["v-old", "anterior.mp4", ["reel-final"]], ["cov", "portada.jpg", []]]) await add({ id, name, mime: id === "cov" ? "image/jpeg" : "video/mp4", ref, tags, createdAt: nowISO() });
  const design = { w: 1080, h: 1350, slides: [{ bg: "#FFD400", layers: [{ id: "t1", type: "text", text: "Hola", x: 80, y: 80, w: 900, font: "Inter", size: 60, weight: 700, color: "#122D50" }] }] };
  await addItem(newItem({ id: "car", type: "carrusel", status: "borrador", pubStatus: "pendiente", title: "Carrusel", caption: "Copy IG", date: "2026-12-10", design }));
  await addItem(newItem({ id: "car-pend", type: "carrusel", status: "borrador", title: "Incompleto", design, pending: ["Falta foto real"] }));
  await addItem(newItem({ id: "reel", type: "reel", status: "revision", title: "Reel A", caption: "Copy IG", captionFb: "Copy FB", finalMediaId: "v-new", firstComment: "Escríbenos" }));
  await addItem(newItem({ id: "pub-ok", type: "reel", status: "terminado", title: "Publicado", date: "2026-11-30", publicacion: { instagram: { estado: "publicado", enlace: "https://www.instagram.com/reel/X/" } } }));
  await addItem(newItem({ id: "pub-sched", type: "reel", status: "revision", title: "Solo programado", date: "2026-11-30", publicacion: { tiktok: { estado: "programado" } } }));
  await saveDoc("settings", { id: "cmp-1", kind: "comparativa", title: "Comparativa", createdAt: nowISO(), versions: [{ label: "Vieja", mediaId: "v-old", itemId: "reel", overlapPct: "0", overlapOk: true }, { label: "Actual", mediaId: "v-new", itemId: "reel", overlapPct: "0", overlapOk: true, recommended: true }] });
  await saveDoc("settings", { id: "publish-policy", autoPublish: true });  // un ajuste antiguo activado no debe valer
}, clip);

// A. Ficha: aprobación oficial con huella; un cambio la invalida
await page.evaluate(() => { S.fichaId = "car"; location.hash = "#ficha"; }); await page.waitForTimeout(900);
await page.click("#f_ok"); await page.waitForTimeout(700);
let it = await get("car");
ok(it.status === "terminado" && it.pubStatus === "aprobada" && it.approval && it.approval.rev && it.approval.by === "owner" && it.approval.source === "ficha", "Ficha: aprobación oficial con huella de la versión");
ok(await page.evaluate(() => contentRev(S.items.find(i => i.id === "car")) === S.items.find(i => i.id === "car").approval.rev), "La huella corresponde a la versión aprobada");
await page.evaluate(() => { S.fichaId = "car"; location.hash = "#hoy"; location.hash = "#ficha"; }); await page.waitForTimeout(900);
await page.fill("#f_form textarea[name=caption]", "Copy IG cambiado"); await page.click("#f_form button[type=submit]"); await page.waitForTimeout(800);
it = await get("car");
ok(it.status === "revision" && it.pubStatus === "pendiente" && !it.approval && it.approved === false && (it.approvalHistory || []).length === 1 && /cambió después de aprobarla/.test(it.approvalHistory[0].reason), "Cambiar el caption invalida la aprobación y la pieza vuelve a revisión (historial conservado)");
await page.evaluate(() => { const i = S.items.find(x => x.id === "car"); i.date = "2026-12-20"; return touch(i, true); }); await page.waitForTimeout(300);
ok((await get("car")).status === "revision", "Cambiar la fecha en el calendario no es un cambio de contenido");

// B. Material pendiente
ok(await page.evaluate(async () => !(await approveContent(S.items.find(i => i.id === "car-pend"), { source: "ficha" }))) && (await get("car-pend")).status === "borrador", "No se aprueba una pieza con material pendiente");

// C. Comparar: solo la versión actual de la tarjeta
await go("#comparar"); await page.waitForTimeout(800);
await page.click('[data-item="0"]'); await page.waitForTimeout(600);
ok(!(await get("reel")).approval, "Comparar: no aprueba una versión de video distinta a la actual");
await page.click('[data-item="1"]'); await page.waitForTimeout(600);
it = await get("reel");
ok(it.approval && it.approval.source === "comparar" && it.status === "terminado" && it.approved === true, "Comparar: aprueba la versión actual con el sistema oficial");
await page.click('[data-item="1"]'); await page.waitForTimeout(600);
it = await get("reel");
ok(!it.approval && it.status === "revision" && it.approvalHistory.length === 1, "Comparar: quitar la aprobación la regresa a revisión");

// D. Publicar video: exige portada, caption por red, redes y fecha; publicar sin aprobación deshabilitado
await go("#publicar");
ok(await page.locator("#pp_auto").count() === 0 && await page.locator("#pp_lock").count() === 1 && /Siempre activa/.test(await page.locator("main").innerText()), "«Publicar sin pedirme aprobación» deshabilitado (aunque haya un ajuste antiguo activado)");
ok(await page.evaluate(() => pubPolicy().autoPublish === false), "La política efectiva nunca publica sin aprobación");
await page.fill("[data-pi] [data-at]", "2030-01-01T10:00"); await page.click("[data-pi] [data-sched]"); await page.waitForTimeout(500);
ok(!(await get("reel")).publishRequest, "Sin portada no se autoriza");
await page.evaluate(() => { const i = S.items.find(x => x.id === "reel"); i.coverMediaId = "cov"; return touch(i, true); }); await go("#publicar");
await page.fill("[data-pi] [data-at]", "2030-01-01T10:00"); await page.click("[data-pi] [data-sched]"); await page.waitForTimeout(500);
ok(!(await get("reel")).publishRequest, "Sin caption de TikTok (red elegida) no se autoriza");
await page.uncheck('[data-pi] [data-net="tiktok"]'); await page.fill("[data-pi] [data-at]", "2030-01-01T10:00"); await page.click("[data-pi] [data-sched]"); await page.waitForTimeout(700);
it = await get("reel");
const pr = it.publishRequest || {};
ok(pr.status === "pendiente" && pr.approvedBy === "owner" && pr.networks.join() === "instagram,facebook" && pr.captions.instagram === "Copy IG" && pr.captions.facebook === "Copy FB" && pr.mediaId === "v-new" && pr.coverId === "cov" && pr.at === "2030-01-01T10:00" && pr.rev === it.approval.rev, "Autorización con video, portada, caption de cada red, redes y fecha exactos");
ok(await page.evaluate(() => publishRequestValid(S.items.find(i => i.id === "reel"))), "El pedido es válido para la versión actual");
ok(/Programado|Aprobado: programar/.test(await page.locator("[data-pi]").innerText()), "La tarjeta sigue visible con su autorización");
await page.evaluate(() => { const i = S.items.find(x => x.id === "reel"); i.coverMediaId = "v-old"; return touch(i, true); }); await page.waitForTimeout(300);
it = await get("reel");
ok(!it.publishRequest && !it.approval && it.status === "revision" && it.approvalHistory[0].publishRequest && await page.evaluate(() => !publishRequestValid(S.items.find(i => i.id === "reel"))), "Cambiar la portada anula la autorización pendiente y regresa a revisión");

// E. Modo de prueba: solo aprobación técnica
await page.goto(BASE + "?prueba=1#hoy"); await page.waitForTimeout(800);
ok(await page.evaluate(async () => { const i = S.items.find(x => x.id === "car"); const r = await approveContent(i, { source: "ficha" }); return !r && i.testApproval && !i.approval && i.status === "revision"; }), "Modo de prueba: aprobación técnica, nunca oficial");
ok(await page.evaluate(async () => !(await authorizePublication(S.items.find(x => x.id === "reel"), { networks: ["instagram"], mode: "schedule", at: "2031-01-01T10:00" }))), "Modo de prueba: no autoriza publicaciones");

// F. Calendario reconoce publicaciones verificadas en Metricool
await page.goto(BASE + "#hoy"); await page.waitForTimeout(800);
ok(await page.evaluate(() => pubSt(S.items.find(i => i.id === "pub-ok")) === "publicada" && pubUrlOf(S.items.find(i => i.id === "pub-ok")) === "https://www.instagram.com/reel/X/" && pubSt(S.items.find(i => i.id === "pub-sched")) !== "publicada"), "Publicada si una red está «publicado» con enlace; «programado» no cuenta");
await page.evaluate(() => { S.fichaId = "pub-ok"; location.hash = "#ficha"; }); await page.waitForTimeout(900);
ok(/Publicada/.test(await page.locator("main").innerText()), "La ficha muestra «Publicada»");
ok(errs.length === 0 && dialogs.length === 0, "Sin errores de página ni diálogos nativos " + errs.join(" | "));
await b.close();
console.log(fails ? fails + " fallas" : "aprobaciones OK"); process.exit(fails ? 1 : 0);
