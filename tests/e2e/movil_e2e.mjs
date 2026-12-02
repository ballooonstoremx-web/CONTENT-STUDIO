// Content HQ en el teléfono: barra inferior, Inicio, Reels con video y audio, Comparar una por una, agenda, Más,
// pegar enlace de inspiración, sin desplazamiento horizontal ni botones cortados en tamaños de iPhone. El escritorio no cambia.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");

const [BASE, FIX, SHOTS] = process.argv.slice(2);  // SHOTS (opcional): carpeta para capturas del iPhone 13
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const b64 = f => fs.readFileSync(path.join(FIX, f)).toString("base64");
const VIDS = { a: b64("a.webm"), b: b64("b.webm") };
const strip = d => { const { defaultBrowserType, ...rest } = d; return rest; };
const PHONES = [
  ["iPhone SE (1.ª gen) 320×568", strip(devices["iPhone SE"])],
  ["iPhone SE (3.ª gen) 375×667", { ...strip(devices["iPhone 13"]), viewport: { width: 375, height: 667 }, screen: { width: 375, height: 667 } }],
  ["iPhone 13 390×664", strip(devices["iPhone 13"])],
  ["iPhone 15 Pro Max 430×739", strip(devices["iPhone 15 Pro Max"])],
];
const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });

async function seed(page) {
  await page.evaluate(async VIDS => {
    const blob = async (b64, type) => (await fetch(`data:${type};base64,` + b64)).blob();
    const ra = await Store.putBlob(await blob(VIDS.a, "video/webm")), rb = await Store.putBlob(await blob(VIDS.b, "video/webm"));
    const c = document.createElement("canvas"); c.width = 540; c.height = 960; const x = c.getContext("2d"); x.fillStyle = "#EA4566"; x.fillRect(0, 0, 540, 960);
    const rc = await Store.putBlob(await new Promise(r => c.toBlob(r, "image/jpeg", .8)));
    const add = async m => { await Store.save("media", m); S.media.push(m); };
    await add({ id: "va", name: "version-a.webm", mime: "video/webm", ref: ra, tags: ["reel-final"], createdAt: nowISO() });
    await add({ id: "vb", name: "version-b.webm", mime: "video/webm", ref: rb, tags: ["reel-final"], createdAt: nowISO() });
    await add({ id: "cov", name: "portada.jpg", mime: "image/jpeg", ref: rc, tags: [], createdAt: nowISO() });
    const d = n => { const t = new Date(); t.setDate(t.getDate() + n); return ymdL(t); };
    const long = "Una pieza con un título bastante largo para revisar que no se corte en pantallas pequeñas de iPhone";
    await addItem(newItem({ id: "r1", type: "reel", status: "revision", title: "Reel navideño por aprobar", caption: "Copy IG", captionFb: "Copy FB", finalMediaId: "vb", coverMediaId: "cov", date: d(0), suggestedAt: d(0) + "T19:30" }));
    await addItem(newItem({ id: "r2", type: "reel", status: "revision", title: long, caption: "Copy IG 2", finalMediaId: "va", date: d(2) }));
    await addItem(newItem({ id: "c1", type: "carrusel", status: "borrador", title: "Carrusel borrador", date: d(1) }));
    await addItem(newItem({ id: "c2", type: "carrusel", status: "terminado", title: "Carrusel aprobado", date: d(3) }));
    await addItem(newItem({ id: "p1", type: "reel", status: "terminado", title: "Reel publicado", date: d(-1), publicacion: { instagram: { estado: "publicado", enlace: "https://www.instagram.com/reel/X/" }, publicadoEn: d(-1) + "T18:00" } }));
    await addItem(newItem({ id: "s1", type: "story", status: "idea", title: "Story sin fecha" }));
    await saveDoc("settings", { id: "cmp-m", kind: "comparativa", title: "Reel navideño", createdAt: nowISO(), recommendation: "La B engancha antes.",
      versions: [{ label: "Versión A", mediaId: "va", itemId: "r1", overlapPct: "0", overlapOk: true, duration: "4.0", scores: { retencion: 6, curiosidad: 7 } },
                 { label: "Versión B", mediaId: "vb", itemId: "r1", overlapPct: "0", overlapOk: true, duration: "4.0", recommended: true, scores: { retencion: 8, curiosidad: 8 } }] });
  }, VIDS);
}

// Elementos visibles que salen de la pantalla sin estar dentro de un contenedor con desplazamiento propio
const LAYOUT = () => {
  const W = document.documentElement.clientWidth, H = innerHeight;
  const bar = document.querySelector(".m-tabs"); const barTop = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().top : H;
  const scroller = e => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return true; } return false; };
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !e.closest("[hidden],details:not([open]) > :not(summary),dialog:not([open])"); };
  const out = [...document.querySelectorAll("main *")].filter(e => vis(e) && !scroller(e)).filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1; });
  const btns = [...document.querySelectorAll("main button, main a.btn, main select, main input:not([type=checkbox]):not([type=radio]):not([type=file]):not([hidden])")].filter(vis);
  const small = btns.filter(e => e.getBoundingClientRect().height < 40).map(e => (e.id || e.className || e.tagName) + ":" + Math.round(e.getBoundingClientRect().height));
  const cut = btns.filter(e => !scroller(e)).filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 || r.left < -1; }).map(e => e.textContent.trim().slice(0, 30));
  const pb = parseFloat(getComputedStyle(document.querySelector("main")).paddingBottom);
  return { scrollW: document.documentElement.scrollWidth, W, out: out.slice(0, 3).map(e => e.tagName + "." + e.className + " " + Math.round(e.getBoundingClientRect().right) + " en " + e.parentElement.tagName + "." + e.parentElement.className + "(" + getComputedStyle(e.parentElement).display + " " + getComputedStyle(e.parentElement).gridTemplateColumns.slice(0, 40) + ") «" + e.textContent.slice(0, 40) + "»"), outN: out.length, small, cut, barH: H - barTop, pb };
};

for (const [name, dev] of PHONES) {
  console.log("\n== " + name);
  const ctx = await b.newContext(dev);
  const page = await ctx.newPage();
  const shot = async n => { if (SHOTS && name.startsWith("iPhone 13")) await page.screenshot({ path: path.join(SHOTS, n + ".png") }); }; const errs = []; page.on("pageerror", e => errs.push(e.message));
  const dialogs = []; page.on("dialog", d => { dialogs.push(d.message()); d.dismiss(); });
  await page.goto(BASE); await page.waitForTimeout(900);
  await seed(page);
  await page.goto(BASE + "#hoy"); await page.goto(BASE); await page.waitForTimeout(1000);

  // 1. Inicio por defecto + barra inferior
  ok(await page.evaluate(() => location.hash === "" && /Hoy/.test(document.querySelector("main h1").textContent) && !!document.querySelector(".m-kpis")), "Abre en Inicio móvil");
  ok(await page.evaluate(() => getComputedStyle(document.querySelector("nav.rail")).display === "none" && [...document.querySelectorAll(".m-tabs a,.m-tabs button")].map(e => e.textContent.trim()).join("|") === "Inicio|Reels|Inspiración|Calendario|Más"), "Barra inferior: Inicio, Reels, Inspiración, Calendario y Más");
  const ini = await page.locator("main").innerText();
  ok(/Publicaciones de hoy[\s\S]*Reel navideño por aprobar/.test(ini) && /Pendientes de aprobación[\s\S]*Reel navideño por aprobar/.test(ini) && /Próximos horarios[\s\S]*Carrusel aprobado/.test(ini) && /19:30/.test(ini), "Inicio: hoy, pendientes de aprobación y próximos horarios");
  ok(await page.evaluate(() => document.querySelector('.m-tabs [data-t="inicio"]').classList.contains("on")), "La pestaña activa se marca");
  await shot("1-inicio");

  // 2. Todas las vistas: sin desplazamiento horizontal ni botones cortados
  const routes = await page.evaluate(() => Object.keys(VIEWS));
  const bad = [], smallIn = {};
  for (const r of routes) {
    await page.evaluate(r => { location.hash = "#" + r; }, r); await page.waitForTimeout(r === "ia" || r === "fabrica" ? 900 : 450);
    const L = await page.evaluate(LAYOUT);
    if (L.scrollW > L.W + 1 || L.outN || L.cut.length) bad.push(`${r}: ancho ${L.scrollW}/${L.W} fuera=${L.outN} ${L.out.join(", ")} cortados=${L.cut.join(", ")}`);
    if (L.small.length) smallIn[r] = L.small.length;
    if (L.pb < L.barH) bad.push(`${r}: la barra tapa el final (${L.pb} < ${L.barH})`);
  }
  ok(bad.length === 0, `${routes.length} vistas sin desplazamiento horizontal ni botones cortados ` + bad.join(" | "));
  const mobileViews = ["inicio", "reels", "verreel", "mcomparar", "calendario", "inspiracion", "publicar"];
  ok(mobileViews.every(v => !smallIn[v]), "Botones de al menos 40 px en las vistas móviles " + JSON.stringify(smallIn));

  // 3. Reels: video vertical completo, con audio, dentro de la pantalla
  await page.evaluate(() => { location.hash = "#reels"; }); await page.waitForTimeout(600);
  await shot("2-reels");
  ok(/Por revisar\s*2/.test(await page.locator(".m-seg").innerText()), "Reels: dos por revisar");
  await page.click('.m-rcard[data-mo="r1"]'); await page.waitForTimeout(1200);
  const v1 = await page.evaluate(() => { const v = document.querySelector("#mv"); const r = v.getBoundingClientRect(); const bar = document.querySelector(".m-tabs").getBoundingClientRect();
    return { rs: v.readyState, dur: v.duration, muted: v.muted, pi: v.playsInline, ctr: v.controls, poster: !!v.poster, top: r.top, bottom: r.bottom, left: r.left, right: r.right, W: innerWidth, barTop: bar.top, ratio: r.height / r.width }; });
  ok(v1.rs >= 1 && Math.abs(v1.dur - 4) < .3 && !v1.muted && v1.pi && v1.ctr && v1.poster, `Video completo cargado (${(+v1.dur).toFixed(1)} s), con sonido, controles, en línea y portada`);
  ok(v1.top >= 0 && v1.bottom <= v1.barTop + 1 && v1.left >= 0 && v1.right <= v1.W && v1.ratio > 1.7, `El video vertical cabe completo sobre la barra (${Math.round(v1.top)}–${Math.round(v1.bottom)}, barra en ${Math.round(v1.barTop)})`);
  await shot("3-video");
  await page.click("#mv_play"); await page.waitForTimeout(1500);
  const v2 = await page.evaluate(() => { const v = document.querySelector("#mv"); return { t: v.currentTime, paused: v.paused, audio: v.webkitAudioDecodedByteCount || 0 }; });
  ok(!v2.paused && v2.t > .5 && v2.audio > 0, `Reproduce con audio (${v2.t.toFixed(1)} s, ${v2.audio} bytes de audio)`);
  await page.evaluate(() => document.querySelector("#mv").pause());

  // 4. Aprobar y autorizar desde el teléfono con el sistema oficial
  await page.click("#mv_ok"); await page.waitForTimeout(700);
  let it = await page.evaluate(() => JSON.parse(JSON.stringify(item("r1"))));
  ok(it.approval && it.approval.source === "movil" && it.status === "terminado" && !it.publishRequest, "Aprobar esta versión: aprobación oficial con huella, sin publicar");
  ok(await page.evaluate(() => [...document.querySelectorAll("[data-net]")].map(c => c.dataset.net + ":" + c.checked).join() === "instagram:true,facebook:true,tiktok:false"), "Redes marcadas solo si tienen caption");
  await page.fill("#mv_at", "2030-01-05T10:00"); await page.click("#mv_sched"); await page.waitForTimeout(700);
  it = await page.evaluate(() => JSON.parse(JSON.stringify(item("r1"))));
  const pr = it.publishRequest || {};
  ok(pr.status === "pendiente" && pr.approvedBy === "owner" && pr.networks.join() === "instagram,facebook" && pr.mediaId === "vb" && pr.coverId === "cov" && pr.at === "2030-01-05T10:00" && pr.rev === it.approval.rev, "Autorizar programación guarda exactamente video, portada, redes, captions y fecha");
  await page.evaluate(() => document.querySelector("#mv_ap").scrollIntoView()); await shot("4-autorizado");
  ok(await page.evaluate(() => mState(item("r1")) === "pendiente" && /Autorizado/.test(document.querySelector("#mv_ap").textContent)), "Autorizada queda «Pendiente de envío» (no «Programado» hasta que Metricool confirme) y lo muestra");
  await page.click("#mv_cancel"); await page.waitForTimeout(600);
  ok(await page.evaluate(() => !item("r1").publishRequest && !item("r1").approval && item("r1").status === "revision"), "Cancelar la autorización la regresa a revisión");

  // 5. Comparar versiones una por una, sin perder el segundo
  await page.evaluate(() => { location.hash = "#comparar"; }); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => /Versión B ★/.test(document.querySelector(".m-seg button.on").textContent) && !!document.querySelector("#mc_v")), "Comparar: abre en la versión recomendada, con un reproductor grande");
  await page.evaluate(async () => { const v = document.querySelector("#mc_v"); if (v.readyState < 1) await new Promise(r => v.addEventListener("loadedmetadata", r, { once: true })); v.currentTime = 2.5; await v.play().catch(() => {}); });
  await page.waitForTimeout(300);
  await page.click('.m-seg [data-v="0"]'); await page.waitForTimeout(600);
  const cv = await page.evaluate(() => { const v = document.querySelector("#mc_v"); return { t: v.currentTime, on: document.querySelector(".m-seg button.on").textContent, paused: v.paused, src: !!v.src }; });
  ok(/Versión A/.test(cv.on) && cv.src && cv.t >= 2.3 && cv.t < 4 && !cv.paused, `Cambiar de versión sigue desde el mismo segundo (${cv.t.toFixed(1)} s)`);
  await shot("5-comparar");
  ok(await page.evaluate(() => document.querySelector("#mc_ok").disabled), "La versión que no es la actual no se puede aprobar");
  await page.click('.m-seg [data-v="1"]'); await page.waitForTimeout(900);
  await page.click("#mc_ok"); await page.waitForTimeout(600);
  ok(await page.evaluate(() => item("r1").approval && item("r1").approval.source === "comparar"), "Aprobar la versión actual desde Comparar usa el sistema oficial");
  await page.click("#mc_grid"); await page.waitForTimeout(900);
  ok(await page.locator("video[data-vid]").count() === 2 && await page.locator("#m_cmp1").count() === 1, "La cuadrícula de escritorio sigue disponible");
  await page.click("#m_cmp1"); await page.waitForTimeout(600);

  // 6. Calendario vertical con estados distinguibles
  await page.evaluate(() => { location.hash = "#calendario"; }); await page.waitForTimeout(900);
  await shot("6-calendario");
  const ag = await page.locator("main").innerText();
  ok(/Hoy · /.test(ag) && ["Borrador", "Aprobado", "Publicado"].every(s => ag.includes(s)) && !(await page.locator(".vcal").count()), "Agenda vertical con borradores, aprobados y publicados");
  ok(await page.evaluate(() => { const bc = s => getComputedStyle(document.querySelector(".m-row.m-st-" + s)).borderLeftColor; return new Set(["borrador", "aprobado", "publicado"].map(bc)).size === 3; }), "Cada estado tiene su color");
  ok(await page.evaluate(() => [...document.querySelectorAll(".m-legend span")].map(e => e.textContent).join() === "Borrador,Por aprobar,Aprobado,Pendiente de envío,Programado,Publicado,Error de envío"), "Leyenda: los 7 estados");
  await page.click('[data-f="publicado"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => [...document.querySelectorAll(".m-row")].every(r => r.classList.contains("m-st-publicado")) && document.querySelectorAll(".m-row").length === 1), "Filtrar solo publicados");
  await page.click('[data-f=""]'); await page.click("#ag_mes"); await page.waitForTimeout(800);
  ok(await page.locator("#cal_body").count() === 1 && await page.locator("[data-goal]").count() === 3 && await page.locator("#m_cal1").count() === 1, "La vista por mes (metas, cuadrícula de Instagram y cambio de fecha) sigue disponible");
  await page.click("#m_cal1"); await page.waitForTimeout(500);

  // 7. Más: todas las secciones de escritorio
  await page.click('.m-tabs [data-t="mas"]'); await page.waitForTimeout(400);
  await shot("7-mas");
  const more = await page.evaluate(() => ({ n: document.querySelectorAll("#m_more a").length, rail: document.querySelectorAll("nav.rail a").length, open: document.querySelector("#m_more").open }));
  ok(more.open && more.n === more.rail && more.n >= 30, `Más muestra las ${more.n} secciones del menú de escritorio`);
  await page.click('#m_more a[href="#fabrica"]'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => location.hash === "#fabrica" && !document.querySelector("#m_more").open && document.querySelector('.m-tabs [data-t="mas"]').classList.contains("on")), "Elegir una sección abre la vista y cierra Más");

  // 8. Inspiración: pegar un enlace
  await page.click('.m-tabs [data-t="insp"]'); await page.waitForTimeout(800);
  await page.click("#m_paste"); await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.querySelector("#editor").open && !!document.querySelector('#editorForm input[name=url]')), "«Pegar enlace de Instagram» abre el formulario (si el portapapeles no está disponible)");
  ok(await page.evaluate(() => { const r = document.querySelector("#editor").getBoundingClientRect(); return r.width >= innerWidth - 1 && r.left <= 1 && Math.abs(r.bottom - innerHeight) <= 2; }), "El formulario se abre como hoja inferior a todo lo ancho");
  await shot("8-inspiracion");
  await page.fill('#editorForm input[name=url]', "https://www.instagram.com/reel/ABC123/?igsh=xyz");
  await page.locator("#editorForm button", { hasText: "Guardar" }).last().click(); await page.waitForTimeout(800);
  ok(await page.evaluate(() => S.inspo.some(x => /instagram\.com\/reel\/ABC123/.test(x.url))), "La inspiración de Instagram se guarda");

  ok(errs.length === 0 && dialogs.length === 0, "Sin errores de página ni diálogos nativos " + errs.join(" | "));
  await ctx.close();
}

// 9. Escritorio sin cambios
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
await page.goto(BASE); await page.waitForTimeout(900);
ok(await page.evaluate(() => getComputedStyle(document.querySelector(".m-tabs")).display === "none" && getComputedStyle(document.querySelector("nav.rail")).display !== "none" && document.querySelectorAll("nav.rail a").length >= 30), "Escritorio: menú completo y sin barra inferior");
ok(await page.evaluate(() => !!document.querySelector("main .hello, main .kpis") || /Hoy|Buen/.test(document.querySelector("main").textContent)), "Escritorio: abre en Hoy como antes");
await page.evaluate(() => { location.hash = "#calendario"; }); await page.waitForTimeout(800);
ok(await page.locator(".vcal").count() === 1, "Escritorio: calendario mensual como antes");
ok(errs.length === 0, "Escritorio sin errores " + errs.join(" | "));
await b.close();
console.log(fails ? fails + " fallas" : "movil OK"); process.exit(fails ? 1 : 0);
