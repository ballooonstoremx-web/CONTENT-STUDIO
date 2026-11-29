// Renderiza C2 con el motor de capas de Content HQ y revisa márgenes, zonas seguras, tamaños y superposiciones con los productos.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const S0 = '/tmp/claude-0/-home-user/6c271afc-df4b-54d5-970c-c7ba47c776cb/scratchpad/';
const V = S0 + 'visual/', ASSET = S0 + 'flujo/asset', DATA = S0 + 'ajustes/despues/', BASE = process.argv[2];
const rd = col => fs.readdirSync(DATA + col).map(f => { const j = JSON.parse(fs.readFileSync(DATA + col + '/' + f)); return j.data || j; });
const D = JSON.parse(fs.readFileSync(V + 'c2.json'));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext();
  await ctx.route('**/_blob/*', async r => { const id = r.request().url().split('/_blob/')[1]; const f = fs.readdirSync(ASSET).find(n => n.startsWith(id)); if (!f) return r.fulfill({ status: 404 }); await r.fulfill({ status: 200, contentType: f.endsWith('.png') ? 'image/png' : 'image/jpeg', body: fs.readFileSync(path.join(ASSET, f)) }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '#hoy'); await p.waitForTimeout(1200);
  await p.evaluate(media => { for (const m of media) if (!S.media.some(x => x.id === m.id)) S.media.push(m); }, rd('media'));
  fs.mkdirSync(V + 'c2', { recursive: true });
  let fails = 0; const ok = (c, m) => { console.log((c ? 'OK    ' : 'FALLA ') + m); if (!c) fails++; };
  for (let i = 0; i < D.slides.length; i++) {
    const r = await p.evaluate(async ({ d, i }) => {
      const c = document.createElement('canvas'); const bounds = await renderDesign(c, d, i, { scale: 1 });
      // ¿qué se ve de cada foto? Proporción dibujada = proporción original recortada (contain, sin deformar)
      const imgs = []; for (const L of d.slides[i].layers) if (L.type === 'image') { const m = mediaById(L.mediaId); const im = await loadMediaImage(m); const t = trimWhite(im); const sc = Math.min(L.w / t.width, L.h / t.height); imgs.push({ id: L.id, ratioSrc: t.width / t.height, ratioDrawn: (t.width * sc) / (t.height * sc), drawn: { x: L.x + (L.w - t.width * sc) / 2, y: L.y + (L.h - t.height * sc) / 2, w: t.width * sc, h: t.height * sc } }); }
      return { url: c.toDataURL('image/png'), bounds, imgs };
    }, { d: D, i });
    fs.writeFileSync(V + `c2/C2_${i + 1}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
    const Ls = D.slides[i].layers;
    const texts = Ls.map((L, k) => ({ L, b: r.bounds[k] })).filter(o => o.L.type === 'text' && o.b);
    const ov = (a, c) => a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h;
    const hits = texts.filter(t => r.imgs.some(im => ov({ x: t.b.x - 24, y: t.b.y - 16, w: t.b.w + 48, h: t.b.h + 32 }, im.drawn)));
    ok(hits.length === 0, `Diapositiva ${i + 1}: ningún texto ni etiqueta toca un producto` + (hits.length ? ' → ' + hits.map(h => h.L.text).join(' | ') : ''));
    ok(r.imgs.every(im => Math.abs(im.ratioSrc - im.ratioDrawn) < 1e-6), `Diapositiva ${i + 1}: fotos con su proporción original (${r.imgs.length})`);
    const out = texts.filter(t => t.b.x < 60 || t.b.x + t.b.w > 1020 || t.b.y < 60 || t.b.y + t.b.h > 1310);
    ok(out.length === 0, `Diapositiva ${i + 1}: textos dentro de márgenes de 60 px` + (out.length ? ' → ' + out.map(o => o.L.text + JSON.stringify(o.b)).join(' | ') : ''));
    const min = Math.min(...texts.map(t => t.L.size));
    ok(min >= 30, `Diapositiva ${i + 1}: texto más pequeño ${min} px ≈ ${(min * 390 / 1080).toFixed(1)} pt en un teléfono de 390 pt`);
    const tt = texts.map(t => t.b).sort((a, c) => a.y - c.y); let col = [];
    for (let a = 0; a < texts.length; a++) for (let c = a + 1; c < texts.length; c++) if (ov(texts[a].b, texts[c].b) && !(texts[a].L.bgColor || texts[c].L.bgColor)) col.push(texts[a].L.text + ' / ' + texts[c].L.text);
    ok(col.length === 0, `Diapositiva ${i + 1}: textos sin encimarse` + (col.length ? ' → ' + col.join(' | ') : ''));
  }
  console.log('errores de página:', errs.length ? errs : 'ninguno');
  await b.close(); process.exit(fails ? 1 : 0);
})();
