/* يرسم إطارات ساكنة من تركيب Remotion للمعاينة قبل التصيير الكامل.
   node motion/still.mjs <Root.tsx> <compId> <plan.json> <outDir> <sec,sec,...> */
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
const project = fileURLToPath(new URL('.', import.meta.url));
const [root, compId, planFile, outDir, secs] = process.argv.slice(2);
if (!secs) throw new Error('Use: node motion/still.mjs Root.tsx compId plan.json outDir 1,2,3');
const plan = JSON.parse(await fs.readFile(planFile, 'utf8'));
try { os.networkInterfaces(); } catch (e) {
  if (e.syscall !== 'uv_interface_addresses') throw e;
  os.networkInterfaces = () => ({lo: [{address: '127.0.0.1', family: 'IPv4', internal: true}]});
}
await fs.mkdir(outDir, {recursive: true});
const work = await fs.mkdtemp(path.join(os.tmpdir(), 'still-'));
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
