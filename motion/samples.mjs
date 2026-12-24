/**
 * مصيّر النماذج — منفصل عن render.mjs الإنتاجي عمداً فلا يلمس مساره ولا قيوده.
 * الاستعمال: node samples.mjs <CompositionId> <out.mp4>
 */
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';

const project = fileURLToPath(new URL('.', import.meta.url));
const [id, out, propsFile] = process.argv.slice(2);
if (!id || !out) throw new Error('node samples.mjs <CompositionId> <out.mp4> [props.json]');
const inputProps = propsFile ? JSON.parse(await fs.readFile(propsFile, 'utf8')) : {};

try { os.networkInterfaces(); } catch (error) {
  if (error.syscall !== 'uv_interface_addresses') throw error;
  os.networkInterfaces = () => ({lo: [{address: '127.0.0.1', family: 'IPv4', internal: true}]});
}

const work = await fs.mkdtemp(path.join(os.tmpdir(), 'samples-'));
const pub = path.join(work, 'public');
await fs.mkdir(pub, {recursive: true});
await fs.copyFile(path.join(project, '../.studio-local/projects/lynomia-chat/library/ibm-plex-sans-arabic-bold.ttf'),
                  path.join(pub, 'font.ttf'));

const {bundle} = await import('@remotion/bundler');
const {selectComposition, renderMedia} = await import('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(project, 'src/samples/index.tsx'),
  publicDir: pub, outDir: path.join(work, 'bundle'), enableCaching: false});
const common = {serveUrl, inputProps, browserExecutable: process.env.STUDIO_CHROME || null,
  chromiumOptions: {gl: 'swangle'}, logLevel: 'error'};
const composition = await selectComposition({...common, id});
await renderMedia({...common, composition, codec: 'h264', outputLocation: path.resolve(out),
  muted: true, crf: 18, pixelFormat: 'yuv420p', concurrency: 1 /* اثنان معاً كرّرا نصف الصورة في بعض اللقطات (المختبر ٢٠٢٦-١٢-٢٤) */, overwrite: true});
console.log('تم', id, '→', out);
