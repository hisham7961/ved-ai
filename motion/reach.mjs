/* هل تلامس الرسمة الكلام؟ يرسم كل لحظة مرتين، برسمتها وبدونها، ويعدّ ما تضعه الرسمة على حروف العنوان وسطر الكلام
   والرابط أو على حافتها. قياس على الإطار النهائي نفسه، فيصلح لكل هيئة علامة بلا أرقام خاصة بها.
   node motion/reach.mjs plan.json [لحظات لكل مشهد=4] [مشاهد مختارة 0,3]  ← سطر لكل مشهد مخالف، والخروج ١ عند خرق */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {pathToFileURL} from 'node:url'; import {painter, raster} from './fast.mjs';
const Z = 360, EDGE = 2, FEW = 14;
/** يترك النصوص ويحذف الأشكال والصور، ما عدا ما يقصّ به غيره */
export const letters = (s) => { const kept = []; return s.replace(/<(clipPath|mask)\b[\s\S]*?<\/\1>/g, (m) => `\u0001${kept.push(m) - 1}\u0002`).replace(/<(?:path|rect|circle|ellipse|line|polygon|polyline|image)\b[^>]*?\/>/g, '').replace(/(<text\b[^>]*?) stroke="[^"]*"/g, '$1').replace(/\u0001(\d+)\u0002/g, (_, k) => kept[+k]); };
/** [{i, name, title, say, at}]: عدد البكسلات المتلامسة عند أسوأ لحظة، فوق النصف وتحته */
export function reach({mod, svg, font}, plan, per = 4, only) {
  const end = plan.frames / plan.fps, bad = [];
  plan.cues.forEach((c, i) => { if (only && !only.includes(String(i))) return; const z = (plan.cues[i + 1]?.start ?? end - (plan.sign || 0)) - .05; let worst = {n: 0};
    for (let k = 0; k < per; k++) { const t = c.start + (z - c.start) * (k + .8) / per, s = mod.layers(plan, t), A = raster(svg(s.full), font, Z), B = raster(svg(s.bare), font, Z), L = raster(svg(letters(s.bare)), font, Z), a = A.pixels, b = B.pixels, l = L.pixels, w = A.width, h = A.height; let up = 0, low = 0;
      for (let y = EDGE; y < h - EDGE; y++) for (let x = EDGE; x < w - EDGE; x++) { const q = (y * w + x) * 4; if (Math.abs(a[q] - b[q]) + Math.abs(a[q + 1] - b[q + 1]) + Math.abs(a[q + 2] - b[q + 2]) < 60) continue;
        let hit = false; for (let v = -EDGE; v <= EDGE && !hit; v += EDGE) for (let u = -EDGE; u <= EDGE; u += EDGE) if (l[((y + v) * w + x + u) * 4 + 3] > 120) { hit = true; break; } if (hit) y < h * .45 ? up++ : low++; }
      if (up + low > worst.n) worst = {n: up + low, title: up, say: low, at: t, name: s.name}; }
    if (worst.title > FEW || worst.say > FEW) bad.push({i, ...worst}); });
  return bad; }
/** رسمة تنتظر كلمة لم ينطقها سطرها: تتحرّك على توقيت احتياطي لا على الكلام. تنبيه لا رفض، فبعض الرسمات تُعاد في فيلم آخر عمداً. */
export const lost = ({mod}, plan) => [...(mod.MISS || [])].sort((a, b) => a[0] - b[0]).map(([i, w]) => `  المشهد ${i} ${plan.beats[i].art}: ${[...w].map((x) => `«${x}»`).join(' ')} ← ${plan.words[i].map((x) => x.w).join(' ')}`);
export const say = (bad) => bad.map((x) => `  المشهد ${x.i} ${x.name} عند ${x.at.toFixed(1)} ث: ` + [x.title > FEW && `العنوان ${x.title}`, x.say > FEW && `سطر الكلام ${x.say}`].filter(Boolean).join(' · ')).join('\n');
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [, , file, per = 4, only] = process.argv; if (!file) throw new Error('Use: node motion/reach.mjs plan.json [per] [indexes]');
  const plan = JSON.parse(fs.readFileSync(file, 'utf8')), work = fs.mkdtempSync(path.join(os.tmpdir(), 'reach-')), kit = await painter(work, process.env.STUDIO_ENTRY || undefined, plan, Z / 1080), bad = reach(kit, plan, +per, only?.split(',')); fs.rmSync(work, {recursive: true, force: true});
  console.log(bad.length ? 'تنبيه · رسمة تلامس الكلام (بكسلات على عرض ٣٦٠):\n' + say(bad) : `سليم · ${plan.cues.length} مشهداً بلا تلامس`); const gone = lost(kit, plan); if (gone.length) console.log('تنبيه · كلمة توقيت ليست في السطر:\n' + gone.join('\n')); process.exit(bad.length ? 1 : 0); }
