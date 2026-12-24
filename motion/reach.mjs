/* هل تلامس الرسمة الكلام؟ يرسم كل لحظة مرتين، برسمتها وبدونها، ويعدّ ما تضعه الرسمة على حروف العنوان وسطر الكلام
   والرابط أو على حافتها. قياس على الإطار النهائي نفسه، فيصلح لكل هيئة علامة بلا أرقام خاصة بها.
   والهيئة العريضة أصغر على الجوال، فتُرفض فيها أيضاً رسمة أقرب من ٤٠ وحدة إلى حرف، وكلام أصغر ممّا يُقرأ.
   node motion/reach.mjs plan.json [لحظات لكل مشهد=4] [مشاهد مختارة 0,3]  ← سطر لكل مشهد مخالف، والخروج ١ عند خرق */
import './log.mjs';
import {temp} from './temp.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {painter, raster, sizeOf} from './fast.mjs'; import {texts} from './words.mjs';
const EDGE = 2, FEW = 14, CLOSE = 24;     // CLOSE بوحدات ١٠٨٠: الأفلام المعتمدة لا تنزل عن ٣٣
/** ثلاث وحدات لكل بكسل في الإطارين، والعنوان فوق SPLIT من الارتفاع والسطر تحته. gap في العريض حدّ يُرفض دونه لا ملاحظة.
    حدود القراءة تُقرأ من wide.ts نفسه، فلا يختلف الفاحص عن الرسّام. */
const PX = 3, sizes = () => { const m = /TITLE = (\d+), LINE = (\d+), LEAST = (\d+)/.exec(fs.readFileSync(new URL('./src/family/wide.ts', import.meta.url), 'utf8')); if (!m) throw new Error('حدود القراءة غير موجودة في wide.ts'); return {title: +m[1], line: +m[2], least: +m[3]}; };
const FRAME = (plan) => plan.shape === 'wide' ? {split: .6, gap: 40, ...sizes()} : {split: .45, gap: 0};
/** يترك النصوص ويحذف الأشكال والصور، ما عدا ما يقصّ به غيره */
export const letters = (s) => { const kept = []; return s.replace(/<(clipPath|mask)\b[\s\S]*?<\/\1>/g, (m) => `\u0001${kept.push(m) - 1}\u0002`).replace(/<(?:path|rect|circle|ellipse|line|polygon|polyline|image)\b[^>]*?\/>/g, '').replace(/(<text\b[^>]*?) stroke="[^"]*"/g, '$1').replace(/\u0001(\d+)\u0002/g, (_, k) => kept[+k]); };
/** بُعد كل بكسل عن أقرب حرف، بالبكسل. مروران كافيان: القياس للتنبيه لا للرسم */
function away(l, w, h) { const d = new Float32Array(w * h); for (let q = 0; q < d.length; q++) d[q] = l[q * 4 + 3] > 120 ? 0 : 999;
  for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const q = y * w + x; d[q] = Math.min(d[q], d[q - 1] + 1, d[q - w] + 1, d[q - w - 1] + 1.41, d[q - w + 1] + 1.41); }
  for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const q = y * w + x; d[q] = Math.min(d[q], d[q + 1] + 1, d[q + w] + 1, d[q + w + 1] + 1.41, d[q + w - 1] + 1.41); }
  return d; }
/** [{i, name, title, say, at}]: عدد البكسلات المتلامسة عند أسوأ لحظة، فوق النصف وتحته */
export function reach({mod, svg, font}, plan, per = 4, only) {
  const end = plan.frames / plan.fps, W = sizeOf(plan).w, Z = W / PX, lim = FRAME(plan), bad = Object.assign([], {near: []});     // near: فراغ أضيق من CLOSE بلا تلامس، للنظر لا للرفض
  plan.cues.forEach((c, i) => { if (only && !only.includes(String(i))) return; const z = (plan.cues[i + 1]?.start ?? end - (plan.sign || 0)) - .05; let worst = {n: 0}, gap = {title: 999, say: 999};
    for (let k = 0; k < per; k++) { const t = c.start + (z - c.start) * (k + .8) / per, s = mod.layers(plan, t), A = raster(svg(s.full), font, Z), B = raster(svg(s.bare), font, Z), L = raster(svg(letters(s.bare)), font, Z), a = A.pixels, b = B.pixels, l = L.pixels, w = A.width, h = A.height, d = away(l, w, h); let up = 0, low = 0;
      for (let y = EDGE; y < h - EDGE; y++) for (let x = EDGE; x < w - EDGE; x++) { const q = (y * w + x) * 4; if (Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]) < 60) continue;
        const side = y < h * lim.split ? 'title' : 'say', v0 = d[y * w + x] * W / w; if (v0 < gap[side]) gap[side] = v0;
        let hit = false; for (let v = -EDGE; v <= EDGE && !hit; v += EDGE) for (let u = -EDGE; u <= EDGE; u += EDGE) if (l[((y + v) * w + x + u) * 4 + 3] > 120) { hit = true; break; } if (hit) y < h * lim.split ? up++ : low++; }
      if (up + low > worst.n) worst = {n: up + low, title: up, say: low, at: t, name: s.name}; }
    if (worst.title > FEW || worst.say > FEW) bad.push({i, ...worst}); else if (Math.min(gap.title, gap.say) < lim.gap) bad.push({i, name: plan.beats[i].art, at: (c.start + z) / 2, gap: Math.min(gap.title, gap.say)}); else if (Math.min(gap.title, gap.say) < CLOSE) bad.near.push({i, name: plan.beats[i].art, ...gap}); });
  return bad; }
export const tight = (bad) => bad.near.map((x) => `  المشهد ${x.i} ${x.name}: ` + [x.title < CLOSE && `العنوان ${x.title.toFixed(0)}`, x.say < CLOSE && `سطر الكلام ${x.say.toFixed(0)}`].filter(Boolean).join(' · ')).join('\n');
/** رسمة تنتظر كلمة لم ينطقها سطرها: تتحرّك على توقيت احتياطي لا على الكلام. تنبيه لا رفض، فبعض الرسمات تُعاد في فيلم آخر عمداً. */
export const lost = ({mod}, plan) => [...(mod.MISS || [])].sort((a, b) => a[0] - b[0]).map(([i, w]) => `  المشهد ${i} ${plan.beats[i].art}: ${[...w].map((x) => `«${x}»`).join(' ')} ← ${plan.words[i].map((x) => x.w).join(' ')}`);
/** العريض وحده: مقاس الكلام كما يخرج على الشاشة. [{i, name, s, z, least}] لكل نصّ أصغر من حدّه. */
export function small({mod, svg}, plan) { const lim = FRAME(plan), found = []; if (!lim.least) return found; const flat = (s) => s.replace(/\s+/g, ' ');
  plan.cues.forEach((c, i) => { const z = (plan.cues[i + 1]?.start ?? plan.frames / plan.fps - (plan.sign || 0)) - .05, seen = new Map(); for (const t of [(c.start + z) / 2, ...plan.phrases.filter((p) => p.s >= c.start - .05 && p.s < z).map((p) => p.s + .3)])
      for (const x of texts(svg(mod.layers(plan, Math.min(z, t)).bare)).out) { const s = flat(x.s), least = plan.phrases.some((p) => flat(p.t).includes(s)) ? lim.line : flat(plan.captions[i]).includes(s) ? lim.title : lim.least; if (x.z < least - .5 && !seen.has(s)) { seen.set(s, 1); found.push({i, name: plan.beats[i].art, s, z: x.z, least}); } } }); return found; }
export const say = (bad) => bad.map((x) => x.gap !== undefined ? `  المشهد ${x.i} ${x.name}: بين الرسمة والكلام ${x.gap.toFixed(0)} وحدة فقط` : `  المشهد ${x.i} ${x.name} عند ${x.at.toFixed(1)} ث: ` + [x.title > FEW && `العنوان ${x.title}`, x.say > FEW && `سطر الكلام ${x.say}`].filter(Boolean).join(' · ')).join('\n');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [, , file, per = 4, only] = process.argv; if (!file) throw new Error('Use: node motion/reach.mjs plan.json [per] [indexes]');
  const plan = JSON.parse(fs.readFileSync(file, 'utf8')), work = temp('reach-'), kit = await painter(work, process.env.STUDIO_ENTRY || undefined, plan, 1 / PX), bad = reach(kit, plan, +per, only?.split(',')), tiny = small(kit, plan); fs.rmSync(work, {recursive: true, force: true});
  console.log(bad.length ? 'تنبيه · رسمة تلامس الكلام (بكسلات على عرض ٣٦٠):\n' + say(bad) : `سليم · ${plan.cues.length} مشهداً بلا تلامس`); if (bad.near.length) console.log(`تنبيه · فراغ أضيق من ${CLOSE} وحدة بين الرسمة والكلام:\n` + tight(bad)); const gone = lost(kit, plan); if (gone.length) console.log('تنبيه · كلمة توقيت ليست في السطر:\n' + gone.join('\n')); if (tiny.length) console.log('تنبيه · كلام أصغر ممّا يُقرأ على الجوال:\n' + tiny.map((x) => `  المشهد ${x.i} ${x.name}: «${x.s}» ${x.z.toFixed(0)} من ${x.least}`).join('\n')); process.exit(bad.length || tiny.length ? 1 : 0); }
