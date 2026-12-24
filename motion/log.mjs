/* يُستورد أول سطر في كل أداة motion: يوقفها قبل البدء إن لم تكفِ المساحة، ويكتب سطرها في سجل التشغيل نفسه الذي تكتب فيه أدوات بايثون (tools/runs.py). */
import {spawnSync} from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url)), name = path.relative(root, fs.realpathSync(process.argv[1] || '.')).split(path.sep).join('/'), began = Date.now();
const own = /^(motion|lux)\/[\w-]+\.mjs$/.test(name) && !process.argv.includes('--worker') && process.env.STUDIO_RUN !== 'off' && fs.existsSync(path.join(root, 'tools/runs.py'));
const ask = (code, extra) => spawnSync('python3', ['-c', `import sys,json;sys.path.insert(0,${JSON.stringify(root)})
from tools import runs
a=json.loads(sys.argv[1]);w=runs.room(a['name']) if a['ask'] else None
if w: print(w)
if w or not a['ask']: runs.write(runs.row(a['name'],a['began'],runs.BUSY if w else a['code'],a['argv'],{},a.get('free')))
elif runs.NEED.get(a['name']): print('free',runs.free())`, JSON.stringify({name, began: began / 1000, code, argv: ['x', ...process.argv.slice(2, 5).filter((x) => /^[\w-]{1,40}$/.test(x))], ...extra})], {encoding: 'utf8'});
if (own) {
  const got = (ask(0, {ask: true}).stdout || '').trim();
  if (got && !got.startsWith('free')) { console.error(got); process.exit(75); }
  const free = got ? Number(got.slice(5)) : null;
  process.env.STUDIO_RUN_VIA ||= name;
  process.on('exit', (code) => { try { ask(code, {free}); } catch { /* السجل لا يُسقط عملاً خرج */ } });
}
