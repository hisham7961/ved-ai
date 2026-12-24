/* غلاف يوتيوب 16:9 (٢٥٦٠×١٤٤٠) من خطة الفيلم نفسها: مشهد ولحظة وثلاث إلى خمس كلمات. يستدعيه film_kit.py --wide.
   node motion/thumb.mjs plan.json out.png المشهد الثانية "العنوان" [x,y,k]   ← x,y مركز الرسمة بإحداثيات المشهد، وk تكبيرها
   قواعد المالك (rules.json) تُقرأ من مشروع STUDIO_PROJECT، كما تُقرأ لبقية الصور. */
import './log.mjs';
import {temp} from './temp.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {painter, raster} from './fast.mjs'; import {texts} from './words.mjs'; import {broken} from './rules.mjs';
/** أصغر حرف يُقرأ حين يُعرض الغلاف بعرض ١٦٠ بكسل: ١٤ بكسل هناك. */
const LEAST = 168;
const [, , file, out, scene, sec, title, focus] = process.argv; if (!title) throw new Error('Use: node motion/thumb.mjs plan.json out.png scene seconds "title" [x,y,k]');
const owner = process.env.STUDIO_PROJECT && fileURLToPath(new URL(`../studio-state/${process.env.STUDIO_PROJECT}/rules.json`, import.meta.url)), law = owner && fs.existsSync(owner) ? broken(title, JSON.parse(fs.readFileSync(owner, 'utf8')).never) : null;
if (law) { console.log(`«${title}» · قاعدة المالك: ${law.why}`); process.exit(1); }
const plan = {...JSON.parse(fs.readFileSync(file, 'utf8')), shape: 'wide'}, work = temp('thumb-');
try { const kit = await painter(work, process.env.STUDIO_ENTRY || undefined, plan, 2560 / 1920), svg = kit.svg(kit.mod.thumb(plan, +scene, +sec, title, focus ? focus.split(',').map(Number) : undefined));
  const words = title.split(/\s+/), z = Math.min(...texts(svg).out.filter((x) => words.some((w) => x.s.split(/\s+/).includes(w))).map((x) => x.z)); fs.writeFileSync(out, raster(svg, kit.font, 2560).asPng());
  if (!(z >= LEAST)) { console.log(`العنوان طويل على غلاف يُرى بعرض ١٦٠ بكسل: حرفه ${Math.round(z)} والأدنى ${LEAST}. اختصره.`); process.exitCode = 1; } else console.log(`رُسم ${out} · حرف العنوان ${Math.round(z)}`);
} finally { fs.rmSync(work, {recursive: true, force: true}); }
