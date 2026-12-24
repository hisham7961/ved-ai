/* تصيير العائلة بلا متصفّح: كل إطار SVG يُحوَّل بكسلات بـ resvg ويُضخّ إلى ffmpeg مباشرة.
   النتيجة هي نتيجة Chromium نفسها (قيس ٢٠٢٦-١٢-٢١: ٠٫٢٪ من البكسلات تختلف، كلها تنعيم حواف)،
   والزمن ثُمن زمن Remotion تقريباً. العمّال يتقاسمون مقاطع متساوية ثم تُوصل بلا إعادة ترميز.
   الرسم متجهيّ فيُصيَّر بأي عرض: STUDIO_WIDTH (الافتراضي ١٤٤٠، أي ١٤٤٠×٢٥٦٠، وللهيئة العريضة ٢٥٦٠×١٤٤٠).
   node motion/fast.mjs plan.json out.mp4                     */
import './log.mjs';
import {temp} from './temp.mjs';
import {spawn, spawnSync} from 'node:child_process'; import {fileURLToPath, pathToFileURL} from 'node:url'; import {once} from 'node:events';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {Resvg} from '@resvg/resvg-js'; import {createCanvas, loadImage, GlobalFonts} from '@napi-rs/canvas'; import * as spp from 'svg-path-properties';
const here = fileURLToPath(new URL('.', import.meta.url)), CHUNK = 120;
/** عرض التصدير بالبكسل. ١٤٤٠ تقبله كل المنصّات (سقف إنستغرام ١٩٢٠ عموداً)، ولونه أدقّ من ١٠٨٠ لأن yuv420p يخزّن اللون بنصف الدقّة، وزمنه مرّة وثلث. */
const OUT = Number(process.env.STUDIO_WIDTH || 1440);
/** إعداد الترميز «preset:crf» يعطيه الأب لعمّاله كلهم، فلا يختلط إعدادان في ملف واحد. veryfast:14 قيس ٢٠٢٦-١٢-٢٢ على رسومنا:
    ٥٢٫٧ ديسيبل PSNR مقابل ٥٤٫٦ لـ fast:16 (كلاهما بلا فرق تراه عين)، بأقلّ من نصف زمن الترميز، والملف أكبر بـ١١٪. */
const X264 = process.env.STUDIO_X264 || 'veryfast:14';
/** إطار الخطة بوحدات الرسم (كما في sizeOf داخل family/index.ts)، ومقاس ملفّها بالبكسل. العريض ٢٥٦٠×١٤٤٠: البكسلات نفسها بالاتجاه الآخر. */
export const sizeOf = (plan) => { const [w, h] = plan?.shape === 'wide' ? [1920, 1080] : [1080, 1920], out = Number(process.env.STUDIO_WIDTH || (w > h ? 2560 : 1440)); return {w, h, out, tall: Math.round(out * h / w / 2) * 2}; };
import {FACES} from './fonts/faces.mjs';
/** ملفات خطوط الخطة وحدها: كل إطار يحمّل خطوطه من جديد، فالزائد وقت ضائع. */
/** كل وزن باسمه أيضاً (Rubik500): Canvas يخلط أوزان الاسم الواحد، ومن يقيس بوزنه الحقيقي يطلبه بهذا الاسم أولاً. */
export const enroll = (keys) => { for (const k of keys) for (const [w, f] of Object.entries(FACES[k][1])) GlobalFonts.registerFromPath(path.join(here, 'fonts', f), k + w); };
const files = (keys) => [...new Set(['Plex', ...keys])].flatMap((k) => { if (!FACES[k]) throw new Error('خطّ غير مسجَّل في faces.mjs: ' + k); return Object.values(FACES[k][1]).map((f) => [k, path.join(here, 'fonts', f)]); });

/** تصغير Lanczos لصورة RGBA مضروبة بشفافيتها. resvg يصغّر الصورة بلا ترشيح فتتكسّر حوافّ الشعار (رصده المالك ٢٠٢٦-١٢-٢٢)، فتُعطى له بمقاسها على الشاشة. */
const shrink = (px, w, h, W2, H2) => { const lz = (x) => x === 0 ? 1 : Math.abs(x) >= 3 ? 0 : 3 * Math.sin(Math.PI * x) * Math.sin(Math.PI * x / 3) / (Math.PI * x) ** 2;
  const pass = (src, n, m, rows, at, to) => { const z = n / m, r = 3 * z, dst = new Float32Array(m * rows * 4); for (let i = 0; i < m; i++) { const c = (i + .5) * z - .5, a = Math.max(0, Math.ceil(c - r)), b = Math.min(n - 1, Math.floor(c + r)), k = []; let sum = 0; for (let j = a; j <= b; j++) { const v = lz((j - c) / z); k.push(v); sum += v; }
    for (let q = 0; q < rows; q++) for (let ch = 0; ch < 4; ch++) { let v = 0; for (let j = a; j <= b; j++) v += src[at(j, q) + ch] * k[j - a]; dst[to(i, q) + ch] = v / sum; } } return dst; };
  const mid = pass(px, w, W2, h, (j, q) => (q * w + j) * 4, (i, q) => (q * W2 + i) * 4); return pass(mid, h, H2, W2, (j, q) => (j * W2 + q) * 4, (i, q) => (i * W2 + q) * 4); };
/** صور الخطة (الشعارات) خارج نصّ الإطار: كل واحدة تُذكر برقمها، وتُعطى لـ resvg بالمقاس الذي ستُرى به، محفوظاً لبقية الإطارات. */
async function pictures(plan) {
  const all = [], seen = new Map(), take = async (o, k) => { const u = o?.[k]; if (typeof u !== 'string' || !u.startsWith('data:image')) return; if (!seen.has(u)) { const im = await loadImage(Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')), c = createCanvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data, px = new Float32Array(d.length); for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; px[i] = d[i] * a; px[i + 1] = d[i + 1] * a; px[i + 2] = d[i + 2] * a; px[i + 3] = d[i + 3]; } seen.set(u, all.length); all.push({w: im.width, h: im.height, px, u, at: new Map(), most: 0}); } o[k] = `img:${seen.get(u)}`; };
  for (const o of [plan, ...Object.values(plan.marks || {}), plan.pics || {}]) for (const k of o === plan.pics ? Object.keys(o) : ['logo', 'logoOn']) await take(o, k);
  const level = (n, want) => { const p = all[n]; let w = Math.max(8, Math.ceil(want)); p.most = Math.max(p.most, want / p.w); if (w >= p.w) return p.u;
    // صورة يتغيّر حجمها كل إطار: يُعاد استعمال أقرب مقاس أكبر منها بأقلّ من ٣٪، ثم يُصنع الجديد أوسع قليلاً
    if (!p.at.has(w) && p.at.size > 3) { const near = [...p.at.keys()].filter((x) => x >= w && x <= w * 1.03); if (near.length) return p.at.get(Math.min(...near)); w = Math.min(p.w - 1, Math.ceil(w * 1.02)); } if (!p.at.has(w)) { const h = Math.max(1, Math.round(w * p.h / p.w)), f = shrink(p.px, p.w, p.h, w, h), c = createCanvas(w, h), x = c.getContext('2d'), out = x.createImageData(w, h); for (let i = 0; i < f.length; i += 4) { const a = Math.min(255, Math.max(0, f[i + 3])); out.data[i + 3] = a; for (let q = 0; q < 3; q++) out.data[i + q] = a < .5 ? 0 : Math.min(255, Math.max(0, f[i + q] * 255 / a)); } x.putImageData(out, 0, 0); if (p.at.size > 240) p.at.clear(); p.at.set(w, 'data:image/png;base64,' + c.toBuffer('image/png').toString('base64')); } return p.at.get(w); };
  /** يضع مكان كل رقم صورته بمقاسها: عرضها في الرسم × مقاييس المجموعات التي تحملها × مقياس التصدير */
  const fill = (s, k) => { if (!s.includes('href="img:')) return s; const st = [1]; return s.replace(/<g\b([^>]*)>|<\/g>|<image\b([^>]*?)href="img:(\d+)"([^>]*)>/g, (m, g, a, n, b) => { if (m === '</g>') { if (st.length > 1) st.pop(); return m; }
    if (n === undefined) { if (!m.endsWith('/>')) { let q = st[st.length - 1]; for (const z of (/transform="([^"]*)"/.exec(g || '')?.[1] || '').matchAll(/(scale|matrix)\(([^)]*)\)/g)) { const v = z[2].trim().split(/[\s,]+/).map(Number); q *= z[1] === 'scale' ? Math.max(Math.abs(v[0]), Math.abs(v[1] ?? v[0])) : Math.hypot(v[0], v[1]); } st.push(q); } return m; }
    const at = a + b, num = (x) => +(new RegExp(`\\b${x}="([\\d.]+)"`).exec(at)?.[1] ?? 0), p = all[+n]; return `<image${a}href="${level(+n, Math.min(num('width'), num('height') * p.w / p.h) * st[st.length - 1] * k)}"${b}>`; }); };
  return {fill, all};
}
/** الرسّام: دالة زمن ← SVG جاهز لـ resvg. القياس الذي يطلبه الرسم من المتصفّح يُعطى له هنا بالخطّ نفسه. */
export async function painter(work, entry = path.join(here, 'src/family/index.ts'), plan = {}, zoom = 1) {
  const {build} = await import('esbuild'), out = path.join(work, `family-${process.pid}.mjs`), PP = spp.svgPathProperties;
  globalThis.document ||= {createElement: () => createCanvas(8, 8), createElementNS: () => ({setAttribute(k, v) { if (k === 'd') this.p = new PP(v); }, getTotalLength() { return this.p.getTotalLength(); }, getPointAtLength(s) { return this.p.getPointAtLength(s); }})};
  await build({entryPoints: [entry], bundle: true, format: 'esm', platform: 'browser', outfile: out, logLevel: 'error'});
  const mod = await import(pathToFileURL(out).href), used = files(mod.fontsOf?.(plan) || []), font = {fontFiles: used.map(([, f]) => f), loadSystemFonts: false, defaultFontFamily: FACES.Plex[0]};
  used.forEach(([k, f]) => GlobalFonts.registerFromPath(f, k)); enroll(new Set(used.map(([k]) => k)));
  const {fill, all: pics} = await pictures(plan), lens = new Map(), len = (d) => { if (!lens.has(d)) lens.set(d, new PP(d).getTotalLength()); return lens.get(d); };
  const flip = {start: 'end', end: 'start', middle: 'middle'}, size = sizeOf(plan);
  // resvg لا يقرأ direction ولا pathLength: الاتجاه يُكتب محرفَ تضمين، والطول يُحسب.
  const conv = (s) => s
    .replace(/<text ([^>]*?)direction="(rtl|ltr)" text-anchor="(start|middle|end)" font-family="(\w+)"([^>]*)>([^<]*)<\/text>/g, (_, a, dir, anc, ff, rest, txt) => `<text ${a}text-anchor="${dir === 'rtl' ? flip[anc] : anc}" font-family="${FACES[ff][0]}"${rest}>${dir === 'rtl' ? `\u202B${txt}\u202C` : txt}</text>`)
    .replace(/<path d="([^"]*)"([^>]*?)pathLength="1" stroke-dasharray="([\d.e-]+) 2"/g, (_, d, mid, k) => { const L = len(d); return `<path d="${d}"${mid}stroke-dasharray="${(+k * L).toFixed(2)} ${(2 * L).toFixed(2)}"`; });
  return {mod, font, pics, size, svg: (body, w = size.w, h = size.h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${fill(conv(body), zoom)}</svg>`};
}
const odd = (span, side) => { const k = Math.ceil(span / (2 * side) + .01); return k < 2 ? 1 : k + 1 - k % 2; };
/** SVG إلى بكسلات. resvg ينهار بلا خطأ يُلتقط حين يبعد عنصر شفاف ضعفي اللوحة عن أول المجموعة المقصوصة التي تحمله
    (رُصد ٢٠٢٦-١٢-٢٢: أرضية عرضها ٣٤٢٠ خلف كاميرا متحرّكة). فما امتدّ رسمه إلى ذلك الحدّ يُرسم بلوحة أوسع بعدد فردي ويُؤخذ وسطها: البكسلات نفسها. */
export const raster = (svg, font, width = OUT) => {
  const r = new Resvg(svg, {font, fitTo: {mode: 'width', value: width}}), b = r.getBBox(), w = r.width, h = r.height, kx = b ? odd(b.width, w) : 1, ky = b ? odd(b.height, h) : 1;
  if (kx * ky === 1) return r.render();
  const box = (/viewBox="([^"]+)"/.exec(svg)?.[1] || `0 0 ${w} ${h}`).split(/[\s,]+/).map(Number), [x, y, vw, vh] = box;
  const big = new Resvg(svg.replace(/^<svg\b[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="${w * kx}" height="${h * ky}" viewBox="${x - vw * (kx - 1) / 2} ${y - vh * (ky - 1) / 2} ${vw * kx} ${vh * ky}">`), {font, fitTo: {mode: 'width', value: width * kx}}).render();
  const tall = Math.round(big.height / ky), src = big.pixels, pixels = Buffer.allocUnsafe(width * tall * 4), left = width * (kx - 1) / 2, top = tall * (ky - 1) / 2;
  for (let q = 0; q < tall; q++) src.copy(pixels, q * width * 4, ((q + top) * big.width + left) * 4, ((q + top) * big.width + left + width) * 4);
  return {pixels, width, height: tall, asPng: () => { const c = createCanvas(width, tall), x = c.getContext('2d'), im = x.createImageData(width, tall); im.data.set(pixels); x.putImageData(im, 0, 0); return c.toBuffer('image/png'); }};
};

const piece = (work, c, mark = 'c') => path.join(work, `${mark}${String(c).padStart(5, '0')}.mp4`);
async function worker(planFile, work, list) {
  const [preset, crf] = (process.env.STUDIO_X264 || 'fast:16').split(':');
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8')), {w, out, tall} = sizeOf(plan), {mod, svg, font, pics} = await painter(work, undefined, plan, out / w);
  for (const c of list) {
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${out}x${tall}`, '-r', String(plan.fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', preset, '-crf', crf, '-tune', 'animation', '-threads', '1', '-g', String(CHUNK), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', piece(work, c, 'p')], {stdio: ['pipe', 'inherit', 'inherit']});
    const done = once(ff, 'close');
    for (let f = c * CHUNK; f < Math.min(plan.frames, (c + 1) * CHUNK); f++) if (!ff.stdin.write(raster(svg(mod.frame(plan, f / plan.fps)), font, out).pixels)) await once(ff.stdin, 'drain');
    ff.stdin.end(); const [code] = await done; if (code !== 0) throw new Error('ffmpeg ' + code);
    fs.renameSync(piece(work, c, 'p'), piece(work, c)); // لا يُسمّى مقطعاً قبل أن يكتمل
  }
  for (const p of pics) if (p.most > 1.05) console.log(`تنبيه · صورة مكبّرة ×${p.most.toFixed(2)} فوق مقاسها (${p.w} بكسل): ستظهر ناعمة. هات ملفاً أكبر أو صغّرها.`);
}
export async function render(planFile, out) {
  const work = temp('fast-'), plan = JSON.parse(fs.readFileSync(planFile, 'utf8')), n = Number(process.env.STUDIO_CONCURRENCY || Math.max(1, os.cpus().length));
  try {
    let left = Array.from({length: Math.ceil(plan.frames / CHUNK)}, (_, c) => c);
    for (let round = 1; left.length; round++) {
      const ends = await Promise.all(Array.from({length: Math.min(n, left.length)}, async (_, k) => { const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', planFile, work, left.filter((_, i) => i % n === k).join(',')], {stdio: ['ignore', 'inherit', 'inherit'], env: {...process.env, STUDIO_X264: X264}}), [code, signal] = await once(p, 'close'); return signal || code; }));
      left = left.filter((c) => !fs.existsSync(piece(work, c))); if (!left.length) break;
      // خطأ في الرسمة يعيد نفسه فيوقف التصيير. وعامل قتلته إشارة (ذاكرة أو انهيار) تُعاد مقاطعه وحدها مرة واحدة.
      const where = `الثانية ${Math.round(left[0] * CHUNK / plan.fps)}`; if (round > 1 || !ends.some((x) => typeof x === 'string')) throw new Error(`عامل تصيير فشل: ${ends} · أول ناقص عند ${where}`);
      console.log(`عامل توقّف (${ends.filter((x) => typeof x === 'string')}) عند ${where}: تُعاد ${left.length} مقاطع وحدها`);
    }
    const parts = fs.readdirSync(work).filter((f) => /^c\d+\.mp4$/.test(f)).sort(); fs.writeFileSync(path.join(work, 'list.txt'), parts.map((f) => `file '${path.join(work, f)}'`).join('\n'));
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt'), '-c', 'copy', '-video_track_timescale', String(plan.fps * 256), out], {stdio: 'inherit'}); if (r.status) throw new Error('وصل المقاطع فشل');
    const q = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out], {encoding: 'utf8'}), got = parseInt(q.stdout, 10);
    if (got !== plan.frames) throw new Error(`الإطارات ${got} والمطلوب ${plan.frames}`);
  } finally { fs.rmSync(work, {recursive: true, force: true}); }
}
if (process.argv[2] === '--worker') await worker(process.argv[3], process.argv[4], process.argv[5].split(',').map(Number));
else if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) { const [, , planFile, out] = process.argv; if (!planFile || !out) throw new Error('Use: node motion/fast.mjs plan.json out.mp4'); await render(planFile, out); console.log('رُسم', out); }
