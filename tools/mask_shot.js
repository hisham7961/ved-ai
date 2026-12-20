/* يلتقط شاشة من المنتج بإخفاءٍ **بالبنية** ثم **بتحقّقٍ بعده**.
 *
 * الدرس ٥٧: الإخفاء بقائمة أسماء يحمي ما تعرفه فقط. وجولة ٢٠٢٦-١٢-٢٠ أثبتت
 * أن الإخفاء بالبنية وحده لا يكفي كذلك: استبدلتُ أسماء جهات الاتصال فبقيت
 * **أحرف الصور الرمزية** ومعرّف تيليجرام ومعاينات الرسائل. فالقاعدة صارت
 * ثلاثية: تُستبدل كل حمولة نصّية داخل البطاقة إلا ما يُسمح به صراحةً، ثم
 * **يُقرأ النصّ الظاهر داخل القصّ نفسه** فإن بقي فيه ما يُعرِّف أحداً لم
 * تُحفظ اللقطة. الإخفاء يُقاس ولا يُفترض.
 *
 *   node tools/mask_shot.js plan.json
 *
 * plan.json: {"url":…, "state":…, "shots":[{"name":…, "selector":…,
 *             "height": رقم اختياري لقصٍّ أعلى العنصر}], "out":…}
 * ولا يُكتب في الخطة اسمُ عميل ولا رقمٌ ولا بريد: الأداة لا تعرفهم ولا تحتاجهم.
 */
const {chromium} = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');

const MASK = () => {
  let n = 0;
  document.querySelectorAll('.conversation--user').forEach(e => { n += 1; e.textContent = 'عميل ' + n; });
  document.querySelectorAll('.conversation span.select-none').forEach(e => { e.textContent = 'ع'; });
  document.querySelectorAll('.conversation span.text-label-small').forEach(e => { e.textContent = '•••••'; });
  document.querySelectorAll('.conversation').forEach(card => {
    const w = document.createTreeWalker(card, NodeFilter.SHOW_TEXT), nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    for (const x of nodes) {
      const s = (x.nodeValue || '').trim();
      if (!s) continue;
      if (/^\d+[dhm]( • \d+[dhm])?$/.test(s)) continue;      // طابع زمني
      if (/^(عميل \d+|ع|•••••)$/.test(s)) continue;           // ما أُبدل أعلاه
      x.nodeValue = 'رسالة تجريبية';
    }
  });
  const PHONE = /\+?\d[\d\s\-()]{7,}/g, MAIL = /[\w.+-]+@[\w.-]+\.\w+/g;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), t = [];
  while (w.nextNode()) t.push(w.currentNode);
  for (const x of t) x.nodeValue = x.nodeValue.replace(PHONE, '+٩٦٦ ٥٠ ××× ××××')
                                              .replace(MAIL, 'demo@example.com');
  return n;
};

const AUDIT = (sel) => {
  const el = document.querySelector(sel);
  const txt = el ? el.innerText : '';
  const bad = [];
  if (/\+?\d[\d\s\-()]{7,}/.test(txt)) bad.push('رقم');
  if (/[\w.+-]+@[\w.-]+\.\w+/.test(txt.replace(/demo@example\.com/g, ''))) bad.push('بريد');
  if (/@[A-Za-z0-9_]{4,}/.test(txt)) bad.push('معرّف');
  for (const line of txt.split('\n')) {
    const s = line.trim();
    if (/^[A-Za-z][A-Za-z\s.'-]{2,30}$/.test(s) && s.split(/\s+/).length <= 3) bad.push('نصّ لاتيني حرّ: ' + s);
    if (/^[\u0621-\u064A]{1,3}$/.test(s) && s !== 'ع') bad.push('حرفا صورة: ' + s);
  }
  return bad;
};

(async () => {
  const plan = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  if (!/^https:\/\//.test(plan.url)) throw new Error('استعمل رابط https نظيفاً');
  fs.mkdirSync(plan.out, {recursive: true});
  const b = await chromium.launch({args: ['--no-sandbox']});
  const c = await b.newContext({storageState: plan.state, locale: plan.locale || 'ar',
    viewport: {width: 1280, height: 900}, deviceScaleFactor: 2});
  const p = await c.newPage();
  await p.goto(plan.url, {waitUntil: 'networkidle', timeout: 60000});
  await p.waitForTimeout(plan.settle || 3500);
  console.log('أُخفيت', await p.evaluate(MASK), 'جهة اتصال');
  let saved = 0;
  for (const s of plan.shots) {
    const bad = await p.evaluate(AUDIT, s.selector);
    if (bad.length) { console.log('✕', s.name, '— الحارس رفض:', JSON.stringify(bad.slice(0, 6))); continue; }
    const box = await p.locator(s.selector).first().boundingBox();
    if (!box) { console.log('✕', s.name, '— لا عنصر'); continue; }
    const clip = s.height ? {x: box.x, y: box.y, width: box.width, height: s.height} : box;
    await p.screenshot({path: plan.out + '/' + s.name + '.png', clip});
    console.log('✓', s.name, Math.round(clip.width) + '×' + Math.round(clip.height));
    saved += 1;
  }
  console.log('حُفظت', saved, 'من', plan.shots.length, '— ولم تُحفظ لقطة رفضها الحارس.');
  await b.close();
})().catch(e => {console.log('ERR', e.message); process.exit(1)});
