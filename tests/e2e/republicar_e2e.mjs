// «Republicar con permiso» (fase 1): enlace → fotos originales sin modificar (misma huella SHA-256) → permiso → crear carrusel
// → descripción → vista previa como Instagram → redes y fecha → aprobación oficial. Nada se envía a Metricool. Escritorio e iPhone.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const [BASE, FIX, SHOTS] = process.argv.slice(2);  // SHOTS (opcional): carpeta para capturas
let TAG = "";
const shot = async (page, n, full = false) => { if (SHOTS && TAG) await page.screenshot({ path: path.join(SHOTS, TAG + "-" + n + ".png"), fullPage: full }); };
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const F = n => path.join(FIX, n);
const sha = n => crypto.createHash("sha256").update(fs.readFileSync(F(n))).digest("hex");
const SHA = { a: sha("foto1.jpg"), b: sha("foto2.jpg") };
const URL_IG = "https://www.instagram.com/p/DgYLy0njGEv/?img_index=1";
const strip = d => { const { defaultBrowserType, ...r } = d; return r; };
const b = await chromium.launch();

async function wizardToItem(page, { fromInspo }) {
  if (fromInspo) {
    await page.click("#qsave"); await page.waitForTimeout(300);
    await page.fill('#editorForm input[name=url]', URL_IG);
    await page.locator("#editorForm button", { hasText: "Guardar" }).last().click(); await page.waitForTimeout(900);
    ok(await page.locator("#rp_from").count() === 1, "La ficha de inspiración ofrece «Republicar con permiso»");
    await page.click("#rp_from"); await page.waitForTimeout(700);
  } else {
    await page.evaluate(() => { location.hash = "#republicar"; }); await page.waitForTimeout(700);
    await page.fill("#rp_url", URL_IG); await page.click("#rp_link"); await page.waitForTimeout(800);
  }
  ok(/instagram\.com\/p\/DgYLy0njGEv/.test(await page.locator("main").innerText()) && await page.evaluate(() => repCan(repState()).link), "Paso 1: el enlace de Instagram queda ligado (y guardado en Inspiración)");
  ok(await page.locator("#rp_create").isDisabled(), "Sin fotos ni permiso no se puede crear");
  await page.setInputFiles("#rp_files", [F("foto1.jpg"), F("foto2.jpg")]); await page.waitForTimeout(1500);
  const names = await page.$$eval(".rep-ph .rep-meta b", e => e.map(x => x.textContent));
  ok(names.length === 2 && /1\. foto1/.test(names[0]) && /2\. foto2/.test(names[1]), "Paso 2: dos fotos adjuntas en el orden elegido");
  const stored = await page.evaluate(async () => { const out = []; for (const id of repState().files) { const m = mediaById(id); const bl = await Store.getBlob(m.ref); out.push({ sha: m.sha256, real: await sha256Hex(bl), size: bl.size, w: m.w, tags: m.tags }); } return out; });
  ok(stored[0].sha === SHA.a && stored[0].real === SHA.a && stored[1].real === SHA.b && stored.every(s => s.tags.includes("original-autorizado")), "Los archivos guardados son idénticos a los originales (SHA-256)");
  await page.click('[data-down="0"]'); await page.waitForTimeout(400);
  ok(/1\. foto2/.test(await page.locator(".rep-ph .rep-meta b").first().textContent()), "Se puede cambiar el orden");
  await page.click('[data-up="1"]'); await page.waitForTimeout(400);
  ok(/1\. foto1/.test(await page.locator(".rep-ph .rep-meta b").first().textContent()), "…y regresarlo al orden original");
  await page.fill("#rp_holder", "@anagramballoons"); await page.selectOption("#rp_basis", "distribuidor");
  await page.fill("#rp_ev", "Correo del distribuidor (prueba) con los archivos y el permiso para redes.");
  ok(await page.locator("#rp_create").isDisabled(), "Sin confirmar el permiso no se puede crear");
  await page.click("#rp_conf"); ok(await page.locator("#rp_create").isDisabled(), "Sin «Usar originales sin modificar» no se puede crear");
  await page.click("#rp_orig");
  await page.fill("#rp_src", "Frosted Friends are here for the season! ❄️ Reach out to your distributor for more information!");
  ok(!(await page.locator("#rp_create").isDisabled()) && /Todo listo/.test(await page.locator("#rp_miss").textContent()), "Pasos 3 y 4: con permiso y originales se activa «Crear publicación para Balloon Store»");
  await shot(page, "1-asistente", true);
  await page.click("#rp_create"); await page.waitForTimeout(900);
  return await page.evaluate(() => S.repItem);
}

async function editorFlow(page, id, label) {
  const get = () => page.evaluate(id => JSON.parse(JSON.stringify(item(id))), id);
  let it = await get();
  ok(it && it.type === "carrusel" && it.status === "revision" && it.originalMedia.length === 2 && it.useOriginals && it.rights.confirmed && it.rights.holder === "@anagramballoons" && it.credit === "@anagramballoons" && !it.approval, `${label}: carrusel creado como borrador pendiente de aprobación, con fotos y permiso`);
  ok(await page.locator("#re_ok").isDisabled() && /Falta la descripción de Instagram/.test(await page.locator("#re_ap").innerText()), "No se aprueba sin descripción ni fecha");
  await page.click("#re_gen"); await page.waitForTimeout(900);
  it = await get();
  ok(/@anagramballoons/.test(it.caption) && /balloonstoreco\.com/.test(it.caption) && /#\w/.test(it.caption) && it.captionFb === it.caption && await page.evaluate(t => !capRisks(t).length, it.caption), "Descripción en español con crédito, CTA y hashtags, sin precios ni existencias (sin Claude: plantilla)");
  ok(/plantilla/.test(await page.locator("#re_genst").textContent()), "Avisa que usó la plantilla porque Claude no está disponible aquí");
  await page.fill("#re_cap", it.caption + "\nDesde $199"); await page.waitForTimeout(500);
  ok(/menciona un precio/.test(await page.locator("#re_ap").innerText()) && await page.locator("#re_ok").isDisabled(), "Si el texto menciona un precio, no se puede aprobar");
  await page.fill("#re_cap", it.caption); await page.waitForTimeout(500);
  await page.fill("#re_at", "2030-01-02T10:00"); await page.locator("#re_at").dispatchEvent("change"); await page.waitForTimeout(700);
  it = await get();
  ok(it.pubAt === "2030-01-02T10:00" && it.date === "2030-01-02" && it.pubNetworks.join() === "instagram,facebook", "Redes (Instagram y Facebook) y fecha guardadas");
  // Vista previa como Instagram
  const pv = await page.evaluate(async () => { const imgs = [...document.querySelectorAll(".igp img")]; await Promise.all(imgs.map(i => i.complete && i.naturalWidth ? 0 : new Promise(r => { i.onload = r; i.onerror = r; setTimeout(r, 3000); })));
    return { n: imgs.length, nat: imgs.map(i => i.naturalWidth + "x" + i.naturalHeight), count: (document.querySelector(".igp-count") || {}).textContent, cap: document.querySelector(".igp-txt").textContent }; });
  ok(pv.n === 2 && pv.nat.join() === "1080x1350,1080x1350" && pv.count === "1/2" && /anagramballoons/.test(pv.cap + (await page.locator(".igp-mas").count() ? "anagramballoons" : "")), "Vista previa: carrusel de 2 fotos originales a tamaño completo, contador 1/2 y descripción");
  await page.click(".igp-next"); await page.waitForTimeout(800);
  ok(await page.locator(".igp-count").textContent() === "2/2", "Se desliza a la segunda foto");
  // Aprobación oficial
  await page.click("#re_ok"); await page.waitForTimeout(700);
  it = await get();
  ok(it.approval && it.approval.by === "owner" && it.approval.source === "republicar" && it.status === "terminado" && !it.publishRequest && await page.evaluate(id => contentRev(item(id)) === item(id).approval.rev, id), "Aprobada por la dueña con huella de la versión; no se crea ningún pedido de publicación");
  await shot(page, "2-aprobada", true);
  ok(/autoriza exactamente esta versión/.test(await page.locator("#re_ap").innerText()) && await page.locator("#re_auth").count() === 1 && !(await get(id)).publishRequest, "Aprobar no programa nada: falta «Autorizar programación»");
  await page.fill("#re_cap", it.caption + " ✨"); await page.waitForTimeout(500);
  it = await get();
  ok(!it.approval && it.status === "revision" && (it.approvalHistory || []).length === 1, "Editar la descripción anula la aprobación y vuelve a revisión");
  await page.fill("#re_cap", it.caption.replace(/ ✨$/, "")); await page.waitForTimeout(500);
  await page.click("#re_ok"); await page.waitForTimeout(700);
  await page.click('.rep-form [data-down="0"]'); await page.waitForTimeout(700);
  it = await get();
  ok(!it.approval && it.status === "revision" && it.approvalHistory.length === 2, "Cambiar el orden de las fotos anula la aprobación");
  await page.click('.rep-form [data-up="1"]'); await page.waitForTimeout(700);
  await page.click("#re_ok"); await page.waitForTimeout(700);
  ok(!!(await get()).approval, "Se vuelve a aprobar la versión correcta");
  // Metricool: preparado y desactivado
  await page.locator("summary", { hasText: "Metricool" }).click(); await page.click("#re_pre"); await page.waitForTimeout(1200);
  const pre = await page.locator("#re_preout").innerText();
  ok(/✓ Foto 1 sin modificar/.test(pre) && /✓ Foto 2 sin modificar/.test(pre) && /✓ La versión actual es exactamente la aprobada/.test(pre) && /✗ Envío a Metricool activado/.test(pre), "Comprobación sin enviar: aprobación vigente, fotos sin modificar y envío desactivado");
  ok(/URL temporal pendiente/.test(pre) && /"network": "instagram"/.test(pre) && /"network": "facebook"/.test(pre) && await page.evaluate(() => METRICOOL_SEND_ENABLED === false), "Muestra lo que se enviaría, sin enviarlo");
  // Calendario, ficha y editor de diseño
  ok(await page.evaluate(id => { S.fichaId = id; location.hash = "#hoy"; location.hash = "#ficha"; return true; }, id) && (await page.waitForTimeout(800), /Republicación con permiso/.test(await page.locator("main").innerText())), "Desde el Calendario o la ficha se abre esta misma pantalla");
  await page.evaluate(() => { location.hash = "#carrusel"; }); await page.waitForTimeout(700);
  ok(!(await page.locator("main").innerText()).includes("Republicar · @anagramballoons"), "El editor de diseño no toca los carruseles de fotos originales");
  const fin = await page.evaluate(async id => { const out = []; for (const mid of item(id).originalMedia) { const m = mediaById(mid); out.push(await sha256Hex(await Store.getBlob(m.ref))); } return out; }, id);
  ok(fin[0] === SHA.a && fin[1] === SHA.b, "Al final, las fotos siguen idénticas a los originales y en su orden");
}

// Escritorio
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  TAG = "escritorio";
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message)); const dl = []; page.on("dialog", d => { dl.push(d.message()); d.dismiss(); });
  await page.goto(BASE + "#hoy"); await page.waitForTimeout(900);
  ok(await page.locator('nav.rail a[href="#republicar"]').count() === 1, "Escritorio: «Republicar» en el menú Crear");
  const id = await wizardToItem(page, { fromInspo: true });
  ok(await page.evaluate(() => S.inspo.some(x => x.status === "en_produccion" && (x.history || []).some(h => /Republicación creada/.test(h.what)))), "La inspiración queda «En producción» con su historial");
  await editorFlow(page, id, "Escritorio");
  ok(errs.length === 0 && dl.length === 0, "Escritorio sin errores ni diálogos nativos " + errs.join(" | "));
  await ctx.close();
}
// iPhone
for (const [name, dev] of [["iPhone 13", strip(devices["iPhone 13"])], ["iPhone SE 320", strip(devices["iPhone SE"])]]) {
  const ctx = await b.newContext(dev); TAG = name === "iPhone 13" ? "iphone" : "";
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto(BASE); await page.waitForTimeout(900);
  const id = await wizardToItem(page, { fromInspo: false });
  const lay = async () => page.evaluate(() => { const W = document.documentElement.clientWidth; const sc = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return true; } return false; };
    const vis = e => { const r = e.getBoundingClientRect(); return r.width && r.height && !e.closest("details:not([open]) > :not(summary)"); };
    const out = [...document.querySelectorAll("main *")].filter(e => vis(e) && !sc(e) && (e.getBoundingClientRect().right > W + 1 || e.getBoundingClientRect().left < -1)).map(e => e.tagName + "." + e.className);
    const small = [...document.querySelectorAll("main button, main a.btn, main input:not([type=checkbox]):not([type=file]), main select")].filter(e => vis(e) && e.getBoundingClientRect().height < 40).map(e => e.id || e.className || e.tagName);
    return { sw: document.documentElement.scrollWidth, W, out, small }; });
  await editorFlow(page, id, name);
  await page.evaluate(id => { S.fichaId = id; location.hash = "#ficha"; }, id); await page.waitForTimeout(900);
  let L = await lay();
  ok(L.sw <= L.W + 1 && !L.out.length, `${name}: la pantalla de la publicación no se desborda ` + L.out.slice(0, 3).join(", "));
  ok(!L.small.length, `${name}: botones de al menos 40 px ` + L.small.join(", "));
  ok(await page.evaluate(() => document.querySelector('.m-tabs [data-t="cal"]').classList.contains("on") || document.querySelector('.m-tabs [data-t="insp"]').classList.contains("on")), `${name}: la barra inferior sigue visible y marcada`);
  await page.evaluate(() => { S.rep = null; S.repItem = null; location.hash = "#hoy"; location.hash = "#republicar"; }); await page.waitForTimeout(800);
  L = await lay();
  ok(L.sw <= L.W + 1 && !L.out.length && !L.small.length, `${name}: el asistente no se desborda y sus botones son cómodos ` + L.out.concat(L.small).slice(0, 4).join(", "));
  await page.evaluate(() => { S.mAgFrom = "2029-12-30"; location.hash = "#calendario"; }); await page.waitForTimeout(800);
  ok(/Republicar · @anagramballoons/.test(await page.locator("main").innerText()) && await page.locator(".m-row.m-st-aprobado").count() >= 1, `${name}: aparece en el Calendario como «Aprobado» el 2 de enero de 2030`);
  ok(errs.length === 0, `${name} sin errores ` + errs.join(" | "));
  await ctx.close();
}
await b.close();
console.log(fails ? fails + " fallas" : "republicar OK"); process.exit(fails ? 1 : 0);
