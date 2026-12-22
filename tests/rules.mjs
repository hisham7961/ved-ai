/* قواعد المالك تُقرأ في بايثون وفي جافاسكربت بالمعنى نفسه: node tests/rules.mjs
   رُصد ٢٠٢٦-١٢-٢٢: نمط يبدأ بـ (?i) يقبله بايثون، وأوقف بناء صور مشروعين كاملين لأن جافاسكربت رفضه. */
import assert from 'node:assert/strict'; import {spawnSync} from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {broken, rule} from '../motion/rules.mjs';
const root = fileURLToPath(new URL('..', import.meta.url));
const pats = ['(?i)(?<![A-Za-z])(?:foo|bar)(?![A-Za-z])', 'سل[ةه](?!\\w)', '\\bورد\\b', '(?:^|\\s)[وف]?زهر\\s+و\\s?ورد(?!\\w)', '[\\w-]+@', '\\W\\d+', 'أ|إ|آ', '(?i)فستان(?!.*غير)'];
const texts = ['FOO قبل', 'foobar', 'سلة المشتريات', 'سلةالورد', 'السله', 'ورد', 'الورد', 'ورد جوري', 'زهر و ورد', 'وزهر وورد', 'زهر ووردة', 'اسم-ما@', 'رقم 12', '12', 'إلى', 'فستان أبيض', 'فستان غير هذا', ''];
const home = path.join(root, 'studio-state'), own = fs.existsSync(home) ? fs.readdirSync(home).map((d) => path.join(home, d, 'rules.json')).filter((f) => fs.existsSync(f) && !f.includes(`${path.sep}products${path.sep}`)) : [];
for (const f of own) for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).never || []) { pats.push(r.re); if (r.allow) pats.push(r.allow); texts.push(...(r.why || '').split(/[.،؛]/)); }
const py = spawnSync('python3', ['-c', 'import json,re,sys\nd=json.load(sys.stdin)\nprint(json.dumps([[bool(re.search(p,t)) for t in d["texts"]] for p in d["pats"]]))'], {input: JSON.stringify({pats, texts}), encoding: 'utf8'}); assert.equal(py.status, 0, py.stderr);
JSON.parse(py.stdout).forEach((row, i) => row.forEach((want, k) => assert.equal(rule(pats[i]).test(texts[k]), want, `${pats[i].slice(0, 60)} على «${texts[k]}»`)));
assert.equal(broken('فُستَانـك جاهز', [{re: 'فستان', allow: 'جاهز', why: 'x'}]), undefined); assert.equal(broken('فُستَان', [{re: 'فستان', why: 'x'}]).why, 'x'); assert.equal(broken('أي نصّ', undefined), undefined); assert.throws(() => rule('('), /نمط لا يُقرأ/);
console.log(`سليم · ${pats.length} نمطاً على ${texts.length} نصّاً (${own.length} ملفات قواعد خاصة)`);
