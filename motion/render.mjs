import './log.mjs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
const project=fileURLToPath(new URL('.',import.meta.url));
const [dir,engine]=process.argv.slice(2);
if(!dir||!['local','remotion'].includes(engine))throw new Error('Use python3 v3.py PROJECT render RUN');
const work=await fs.realpath(dir);
if(!path.basename(work).startsWith('.reel-'))throw new Error('Private staging directory required');
const plan=JSON.parse(await fs.readFile(path.join(work,'props.json'),'utf8'));
if(engine==='local'){
  const {build}=await import('esbuild');
  await build({entryPoints:[path.join(project,'src/local.tsx')],outfile:path.join(work,'local.js'),
    bundle:true,platform:'browser',minify:true,define:{'process.env.NODE_ENV':'"production"'}});
  await fs.writeFile(path.join(work,'index.html'),'<!doctype html><meta charset="UTF-8"><style>body{margin:0;overflow:hidden}*{box-sizing:border-box}</style><div id="root"></div><script src="local.js"></script>');
}else{
  // Some sandboxes cannot list network adapters. Keep discovery local to this
  // short-lived render process. Remotion serves the bundle on loopback only.
  const os=(await import('node:os')).default;
  try { os.networkInterfaces(); } catch (error) {
    if(error.syscall!=='uv_interface_addresses') throw error;
    os.networkInterfaces=()=>({lo:[{address:'127.0.0.1',family:'IPv4',internal:true}]});
  }
  const {bundle}=await import('@remotion/bundler');
  const {selectComposition,renderMedia}=await import('@remotion/renderer');
  const serveUrl=await bundle({entryPoint:path.join(project,'src/index.tsx'),publicDir:path.join(work,'assets'),
    outDir:path.join(work,'bundle'),enableCaching:false});
  const common={serveUrl,inputProps:{plan},browserExecutable:process.env.STUDIO_CHROME||null,
    chromiumOptions:{gl:'swangle'},logLevel:'error'};
  const composition=await selectComposition({...common,id:'VedReel'});
  await renderMedia({...common,composition,codec:'h264',outputLocation:path.join(work,'silent.mp4'),
    muted:true,crf:17,pixelFormat:'yuv420p',concurrency: 1 /* اثنان معاً كرّرا نصف الصورة في بعض اللقطات (المختبر ٢٠٢٦-١٢-٢٤) */,scale:plan.width/1080,overwrite:false});
}
