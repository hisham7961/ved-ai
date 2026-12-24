/* لحظات بعينها من خطة فيلم، في صورة واحدة وبلا تصيير:
   node motion/see.mjs plan.json out.png s0+1.2,s3+2,end [عرض الإطار=360] [--module ملف:اسم]
   s3+2 ثانيتان من بداية المشهد ٣، والرقم وحده ثانية من بداية الفيلم، وend بطاقة الختام في ثلاث لحظات.
   و--module يعاين وحدة مشاهد لم تُربط بعد (لا يمسّ index.ts). */
import './log.mjs';
import {temp} from './temp.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
import {Resvg} from '@resvg/resvg-js'; import {createCanvas, loadImage} from '@napi-rs/canvas'; import {painter, sizeOf} from './fast.mjs';
const A = process.argv.slice(2), m = A.indexOf('--module'), unit = m < 0 ? '' : A.splice(m, 2)[1], [file, out, times, width = 360] = A;
if (!times) throw new Error('Use: node motion/see.mjs plan.json out.png s0+1.2,s3+2,end [width] [--module file:NAME]');
const plan = JSON.parse(fs.readFileSync(file, 'utf8')), work = temp('see-'), dir = fileURLToPath(new URL('./src/family/', import.meta.url)); process.on('exit', () => fs.rmSync(work, {recursive: true, force: true}));
let entry; if (unit) { const [f, name] = unit.split(':'); entry = path.join(work, 'entry.ts'); fs.writeFileSync(entry, `import * as I from '${dir}index.ts';\nimport {${name}} from '${dir}${f}.ts';\nObject.assign(I.ART, ${name});\nexport const frame = I.frame, fontsOf = I.fontsOf;\n`); }
const w = +width, own = sizeOf(plan), h = Math.round(w * own.h / own.w), g = 8, {mod, svg, font} = await painter(work, entry || process.env.STUDIO_ENTRY || undefined, plan, w / own.w), sign = plan.sign || 0, end = plan.frames / plan.fps;
const at = times.split(',').flatMap((x) => { if (x === 'end') return sign ? [end - sign + .25, end - sign + .5, end - .05] : [end - .05]; if (!x.startsWith('s')) return [+x]; const [i, s = 1.5] = x.slice(1).split('+'); if (!plan.cues[+i]) throw new Error(`لا مشهد ${i}، وآخرها ${plan.cues.length - 1}`); return [plan.cues[+i].start + +s]; });
const n = Math.min(at.length, Math.floor(1920 / (w + g)) || 1), cv = createCanvas(n * (w + g) - g, Math.ceil(at.length / n) * (h + g) - g), x = cv.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, cv.width, cv.height);
for (const [k, t] of at.entries()) x.drawImage(await loadImage(new Resvg(svg(mod.frame(plan, Math.min(t, end - .02))), {font, fitTo: {mode: 'width', value: w}}).render().asPng()), (k % n) * (w + g), Math.floor(k / n) * (h + g));
fs.writeFileSync(out, cv.toBuffer('image/png')); console.log(`${out} · ${at.length} لحظة · ${plan.cues.length} مشهداً في ${end.toFixed(1)} ث`);
