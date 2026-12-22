/* ثيم «المسحة» لعراق كوزمتكس: ورق كريمي فاضي، ومسحة كريم واحدة بلون المشهد تدخل من حافة الصفحة، كأنها عيّنة لون على كتالوج.
   المسحة نافذة الرسمة وأرضها معاً: المنتج واقف على حافتها السفلى، وطرفها غشاء أخفّ مثل كريم انفرش. قطعتان في الإطار كله.
   كل الكلام على حافة واحدة يمين الصفحة: العنوان فوق المسحة، والمنطوق تحتها، والشعار توقيع آخر الصفحة.
   الانتقال: درجة جديدة تنمسح فوق القديمة من اليمين إلى اليسار. والختام: تنحف المسحة حتى تصير سطراً يحمل الفعل، والشعار فوقه بنحاسه. */
import {type Skin, type Shot, type Tone, W, R, clip, lum, mark, mix, place, stores, storesWide} from '../skin';
import {D, cl, io, lerp, type Pal} from '../kit';
import {CLEAR, SEEN, airy, arrive, closing, copy, flip, headline, kline, kufi, list, long, n1, plan, roof, sides, sill, speak, stand, write} from './kufi';

/* ── الألوان ── الورق واحد في كل النغمات، والنغمة لون المسحة. */
const paper = (p: Pal) => mix(p.light, '#FFFFFF', .42);
const pageOf = (s: Shot) => paper(s.p);
const ground = (p: Pal, tone: Tone) => tone === 'light' ? {bg: mix(p.light, p.soft, .72), ink: p.ink, hi: p.vivid} : tone === 'vivid' ? {bg: p.vivid, ink: '#FFFFFF', hi: p.pop} : {bg: p.deep, ink: '#FFFFFF', hi: p.pop};

/* ── المسحة ── طرفها الأيسر نقاط [بُعد عن أقصاه، موضع بين أعلاها وأسفلها]، والبُعد يصغر حين تنحف. */
type Pt = [number, number];
const BODY: Pt[] = [[440, 0], [330, .001], [252, .006], [214, .03], [202, .075], [196, .2], [182, .36], [160, .52], [130, .67], [96, .8], [70, .88], [60, .93], [70, .968], [104, .99], [170, .999]];
const FILM: Pt[] = [[440, .003], [320, .004], [226, .010], [182, .035], [168, .08], [162, .2], [146, .36], [120, .52], [84, .67], [44, .8], [12, .885], [0, .935], [12, .972], [52, .992], [130, .999]];
const FULL = 672;
/** منحنى ناعم يمرّ بكل نقطة. */
const smooth = (p: Pt[]) => p.slice(0, -1).map((b, i) => { const a = p[i - 1] || b, c = p[i + 1], q = p[i + 2] || c; return `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (q[0] - b[0]) / 6)} ${n1(c[1] - (q[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`; }).join('');
type Band = {a: number; b: number; x: number; m?: number};
const swipe = (edge: Pt[], {a, b, x, m = 1}: Band, en: boolean) => { const h = b - a, k = Math.min(1, h / FULL), far = W + 80, X = (v: number) => en ? W - v : v, pts: Pt[] = [[far, a], [860, a], [600, a], ...edge.map(([d, q]): Pt => [x + d * k * m, a + h * q]), [x + 330 * k, b], [700, b]]; return `M${X(far)} ${n1(a)}` + smooth(pts.map(([u, v]): Pt => [X(u), v])) + `H${X(far)}Z`; };
const smear = (s: Shot, g: Band, bg = s.bg) => D(swipe(FILM, g, s.en), mix(pageOf(s), bg, .36)) + D(swipe(BODY, g, s.en), bg);

/* ── القياس ── ax حافة الكلام، وtop وhead أعلى العنوان وأسفله، وa وb المسحة، وsay أول سطر للكلام وz حجمه، وsign وسط الشعار. */
type Grid = Band & {ax: number; top: number; head: number; say: number; z: number; sign: number; tall: number; url: number};
const FILMS: Grid = {ax: 944, top: 150, head: 460, a: 520, b: 1188, x: 8, say: 1296, z: 58, sign: 1515, tall: 124, url: 0};
const STORY: Grid = {ax: 944, top: 150, head: 440, a: 500, b: 1098, x: 8, say: 1202, z: 54, sign: 1408, tall: 112, url: 1528};
const POSTER: Grid = {ax: 984, top: 64, head: 340, a: 388, b: 888, x: 20, say: 982, z: 46, sign: 1172, tall: 104, url: 1284};
const CARD: Grid = {m: .6, ax: 984, top: 64, head: 252, a: 376, b: 1056, x: 20, say: 316, z: 44, sign: 1172, tall: 104, url: 1284};
const edge = (s: Shot, ax: number) => s.en ? W - ax : ax;
/** الشعار وحافته على حافة الكلام. */
const sign = (s: Shot, ax: number, y: number, h: number, op = 1) => mark(s, edge(s, ax) + (s.en ? 1 : -1) * h * s.ratio / 2, y, h * s.ratio, h, false, op);
/** المشهد واقف على حافة المسحة السفلى ومنحاز إلى حافة الكلام، وينقصّ بشكلها. والمفتوح في الفيلم يذوب طرفاه في لونها. وما له خلفية ممتدّة لا يصغر عن ٠٫٦، حتى تغطّيها خلفيته من طرف إلى طرف. */
const scene = (s: Shot, g: Grid) => { const open = airy(s), a = open ? roof(s) : s.span[0], z = s.span[1], k = open ? Math.min(.8, (g.b - g.a - 20) / (z - a)) : cl((g.b - g.a - 40) / (z - a), .6, .8), w = 960 * k, m = edge(s, Math.min(g.ax + 24 - w / 2, 880 * k + 40)), art = place(s, m - w / 2, g.a, w, g.b - g.a, {max: k, bleed: true});
  return clip(`<path d="${swipe(BODY, g, s.en)}"/>`, open && s.kind === 'film' ? clip(R(n1(m - SEEN * k + 3), g.a - 8, n1(2 * SEEN * k - 6), g.b - g.a + 8, 0, '#000'), art) + sides(m, k, g.a - 8, g.b, s.bg) : art); };

const PAGE = '<g data-w="page">', INK = '<g data-w="ink">', MARK = '<g data-w="mark">';
function film(s: Shot) {
  const g = FILMS, p = s.p, off = s.off, x = edge(s, g.ax);
  if (off > 0) return end(s, g);
  return PAGE + R(0, 0, W, s.H, 0, pageOf(s)) + '</g>' + smear(s, g) + scene(s, g) + INK + write(s, headline(s.title, 852, g.head - g.top, 150), x, g.head, p.ink, 'start', arrive(s, .3)) + (s.say ? `<g opacity="${(.2 + .8 * s.sayIn).toFixed(2)}">${speak(s, s.say, x, g.say, 864, g.z, p.ink, 'start')}</g>` : '') + '</g>' + MARK + sign(s, g.ax, g.sign, g.tall) + '</g>';
}
/** الختام: آخر درجة تنمسح فوق المشهد وهي تكشف الفعل مكتوباً عليها، ثم تنحف حوله، والشعار يبان كاملاً من خلف حافتها النازلة. لا لحظة بلا كلام. الشعار والفعل والرابط والشارتان بعرض واحد وحافة واحدة. */
function end(s: Shot, g: Grid) {
  const p = s.p, off = s.off, x = edge(s, g.ax), q = io(off, 0, .36), t = io(off, .3, .34), wide = storesWide(96), lh = wide / s.ratio, top = 372, a = top + lh + 56, cz = Math.min(120, wide / long(kufi(s.cta)) * 100), show = cl((off - .24) / .1);
  const n: Band = {a: lerp(g.a, a, t), b: lerp(g.b, a + 176, t), x: lerp(W + 60, lerp(g.x, 40, t), q)}, soft = (k: number, o: string) => k <= 0 ? '' : k < 1 ? `<g opacity="${k.toFixed(3)}">${o}</g>` : o, on = (from: number) => cl((off - from) / .16), call = kline(s, x, (n.a + n.b) / 2 + cz * .35, s.cta, cz, '#FFFFFF');
  return R(0, 0, W, s.H, 0, pageOf(s)) + (q < 1 ? smear(s, g) + scene(s, g) : '') + soft(1 - cl(off / .24), write(s, headline(s.title, 852, g.head - g.top, 150), x, g.head, p.ink, 'start') + sign(s, g.ax, g.sign, g.tall)) + smear(s, n, p.vivid) + (q > 0 ? q < 1 ? clip(`<path d="${swipe(BODY, n, s.en)}"/>`, call) : call : '')
    + soft(show, clip(R(0, top - 10, W, n1(Math.max(1, Math.min(lh + 20, n.a - top - 6))), 0, '#000'), sign(s, g.ax, top + lh / 2, lh)))
    + soft(on(.62), kline(s, x, a + 280, s.url, wide / long(s.url) * 100, p.ink)) + stores(s, s.en ? W - g.ax + wide / 2 : g.ax - wide / 2, a + 386, 96, on(.72));
}
/** البوستر والستوري: كالفيلم، وتحت الكلام صفّ واحد: الشعار على حافة الكلام والشارتان على الحافة المقابلة، ثم الرابط. والتنبيه إن وُجد سطر ثالث. */
function still(s: Shot) {
  const base = s.kind === 'story' ? STORY : POSTER, p = s.p, x = edge(s, base.ax), foot = closing({...s, total: undefined}, x, base.sign - base.tall / 2 - 56, base.ax - 92, p.ink, p.deep, 'start'), up = s.note ? Math.max(0, base.say + base.z * 1.74 - foot.y) : 0, g = {...base, b: base.b - up, say: base.say - up}, left = W - POSTER.ax, sw = storesWide(84);
  if (g.b - g.a < 240) throw new Error('التنبيه لا يترك للمشهد مكاناً، اختصره: ' + s.note);
  return R(0, 0, W, s.H, 0, pageOf(s)) + smear(s, g) + scene(s, g) + write(s, headline(s.title, g.ax - 92, g.head - g.top, 150), x, g.head, p.ink, 'start') + speak(s, s.say, x, g.say, g.ax - 92, g.z, p.ink, 'start') + foot.svg
    + sign(s, g.ax, g.sign, g.tall) + kline(s, x, g.url, s.url, 42, p.ink) + stores(s, s.en ? W - left - sw / 2 : left + sw / 2, g.sign, 84);
}

/* ── الشرح ── المسحة تطول فتحمل العبوة والخطوات معاً، أو تقف عليها قطعة لكل خطوة وكلامها تحتها على الورق. */
function explainer(s: Shot) {
  const g = CARD, p = s.p, x = edge(s, g.ax), X = flip(s), dark = lum(s.bg) < .23, on = dark ? '#FFFFFF' : p.ink, hi = dark ? '#FFFFFF' : p.deep; if (!s.steps?.length) return ready(s);
  const {each, hero, art} = plan(s), n = s.steps.length, end = closing(s, x, g.sign - g.tall / 2 - 48, g.ax - 92, p.ink, p.deep, 'start'), under = s.note || s.total ? end.y : g.b;
  const page = (b: number, on: string, far = g.x) => R(0, 0, W, s.H, 0, pageOf(s)) + smear(s, {...g, b, x: far}) + on + write(s, headline(s.title, g.ax - 92, g.head - g.top, 150), x, g.head, p.ink, 'start') + speak(s, s.say.replace(/\n/g, ' '), x, g.say, g.ax - 92, g.z, p.ink, 'start', 1) + end.svg + sign(s, g.ax, g.sign, g.tall) + kline(s, x, g.url, s.url, 42, p.ink);
  if (each && n < 4) { const col = 888 / n, C = copy(s, col - 40, 54, 42), b = end.y - 24 - 72 - 24 - C.H, tall = Math.min(b - g.a - 24, ...each.map((q) => (col - 60) / q.ratio)), at = (i: number) => g.ax - col * i;
    return page(b, each.map((q, i) => { const w = q.ratio * tall; return stand([q], X(at(i) - w / 2), b, 1e4, tall).svg; }).join('')) + each.map((_, i) => kline(s, X(at(i)), b + 24 + 72, s.steps![i].n, 78, p.deep) + C.draw(i, X(at(i)), b + 24 + 72 + 24, 'start', p.ink)).join(''); }
  const b = under, tries = (hero.length ? [300, 260, 220, 180] : [0]).flatMap((wide) => [1, .92, .84, .76].map((shy) => { const put = (m: number) => stand(hero, m, b, wide, b - g.a - 36, 20), side = wide ? put(0).w + 60 : 0; return {put, side, rows: list(s, art, g.a + 24, b - 24, g.ax - 188 - side, on, hi, shy)}; })), fine = tries.find((q) => q.rows.ok);
  if (!fine) throw new Error('الشرح لا يتّسع، خفّف خطواته أو عبواته: ' + s.steps.map((q) => q.h).join('، ')); const {put, side, rows} = fine;
  return page(b, (side ? put(X(188 + (side - 60) / 2)).svg : '') + rows.draw(x), side ? g.x : Math.max(g.x, g.ax - rows.wide - 250));
}
/** شرح يرسم جسمه وعنوانه بنفسه: يبقى كما هو، وتوقيعنا تحته على الورق. */
const ready = (s: Shot) => R(0, 0, W, s.H, 0, s.bg) + s.art + R(0, 1160, W, 190, 0, pageOf(s)) + sign(s, CARD.ax, 1240, 96) + kline({...s, en: !s.en}, W - edge(s, CARD.ax), 1256, s.url, 44, s.p.ink);

/* ── الانتقال ── */
/** الورق ثابت والشعار ثابت. القديم تحت، ودرجة المشهد الجديد تنمسح فوقه من حافة الصفحة، وكلامه يذوب أولاً ثم يطلع الجديد. */
const wipe = (prev: string, next: string, k: number, s: Shot) => { const g = FILMS, body = (z: string) => z.slice(z.indexOf('</g>') + 4, z.lastIndexOf(INK)), ink = (z: string) => z.slice(z.lastIndexOf(INK), z.lastIndexOf(MARK)), x = lerp(W + 60, g.x, io(k, 0, 1)), at: Band = {...g, x}, bye = 1 - cl(k / .3);
  return R(0, 0, W, s.H, 0, pageOf(s)) + body(prev) + D(swipe(FILM, at, s.en), mix(pageOf(s), s.bg, .36)) + clip(`<path d="${swipe(BODY, at, s.en)}"/>`, body(next)) + (bye > 0 ? `<g opacity="${bye.toFixed(3)}">${ink(prev)}</g>` : '') + (k > .3 ? `<g opacity="${cl((k - .3) / .4).toFixed(3)}">${ink(next)}</g>` : '') + next.slice(next.lastIndexOf(MARK)); };

function compose(q: Shot) { const s = {...q, art: sill(q.art)}; return s.kind === 'film' ? film(s) : s.kind === 'explainer' ? explainer(s) : still(s); }
export default {arabic: true, font: 'Kufam', artFont: CLEAR, more: [CLEAR], compose, wipe, wipeDur: .66, ground} as Skin;
