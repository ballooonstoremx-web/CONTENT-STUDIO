// Fase 2: estados claros, envío sin duplicados, envío interrumpido, verificación fallida, procesador de Claude Code,
// Biblioteca (HEIC, duplicados, huella) e inteligencia de contenido. Todo con datos de ejemplo y Metricool SIMULADO.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const [PREVIEW, BASE, FIX, ROOT] = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const F = n => path.join(FIX, n);
const { defaultBrowserType, ...iphone } = devices["iPhone 13"];
const b = await chromium.launch();
const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })();
const throwsMsg = (page, fn, arg) => page.evaluate(async ([src, arg]) => { try { await (0, eval)(src)(arg); return ""; } catch (e) { return String(e.message || e); } }, [fn.toString(), arg]);

async function flow(page) {
  await page.click("#m_new"); await page.waitForTimeout(500); await page.click("#nv_fotos"); await page.waitForTimeout(500);
  await page.setInputFiles("#rp_files", [F("foto1.jpg"), F("foto2.jpg")]); await page.waitForTimeout(1500);
  await page.click("#rp_own_p"); await page.click("#rp_orig");
  await page.fill("#rp_src", "arco de globos dorados para una graduación"); await page.click("#rp_create"); await page.waitForTimeout(900);
  const id = await page.evaluate(() => S.repItem);
  await page.click("#re_gen"); await page.waitForTimeout(900);
  await page.fill("#re_at", tomorrow + "T10:00"); await page.locator("#re_at").dispatchEvent("change"); await page.waitForTimeout(700);
  await page.click("#re_ok"); await page.waitForTimeout(700);
  await page.click("#re_auth"); await page.waitForTimeout(700);
  return id;
}
const clone = (page, id, title) => page.evaluate(async ([id, title]) => { const c = JSON.parse(JSON.stringify(item(id))); c.id = uid(); c.title = title; c.log = []; S.items.push(c); await Store.save("items", c); return c.id; }, [id, title]);

/* ---------- A. Estados, anti-duplicados, interrupción y error (vista previa, iPhone) ---------- */
{
  const ctx = await b.newContext(iphone); const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto("file://" + PREVIEW); await page.waitForTimeout(3000);
  const id = await flow(page);
  ok(await page.evaluate(id => mState(item(id)), id) === "pendiente", "Autorizada pero sin enviar = «Pendiente de envío», no «Programado»");
  ok(/pendiente de envío/i.test(await page.locator("#re_ap").innerText()), "La pantalla dice «pendiente de envío»");
  const copia = await clone(page, id, "[Copia idéntica]");
  const copia2 = await clone(page, id, "[Copia para interrupción]");

  /* Procesador de Claude Code: prepara con la MISMA lógica de la página (datos exportados como los da ArtifactData) */
  const dump = path.join(FIX, "datos"); const arch = path.join(FIX, "archivos");
  for (const d of [dump + "/items", dump + "/media", arch]) fs.mkdirSync(d, { recursive: true });
  const exp = await page.evaluate(async () => { const out = { items: S.items.map(i => JSON.parse(JSON.stringify(i))), media: [], blobs: {} };
    for (const m of S.media) { const c = JSON.parse(JSON.stringify(m)); const bl = await Store.getBlob(m.ref); if (bl) { const aid = (m.sha256 || "").slice(0, 32); c.ref = { kind: "asset", id: aid };
      out.blobs[aid] = Array.from(new Uint8Array(await bl.arrayBuffer())); } out.media.push(c); } return out; });
  for (const it of exp.items) fs.writeFileSync(`${dump}/items/${it.id}.json`, JSON.stringify({ data: it }));
  for (const m of exp.media) fs.writeFileSync(`${dump}/media/${m.id}.json`, JSON.stringify({ data: m }));
  for (const [k, v] of Object.entries(exp.blobs)) fs.writeFileSync(`${arch}/${k}.jpg`, Buffer.from(v));
  const P = path.join(ROOT, "engine/metricool/procesar.mjs");
  const run = (...a) => { try { return { code: 0, out: JSON.parse(execFileSync("node", [P, ...a], { encoding: "utf8" })) }; } catch (e) { return { code: e.status, out: JSON.parse(e.stdout || "{}") }; } };
  const pre = run("preparar", "--datos", dump, "--archivos", arch, "--item", id);
  ok(pre.code === 0 && pre.out.ok && pre.out.payloads.length >= 1 && pre.out.archivos.length === 2 && pre.out.payloads[0].info.media.every(u => /^\{\{url:/.test(u)) && pre.out.bloqueo.publishRequest.status === "enviando",
    "Procesador: valida la autorización, las huellas y prepara el envío con la lógica de la página " + JSON.stringify(pre.out.errores || pre.out.motivo || ""));
  ok(pre.out.archivos.every(a => /^programar\/\d{4}-\d{2}-\d{2}\/[a-z0-9-]+\/[a-z0-9-]+\.jpg$/.test(a.ruta)), "Procesador: rutas válidas para el bucket privado (minúsculas, extensión real)");
  const urls = Object.fromEntries(pre.out.archivos.map(a => [a.mediaId, `https://x.supabase.co/storage/v1/object/sign/content-hq-media/${a.ruta}?token=t`]));
  fs.writeFileSync(FIX + "/urls.json", JSON.stringify(urls));
  const creadas = pre.out.payloads.map((p, i) => ({ id: 900 + i, uuid: "u" + i }));
  fs.writeFileSync(FIX + "/creadas.json", JSON.stringify(creadas));
  const lista = pre.out.payloads.map((p, i) => ({ id: 900 + i, uuid: "u" + i, text: p.info.text, draft: false, publicationDate: p.info.publicationDate, providers: p.info.providers, media: p.info.media.map((_, k) => `https://static.metricool.com/x/${i}-${k}.jpeg`) }));
  fs.writeFileSync(FIX + "/lista.json", JSON.stringify({ data: lista }));
  const ver = run("verificar", "--datos", dump, "--archivos", arch, "--item", id, "--urls", FIX + "/urls.json", "--creadas", FIX + "/creadas.json", "--lista", FIX + "/lista.json");
  ok(ver.code === 0 && ver.out.ok && ver.out.actualizar.publishRequest.status === "hecho" && Object.values(ver.out.actualizar.publicacion).some(x => x && x.estado === "programado"), "Procesador: verificación correcta deja la pieza «programado»");
  fs.writeFileSync(FIX + "/lista.json", JSON.stringify({ data: lista.map(x => ({ ...x, media: x.media.map((_, k) => Object.values(urls)[k]) })) }));
  const ver2 = run("verificar", "--datos", dump, "--archivos", arch, "--item", id, "--urls", FIX + "/urls.json", "--creadas", FIX + "/creadas.json", "--lista", FIX + "/lista.json");
  ok(ver2.code === 1 && !ver2.out.ok && ver2.out.actualizar.publishRequest.status === "error" && /enlace temporal/.test(ver2.out.actualizar.publishRequest.error), "Procesador: si Metricool no copió las fotos, queda «error» con el motivo");
  const sinAut = run("preparar", "--datos", dump, "--archivos", arch, "--item", exp.items.find(i => !i.publishRequest).id);
  ok(sinAut.code === 1 && /autorización pendiente/.test(sinAut.out.motivo), "Procesador: una pieza sin autorización no se prepara");

  /* Envío simulado desde la página */
  await page.click("#re_send"); await page.waitForTimeout(2500);
  const n1 = await page.evaluate(() => window.__chqMetricoolDemo.posts.length);
  ok(await page.evaluate(id => mState(item(id)) === "programado" && item(id).publishRequest.status === "hecho" && !!item(id).publishRequest.sendKey, id), "Enviada y verificada = «Programado», con clave anti-duplicados");
  ok(/ya está programada/.test(await throwsMsg(page, id => metricoolSchedule(item(id), metricoolDeps()), id)) && await page.evaluate(() => window.__chqMetricoolDemo.posts.length) === n1, "Volver a enviar la misma pieza se rechaza: Metricool no recibe nada más");
  ok(/idéntica/.test(await throwsMsg(page, id => metricoolSchedule(item(id), metricoolDeps()), copia)) && await page.evaluate(() => window.__chqMetricoolDemo.posts.length) === n1, "Una copia idéntica de otra pieza tampoco se envía dos veces");

  /* Envío interrumpido: no se reintenta a ciegas; «Comprobar en Metricool» decide */
  await page.evaluate(async id => { const it = item(id); it.publishRequest = { ...it.publishRequest, status: "enviando", sendStartedAt: nowISO() }; await Store.save("items", it); }, copia2);
  ok(await page.evaluate(id => mState(item(id)), copia2) === "pendiente", "Envío interrumpido se muestra como pendiente (bloqueado)");
  ok(/no terminó/.test(await throwsMsg(page, id => metricoolSchedule(item(id), metricoolDeps()), copia2)), "Envío interrumpido: no se puede reenviar sin comprobar");
  await page.evaluate(id => { S.fichaId = id; location.hash = "#hoy"; location.hash = "#ficha"; }, copia2); await page.waitForTimeout(900);
  ok(await page.locator("#re_recon").count() === 1, "Aparece «Comprobar en Metricool»");
  await page.evaluate(() => { window.__savedPosts = window.__chqMetricoolDemo.posts; window.__chqMetricoolDemo.posts = []; });
  await page.click("#re_recon"); await page.waitForTimeout(1200);
  ok(await page.evaluate(id => item(id).publishRequest.status === "pendiente" && /no tenía/.test(item(id).publishRequest.note), copia2), "Si Metricool no la tenía, vuelve a «pendiente de envío» y se puede reintentar");
  await page.evaluate(async id => { window.__chqMetricoolDemo.posts = window.__savedPosts; const it = item(id); it.publishRequest = { ...it.publishRequest, status: "enviando" }; await Store.save("items", it); }, copia2);
  await page.evaluate(() => route()); await page.waitForTimeout(700); await page.click("#re_recon"); await page.waitForTimeout(1200);
  ok(await page.evaluate(id => item(id).publishRequest.status === "hecho" && item(id).publishRequest.metricool.every(c => c.existing), copia2) && await page.evaluate(() => window.__chqMetricoolDemo.posts.length) === n1,
    "Si Metricool ya la tenía, se adopta (sin crear otra) y queda verificada");

  /* Error de verificación: Metricool no confirma */
  const copia3 = await clone(page, id, "[Copia con error]");
  await page.evaluate(async id => { const it = item(id); it.publishRequest = { ...it.publishRequest, status: "pendiente", sendKey: "", metricool: undefined }; it.publicacion = undefined; it.title += " x"; await Store.save("items", it); }, copia3);
  const errMsg = await page.evaluate(async id => { const d = window.__chqMetricoolDemo; const fake = { simulado: true, brand: () => d.brand(), upload: (b, o) => d.upload(b, o),
    call: async (t, i) => t === "getScheduledPosts" ? { data: [] } : { data: { id: 777, uuid: "zz" } } };
    S.items.filter(x => x.id !== id).forEach(x => { if (x.publishRequest) x.publishRequest._k = x.publishRequest.sendKey, x.publishRequest.sendKey = "otra"; });
    const r = await metricoolSchedule(item(id), fake); S.items.forEach(x => { if (x.publishRequest && x.publishRequest._k !== undefined) { x.publishRequest.sendKey = x.publishRequest._k; delete x.publishRequest._k; } }); return r; }, copia3);
  ok(errMsg.ok === false && await page.evaluate(id => mState(item(id)) === "error" && /no aparece en Metricool/.test(item(id).publishRequest.error), copia3), "Si Metricool no confirma, queda «Error de envío» con el motivo, sin reintentar");
  await page.evaluate(() => { location.hash = "#inicio"; }); await page.waitForTimeout(900);
  ok(/Error de envío/.test(await page.locator("main").innerText()), "Inicio muestra la pieza con error para revisarla");

  /* Textos distintos por red = dos publicaciones; PNG conserva su extensión */
  ok(await page.evaluate(id => { const c = JSON.parse(JSON.stringify(item(id))); c.captionFb = "Texto solo para Facebook"; const p = metricoolPayloads(c, { brandId: "1" });
    return p.length === 2 && p.some(x => x.info.providers.map(y => y.network).join() === "instagram" && x.info.text === c.caption) && p.some(x => x.info.providers.map(y => y.network).join() === "facebook" && x.info.text === "Texto solo para Facebook"); }, id),
    "Descripciones distintas para Instagram y Facebook = una publicación por red, cada una con su texto");
  ok(await page.evaluate(id => mcPath(item(id), { id: "ABC", mime: "image/png", name: "x.png" }).endsWith("/abc.png"), id), "Las fotos PNG se suben como .png (no con extensión equivocada)");
  ok(errs.length === 0, "Vista previa sin errores " + errs.join(" | "));
  await ctx.close();
}

/* ---------- B. Biblioteca: HEIC, duplicados, huella y fotos de más de 20 MB (computadora, página real) ---------- */
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto(BASE + "#biblioteca"); await page.waitForTimeout(1200);
  const jpg = fs.readFileSync(F("foto1.jpg"));
  await page.setInputFiles("#filePick", [{ name: "IMG_0001.HEIC", mimeType: "", buffer: fs.readFileSync(F("foto2.jpg")) }]); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => S.media.some(m => m.name === "IMG_0001.HEIC" && m.mime === "image/heic")), "Biblioteca: una foto HEIC sin tipo (computadora) se acepta y se guarda tal cual");
  await page.setInputFiles("#filePick", [{ name: "a.jpg", mimeType: "image/jpeg", buffer: jpg }]); await page.waitForTimeout(1200);
  await page.setInputFiles("#filePick", [{ name: "a-copia.jpg", mimeType: "image/jpeg", buffer: jpg }]); await page.waitForTimeout(1200);
  const sha = crypto.createHash("sha256").update(jpg).digest("hex");
  ok(await page.evaluate(sha => S.media.filter(m => m.sha256 === sha).length === 1 && S.media.find(m => m.sha256 === sha).w > 0, sha), "Biblioteca: el mismo archivo no se duplica y queda con huella y medidas");
  /* Foto antigua sin huella elegida en «+ Nueva publicación» */
  await page.evaluate(async b => { const blob = new Blob([new Uint8Array(b)], { type: "image/jpeg" }); const ref = await Store.putBlob(blob); const m = { id: "vieja1", name: "vieja.jpg", mime: "image/jpeg", size: blob.size, width: 1080, height: 1350, tags: [], ref, createdAt: nowISO() }; await Store.save("media", m); S.media.push(m); }, Array.from(fs.readFileSync(F("foto2.jpg"))));
  await page.evaluate(() => { location.hash = "#nueva"; }); await page.waitForTimeout(700); await page.click("#nv_fotos"); await page.waitForTimeout(600);
  await page.click("#rp_lib"); await page.waitForTimeout(800);
  await page.locator('.rep-libit input[value="vieja1"]').check(); await page.locator("#editorForm button[type=submit]").click(); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { const m = mediaById("vieja1"); return !!m.sha256 && m.w === 1080 && m.h === 1350 && repState().files.includes("vieja1"); }), "Foto antigua de la Biblioteca: al elegirla se registran su huella y medidas (antes no se verificaba su proporción)");
  ok(await page.evaluate(() => { const m = { id: "big", name: "grande.jpg", mime: "image/jpeg", w: 1080, h: 1350, sha256: "x", ref: { kind: "idb", key: "k", localOnly: true } }; S.media.push(m);
    const r = netBlockers({ originalMedia: ["big"], pubNetworks: ["instagram"] }, "instagram"); S.media.pop(); return r.some(x => /20 MB/.test(x)); }), "Una foto que quedó solo en un navegador (más de 20 MB) bloquea la programación con explicación");
  ok(errs.length === 0, "Biblioteca sin errores " + errs.join(" | "));
  await ctx.close();
}

/* ---------- C. Investigación e inteligencia de contenido (computadora y iPhone) ---------- */
for (const [name, opts] of [["Computadora", { viewport: { width: 1280, height: 900 } }], ["iPhone", iphone]]) {
  const ctx = await b.newContext(opts); const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto(BASE + "#hoy"); await page.waitForTimeout(1000);
  await page.evaluate(async () => {
    const p1 = { id: "shopify-1", title: "Globo Estrella 18\" Dorado", handle: "estrella-dorada", vendor: "Anagram", type: "Globo Metálico", tags: [], skus: [{ sku: "123" }], images: [], description: "" };
    const p2 = { id: "shopify-2", title: "Número 34\" Rosa Gold", handle: "numero-rosa", vendor: "Anagram", type: "Globo Metálico", tags: [], skus: [{ sku: "456" }], images: [], description: "" };
    for (const p of [p1, p2]) { S.catalog.push(p); await Store.save("catalog", p); }
    const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10) + "T18:00"; };
    const reels = [...Array(8)].map((_, i) => ({ id: "r" + i, url: "https://www.instagram.com/reel/R" + i + "/", date: day(i * 3), caption: i < 4 ? "¿Sabías que este globo flota días?" : "Llegaron nuevos modelos", kind: "reel",
      reach: i < 4 ? 2000 + i * 100 : 300, interactions: i < 4 ? 120 : 10, likes: 1, comments: 1, saves: i < 4 ? 30 : 1, shares: 2, views: 100, viewRate: i < 4 ? 60 : 30, skipRate: 40 }));
    const snap = { id: "ig-prueba", network: "instagram", account: "cuenta", source: "Metricool · prueba", fetchedAt: nowISO(), from: day(40), to: day(0), reels, posts: [], daily: [] };
    await saveDoc("metrics", snap);
    const comp = { id: "c1", handle: "competidor", name: "competidor", platform: "instagram", category: "distribuidores", url: "https://instagram.com/competidor", observations: [{ id: "o1", date: day(2).slice(0, 10), url: "https://www.instagram.com/p/X1/", format: "reel", hook: "POV: llegó tu pedido", metrics: "1,200 me gusta", metricsSource: "Vista pública" }],
      metricool: { fetchedAt: nowISO(), from: day(90), to: day(0), items: [...Array(6)].map((_, i) => ({ caption: i < 3 ? "¿Cuál prefieres para tu fiesta?" : "Nuevo modelo disponible", date: day(i), interactions: i < 3 ? 300 : 50, url: "https://www.instagram.com/p/C" + i + "/", kind: "Publicación" })), topPosts: [], topReels: [] } };
    const comp2 = { ...comp, id: "c2", handle: "otra", observations: [], metricool: { ...comp.metricool, items: comp.metricool.items.map(x => ({ ...x, url: x.url + "2" })) } };
    await saveDoc("competitors", comp); await saveDoc("competitors", comp2); });
  await page.evaluate(() => { location.hash = "#banco"; }); await page.waitForTimeout(900);
  ok(await page.locator("#hk_list .icard").count() === 21, `${name}: el banco tiene 21 estructuras de hooks`);
  await page.selectOption("#hk_p", "shopify-1"); await page.waitForTimeout(200);
  ok(/Globo Estrella 18" Dorado/.test(await page.locator('[data-hk="error"] [data-hkt]').innerText()), `${name}: las estructuras se llenan con un producto real del catálogo`);
  ok(/Comprobado/.test(await page.locator('[data-hk="pregunta"]').innerText()) && /Hipótesis/.test(await page.locator('[data-hk="pov"]').innerText()), `${name}: «Comprobado» solo donde tus Reels tienen datos; el resto es hipótesis`);
  await page.locator('[data-hksave="error"]').click(); await page.waitForTimeout(900);
  ok(await page.evaluate(() => S.ideabank.some(x => x.hookStructure === "error" && x.productId === "shopify-1" && x.status === "nueva")), `${name}: una estructura se guarda como idea «Nueva» con su producto`);
  for (let k = 0; k < 2; k++) { await page.fill('#q_form [name="q"]', "¿Cuántos globos necesito para un arco de 3 metros?"); await page.locator("#q_form button[type=submit]").click(); await page.waitForTimeout(900); }
  ok(await page.evaluate(() => { const q = S.ideabank.filter(x => x.question); return q.length === 2 && q.some(x => x.priority === "alta") && q.every(x => x.evidenceLevel === "comprobado"); }), `${name}: preguntas reales → ideas; si se repite, prioridad alta`);
  ok(/Preguntada 2 veces/.test(await page.locator("#q_box").innerText()), `${name}: se cuenta cuántas veces se hizo la misma pregunta`);
  await page.evaluate(() => { location.hash = "#diagnostico"; }); await page.waitForTimeout(1000);
  const vd = await page.locator("#vd_box").innerText();
  ok(/Repetir/.test(vd) && /Pregunta/.test(vd) && /Dejar de publicar/.test(vd), `${name}: qué repetir y qué dejar, calculado con datos de Metricool`);
  await page.evaluate(() => { location.hash = "#competencia"; }); await page.waitForTimeout(1000);
  const cp = await page.locator("#cp_pat").innerText();
  ok(/Pregunta/.test(cp) && /Comprobado/.test(cp) && /POV/.test(cp), `${name}: patrones de hooks de la competencia con nivel de evidencia`);
  ok(!/¿Cuál prefieres para tu fiesta\?/.test(cp), `${name}: los patrones no copian el texto de la competencia`);
  await page.locator('[data-cpidea="Pregunta"]').click(); await page.waitForTimeout(600);
  ok(await page.locator('#editorForm [name="hook"]').inputValue() === "" && await page.locator('#editorForm a[href*="instagram.com"]').count() >= 1, `${name}: «Idea para Balloon Store» abre una idea con referencias y el hook en blanco para escribirlo propio`);
  ok(errs.length === 0, `${name}: sin errores ` + errs.join(" | "));
  await ctx.close();
}
await b.close();
console.log(fails ? fails + " fallas" : "fase 2 OK"); process.exit(fails ? 1 : 0);
