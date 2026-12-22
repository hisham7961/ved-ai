/* كلمة داخل الرسمة تُقرأ أو يُوقف التصيير: المقصوصة عند حافة الشاشة والمغطّاة طول مشهدها رفض، والسريعة والباهتة ملاحظة، والسليمة لا تُذكر.
   node tests/words.mjs */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {painter} from '../motion/fast.mjs'; import {words} from '../motion/words.mjs';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'words-test-')), root = new URL('../motion/src/family/', import.meta.url).pathname;
const dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', pal = {vivid: '#1F5FD6', light: '#E6EEFB', ink: '#0A1F44', deep: '#0F2F6B', pop: '#F58220', on: '#FFFFFF'};
try {
  const entry = path.join(work, 'entry.ts');
  fs.writeFileSync(entry, `import * as I from ${JSON.stringify(root + 'index.ts')};
import {R, T} from ${JSON.stringify(root + 'kit.ts')};
const board = '<rect x="240" y="860" width="600" height="220" fill="#FFFFFF"/>', word = (x: number, c = '#0A1F44') => T(x, 1000, 'مغلق للصيانة', 84, c, 'middle', 800);
Object.assign(I.ART, {
  goodword: () => board + word(540),
  cutword: () => word(-60, '#FFFFFF'),
  hidword: () => board + word(540) + '<rect x="200" y="880" width="420" height="180" fill="#F58220"/>',
  laterhid: (c: any) => board + word(540) + (c.t > 2 ? '<rect x="200" y="880" width="420" height="180" fill="#F58220"/>' : ''),
  quickword: (c: any) => board + (c.t > .5 && c.t < 1.1 ? word(540) : ''),
  paleword: () => board + word(540, '#D5DDEB'),
});
export const frame = I.frame, layers = I.layers;`);
  const names = ['goodword', 'cutword', 'hidword', 'laterhid', 'quickword', 'paleword'], plan = {fps: 60, frames: 4 * 60 * names.length, lang: 'ar', palette: pal, logo: dot, logoOn: dot, brand: 'س', url: 'x', cues: names.map((_, i) => ({start: 4 * i, end: 4 * i + 4})),
    words: names.map((_, i) => [{w: 'سطر', s: 4 * i + .2}]), phrases: names.map((_, i) => ({t: 'سطر', s: 4 * i, e: 4 * i + 4})), captions: names.map(() => 'عنوان'), beats: names.map((art) => ({art, tone: 'vivid'}))};
  const kit = await painter(work, entry, plan, .5), found = words(kit, plan), of = (n) => found.filter((x) => x.name === n), one = (n) => { const l = of(n); assert.equal(l.length, 1, `${n}: ${JSON.stringify(l)}`); return l[0]; };
  assert.equal(of('goodword').length, 0, 'الكلمة الظاهرة لا تُذكر');
  assert.equal(of('laterhid').length, 0, 'لافتة قُرئت ثم غُطّيت عمداً ليست عيباً');
  const cut = one('cutword'), hid = one('hidword'), quick = one('quickword'), pale = one('paleword');
  assert.ok(cut.stop && /مقصوصة/.test(cut.why), 'المقصوصة عند الحافة توقف: ' + cut.why);
  assert.ok(hid.stop && /مغطّاة/.test(hid.why), 'المغطّاة طول المشهد توقف: ' + hid.why);
  assert.ok(!quick.stop && /فقط/.test(quick.why), 'السريعة ملاحظة: ' + quick.why);
  assert.ok(!pale.stop && /تباين/.test(pale.why), 'الباهتة ملاحظة: ' + pale.why);
  console.log('كلمات الرسمة: المقصوصة والمغطّاة توقفان، والسريعة والباهتة ملاحظة، والسليمة لا تُذكر');
} finally { fs.rmSync(work, {recursive: true, force: true}); }
