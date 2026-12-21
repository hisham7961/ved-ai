/* تصيير العائلة بلا متصفّح: كل إطار SVG يُحوَّل بكسلات بـ resvg ويُضخّ إلى ffmpeg مباشرة.
   النتيجة هي نتيجة Chromium نفسها (قيس ٢٠٢٦-١٢-٢١: ٠٫٢٪ من البكسلات تختلف، كلها تنعيم حواف)،
   والزمن ثُمن زمن Remotion تقريباً. العمّال يتقاسمون مقاطع متساوية ثم تُوصل بلا إعادة ترميز.
   node motion/fast.mjs plan.json out.mp4                     */
import {spawn, spawnSync} from 'node:child_process'; import {fileURLToPath, pathToFileURL} from 'node:url'; import {once} from 'node:events';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {Resvg} from '@resvg/resvg-js'; import {createCanvas, GlobalFonts} from '@napi-rs/canvas'; import * as spp from 'svg-path-properties';
const here = fileURLToPath(new URL('.', import.meta.url)), W = 1080, H = 1920, CHUNK = 120;
const FONTS = ['Medium', 'Bold'].map((w) => path.join(here, `fonts/IBMPlexSansArabic-${w}.ttf`));

const font = {fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'IBM Plex Sans Arabic'};

/** الرسّام: دالة زمن ← SVG جاهز لـ resvg. القياس الذي يطلبه الرسم من المتصفّح يُعطى له هنا بالخطّ نفسه. */
export async function painter(work, entry = path.join(here, 'src/family/index.ts')) {
  const {build} = await import('esbuild'), out = path.join(work, `family-${process.pid}.mjs`), PP = spp.svgPathProperties;
  FONTS.forEach((f) => GlobalFonts.registerFromPath(f, 'Plex'));
  globalThis.document ||= {createElement: () => createCanvas(8, 8), createElementNS: () => ({setAttribute(k, v) { if (k === 'd') this.p = new PP(v); }, getTotalLength() { return this.p.getTotalLength(); }, getPointAtLength(s) { return this.p.getPointAtLength(s); }})};
  await build({entryPoints: [entry], bundle: true, format: 'esm', platform: 'browser', outfile: out, logLevel: 'error'});
  const mod = await import(pathToFileURL(out).href), lens = new Map(), len = (d) => { if (!lens.has(d)) lens.set(d, new PP(d).getTotalLength()); return lens.get(d); };
  const flip = {start: 'end', end: 'start', middle: 'middle'};
  // resvg لا يقرأ direction ولا pathLength: الاتجاه يُكتب محرفَ تضمين، والطول يُحسب.
  const conv = (s) => s
    .replace(/<text ([^>]*?)direction="(rtl|ltr)" text-anchor="(start|middle|end)" font-family="Plex"([^>]*)>([^<]*)<\/text>/g, (_, a, dir, anc, rest, txt) => `<text ${a}text-anchor="${dir === 'rtl' ? flip[anc] : anc}" font-family="IBM Plex Sans Arabic"${rest}>${dir === 'rtl' ? `\u202B${txt}\u202C` : txt}</text>`)
    .replace(/<path d="([^"]*)"([^>]*?)pathLength="1" stroke-dasharray="([\d.e-]+) 2"/g, (_, d, mid, k) => { const L = len(d); return `<path d="${d}"${mid}stroke-dasharray="${(+k * L).toFixed(2)} ${(2 * L).toFixed(2)}"`; });
  return {mod, font, svg: (body, w = W, h = H) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${conv(body)}</svg>`};
}
export const raster = (svg) => new Resvg(svg, {font}).render();

async function worker(planFile, work, k, n) {
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8')), {mod, svg} = await painter(work);
  for (let c = k; c * CHUNK < plan.frames; c += n) {
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(plan.fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-tune', 'animation', '-threads', '1', '-g', String(CHUNK), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', path.join(work, `c${String(c).padStart(5, '0')}.mp4`)], {stdio: ['pipe', 'inherit', 'inherit']});
    const done = once(ff, 'close');
    for (let f = c * CHUNK; f < Math.min(plan.frames, (c + 1) * CHUNK); f++) if (!ff.stdin.write(raster(svg(mod.frame(plan, f / plan.fps))).pixels)) await once(ff.stdin, 'drain');
    ff.stdin.end(); const [code] = await done; if (code) throw new Error('ffmpeg ' + code);
  }
}
export async function render(planFile, out) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'fast-')), plan = JSON.parse(fs.readFileSync(planFile, 'utf8')), n = Number(process.env.STUDIO_CONCURRENCY || Math.max(1, os.cpus().length));
  try {
    const codes = await Promise.all(Array.from({length: n}, async (_, k) => { const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', planFile, work, String(k), String(n)], {stdio: ['ignore', 'inherit', 'inherit']}); return (await once(p, 'close'))[0]; }));
    if (codes.some(Boolean)) throw new Error('عامل تصيير فشل: ' + codes);
    const parts = fs.readdirSync(work).filter((f) => /^c\d+\.mp4$/.test(f)).sort(); fs.writeFileSync(path.join(work, 'list.txt'), parts.map((f) => `file '${path.join(work, f)}'`).join('\n'));
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt'), '-c', 'copy', '-video_track_timescale', String(plan.fps * 256), out], {stdio: 'inherit'}); if (r.status) throw new Error('وصل المقاطع فشل');
    const q = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out], {encoding: 'utf8'}), got = parseInt(q.stdout, 10);
    if (got !== plan.frames) throw new Error(`الإطارات ${got} والمطلوب ${plan.frames}`);
  } finally { fs.rmSync(work, {recursive: true, force: true}); }
}
if (process.argv[2] === '--worker') await worker(process.argv[3], process.argv[4], +process.argv[5], +process.argv[6]);
else if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) { const [, , planFile, out] = process.argv; if (!planFile || !out) throw new Error('Use: node motion/fast.mjs plan.json out.mp4'); await render(planFile, out); console.log('رُسم', out); }
