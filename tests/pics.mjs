/* صورة المنتج تُعرض كما هي: مكانها ونسبتها وألوانها، ومفتاح مجهول يوقف الرسم، والتكبير المتدرّج لا يصنع صورة لكل إطار.
   node tests/pics.mjs */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {createRequire} from 'node:module'; import {fileURLToPath} from 'node:url';
import {painter, raster} from '../motion/fast.mjs';
const {createCanvas} = createRequire(new URL('../motion/package.json', import.meta.url))('@napi-rs/canvas');
// علبة طويلة: نصفها الأعلى أحمر والأسفل أزرق، وحولها شفاف
const c = createCanvas(400, 800), x = c.getContext('2d'); x.fillStyle = '#C81E1E'; x.fillRect(20, 20, 360, 380); x.fillStyle = '#1E46C8'; x.fillRect(20, 400, 360, 380);
const kit = fileURLToPath(new URL('../motion/src/family/kit.ts', import.meta.url)), work = fs.mkdtempSync(path.join(os.tmpdir(), 'pics-')), entry = path.join(work, 'e.ts');
fs.writeFileSync(entry, `import {picOf, R} from ${JSON.stringify(kit)}; export const fontsOf = () => []; export const box = (p, key, x, y, h, o) => R(0, 0, 1080, 1080, 0, '#FFFFFF') + picOf(p)(key, x, y, h, o);`);
try {
  const plan = {pics: {box: 'data:image/png;base64,' + c.toBuffer('image/png').toString('base64')}, picRatio: {box: .5}}, {mod, svg, font, pics} = await painter(work, entry, plan, 1);
  const px = (doc) => { const d = raster(doc, font, 1080).pixels; return (X, Y) => [...d.slice((Y * 1080 + X) * 4, (Y * 1080 + X) * 4 + 3)]; }, near = (a, b, what) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 6), `${what}: ${a} بدل ${b}`);
  const at = px(svg(mod.box(plan, 'box', 540, 900, 600), 1080, 1080));
  near(at(540, 400), [200, 30, 30], 'أعلى العلبة'); near(at(540, 800), [30, 70, 200], 'أسفلها'); near(at(540, 290), [255, 255, 255], 'فوقها أرضية'); near(at(540, 905), [255, 255, 255], 'قاعدتها عند ٩٠٠'); near(at(380, 600), [255, 255, 255], 'عرضها نصف ارتفاعها');
  const lying = px(svg(mod.box(plan, 'box', 540, 540, 600, {rot: 90, mid: true}), 1080, 1080)); near(lying(700, 540), [200, 30, 30], 'مائلة: رأسها إلى اليمين'); near(lying(380, 540), [30, 70, 200], 'وقاعدتها إلى اليسار');
  assert.throws(() => mod.box(plan, 'cap', 0, 0, 10), /familyPics/, 'مفتاح مجهول يوقف الرسم');
  for (let h = 300; h < 540; h += 2) svg(mod.box(plan, 'box', 540, 900, h), 1080, 1080);
  assert.ok(pics[0].at.size < 45, `تكبير ١٢٠ إطاراً صنع ${pics[0].at.size} مقاساً`); assert.ok(pics[0].most <= 1, 'لم تُكبَّر فوق مقاسها');
  console.log(`صورة المنتج في مكانها وبألوانها، و١٢٠ إطار تكبير بـ${pics[0].at.size} مقاساً`);
} finally { fs.rmSync(work, {recursive: true, force: true}); }
