/* رمز QR المرسوم يفتحه الجوال أو يُوقف التصيير: الحقيقي يُقرأ برابطه، والزينة بثلاث زوايا توقف، والوجوه والشبكات ليست رموزاً.
   node tests/qr.mjs */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {painter} from '../motion/fast.mjs'; import {codes, bad} from '../motion/qr.mjs';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'qr-test-')), root = new URL('../motion/src/family/', import.meta.url).pathname;
const dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', pal = {vivid: '#1F5FD6', light: '#E6EEFB', ink: '#0A1F44', deep: '#0F2F6B', pop: '#F58220', on: '#FFFFFF'};
try {
  const entry = path.join(work, 'entry.ts');
  fs.writeFileSync(entry, `import * as I from ${JSON.stringify(root + 'index.ts')};
import {R, C, G, qr} from ${JSON.stringify(root + 'kit.ts')};
const card = (s: string, x = 540, y = 1000) => G(x, y, R(-170, -170, 340, 340, 20, '#FFFFFF') + G(-130, -130, s)), real = qr('https://example.com/', 260, '#0A1F44');
const u = 260 / 15, eye = (x: number, y: number) => R(x * u, y * u, 5 * u, 5 * u, 6, '#0A1F44') + R((x + 1) * u, (y + 1) * u, 3 * u, 3 * u, 0, '#FFFFFF') + R((x + 1.5) * u, (y + 1.5) * u, 2 * u, 2 * u, 0, '#0A1F44');
let fake = eye(0, 0) + eye(10, 0) + eye(0, 10); for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) if (!((x < 6 && y < 6) || (x > 8 && y < 6) || (x < 6 && y > 8)) && (x * 7 + y * 13 + x * y) % 3 === 0) fake += '<path d="M' + x * u + ' ' + y * u + 'h' + u + 'v' + u + 'h-' + u + 'z" fill="#0A1F44"/>';
const ball = (x: number, y: number) => G(x, y, C(0, 0, 60, '#0A1F44') + C(0, 0, 44, '#FFFFFF') + C(0, 0, 26, '#0A1F44')); let grid = ''; for (let i = 0; i < 90; i++) grid += R(180 + (i % 15) * 48, 700 + Math.floor(i / 15) * 48, 30, 30, 4, i % 4 ? '#D5DDEB' : '#0A1F44');
Object.assign(I.ART, {
  realcode: () => card(real),
  slidecode: (c: any) => card(real, 540 + Math.max(0, 2 - c.t) * 500),
  fakecode: () => card(fake),
  faces: () => R(120, 640, 840, 700, 30, '#FFFFFF') + ball(340, 860) + ball(740, 860) + grid,
});
export const frame = I.frame, layers = I.layers;`);
  const names = ['realcode', 'slidecode', 'fakecode', 'faces'], plan = {fps: 60, frames: 4 * 60 * names.length, lang: 'ar', palette: pal, logo: dot, logoOn: dot, brand: 'س', url: 'x', cues: names.map((_, i) => ({start: 4 * i, end: 4 * i + 4})),
    words: names.map((_, i) => [{w: 'سطر', s: 4 * i + .2}]), phrases: names.map((_, i) => ({t: 'سطر', s: 4 * i, e: 4 * i + 4})), captions: names.map(() => 'عنوان'), beats: names.map((art) => ({art, tone: 'vivid'}))};
  const found = codes(await painter(work, entry, plan, 1), plan), one = (n) => found.find((x) => x.name === n);
  assert.deepEqual(one('realcode')?.urls, ['https://example.com/'], 'الحقيقي يُقرأ برابطه'); assert.ok(!bad(one('realcode')));
  assert.deepEqual(one('slidecode')?.urls, ['https://example.com/'], 'رمز يدخل الشاشة ثم يستقرّ يُقرأ'); assert.ok(!bad(one('slidecode')));
  assert.ok(one('fakecode') && bad(one('fakecode')) && !one('fakecode').urls.length, 'الزينة توقف: ' + JSON.stringify(one('fakecode')));
  assert.equal(one('faces'), undefined, 'عينان وشبكة مربّعات ليست رمزاً');
  console.log('رموز QR: الحقيقي يُقرأ برابطه ولو دخل متحرّكاً، والزينة توقف التصيير، والعيون والشبكات لا تُحسب رمزاً');
} finally { fs.rmSync(work, {recursive: true, force: true}); }
