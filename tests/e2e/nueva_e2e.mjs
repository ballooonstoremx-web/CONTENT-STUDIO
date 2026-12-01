// «+ Nueva publicación» › «Subir mis fotografías»: fotos propias o de terceros, sin enlace; reutilizar la Biblioteca;
// originales sin modificar (SHA-256); recorte de Instagram con decisión de la dueña; aprobación oficial; escritorio e iPhone.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const [BASE, FIX, SHOTS] = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const F = n => path.join(FIX, n);
const sha = n => crypto.createHash("sha256").update(fs.readFileSync(F(n))).digest("hex");
const strip = d => { const { defaultBrowserType, ...r } = d; return r; };
const b = await chromium.launch();
const LAYOUT = () => { const W = document.documentElement.clientWidth;
  const sc = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return true; } return false; };
  const vis = e => { const r = e.getBoundingClientRect(); return r.width && r.height && !e.closest("details:not([open]) > :not(summary),[hidden]"); };
  const root = document.querySelector("#editor[open]") || document.querySelector("main");
  const out = [...root.querySelectorAll("*")].filter(e => vis(e) && !sc(e) && (e.getBoundingClientRect().right > W + 1 || e.getBoundingClientRect().left < -1)).map(e => e.tagName + "." + e.className + (e.id ? "#" + e.id : ""));
  const small = [...root.querySelectorAll("button, a.btn, input:not([type=checkbox]):not([type=radio]):not([type=file]), select")].filter(e => vis(e) && e.getBoundingClientRect().height < 40 && !e.closest(".igp")).map(e => e.id || e.className || e.tagName);
  return { sw: document.documentElement.scrollWidth, W, out, small }; };

async function run(name, ctxOpts, phone) {
  console.log("\n== " + name);
  const ctx = await b.newContext(ctxOpts); const page = await ctx.newPage();
  const errs = []; page.on("pageerror", e => errs.push(e.message)); const dl = []; page.on("dialog", d => { dl.push(d.message()); d.dismiss(); });
  const shot = async n => { if (SHOTS && name.startsWith("iPhone 13")) await page.screenshot({ path: path.join(SHOTS, "nueva-" + n + ".png") }); if (SHOTS && name === "Escritorio") await page.screenshot({ path: path.join(SHOTS, "nueva-escritorio-" + n + ".png"), fullPage: true }); };
  const layout = async label => { const L = await page.evaluate(LAYOUT); ok(L.sw <= L.W + 1 && !L.out.length && (!phone || !L.small.length), `${name}: ${label} sin desbordamiento${phone ? " y con botones de 40 px o más" : ""} ` + L.out.concat(phone ? L.small : []).slice(0, 4).join(", ")); };
  const get = id => page.evaluate(id => JSON.parse(JSON.stringify(item(id))), id);
  await page.goto(BASE); await page.waitForTimeout(900);
  // 1-3. Entrar › «+ Nueva publicación» › «Subir mis fotografías»
  if (phone) { ok(await page.locator("#m_new").isVisible(), "Inicio del iPhone: botón «+ Nueva publicación»"); await page.click("#m_new"); }
  else { ok(await page.locator(".qnew").isVisible() && await page.locator('nav.rail a[href="#nueva"]').count() === 1, "Escritorio: «+ Nueva publicación» arriba y en el menú Crear"); await page.click(".qnew"); }
  await page.waitForTimeout(600);
  ok(await page.locator(".nv-card").count() === 4 && /Subir mis fotografías/.test(await page.locator("main").innerText()), "Nueva publicación: fotos propias, inspiración, carrusel con plantillas o Reel");
  await layout("«Nueva publicación»"); await shot("1-elegir");
  await page.click("#nv_fotos"); await page.waitForTimeout(600);
  ok(/Crear publicación desde mis fotografías/.test(await page.locator("main h1").innerText()) && await page.locator("#rp_url").count() === 0 && await page.locator(".rep-steps > li").count() === 3, "No pide enlace de Instagram: 3 pasos (fotos, de quién son, originales)");
  ok(await page.locator("#rp_create").isDisabled(), "Sin fotos no se puede crear");
  // 4. Una o varias imágenes
  await page.setInputFiles("#rp_files", [F("vertical.jpg"), F("cuadrada.jpg")]); await page.waitForTimeout(1500);
  const st = await page.evaluate(async () => { const o = []; for (const id of repState().files) { const m = mediaById(id); o.push({ real: await sha256Hex(await Store.getBlob(m.ref)), w: m.w, h: m.h, inLib: S.media.includes(m) }); } return o; });
  ok(st.length === 2 && st[0].real === sha("vertical.jpg") && st[1].real === sha("cuadrada.jpg") && st.every(x => x.inLib), "Las fotos quedan en la Biblioteca idénticas a los archivos originales (SHA-256)");
  ok(/de quién son las fotos/.test(await page.locator("#rp_miss").textContent()), "Pide indicar de quién son las fotos");
  // 5-6. Originales sin modificar; propias (no piden permiso de terceros)
  await page.click("#rp_own_p"); await page.waitForTimeout(400);
  ok(await page.locator("#rp_holder").count() === 0, "Fotos propias: no pide titular ni evidencia");
  await page.click("#rp_orig");
  // 7. Ordenar
  await page.click('[data-down="0"]'); await page.waitForTimeout(400);
  ok(/1\. cuadrada/.test(await page.locator(".rep-ph .rep-meta b").first().textContent()), "Se pueden ordenar las fotos del carrusel");
  await page.click('[data-up="1"]'); await page.waitForTimeout(400);
  await page.fill("#rp_src", "arco de globos dorados y blancos para una graduación");
  ok(!(await page.locator("#rp_create").isDisabled()), "Con fotos, «propias» y originales se activa «Crear publicación»");
  await layout("el asistente"); await shot("2-asistente");
  await page.click("#rp_create"); await page.waitForTimeout(900);
  const id = await page.evaluate(() => S.repItem);
  let it = await get(id);
  ok(it.type === "carrusel" && it.origin === "fotos" && it.status === "revision" && it.rights.basis === "propio" && it.credit === "" && it.originalMedia.length === 2 && !it.inspoId && !it.sourceUrl, "Carrusel creado sin enlace, como borrador «Por aprobar», con fotos propias");
  ok(await page.evaluate(id => item(id).originalMedia.every(m => mediaById(m).rights && mediaById(m).rights.basis === "propio" && mediaById(m).tags.includes("original-propia")), id), "Cada foto de la Biblioteca guarda sus derechos (propias)");
  // 8-9. Descripción y edición
  await page.click("#re_gen"); await page.waitForTimeout(900);
  it = await get(id);
  ok(/^✨ Arco de globos dorados/.test(it.caption) && /balloonstoreco\.com/.test(it.caption) && !/@/.test(it.caption) && await page.evaluate(t => !capRisks(t).length, it.caption), "Descripción en español a partir de lo que muestran las fotos, sin crédito a otra cuenta ni precios");
  await page.fill("#re_cap", it.caption + "\n¡Te esperamos!"); await page.waitForTimeout(500);
  ok(/Te esperamos/.test((await get(id)).caption), "La descripción se edita a mano");
  await page.fill("#re_at", "2030-02-03T10:00"); await page.locator("#re_at").dispatchEvent("change"); await page.waitForTimeout(700);
  // 10. Vista previa exacta y recorte de Instagram
  ok(await page.locator(".rep-crop").count() === 1 && /La foto 2 tiene otra proporción/.test(await page.locator(".rep-crop").innerText()), "Avisa que Instagram recortará la foto 2");
  ok(await page.locator("#re_ok").isDisabled() && /Instagram recortará alguna foto/.test(await page.locator("#re_ap").innerText()), "No se puede aprobar sin decidir sobre el recorte");
  ok(await page.evaluate(() => getComputedStyle(document.querySelectorAll(".igp-slide img")[1]).objectFit === "cover"), "La vista previa muestra el recorte que haría Instagram");
  await page.click("#re_full"); await page.waitForTimeout(600);
  ok(await page.evaluate(() => getComputedStyle(document.querySelectorAll(".igp-slide img")[1]).objectFit === "contain"), "«Ver fotos completas» muestra el archivo entero");
  await page.click("#re_full"); await page.waitForTimeout(500);
  await layout("la publicación"); await shot("3-recorte");
  await page.click("#re_crop"); await page.waitForTimeout(600);
  // 11. Redes, fecha y aprobación
  it = await get(id);
  ok(it.cropAck === "orig:" + it.originalMedia.join(",") && !(await page.locator("#re_ok").isDisabled()), "Al aceptar el recorte se puede aprobar");
  await page.click("#re_ok"); await page.waitForTimeout(700);
  it = await get(id);
  ok(it.approval && it.approval.by === "owner" && it.status === "terminado" && !it.publishRequest && it.pubNetworks.join() === "instagram,facebook" && it.pubAt === "2030-02-03T10:00", "Aprobada (Instagram y Facebook, 3 feb 2030 10:00) sin crear ningún pedido de publicación");
  await shot("4-aprobada");
  await page.click('.rep-form [data-down="0"]'); await page.waitForTimeout(700);
  it = await get(id);
  ok(!it.approval && it.status === "revision" && /Instagram recortará/.test(await page.locator("#re_ap").innerText()), "Cambiar el orden anula la aprobación y la decisión del recorte");
  // Reutilizar fotos de la Biblioteca sin volver a subirlas
  const nMedia = await page.evaluate(() => S.media.length);
  await page.evaluate(() => { location.hash = "#nueva"; }); await page.waitForTimeout(500); await page.click("#nv_fotos"); await page.waitForTimeout(500);
  await page.click("#rp_lib"); await page.waitForTimeout(700);
  ok(await page.locator("#editor[open] .rep-libit").count() >= 2, "«Elegir de la Biblioteca» muestra las fotos guardadas");
  if (phone) await layout("la Biblioteca");
  await page.locator("#editor[open] .rep-libit", { hasText: "vertical.jpg" }).locator("input").check();
  await page.locator("#editor button", { hasText: "Agregar fotos" }).click(); await page.waitForTimeout(700);
  const reuse = await page.evaluate(() => ({ files: repState().files.map(i => mediaById(i).name), owner: repState().owner, n: S.media.length }));
  ok(reuse.files.join() === "vertical.jpg" && reuse.n === nMedia, "Reutiliza la foto de la Biblioteca sin subirla otra vez");
  ok(reuse.owner === "propias" && await page.locator("#rp_own_p").isChecked(), "Propone los derechos guardados de esa foto (propia)");
  await page.setInputFiles("#rp_files", [F("vertical.jpg")]); await page.waitForTimeout(900);
  ok(await page.evaluate(() => S.media.length) === nMedia && await page.evaluate(() => repState().files.length) === 1, "Si subes el mismo archivo otra vez, no se duplica");
  // Fotos de terceros sin enlace: permiso y crédito obligatorios
  await page.evaluate(() => { location.hash = "#nueva"; }); await page.waitForTimeout(500); await page.click("#nv_fotos"); await page.waitForTimeout(500);
  await page.setInputFiles("#rp_files", [F("tercero.jpg")]); await page.waitForTimeout(900);
  await page.click("#rp_own_t"); await page.waitForTimeout(400); await page.click("#rp_orig");
  ok(await page.locator("#rp_holder").count() === 1 && await page.locator("#rp_create").isDisabled(), "Fotos de terceros: pide titular, permiso y confirmación");
  await page.fill("#rp_holder", "@decoradora.ejemplo"); await page.selectOption("#rp_basis", "escrito"); await page.fill("#rp_ev", "Mensaje directo del 1 dic autorizando publicar la foto (prueba).");
  await page.click("#rp_conf");
  ok(!(await page.locator("#rp_create").isDisabled()), "Con el permiso confirmado se puede crear");
  await page.click("#rp_create"); await page.waitForTimeout(900);
  const id3 = await page.evaluate(() => S.repItem); it = await get(id3);
  ok(it.credit === "@decoradora.ejemplo" && it.rights.basis === "escrito" && await page.evaluate(id => mediaById(item(id).originalMedia[0]).rights.holder === "@decoradora.ejemplo", id3), "Atribución y derechos guardados en la publicación y en la foto de la Biblioteca");
  await page.click("#re_tpl"); await page.waitForTimeout(700);
  ok(/@decoradora\.ejemplo/.test((await get(id3)).caption), "La descripción da crédito al titular");
  await page.fill("#re_cap", "Mira este arco ✨ balloonstoreco.com"); await page.waitForTimeout(500);
  ok(/debe mencionar a @decoradora\.ejemplo/.test(await page.locator("#re_ap").innerText()), "Sin crédito no se puede aprobar");
  // Biblioteca y Calendario existentes
  await page.evaluate(() => { location.hash = "#biblioteca"; }); await page.waitForTimeout(800);
  const lib = await page.locator("main").innerText();
  ok(/vertical\.jpg/.test(lib) && /cuadrada\.jpg/.test(lib) && /tercero\.jpg/.test(lib), "Los originales aparecen en la Biblioteca");
  if (phone) { await page.evaluate(() => { S.mAgFrom = "2030-01-30"; location.hash = "#calendario"; }); await page.waitForTimeout(800);
    ok(/Mis fotos ·/.test(await page.locator("main").innerText()), "Aparece en el Calendario del iPhone el 3 de febrero de 2030"); }
  const fin = await page.evaluate(async id => { const o = []; for (const m of item(id).originalMedia) o.push(await sha256Hex(await Store.getBlob(mediaById(m).ref))); return o; }, id);
  ok(fin.includes(sha("vertical.jpg")) && fin.includes(sha("cuadrada.jpg")), "Al final, los archivos siguen sin modificar");
  ok(await page.evaluate(() => METRICOOL_SEND_ENABLED === false), "El envío a Metricool sigue desactivado");
  // Reglas de la API de Instagram: solo JPG y primera foto entre 4:5 y 1.91:1 (se corrigen, no se «aceptan»)
  const rules = await page.evaluate(() => { const mk = (id, mime, w, h) => { const m = { id, name: id, mime, w, h, ref: null }; S.media.push(m); return id; };
    const png = newItem({ type: "carrusel", originalMedia: [mk("t-png", "image/png", 1080, 1350)], useOriginals: true, rights: { holder: "x", basis: "propio", confirmed: true }, pubNetworks: ["instagram"], caption: "Hola", pubAt: "2031-01-01T10:00" });
    const pano = newItem({ type: "carrusel", originalMedia: [mk("t-pano", "image/jpeg", 2400, 800)], useOriginals: true, rights: { holder: "x", basis: "propio", confirmed: true }, pubNetworks: ["instagram"], caption: "Hola", pubAt: "2031-01-01T10:00" });
    const r = { png: approvalIssues(png), pano: approvalIssues(pano) }; png.pubNetworks = ["facebook"]; png.captionFb = "Hola"; r.pngFb = approvalIssues(png);
    pano.cropAck = finalMediaOf(pano); r.panoAck = approvalIssues(pano); S.media = S.media.filter(m => !m.id.startsWith("t-")); return r; });
  ok(rules.png.some(x => /Instagram necesita JPG/.test(x)) && !rules.pngFb.some(x => /necesita/.test(x)), "Una foto PNG bloquea Instagram, pero no Facebook");
  ok(rules.pano.some(x => /fuera de la proporción/.test(x)) && rules.panoAck.some(x => /fuera de la proporción/.test(x)), "Una primera foto panorámica bloquea Instagram aunque se «acepte» el recorte");
  ok(errs.length === 0 && dl.length === 0, `${name} sin errores ni diálogos nativos ` + errs.join(" | "));
  await ctx.close();
}
await run("Escritorio", { viewport: { width: 1280, height: 900 } }, false);
await run("iPhone 13", strip(devices["iPhone 13"]), true);
await run("iPhone SE 320", strip(devices["iPhone SE"]), true);
await b.close();
console.log(fails ? fails + " fallas" : "nueva OK"); process.exit(fails ? 1 : 0);
