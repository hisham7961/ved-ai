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
} finally { fs.rmSync(work, {recursive: true, force: true}); }
