/* المصيّر السريع: رسم أعرض من ضعفي اللوحة لا يكسره ولا يغيّر بكسلاً، وعامل يُقتل في منتصف الفيلم تُعاد مقاطعه وحدها.   node tests/fast.mjs */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {spawn} from 'node:child_process'; import {once} from 'node:events'; import {fileURLToPath} from 'node:url';
import {raster} from '../motion/fast.mjs';
const font = {loadSystemFonts: false}, scene = (x, w, y = 600, h = 700) => `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs><clipPath id="c"><rect width="1080" height="1920"/></clipPath></defs><rect width="1080" height="1920" fill="#fff"/><g clip-path="url(#c)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ccddee"/><g opacity=".5"><circle cx="700.3" cy="1500.7" r="111.3" fill="#dd3333"/></g><path d="M100 200 L900 1700" stroke="#112233" stroke-width="7.7"/></g></svg>`;
const near = (a, b, what) => { const p = a.pixels, q = b.pixels; /* pixels نسخة جديدة عند كل قراءة: تُؤخذ مرة */ assert.deepEqual([a.width, a.height, p.length], [b.width, b.height, q.length], what); let far = 0; for (let i = 0; i < p.length; i++) if (Math.abs(p[i] - q[i]) > 24) far++; assert.equal(far, 0, what); };
const plain = raster(scene(-400, 1800), font, 360); near(plain, raster(scene(-1981, 4194), font, 360), 'أرضية تمتدّ يساراً ضعفي اللوحة');
near(raster(scene(0, 1080, 0, 1920), font, 360), raster(scene(0, 1080, -3900, 7000), font, 360), 'جدار يمتدّ فوق ضعفي اللوحة'); assert.ok(raster(scene(-1981, 4194), font, 360).asPng().length > 500);

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'fastt-')), dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const plan = {fps: 60, frames: 725, lang: 'ar', skin: 'lynomia', palette: {vivid: '#1F5FD6', light: '#E8F0FE', ink: '#0A2846', on: '#FFFFFF', pop: '#F58220', soft: '#9DBDF3', deep: '#123A85'}, logo: dot, logoOn: dot, ratio: 1, brand: 'س', url: 'x.com',
  cues: [{start: 0, end: 12}], words: [[{w: 'الرف', s: .2}, {w: 'تبشر', s: .6}, {w: 'البنت', s: 1}]], phrases: [{t: 'سطر', s: 0, e: 12}], captions: ['عنوان'], beats: [{art: 'teddyback', tone: 'light'}]};
const file = path.join(work, 'plan.json'), out = path.join(work, 'o.mp4'), fast = fileURLToPath(new URL('../motion/fast.mjs', import.meta.url)); fs.writeFileSync(file, JSON.stringify(plan));
const run = async (kill) => { const p = spawn(process.execPath, [fast, file, out], {env: {...process.env, STUDIO_WIDTH: '180', STUDIO_CONCURRENCY: '2', TMPDIR: work}}), kids = () => fs.readFileSync(`/proc/${p.pid}/task/${p.pid}/children`, 'utf8').trim().split(' ').filter(Boolean); let log = ''; p.stdout.on('data', (x) => log += x); p.stderr.on('data', (x) => log += x);
  if (kill) { while (!fs.readdirSync(work).some((d) => d.startsWith('fast-') && fs.readdirSync(path.join(work, d)).some((f) => f.startsWith('p')))) await new Promise((r) => setTimeout(r, 40)); process.kill(+kids()[0], 'SIGKILL'); }
  const [code] = await once(p, 'close'); return {code, log}; };
try {
  const r = await run(true); assert.equal(r.code, 0, r.log); assert.match(r.log, /عامل توقّف \(SIGKILL\).*تُعاد \d مقاطع وحدها/); assert.ok(fs.statSync(out).size > 1000);
  fs.writeFileSync(file, JSON.stringify({...plan, beats: [{art: 'لا رسمة بهذا الاسم'}]})); fs.rmSync(out); const bad = await run(false); assert.notEqual(bad.code, 0, 'خطأ الرسمة يوقف التصيير'); assert.ok(!fs.existsSync(out));
  console.log('لوحة واسعة بالبكسلات نفسها · عامل مقتول تُعاد مقاطعه · خطأ الرسمة يوقف');
} finally { fs.rmSync(work, {recursive: true, force: true}); }
