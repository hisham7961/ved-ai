/* الشعار يُصغَّر بترشيح: خطّ رفيع في ملف كبير يبقى متصلاً على الشاشة ولا يتقطّع (رصده المالك ٢٠٢٦-١٢-٢٢).
   node tests/sharp.mjs */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {createRequire} from 'node:module';
import {painter, raster} from '../motion/fast.mjs';
const {createCanvas} = createRequire(new URL('../motion/package.json', import.meta.url))('@napi-rs/canvas');
const c = createCanvas(720, 720), x = c.getContext('2d'); x.lineWidth = 4; x.beginPath(); x.arc(360, 360, 340, 0, 7); x.stroke();
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'sharp-')), entry = path.join(work, 'e.ts'), source = 'data:image/png;base64,' + c.toBuffer('image/png').toString('base64'), plan = {logo: source};
fs.writeFileSync(entry, "export const frame = () => ''; export const fontsOf = () => [];");
try {
  const {svg, font, pics} = await painter(work, entry, plan, 1), body = (z) => `<rect width="1080" height="1080" fill="#fff"/><g transform="translate(40 40) scale(.5)"><image href="${plan.logo}" x="0" y="0" width="${z}" height="${z}"/></g>`;
  // كتلة الخطّ على كل شعاع من المركز: ثابتة إن رُشِّح، وتهبط إلى قرب الصفر حيث يتقطّع
  const mass = (doc) => { const px = raster(doc, font, 1080).pixels, at = (X, Y) => 255 - px[(Y * 1080 + X) * 4], out = [];
    for (let a = 0; a < 360; a += 2) { let m = 0; for (let r = 53; r < 61; r += .25) { const X = 100 + r * Math.cos(a * Math.PI / 180) - .5, Y = 100 + r * Math.sin(a * Math.PI / 180) - .5, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j; m += (at(i, j) * (1 - u) * (1 - v) + at(i + 1, j) * u * (1 - v) + at(i, j + 1) * (1 - u) * v + at(i + 1, j + 1) * u * v) / 4; } out.push(m); }
    const mean = out.reduce((s, v) => s + v) / out.length; return Math.min(...out) / mean; };
  const raw = svg(body(240), 1080, 1080).replace(/href="[^"]*"/, `href="${source}"`), sharp = mass(svg(body(240), 1080, 1080)), broken = mass(raw);
  assert.ok(sharp > .75, `الخطّ يتقطّع: أضعف موضع ${sharp.toFixed(2)} من المتوسط`); assert.ok(broken < .5, 'الفحص نفسه لا يفرّق بين المرشَّح وغيره');
  assert.ok(pics[0].most < .2, 'المقاس يحسب مقياس المجموعة'); svg(body(3000), 1080, 1080); assert.ok(pics[0].most > 2, 'التكبير فوق المقاس يُسجَّل');
  console.log(`الشعار حادّ: أضعف موضع في الخطّ ${sharp.toFixed(2)} من المتوسط، وبلا ترشيح ${broken.toFixed(2)}`);
} finally { fs.rmSync(work, {recursive: true, force: true}); }
