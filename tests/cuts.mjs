/* عند القصّة بين مشهدين لا يُقرأ عنوانان ولا منطوقان فوق بعض: نصّ المشهد السابق يخرج قبل أن يدخل نصّ التالي.
   الفحص بالصورة لا بالكود: نبدّل نصّ المشهد السابق ونقارن البكسلات.   node tests/cuts.mjs */
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {painter, raster} from '../motion/fast.mjs';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'cuts-')), dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const pal = {vivid: '#1F5FD6', light: '#E8F0FE', ink: '#0A2846', on: '#FFFFFF', pop: '#F58220', soft: '#9DBDF3', deep: '#123A85'};
const film = (title, say) => ({fps: 60, frames: 480, lang: 'ar', skin: 'lynomia', palette: pal, logo: dot, logoOn: dot, ratio: 1, brand: 'س', url: 'x.com', cues: [{start: 0, end: 4}, {start: 4, end: 8}], words: [[{w: 'الرف', s: .2}, {w: 'تبشر', s: .6}, {w: 'البنت', s: 1}], [{w: 'الرف', s: 4.2}, {w: 'تبشر', s: 4.6}, {w: 'البنت', s: 5}]],
  phrases: [{t: say, s: 0, e: 3.98}, {t: 'سطر المشهد الثاني', s: 4, e: 8}], captions: [title, 'عنوان ثانٍ'], beats: [{art: 'teddyback', tone: 'vivid'}, {art: 'teddyback', tone: 'light'}]});
try {
  const a = film('مفاتيح على المقاس', 'أول سطر منطوق'), b = film('رسالة بلا جواب', 'كلام غيره تماماً'), kit = await painter(work, undefined, a, 1 / 3);
  const px = (p, t) => raster(kit.svg(kit.mod.frame(p, t)), kit.font, 360).pixels, gap = (t) => { const x = px(a, t), y = px(b, t); let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 24) n++; return n; };
  assert.ok(gap(3.5) > 400, 'قبل القصّة يُقرأ نصّ المشهد السابق'); assert.equal(gap(4.17), 0, 'بعد سدس ثانية لا يبقى من نصّ السابق شيء'); assert.equal(gap(4.4), 0);
  console.log('لا عنوانان ولا منطوقان فوق بعض عند القصّة');
} finally { fs.rmSync(work, {recursive: true, force: true}); }
