// Panel de crecimiento (+1,000 seguidores): cálculos con instantáneas simuladas de Metricool, 24/72 h, aviso de datos detenidos, computadora e iPhone.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const [BASE] = process.argv.slice(2);
let fails = 0; const ok = (c, m) => { console.log((c ? "OK    " : "FALLA ") + m); if (!c) fails++; };
const { defaultBrowserType, ...iphone } = devices["iPhone 13"];
const b = await chromium.launch();
for (const [name, opts] of [["Computadora", { viewport: { width: 1280, height: 900 } }], ["iPhone", iphone]]) {
  const ctx = await b.newContext(opts); const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(BASE + "#hoy"); await p.waitForTimeout(1000);
  await p.evaluate(async () => {
    const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymdL(d); };
    await saveDoc("settings", { id: "meta-seguidores", kind: "growthGoal", target: 1000, start: D(-5), end: D(10), plan: { reels: 3, posts: 1 } });
    const daily = [-7, -6, -5, -4, -3, -2, -1].map((n, i) => ({ date: D(n), followers: 4400 + i * 10, gained: 12, lost: 2, reach: 500 + i }));
    const reel = { id: "u1", url: "https://www.instagram.com/reel/X1/", date: D(-4) + "T10:00", caption: "Así se personaliza una estrella", kind: "reel", reach: 900, saves: 10, shares: 5, views: 1200, interactions: 30 };
    const post = { id: "u2", url: "https://www.instagram.com/p/X2/", date: D(-3) + "T12:00", caption: "3 ideas para tu posada", kind: "post", ptype: "FEED_CAROUSEL_ALBUM", reach: 300, saves: 8, shares: 1, views: 400, interactions: 12 };
    const snap = (n, r, extra) => ({ id: "ig-" + D(n), network: "instagram", account: "x", source: "Metricool · prueba", fetchedAt: new Date(Date.now() + n * 864e5).toISOString(), from: D(-90), to: D(n), daily, reels: [{ ...reel, reach: r }], posts: extra ? [{ ...post }] : [] });
    for (const s of [snap(-3, 400, false), snap(-1, 850, true), snap(0, 900, true)]) await saveDoc("metrics", s);
  });
  await p.evaluate(() => { location.hash = "#crecimiento"; }); await p.waitForTimeout(900);
  const m = await p.evaluate(() => { const x = growthModel(); return { base: x.base, net: x.net, need: x.need, reels: x.reels.length, posts: x.posts.length, planR: x.planReels, pace: x.pace7 }; });
  ok(m.base === 4410 && m.net === 50 && m.need === 950, `${name}: base = último dato antes del inicio (4410), netos +50, faltan 950 ${JSON.stringify(m)}`);
  ok(m.reels === 1 && m.posts === 1 && m.planR === 18, `${name}: publicados frente a previstos (1/18 Reels, 1 post)`);
  ok(Math.abs(m.pace - 10) < 0.01, `${name}: ritmo real de 7 días = +10 netos/día`);
  const r = await p.evaluate(() => { const c = growthModel().reels[0]; return [pieceAt(c, 24), pieceAt(c, 72)].map(x => x && x.reach); });
  ok(r[0] === 400 && r[1] === 850, `${name}: resultados a 24 h (400) y 72 h (850) con la primera actualización posterior`);
  ok(/Crecimiento/.test(await p.locator("main h1").innerText()) && await p.locator("main table").count() >= 2, `${name}: el panel muestra evolución diaria y resultados por pieza`);
  ok(!/no tiene datos de seguidores/.test(await p.locator("main").innerText()), `${name}: sin aviso cuando los datos están al día`);
  await p.evaluate(async () => { const s = S.metrics.find(x => x.id.startsWith("ig-")); S.metrics.forEach(x => { if (x.daily) x.daily = x.daily.slice(0, 3); }); route(); });
  await p.waitForTimeout(600);
  ok(/no tiene datos de seguidores desde/.test(await p.locator("main").innerText()), `${name}: avisa cuando Metricool dejó de traer seguidores`);
  await p.evaluate(() => { location.hash = name => 0; location.hash = "#" + (window.innerWidth <= 760 ? "inicio" : "hoy"); }); await p.waitForTimeout(800);
  ok(await p.locator("#gr_card").count() === 1, `${name}: tarjeta de la meta en ${name === "iPhone" ? "Inicio" : "Hoy"}`);
  ok(await p.locator('nav.rail a[data-r="crecimiento"]').count() === 1, `${name}: enlace «Crecimiento» en el menú (y en «Más» del iPhone)`);
  ok(errs.length === 0, `${name}: sin errores ` + errs.join(" | "));
  await ctx.close();
}
await b.close(); console.log(fails ? fails + " fallas" : "crecimiento OK"); process.exit(fails ? 1 : 0);
