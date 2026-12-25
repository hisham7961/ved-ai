/* node shot.mjs page.html out.png [w h] [خيارات]
   يصوّر الصفحة بمقاس 1080×1350 على ضعفي الدقّة (2160×2700)، ثم يفحصها ويخرج بـ ١ مع سبب كل رفض. الصورة تُكتب في الحالتين لتُرى.

   ما يُرفض: كلام معلّم بـ data-t يخرج عن الإطار، أو سطر تلمس نقاطه السطر تحته أو تكاد تلمس لوحة ملوّنة أو الشعار، أو أصغر من الحدّ، أو تباينه ضعيف على خلفيته الفعلية، أو سطر آخره حرف جر وحيد،
   أو صورة لم تُحمَّل، أو شارة متجر بلا أختها، أو شعار على لوحة، أو كلام تمنعه product_rules.py وlint_copy.py.

     --project P        مشروع العمل: تُطبَّق قواعد كلامه، وتلزم الشارتان إن كان له app في family.json (أو <html data-project="P">)
     --kind K           slide شريحة وسط كاروسيل، وcover غلاف، وlayer لوح كلام فوق فيلم: لا تلزمها الشارتان (أو <html data-kind="slide">)
     --products a,b     منتجات الصورة: تُفحص جملها اللازمة والممنوعة (أو <html data-products="a,b">)
     --no-check         تصوير بلا فحص، كما كان */
import {createRequire} from 'node:module'; import {spawnSync} from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const repo = [process.env.STUDIO_ROOT, fileURLToPath(new URL('../', import.meta.url)), process.cwd(), '/home/user/ved-ai'].find((d) => d && fs.existsSync(path.join(d, 'lint_copy.py')));
if (!repo) throw new Error('لا أجد مستودع الاستوديو. شغّلني من داخله، أو اكتب مساره في STUDIO_ROOT.');
const {chromium} = createRequire(path.join(repo, 'x.js'))('playwright');
const argv = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < argv.length; i++) if (argv[i] === '--no-check') opt.off = true; else if (/^--(project|kind|products)$/.test(argv[i])) opt[argv[i].slice(2)] = argv[++i]; else if (argv[i].startsWith('--')) throw new Error(`خيار غير معروف: ${argv[i]}`); else rest.push(argv[i]);
const [html, out, w = 1080, h = 1350] = rest, b = await chromium.launch(), p = await b.newPage({viewport: {width: +w, height: +h}, deviceScaleFactor: 2});

/* الحدود على عرض 1080، معايَرة على كل البوستات والشرائح المعتمدة ٢٠٢٦-١٢-٢٣: الهدف ٣٨، وأصغر ما اعتُمد من كل نوع هو الحدّ.
   والتباين 4.5 و3 للكبير على الكلام الغامق بلا استثناء. الكلام الفاتح على لون مشبع (برتقالي، أزرق) اعتُمد حتى 2.14، فما تحت
   4.5 و3 منه تنبيه، والرفض تحت 2.1. وأضعف عُشر الحروف لا ينزل عن 1.7 (أقلّ المعتمد 1.81).
   والمسافة بين سطرين حبراً لحبر: أقلّ ما اعتُمد 11.5، فالرفض تحت 6 والتنبيه تحت 11 (٢٠٢٦-١٢-٢٥).
   وبين السطر ولوحة ملوّنة أو شعار بجانبه: أقلّ ما اعتُمد 9، والمردود 7 و5، فالرفض تحت 8 والتنبيه تحت 14. */
const SIZE = {text: 36, latin: 32, list: 30, tag: 28}, LARGE = 66, BOLD = 52, RATIO = 4.5, RATIO_LARGE = 3, LIGHT = 2.1, FAINT = 1.7, GAP = 6, CLOSE = 11, EDGE = 8, NEAR = 14;
const HANG = new Set('من في على عن إلى الى مع حتى بلا ب بـ ل لـ و'.split(' '));

/* الخلفية في CSS لا ينتظرها goto: تُحمَّل وتُفكّ قبل التصوير، وإلا خرجت الصورة بلا مشهد حين يزدحم الجهاز */
const bad = []; p.on('requestfailed', (r) => bad.push(r.url())); await p.goto('file://' + path.resolve(html)); await p.evaluate(() => document.fonts.ready);
const lost = await p.evaluate(async () => { const u = new Set(); for (const e of document.querySelectorAll('*')) for (const m of getComputedStyle(e).backgroundImage.matchAll(/url\("([^"]+)"\)/g)) u.add(m[1]); for (const i of document.images) u.add(i.src); const r = await Promise.all([...u].map(async (s) => { const i = new Image(); i.src = s; try { await i.decode(); return ''; } catch { return s; } })); return r.filter(Boolean); });
bad.push(...lost); await p.waitForTimeout(250);
const over = await p.evaluate(() => [...document.querySelectorAll('[data-t]')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 40), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), getComputedStyle(e).fontFamily.split(',')[0], [...document.fonts].filter((f) => f.status === 'loaded').length]; }));
await p.screenshot({path: out});

/* سطور الكلام كما يراها القارئ: كل سطر بكلماته ومستطيله وأصغر حرف فيه */
const read = () => {
  const lines = []; let n = 0;
  for (const e of document.querySelectorAll('[data-t]')) {
    if (e.parentElement.closest('[data-t]')) continue;
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), own = []; let t; n++;
    while ((t = walk.nextNode())) for (const m of t.data.matchAll(/\S+/g)) {
      const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length); const r = g.getBoundingClientRect(); if (!r.width) continue;
      const s = getComputedStyle(t.parentElement); let k = 1, tag = false;
      for (let a = t.parentElement; a; a = a.parentElement) { const x = getComputedStyle(a).transform; if (x !== 'none') { const d = new DOMMatrix(x); k *= Math.sqrt(Math.abs(d.a * d.d - d.b * d.c)); } }
      for (let a = t.parentElement; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (parseFloat(c.borderRadius) >= 10 && (parseFloat(c.borderTopWidth) || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none')) { tag = a.offsetHeight < 4.5 * parseFloat(s.fontSize); break; } }
      const word = {t: m[0], l: r.left, r: r.right, top: r.top, b: r.bottom, px: parseFloat(s.fontSize) * k, fat: +s.fontWeight >= 700, tag}, last = own.at(-1);
      if (last && word.top + word.b > 2 * last.top && word.top + word.b < 2 * last.b) { last.words.push(word); for (const [q, f] of [['l', Math.min], ['top', Math.min], ['r', Math.max], ['b', Math.max]]) last[q] = f(last[q], word[q]); } else own.push({...word, words: [word]});
    }
    own.forEach((x, i) => lines.push({el: n, text: x.words.map((y) => y.t).join(' '), l: x.l, r: x.r, top: x.top, b: x.b, px: Math.min(...x.words.map((y) => y.px)), fat: x.words.every((y) => y.fat), tag: x.tag, end: i === own.length - 1}));
  }
  const pics = [...document.querySelectorAll('img')].map((i) => i.getBoundingClientRect()).map((r) => ({l: r.left, r: r.right, top: r.top, b: r.bottom}));
  const apps = [...document.querySelectorAll('[data-app]')].map((a) => { const r = a.getBoundingClientRect(); return {id: a.dataset.app, h: r.height, l: r.left, r: r.right, top: r.top, b: r.bottom}; });
  /* لوحة خلف الشعار: لون أو تدرّج مستقيم أصغر من الصفحة تحت مركزه. الهالة الشعاعية الناعمة ليست لوحة */
  const plates = [...document.querySelectorAll('img')].filter((i) => /logo|\/library\//i.test(i.src)).flatMap((i) => { const r = i.getBoundingClientRect();
    return document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).filter((e) => { const s = getComputedStyle(e), q = e.getBoundingClientRect();
      return e !== i && q.width < innerWidth * .8 && q.height < innerHeight * .5 && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || /^(linear-gradient|url)/.test(s.backgroundImage)); }).map(() => i.src.split('/').at(-1)); });
  return {lines, pics, apps, plates, ...document.documentElement.dataset};
};

/* التباين من بكسلات الصورة نفسها: صورة بالكلام، وصورة بلاه (وظلّه باقٍ لأنه من الخلفية)، وقناع الحروف وحدها */
const NOTEXT = '[data-t],[data-t] *{color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important}';
const GLYPHS = 'html,body{background:#fff!important}body *{visibility:hidden!important}[data-t],[data-t] *{visibility:visible!important;color:#000!important;-webkit-text-fill-color:#000!important;background:none!important;border-color:transparent!important;box-shadow:none!important;text-shadow:none!important;filter:none!important}[data-t] img,[data-t] svg{visibility:hidden!important}';
async function contrast(lines) {
  const take = async (css) => { const s = css && await p.addStyleTag({content: css}); const f = await p.screenshot({omitBackground: true}); if (s) await s.evaluate((x) => x.remove()); return f.toString('base64'); };
  const shots = [await take(''), await take(NOTEXT), await take(GLYPHS)], page = await b.newPage();
  const got = await page.evaluate(async ({shots, lines, w}) => {
    const read = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d', {willReadFrequently: true}); c.drawImage(i, 0, 0); return c; };
    const [full, bare, mask] = await Promise.all(shots.map(read)), k = full.canvas.width / w, W = full.canvas.width, H = full.canvas.height;
    const lin = Array.from({length: 256}, (_, v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), lum = (d, i) => .2126 * lin[d[i]] + .7152 * lin[d[i + 1]] + .0722 * lin[d[i + 2]];
    return lines.map((q) => {
      const x = Math.max(0, Math.floor(q.l * k)), y = Math.max(0, Math.floor(q.top * k)), a = Math.min(W, Math.ceil(q.r * k)) - x, c = Math.min(H, Math.ceil(q.b * k)) - y; if (a < 2 || c < 2) return null;
      const [A, B, M] = [full, bare, mask].map((z) => z.getImageData(x, y, a, c).data), r = []; let clear = 0, light = 0;
      for (let i = 0; i < M.length; i += 4) if (M[i] < 40) { if (B[i + 3] < 200) { clear++; continue; } const f = lum(A, i), g = lum(B, i); light += f > g ? 1 : -1; r.push((Math.max(f, g) + .05) / (Math.min(f, g) + .05)); }
      if (clear > r.length || r.length < 20) return null;
      r.sort((m, n) => m - n); return {mid: r[r.length >> 1], low: r[Math.floor(r.length * .1)], light: light > 0};   // وسيط الحروف، وأضعف عُشرها: الكلمة التي تقع على عرق رخام أو بقعة ضوء
    });
  }, {shots, lines, w: +w}); await page.close(); return got;
}

/* المسافة حبراً لحبر، بالنقاط والتشكيل: سطر وسطر، وسطر وحبّة ملوّنة أو شعار بجانبه. نقطة ياء لمست السطر تحتها ردّت خمسة أعمال، ونقطة أو شدّة
   كادت تلمس حبّة ردّت أربعة، والمستطيلات لا تراها. كل سطر بلون من ثلاثة على أسود، والجار بلون غير لون جاره، ولكل لوحة لونها بشكلها المائل المدوّر، وعدّها من 1 لأن طرف حرف أزرق يساوي لون الصفر،
   والشعار رمادي بشفافيته، فتُقاس المسافات كلها من صورة واحدة. تعيد [السطر، جاره، المسافة على عرض 1080، ونوع الجار إن لم يكن سطراً] */
async function touching(k) {
  const {pairs, plates} = await p.evaluate((near) => {
    const L = []; for (const e of document.querySelectorAll('[data-t]')) {
      if (e.parentElement.closest('[data-t]')) continue; const own = [], walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t;
      while ((t = walk.nextNode())) for (const m of t.data.matchAll(/\S+/g)) { const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length); const r = g.getBoundingClientRect(); if (!r.width) continue;
        const last = own.at(-1); if (last && r.top + r.bottom > 2 * last.top && r.top + r.bottom < 2 * last.b) { last.g.push(g); last.text += ' ' + m[0]; last.l = Math.min(last.l, r.left); last.r = Math.max(last.r, r.right); last.top = Math.min(last.top, r.top); last.b = Math.max(last.b, r.bottom); } else own.push({g: [g], text: m[0], l: r.left, r: r.right, top: r.top, b: r.bottom}); }
      L.push(...own); }
    const by = (x, y) => { const v = near + .2 * Math.max(x.b - x.top, y.b - y.top); return x.l - near < y.r && y.l - near < x.r && x.top - v < y.b && y.top - v < x.b; }, plain = ({l, r, top, b, c, text}) => ({l, r, top, b, c, text}), out = [];
    L.forEach((x, i) => { const used = L.slice(0, i).filter((y) => by(x, y)).map((y) => y.c); x.c = [0, 1, 2].find((c) => !used.includes(c)) ?? 3; });
    for (const c of [0, 1, 2]) CSS.highlights.set('gap' + c, new Highlight(...L.filter((x) => x.c === c).flatMap((x) => x.g)));
    L.forEach((x, i) => L.slice(i + 1).forEach((y) => { if (x.c < 3 && y.c < 3 && by(x, y)) out.push([plain(x), plain(y)]); }));
    /* اللوحة ما له لون أو تدرّج ظاهر حتى حافّته، فالظلّ المتلاشي وخلفية الصفحة ليسا منها. ولوحة السطر نفسه، تحويه أو تحته، لا تُحسب عليه */
    const seen = (c) => +(c.match(/(?:,[^,]*,[^,]*,|\/)\s*([\d.]+)/)?.[1] ?? 1) >= .3, solid = (s) => seen(s.backgroundColor) || /gradient/.test(s.backgroundImage) && s.backgroundImage.match(/[a-z]+\([^()]*\)/g)?.every(seen);
    const P = [...document.querySelectorAll('body *')].flatMap((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e), logo = e.matches('img') && /logo|\/library\//i.test(e.src);
      return r.width * r.height && s.visibility === 'visible' && (logo || solid(s) && (r.width < .9 * innerWidth || r.height < .9 * innerHeight)) ? [{e, logo, l: r.left, r: r.right, top: r.top, b: r.bottom}] : []; });
    let plates = 1; for (const x of L) if (x.c < 3) for (const q of P) {
      const v = near + .35 * (x.b - x.top), box = {l: Math.max(q.l, x.l - near), r: Math.min(q.r, x.r + near), top: Math.max(q.top, x.top - v), b: Math.min(q.b, x.b + v)};
      if (box.l >= box.r || box.top >= box.b || !q.logo && (x.g.some((g) => q.e.contains(g.startContainer)) || document.elementsFromPoint((x.l + x.r) / 2, (x.top + x.b) / 2).includes(q.e))) continue;
      q.e.dataset.gap ??= plates++; out.push([plain(x), {...box, n: +q.e.dataset.gap, logo: q.logo, kind: q.logo ? 'الشعار' : 'لوحة ملوّنة', text: q.e.textContent.trim().replace(/\s+/g, ' ')}]); }
    return {pairs: out, plates};
  }, 14 / k);
  if (!pairs.length) return [];
  const css = await p.addStyleTag({content: GLYPHS.replaceAll('#fff', '#000').replaceAll('color:#000', 'color:transparent').replace('[data-t],', '[data-t],[data-gap],') + ['red', 'lime', 'blue'].map((c, i) => `::highlight(gap${i}){color:${c}!important;-webkit-text-fill-color:${c}!important}`).join('')
    + Array.from({length: plates}, (_, i) => `[data-gap="${i}"]{background:rgb(${i % 30},${i / 30 | 0},60)!important}`).join('') + 'img[data-gap]{background:none!important;filter:brightness(0) invert(.35)!important}'}), shot = (await p.screenshot()).toString('base64');
  await css.evaluate((x) => x.remove()); await p.evaluate(() => { CSS.highlights.clear(); for (const e of document.querySelectorAll('[data-gap]')) e.removeAttribute('data-gap'); }); const page = await b.newPage();
  const got = await page.evaluate(async ({shot, pairs, w}) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + shot; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext('2d', {willReadFrequently: true}); c.drawImage(i, 0, 0); const s = i.width / w;
    return pairs.map(([x, y]) => {
      const em = .35 * Math.max(x.b - x.top, y.kind ? 0 : y.b - y.top), X = Math.max(0, Math.floor((Math.min(x.l, y.l) - 8) * s)), Y = Math.max(0, Math.floor((Math.min(x.top, y.top) - em) * s)), W = Math.min(i.width, Math.ceil((Math.max(x.r, y.r) + 8) * s)) - X, H = Math.min(i.height, Math.ceil((Math.max(x.b, y.b) + em) * s)) - Y, D = c.getImageData(X, Y, W, H).data;
      const ink = (q, n) => !q.kind ? D[n + q.c] > 110 : q.logo ? D[n] > 38 && D[n] < 100 && D[n] === D[n + 1] && D[n] === D[n + 2] : D[n] === q.n % 30 && D[n + 1] === (q.n / 30 | 0) && D[n + 2] === 60;
      const has = (q, a, b) => { const u = (b + Y) / s, v = (a + X) / s; return ink(q, 4 * (b * W + a)) && u > q.top - em && u < q.b + em && v > q.l - 8 && v < q.r + 8; }, d = new Float32Array(W * H).fill(1e6);
      for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const n = b * W + a; if (has(y, a, b)) d[n] = 0; else { if (a) d[n] = Math.min(d[n], d[n - 1] + 1); if (b) { d[n] = Math.min(d[n], d[n - W] + 1); if (a) d[n] = Math.min(d[n], d[n - W - 1] + 1.414); if (a < W - 1) d[n] = Math.min(d[n], d[n - W + 1] + 1.414); } } }
      let least = 1e6; for (let b = H - 1; b >= 0; b--) for (let a = W - 1; a >= 0; a--) { const n = b * W + a; if (a < W - 1) d[n] = Math.min(d[n], d[n + 1] + 1); if (b < H - 1) { d[n] = Math.min(d[n], d[n + W] + 1); if (a) d[n] = Math.min(d[n], d[n + W - 1] + 1.414); if (a < W - 1) d[n] = Math.min(d[n], d[n + W + 1] + 1.414); } if (d[n] < least && has(x, a, b)) least = d[n]; }
      return [x.text, y.text, least / s, y.kind];
    });
  }, {shot, pairs, w: +w}); await page.close(); return got.filter((g) => g[2] < 1e5).map(([x, y, d, kind]) => [x, y, d * k, kind]);
}

/* قواعد الكلام القائمة، بلا نسخها هنا */
const WORDS = `
import json, sys
sys.path.insert(0, sys.argv[1])
import lint_copy as L, product_rules as R, publish as P, os
os.chdir(sys.argv[1]); d = json.load(sys.stdin); out = []; rules = L.owner_rules(d['project']) if d['project'] else None
for t in d['texts']:
    L.check_caption(t, 'الكلام', out)
    hit = P.promise(t)
    if hit: out.append(('إنذار', 'الكلام', f'{hit[1]} «{hit[0]}»: اكتب ما يفعله المنتج', t))
    for why in (L.brand_slip(t) and f'اسم العلامة «{L.brand_slip(t)}»', L.gender_slip(t) and f'«{L.gender_slip(t)}» تذكير وتأنيث', L.gender_slips(t) and f'«{L.gender_slips(t)[0]}» عدد ومعدود', rules and L.forbidden(t, rules) and 'قاعدة المالك: ' + L.forbidden(t, rules)):
        if why: out.append(('رفض', 'الكلام', why, t))
out = [('إنذار', *x[1:]) if x[2].startswith('فعل لازم') else x for x in out]        # قاعدة للمنطوق، و«يوصله كود» على الصورة مفهومة ومعتمدة
units = [('الكلام', t) for t in d['texts']]; ids = [x for x in d['products'] if x]
out += R.faults(ids, units) if ids else [x for x in R.faults(['-'], units, every=False) if x[0] == 'رفض']
print(json.dumps(out, ensure_ascii=False))
`;
/* -I: مجلد المشاهد فيه ملفات بأسماء مكتبات، فلا يُستورد منها شيء */
const texts = (lines) => Object.values(Object.groupBy(lines, (x) => x.el)).map((g) => g.map((x) => x.text).join(' '));
function words(lines, project, products) {
  const r = spawnSync('python3', ['-I', '-c', WORDS, repo], {cwd: repo, input: JSON.stringify({texts: texts(lines), project, products}), encoding: 'utf8'});
  if (r.status !== 0) return [['رفض', '', `تعذّر فحص الكلام: ${(r.stderr || String(r.error)).trim().split('\n').at(-1)}`, '']];
  return JSON.parse(r.stdout);
}

async function check() {
  const no = [], note = [], k = 1080 / Math.min(+w, +h), page = await p.evaluate(read), {lines, apps} = page, project = opt.project || page.project || '', kind = opt.kind || page.kind || '';
  if (page.plates.length) no.push(`الشعار على لوحة (${[...new Set(page.plates)].join('، ')}): قاعدة المالك أن الشعار مفرّغ دائماً. احذف اللوحة وهدّئ المشهد خلفه، أو ضعه على منطقة تناسب لونه.`);
  if (!lines.length && !apps.length) return {no, note};                    // خامة أو لوح بلا كلام معلّم
  const say = (x) => `«${x.text.slice(0, 40)}»`, link = (x) => /^\S+\.[a-z]{2,}(\/\S*)?$/i.test(x.text), row = (x) => new Set(lines.filter((y) => Math.abs(y.px - x.px) < .5 && !y.tag && !link(y)).map((y) => y.el)).size >= 3;
  lines.forEach((x, i) => {
    const slack = .15 * x.px, off = [[-x.l, 'اليسار'], [x.r - w, 'اليمين'], [-x.top - slack, 'الأعلى'], [x.b - h - slack, 'الأسفل']].filter(([d]) => d > 1);
    for (const [d, side] of off) no.push(`يخرج عن الإطار من ${side} بـ ${Math.ceil(d)} بكسل: ${say(x)}. صغّره أو اكسر السطر.`);
    const least = x.tag || link(x) ? SIZE.tag : !/[\u0600-\u06FF]/.test(x.text) ? SIZE.latin : row(x) ? SIZE.list : SIZE.text, px = x.px * k;
    if (px < least - .05) no.push(`حرف صغير ${px.toFixed(1)} والحدّ ${least} على عرض 1080: ${say(x)}. كبّره أو اختصر الكلام.`);
    const word = x.text.split(' ').at(-1).replace(/[\u064B-\u0652]/g, ''), under = (y) => y && y.top < x.b + 1.5 * x.px && y.b > x.top && y.l < x.r && y.r > x.l;
    const next = lines[i + 1], leads = x.end && (page.pics.some(under) || (next?.el !== x.el && under(next) && next.px > 1.15 * x.px));   // تمهيد صغير يكمله شعار أو سطر أكبر تحته: قصد لا كسرة
    if (HANG.has(word) && x.text !== word && !leads) no.push(`سطر آخره «${word}» وحيدة: ${say(x)}. انقلها إلى أول السطر التالي بمسافة ثابتة (&nbsp;).`);
  });
  /* 9:16: واجهة المنصّة فوق صورتنا. لوح الفيلم: ٣٤٠ تحت وعمود الأزرار. والستوري: ٢٥٠ فوق وتحت. تنبيه يُنظر إليه لا رفض: الخلفية تملأ الإطار، والكلام وحده يُحمى */
  if (+h / +w > 1.7) {
    const layer = kind === 'layer', low = h - (layer ? 340 : 250) / k, high = 250 / k, all = [...lines.map((x) => ({...x, what: say(x)})), ...apps.map((x) => ({...x, what: 'شارة ' + (x.id === 'PLAY' ? 'Google Play' : 'App Store')}))];
    for (const x of all) {
      const side = x.b > low ? 'أسفل' : !layer && x.top < high ? 'أعلى' : layer && x.r > w - 130 / k && x.b > h * .5 ? 'عمود الأزرار على يمين' : '';
      if (side) note.push(`قد تغطيه واجهة المنصّة (${side} الشاشة): ${x.what}.`);
    }
  }
  const ratio = await contrast(lines);
  lines.forEach((x, i) => {
    const px = x.px * k, big = px >= LARGE || (x.fat && px >= BOLD), need = big ? RATIO_LARGE : RATIO, least = ratio[i]?.light ? LIGHT : need;
    if (ratio[i] === null) return;
    if (ratio[i].mid < 1.05) no.push(`لا يظهر: ${say(x)}. تحت عنصر آخر، أو بلون خلفيته.`);
    else if (ratio[i].mid < least) no.push(`تباين ضعيف ${ratio[i].mid.toFixed(2)} والحدّ ${least}: ${say(x)}. غمّق الكلام أو هدّئ ما خلفه.`);
    else if (ratio[i].low < FAINT) no.push(`جزء من السطر يضيع في خلفيته (${ratio[i].low.toFixed(2)} والحدّ ${FAINT}): ${say(x)}. هدّئ ما خلفه أو انقله.`);
    else if (ratio[i].mid < need) note.push(`تباين ${say(x)} هو ${ratio[i].mid.toFixed(2)} والأفضل ${need}: مقبول لكلام فاتح على لون مشبع، وانظر إليه بحجم الموبايل.`);
    x.ratio = ratio[i];
  });
  if (ratio.includes(null)) note.push(`تباين ${ratio.filter((r) => r === null).length} سطر لم يُقس: خلفيته شفافة هنا، فيُحكم عليه فوق مشهده.`);
  const gaps = await touching(k); for (const [x, y, d, kind] of gaps) {
    const [least, close] = kind ? [EDGE, NEAR] : [GAP, CLOSE], tight = d < least; if (d >= close) continue;
    (tight ? no : note).push(`${kind ? `سطر ${tight ? 'يلاصق' : 'قريب من'} ${kind}` : tight ? 'سطران متلاصقان' : 'سطران قريبان'}، بينهما ${d.toFixed(0)} بكسل والحدّ ${tight ? least : close}: «${x.slice(0, 30)}»${y && ` و«${y.slice(0, 30)}»`}. المسافة من النقاط والتشكيل لا من السطر: أبعدهما.`);
  }
  if (process.env.SHOT_DEBUG) for (const [x, y, d, kind] of gaps) console.log(`[مسافة] ${d.toFixed(1)} · ${x.slice(0, 26)} | ${[kind, y.slice(0, 26)].filter(Boolean).join(': ')}`);
  const file = project && path.join(repo, 'studio-state', project, 'family.json'), has = (n) => apps.some((a) => a.id === n), lone = has('APPLE') !== has('PLAY');
  if (project && (!/^[a-z0-9][a-z0-9-]*$/.test(project) || !fs.existsSync(file))) no.push(`لا هوية لمشروع باسم «${project}» في studio-state.`);
  else if (lone) no.push(`شارة ${has('PLAY') ? 'App Store' : 'Google Play'} ناقصة: الشارتان معاً دائماً.`);
  else if (project) {
    const app = !!JSON.parse(fs.readFileSync(file, 'utf8')).app, free = ['slide', 'cover', 'layer'].includes(kind);
    if (app && !free && !has('PLAY')) no.push('شارتا App Store وGoogle Play ناقصتان. شريحة الوسط أو الغلاف أو لوح الفيلم يكتب ‎--kind slide أو cover أو layer.');
    if (!app && has('PLAY')) no.push('مشروع بلا تطبيق وعليه شارتا المتجرين. احذفهما.');
  } else if (!apps.length) note.push('الشارتان لم تُفحصا: اكتب ‎--project.');
  for (const [level, , why, text] of words(lines, project, (opt.products || page.products || '').split(','))) (level === 'رفض' ? no : note).push(`${why}${text ? ` ← «${text}»` : ''}`);
  if (process.env.SHOT_DEBUG) for (const x of lines) console.log(`[قياس] ${(x.px * k).toFixed(1)}${x.fat ? ' عريض' : ''}${x.tag ? ' حبّة' : ''} · تباين ${x.ratio ? `${x.ratio.mid.toFixed(2)} (أضعفه ${x.ratio.low.toFixed(2)})` : '—'} · ${x.text}`);
  return {no, note};
}
const {no, note} = opt.off ? {no: [], note: []} : await check(); await b.close();
for (const o of over) console.log(o.join(' · ')); for (const x of note) console.log('تنبيه:', x);
if (bad.length) { console.log('لم يُحمَّل:', [...new Set(bad)].join(' ')); process.exitCode = 1; }
if (no.length) { console.log(no.map((x) => `رفض: ${x}`).join('\n')); process.exitCode = 1; }
