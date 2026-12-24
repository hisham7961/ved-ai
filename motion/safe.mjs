/* أين ينتهي المقروء؟ يقيس أدنى نصّ أو شعار في لحظات من خطة العائلة، لا أدنى بكسل: زخرفة الأرضية
   يحقّ لها أن تصل إلى حافة الشاشة، والكلام والشعار لا يقعان تحت أزرار المنصّة.
   والإطار العريض بلا أزرار فوقه، فحدّه هامش صغير من كل جهة، وركن أسفل اليمين في أول مشهد فارغ: هناك مدة الفيديو في يوتيوب.
   node motion/safe.mjs plan.json [الحد=1580، وفي العريض 1040] [لحظات=24]  ← سطر JSON، والخروج ١ عند خرق */
import './log.mjs';
import {temp} from './temp.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {painter, raster, sizeOf} from './fast.mjs';
const [, , planFile, asked, count = 24] = process.argv; if (!planFile) throw new Error('Use: node motion/safe.mjs plan.json [limit] [samples]');
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8')), own = sizeOf(plan), wide = own.w > own.h, limit = asked || (wide ? 1040 : 1580), Z = own.w / 2, BADGE = [1684, 942], work = temp('safe-'), {mod, svg, font} = await painter(work, process.env.STUDIO_ENTRY || undefined, plan, Z / own.w), end = plan.frames / plan.fps;
/** يترك النصوص والصور ويحذف الأشكال، ما عدا ما يقصّ به غيره */
const readable = (s) => { const kept = []; return s.replace(/<(clipPath|mask)\b[\s\S]*?<\/\1>/g, (m) => `\u0001${kept.push(m) - 1}\u0002`).replace(/<(?:path|rect|circle|ellipse|line|polygon|polyline)\b[^>]*?\/>/g, '').replace(/(<text\b[^>]*?) stroke="[^"]*"/g, '$1').replace(/\u0001(\d+)\u0002/g, (_, i) => kept[+i]); };
let low = {y: -1, at: 0}, high = {y: own.h, at: 0}, edge = own.w, corner = true;
for (let i = 0; i < +count; i++) { const t = wide && !i ? .5 : Math.min(end - .02, end * (i + .5) / +count), r = raster(svg(readable(mod.frame(plan, t))), font, Z), p = r.pixels, w = r.width, h = r.height, k = own.h / h; let a = -1, b = -1;
  for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 90) { n++; if (wide) { edge = Math.min(edge, x * k, (w - 1 - x) * k); if (!i && x * k > BADGE[0] && y * k > BADGE[1]) corner = false; } } if (n > 2) { if (a < 0) a = y; b = y; } }
  if (b >= 0 && (b + 1) * k > low.y) low = {y: Math.round((b + 1) * k), at: +t.toFixed(2)}; if (a >= 0 && a * k < high.y) high = {y: Math.round(a * k), at: +t.toFixed(2)}; }
fs.rmSync(work, {recursive: true, force: true}); const ok = low.y <= +limit && corner; console.log(JSON.stringify({lowest: low.y, at: low.at, highest: high.y, limit: +limit, ...(wide ? {side: Math.round(edge), corner} : {}), samples: +count, ok})); process.exit(ok ? 0 : 1);
