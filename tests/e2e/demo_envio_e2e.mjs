// Recorrido completo en el iPhone con DATOS DE EJEMPLO y Metricool SIMULADO (vista previa):
// subir 2 fotos → originales intactos → descripción en español → vista previa → Instagram y Facebook → aprobar → autorizar
// → enviar a Metricool (simulado) → confirmar programación. Además: en la página real (sin conector) no se puede enviar.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const [PREVIEW, BASE, FIX] = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const F = n => path.join(FIX, n);
const sha = n => crypto.createHash("sha256").update(fs.readFileSync(F(n))).digest("hex");
const { defaultBrowserType, ...iphone } = devices["iPhone 13"];
const b = await chromium.launch();
const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })();

async function flow(page, { label }) {
  await page.click("#m_new"); await page.waitForTimeout(500); await page.click("#nv_fotos"); await page.waitForTimeout(500);
  await page.setInputFiles("#rp_files", [F("foto1.jpg"), F("foto2.jpg")]); await page.waitForTimeout(1500);
  ok(await page.evaluate(async () => { const o = []; for (const id of repState().files) o.push(await sha256Hex(await Store.getBlob(mediaById(id).ref))); return o; }).then(o => o[0] === sha("foto1.jpg") && o[1] === sha("foto2.jpg")), `${label}: 1-2. Dos fotos subidas y guardadas idénticas a los originales`);
  await page.click("#rp_own_p"); await page.click("#rp_orig");
  await page.fill("#rp_src", "arco de globos dorados para una graduación"); await page.click("#rp_create"); await page.waitForTimeout(900);
  const id = await page.evaluate(() => S.repItem);
  await page.click("#re_gen"); await page.waitForTimeout(900);
  const cap = await page.evaluate(id => item(id).caption, id);
  ok(/Arco de globos dorados/.test(cap) && /balloonstoreco\.com/.test(cap), `${label}: 3. Descripción comercial en español lista para editar`);
  ok(await page.locator(".igp-slide img").count() === 2 && (await page.locator(".igp-count").textContent()) === "1/2", `${label}: 4. Vista previa del carrusel con las 2 fotos`);
  ok(await page.evaluate(id => item(id).pubNetworks.join(), id) === "instagram,facebook", `${label}: 5. Instagram y Facebook seleccionados`);
  await page.fill("#re_at", tomorrow + "T10:00"); await page.locator("#re_at").dispatchEvent("change"); await page.waitForTimeout(700);
  await page.click("#re_ok"); await page.waitForTimeout(700);
  ok(await page.evaluate(id => !!item(id).approval && item(id).approval.by === "owner", id), `${label}: 6. Aprobada por la dueña`);
  await page.click("#re_auth"); await page.waitForTimeout(700);
  const pr = await page.evaluate(id => JSON.parse(JSON.stringify(item(id).publishRequest)), id);
  ok(pr.status === "pendiente" && pr.networks.join() === "instagram,facebook" && pr.at === tomorrow + "T10:00" && pr.files.instagram.length === 2 && await page.evaluate(id => publishRequestValid(item(id)), id), `${label}: 7. Programación autorizada para esta versión exacta`);
  return id;
}

// A. Vista previa con datos de ejemplo y Metricool SIMULADO
{
  const ctx = await b.newContext(iphone); const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto("file://" + PREVIEW); await page.waitForTimeout(3000);
  const id = await flow(page, { label: "Vista previa" });
  ok(/SIMULACIÓN/.test(await page.locator("#re_ap").innerText()) && !(await page.locator("#re_send").isDisabled()), "Vista previa: «Enviar a Metricool» disponible y marcado como SIMULACIÓN");
  await page.click("#re_send"); await page.waitForTimeout(2500);
  const it = await page.evaluate(id => JSON.parse(JSON.stringify(item(id))), id);
  const demo = await page.evaluate(() => JSON.parse(JSON.stringify(window.__chqMetricoolDemo)));
  const sent = demo.posts.at(-1);
  ok(demo.posts.length === 1 && sent.received.providers.map(p => p.network).join() === "instagram,facebook" && sent.received.text === it.caption && sent.received.publicationDate.dateTime === tomorrow + "T10:00:00" && sent.received.publicationDate.timezone === "America/Mexico_City", "8. Se envía UNA publicación con las 2 redes, el caption aprobado y la fecha y hora exactas");
  ok(sent.received.draft === false && sent.received.autoPublish === true && sent.received.media.length === 2, "8. Programación real (no borrador) con las 2 fotos");
  ok(demo.uploads.map(u => u.sha256).join() === [sha("foto1.jpg"), sha("foto2.jpg")].join(), "8. Se subieron los archivos originales exactos, en el orden aprobado");
  ok(it.publishRequest.status === "hecho" && it.publishRequest.metricool[0].verified && Object.values(it.publishRequest.metricool[0].checks).every(Boolean) && it.publicacion.instagram.estado === "programado" && it.publicacion.facebook.estado === "programado", "9. Programación confirmada: encontrada, fecha, redes, texto, fotos copiadas y no borrador");
  ok(/Programado en Metricool y verificado/.test(await page.locator("#re_ap").innerText()), "9. La pantalla muestra «Programado en Metricool y verificado»");
  await page.evaluate(() => { S.mAgFrom = null; location.hash = "#calendario"; }); await page.waitForTimeout(900);
  ok(await page.locator(".m-row.m-st-programado").count() >= 1, "9. El Calendario la muestra como «Programado»");
  await page.evaluate(id => { S.fichaId = id; location.hash = "#ficha"; }, id); await page.waitForTimeout(900);
  await page.fill("#re_cap", "Cambio después de programar"); await page.waitForTimeout(600);
  ok(await page.evaluate(id => !item(id).approval && !publishRequestValid(item(id)), id), "Cambiar algo después anula la aprobación (no se puede reenviar sin aprobar de nuevo)");
  await page.evaluate(id => { location.hash = "#hoy"; S.fichaId = id; location.hash = "#ficha"; }, id); await page.waitForTimeout(900);
  ok(/ya está programada en Metricool con la versión anterior/.test(await page.locator("#re_stale").innerText()), "Avisa que Metricool conserva la versión anterior y qué hacer");
  ok(errs.length === 0, "Vista previa sin errores " + errs.join(" | "));
  await page.screenshot({ path: path.join(path.dirname(PREVIEW), "demo-final.png") });
  await ctx.close();
}
// B. Página real (sin conector): se puede autorizar, pero no enviar
{
  const ctx = await b.newContext(iphone); const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto(BASE); await page.waitForTimeout(1000);
  const id = await flow(page, { label: "Página real" });
  ok(await page.locator("#re_send").isDisabled() && /todavía no está activado/.test(await page.locator("#re_ap").innerText()), "Página real: «Enviar a Metricool» desactivado y explicado");
  ok(await page.evaluate(() => metricoolDeps() === null && typeof window.__chqMetricoolDemo === "undefined"), "Página real: no existe ningún conector de envío");
  ok(await page.evaluate(async id => { try { await metricoolSchedule(item(id), metricoolDeps()); return false; } catch (e) { return /no está activado/.test(e.message); } }, id), "Página real: aunque se intente por código, no envía nada");
  ok(errs.length === 0, "Página real sin errores " + errs.join(" | "));
  await ctx.close();
}
await b.close();
console.log(fails ? fails + " fallas" : "demo envío OK"); process.exit(fails ? 1 : 0);
