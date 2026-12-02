// Guías visuales: C2 como estilo inicial, crear guía desde 2–4 inspiraciones, 2 propuestas, aprobar, aplicar a carrusel, portada de Reel y Stories,
// piezas incompletas, versiones, campañas con estilos distintos y modo de prueba. Datos sintéticos de prueba.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [BASE, FIX] = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const photo = fs.readFileSync(path.join(FIX, "photo.png")).toString("base64");
const ANALISIS = {
  referencias: [{ n: 1, observaciones: ["Fondo rojo sólido con titular grande"], suposiciones: ["Puede ser una promoción"] },
                { n: 2, observaciones: ["Producto centrado sobre blanco"], suposiciones: [] },
                { n: 3, observaciones: ["Tipografía serif en dos líneas"], suposiciones: [] }],
  rasgos: { composicion: "Producto grande al centro", tipografia: "Serif con cursiva", jerarquia: "Titular, producto, texto", colores: "Rojo y blanco", ritmo: "Portada fuerte, interiores claros" },
  propuestas: [
    { nombre: "Navidad editorial", idea: "Blanco y azul marino", tokens: { coverBg: "white", coverInk: "navy", coverAccent: "pink", coverLayout: "stack", displayFont: "Fraunces", interiorLayout: "editorial", interiorBg: "beige", closeBg: "navy", closeAccent: "yellow" } },
    { nombre: "Navidad comercial", idea: "Rosa fuerte con círculos", tokens: { coverBg: "pink", coverInk: "white", coverAccent: "yellow", coverLayout: "circles", displayFont: "Bebas Neue", interiorLayout: "bold", interiorBg: "green", closeBg: "navy", closeAccent: "pink", inventado: "x", accent: "#123456" } }]
};

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(r => {
  window.__prompts = [];
  const smp = { limits: async () => ({ images: true }), json: async (p, o) => { window.__prompts.push({ p: p.slice(0, 60), images: (o && o.images || []).length }); if (p.includes("director de arte")) return r; return {}; } };
  window.claude = { use: async n => (n === "sample" ? smp : null) };
}, ANALISIS);
const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
await page.goto(BASE + "#hoy"); await page.waitForTimeout(1000);

// Datos sintéticos: 4 fotos en la Biblioteca, 3 inspiraciones con captura, 4 productos y 2 campañas
await page.evaluate(async b64 => {
  const blob = await (await fetch("data:image/png;base64," + b64)).blob();
  for (const [id, name] of [["m-arbol", "esfera-roja.png"], ["m-estrella", "estrella-dorada.png"], ["m-latex", "latex-navideno.png"], ["m-extra", "extra.png"]]) {
    const ref = await Store.putBlob(blob); const m = { id, name, mime: "image/png", size: blob.size, width: 1080, height: 1350, tags: [], ref, createdAt: nowISO() }; await Store.save("media", m); S.media.push(m);
  }
  for (const [id, t] of [["i1", "Ref roja"], ["i2", "Ref blanca"], ["i3", "Ref serif"]]) { const thumbRef = await Store.putBlob(blob); await saveDoc("inspo", { id, title: t, creator: "@prueba", type: "carrusel", status: "adaptar", url: "https://example.com/" + id, thumbRef, createdAt: nowISO() }); }
  for (const [id, title] of [["p-esfera", "Globo Esfera Roja"], ["p-estrella", "Estrella 18\" Blanco y Dorado"], ["p-latex", "Látex Surtido Navideño Perla"], ["p-sinfoto", "Producto sin foto"]]) { const p = { id, title, handle: id, vendor: "Prueba", type: "Globo", tags: [], skus: [], images: [] }; await Store.save("catalog", p); S.catalog.push(p); }
  for (const [id, name] of [["camp-nav", "Navidad para decoradoras"], ["camp-cum", "Cumpleaños"]]) await saveDoc("campaigns", { id, name, occasion: "", start: "2026-12-01", end: "2026-12-24", tasks: [], createdAt: nowISO() });
}, photo);
const n0 = await page.evaluate(() => S.items.length);

// C2 como estilo inicial: 5 diapositivas, portada amarilla, cierre azul marino, textos del C2 aprobado
const c2 = await page.evaluate(() => { const d = guideCarousel(C2_TOKENS, C2_CONTENT); return { n: d.slides.length, w: d.w, h: d.h, cover: d.slides[0].bg, close: d.slides[4].bg, txt: d.slides.flatMap(s => s.layers.filter(l => l.type === "text").map(l => l.text)).join(" | "), imgs: d.slides.flatMap(s => s.layers.filter(l => l.type === "image")).map(l => l.fit) }; });
ok(c2.n === 5 && c2.w === 1080 && c2.h === 1350 && c2.cover === "#FFD400" && c2.close === "#122D50", "C2: plantilla de 5 diapositivas 1080×1350, portada amarilla y cierre azul marino");
ok(/3 IDEAS/.test(c2.txt) && /Encuéntralos en/.test(c2.txt) && /balloonstoreco\.com/.test(c2.txt) && !/paquete/i.test(c2.txt), "C2: textos de la versión aprobada, sin «paquetes»");
ok(c2.imgs.every(f => f === "contain"), "C2: todas las fotos en modo completo (sin recortar ni deformar)");

// 1. Elegir inspiraciones en la Biblioteca (2–4)
await page.goto(BASE + "#inspiracion"); await page.waitForTimeout(700);
await page.check("[data-gsel=i1]"); await page.waitForTimeout(300);
ok(await page.locator("#gsel_go").isDisabled(), "Con 1 inspiración no se puede crear la guía");
await page.check("[data-gsel=i2]"); await page.waitForTimeout(300); await page.check("[data-gsel=i3]"); await page.waitForTimeout(300);
ok(!(await page.locator("#gsel_go").isDisabled()) && /3/.test(await page.locator("#gsel_bar").innerText()), "Con 3 inspiraciones se activa «Crear guía visual»");
await page.click("#gsel_go"); await page.waitForTimeout(800);
ok(page.url().endsWith("#guias") && await page.locator("[data-like]").count() === 15, "Formulario: qué te gusta de cada una (5 aspectos × 3)");
await page.check('[data-like="i1:colores"]'); await page.check('[data-like="i2:composicion"]'); await page.check('[data-like="i3:tipografia"]');
await page.fill("[data-note=i1]", "me gusta el rojo");
await page.fill("input[name=gname]", "Navidad elegante");
await page.locator("details summary", { hasText: "Contenido de la muestra" }).click();
await page.fill("input[name=s_title]", "3 IDEAS"); await page.fill("input[name=s_subtitle]", "PARA DECORAR EN NAVIDAD");
for (const [k, p, m, l1] of [[0, "p-esfera", "m-arbol", "Empieza por"], [1, "p-estrella", "m-estrella", "Suma brillo"], [2, "p-sinfoto", "", "Cierra con"]]) {
  await page.selectOption(`select[name=s_p${k}]`, p); await page.selectOption(`select[name=s_m${k}]`, m); await page.fill(`input[name=s_l1${k}]`, l1);
}
await page.click("#gd_go"); await page.waitForTimeout(2500);
let g = await page.evaluate(() => S.settings.find(s => s.kind === "visualGuide" && s.name === "Navidad elegante"));
ok(g && g.status === "propuesta" && !g.approvedAt && !g.testApproval, "Guía creada como propuesta: nada aprobado automáticamente");
ok(await page.evaluate(() => window.__prompts.some(p => p.images === 3)), "Claude recibió las 3 capturas");
ok(g.likes.i1.includes("colores") && g.notes.i1 === "me gusta el rojo", "Se guardó qué te gusta de cada referencia");
ok(g.proposals.length === 2 && g.proposals[1].tokens.accent !== "#123456" && !("inventado" in g.proposals[1].tokens), "2 propuestas; colores fuera de la paleta de marca se descartan");
ok(await page.locator("[data-prev] canvas").count() === 6, "Las 2 propuestas se muestran con portada, interior y cierre");
ok(await page.locator("#gv_apply").count() === 0 && await page.locator("[data-gapprove]").count() === 2, "Sin aprobar no se puede aplicar");
ok(/Se ve:/.test(await page.locator("main").textContent()) && /Se supone:/.test(await page.locator("main").textContent()) && /Fondo rojo sólido/.test(await page.locator("main").textContent()), "El análisis separa lo que se ve de lo que se supone");

// 2. Aprobar (la dueña) y usar en la campaña de Navidad
await page.click('[data-gapprove="p2"]'); await page.waitForTimeout(800);
g = await page.evaluate(id => S.settings.find(s => s.id === id), g.id);
ok(g.status === "aprobada" && g.approvedAt && g.chosen === "p2" && g.versions.length === 1, "Dirección aprobada por la dueña (v1)");
await page.selectOption("#gv_camp", "camp-nav"); await page.waitForTimeout(600);
ok(await page.evaluate(id => S.campaigns.find(c => c.id === "camp-nav").visualGuideId === id, g.id), "La campaña de Navidad usa esta guía");
ok(await page.locator("#gv_cmp_a canvas").count() === 3, "Comparación: muestra de la guía junto a piezas anteriores");

// 3. Aplicar: carrusel, portada de Reel y Stories (nuevas, en borrador; una idea sin foto → incompletas)
await page.click("#gv_apply"); await page.waitForTimeout(600);
ok(await page.locator("#editorForm select[name=camp]").inputValue() === "camp-nav", "Aplicar: la campaña de la guía viene preseleccionada");
await page.click("#editorForm button[type=submit]"); await page.waitForTimeout(2000);
let nav = await page.evaluate(id => S.items.filter(i => i.guideId === id).map(i => ({ id: i.id, type: i.type, st: i.status, pub: i.pubStatus, camp: i.campaignId, w: i.design.w, h: i.design.h, n: i.design.slides.length, pend: i.pending.length, shots: (i.shots || []).length, cover: i.design.slides[0].bg })), g.id);
ok(nav.map(i => i.type).sort().join() === "carrusel,reel,story", "Se crearon carrusel, portada de Reel y Stories");
ok(nav.every(i => i.st === "borrador" && i.pub === "pendiente" && i.camp === "camp-nav"), "Todas en borrador, pendientes de aprobación y en la campaña de Navidad");
const car = nav.find(i => i.type === "carrusel"), reel = nav.find(i => i.type === "reel"), st = nav.find(i => i.type === "story");
ok(car.w === 1080 && car.h === 1350 && car.n === 5 && reel.w === 1080 && reel.h === 1920 && st.h === 1920 && st.n === 3, "Formatos: carrusel 1080×1350 (5), portada 1080×1920, Stories 1080×1920 (3)");
ok(nav.every(i => i.pend === 1) && reel.shots === 2, "Idea sin foto real → las piezas quedan incompletas; el Reel usa solo las fotos reales");
ok(car.cover === "#EA4566", "La portada usa el estilo aprobado de Navidad (rosa)");
ok(await page.evaluate(n0 => S.items.length, n0) === n0 + 3, "No se reemplazó ninguna pieza: solo se agregaron 3");
ok(/Incompleta · falta material/.test(await page.locator("main").innerText()) && await page.locator("#f_ok").isDisabled(), "Ficha: «Incompleta» y no se puede aprobar");
await page.click("#f_design"); await page.waitForTimeout(1200);
ok(page.url().endsWith("#disenar") && await page.locator("main").innerText().then(t => /1080 × 1350/.test(t)), "El carrusel se edita en el editor por capas");
await page.evaluate(id => { S.fichaId = id; location.hash = "#ficha"; }, reel.id); await page.waitForTimeout(1000);
ok(await page.locator("#f_design", { hasText: "Editar portada" }).count() === 1, "Ficha del Reel: botón «Editar portada»");
await page.click("#f_design"); await page.waitForTimeout(1200);
ok(/1080 × 1920/.test(await page.locator("main").innerText()), "La portada del Reel se edita en el editor por capas (1080×1920)");

// 4. C2 en otra campaña: estilos distintos por campaña
await page.goto(BASE + "#hoy"); await page.evaluate(() => { S.guideId = "guide-c2"; S.guideDraft = null; }); await page.goto(BASE + "#guias"); await page.waitForTimeout(1000);
await page.click("#gv_apply"); await page.waitForTimeout(600);
await page.selectOption("#editorForm select[name=camp]", "camp-cum");
for (const [k, p, m] of [[0, "p-esfera", "m-arbol"], [1, "p-estrella", "m-estrella"], [2, "p-latex", "m-latex"]]) { await page.selectOption(`#editorForm select[name=c_p${k}]`, p); await page.selectOption(`#editorForm select[name=c_m${k}]`, m); }
await page.uncheck("#editorForm input[name=f_story]");
await page.click("#editorForm button[type=submit]"); await page.waitForTimeout(2000);
const cum = await page.evaluate(() => S.items.filter(i => i.guideId === "guide-c2").map(i => ({ type: i.type, cover: i.design.slides[0].bg, pend: i.pending.length, camp: i.campaignId })));
ok(cum.length === 2 && cum.every(i => i.cover === "#FFD400" && i.pend === 0 && i.camp === "camp-cum"), "C2 aplicada a Cumpleaños: portada amarilla, completas (todas con foto)");
ok(car.cover !== cum[0].cover, "Las dos campañas tienen estilos distintos");

// 5. Versiones: ajustar estilo no cambia piezas ya creadas
await page.evaluate(id => { S.guideId = id; }, g.id); await page.goto(BASE + "#hoy"); await page.goto(BASE + "#guias"); await page.waitForTimeout(900);
await page.click("#gv_edit"); await page.waitForTimeout(500);
await page.selectOption("#editorForm select[name=coverBg]", "blue"); await page.fill("#editorForm input[name=note]", "portada azul");
await page.click("#editorForm button[type=submit]"); await page.waitForTimeout(800);
g = await page.evaluate(id => S.settings.find(s => s.id === id), g.id);
ok(g.versions.length === 2 && g.versions[0].tokens.coverBg === "pink" && g.tokens.coverBg === "blue", "Ajuste guardado como v2; la v1 se conserva");
ok(await page.evaluate(id => S.items.find(i => i.id === id).design.slides[0].bg, car.id) === "#EA4566", "Las piezas ya creadas no cambian al ajustar la guía");
await page.locator("details summary", { hasText: "Versiones" }).click(); await page.click('[data-gres="1"]'); await page.waitForTimeout(700);
g = await page.evaluate(id => S.settings.find(s => s.id === id), g.id);
ok(g.versions.length === 3 && g.tokens.coverBg === "pink", "Restaurar la v1 crea una v3 (sin borrar versiones)");

// 6. Modo de prueba: aprobación técnica separada
const tg = await page.evaluate(async () => (await guideAnalyze({ name: "Guía de prueba", campaignId: "", likes: { i1: [], i2: [] }, notes: {}, sample: { ...C2_CONTENT, ideas: [{ ...C2_CONTENT.ideas[0], productId: "p-esfera", mediaId: "m-arbol" }] }, inspoIds: ["i1", "i2"] })).id);
await page.goto(BASE + "?prueba=1#hoy"); await page.waitForTimeout(800); await page.evaluate(id => { S.guideId = id; }, tg); await page.goto(BASE + "?prueba=1#guias"); await page.waitForTimeout(1000);
await page.click('[data-gapprove="p1"]'); await page.waitForTimeout(800);
const t = await page.evaluate(id => S.settings.find(s => s.id === id), tg);
ok(t.status === "aprobada" && t.testApproval && !t.approvedAt, "Modo de prueba: aprobación técnica, no de la dueña");

// 7. Persistencia
await page.goto(BASE + "#guias"); await page.reload(); await page.waitForTimeout(1500);
ok(await page.evaluate(() => S.settings.filter(s => s.kind === "visualGuide").length === 2 && S.items.filter(i => i.guideId).length === 5), "Al recargar siguen las guías y las piezas");
ok(await page.locator("[data-gopen]").count() === 3, "Lista: C2 (estilo inicial) + 2 guías");
ok(errs.length === 0, "Sin errores de página " + errs.join(" | "));
await b.close();
console.log(fails ? fails + " fallas" : "guías OK"); process.exit(fails ? 1 : 0);
