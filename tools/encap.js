/* يلتقط لقطات مقال إنجليزي من وثائق المشروع وفق وصف JSON.
   node tools/encap.js spec.json
   spec = { url, out, locale?, css?, shots:[{id, phrase, zoom?, sel?}] }
   `css` يُحقَن قبل الالتقاط: يخفي ما ليس من المادة (فقاعة دردشة الموقع
   مثلاً كانت تطبع على النصّ في كل لقطة)، ويضبط عرض المحتوى فلا يُقصّ
   أفقياً حين يمطّه `zoom` أعرض من نافذة الهاتف.
   كل لقطة تتمركز على أول ظهور للعبارة، لا آخرها. */
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  fs.mkdirSync(spec.out, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 693 },
                                   deviceScaleFactor: 3, locale: spec.locale || 'en' });
  const p = await ctx.newPage();
  await p.goto(spec.url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForTimeout(3000);
  for (const s of spec.shots) {
    if (spec.css) await p.addStyleTag({ content: spec.css });
    await p.evaluate(z => { document.documentElement.style.zoom = String(z); }, s.zoom || 1.55);
    await p.waitForTimeout(800);
    let ok = true;
    if (s.phrase) {
      ok = await p.evaluate(ph => {
        const el = [...document.querySelectorAll('li,p,h1,h2,h3,td,th,blockquote')]
          .find(e => e.innerText && e.innerText.includes(ph));
        if (!el) return false;
        const r = el.getBoundingClientRect();
        window.scrollBy(0, r.top + r.height / 2 - window.innerHeight / 2);
        return true;
      }, s.phrase);
    } else {
      await p.evaluate(() => window.scrollTo(0, 0));
    }
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${spec.out}/${s.id}.png` });
    // بصمة الموضع تُحفظ مع اللقطة: لقطتان من الرابط نفسه عند تمرير متقارب
    // تعرضان الكادر نفسه، ولا يكشف ذلك تشابهُ البكسلات في صفحة نصّية بيضاء.
    const where = await p.evaluate(() => ({
      scrollY: Math.round(window.scrollY),
      viewport: window.innerHeight,
      docHeight: document.documentElement.scrollHeight,
    }));
    fs.writeFileSync(`${spec.out}/${s.id}.meta.json`, JSON.stringify(
      { id: s.id, url: spec.url, zoom: s.zoom || 1.55, phrase: s.phrase || null, ...where }, null, 1));
    console.log(`${ok ? 'ok  ' : 'MISS'} ${s.id}`);
  }
  await ctx.close(); await b.close();
})();
