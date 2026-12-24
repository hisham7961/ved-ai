/* كلمة مرسومة داخل المشهد لا تُقرأ: مقصوصة عند حافة الإطار، أو فوقها شيء، أو تمرّ أسرع من العين.
   يُقاس حبرها على الإطار النهائي نفسه بهيئة العلامة: كم من الحرف داخل الشاشة، وكم منه ظاهر فعلاً.
   node motion/words.mjs plan.json [مشاهد مختارة 0,3]
   الخروج ١ حين لا تظهر الكلمة كاملة ثانية واحدة متّصلة في مشهدها. الباقي (سرعة، تباين، صغر) ملاحظة لا رفض:
   لافتة تُغطّى عمداً بعد أن قُرئت، أو عدّاد يجري، ليسا عيباً. العنوان وسطر الكلام يحرسهما reach.mjs. */
import './log.mjs';
import {temp} from './temp.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {painter, raster} from './fast.mjs';
const PAD = 240, K = .5, STEP = .2, HOLD = 1, IN = .985, SEEN = .88, SMALL = 34, SMALLWIDE = 40;     // العريض يُرى على الجوال أصغر: وحدته خُمس نقطة
const lin = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, lum = (r, g, b) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
export const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
const hex = (c) => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c || ''); if (!m) return null; const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join('') : m[1]; return lum(...[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))); };
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const turn = (d) => { const r = d * Math.PI / 180; return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]; };
const matrix = (s) => { let m = [1, 0, 0, 1, 0, 0]; for (const [, f, v] of (s || '').matchAll(/(\w+)\(([^)]*)\)/g)) { const n = v.trim().split(/[\s,]+/).map(Number);
  m = mul(m, f === 'translate' ? [1, 0, 0, 1, n[0], n[1] || 0] : f === 'scale' ? [n[0], 0, 0, n[1] ?? n[0], 0, 0] : f === 'rotate' ? (n.length > 2 ? mul(mul([1, 0, 0, 1, n[1], n[2]], turn(n[0])), [1, 0, 0, 1, -n[1], -n[2]]) : turn(n[0])) : f === 'matrix' ? n : f === 'skewX' ? [1, 0, Math.tan(n[0] * Math.PI / 180), 1, 0, 0] : f === 'skewY' ? [1, Math.tan(n[0] * Math.PI / 180), 0, 1, 0, 0] : [1, 0, 0, 1, 0, 0]); } return m; };
const attr = (a, k) => a.match(new RegExp(`(?:^|\\s)${k}="([^"]*)"`))?.[1];
/** نصوص الإطار بعتامتها ومقاسها على الشاشة، ونسخة فيها الحروف وحدها ولكل نصّ لون يعرّفه. */
export function texts(full) {
  const st = [{m: [1, 0, 0, 1, 0, 0], o: 1}], out = [], rx = /<(\/?)([a-zA-Z]+)((?:[^>"]|"[^"]*")*?)(\/?)>/g; let solo = '', skip = 0, q;
  while ((q = rx.exec(full))) { const [, close, name, a, self] = q, top = st.at(-1);
    if (/^(defs|clipPath|mask|symbol|pattern|linearGradient|radialGradient)$/.test(name)) { if (!self) skip += close ? -1 : 1; continue; } if (skip || name === 'svg') continue;
    if (name === 'g') { if (close) { st.pop(); solo += '</g>'; continue; } const tr = attr(a, 'transform'), g = `<g${tr ? ` transform="${tr}"` : ''}>`; if (self) { solo += g + '</g>'; continue; } st.push({m: mul(top.m, matrix(tr)), o: top.o * +(attr(a, 'opacity') ?? 1)}); solo += g; }
    if (name === 'text' && !close) { const end = full.indexOf('</text>', rx.lastIndex), body = full.slice(rx.lastIndex, end), m = mul(top.m, matrix(attr(a, 'transform'))), id = out.length + 1, line = +(attr(a, 'stroke-width') ?? 0);
      out.push({s: body.replace(/<[^>]*>|[\u202A-\u202E]/g, '').trim(), z: +attr(a, 'font-size') * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), o: top.o * +(attr(a, 'opacity') ?? 1) * +(attr(a, 'fill-opacity') ?? 1), fill: hex(attr(a, 'fill')), halo: line >= 3 ? hex(attr(a, 'stroke')) : null});
      solo += `<text${a.replace(/\s(?:fill|opacity|fill-opacity|stroke|stroke-width|stroke-linejoin|paint-order)="[^"]*"/g, '')} fill="#${[id & 255, id >> 8, 128].map((v) => v.toString(16).padStart(2, '0')).join('')}">${body}</text>`; rx.lastIndex = end + 7; } }
  return {out, solo}; }
/** حبر كل نصّ في لحظة: نسبته داخل الشاشة، ونسبة الظاهر منه، وتباينه مع ما تحته أو مع هالته. */
function measure({font, size: {w: W, h: H}}, full) {
  const {out, solo} = texts(full), Z = W * K, F = raster(full, font, Z), N = raster(full.replace(/<text[\s\S]*?<\/text>/g, ''), font, Z), side = (W + 2 * PAD) * K, f = F.pixels, n = N.pixels, w = F.width, h = F.height;
  const S = raster(`<svg xmlns="http://www.w3.org/2000/svg" width="${W + 2 * PAD}" height="${H + 2 * PAD}" viewBox="${-PAD} ${-PAD} ${W + 2 * PAD} ${H + 2 * PAD}">${solo}</svg>`, font, side), s = S.pixels, off = PAD * K, acc = out.map(() => ({ink: 0, inn: 0, vis: 0, back: []}));
  for (let y = 0; y < S.height; y++) for (let x = 0; x < S.width; x++) { const k = (y * S.width + x) * 4; if (s[k + 3] < 200) continue; const r = acc[s[k] + (s[k + 1] << 8) - 1]; if (!r) continue; r.ink++; const u = x - off, v = y - off; if (u < 0 || v < 0 || u >= w || v >= h) continue; r.inn++;
    const j = (v * w + u) * 4; if (Math.abs(f[j] - n[j]) + Math.abs(f[j + 1] - n[j + 1]) + Math.abs(f[j + 2] - n[j + 2]) > 18) { r.vis++; if (r.vis % 7 === 1) r.back.push(contrast(lum(f[j], f[j + 1], f[j + 2]), lum(n[j], n[j + 1], n[j + 2]))); } }
  return out.map((o, i) => { const r = acc[i], back = r.back.sort((a, b) => a - b); return {...o, inn: r.ink ? r.inn / r.ink : 0, vis: r.inn ? r.vis / r.inn : 0, ink: r.ink, c: o.halo !== null && o.fill !== null ? contrast(o.fill, o.halo) : back[back.length >> 1] ?? 21}; }); }
const good = (x) => x.ink > 0 && x.inn >= IN && x.vis >= SEEN;
/** [{i, name, s, why, stop}] لكل كلمة في رسمة لا تُقرأ كما يجب. */
export function words(kit, plan, only) {
  const end = plan.frames / plan.fps, found = [];
  plan.cues.forEach((c, i) => { if (only && !only.includes(String(i))) return;
    const z = (plan.cues[i + 1]?.start ?? end - (plan.sign || 0)) - .03, first = kit.mod.layers(plan, (c.start + z) / 2), name = first.name, own = new Map();
    for (let t = c.start + STEP; t < z; t += STEP) { const L = kit.mod.layers(plan, t), mine = new Map(), frame = new Map(); for (const x of texts(kit.svg(L.bare)).out) frame.set(x.s, (frame.get(x.s) || 0) + 1);
      for (const x of texts(kit.svg(L.full)).out) { if ((frame.get(x.s) || 0) > 0) { frame.set(x.s, frame.get(x.s) - 1); continue; } if (x.o >= .6 && x.s.length > 1 && x.z > 6 && !/^[\d٠-٩\s.,:٪%+×-]+$/.test(x.s)) mine.set(x.s, x); }
      for (const s of mine.keys()) { const w = own.get(s) || {runs: [], z: 0}; own.set(s, w); w.z = Math.max(w.z, mine.get(s).z); const r = w.runs.at(-1); if (r && t - r[1] < STEP * 1.5) r[1] = t; else w.runs.push([t, t]); } }
    if (!own.size) return;
    const cache = new Map(), look = (t) => { const k = t.toFixed(2); if (!cache.has(k)) cache.set(k, measure(kit, kit.svg(kit.mod.layers(plan, t).full))); return cache.get(k); };
    const best = (t, s) => look(t).filter((x) => x.s === s && x.o >= .6).sort((a, b) => good(b) - good(a) || b.vis * b.inn - a.vis * a.inn)[0];
    for (const [s, w] of own) { const [a, b] = w.runs.reduce((p, q) => q[1] - q[0] > p[1] - p[0] ? q : p), some = [.2, .55, .9].map((k) => a + (b - a) * k), seen = some.map((t) => best(t, s)).filter(Boolean), add = (why, stop = false) => found.push({i, name, s, why, stop});
      if (b - a + STEP < HOLD) { add(`تظهر ${(b - a + STEP).toFixed(1)} ث فقط`); continue; }
      if (seen.length && !seen.every(good)) { // هل تُقرأ كاملة ثانية متّصلة في أي موضع من حضورها؟
        let run = 0, most = 0, low = {inn: 1, vis: 1}; for (let t = a; t <= b + .01; t += .25) { const x = best(t, s); if (x && good(x)) { run += .25; most = Math.max(most, run); } else { run = 0; if (x && x.inn * x.vis < low.inn * low.vis) low = x; } }
        if (most < HOLD) { add(low.inn < IN ? `مقصوصة ${Math.round(100 - low.inn * 100)}٪ عند حافة الشاشة` : `مغطّاة ${Math.round(100 - low.vis * 100)}٪`, true); continue; } }
      const c2 = Math.max(...seen.map((x) => x.c)); if (seen.length && c2 < 3) add(`تباين ${c2.toFixed(1)} من ٣`); if (w.z < (plan.shape === 'wide' ? SMALLWIDE : SMALL)) add(`صغيرة ${Math.round(w.z)}`); } });
  return found; }
export const say = (l) => l.map((x) => `  المشهد ${x.i} ${x.name}: «${x.s}» ${x.why}`).join('\n');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [, , file, only] = process.argv; if (!file) throw new Error('Use: node motion/words.mjs plan.json [indexes]');
  const plan = JSON.parse(fs.readFileSync(file, 'utf8')), work = temp('words-'), kit = await painter(work, process.env.STUDIO_ENTRY || undefined, plan, K), l = words(kit, plan, only?.split(',')), stop = l.filter((x) => x.stop), note = l.filter((x) => !x.stop); fs.rmSync(work, {recursive: true, force: true});
  if (stop.length) console.log('تنبيه · كلمة في الرسمة لا تُقرأ كاملة ثانية واحدة:\n' + say(stop)); if (note.length) console.log('ملاحظة:\n' + say(note)); if (!l.length) console.log(`سليم · كلمات الرسمة في ${only ? only.split(',').length : plan.cues.length} مشهداً`); process.exit(stop.length ? 1 : 0); }
