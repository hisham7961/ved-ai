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
 *             "height": رقم اختياري لقصٍّ أعلى العنصر,
 *             "click": نصٌّ اختياري يُنقَر قبل الالتقاط داخل `selector`,
 *             "keep": قائمة تعابير — **إخفاء بقائمة سماح**}], "out":…}
 *
 * قواعد صندوق الوارد أعلاه خاصّة به. و`keep` عامٌّ لأي شاشة: كل نصّ ورقة
 * داخل القصّ **يُستبدل** إلا ما طابق أحد التعابير أو كان رقماً أو تاريخاً.
 * الفارق جوهري: الإخفاء بقائمة منعٍ يحمي ما تعرفه، وبقائمة سماحٍ يحمي ما
 * لا تعرفه كذلك — وهو ما يلزم في شاشة إعدادات تحمل أسماء المستخدمين.
 * والإخفاء يُعاد بعد كل نقرة، لأن الواجهة تعيد بناء القائمة فتعود البيانات.
 * ولا يُكتب في الخطة اسمُ عميل ولا رقمٌ ولا بريد: الأداة لا تعرفهم ولا تحتاجهم.
 */
const {chromium} = require('/opt/node-tools/node_modules/playwright');
const fs = require('fs');

const MASK = () => {
  let n = 0;
  document.querySelectorAll('.conversation--user').forEach(e => { n += 1; e.textContent = 'عميل ' + n; });
  /* الصورة الرمزية: حرفها مُخفى أصلاً، ولونها يُخفى معه. اللون يُسنَد لكل
     جهة اتصال فهو إشارة إليها، وهو كذلك خارج لوحة العلامة فيرفضه حارس
     الهوية (٠٫٦٪ من الإطار عند لقطة واحدة). رمادي محايد يحلّ الأمرين. */
  document.querySelectorAll('.conversation span.select-none').forEach(e => {
    e.textContent = 'ع';
    const chip = e.closest('[class*="rounded"]') || e.parentElement;
    if (chip) { chip.style.background = '#E2E6EC'; chip.style.color = '#64748B'; }
  });
  document.querySelectorAll('.conversation span.text-label-small').forEach(e => { e.textContent = '•••••'; });
  /* صورة الوجه المرفوعة: الإخفاء النصّي لا يراها، والتدقيق يقرأ innerText
     وحده. ظهرت صورة عميل حقيقية في صفحة جهات الاتصال (٢٠٢٦-١٢-٢١) فحُذفت
     اللقطة. الآن تُفرَّغ كل صورة ذات مصدر خارجي وتُترك مكانها حبّةً رمادية
     بالمقاس نفسه، فلا تنكسر البنية ولا يبقى وجه. */
  document.querySelectorAll('img').forEach(e => {
    const w = e.getBoundingClientRect().width;
    if (w < 12) return;                       // أيقونة صغيرة أو بكسل تتبّع
    const src = e.getAttribute('src') || '';
    if (/^data:image\/svg/.test(src)) return; // أيقونة متجهة مضمّنة
    e.removeAttribute('srcset');
    e.removeAttribute('src');
    e.setAttribute('alt', '');
    e.style.background = '#E2E6EC';
    e.style.borderRadius = '50%';
    /* لون الحبّة الحاضنة يُسنَد لكل جهة اتصال فهو إشارة إليها، كما في
       الصورة الحرفية. يُحيَّد معها لا بعدها. */
    const chip = e.closest('[class*="rounded"]') || e.parentElement;
    if (chip) { chip.style.background = '#E2E6EC'; chip.style.color = '#64748B'; }
    n += 1;
  });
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
  /* صورةٌ نجت من الإخفاء = لقطةٌ مرفوضة، مهما قال النصّ. */
  if (el) {
    for (const img of el.querySelectorAll('img')) {
      const src = img.getAttribute('src') || '';
      if (src && !/^data:image\/svg/.test(src) && img.getBoundingClientRect().width >= 12) {
        bad.push('صورة لم تُخفَ');
        break;
      }
    }
  }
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
  // المقاس من الخطة: شاشة إعدادات أعرض من ١٢٨٠ تُقصّ من يمينها بصمت.
  const c = await b.newContext({storageState: plan.state, locale: plan.locale || 'ar',
    viewport: {width: plan.width || 1280, height: plan.height || 900},
    deviceScaleFactor: 2});
  const p = await c.newPage();
  await p.goto(plan.url, {waitUntil: 'networkidle', timeout: 60000});
  await p.waitForTimeout(plan.settle || 3500);
  console.log('أُخفيت', await p.evaluate(MASK), 'جهة اتصال');
  /* `open` يفتح عنصراً واحداً قبل كل اللقطات — أُضيف ٢٠٢٦-١٢-٢١ لأن شاشات
     المحادثة المفتوحة (صندوق الردّ، أزرار الرأس) لا تُرى إلا بعد فتح بطاقة،
     و`click` داخل اللقطة يعمل **داخل** محدّدها لا قبله. والإخفاء يُعاد بعده
     لأن الواجهة تبني لوحاً جديداً. ولا يُلتقط متنُ المحادثة نفسه: حمولته
     رسائلُ عميل حقيقي، والإخفاء هنا مبنيّ لبطاقات القائمة لا لفقاعاتها. */
  if (plan.open) {
    await p.locator(plan.open).first().click({timeout: 10000})
           .catch(e => console.log('فتح فشل:', e.message));
    await p.waitForTimeout(plan.openSettle || 4000);
    await p.evaluate(MASK);
  }
  let saved = 0;
  for (const s of plan.shots) {
    if (s.click) {
      const tab = p.locator(s.selector).first().getByText(new RegExp(s.click)).first();
      if (await tab.count()) {
        await tab.click({timeout: 8000}).catch(e => console.log('  نقرة فشلت:', e.message));
        await p.waitForTimeout(2500);
        await p.evaluate(MASK);   // الواجهة أعادت البناء، فالإخفاء يُعاد
      } else { console.log('✕', s.name, '— لا عنصر نصّه', s.click); continue; }
    }
    if (s.keep) {
      await p.evaluate(({sel, keep}) => {
        const rx = keep.map(k => new RegExp(k));
        const root = document.querySelector(sel);
        if (!root) return;
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
        while (w.nextNode()) nodes.push(w.currentNode);
        for (const n of nodes) {
          const v = (n.nodeValue || '').trim();
          if (!v) continue;
          if (/^[\d\s•.,:/\-٠-٩]+$/.test(v)) continue;        // أرقام وتواريخ
          if (rx.some(r => r.test(v))) continue;
          n.nodeValue = '•••';
        }
      }, {sel: s.selector, keep: s.keep});
    }
    const bad = await p.evaluate(AUDIT, s.selector);
    if (bad.length) { console.log('✕', s.name, '— الحارس رفض:', JSON.stringify(bad.slice(0, 6))); continue; }
    const box = await p.locator(s.selector).first().boundingBox();
    if (!box) { console.log('✕', s.name, '— لا عنصر'); continue; }
    const clip = s.height ? {x: box.x, y: box.y, width: box.width, height: s.height} : box;
    await p.screenshot({path: plan.out + '/' + s.name + '.png', clip});
    /* بصمة الموضع تُكتب مع اللقطة: بدونها يعلن `check_shots.py` اللقطة
       **غير قابلة للفحص** ولا يعدّها ناجحة — ولقطات الجولة الأولى خرجت
       كلّها هكذا. الصفحة هنا تطبيقٌ لا مقال، فالنافذة هي القصّ نفسه. */
    const page = await p.evaluate(() => ({
      scrollY: Math.round(window.scrollY),
      viewport: window.innerHeight,
      docHeight: document.documentElement.scrollHeight,
    }));
    fs.writeFileSync(plan.out + '/' + s.name + '.meta.json', JSON.stringify({
      id: s.name, url: plan.url, zoom: 1,
      phrase: s.click || s.selector,
      scrollY: page.scrollY + Math.round(clip.y),
      viewport: Math.round(clip.height),
      docHeight: page.docHeight,
    }, null, 1) + '\n', 'utf8');
    console.log('✓', s.name, Math.round(clip.width) + '×' + Math.round(clip.height),
                '· بصمة', page.scrollY + Math.round(clip.y));
    saved += 1;
  }
  console.log('حُفظت', saved, 'من', plan.shots.length, '— ولم تُحفظ لقطة رفضها الحارس.');
  await b.close();
})().catch(e => {console.log('ERR', e.message); process.exit(1)});
