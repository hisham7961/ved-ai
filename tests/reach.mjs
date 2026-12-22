/* فراغ السطرين بالحبر لا بالحروف، والأرضيات تُمدّ حين تُصغَّر الرسمة، والفحص يمسك رسمة تلامس العنوان.
   node tests/reach.mjs */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url';
const need = createRequire(new URL('../motion/package.json', import.meta.url)), esbuild = need('esbuild'), work = fs.mkdtempSync(path.join(os.tmpdir(), 'reach-'));
try {
  const root = new URL('../motion/src/family/', import.meta.url).pathname, entry = path.join(work, 'e.ts'), out = path.join(work, 'e.mjs');
  fs.writeFileSync(entry, `export {bleed} from ${JSON.stringify(root + 'skin.ts')};`);
  await esbuild.build({entryPoints: [entry], outfile: out, bundle: true, format: 'esm', platform: 'browser', logLevel: 'error', nodePaths: [new URL('../motion/node_modules', import.meta.url).pathname]});
  const {bleed} = await import(pathToFileURL(out).href), rect = (x, w) => `<rect x="${x}" y="1300" width="${w}" height="20" fill="#000"/>`, x = (s) => +s.match(/x="([-\d.]+)"/)[1], w = (s) => +s.match(/width="([-\d.]+)"/)[1];
  const wide = bleed(rect(-60, 1200)); assert.ok(x(wide) < -200 && x(wide) + w(wide) > 1300, 'أرضية بعرض الشاشة تُمدّ من الطرفين');
  assert.equal(bleed(rect(60, 960)), rect(60, 960), 'أرضية تنتهي داخل الشاشة تبقى كما رُسمت');
  const shelf = bleed(rect(700, 440)); assert.equal(x(shelf), 700); assert.ok(x(shelf) + w(shelf) > 1300, 'رفّ يخرج من اليمين يُمدّ يميناً وحده');
  const box = bleed(rect(960, 200)); assert.equal(box, rect(960, 200), 'غرض صغير على الطرف لا يُمدّ');
  const line = bleed('<path d="M-60 1300 H1140" stroke="#000"/>'); assert.ok(/M-\d{3,} 1300 H1[34]\d\d/.test(line), 'خطّ الأرض يُمدّ: ' + line);
  console.log('الأرضيات تُمدّ حيث يجب وحده');
  // كلمة توقيت لم تعد في السطر تُسمّى، والموجودة لا تُذكر
  const {lost} = await import('../motion/reach.mjs'), {painter} = await import('../motion/fast.mjs'), dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', pal = {vivid: '#1F5FD6', light: '#E6EEFB', ink: '#0A1F44', deep: '#0F2F6B', pop: '#F58220', on: '#FFFFFF'};
  const check = async (words) => { const dir = fs.mkdtempSync(path.join(work, 'k-')), plan = {fps: 60, frames: 300, lang: 'ar', palette: pal, logo: dot, logoOn: dot, brand: 'س', url: 'x', cues: [{start: 0, end: 4}], words: [words.map((w, i) => ({w, s: i * .4}))], phrases: [{t: words.join(' '), s: 0, e: 4}], captions: ['عنوان'], beats: [{art: 'teddyback', tone: 'vivid'}]}, kit = await painter(dir, undefined, plan, 1 / 3); kit.mod.layers(plan, 1); return lost(kit, plan); };
  assert.equal((await check(['الرف', 'تبشر', 'البنت'])).length, 0, 'الكلمة في السطر فلا تنبيه');
  const gone = await check(['الرف', 'كلمة', 'البنت']); assert.ok(gone.length === 1 && /teddyback.*تبشر/.test(gone[0]) && !/dad/.test(gone[0]), 'كلمة غائبة تُسمّى وحدها: ' + gone);
  console.log('كلمة التوقيت الغائبة تُسمّى قبل التصيير');
} finally { fs.rmSync(work, {recursive: true, force: true}); }
