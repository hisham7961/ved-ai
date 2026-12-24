/* صورتان في أداة واحدة، يفرّق بينهما أول وسيط:
   ١) صورة عائلة جاهزة للنشر (بوستر أو ستوري أو شرح) من ملف مواصفة:
      node motion/still.mjs spec.json out.png [spec2.json out2.png ...]
   ٢) إطارات ساكنة من تركيب Remotion للمعاينة قبل التصيير الكامل:
      node motion/still.mjs <Root.tsx> <compId> <plan.json> <outDir> <sec,sec,...> */
import './log.mjs';
import {temp} from './temp.mjs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {FACES} from './fonts/faces.mjs';
import {broken} from './rules.mjs'; import {broken as torn, glue, names} from './names.mjs'; import {foreign} from './sites.mjs';
import {picture, TINY} from './qr.mjs';
const project = fileURLToPath(new URL('.', import.meta.url));
if (process.argv[2]?.endsWith('.json')) { await family(process.argv.slice(2)); process.exit(0); }
const [root, compId, planFile, outDir, secs] = process.argv.slice(2);
if (!secs) throw new Error('Use: node motion/still.mjs spec.json out.png | Root.tsx compId plan.json outDir 1,2,3');
const plan = JSON.parse(await fs.readFile(planFile, 'utf8'));
try { os.networkInterfaces(); } catch (e) {
  if (e.syscall !== 'uv_interface_addresses') throw e;
  os.networkInterfaces = () => ({lo: [{address: '127.0.0.1', family: 'IPv4', internal: true}]});
}
await fs.mkdir(outDir, {recursive: true});
const work = temp('still-');
const {bundle} = await import('@remotion/bundler');
const {selectComposition, renderStill} = await import('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(project, 'src', root),
  publicDir: path.join(project, 'assets'),
  outDir: path.join(work, 'bundle'), enableCaching: false});
const common = {serveUrl, inputProps: {plan},
  browserExecutable: process.env.STUDIO_CHROME || null,
  chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
const composition = await selectComposition({...common, id: compId});
for (const s of secs.split(',').map(Number)) {
  const f = Math.min(plan.frames - 1, Math.round(s * plan.fps));
  const out = path.join(outDir, `s${String(s).replace('.', '_')}.png`);
  await renderStill({...common, composition, frame: f, output: out, overwrite: true});
  console.log('رُسم', out);
}
/** ثيم الصورة من تشكيلة المشروع: المطلوب في حقل theme، أو الأقدم استعمالاً. ومن كتب skin بيده يعاين. */
function dress(repo, file, s, id) {
  if (!s.project || !id.skin || s.skin) return id.skin;
  const r = spawnSync('python3', [path.join(repo, 'theme.py'), '--pick', path.resolve(file)], {encoding: 'utf8'}); if (r.status !== 0) throw new Error(`${path.basename(file)} · ${`${r.stderr || ''}${r.stdout || ''}`.trim() || 'theme.py: ' + r.error}`);
  if (r.stderr.trim()) console.log(`${path.basename(file)} · ${r.stderr.trim()}`); return r.stdout.trim();
}
/** المواصفة تسمّي المشروع فتُقرأ هويته من حالته الخاصة، أو تحمل palette وlogo بنفسها. */
async function load(file) {
  const s = JSON.parse(await fs.readFile(file, 'utf8')), repo = path.join(project, '..');
  const id = s.project ? JSON.parse(await fs.readFile(path.join(repo, 'studio-state', s.project, 'family.json'), 'utf8')) : {}, lib = s.project ? path.join(repo, '.studio-local/projects', s.project, 'library') : path.dirname(path.resolve(file));
  // قواعد المالك الخاصة بالمشروع (rules.json): نصّ ممنوع يوقف الصورة قبل رسمها، كما يوقف lint_copy.py السطر المنطوق
  const law = s.project ? await fs.readFile(path.join(repo, 'studio-state', s.project, 'rules.json'), 'utf8').then(JSON.parse, () => null) : null;
  for (const text of (function* all(v) { if (typeof v === 'string') yield v; else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['art', 'swap', 'layout', 'project', 'logo', 'pics'].includes(k)) yield* all(x); })(s)) { const r = broken(text, law?.never); if (r) throw new Error(`${path.basename(file)} · «${text.replace(/\n/g, ' ')}» · قاعدة المالك: ${r.why}`); }
  // اسم العلامة كتلة واحدة: يُلصق في كل نصّ فلا ينكسر حين يلتفّ السطر، وكسره باليد يُعلَن
  const known = names(repo), tie = (v) => { if (typeof v !== 'string') return v; const n = torn(v, known); if (n) console.log(`تنبيه · ${path.basename(file)} · الاسم «${n}» مكسور على سطرين: «${v.replace(/\n/g, ' ⏎ ')}»`); return glue(v, known); };
  for (const k of ['title', 'line', 'note', 'total']) if (s[k]) s[k] = tie(s[k]); s.steps = s.steps?.map((x) => ({...x, h: tie(x.h), s: tie(x.s)}));
  // عبوة حقيقية في الصورة: الجمل اللازمة عنها وما لا يُقال، من القواعد نفسها التي توقف السطر المنطوق
  if (Object.keys(s.pics || {}).length) { const r = spawnSync('python3', [path.join(repo, 'product_rules.py'), path.resolve(file)], {encoding: 'utf8'}); if (r.status) throw new Error((r.stdout + r.stderr).trim() || 'product_rules.py: ' + r.error); if (r.stdout.trim()) console.log(r.stdout.trim()); }
  const lang = s.lang || 'ar', out = {palette: id.palette, url: id.url, band: id.band || false, skin: dress(repo, file, s, id), brand: id.brand?.[lang], cta: id.cta?.[lang], app: id.app?.[lang], logo: id.logo, logoOn: id.logoOn, ...s}; out.logoOn ||= out.logo;
  const png = await fs.readFile(path.resolve(lib, out.logo)), pngOn = await fs.readFile(path.resolve(lib, out.logoOn));
  // صور المنتجات: ملفات PNG شفافة من المخزن المحلي وحده، ونسبتها من رأس الملف نفسه
  const pics = {}, picRatio = {}, store = path.join(repo, '.studio-local'); for (const [k, f] of Object.entries(s.pics || {})) { const at = await fs.realpath(path.join(store, f)); if (!at.startsWith(await fs.realpath(store) + path.sep)) throw new Error('صورة خارج المخزن المحلي: ' + f); const b = await fs.readFile(at); if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('صورة المنتج ليست PNG: ' + f); pics[k] = 'data:image/png;base64,' + b.toString('base64'); picRatio[k] = b.readUInt32BE(16) / b.readUInt32BE(20); }
  return {...out, pics, picRatio, ratio: png.readUInt32BE(16) / png.readUInt32BE(20), logo: 'data:image/png;base64,' + png.toString('base64'), logoOn: 'data:image/png;base64,' + pngOn.toString('base64')};
}
async function family(args) {
  if (args.length % 2) throw new Error('Use: node motion/still.mjs spec.json out.png [spec2.json out2.png ...]');
  const {build} = await import('esbuild'); const {createRequire} = await import('node:module'); const {chromium} = createRequire(import.meta.url)('playwright');
  const js = (await build({entryPoints: [process.env.STUDIO_STILL || path.join(project, 'src/family/still.ts')], bundle: true, format: 'iife', globalName: 'Fam', platform: 'browser', write: false})).outputFiles[0].text;
  // خطوط الهيئات كلها من مجلد الخطوط نفسه الذي يقرأ منه الفيديو، وتُحمَّل المستعملة وحدها
  const css = (await Promise.all(Object.entries(FACES).flatMap(([k, [, w]]) => Object.entries(w).map(async ([n, f]) => `@font-face{font-family:${k};font-weight:${n};src:url(data:font/ttf;base64,${(await fs.readFile(path.join(project, 'fonts', f))).toString('base64')})}`)))).join('');
  const b = await chromium.launch(), p = await b.newPage({viewport: {width: 1080, height: 1920}, deviceScaleFactor: 2}); p.on('pageerror', (e) => { throw e; });
  await p.setContent(`<style>${css}body{margin:0}svg{display:block}</style><main></main>`); await p.addScriptTag({content: js});
  for (let i = 0; i < args.length; i += 2) {
    const spec = await load(args[i]), out = path.resolve(args[i + 1]); await fs.mkdir(path.dirname(out), {recursive: true});
    const need = await p.evaluate((x) => ['Plex', ...Fam.fontsOf(x)], spec); await p.evaluate((l) => Promise.all(l.map((f) => document.fonts.load(f, 'ا a'))), [...new Set(need)].flatMap((k) => Object.keys(FACES[k][1]).map((w) => `${w} 20px ${k}`)));
    const {H, bad, said} = await p.evaluate(inspect, spec);
    for (const h of new Set(said.flatMap((x) => foreign(x, [spec.url])))) bad.push(`عنوان موقع ليس لنا: ${h}. اكتب example.com أو موقع المشروع`);
    for (const x of bad) console.log(`تنبيه · ${path.basename(out)} · ${x}`);
    await p.screenshot({path: out, clip: {x: 0, y: 0, width: 1080, height: H}});
    if (!process.env.STUDIO_STILL) spawnSync('python3', [path.join(project, '../theme.py'), '--log', path.resolve(args[i]), spec.skin || ''], {stdio: ['ignore', 'ignore', 'inherit']});
    const code = await picture(out); if (code && !code.url && code.size >= TINY) console.log(`تنبيه · ${path.basename(out)} · رمز QR بعرض ${code.size} لا يفتحه الجوال: ارسمه بـ qr() من kit.ts`); console.log('رُسم', out);
  }
  await b.close();
}
/** يرسم داخل الصفحة ثم يقيس حبر كل نصّ: حافة، وتذييل، وغطاء فوقه، ونصّ على نصّ، وحجم لا يُقرأ. */
function inspect(spec) {
  const W = 1080, H = Fam.tall(spec), main = document.querySelector('main'); main.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${Fam.still(spec)}</svg>`;
  const svg = main.firstElementChild, line = +(svg.querySelector('[data-p=foot]')?.dataset.y ?? 1e5), pen = document.createElement('canvas').getContext('2d'), bad = [], seen = [];
  const veil = (el) => { let o = 1; for (; el && el !== svg; el = el.parentElement) o *= +(el.getAttribute('opacity') ?? 1); return o; };
  for (const el of svg.querySelectorAll('text')) {
    const q = el.getBBox(), z = +el.getAttribute('font-size'), y = +el.getAttribute('y'), m = el.getScreenCTM(), s = el.textContent; if (!q.width || veil(el) < .1) continue;
    pen.font = `${el.getAttribute('font-weight')} ${z}px ${el.getAttribute('font-family')}`; const k = pen.measureText(s), a = y - k.actualBoundingBoxAscent, d = y + k.actualBoundingBoxDescent;
    const to = (x, v) => ({x: m.a * x + m.c * v + m.e, y: m.b * x + m.d * v + m.f}), c = [to(q.x, a), to(q.x + q.width, a), to(q.x, d), to(q.x + q.width, d)], X = c.map((o) => o.x), Y = c.map((o) => o.y), r = {l: Math.min(...X), r: Math.max(...X), t: Math.min(...Y), b: Math.max(...Y)}, part = el.closest('[data-p]')?.dataset.p, px = z * Math.hypot(m.a, m.b);
    if (r.l < 24 || r.r > W - 24 || r.t < 16 || r.b > H - 16) bad.push(`نصّ عند الحافة: «${s}» ${Math.round(r.l)}–${Math.round(r.r)} × ${Math.round(r.t)}–${Math.round(r.b)}`);
    if (part !== 'foot' && r.b > line) bad.push(`نصّ يدخل على التذييل: «${s}» ينتهي عند ${Math.round(r.b)} والتذييل يبدأ عند ${line}`);
    if (px < 30) bad.push(`نصّ صغير: «${s}» ${Math.round(px)} بكسل`);
    const over = new Set(); for (const f of [.08, .3, .5, .7, .92]) { const o = to(q.x + q.width * f, (a + d) / 2), hit = document.elementFromPoint(o.x, o.y); if (hit && hit !== el && hit.ownerSVGElement && el.compareDocumentPosition(hit) & 4 && veil(hit) > .3) over.add(hit.tagName); }
    if (over.size) bad.push(`نصّ فوقه رسم: «${s}» ← ${[...over].join('، ')}`);
    for (const o of seen) { const w = Math.min(o.r.r, r.r) - Math.max(o.r.l, r.l), h = Math.min(o.r.b, r.b) - Math.max(o.r.t, r.t); if (w > 6 && h > 6) bad.push(`نصّ على نصّ: «${o.s}» مع «${s}»`); }
    seen.push({r, s});
  }
  return {H, bad, said: seen.map((o) => o.s)};
}
