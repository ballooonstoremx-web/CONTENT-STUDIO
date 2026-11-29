// Renderiza las propuestas A y B con el motor de capas de Content HQ (copia local; no se guarda nada en Content HQ).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const S0 = '/tmp/claude-0/-home-user/6c271afc-df4b-54d5-970c-c7ba47c776cb/scratchpad/';
const V = S0 + 'visual/', ASSET = S0 + 'flujo/asset', DATA = S0 + 'ajustes/despues/', BASE = process.argv[2];
const rd = col => fs.readdirSync(DATA + col).map(f => { const j = JSON.parse(fs.readFileSync(DATA + col + '/' + f)); return j.data || j; });
const P = JSON.parse(fs.readFileSync(V + 'propuestas3.json'));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext();
  await ctx.route('**/_blob/*', async r => { const id = r.request().url().split('/_blob/')[1]; const f = fs.readdirSync(ASSET).find(n => n.startsWith(id)); if (!f) return r.fulfill({ status: 404 }); await r.fulfill({ status: 200, contentType: f.endsWith('.png') ? 'image/png' : 'image/jpeg', body: fs.readFileSync(path.join(ASSET, f)) }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '#hoy'); await p.waitForTimeout(1200);
  await p.evaluate(async media => { for (const m of media) { if (!S.media.some(x => x.id === m.id)) S.media.push(m); } }, rd('media'));
  fs.mkdirSync(V + 'propuestas3', { recursive: true });
  for (const k of ['A', 'B', 'C']) for (let i = 0; i < 5; i++) {
    const url = await p.evaluate(async ({ d, i }) => { const c = document.createElement('canvas'); await renderDesign(c, d, i, { scale: 1 }); return c.toDataURL('image/png'); }, { d: P[k], i });
    fs.writeFileSync(V + `propuestas3/${k}_${i + 1}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  const fonts = await p.evaluate(() => ['Fraunces', 'Bebas Neue', 'Inter'].map(f => [f, document.fonts.check(`40px '${f}'`)]));
  console.log('fuentes:', JSON.stringify(fonts), 'errores:', errs);
  await b.close();
})();
