/* عائلة لنوميا. يصيّر فيديو صامتاً، أو ورقة معاينة سريعة بلا Remotion.
   node motion/family.mjs plan.json out.mp4
   node motion/family.mjs plan.json sheet.png --at 0.5,2,4 [--cols 6]   */
import './log.mjs';
import {temp} from './temp.mjs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import {rmSync} from 'node:fs';
import os from 'node:os';
const here = fileURLToPath(new URL('.', import.meta.url));
const [planFile, out, ...rest] = process.argv.slice(2);
if (!planFile || !out) throw new Error('Use: node motion/family.mjs plan.json out.mp4 | sheet.png --at 1,2');
const plan = JSON.parse(await fs.readFile(planFile, 'utf8'));
const opt = (k, d) => rest.includes(k) ? rest[rest.indexOf(k) + 1] : d;
const faces = ['arabic', 'latin'].flatMap((s) => [500, 700].map((w) => [s, w, path.join(here, `node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-${s}-${w}-normal.woff2`)]));
const work = temp('family-');
process.on('exit', () => rmSync(work, {recursive: true, force: true})); // المجلد المؤقت لا يبقى بعد العمل، وقد تراكم منه ٣٩٠
if (rest.includes('--at')) {
  const {build} = await import('esbuild'); const {createRequire} = await import('node:module');
  const {chromium} = createRequire(import.meta.url)('playwright');
  await build({entryPoints: [path.join(here, 'src/family', process.env.FAMILY_ENTRY || 'index.ts')], bundle: true, format: 'iife', globalName: 'Fam', platform: 'browser', outfile: path.join(work, 'f.js')});
  const css = (await Promise.all(faces.map(async ([s, w, f]) => `@font-face{font-family:Plex;font-weight:${w};src:url(data:font/woff2;base64,${(await fs.readFile(f)).toString('base64')});unicode-range:${s === 'arabic' ? 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF' : 'U+0000-00FF,U+2000-206F,U+20AC'}}`))).join('');
  const times = opt('--at').split(',').map(Number), cols = Number(opt('--cols', 6)), z = Number(opt('--width', 330));
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: cols * (z + 8), height: 800}});
  await p.setContent(`<style>${css}body{margin:0;background:#888;font-family:Plex;font-weight:700}div{display:grid;grid-template-columns:repeat(${cols},${z}px);gap:8px}svg{width:${z}px;height:auto;display:block}</style><b style="font-weight:500">ا a</b><b>ا a</b><div></div>`);
  await p.addScriptTag({path: path.join(work, 'f.js')}); await p.evaluate(() => document.fonts.ready);
  const bad = await p.evaluate(({plan, times}) => { const seen = [], [W, H] = Fam.sizeOf(plan); document.querySelectorAll('b').forEach((x) => x.remove()); const g = document.querySelector('div'); for (const t of times) { g.insertAdjacentHTML('beforeend', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${Fam.frame(plan, t).replaceAll('"px"', `"px${t}"`).replaceAll('#px)', `#px${t})`)}</svg>`); const s = g.lastElementChild, o = s.getBoundingClientRect(), k = W / o.width; for (const x of s.querySelectorAll('text')) { const r = x.getBoundingClientRect(); const l = (r.left - o.left) * k, e = (r.right - o.left) * k; if (r.width && (l < 24 || e > W - 24)) seen.push([t, x.textContent, Math.round(l), Math.round(e)]); } } return seen; }, {plan, times});
  for (const x of bad) console.log('نصّ عند الحافة:', x.join(' · '));
  await p.screenshot({path: out, fullPage: true}); await b.close(); process.exit(0);
}
// المسار السريع هو الأصل، وRemotion باقٍ للمقارنة: STUDIO_ENGINE=remotion
if (process.env.STUDIO_ENGINE !== 'remotion') { const {render} = await import('./fast.mjs'); await render(planFile, out); console.log('رُسم', out); process.exit(0); }
try { os.networkInterfaces(); } catch (e) { if (e.syscall !== 'uv_interface_addresses') throw e; os.networkInterfaces = () => ({lo: [{address: '127.0.0.1', family: 'IPv4', internal: true}]}); }
const pub = path.join(work, 'public'); await fs.mkdir(pub);
for (const [s, w, f] of faces) await fs.copyFile(f, path.join(pub, `plex-${s}-${w}.woff2`));
const {bundle} = await import('@remotion/bundler'); const {selectComposition, renderMedia} = await import('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(here, 'src/Family.tsx'), publicDir: pub, outDir: path.join(work, 'bundle'), enableCaching: false});
const common = {serveUrl, inputProps: {plan}, browserExecutable: process.env.STUDIO_CHROME || null, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
const composition = await selectComposition({...common, id: 'VedFamily'});
await renderMedia({...common, composition, codec: 'h264', outputLocation: out, muted: true, crf: 17, pixelFormat: 'yuv420p', concurrency: Number(process.env.STUDIO_CONCURRENCY || 1), overwrite: true});
console.log('رُسم', out);
