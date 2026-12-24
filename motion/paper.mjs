/* يصيّر «إبراز سطر من وثيقة» صامتاً. الصوت يُمزج بعده بـffmpeg، كما في مسار Manim.
   node motion/paper.mjs <plan.json> <out.mp4> */
import './log.mjs';
import {temp} from './temp.mjs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
const project = fileURLToPath(new URL('.', import.meta.url));
const [planFile, out] = process.argv.slice(2);
if (!planFile || !out) throw new Error('Use: node motion/paper.mjs plan.json out.mp4');
const plan = JSON.parse(await fs.readFile(planFile, 'utf8'));
try { os.networkInterfaces(); } catch (e) {
  if (e.syscall !== 'uv_interface_addresses') throw e;
  os.networkInterfaces = () => ({lo: [{address: '127.0.0.1', family: 'IPv4', internal: true}]});
}
const work = temp('paper-');
const {bundle} = await import('@remotion/bundler');
const {selectComposition, renderMedia} = await import('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(project, 'src/PaperRoot.tsx'),
  publicDir: path.join(project, 'assets'),
  outDir: path.join(work, 'bundle'), enableCaching: false});
const common = {serveUrl, inputProps: {plan},
  browserExecutable: process.env.STUDIO_CHROME || null,
  chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
const composition = await selectComposition({...common, id: 'VedPaper'});
await renderMedia({...common, composition, codec: 'h264', outputLocation: out,
  muted: true, crf: 17, pixelFormat: 'yuv420p', concurrency: 1 /* اثنان معاً كرّرا نصف الصورة في بعض اللقطات (المختبر ٢٠٢٦-١٢-٢٤) */, overwrite: true});
console.log('رُسم', out);
