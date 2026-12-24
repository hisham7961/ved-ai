/* رمز QR مرسوم في فيلم أو صورة: هل يفتحه الجوال؟ يُقرأ من الإطار النهائي نفسه بقارئ حقيقي (jsQR)، لا من كود الرسم.
   ويُمسك الرمز الزينة: ثلاث زوايا تشبه الرمز ولا قارئ يقرأها. المشاهد سيجرّبه، ومنتجنا يصنع هذه الرموز.
   node motion/qr.mjs plan.json [مشاهد 0,3] | node motion/qr.mjs image.png …
   الخروج ١ حين يبقى شكل رمز ثانية فأكثر بحجم يُمسح ولا يُقرأ مرة واحدة في مشهده. */
import './log.mjs';
import {temp} from './temp.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
import {createCanvas, loadImage} from '@napi-rs/canvas'; import jsqr from 'jsqr'; import {painter, raster, sizeOf} from './fast.mjs';
const read = jsqr.default || jsqr, W = 1080, SMALL = 540, BIG = 1080, STEP = .5, HOLD = 1, ENOUGH = 2, TURN = .8;
/** أصغر عرض (على ١٠٨٠) يُمسح من شاشة جوال. */
export const TINY = 90;
/** مراكز تشبه زاوية الرمز: داكن وفاتح وداكن عريض وفاتح وداكن بنسبة 1:1:3:1:1، أفقياً وعمودياً. */
export function corners(px, w, h) {
  const dark = new Uint8Array(w * h); for (let i = 0; i < dark.length; i++) dark[i] = px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114 < 128 ? 1 : 0;
  const ok = (r) => { const m = (r[0] + r[1] + r[2] + r[3] + r[4]) / 7; return m >= 1 && [1, 1, 3, 1, 1].every((k, i) => Math.abs(r[i] - k * m) <= m * (k === 3 ? 1.1 : .62) + .5) ? m : 0; };
  const cross = (x, y) => { const at = (j) => j < 0 || j >= h ? 2 : dark[j * w + x]; if (at(y) !== 1) return null; const run = (j, d, v) => { let n = 0; while (at(j) === v) { n++; j += d; } return [n, j]; };
    const [u, a] = run(y, -1, 1), [u1, b] = run(a, -1, 0), [u2] = run(b, -1, 1), [v, c] = run(y + 1, 1, 1), [v1, e] = run(c, 1, 0), [v2] = run(e, 1, 1), m = ok([u2, u1, u + v, v1, v2]); return m ? {y: (a + 1 + c) / 2, m} : null; };
  const out = [];
  for (let y = 0; y < h; y += 2) { let runs = [], s = 0; const row = y * w;
    for (let x = 1; x <= w; x++) if (x === w || dark[row + x] !== dark[row + x - 1]) { runs.push([s, x - s, dark[row + s]]); s = x; }
    for (let i = 0; i + 4 < runs.length; i++) { if (!runs[i][2]) continue; const m = ok(runs.slice(i, i + 5).map((r) => r[1])); if (!m) continue; const x = runs[i + 2][0] + runs[i + 2][1] / 2, v = cross(Math.floor(x), y); if (!v || v.m > m * 1.5 || m > v.m * 1.5) continue;
      const old = out.find((o) => Math.hypot(o.x - x, o.y - v.y) < o.m * 2.5); if (old) { old.n++; continue; } out.push({x, y: v.y, m: (m + v.m) / 2, n: 1}); } }
  return out.filter((o) => o.n >= 2); }
/** ثلاث زوايا على شكل L بمقاس واحد: هذا رمز، لا عيون شخصية كرتونية. */
export function trio(c) { for (const a of c) for (const b of c) for (const d of c) { if (a === b || b === d || a === d) continue; const m = (a.m + b.m + d.m) / 3; if (Math.max(a.m, b.m, d.m) > m * 1.3) continue;
    const [bx, by, dx, dy] = [b.x - a.x, b.y - a.y, d.x - a.x, d.y - a.y], p = Math.hypot(bx, by), q = Math.hypot(dx, dy); if (Math.abs(p - q) > .15 * Math.max(p, q) || p < 9 * m || p > 60 * m) continue;
    if (Math.abs(bx * dx + by * dy) / (p * q) < .2) return {x: (b.x + d.x) / 2, y: (b.y + d.y) / 2, size: p + 7 * m}; } return null; }
export const decode = (px, w, h) => read(new Uint8ClampedArray(px.buffer, px.byteOffset, px.length), w, h)?.data || '';
/** قصّ مربّع حول الرمز بهامشه الأبيض: القارئ يقرأ ما حوله وحده فيصير أسرع خمس مرات. */
export function crop(px, w, h, {x, y, size}, k = 1) { const r = size * k * .85, [a, b, c, d] = [Math.max(0, x * k - r), Math.max(0, y * k - r), Math.min(w, x * k + r), Math.min(h, y * k + r)].map(Math.round), W = c - a, H = d - b, out = new Uint8ClampedArray(W * H * 4);
  for (let j = 0; j < H; j++) { const at = ((b + j) * w + a) * 4; out.set(px.subarray(at, at + W * 4), j * W * 4); } return [out, W, H]; }
/** إطار فيه عشرات المربّعات الصغيرة المتساوية: مرشّح لرمز. الباقي لا يُحوَّل بكسلات أصلاً، فيبقى الفحص رخيصاً على كل فيلم. */
export const likely = (svg) => { if ((svg.match(/h[\d.]+v[\d.]+h-[\d.]+z/g) || []).length >= 24) return true; const n = new Map(); for (const [, w, h] of svg.matchAll(/<rect [^>]*?width="([\d.]+)" height="([\d.]+)"/g)) if (w === h && +w < 60) n.set(w, (n.get(w) || 0) + 1); return Math.max(0, ...n.values()) >= 24; };
/** [{i, name, seen, held, urls}] لكل مشهد فيه رمز: كم ثانية يظهر شكله، وكم ثانية متّصلة يُقرأ، وإلى أين يفتح. */
export function codes(kit, plan, only) { const end = plan.frames / plan.fps, u = sizeOf(plan).w / W, out = [];   // u: العريض أعرض وحدةً، وعلى الجوال بالعرض نفسه
  plan.cues.forEach((c, i) => { if (only && !only.includes(String(i))) return; const z = (plan.cues[i + 1]?.start ?? end) - .03; let seen = 0, run = 0, held = 0, size = 0; const urls = new Set();
    for (let t = c.start + (i ? TURN : .1); t < z; t += STEP) {   // رمز المشهد السابق يبقى على الشاشة وقت الانتقال
      const svg = kit.svg(kit.mod.frame(plan, t)); if (!likely(svg)) { run = 0; continue; } const a = raster(svg, kit.font, SMALL * u), hit = trio(corners(a.pixels, a.width, a.height)); if (!hit) { run = 0; continue; }
      seen += STEP; size = Math.max(size, hit.size * 2 / u); const b = raster(svg, kit.font, BIG * u), url = decode(...crop(b.pixels, b.width, b.height, hit, BIG / SMALL)); if (!url) { run = 0; continue; } urls.add(url); run += STEP; held = Math.max(held, run); if (held >= ENOUGH) break; }
    if (seen) out.push({i, name: plan.beats[i].art, seen, held, size: Math.round(size), urls: [...urls]}); });
  return out; }
/** زينة يراها الناس بحجم يُمسح. الأصغر من TINY لا يفتحه جوال أصلاً، حقيقياً كان أو زينة: ملاحظة لا رفض. */
export const bad = (x) => x.seen >= HOLD && !x.urls.length && x.size >= TINY;
/** صورة جاهزة: لا شيء، أو {url, size} لرمز فيها بعرضه على ١٠٨٠. */
export async function picture(file) { const im = await loadImage(file), k = Math.min(1, 1600 / im.width), w = Math.round(im.width * k), h = Math.round(im.height * k), c = createCanvas(w, h), x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, hit = trio(corners(d, w, h)); return hit && {url: decode(...crop(d, w, h, hit)), size: Math.round(hit.size * W / w)}; }
export const say = (x) => `  المشهد ${x.i} ${x.name}: ` + (x.urls.length ? `يفتح ${x.urls.join('، ')} · ${x.held.toFixed(1)}${x.held >= ENOUGH ? '+' : ''} ث متّصلة` + (x.held < 1.5 ? ' (قصيرة على من يفتح الكاميرا)' : '') : `شكل رمز ${x.seen.toFixed(1)} ث بعرض ${x.size} ولا يُقرأ` + (x.size < TINY ? ' (أصغر من أن يُمسح)' : ''));
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [, , file, ...rest] = process.argv; if (!file) throw new Error('Use: node motion/qr.mjs plan.json [indexes] | image.png …');
  if (/\.json$/.test(file)) { const plan = JSON.parse(fs.readFileSync(file, 'utf8')), work = temp('qr-'); let l; try { l = codes(await painter(work, process.env.STUDIO_ENTRY || undefined, plan, 1), plan, rest[0]?.split(',')); } finally { fs.rmSync(work, {recursive: true, force: true}); }
    if (!l.length) console.log('سليم · لا رمز QR في الرسمات'); else { const stop = l.filter(bad); console.log((stop.length ? 'تنبيه · رمز مرسوم لا يفتحه الجوال (ارسمه بـ qr() من kit.ts برابطه الحقيقي):\n' : 'سليم · رموز الفيلم:\n') + l.map(say).join('\n')); process.exitCode = stop.length ? 1 : 0; } }
  else for (const f of [file, ...rest]) { const x = await picture(f); console.log(`${path.basename(f)} · ${x ? x.url ? 'يفتح ' + x.url : 'شكل رمز بعرض ' + x.size + ' ولا يُقرأ' : 'لا رمز'}`); if (x && !x.url && x.size >= TINY) process.exitCode = 1; } }
