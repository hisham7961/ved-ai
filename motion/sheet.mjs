/* ورقة معاينة بثوانٍ وبلا متصفّح: عدّة لحظات من كل مشهد من خطة العائلة نفسها.
   node motion/sheet.mjs plan.json out.png [لحظات لكل مشهد=4] [عرض الإطار=240] [أعمدة=8] [مشاهد مختارة 0,3]
   STUDIO_ENTRY=ملف.ts يستبدل مدخل الرسم، لمعاينة وحدة مشاهد لم تُربط بعد. */
import './log.mjs';
import {temp} from './temp.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {Resvg} from '@resvg/resvg-js'; import {createCanvas, loadImage} from '@napi-rs/canvas'; import {painter, sizeOf} from './fast.mjs';
const [, , planFile, out, per = 4, width = 240, cols = 8, only] = process.argv; if (!out) throw new Error('Use: node motion/sheet.mjs plan.json out.png [per] [width] [cols]');
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8')), work = temp('sheet-'), own = sizeOf(plan), {mod, svg, font} = await painter(work, process.env.STUDIO_ENTRY || undefined, plan, width / own.w), end = plan.frames / plan.fps;
const times = plan.cues.flatMap((c, i) => { if (only && !only.split(',').includes(String(i))) return []; const a = c.start, z = (plan.cues[i + 1]?.start ?? end) - .05; return Array.from({length: +per}, (_, k) => a + (z - a) * (k + .7) / (+per)); });
const w = +width, h = Math.round(w * own.h / own.w), g = 6, n = +cols, cv = createCanvas(n * (w + g) - g, Math.ceil(times.length / n) * (h + g) - g), x = cv.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, cv.width, cv.height);
for (const [k, t] of times.entries()) { const png = new Resvg(svg(mod.frame(plan, Math.min(t, end - .02))), {font, fitTo: {mode: 'width', value: w}}).render().asPng(); x.drawImage(await loadImage(png), (k % n) * (w + g), Math.floor(k / n) * (h + g)); }
fs.writeFileSync(out, cv.toBuffer('image/png')); fs.rmSync(work, {recursive: true, force: true}); console.log(out, times.length, 'لحظة');
