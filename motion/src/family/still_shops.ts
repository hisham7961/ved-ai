/* صور المتاجر والعلامات: لكل مشروع غرضٌ من حكايته يحمل خطوات الشرح (كيكة العرس، جواز سفر العلبة، علبة مفرودة، جريدة الصباح)
   وأيقوناته، يجمعها still.ts. ما يأتي من ./still يُستعمل داخل الدوالّ فقط لأن الاستيراد دائري. */
import {W, R, C, D, P, T, G, fit, width, type Ctx, type Pal} from './kit';
import {GOLD, GREEN, RED, SKIN} from './goods';
import {pot, num, HEART} from './care';
import {face} from './gear';
import {say, mini, one, start, type Lay, type Step, type Still} from './still';
const WH = '#FFFFFF', HAIR = '#2B2320';
/** مضلّع بزوايا مدوّرة: كل نقطة [x, y, نصف قطر الزاوية]. */
const round = (pts: number[][]) => pts.map(([x, y, r], i) => { const n = pts.length, to = ([a, b]: number[]) => { const L = Math.hypot(a - x, b - y) || 1, k = Math.min(r || 0, L / 2) / L; return `${(x + (a - x) * k).toFixed(1)} ${(y + (b - y) * k).toFixed(1)}`; }; return `${i ? 'L' : 'M'}${to(pts[(i + n - 1) % n])} Q${x} ${y} ${to(pts[(i + 1) % n])}`; }).join(' ') + 'Z';

/* ── دار العروس ── */
const flower = (x: number, y: number, s: number, c: string, m: string, r = 0) => G(x, y, [0, 1, 2, 3, 4].map((i) => `<ellipse cx="0" cy="-21" rx="15" ry="19" fill="${c}" transform="rotate(${i * 72})"/>`).join('') + C(0, 0, 10, m), s, r);
const rose = (x: number, y: number, s: number, c: string, d: string, r = 0) => G(x, y, [0, 1, 2, 3, 4, 5, 6].map((i) => C(26 * Math.cos(i * .8976), 26 * Math.sin(i * .8976), 18, c)).join('') + C(0, 0, 30, c) + P('M-3 1 a7 7 0 0 1 13 2 a14 14 0 0 1 -26 3 a22 22 0 0 1 37 -18 M-29 -8 a30 30 0 0 0 20 36', d, 4.6), s, r);
const leaf = (x: number, y: number, s: number, r: number) => G(x, y, D('M0 0 C20 -22 20 -54 0 -76 C-20 -54 -20 -22 0 0Z', GREEN), s, r);
/** كريمة تسيل من حافة طبقة: عرض كل خيط وطوله من قائمة ثابتة، فتبدو سائلة لا مشطاً. calm أطول خيط فوق النص، بين x0 وx1. */
const icing = (x: number, y: number, w: number, col: string, seed: number, x0: number, x1: number, calm = 2) => { const A = [46, 34, 54, 38, 44, 30, 50], B = [26, 20, 30, 22, 28], L = [4, 20, 0, 26, 9, 16, 2, 22]; const Q: number[][] = []; let sum = 0;
  for (let i = seed; sum < w - 40; i++) { const q = [A[i % 7], B[i % 5], L[(i * 3) % 8]]; Q.push(q); sum += q[0] + q[1]; }
  const k = w / (sum - Q[Q.length - 1][1]), y1 = y + 21; let px = x + w, d = `M${x} ${y1} V${y - 4} q0 -16 16 -16 H${x + w - 16} q16 0 16 16 V${y1}`;
  Q.forEach(([a, g, l], i) => { const r = a * k / 2, z = i < Q.length - 1 ? g * k / 2 : 0, mid = px - r, len = mid > x0 && mid < x1 ? Math.min(l, calm) : l; d += ` V${y1 + len} a${r} ${r} 0 0 1 ${-2 * r} 0 V${y1}` + (z ? ` a${z} ${z} 0 0 0 ${-2 * z} 0` : ''); px -= 2 * r + 2 * z; }); return D(d + 'Z', col); };
/** مفرش دانتيل صغير تحت كل أيقونة، فتُقرأ فوق أي لون. */
const doily = (r: number, col: string, line: string) => Array.from({length: 16}, (_, i) => C(r * Math.cos(i * Math.PI / 8), r * Math.sin(i * Math.PI / 8), r * .19, col)).join('') + C(0, 0, r, col) + C(0, 0, r * .9, 'none', `stroke="${line}" stroke-width="3" stroke-dasharray="1 10" stroke-linecap="round"`);
const bride: Record<string, (p: Pal) => string> = {
  dress: (p) => D('M-20 -48 Q0 -34 20 -48 L30 -42 C28 -26 20 -14 17 -4 H-17 C-20 -14 -28 -26 -30 -42Z M-17 -2 C-30 18 -48 30 -52 48 Q-39 40 -26 49 Q-13 40 0 49 Q13 40 26 49 Q39 40 52 48 C48 30 30 18 17 -2Z', p.vivid) + R(-18, -8, 36, 8, 3, p.pop),
  veil: (p) => D('M0 -36 C-44 -36 -50 10 -50 48 Q-40 40 -30 48 Q-20 40 -10 48 Q0 40 10 48 Q20 40 30 48 Q40 40 50 48 C50 10 44 -36 0 -36Z', p.soft) + D('M0 -20 C-20 -20 -24 10 -24 44 Q-17 38 -10 48 Q0 40 10 48 Q17 38 24 44 C24 10 20 -20 0 -20Z', p.light) + G(0, -30, D('M-46 10 L-45 -9 L-35 -3 L-28 -24 L-16 -10 L0 -44 L16 -10 L28 -24 L35 -3 L45 -9 L46 10 Q0 -13 -46 10Z', p.pop, `stroke="${p.pop}" stroke-width="4" stroke-linejoin="round"`) + [[-45, -13], [-28, -28], [0, -49], [28, -28], [45, -13]].map(([x, y]) => C(x, y, 5.4, p.pop)).join('') + C(0, -18, 7, p.vivid), .8),
};

/* ── سوريا كوزمتكس ── */
const O = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${x2}/>`;
const MAG = '#C026D3', CREAM = '#FFFBF2';
/** وجه العلبة نفسه الذي في البوستر: المرساة بين العينين. */
const mug = (K: string, mood: 'smile' | 'flat', lx = 0, ly = 0) => [-58, 58].map((x) => G(x, 0, C(0, 0, 37, WH) + C(lx * 15, ly * 15, 18, K) + C(lx * 15 - 6, ly * 15 - 7, 6, WH))).join('') + P(mood === 'smile' ? 'M-88 -56 q30 -22 60 -6 M28 -62 q30 -16 60 6' : 'M-88 -56 q30 -14 60 0 M28 -56 q30 -14 60 0', K, 10) + O(-108, 50, 23, 15, MAG, 'opacity=".42"') + O(108, 50, 23, 15, MAG, 'opacity=".42"')
  + (mood === 'smile' ? D('M-52 60 Q0 74 52 60 Q44 118 0 118 Q-44 118 -52 60Z', K) + D('M-28 104 Q0 82 28 104 Q14 118 0 118 Q-14 118 -28 104Z', MAG) : P('M-28 84 h56', K, 9));
const carton = (p: Pal, w: number, h: number, inner = '') => { const x = w / 2, dx = w * .125, dy = w * .085, l = h * .13, side = (a: number, z: number) => `M${x - 2} ${-a} L${x + dx} ${-a - dy} V${-z - dy} L${x - 2} ${-z}Z`;
  return D(side(h, 0), p.pop) + D(side(h, h - l), MAG) + D(side(h, 0), p.ink, 'opacity=".36"') + D(`M${-x} ${-h + 1} L${-x + dx} ${-h - dy} H${x + dx} L${x} ${-h + 1}Z`, p.soft) + R(-x, -h, w, h, 5, p.pop) + D(`M${-x} ${-h + l} V${-h + 5} q0 -5 5 -5 H${x - 5} q5 0 5 5 V${-h + l}Z`, MAG) + D(`M${-w * .11} ${-h} A${w * .11} ${w * .11} 0 0 0 ${w * .11} ${-h}Z`, p.deep) + inner; };

/* ── هايدروجين ── */
const CARD = '#D9A25E', TAPE = '#F2D3A0';
/** علامة + بميل الشعار نفسه: r نصف ارتفاعها. */
const plusAt = (x: number, y: number, r: number, col: string) => { const a = r * .37, w = r * .97; return D('M' + [[-a, -r], [a, -r], [a, -a], [w, -a], [w, a], [a, a], [a, r], [-a, r], [-a, a], [-w, a], [-w, -a], [-a, -a]].map(([q, v]) => `${(x + q - v * .197).toFixed(1)} ${(y + v).toFixed(1)}`).join('L') + 'Z', col); };
/** لاصق الفم بعد ما انشال: شريط بطرفين ممزوقين. */
const strip = (L: number, h: number, c: string) => D(`M${-L} ${-h}H${L}l-9 ${h / 2}l9 ${h / 2}l-9 ${h / 2}l9 ${h / 2}H${-L}l9 ${-h / 2}l-9 ${-h / 2}l9 ${-h / 2}Z`, c);
/** الزبون نفسه الذي في البوستر، من الجنب ووجهه لليمين. القدمان عند ١٦٦. */
const asker = (x: number, y: number, s: number, cap: string, legs: string, line: string) => G(x, y, [-32, 5].map((q) => R(q, 70, 27, 96, 10, legs) + R(q, 150, 41, 16, 8, legs)).join('') + R(-13, -60, 27, 40, 10, SKIN) + D('M-48 92V4C-48 -30 -24 -38 2 -38C32 -38 46 -14 46 12V92Z', GOLD)
  + G(0, -42, C(0, -36, 37, SKIN) + D('M26 -50C38 -44 48 -34 46 -28C44 -21 33 -21 26 -22Z', SKIN) + O(12, -14, 22, 17, SKIN) + D('M-38 -44C-40 -14 -32 -2 -23 3C-24 -16 -20 -30 -8 -40Z', HAIR) + D('M-39 -42C-42 -90 34 -92 36 -50L66 -45Q71 -36 60 -36L-36 -37Z', cap) + C(-9, -26, 8, SKIN) + C(24, -34, 4.6, HAIR) + P('M20 -10 q6 4 12 0', HAIR, 3.4), 1, -8)
  + `<clipPath id="hycoat"><path d="M-48 92V4C-48 -30 -24 -38 2 -38C32 -38 46 -14 46 12V92Z"/></clipPath>` + P('M-4 2L4 54L34 6', line, 30, 'opacity=".35" clip-path="url(#hycoat)"') + P('M-4 2L4 54L34 6', GOLD, 23) + C(36, -2, 13, SKIN), s);

/* ── نكسورا أو بي ── */
/** بلاطة رقم كما في البوستر. */
const tile = (s: string, f: string, fg: string, side: string) => R(-50, -38, 100, 100, 24, side) + R(-50, -50, 100, 100, 24, f) + (s ? T(0, 25, s, 72, fg) : '');
/** البلاطة التي تحتاجك: وجه ويد مرفوعة، وعلامتا حركة حولها. */
const kid = (K: string) => { const d = 'M34 0 Q80 -8 72 -68'; return P(d, GOLD, 20) + G(72, -72, [-34, -12, 11, 33].map((a, i) => G(0, -20, R(-6, [-42, -48, -47, -40][i], 12, 44, 6, GOLD), 1, a)).join('') + G(-12, -8, R(-6.5, -34, 13, 34, 6.5, GOLD), 1, -74) + R(-19, -36, 38, 44, 16, GOLD), 1, 6) + P('M12 -132 q-12 18 -4 38 M134 -132 q12 18 4 38', K, 8) + R(-50, -38, 100, 100, 24, '#C98A12') + R(-50, -50, 100, 100, 24, GOLD) + [-18, 18].map((x) => O(x, -10, 7.5, 8.5, K)).join('') + P('M-15 12 q15 17 30 0', K, 6.5); };

export const MINI: Record<string, (c: Ctx) => string> = {
  brdress: (c) => G(0, 0, bride.dress(c.p), 1.5),
  brveil: (c) => G(0, 6, bride.veil(c.p), 1.42),
  brlips: (c) => G(-22, 2, pot.lip(c.p.vivid, c.p.ink), .72, -10) + G(30, 6, pot.brush(c.p.deep), .7, 14),
  syseal: (c) => G(0, 0, R(-62, -40, 124, 116, 10, c.p.pop) + R(-62, -40, 124, 26, 8, MAG) + C(0, 2, 40, GOLD) + C(0, 2, 29, 'none', `stroke="${WH}" stroke-width="5"`) + P('M-14 3 L-4 14 L16 -8', WH, 8)),
  sydate: (c) => R(-66, -56, 132, 128, 16, WH, `stroke="${c.p.vivid}" stroke-width="8"`) + D('M-66 -16 V-40 q0 -16 16 -16 H50 q16 0 16 16 V-16Z', c.p.vivid) + [-34, 34].map((x) => R(x - 6, -76, 12, 34, 6, c.p.soft)).join('') + [0, 1, 2, 3, 4, 5].map((i) => R(-46 + (i % 3) * 35, 2 + Math.floor(i / 3) * 33, 24, 22, 5, i === 4 ? MAG : c.p.soft)).join(''),
  syagent: (c) => D('M-28 30 L-46 84 L-18 70 L-4 92 L6 40Z', MAG) + D('M28 30 L46 84 L18 70 L4 92 L-6 40Z', MAG) + Array.from({length: 12}, (_, i) => C(52 * Math.cos(i * Math.PI / 6), -14 + 52 * Math.sin(i * Math.PI / 6), 15, c.p.vivid)).join('') + C(0, -14, 54, c.p.vivid) + C(0, -14, 41, WH) + C(0, -26, 13, c.p.vivid) + D('M-24 12 C-24 -14 24 -14 24 12 Q0 26 -24 12Z', c.p.vivid),
  syfrom: (c) => D('M-84 40 L-30 22 L30 44 L84 26 V70 L30 88 L-30 66 L-84 84Z', c.p.soft) + P('M-30 26 V62 M30 48 V84', WH, 5) + D('M0 58 C-34 16 -46 -2 -46 -28 A46 46 0 1 1 46 -28 C46 -2 34 16 0 58Z', MAG) + C(0, -28, 19, WH),
  hyinside: (c) => R(-56, -74, 112, 148, 14, WH, `stroke="${c.p.deep}" stroke-width="8"`) + D('M-22 -52 C-6 -30 0 -20 0 -10 A22 22 0 0 1 -44 -10 C-44 -20 -38 -30 -22 -52Z', c.p.pop) + D('M6 -8 C10 -40 34 -50 44 -50 C46 -24 34 -4 6 -8Z', GREEN) + P('M10 -10 L30 -34', WH, 4) + [0, 1].map((i) => R(-36, 24 + i * 23, i ? 48 : 72, 11, 5, c.p.soft)).join(''),
  hywho: (c) => G(-34, 4, face(50, GOLD, HAIR, c.p.soft)) + G(38, 10, C(0, 0, 58, c.p.light) + C(0, 0, 50, c.p.pop) + D('M-34 36 C-34 -44 34 -44 34 36 C16 52 -16 52 -34 36Z', c.p.deep) + O(0, -8, 18, 21, SKIN)),
  hyhow: (c) => G(-34, 6, pot.tube(c.p.pop, c.p.deep), .78, -8) + G(42, -36, C(0, 0, 21, GOLD) + Array.from({length: 8}, (_, i) => G(0, 0, R(-3.5, -37, 7, 11, 3, GOLD), 1, i * 45)).join('')) + G(44, 42, D('M10 -30 A30 30 0 1 0 28 14 A25 25 0 1 1 10 -30Z', c.p.deep)),
  hyhonest: (c) => G(-8, 8, R(-8, -18, 16, 92, 8, c.p.vivid) + R(-8, 54, 16, 20, 8, c.p.soft) + D('M0 -78 L13 -46 L47 -44 L21 -22 L30 11 L0 -8 L-30 11 L-21 -22 L-47 -44 L-13 -46Z', GOLD, `stroke="${GOLD}" stroke-width="7" stroke-linejoin="round"`), 1, 24) + G(40, 42, C(0, 0, 36, c.p.light) + C(0, 0, 30, RED) + P('M-11 -11 L11 11 M11 -11 L-11 11', WH, 9)),
  nxflag: (c) => kid(c.p.ink),
  nxsource: (c) => { const k = c.en ? -1 : 1, sg = (x: number, d: string) => P(d, c.p.ink, 8, `transform="translate(${x} 0)"`); return G(113 * k, 0, tile(c.S('١', '1'), WH, c.p.ink, c.p.soft), .74) + G(0, 0, tile(c.S('٢', '2'), WH, c.p.ink, c.p.soft), .74) + G(-113 * k, 0, tile(c.S('٣', '3'), c.p.ink, WH, c.p.vivid), .74) + sg(56.5 * k, 'M-11 0 H11 M0 -11 V11') + sg(-56.5 * k, 'M-11 -7 H11 M-11 7 H11'); },
  nxsky: (c) => C(-36, -26, 38, GOLD) + Array.from({length: 8}, (_, i) => G(-36, -26, R(-5, -64, 10, 16, 5, GOLD), 1, i * 45)).join('') + D('M-58 62 a34 34 0 0 1 4 -68 a50 50 0 0 1 94 -12 a40 40 0 0 1 48 80Z', c.p.pop) + T(14, 46, c.S('؟', '?'), 62, WH),
  nxpen: (c) => R(-62, -70, 108, 140, 12, WH, `stroke="${c.p.ink}" stroke-width="9"`) + P('M-40 -34 l12 12 l22 -26', c.p.vivid, 11) + [0, 1].map((i) => R(-42, 4 + i * 26, i ? 44 : 66, 11, 5, c.p.soft)).join('') + G(33, -20, D('M-11 -70 H11 V34 L0 60 L-11 34Z', c.p.pop) + R(-11, -70, 22, 18, 5, c.p.ink) + D('M-7 44 L0 60 L7 44Z', c.p.ink), 1, 24),
  brcare: (c) => G(26, 0, pot.lip(c.p.vivid, c.p.ink), .8, 12) + G(-20, 8, pot.jar(c.p.vivid, c.p.pop), .74),
};
export const LAYOUT: Record<string, Lay> = {
  /** كيكة العرس: تنبنى من تحت، فالخطوة الأولى أعرض طبقة، والصحن يقول من وين البداية، وفوقها يومها. */
  bridecake: (c, st, s, top, end) => { const p = s.palette, n = st.length, board = 70, by = end - 22 - board, y0 = top + 130, h = (by - y0) / n, w = (i: number) => 960 - i * 176;
    const tone = [[p.deep, WH, p.soft, p.pop], [WH, p.ink, p.vivid, p.soft], [p.pop, p.ink, WH, p.vivid]];
    let o = `<ellipse cx="540" cy="${end - 14}" rx="522" ry="14" fill="${p.ink}" opacity=".16"/>`;
    // قلب «يومك» مغروز في القمة
    o += P(`M520 ${y0 - 40} V${y0} M560 ${y0 - 40} V${y0}`, GOLD, 8) + G(540, y0 - 62, D(HEART, p.vivid), 2.3) + T(540, y0 - 60, 'يومك', 44, WH);
    st.forEach((q, i) => { const W = w(i), x = 540 - W / 2, y = by - (i + 1) * h, [bg, fg, ice, bead] = tone[i % 3], right = x + W, m = Math.round((W - 12) / 31);
      o += R(x, y, W, h, 12, bg) + R(x, y, 18, h, 9, p.ink, 'opacity=".08"') + R(right - 18, y, 18, h, 9, p.ink, 'opacity=".08"') + icing(x - 10, y + 8, W + 20, ice, i * 2, right - 136 - width(q.h, 56), right - 100) + Array.from({length: m}, (_, k) => C(x + 6 + (k + .5) * (W - 12) / m, y + h - 3, 12, k % 2 ? bead : ice)).join('');
      o += G(x + 104, y + h * .56, doily(60, i === 1 ? p.deep : WH, p.soft)) + mini(c, q, x + 104, y + h * .56, .7) + num(right - 66, y + h * .565, c.N(i + 1), fg, bg, 1, 38) + say(c, right - 122, y + h * .528, q, W - 122 - 184, fg, 56, 39); });
    // ورد على حافة كل طبقة
    for (let i = 0; i < n - 1; i++) { const y = by - (i + 1) * h - 24, dx = w(i + 1) / 2 + 44; o += [-1, 1].map((k) => leaf(540 + k * (dx - 20), y + 6, .62, -38 * k) + leaf(540 + k * (dx + 22), y + 8, .62, 50 * k) + ((i + (k > 0 ? 1 : 0)) % 2 ? rose(540 + k * dx, y, .8, i ? WH : p.vivid, i ? p.vivid : p.soft, 40 * i) : flower(540 + k * dx, y, 1.02, i ? p.pop : p.soft, i ? p.vivid : p.pop, 20 * i))).join(''); }
    return o + R(24, by, 1032, board, 22, p.ink) + R(24, by, 1032, 10, 5, p.pop) + T(540, by + 49, 'بلّشي من هون', 36, WH) + [-1, 1].map((k) => D('M-14 10 L0 -14 L14 10Z', p.pop, `transform="translate(${540 + k * 150} ${by + 40})"`)).join(''); },
  /** جواز سفر العلبة: صاحبته واقفة عليه بشنطتها، وصورتها فيه، وكل خانة سؤال قبل الشراء، والختم ينتظر جواب «من وين؟». */
  boxpass: (c, st, s, top, end) => { const p = s.palette, y0 = top + 34, y1 = end - 24, fold = y0 + 118, x0 = 48, x1 = 1032, n = st.length, mrz = 88, a = fold + 22, h = (y1 - 20 - mrz - a) / n, px = 98, pw = 306, ph = Math.min(372, h * n - 158), sy = a + 14 + ph + 62;
    // الورقة العليا مرفوعة فتضيق لفوق، والسفلى مسطّحة: دفتر مفتوح لا بطاقة
    const leafUp = (g: number, r: number) => round([[x0 + g, fold], [x0 + 34 + g * .8, y0 + g, r], [x1 - 34 - g * .8, y0 + g, r], [x1 - g, fold]]), low = (g: number, r: number) => round([[x0 + g, fold], [x1 - g, fold], [x1 - g, y1 - g, r], [x0 + g, y1 - g, r]]);
    let o = `<g transform="translate(5 13)" opacity=".16">${D(leafUp(0, 38) + low(0, 44), p.ink)}</g>` + D(leafUp(0, 38), p.deep) + D(low(0, 44), p.vivid) + `<defs><clipPath id="sypage">${D(low(20, 26), WH)}</clipPath><clipPath id="syface">${R(px + 12, a + 26, pw - 24, ph - 24, 12, WH)}</clipPath></defs>` + D(leafUp(20, 22), '#E9E2F6');
    o += `<g clip-path="url(#sypage)">` + R(x0, fold, x1 - x0, y1 - fold, 0, CREAM) + Array.from({length: Math.ceil((y1 - fold) / 34)}, (_, i) => P(`M${x0 + 20} ${fold + 40 + i * 34} ` + 'q29.5 -17 59 0 t59 0 '.repeat(8), p.soft, 3, 'opacity=".15"')).join('') + R(x0, fold, x1 - x0, 16, 0, p.soft, 'opacity=".4"') + '</g>' + R(x0 + 20, fold - 3, x1 - x0 - 40, 6, 3, p.soft);
    o += T(540, fold - 30, 'جواز سفر العلبة', 56, p.vivid) + [-1, 1].map((k) => P(`M${540 + k * 240} ${fold - 49} H${540 + k * 330}`, p.soft, 6) + C(540 + k * 354, fold - 49, 9, MAG)).join('');
    // صورة شخصية بنظرة جدّية كما تُطلب في الجوازات
    o += R(px, a + 14, pw, ph, 20, WH, `stroke="${p.soft}" stroke-width="6"`) + `<g clip-path="url(#syface)">` + R(px, a, pw, ph + 40, 0, p.soft) + G(px + pw / 2 - 12, a + 14 + ph + 66, carton({...p, soft: WH}, 316, 548, G(0, -366, mug(p.ink, 'flat'))), .68) + '</g>';
    st.forEach((q, i) => { const y = a + i * h, m = y + h / 2; o += num(954, m + 2, c.N(i + 1), p.vivid, WH, 1, 36) + say(c, 900, m - 11, q, 344, p.ink, 53, 37) + mini(c, q, 484, m, Math.min(.66, h / 200)) + (i < n - 1 ? P(`M440 ${y + h} H986`, p.soft, 5, 'stroke-dasharray="1 15"') : ''); });
    // ختم فوق طرف الصورة، وسطر الأسهم الذي في آخر كل جواز
    o += G(px + pw / 2 + 6, sy, C(0, 0, 84, CREAM, 'opacity=".72"') + C(0, 0, 84, 'none', `stroke="${MAG}" stroke-width="10"`) + C(0, 0, 66, 'none', `stroke="${MAG}" stroke-width="4"`) + R(-128, -35, 256, 70, 12, CREAM, `stroke="${MAG}" stroke-width="8"`) + T(0, 17, 'من وين؟', 52, MAG), 1, -11);
    const my = y1 - 20 - mrz + 20, bars = [34, 22, 46, 18, 30, 40, 24, 36]; [0, 1].forEach((r) => { let x = 96; bars.slice(r * 2, r * 2 + 5).forEach((w) => { o += R(x, my + r * 33, w, 18, 4, p.ink, 'opacity=".6"'); x += w + 10; }); for (; x < 976; x += 27) o += P(`M${x + 12} ${my + r * 33 + 1} l-10 8 l10 8`, p.ink, 5, 'opacity=".6"'); });
    // المسافرة: علبة البوستر نفسها، وإيد على الشنطة وإيد تسلّم
    const foot = (k: number) => P(`M${k * 58} -84 V-26`, p.soft, 28) + D(`M${k * 40} 0 V-18 Q${k * 40} -38 ${k * 60} -38 Q${k * 78} -38 ${k * 90} -24 Q${k * 112} -20 ${k * 112} 0Z`, p.vivid), k = Math.min(.5, (y0 - 58) / 640);
    return o + G(248, y0 + 2, O(20, 0, 300, 12, p.ink, 'opacity=".3"') + foot(-1) + foot(1) + P('M-150 -250 Q-236 -262 -262 -404', p.vivid, 26) + C(-264, -414, 27, p.soft) + P('M196 -262 Q300 -240 290 -148', p.vivid, 26) + G(290, 0, P('M-40 -118 V-152 q0 -14 14 -14 H26 q14 0 14 14 V-118', p.ink, 12) + R(-92, -122, 184, 122, 20, GOLD) + R(-54, -122, 18, 122, 0, p.ink, 'opacity=".22"') + R(36, -122, 18, 122, 0, p.ink, 'opacity=".22"') + G(0, -60, D(HEART, MAG), .62)) + C(290, -160, 25, p.soft) + G(0, -66, carton(p, 316, 548, G(0, -346, mug(p.ink, 'smile', .8, .2), 1.08))), k); },
  /** العلبة الساكتة مفرودة: وجهها بالنصّ وكل جنب جواب، فتصير علامة + التي في الشعار. الزبون واقف عليها يسأل، والمرطبان طلع منها. */
  flatbox: (c, st, s, top, end) => { const p = s.palette, fl = 26, y0 = top + 22, y1 = end - 14, sv = 268, sh = 376, av = (y1 - y0 - 2 * fl - sv) / 2, x0 = 34, ah = (W - 2 * x0 - 2 * fl - sh) / 2, cy = (y0 + y1) / 2, L = 540 - sh / 2, Rt = 540 + sh / 2, T0 = cy - sv / 2, B = cy + sv / 2, PAPER = p.light;
    const dash = (d: string) => P(d, p.deep, 5, 'stroke-dasharray="15 13" opacity=".75"');
    const box = [[L, T0 - av, sh, av], [Rt, T0, ah, sv], [L - ah, T0, ah, sv], [L, B, sh, av]];
    // ألسنة التسكير عند الأطراف، فتُقرأ كرتونة مفرودة
    let o = round([[L + 16, T0 - av - fl, 12], [Rt - 16, T0 - av - fl, 12], [Rt, T0 - av], [L, T0 - av]]) + round([[L, B + av], [Rt, B + av], [Rt - 16, B + av + fl, 12], [L + 16, B + av + fl, 12]]) + round([[Rt + ah, T0], [Rt + ah + fl, T0 + 16, 12], [Rt + ah + fl, B - 16, 12], [Rt + ah, B]]) + round([[L - ah, T0], [L - ah, B], [L - ah - fl, B - 16, 12], [L - ah - fl, T0 + 16, 12]]);
    const plus = `M${L} ${T0 - av}H${Rt}V${T0}H${Rt + ah}V${B}H${Rt}V${B + av}H${L}V${B}H${L - ah}V${T0}H${L}Z`;
    o = `<g transform="translate(0 12)" opacity=".5">${D(o + plus, '#12082A')}</g>` + D(o, p.soft) + D(plus, PAPER) + R(L, T0, sh, sv, 0, p.pop) + dash(`M${L} ${T0 - av}H${Rt} M${L} ${B + av}H${Rt} M${Rt + ah} ${T0}V${B} M${L - ah} ${T0}V${B}`) + R(L, T0 - 14, sh, 14, 0, p.deep, 'opacity=".14"') + R(L, B, sh, 14, 0, p.deep, 'opacity=".14"') + R(L - 14, T0, 14, sv, 0, p.deep, 'opacity=".14"') + R(Rt, T0, 14, sv, 0, p.deep, 'opacity=".14"');
    // الوجه: فتح تمّه وصار يحكي، ولاصق ✕ البوستر مرميّ بالزاوية
    o += G(540, cy - 32, [-70, 70].map((x) => C(x, 0, 42, WH) + C(x - 9, -6, 21, p.ink) + C(x - 16, -14, 6.5, WH)).join('') + P('M-108 -66 q36 -26 66 -8 M42 -74 q34 -18 66 8', p.ink, 10) + D('M-58 62 Q0 78 58 62 Q52 128 0 128 Q-52 128 -58 62Z', p.ink) + D('M-34 112 Q0 82 34 112 Q18 128 0 128 Q-18 128 -34 112Z', RED));
    o += G(L - 158, B + 128, `<g transform="translate(4 10)" opacity=".45">${G(0, 0, strip(88, 23, '#12082A'), 1, 38) + G(0, 0, strip(88, 23, '#12082A'), 1, -58)}</g>` + G(0, 0, strip(88, 23, CARD), 1, 38) + G(0, 0, strip(88, 23, TAPE), 1, -58)) + [[Rt + 96, B + 92, 34], [Rt + 196, B + 150, 58], [Rt + 84, B + 206, 22]].map(([x, y, r]) => plusAt(x, y, r, p.deep)).join('');
    box.forEach(([x, y, w, h], i) => { const q = st[i], cx = x + w / 2 + (i === 1 ? 5 : i === 2 ? -5 : 0), rows = q.s.split('\n'), hh = 100 + 58 + rows.length * 42, y2 = y + (h - hh) / 2 + (i === 3 ? 6 : -2), up = rows.length > 1 ? 7 : 0, z = Math.min(34, ...rows.map((r) => one(r, 34, w - 34, 500)));
      o += mini(c, q, cx, y2 + 50 - up, up ? .57 : .64) + num(x + w - 46, y + 44, c.N(i + 1), p.deep, WH, 1, 28) + T(cx, y2 + 146 - up, q.h, one(q.h, 47, w - 48), p.ink) + rows.map((r, k) => T(cx, y2 + 190 - up + k * 47, r, z, p.ink, 'middle', 500)).join(''); });
    // فوق الجنبين: مين يسأل، وشو كان جوّا
    const ask = 1.62; return o + asker(150, T0 - 166 * ask, ask, p.deep, p.soft, p.ink) + G(362, T0 - 484, D('M-70 34 L-104 94 L-20 48Z', p.pop) + R(-114, -54, 228, 108, 40, p.pop) + T(0, 18, 'شو فيها؟', 51, WH)) + G(Rt + ah * .62, T0 - 100 * 1.06, pot.jar(p.pop, GOLD), 1.06) + G(Rt + ah * .2, T0 - 100 * .84, pot.tube(p.soft, p.deep), .84); },
  /** جريدة الصباح: المدير وراها يطلّ بجنب العنوان، والمانشيت أول سؤال، وتحته ثلاثة أبواب: المصدر والطقس والرأي. */
  numbernews: (c, st, s, top, end, X) => { const p = s.palette, K = p.ink, py = top + (c.en ? 102 : 58), more = end - py - 765, xa = 74, xb = W - 74, w = xb - xa, PALE = '#D9F1EF', pad = 34, L = xa + pad, Rr = xb - pad, k = c.en ? -1 : 1;
    const txt = (x: number, y: number, r: string, z: number, col: string, wt = 700) => start(c.en, X(x), y, r, z, col, wt);
    const my = py + 84, hy = my + 58, hh = Math.round(214 + more * .4), cy = hy + hh + 48, ph = Math.round(150 + more * .3), grip = cy - 34;
    // رأسه مائل نحو العنوان، والورقة تغطّي ما تحت أنفه
    let o = `<g transform="translate(${X(217)} ${py - 14}) scale(${1.2 * k} 1.2) rotate(5)">` + [-1, 1].map((q) => C(q * 105, 2, 22, SKIN)).join('') + D('M-109 34 V-20 C-109 -150 109 -150 109 -20 V34Z', SKIN) + D('M-112 -4 C-128 -164 128 -164 112 -4 C104 -50 78 -78 22 -80 C-30 -82 -88 -64 -112 -4Z', HAIR) + [-1, 1].map((q) => C(q * 42 + 6, -20, 12, K) + P(`M${q * 24} ${q > 0 ? -60 : -54} q${q * 18} -14 ${q * 38} 0`, HAIR, 9)).join('') + '</g>';
    o += [-1, 1].map((q) => { const x = 540 + q * (w / 2 + 8); return R(x - 36, grip - 8, 72, 170, 32, SKIN) + P(`M${540 + q * 606} ${end + 60} L${x} ${grip + 196}`, K, 104) + G(x + q * 4, grip + 160, R(-56, -20, 112, 40, 10, WH), 1, -q * 17); }).join('');
    o += R(xa + 8, py + 12, w, end - py + 20, 8, K, 'opacity=".16"') + D(`M${xa} ${py + 6} Q${xa + w * .25} ${py - 12} 540 ${py + 4} T${xb} ${py + 2} V${end + 20} H${xa}Z`, WH);
    // الترويسة
    const name = c.S('صباح الأرقام', 'The Morning Numbers'), nz = c.en ? 62 : 68, half = width(name, nz) / 2 + 26; o += T(540, my, name, nz, K) + [L, 540 + half].map((x) => R(x, my - 26, Rr - 540 - half, 7, 3, p.vivid) + R(x, my - 12, Rr - 540 - half, 3, 1, K)).join('') + R(L, my + 28, Rr - L, 9, 0, K);
    // المانشيت وصورته: رقم واحد رافع إيده بين أرقام ساكتة
    const iw = 336, q0 = st[0], ix = X(L + iw / 2), gy = hy + hh; o += R(ix - iw / 2, hy, iw, hh, 10, p.vivid) + `<defs><clipPath id="nxlead">${R(ix - iw / 2, hy, iw, hh, 10, WH)}</clipPath></defs><g clip-path="url(#nxlead)">` + R(ix - iw / 2, gy - 22, iw, 22, 0, K, 'opacity=".2"')
      + ([[-122, '٧', '7', 1, -7], [70, '٢', '2', 0, 8], [146, '٤', '4', 1, -6]] as [number, string, string, number, number][]).map(([x, a, e, dark, r]) => G(ix + x, gy - 52, tile(c.S(a, e), dark ? K : WH, dark ? WH : K, dark ? p.deep : p.soft), .74, r)).join('') + G(ix - 36, gy - 64, mini(c, q0, 0, 0), .84) + '</g>';
    const tw = Rr - L - iw - 30, h1 = one(q0.h, 92, tw), ty = hy + (hh - 214) / 2; o += num(X(Rr - 34), ty + 36, c.N(1), p.vivid, K, 1, 34) + txt(Rr, ty + 138, q0.h, h1, K) + txt(Rr, ty + 198, q0.s, one(q0.s, 43, tw, 500), K, 500) + R(L, gy + 24, Rr - L, 4, 0, K);
    // ثلاثة أعمدة تحت المانشيت، وبقيّة سطورها خطوط باهتة تكمل خلف الشريط
    const gap = 38, cw = (Rr - L - gap * 2) / 3, hz = Math.min(...st.slice(1).map((v) => one(v.h, 50, cw)));
    st.slice(1).forEach((q, i) => { const r = Rr - i * (cw + gap), cx = X(r - cw / 2), f = fit(q.s, cw, 35, 2, 500), y0 = cy + ph + 104 + (f.rows.length - 1) * 42 + 30;
      o += R(cx - cw / 2, cy, cw, ph, 10, PALE) + mini(c, q, cx, cy + ph / 2 + (i ? 4 : 17), .8) + num(X(r - 27), cy + 27, c.N(i + 2), K, WH, 1, 28) + txt(r, cy + ph + 56, q.h, hz, K) + f.rows.map((v, n) => txt(r, cy + ph + 104 + n * 42, v, f.z, K, 500)).join('') + (i ? R(X(r + gap / 2) - 1.5, cy, 3, end - cy, 0, K, 'opacity=".25"') : '');
      for (let y = y0, n = i; y < end - 20; y += 23, n++) { const lw = cw * [1, .93, .97, .88][n % 4]; o += R(c.en ? X(r) : r - lw, y, lw, 9, 4, K, 'opacity=".13"'); } });
    // أصابع تمسك الورقة من الطرفين، خارج عمود النص
    return o + [-1, 1].map((q) => [0, 1, 2, 3].map((i) => R(540 + q * (w / 2 - 4) - 27, grip + i * 33, 54, 30, 15, i % 2 ? '#EDBE8E' : SKIN)).join('')).join(''); },
};
export const OWN: Record<string, (c: Ctx, st: Step[], s: Still, end: number) => string> = {};
