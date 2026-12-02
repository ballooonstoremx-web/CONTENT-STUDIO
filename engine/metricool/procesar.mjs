// Procesador de programación en Metricool para Content HQ (lo ejecuta Claude Code, nunca solo).
// Usa EXACTAMENTE las funciones de la página construida (web/content-hq.html): huella de aprobación,
// archivos por red, copias aprobadas, textos por red, clave anti-duplicados y verificación.
// No llama a Metricool ni a Supabase: prepara y comprueba. Las llamadas las hace Claude con el conector
// de Metricool de la dueña y con subir_media.py (enlace temporal privado), siguiendo docs/METRICOOL-PROGRAMAR.md.
//
// Uso:
//   node procesar.mjs preparar  --datos DIR --archivos DIR --item ID
//   node procesar.mjs verificar --datos DIR --archivos DIR --item ID --urls urls.json --creadas creadas.json --lista lista.json
// DIR de datos: carpetas items/ y media/ con un JSON por documento (como las guarda ArtifactData con out_dir).
// DIR de archivos: los archivos del Artifact descargados, nombrados por su id de asset (con o sin extensión).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAGE = path.resolve(HERE, "../../web/content-hq.html");
const [mode, ...rest] = process.argv.slice(2);
const arg = k => { const i = rest.indexOf("--" + k); return i >= 0 ? rest[i + 1] : ""; };
const readDir = d => fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith(".json")).map(f => { const j = JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); return j.data || j; }) : [];
const fail = m => { console.error(m); process.exit(2); };

if (!["preparar", "verificar"].includes(mode)) fail("Modo: preparar | verificar");
const datos = arg("datos"), archivos = arg("archivos"), id = arg("item");
if (!datos || !archivos || !id) fail("Faltan --datos, --archivos o --item");
const items = readDir(path.join(datos, "items")), media = readDir(path.join(datos, "media"));
const files = Object.fromEntries(fs.readdirSync(archivos).map(f => [f.split(".")[0], path.join(archivos, f)]));

const b = await chromium.launch();
const ctx = await b.newContext();
await ctx.route("https://chq.local/content-hq.html", r => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fs.readFileSync(PAGE) }));
await ctx.route("https://chq.local/_blob/**", r => { const k = r.request().url().split("/_blob/")[1].slice(0, 32); const f = files[k];
  r.fulfill(f ? { status: 200, body: fs.readFileSync(f) } : { status: 404, body: "" }); });
await ctx.route(/^https?:\/\/(?!chq\.local)/, r => r.abort()); // sin red: nada sale del contenedor
const p = await ctx.newPage();
await p.goto("https://chq.local/content-hq.html#respaldo");
await p.waitForFunction(() => typeof S !== "undefined" && typeof metricoolPayloads === "function" && Store.mode, null, { timeout: 15000 });
await p.evaluate(({ items, media }) => { S.items = items.map(x => newItem(x)); S.media = media; }, { items, media });

let out;
if (mode === "preparar") {
  out = await p.evaluate(async id => {
    const it = item(id); if (!it) return { ok: false, motivo: "No existe la pieza " + id };
    const pr = it.publishRequest || null;
    const estado = pr ? pr.status : "sin autorización";
    if (!pr || pr.status !== "pendiente") return { ok: false, motivo: "La pieza no tiene una autorización pendiente de envío (estado: " + estado + ").", estado };
    const valida = publishRequestValid(it);
    const checks = (await metricoolPreflight(it)).filter(c => !/Envío a Metricool activado/.test(c.t));
    const sendKey = metricoolSendKey(it);
    const gemela = S.items.find(x => x.id !== it.id && x.publishRequest && x.publishRequest.sendKey === sendKey && ["enviando", "hecho"].includes(x.publishRequest.status));
    const porRed = {}; for (const n of pr.networks) { const now = effMediaFor(it, n).map(m => m.id).join(","); porRed[n] = now === (pr.files[n] || []).map(f => f.id).join(","); }
    const ms = [...new Map(pr.networks.flatMap(n => effMediaFor(it, n)).map(m => [m.id, m])).values()];
    const archivos = ms.map(m => ({ mediaId: m.id, assetId: m.ref && m.ref.kind === "asset" ? m.ref.id : "", sha256: m.sha256, mime: m.mime, nombre: m.name, ruta: mcPath(it, m) }));
    const payloads = metricoolPayloads(it, { brandId: "{{brandId}}", mediaUrls: Object.fromEntries(ms.map(m => [m.id, "{{url:" + m.id + "}}"])) })
      .map(x => ({ blogId: x.blogId, date: x.date, info: x.info, files: x.files }));
    const errores = [...(valida ? [] : ["La versión actual no es exactamente la autorizada."]), ...checks.filter(c => !c.ok).map(c => c.t),
      ...Object.entries(porRed).filter(([, v]) => !v).map(([n]) => "Los archivos de " + n + " no coinciden con lo autorizado."),
      ...(gemela ? ["Ya existe un envío idéntico: «" + gemela.title + "»."] : []), ...archivos.filter(a => !a.assetId).map(a => a.nombre + " no está en el almacén del Artifact.")];
    const t = new Date(pr.at); if (!(t > new Date(Date.now() + 10 * 60000))) errores.push("La fecha autorizada ya pasó o es en menos de 10 minutos.");
    return { ok: !errores.length, errores, checks, sendKey, at: pr.at, tz: pr.tz, redes: pr.networks, archivos, payloads,
      bloqueo: { publishRequest: { ...pr, status: "enviando", sendKey, sendStartedAt: nowISO(), error: "" } } };
  }, id);
} else {
  const urls = JSON.parse(fs.readFileSync(arg("urls"), "utf8")), creadas = JSON.parse(fs.readFileSync(arg("creadas"), "utf8")), lista = JSON.parse(fs.readFileSync(arg("lista"), "utf8"));
  out = await p.evaluate(({ id, urls, creadas, lista }) => {
    const it = item(id); if (!it || !it.publishRequest) return { ok: false, motivo: "Pieza o autorización no encontrada" };
    it.publishRequest = { ...it.publishRequest, status: "enviando" };
    const payloads = metricoolPayloads(it, { brandId: "x", mediaUrls: urls });
    const created = creadas.map((c, i) => { const pl = payloads[i]; return { id: c.id, uuid: c.uuid || "", plannerUrl: c.plannerUrl || "", existing: !!c.existing,
      networks: pl.info.providers.map(x => x.network), text: pl.info.text, n: pl.info.media.length, temp: pl.info.media }; });
    if (created.length !== payloads.length) return { ok: false, motivo: `Se esperaban ${payloads.length} publicaciones y llegaron ${created.length}` };
    const listArr = Array.isArray(lista) ? lista : (lista.data || []);
    const ok = metricoolVerify(created, listArr, String(it.publishRequest.at).slice(0, 16));
    it.log = []; mcFinish(it, created, ok, { simulado: false });
    return { ok, created, actualizar: { publishRequest: it.publishRequest, publicacion: it.publicacion }, registro: it.log[0] };
  }, { id, urls, creadas, lista });
}
await b.close();
console.log(JSON.stringify(out, null, 2));
process.exit(out.ok ? 0 : 1);
