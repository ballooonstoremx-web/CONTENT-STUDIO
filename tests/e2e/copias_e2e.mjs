// Fotos JPG, PNG y HEIC: el original se guarda y se conserva sin cambios; si una red necesita otro formato o proporción,
// la copia compatible solo existe si la dueña la prepara, la revisa junto al original y la aprueba. Escritorio e iPhone.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const [BASE, FIX] = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const F = n => path.join(FIX, n);
const sha = n => crypto.createHash("sha256").update(fs.readFileSync(F(n))).digest("hex");
const strip = d => { const { defaultBrowserType, ...r } = d; return r; };
const b = await chromium.launch();

async function run(name, opts, phone) {
  console.log("\n== " + name);
  const ctx = await b.newContext(opts); const page = await ctx.newPage();
  const errs = []; page.on("pageerror", e => errs.push(e.message)); const dl = []; page.on("dialog", d => { dl.push(d.message()); d.dismiss(); });
  const get = id => page.evaluate(id => JSON.parse(JSON.stringify(item(id))), id);
  const shaOf = id => page.evaluate(async id => sha256Hex(await Store.getBlob(mediaById(id).ref)), id);
  await page.goto(BASE + "#nueva"); await page.waitForTimeout(800);
  // Subir JPG, PNG y HEIC
  await page.click("#nv_fotos"); await page.waitForTimeout(500);
  ok((await page.getAttribute("#rp_files", "accept")).includes(".heic"), "El selector acepta HEIC además de JPG y PNG");
  await page.setInputFiles("#rp_files", [F("foto.png"), F("vertical.jpg"), F("falsa.heic")]); await page.waitForTimeout(1500);
  const st = await page.evaluate(() => repState().files.map(id => { const m = mediaById(id); return { id, name: m.name, mime: m.mime, sha: m.sha256 }; }));
  ok(st.length === 3 && st[0].mime === "image/png" && /^image\/hei[cf]$/.test(st[2].mime), "Se aceptan PNG y HEIC (el HEIC queda como image/heic o image/heif)");
  ok(st[0].sha === sha("foto.png") && st[1].sha === sha("vertical.jpg") && st[2].sha === sha("falsa.heic") && await shaOf(st[2].id) === sha("falsa.heic"), "Los tres originales se guardan idénticos (SHA-256), también el HEIC");
  ok(await page.locator(".rep-noprev").count() >= 1, "Si el navegador no puede mostrar el HEIC, lo dice en lugar de fallar");
  await page.click("#rp_own_p"); await page.click("#rp_orig"); await page.click("#rp_create"); await page.waitForTimeout(900);
  const id = await page.evaluate(() => S.repItem);
  await page.click("#re_tpl"); await page.waitForTimeout(600);
  await page.fill("#re_at", "2030-03-04T10:00"); await page.locator("#re_at").dispatchEvent("change"); await page.waitForTimeout(700);
  let ap = await page.locator("#re_ap").innerText();
  ok(/Foto 1 \(PNG\): Instagram necesita JPG/.test(ap) && /Foto 3 \(HEIC\): Instagram necesita JPG/.test(ap) && /Foto 3 \(HEIC\): Facebook necesita JPG o PNG/.test(ap) && !/Foto 1 \(PNG\): Facebook/.test(ap), "Bloqueos por red: PNG solo para Instagram; HEIC para Instagram y Facebook");
  ok(await page.locator("#re_ok").isDisabled() && await page.locator("[data-cpmake]").count() === 2, "No se puede aprobar; se ofrece «Preparar copia compatible» para las fotos 1 y 3");
  // Copia del PNG: vista previa junto al original y aprobación explícita
  await page.click('[data-cpmake="0"]'); await page.waitForTimeout(400);
  await page.locator("#editor button", { hasText: "Guardar copia aprobada" }).click(); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelector("#editor").open) && !(await get(id)).pubCopies, "Sin vista previa no se guarda ninguna copia");
  await page.click("#cp_go"); await page.waitForTimeout(1500);
  const cmp = await page.evaluate(() => [...document.querySelectorAll("#cp_out figure")].map(f => f.textContent));
  ok(cmp.length === 2 && /Original · PNG · 1080×1350 px/.test(cmp[0]) && /no cambia/.test(cmp[0]) && /Copia para publicar · JPG · 1080×1350 px/.test(cmp[1]), "Muestra el original y la copia, lado a lado, con formato y tamaño");
  await page.locator("#editor button", { hasText: "Guardar copia aprobada" }).click(); await page.waitForTimeout(300);
  ok(!(await get(id)).pubCopies, "Sin marcar «Revisé la copia y apruebo» no se guarda");
  if (phone) { const L = await page.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll("#editor[open] *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).length; }); ok(L === 0, `${name}: la ventana de la copia no se desborda`); }
  await page.check("#cp_ok"); await page.locator("#editor button", { hasText: "Guardar copia aprobada" }).click(); await page.waitForTimeout(1200);
  let it = await get(id);
  const pc = it.pubCopies[st[0].id];
  const cm = await page.evaluate(i => JSON.parse(JSON.stringify(mediaById(i))), pc.mediaId);
  ok(pc.approved && pc.by === "owner" && pc.derivedSha === sha("foto.png") && cm.mime === "image/jpeg" && cm.tags.includes("copia-publicacion") && cm.derivedFrom.id === st[0].id && cm.transform.format === "jpeg", "Copia JPG aprobada por la dueña, guardada aparte y ligada a su original");
  ok(await shaOf(st[0].id) === sha("foto.png") && it.originalMedia[0] === st[0].id, "El PNG original sigue intacto y sigue siendo la foto 1");
  ok(await page.evaluate(id => effMediaFor(item(id), "instagram")[0].mime === "image/jpeg" && effMediaFor(item(id), "facebook")[0].mime === "image/png", id), "Instagram usará la copia JPG; Facebook, el PNG original");
  ok(await page.evaluate(i => !libImages().some(m => m.id === i), pc.mediaId), "Las copias no aparecen al elegir fotos de la Biblioteca");
  // HEIC: en un navegador que no lo lee, lo dice
  await page.click('[data-cpmake="2"]'); await page.waitForTimeout(400); await page.click("#cp_go"); await page.waitForTimeout(1200);
  ok(/no puede leer fotos HEIC.*iPhone/.test(await page.locator("#cp_st").textContent()), "HEIC en un navegador sin soporte: pide preparar la copia desde el iPhone");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  // Se quita el HEIC del carrusel; con la copia del PNG ya se puede aprobar
  await page.click('.rep-form [data-rm="2"]'); await page.waitForTimeout(700);
  await page.click("#re_ok"); await page.waitForTimeout(700);
  it = await get(id);
  ok(it.approval && it.approval.rev && await page.evaluate(id => contentRev(item(id)) === item(id).approval.rev, id), "Con la copia aprobada, la publicación se aprueba (la huella incluye las copias)");
  await page.click('[data-cpdel="0"]'); await page.waitForTimeout(700);
  it = await get(id);
  ok(!it.approval && it.status === "revision" && /Instagram necesita JPG/.test(await page.locator("#re_ap").innerText()), "Quitar la copia anula la aprobación y vuelve el bloqueo de Instagram");
  ok(await page.evaluate(i => !!mediaById(i), pc.mediaId), "La copia retirada no se borra de la Biblioteca");
  // Proporción: primera foto panorámica → copia con márgenes o con recorte, a elección
  await page.evaluate(() => { location.hash = "#nueva"; }); await page.waitForTimeout(500); await page.click("#nv_fotos"); await page.waitForTimeout(500);
  await page.setInputFiles("#rp_files", [F("panorama.jpg")]); await page.waitForTimeout(1200);
  await page.click("#rp_own_p"); await page.click("#rp_orig"); await page.click("#rp_create"); await page.waitForTimeout(900);
  const id2 = await page.evaluate(() => S.repItem); const pano = (await get(id2)).originalMedia[0];
  ok(/proporción fuera de 4:5 a 1.91:1/.test(await page.locator(".rep-crop").innerText()) && /fuera de la proporción que acepta Instagram/.test(await page.locator("#re_ap").innerText()), "Panorámica: avisa que Instagram la rechazaría");
  await page.click('[data-cpmake="0"]'); await page.waitForTimeout(400);
  ok(await page.locator('#editor input[name="fit"]').count() === 2, "Ofrece «márgenes blancos» o «recortar al centro»");
  await page.click("#cp_go"); await page.waitForTimeout(1500);
  ok(/2400×1257 px · .* · márgenes blancos/.test(await page.locator("#cp_out").innerText()), "Márgenes: 2400×800 → 2400×1257 (1.91:1), sin perder nada de la foto");
  await page.check('#editor input[name="fit"][value="crop"]'); await page.click("#cp_go"); await page.waitForTimeout(1500);
  ok(/1528×800 px · .* · recorte al centro/.test(await page.locator("#cp_out").innerText()), "Recorte: 2400×800 → 1528×800 (1.91:1)");
  await page.check("#cp_ok"); await page.locator("#editor button", { hasText: "Guardar copia aprobada" }).click(); await page.waitForTimeout(1200);
  it = await get(id2);
  ok(it.pubCopies[pano].fit === "crop" && await shaOf(pano) === sha("panorama.jpg") && await page.evaluate(id => !netBlockers(item(id), "instagram").length && effMediaFor(item(id), "facebook")[0].name === "panorama.jpg", id2), "Instagram usa la copia recortada aprobada; Facebook y el original siguen sin cambios");
  // Metricool: lo que se mandaría usa la copia solo para Instagram; la prueba técnica es borrador sin publicación automática
  const pay = await page.evaluate(id => metricoolPayloads(item(id), { test: true }), id2);
  ok(pay.length === 2 && pay.every(p => p.info.draft === true && p.info.autoPublish === false && /^PRUEBA TÉCNICA · NO PUBLICAR/.test(p.info.text) && p.date.startsWith("2030-12-31")), "Prueba técnica: 2 borradores (Instagram con la copia, Facebook con el original), sin publicación automática, 31 dic 2030");
  ok(pay.find(p => p.info.providers[0].network === "instagram").files[0].copyOf === pano && !pay.find(p => p.info.providers[0].network === "facebook").files[0].copyOf, "Cada borrador identifica exactamente qué archivo se usaría");
  ok(await page.evaluate(() => METRICOOL_SEND_ENABLED === false), "El envío a Metricool sigue desactivado");
  ok(errs.length === 0 && dl.length === 0, `${name} sin errores ni diálogos nativos ` + errs.join(" | "));
  await ctx.close();
}
await run("Escritorio", { viewport: { width: 1280, height: 900 } }, false);
await run("iPhone 13", strip(devices["iPhone 13"]), true);
await b.close();
console.log(fails ? fails + " fallas" : "copias OK"); process.exit(fails ? 1 : 0);
