/* أسماء المشاهد المربوطة بالمحرّك: يعدّها، ويخرج بخطأ إن تكرّر اسم في وحدتين (المتأخّر يمحو المتقدّم بصمت).
   node motion/scenes.mjs            العدد والمكرر
   node motion/scenes.mjs --list     كل وحدة ومشاهدها */
import './log.mjs';
import {temp} from './temp.mjs';
import {build} from 'esbuild'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const dir = fileURLToPath(new URL('./src/family/', import.meta.url)), work = temp('scenes-'), seen = new Map(), twice = [];
process.on('exit', () => fs.rmSync(work, {recursive: true, force: true}));
globalThis.document ||= {createElement: () => ({getContext: () => ({measureText: () => ({width: 1})})})};
for (const [, name, file] of fs.readFileSync(dir + 'index.ts', 'utf8').matchAll(/^import \{([A-Z]+)\} from '\.\/([a-z]+)';$/gm)) {
  const out = path.join(work, file + '.mjs'); await build({entryPoints: [dir + file + '.ts'], bundle: true, format: 'esm', platform: 'browser', outfile: out, logLevel: 'error'});
  const all = Object.keys((await import(pathToFileURL(out).href))[name] || {}); if (process.argv.includes('--list')) console.log(file, all.join(' '));
  for (const k of all) { if (seen.has(k)) twice.push(`${k}: ${seen.get(k)} و${file}`); seen.set(k, file); }
}
console.log(`${seen.size} مشهداً مربوطاً، والمكرر ${twice.length}`); for (const x of twice) console.log('مكرر ·', x); process.exitCode = twice.length ? 1 : 0;
