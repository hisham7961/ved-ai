/* أين ينتهي المقروء؟ يقيس أدنى نصّ أو شعار في لحظات من خطة العائلة، لا أدنى بكسل: زخرفة الأرضية
   يحقّ لها أن تصل إلى حافة الشاشة، والكلام والشعار لا يقعان تحت أزرار المنصّة.
   node motion/safe.mjs plan.json [الحد=1580] [لحظات=24]  ← سطر JSON، والخروج ١ عند خرق */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {painter, raster} from './fast.mjs';
const [, , planFile, limit = 1580, count = 24] = process.argv; if (!planFile) throw new Error('Use: node motion/safe.mjs plan.json [limit] [samples]');
const Z = 540, plan = JSON.parse(fs.readFileSync(planFile, 'utf8')), work = fs.mkdtempSync(path.join(os.tmpdir(), 'safe-')), {mod, svg, font} = await painter(work, undefined, plan, Z / 1080), end = plan.frames / plan.fps;
/** يترك النصوص والصور ويحذف الأشكال، ما عدا ما يقصّ به غيره */
const readable = (s) => { const kept = []; return s.replace(/<(clipPath|mask)\b[\s\S]*?<\/\1>/g, (m) => `\u0001${kept.push(m) - 1}\u0002`).replace(/<(?:path|rect|circle|ellipse|line|polygon|polyline)\b[^>]*?\/>/g, '').replace(/(<text\b[^>]*?) stroke="[^"]*"/g, '$1').replace(/\u0001(\d+)\u0002/g, (_, i) => kept[+i]); };
let low = {y: -1, at: 0}, high = {y: 1920, at: 0};
for (let i = 0; i < +count; i++) { const t = Math.min(end - .02, end * (i + .5) / +count), r = raster(svg(readable(mod.frame(plan, t))), font, Z), p = r.pixels, w = r.width, h = r.height, k = 1920 / h; let a = -1, b = -1;
  for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 90) n++; if (n > 2) { if (a < 0) a = y; b = y; } }
  if (b >= 0 && (b + 1) * k > low.y) low = {y: Math.round((b + 1) * k), at: +t.toFixed(2)}; if (a >= 0 && a * k < high.y) high = {y: Math.round(a * k), at: +t.toFixed(2)}; }
fs.rmSync(work, {recursive: true, force: true}); const ok = low.y <= +limit; console.log(JSON.stringify({lowest: low.y, at: low.at, highest: high.y, limit: +limit, samples: +count, ok})); process.exit(ok ? 0 : 1);
