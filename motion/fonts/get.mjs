/* ملفات الخطوط لا تدخل Git، فهذه الأداة تعيدها في جهاز جديد من حزم npm الرسمية بإصداراتها المثبّتة.
   كلها SIL OFL 1.1 ونصّ الرخصة بجنب كل خطّ.   node motion/fonts/get.mjs [مجلد] */
import {spawnSync} from 'node:child_process'; import {fileURLToPath} from 'node:url'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {FACES} from './faces.mjs';
const FROM = {Plex: ['ibm-plex-sans-arabic', '0.4.2'], Baloo: ['baloo-bhaijaan-2', '0.4.2'], Changa: ['changa', '0.4.2'], Rubik: ['rubik', '0.4.2'], Messiri: ['el-messiri', '0.4.2'], Ruqaa: ['aref-ruqaa', '0.4.1'],
  Amiri: ['amiri', '0.4.1'], Readex: ['readex-pro', '0.4.1'], Kufi: ['reem-kufi', '0.4.2'], Tajawal: ['tajawal', '0.4.1'], Alexandria: ['alexandria', '0.4.2']};
const to = path.resolve(process.argv[2] || fileURLToPath(new URL('.', import.meta.url))), work = fs.mkdtempSync(path.join(os.tmpdir(), 'fonts-')); fs.mkdirSync(to, {recursive: true});
const run = (c, a) => { const r = spawnSync(c, a, {cwd: work, encoding: 'utf8'}); if (r.status) throw new Error(`${c} ${a.join(' ')}: ${r.stderr}`); return r.stdout.trim(); };
try {
  for (const [key, [, weights]] of Object.entries(FACES)) { const miss = Object.entries(weights).filter(([, f]) => !fs.existsSync(path.join(to, f))); if (!miss.length) continue;
    const [name, version] = FROM[key], dir = path.join(work, key), tgz = run('npm', ['pack', `@expo-google-fonts/${name}@${version}`, '--silent']).split('\n').pop(); fs.mkdirSync(dir); run('tar', ['xzf', tgz, '-C', dir]);
    const all = fs.readdirSync(dir, {recursive: true}).map(String).filter((f) => f.endsWith('.ttf') && !/italic/i.test(f));
    for (const [w, f] of miss) { const hit = all.find((x) => new RegExp(`_${w}[A-Z]`).test(path.basename(x))); if (!hit) throw new Error(`لا وزن ${w} في ${name}`); fs.copyFileSync(path.join(dir, hit), path.join(to, f)); console.log('خطّ', f); } }
} finally { fs.rmSync(work, {recursive: true, force: true}); }
