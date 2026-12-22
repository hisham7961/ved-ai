/* هيئة نكسورا أو بي · «الشريط الواحد»: الفيلم كله يجري داخل حرف N الذي في الشعار.
   الأرضية كحليّ الشعار الرسمي، فهو لا يُقرأ إلا عليه ولا يحتاج صندوقاً وراءه. على الحافتين ساقا الحرف بلونيه وبميل قصّته:
   بيضاء تنقلب ذيلاً فيروزياً ينزل بجانب التوقيع، وفيروزية تصعد بجانب العنوان. وبينهما الشريط مفتوح نافذةً تحمل المشاهد.
   في كل انتقال يعبر مائلُ الحرف النافذةَ أفقياً فيكتمل الحرف لحظةً، وفي الختام يقف فيكتمل ثم يهدأ ظلاً على الأرضية،
   والشعار نفسه يكبر فوقه من مكانه إلى الوسط. الإنجليزية تعكس القراءة والحركة وحدهما: الحرف شعار فلا يُعكس. */
import {type Skin, type Shot, type Tone, W, R, T, TL, TR, G, place, mark, clip, mix, stores, storesWide} from '../skin';
import {D, cl, e, edge, io, lead, lerp, width, type Pal, type Side} from '../kit';
/** ميل كل قصّة في الشعار (٣٣ درجة)، وفراغ الساق عن النافذة، وسماكة خيط المائل، والفراغ بين خيطيه، ومساحة الأمان من الساق. */
const TAN = .65, INS = 12, THICK = 92, CROSS = 15, SAFE = 44, SAY = 500, WH = '#FFFFFF';
type Pt = [number, number];
/** lw عرض الساق، وtop وbot النافذة، وup أعلى الساق اليمنى، وdown آخر الذيل. */
type Geo = {lw: number; top: number; bot: number; up: number; down: number};
const geo = (s: Shot): Geo => s.H === 1920 ? {lw: 88, top: 490, bot: 1184, up: 60, down: 1850} : {lw: 88, top: 384, bot: 1034, up: 30, down: 1322};
const f1 = (n: number) => +n.toFixed(1), path = (p: Pt[]) => 'M' + p.map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L') + 'Z', shade = (s: Shot) => mix(s.p.ink, s.p.vivid, .12);
/** قطع يستعيدها الانتقال من الإطار الجاهز. */
const tag = (k: string, v: string) => `<!--${k}-->${v}<!--/${k}-->`, part = (f: string, k: string) => { const a = f.indexOf(`<!--${k}-->`); return a < 0 ? '' : f.slice(a, f.indexOf(`<!--/${k}-->`)); };
/* ── الحرف ── */
/** قطعة ساق: ضلعاها قائمان وطرفاها مقصوصان بميل الشعار. v0 وv1 ارتفاعا حافتها اليمنى. */
const bar = (x: number, w: number, v0: number, v1: number, f: string) => v1 <= v0 ? '' : D(path([[x, v0 + w * TAN], [x + w, v0], [x + w, v1], [x, v1 + w * TAN]]), f);
/** ارتفاع حافة المائل العليا عند x حين يكون في مكانه من الحرف. */
const slope = (g: Geo, x: number) => g.top + (x - g.lw) * TAN;
/** المائل خيطان يتراكبان في الوسط كما في الشعار: العلوي معلّق بالساق اليسرى، والسفلي أنفه مدوّر ويصل إلى قدم اليمنى. dx بُعده عن مكانه. */
const ribbon = (s: Shot, g: Geo, dx: number, f = WH, rest = false) => { const Y = (x: number) => slope(g, x - dx), k = THICK / 98, lo = THICK + CROSS, d = THICK / (2 * TAN), a = 740 + dx, n = 350 + dx, l = rest ? g.lw - 1 : g.lw + dx - 260, r = W + dx + 260, q = (x: number, y: number) => `${f1(x)} ${f1(y)}`, rim = `stroke="${s.p.ink}" stroke-width="28" stroke-linejoin="round" paint-order="stroke"`;
  return D(path([[l, Y(l)], [a, Y(a)], [a - d, Y(a - d) + THICK], [l, Y(l) + THICK]]), f, rim) + D(`M${q(n, Y(n) + lo + THICK)}C${q(n - 16 * k, Y(n) + lo + THICK - 15 * k)} ${q(n + 8 * k, Y(n) + lo + THICK - 77 * k)} ${q(n + 60 * k, Y(n + 60 * k) + lo)}L${q(r, Y(r) + lo)}L${q(r - d, Y(r - d) + lo + THICK)}Z`, f, rim); };
/** الساقان. foot يقلب قدم اليمنى لتجلس على المائل، وdim يهدّئ الحرف كله إلى ظلّه. */
const legs = (s: Shot, g: Geo, foot = 0, dim = 0) => { const c = g.lw * TAN, x = W - g.lw, seam = g.bot + 7, v = mix(s.p.vivid, shade(s), dim), sit = (a: number) => slope(g, a) + THICK + CROSS - 14;
  return bar(0, g.lw, seam - 8, g.down - c, v) + bar(0, g.lw, g.top, seam, mix(WH, shade(s), dim)) + D(path([[x, g.up + c], [W, g.up], [W, lerp(g.bot - c, sit(W), foot)], [x, lerp(g.bot, sit(x), foot)]]), v); };
/** الحركة الوحيدة في الإطار: لمعة تنزل الساق اليمنى ثم اليسرى إلى آخر الذيل بجانب التوقيع. */
const flow = (s: Shot, g: Geo, op = 1) => { const c = g.lw * TAN, run = [[W - g.lw, g.up, g.bot - c], [0, g.top, g.down - c]], len = run[0][2] - run[0][1] + run[1][2] - run[1][1] + 320; let o = '';
  for (let k = 0; k < 2; k++) { let p = ((s.kind === 'film' ? s.T * 230 + 220 : 300) + k * len / 2) % len; for (const [x, a, b] of run) { o += bar(x, g.lw, Math.max(a, a + p - 84), Math.min(b, a + p), s.p.soft); p -= b - a; } } return op < 1 ? `<g opacity="${op.toFixed(3)}">${o}</g>` : o; };
/* ── النص ── */
/** حدّا حبر السطر عن خطّ الكتابة بوحدة حجمه: أعلاه (سالب) وأدناه. */
const ink = (t: string, side: Side) => { const v = (low: boolean) => edge(t, 100, side, low).filter((y) => y === y); return {hi: Math.min(0, ...v(false)) / 100, lo: Math.max(0, ...v(true)) / 100}; };
/** سطر أو سطران بأكبر حجم، والكسر عند الوقفة أولى إلا إن تركت كلمة قصيرة وحدها. one أصغر حجم نقبله ليبقى الكلام سطراً واحداً. */
const split = (t: string, max: number, z: number, w = 700, one = z) => { const size = (r: string[]) => Math.min(z, ...r.map((x) => max / width(x, 100, w) * 100)), L = t.split('\n'); if (L.length > 1 || size(L) >= one) return {rows: L, z: size(L)};
  const ws = t.split(' '); let best = {rows: L, z: size(L)}, top = 0; for (let i = 1; i < ws.length; i++) { const r = [ws.slice(0, i).join(' '), ws.slice(i).join(' ')], q = size(r), [a, b] = r.map((x) => width(x, 100, w)), v = q * (/[،:.؟,?!]$/.test(r[0]) && a > b / 4 ? 1.4 : 1) - Math.abs(a - b) / 90; if (v > top) { top = v; best = {rows: r, z: q}; } } return best; };
/** محور واحد يبدأ عنده العنوان والمنطوق في كل صورة، ونظيره في الجهة الأخرى حدّ الشعار. */
const start = (s: Shot, g: Geo) => s.en ? g.lw + SAFE : W - g.lw - SAFE, room = (s: Shot, g: Geo) => W - g.lw - SAFE - (s.en ? g.lw + SAFE : 56);
/** العنوان: يخرج من وراء الساق التي تبدأ منها القراءة، وآخر سطر يجلس فوق النافذة ويرتفع إن نزل ذيله إليها. roof أعلى ما يصله حبره.
    السطران يتقاربان في الفيلم حتى يكاد الحبر يتلامس، وفي الصور لا يدخل سطر في مدى سطر. */
const headline = (s: Shot, g: Geo, zmax: number, roof: number) => { const S = s.en ? TL : TR, side = s.en ? 'left' : 'right', film = s.kind === 'film', max = room(s, g), f = split(s.title, max, zmax), I = f.rows.map((r) => ink(r, side)), gaps = I.slice(1).map((q, i) => film ? lead(f.rows[i], f.rows[i + 1], 100, side, {base: s.en ? 1.12 : 1.18, gap: 15}) / 100 : cl(I[i].lo - q.hi + .04, 1.16, 1.5)), tall = gaps.reduce((a, b) => a + b, 0) - I[0].hi, lo = I[I.length - 1].lo;
  const z = Math.min(f.rows.length < 2 ? Math.min(zmax * 1.24, max / width(f.rows[0], 100) * 100) : f.z, (g.top - 66 - roof) / tall, (g.top - 22 - roof) / (tall + lo)); let y = g.top - Math.max(66, lo * z + 22) - (tall + I[0].hi) * z;
  return f.rows.map((r, i) => { if (i) y += gaps[i - 1] * z; const q = film && s.i ? e(s.t, .24 + i * .08, .42) : 1; return q <= 0 ? '' : `<g opacity="${q.toFixed(3)}" transform="translate(${f1((s.en ? -1 : 1) * (1 - q) * 64)} 0)">${S(start(s, g), f1(y), r, f1(z), WH)}</g>`; }).join(''); };
/** المنطوق في الفيلم سطر هادئ، وسطر الصورة أوله أثقل. */
const speech = (s: Shot, g: Geo, y: number, max: number, z: number) => { const two = s.say.includes('\n'), f = split(s.say, max, z, two ? 700 : SAY, 46), S = s.en ? TL : TR; return f.rows.map((r, i) => S(start(s, g), f1(y + (f.rows.length < 2 ? z * .62 : 0) + i * f.z * 1.28), r, f1(f.z), WH, two && !i ? 700 : SAY)).join(''); };
/* ── النافذة والانتقال ── */
const box = (x: number, y: number, w: number, h: number) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}"/>`;
/** نافذة الرسمة بلونها المستوي. */
const panel = (s: Shot, g: Geo) => { const x = g.lw + INS, w = W - 2 * x, h = g.bot - g.top; return R(x - 2, g.top - 2, w + 4, h + 4, 0, s.bg) + place(s, x, g.top, w, h, {pad: 30, bleed: s.kind !== 'film'}); };
/** كحليّ الصفحة حول النافذة: يُرسم بعد الرسمة فيغطّي ما يفيض منها، وهو أسرع من قصّها في كل إطار. */
const sheet = (s: Shot, g: Geo) => { const x = g.lw + INS; return D(`M0 0H${W}V${s.H}H0ZM${x} ${g.top}V${g.bot}H${W - x}V${g.top}Z`, s.p.ink, 'fill-rule="evenodd"'); };
/** نصف النافذة فوق المائل أو تحته. */
const side = (g: Geo, dx: number, up: boolean) => { const y = (x: number) => f1(slope(g, x - dx) + THICK + CROSS / 2); return `<path d="M0 ${y(0)}L${W} ${y(W)}V${up ? -4000 : 6000}H0Z"/>`; };
/** بُعد المائل عن مكانه: -١ خارج النافذة قبل العبور، و٠ في مكانه من الحرف ويبطئ عنده، و١ خارجها بعده. المشهد التالي يأتي من جهة نهاية القراءة. */
const slide = (g: Geo, u: number, en: boolean) => { if (en) u = -u; const p = Math.pow(Math.abs(u), 1.7); return u < 0 ? -p * ((g.bot - g.top - THICK - CROSS + 14) / TAN + 24) : p * (W - 2 * g.lw - INS + (THICK + 14) / TAN + 24); };
const wipe = (prev: string, next: string, k: number, s: Shot) => { const g = geo(s), dx = slide(g, k * 2 - 1, s.en), z = part(next, 'panel'), nt = part(next, 'title'), out = 1 - cl(k / .3);
  const mid = clip(side(g, dx, !s.en), part(prev, 'panel')) + clip(side(g, dx, s.en), z) + ribbon(s, g, dx);
  return next.replace(z, () => mid).replace(nt, () => (out > 0 ? `<g opacity="${out.toFixed(3)}" transform="translate(${f1((s.en ? -1 : 1) * (1 - out) * 64)} 0)">${part(prev, 'title')}</g>` : '') + nt); };
/* ── التوقيع والختام ── */
/** التوقيع في الجهة المقابلة لبداية القراءة، فلا يقف الشعار تحت جملة تتبدّل: الشعار ثم الرابط، وفوقه في الستوري الفعل المطلوب. */
const LH = 172, CY = 1488, sign = (s: Shot, g: Geo) => { const w = LH * s.ratio, x = s.en ? W - g.lw - SAFE - w / 2 : g.lw + SAFE + w / 2, act = s.kind === 'story' && !!s.cta, S = s.en ? TR : TL, X = f1(x + (s.en ? -1 : 1) * (w / 2 + 32));
  return {w, x, url: (op: number) => op <= 0 ? '' : (op < 1 ? `<g opacity="${op.toFixed(2)}">` : '<g>') + (act ? S(X, CY - 14, s.cta, 50, WH) : '') + S(X, CY + (act ? 52 : 15), s.url, 44, s.p.soft) + (act ? stores(s, X + (s.en ? -1 : 1) * storesWide(88) / 2, CY + 138, 88) : '') + '</g>'}; };
/** الرابط على شريط ينفرد من الوسط بين ساقين صغيرتين: هيئة الفيلم نفسها مصغّرة. */
const strip = (s: Shot, cy: number, q: number) => { const z = 70, h = 142, l = 54, c = l * TAN, w = (width(s.url, z) + 130) * q, x = 540 - w / 2, y = cy - h / 2, url = T(540, cy + 25, s.url, z, s.p.ink); return R(f1(x), y, f1(w), h, 0, s.p.vivid) + (q < 1 ? clip(box(x, y, w, h), url) : url) + bar(x - 10 - l, l, y, y + h + 30 * q, WH) + bar(x + w + 10, l, y - 30 * q - c, y + h - c, s.p.vivid); };
/** الاسم بخطّ الهيئة بلوني الشعار: الكلمة الأولى بيضاء والباقي فيروزي. */
const wordmark = (s: Shot, y: number, z: number) => { const [a, ...b] = s.brand.split(' '), w = width(s.brand, z), k = width(a + ' ', z), S = s.en ? TL : TR, x = s.en ? 540 - w / 2 : 540 + w / 2; return S(f1(x), y, a, z, WH) + (b.length ? S(f1(x + (s.en ? k : -k)), y, b.join(' '), z, s.p.vivid) : ''); };
/** المائل يدخل ويقف فيكتمل الحرف الذي كنّا داخله، ويثبت لحظة تُقرأ، ثم يهدأ ظلاً ويعبر الشعار فوقه إلى الوسط. */
function finale(s: Shot, g: Geo): string {
  const sg = sign(s, g), u = cl(s.off / .3), foot = cl((u - .55) / .45), dim = cl((s.off - .45) / .17), q = io(s.off, .4, .38), size = lerp(sg.w, Math.min(300, s.wide || 351), q), x0 = g.lw + INS, late = (a: number, d = .3) => e(s.off, a, d), a = late(.68), b = late(.72, .28), c = late(.74, .26), fade = 1 - cl(s.off / .14);
  const n = ribbon(s, g, slide(g, u - 1, s.en), mix(WH, mix(s.p.ink, s.p.vivid, .05), dim), u >= 1);
  return (u < 1 ? clip(side(g, slide(g, u * 2 - 1, s.en), !s.en), panel(s, g)) + sheet(s, g) : '') + (fade > 0 ? `<g opacity="${fade.toFixed(3)}">${headline(s, g, 124, 154)}</g>` : '')
    + (u < 1 ? clip(box(lerp(x0, g.lw - .5, foot), g.top, lerp(W - 2 * x0, W - g.lw + .5, foot), lerp(g.bot - g.top, 850, foot)), n) : n) + legs(s, g, foot, dim) + flow(s, g, lerp(1, .13, dim))
    + mark(s, lerp(sg.x, 540, q), lerp(CY, 548, q), size, size / s.ratio, true) + sg.url(1 - s.off / .3)
    + (a > 0 ? `<g opacity="${a.toFixed(3)}" transform="translate(0 ${f1((1 - a) * 36)})">${wordmark(s, 900, 104)}</g>` : '') + (b > 0 && s.cta ? G(540, f1(1034 + (1 - b) * 30), T(0, 0, s.cta, 66, WH, 'middle', 700), 1, 0, b) : '') + (c > 0 ? strip(s, 1184, c) + stores(s, 540, 1404, 108, c) : '');
}
/* ── الشرح ── */
/** مدى رسمة الخطوة كما رُسمت: تجلس كاملة داخل شريطها مهما مدّت يدها. الشرح يُرسم في المتصفّح وحده. */
const bounds = (svg: string) => { const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.innerHTML = svg; document.body.append(el); const b = el.getBBox(); el.remove(); return b; };
/** الشريط ينطوي من طرف إلى طرف: كل خطوة طيّة، وبين كل طيّتين ساق، والرقم على الساق التي تبدأ منها القراءة. */
function ladder(s: Shot): string {
  const st = s.steps || [], n = st.length, lw = 100, g: Geo = {lw, top: 372, bot: 0, up: 0, down: 0}; if (split(s.title, room(s, g), 112).rows.length < 2) g.top = 256;
  const x0 = lw + INS, w = W - 2 * x0, c = lw * TAN, S = s.en ? TL : TR, dir = s.en ? 1 : -1, ax = start(s, g), far = s.en ? W - x0 : x0, end = 1146, h = (end - g.top + INS) / n - INS, k = Math.min(1.24, h / 184), at = (i: number) => g.top + i * (h + INS);
  let o = headline(s, g, 112, 54);
  // السيقان: يمنى من أعلى الصفحة، ثم يسرى، ثم يمنى… وآخرها ينزل ذيلاً فيروزياً إلى أسفلها
  if (n % 2) o += bar(0, lw, end - 8, 1500, s.p.vivid);
  for (let i = 0; i <= n; i++) { const right = i % 2 === 0; o += bar(right ? W - lw : 0, lw, i ? at(i - 1) : -90, i < n ? at(i) + h - c : right ? 1500 : end, right ? s.p.vivid : WH); }
  st.forEach((q, i) => { const y = at(i), m = y + h / 2, b = bounds(q.pic(0, 0, 1)), z = Math.min((h - 30) / b.height, 300 / b.width, 1.3), px = far - dir * 176, free = Math.abs(px - ax) - b.width * z / 2 - 36, hz = Math.min(56 * k, free / width(q.h, 100) * 100), sb = split(q.s, free, Math.max(35, 38 * k), SAY, 34), low = hz * .34 + sb.z, hy = m + (hz * .78 - low - ((sb.rows.length - 1) * 1.22 + .28) * sb.z) / 2;
    o += R(x0, f1(y), w, f1(h), 0, i % 2 ? s.p.vivid : s.p.light) + T(s.en ? lw / 2 : W - lw / 2, f1(m + 21), q.n, 58, s.p.ink) + S(ax, f1(hy), q.h, f1(hz), s.p.ink) + sb.rows.map((r, j) => S(ax, f1(hy + low + j * sb.z * 1.22), r, f1(sb.z), s.p.ink, SAY)).join('') + q.pic(f1(px - (b.x + b.width / 2) * z), f1(m - (b.y + b.height / 2) * z), +z.toFixed(3)); });
  // الشعار يبتعد عن الذيل حين ينزل في جهته
  const lh = 146, mw = lh * s.ratio, cy = 1248, lx = far - dir * (mw / 2 + ((n % 2 === 0) === s.en ? SAFE - INS : 0));
  return o + S(ax, cy - 10, s.say, f1(Math.min(46, (Math.abs(ax - lx) - mw / 2 - 36) / width(s.say, 100) * 100)), WH) + S(ax, cy + 54, s.url, 44, s.p.soft) + mark(s, lx, cy, mw, lh, true);
}
function compose(s: Shot): string {
  const ground = R(0, 0, W, s.H, 0, s.p.ink); if (s.kind === 'explainer') { if (s.steps?.length) return ground + ladder(s); s = {...s, span: [0, 1160]}; }
  const g = geo(s); if (s.off > 0) return ground + finale(s, g);
  const base = (s.kind === 'film' ? tag('panel', panel(s, g)) + sheet(s, g) : ground + clip(box(g.lw + INS, g.top, W - 2 * (g.lw + INS), g.bot - g.top), panel(s, g))) + tag('title', headline(s, g, 124, s.H === 1920 ? 154 : 52)) + legs(s, g) + flow(s, g);
  if (s.H !== 1920) { const lh = 180, w = lh * s.ratio, x = s.en ? W - g.lw - INS - w / 2 : g.lw + SAFE + w / 2; const S = s.en ? TL : TR, X = start(s, g); return base + speech(s, g, s.app ? 1098 : s.cta ? 1106 : 1118, Math.abs(X - x) - w / 2 - 36, 48) + (s.app ? S(X, 1210, s.url, 42, s.p.soft) + stores(s, X - (s.en ? -1 : 1) * storesWide(76) / 2, 1276, 76) : (s.cta ? S(X, 1240, s.cta, 42, WH) : '') + S(X, s.cta ? 1296 : 1262, s.url, s.cta ? 42 : 46, s.p.soft)) + mark(s, x, 1188, w, lh, true); }
  const sg = sign(s, g); return base + (s.say ? `<g opacity="${(.15 + .85 * s.sayIn).toFixed(2)}">${speech(s, g, g.bot + 80, W - 2 * (g.lw + SAFE), 50)}</g>` : '') + mark(s, sg.x, CY, sg.w, LH, true) + sg.url(1);
}
/** النغمة العميقة بترولي ليلي لا كحلي: الصفحة كحلية، والمشاهد ترسم بالكحلي بدلات وغيوماً، فلو كانت النافذة كحلية لغابت وغابت معها. */
export default {font: 'Alexandria', compose, wipe, wipeDur: .6, ground: (p: Pal, tone: Tone) => tone === 'deep' ? {bg: mix(p.ink, p.vivid, .34)} : {}} as Skin;
