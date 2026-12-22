/* صور OTP وQR وسوشال وGPS: أيقونات خطوات (MINI) وتخطيطات شرح (LAYOUT) وتخطيطات ترسم عنوانها بنفسها (OWN)، يجمعها still.ts.
   كل شرح هنا من عالم فيلم مشروعه: خزانة أدراج نام فيها الجوال، وشريط شرطة حول الإعلانات، ومفتاح ذهبي أسنانه الخطوات، ومسجّل يرجّع رحلة أمس.
   الأشكال تُرسم باتجاه العربية مرة واحدة، وmir يعكسها للإنجليزية، وU يعيد النص وعلامة الصح إلى وجههما. رسم توضيحي لا صورة شاشة. */
import {T, R, C, D, P, G, width, type Ctx} from './kit';
import {item, GOLD, GREEN, RED, WOOD, BARK, SKIN} from './goods';
import {face} from './gear';
import {WH, TAN, TAPE, CREAM, ASH, STEEL, RUST, KRAFT, HAIR, boss, sleeves} from './folk';
import {say, mini, one, spin, tick, type Lay, type Step, type Still} from './still';

const el = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${q}/>`;
/** داخل رسم معكوس: يعيد النص والصح إلى وجههما. */
const U = (c: Ctx, x: number, y: number, s: string, k = 1, r = 0) => G(x, y, c.en ? `<g transform="scale(-1 1)">${s}</g>` : s, k, r);
/** يعكس قطعة حول محورها في الإنجليزية. */
const mir0 = (c: Ctx, s: string) => c.en ? `<g transform="scale(-1 1)">${s}</g>` : s;
const S2 = (x: number, y: number, s: string, sx: number, sy = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})">${s}</g>`;

/* ═══ أو تي بي ═══ الخال من فيلم «جوالك القديم»: صحي، وشاشته ولعت، وعضلات الشريحة جاهزة. */
const inked = (k: string, f: (c: string, x: string) => string, c = WH, w = 13) => f(k, `stroke="${k}" stroke-width="${w}" stroke-linejoin="round"`) + f(c, '');
const cord = (k: string, d: string, w: number, c = WH) => P(d, k, w + 13) + P(d, c, w);
/** يد الجوال بقفّاز أبيض: المرساة المعصم والأصابع لفوق. */
const glove = (k: string, h: 'fist' | 'open') => h === 'open' ? P('M-15 -34 L-23 -60 M0 -38 L-1 -68 M15 -34 L22 -60 M-14 -14 L-38 -28', k, 28) + R(-28, -46, 56, 56, 24, k) + P('M-15 -34 L-23 -60 M0 -38 L-1 -68 M15 -34 L22 -60 M-14 -14 L-38 -28', WH, 15) + R(-21.5, -40, 43, 44, 18, WH)
  : R(-30, -48, 60, 58, 26, k) + R(-23.5, -41, 47, 45, 20, WH) + P('M4 -26 h12 M4 -12 h12', k, 5);
/** يد العميل من خارج الصورة بكمّ ثوبه وإبهامه لفوق: المرساة المعصم، والذراع جاية من اليسار. */
const agree = (k: string) => { const h = (q: string, w: number) => P('M8 -18 L-3 -72', q, 30 + w) + R(-20 - w / 2, -36 - w / 2, 84 + w, 78 + w, 26 + w / 2, q) + R(-60, -20 - w / 2, 60, 48 + w, 6, q);
  return inked(k, (q, x) => R(-300, -28, 250, 64, 0, q, x), WH, 12) + h(k, 12) + h(SKIN, 0) + inked(k, (q, x) => R(-62, -34, 24, 76, 7, q, x), ASH, 12) + P('M34 -13 h22 M30 5 h26 M34 23 h20', TAN, 5.5); };
const usb = (k: string) => inked(k, (q, x) => R(-15, -52, 30, 34, 4, q, x), ASH, 11) + inked(k, (q, x) => R(-23, -20, 46, 58, 10, q, x), WH, 11);
const shoe = (k: string) => inked(k, (q, x) => D('M-22 -26 H8 Q14 -16 32 -12 Q50 -8 50 12 H-24 Q-30 -8 -22 -26Z', q, x), WH, 11) + P('M-22 12 H49', k, 9);
const plaster = R(-66, -23, 132, 46, 22, TAPE) + R(-23, -23, 46, 46, 0, WOOD) + [-46, 46].map((x) => [-9, 9].map((y) => C(x - 6, y, 3.6, WOOD) + C(x + 8, y, 3.6, WOOD)).join('')).join('') + [-9, 9].map((y) => C(-9, y, 3.6, TAPE) + C(9, y, 3.6, TAPE)).join('');
const tash = (() => { const h = (s: number) => `C${s * 22} -34 ${s * 58} -32 ${s * 76} -1 Q${s * 88} 10 ${s * 102} 0 Q${s * 102} 37 ${s * 60} 35 C${s * 34} 30 ${s * 16} 24 0 12`; return D(`M0 -16 ${h(1)} M0 -16 ${h(-1)}Z`, WH, 'fill-rule="nonzero"'); })();
/** الجوال الخال صاحياً: جسمه ٣٠٠×٥٠٠ ومركزه الصفر، ونظره (lx,ly). */
const uncle = (c: Ctx, lx: number, ly: number) => { const K = c.p.ink, soft = c.p.soft;
  return R(-136, -240, 302, 502, 50, soft) + [-150, -72].map((y) => R(-160, y, 14, 62, 5, soft)).join('') + R(-150, -250, 300, 500, 48, ASH) + R(-141, -241, 282, 482, 40, K) + R(-120, -192, 240, 366, 20, c.p.pop) + D('M-120 -24 L48 -192 H92 L-120 20Z', WH, 'opacity=".12"') + R(-36, -223, 72, 11, 5.5, soft) + C(62, -217.5, 6.5, soft)
    + D('M141 -236 L128 -214 L120 -192 H70 L82 -178 L92 -176 L98 -160 L108 -158 L120 -138 V-192Z', K) + P('M82 -178 L50 -182 L28 -166 L-8 -172 M92 -176 L74 -152 L42 -146 M98 -160 L96 -134 M50 -182 L74 -152 M28 -166 L42 -146 L36 -132 M108 -158 L96 -134 L110 -116 M120 -198 L134 -218 M108 -200 L112 -226', WH, 5.5) + G(-124, -218, plaster, 1, -42)
    + G(0, 0, [-1, 1].map((s) => el(s * 92, 38, 20, 15, WH, 'opacity=".3"') + G(s * 54, -8, C(0, 0, 39, WH) + C(lx * 15, ly * 15 + 2, 18, K) + C(lx * 15 - 6, ly * 15 - 5, 6.5, WH)) + S2(s * 54, -80, D('M-42 10 C-34 -20 22 -26 44 2 C48 14 36 16 24 8 C6 0 -16 4 -30 18 C-40 24 -47 18 -42 10Z', WH), s, 1, s * -6)).join('')
      + D('M-40 58 H40 C38 110 -38 110 -40 58Z', K) + D('M-24 91 Q0 73 24 91 Q12 98 0 98 Q-12 98 -24 91Z', RED) + G(0, 46, tash), 1.08); };
/** الشريحة المفتولة: بطاقة ١٤٠×١٧٦ مركزها الصفر، وعضلات بطنها نقاط تلامسها الذهبية. */
const sim = (c: Ctx) => { const K = c.p.ink, beef = (q: string, x: string) => D('M58 -30 C66 -48 88 -50 100 -40 C108 -76 142 -72 144 -30 L142 -84 C142 -96 178 -96 178 -84 C188 -44 192 -4 166 14 C140 32 92 32 58 22Z', q, x) + R(133, -132, 52, 48, 20, q, x), arm = inked(K, beef) + P('M150 -112 h16 M150 -100 h16', K, 5) + P('M112 -14 q14 -10 26 -4', K, 5);
  return S2(0, 0, arm, 1) + S2(0, 0, arm, -1) + inked(K, (q, x) => D('M-70 -72 q0 -16 16 -16 H28 L70 -46 V72 q0 16 -16 16 H-54 q-16 0 -16 -16Z', q, x)) + D('M-70 -62 H54 L70 -46 V-40 H-70Z', RED) + P('M-72 -52 L-98 -66 M-72 -48 L-100 -40', RED, 11)
    + [-1, 1].map((s) => C(s * 25 + 4, -14, 9.5, K) + P(`M${s * 40} -36 L${s * 14} -27`, K, 8)).join('') + D('M-18 2 H18 C17 22 -17 22 -18 2Z', K) + R(-42, 26, 84, 54, 10, GOLD) + P('M0 26 V80 M-42 44 H42 M-42 62 H42', RUST, 5); };
/** بطل كل درج: المرساة وسط حافته، ويتدلّى فوق وجه درجه هو، فتبقى الصورة بجانب نصّ خطوتها لا نصّ التي قبلها. */
const POP: Record<string, (c: Ctx) => string> = {
  o2_sim: (c) => G(0, 32, [-1, 1].map((v) => P(`M${v * 28} 84 V122`, c.p.ink, 16) + S2(v * 30, 124, shoe(c.p.ink), v * .72, .72)).join('') + sim(c), .74),
  o2_shop: (c) => { const K = c.p.ink, wire = 'M70 -30 C112 -34 104 24 136 14 C156 6 144 -26 144 -46';
    return G(0, 106, inked(K, (q, x) => R(-84, -112, 168, 140, 6, q, x), CREAM, 11) + R(-66, -72, 52, 100, 4, '#CFE3FF', `stroke="${K}" stroke-width="7"`) + R(2, -72, 66, 52, 4, WH, `stroke="${K}" stroke-width="7"`) + G(35, -44, item.bag(c.p.vivid), .34)
      + inked(K, (q, x) => [0, 1, 2, 3, 4, 5].map((i) => D(`M${-102 + i * 34} -148 h34 v38 a17 15 0 0 1 -34 0Z`, q === K ? K : i % 2 ? WH : c.p.vivid, x)).join(''), WH, 11) + cord(K, wire, 12, WH) + G(144, -78, usb(K), .98, 5), .93); },
  o2_yes: (c) => { const K = c.p.ink, s = c.S('تمام', 'Yes!'), w = width(s, 58) + 62; return G(-112, 84, agree(K)) + G(68, 46, inked(K, (q, x) => D(`M${-w / 2} -32 q0 -22 22 -22 H${w / 2 - 22} q22 0 22 22 V30 q0 22 -22 22 H${-w / 2 + 46} L${-w / 2 - 8} 82 L${-w / 2 + 6} 44 q-6 -6 -6 -14Z`, q, x), GREEN, 12) + U(c, 0, 0, T(0, 19, s, 58, WH)), .9); },
};

/* ═══ سوشال ═══ المفتاح من فيلم «كلمة السر»، راجع لصاحبه ومبسوط. */
const VIO = '#7C3AED', BLU = '#1D4ED8', AIR = '#3DB5E6';
/** وجه المفتاح: مركزه الصفر ونصف قطره ١٠٠، ونظره (x,y). */
const keyface = (k: string, x: number, y: number) => [-1, 1].map((s) => C(s * 66, 26, 14, RED, 'opacity=".28"') + G(s * 37, -16, C(0, 0, 28, WH) + C(x * 12, y * 12, 14, k) + C(x * 12 - 5, y * 12 - 5, 4.6, WH)) + P(`M${s * 20} -60 q${s * 15} -13 ${s * 34} 1`, k, 8)).join('') + D('M-34 32 H34 C30 78 -30 78 -34 32Z', k) + D('M-20 58 Q0 44 20 58 Q0 74 -20 58Z', RED);

const c0 = '#111827';
/* ═══ كيو آر ═══ المحقق صاحب المقهى من فيلم «أيّ إعلان»، والمشتبه فيهم أنفسهم: ورقة وكيس ولوحة. */
/** كود زينة ثلاث زوايا وحشوة: ليس كوداً صالحاً. مركزه الصفر وضلعه z. */
const mark = (z: number, f: string, g = WH) => G(0, 0, [[-31, -31], [5, -31], [-31, 5]].map(([x, y]) => R(x, y, 26, 26, 4, f) + R(x + 6, y + 6, 14, 14, 2, g) + R(x + 10, y + 10, 6, 6, 0, f)).join('') + R(5, 5, 11, 11, 0, f) + R(20, 5, 11, 11, 0, f) + R(12, 20, 11, 11, 0, f), z / 62);
const tag = (z: number, f: string) => R(-z / 2 - 6, -z / 2 - 6, z + 12, z + 12, 6, WH) + mark(z, f);
const smile = (k: string, on: boolean) => on ? [-1, 1].map((s) => C(s * 15, 0, 5.5, k)).join('') + P('M-13 14 q13 14 26 0', k, 6) : P('M-23 0 q8 8 16 0 M7 0 q8 8 16 0', k, 5.5) + P('M-7 19 h14', k, 5.5);

/* ═══ جي بي إس ═══ شريط «رحلة أمس» وسيارة الفيلم نفسها. */
const TYRE = '#0A1230', ROAD = '#2B3447', DASH = '#F7C948';
/** السيارة: المرساة على الأرض تحت وسطها، ومقدّمتها لليمين. */
const van = () => G(0, -106, D('M-190 60 V-70 Q-190 -96 -164 -96 H60 V60Z', WH) + D('M60 60 V-66 H120 Q138 -66 148 -50 L186 6 Q192 14 192 26 V60Z', AIR) + D('M80 -44 H116 Q124 -44 130 -34 L152 2 H80Z', '#CFE3FF') + R(-190, 20, 250, 22, 0, AIR) + R(-196, 52, 392, 16, 8, '#0B2A6F') + [-110, 118].map((x) => C(x, 66, 40, TYRE) + G(x, 66, C(0, 0, 18, ASH) + R(-3, -18, 6, 36, 0, '#8794AE'), 1, 34)).join(''));
/** جنط وكفر: سمّاعة المسجّل عجلة. */
const wheel = (r: number) => C(0, 0, r, TYRE) + C(0, 0, r * .92, 'none', `stroke="#26345C" stroke-width="${r * .05}" stroke-dasharray="${r * .13} ${r * .1}"`) + C(0, 0, r * .72, STEEL) + C(0, 0, r * .62, '#1B2550') + [0, 1, 2, 3, 4].map((i) => G(0, 0, D(`M${-r * .11} ${-r * .1} L${-r * .15} ${-r * .66} H${r * .15} L${r * .11} ${-r * .1}Z`, ASH), 1, i * 72)).join('') + C(0, 0, r * .2, STEEL) + C(0, 0, r * .1, TYRE);
const tri = (x: number, s: number, k: string) => D(`M${x + s * 26} 0 L${x - s * 24} -32 V32Z`, k, `stroke="${k}" stroke-width="8" stroke-linejoin="round"`);

export const MINI: Record<string, (c: Ctx) => string> = {
  s2_lock: (c) => { const k = c.p.ink; return P('M-38 -6 V-32 C-38 -80 38 -80 38 -32 V-6', k, 17) + R(-64, -12, 128, 80, 20, k) + [0, 1, 2, 3].map((i) => C(-39 + i * 26, 28, 9.5, WH)).join('') + G(58, 60, C(0, 0, 33, WH) + spin(17, c.p.pop, 8)); },
  s2_link: (c) => { const k = c.p.ink; return P('M-44 -34 H44 M-44 -34 L0 46 L44 -34', k, 13) + G(-46, -36, R(-34, -34, 68, 68, 18, VIO) + R(-19, -13, 38, 28, 7, WH) + C(0, 1, 8, VIO) + R(-7, -19, 14, 8, 3, WH)) + G(46, -36, R(-34, -34, 68, 68, 18, c.p.pop) + D('M-10 -15 L17 0 L-10 15Z', WH, `stroke="${WH}" stroke-width="5" stroke-linejoin="round"`)) + G(0, 42, R(-34, -34, 68, 68, 18, BLU) + D('M0 -17 C12 -17 19 -9 19 0 C19 10 11 16 0 16 L-15 20 L-13 9 C-17 6 -19 3 -19 0 C-19 -9 -12 -17 0 -17Z', WH)); },
  s2_team: (c) => { const k = c.p.ink; return G(-52, 20, C(0, 0, 47, k) + face(41, BLU)) + G(52, 20, C(0, 0, 47, k) + face(41, VIO)) + G(0, -20, C(0, 0, 57, k) + face(51, c.p.pop)); },
  s2_ok: (c) => { const k = c.p.ink; return R(-60, -70, 120, 134, 16, WH, `stroke="${k}" stroke-width="8"`) + R(-44, -54, 88, 70, 8, AIR) + C(20, -34, 11, GOLD) + D('M-44 16 V-4 L-20 -28 L4 -2 L16 -14 L44 12 V16Z', GREEN) + R(-44, 30, 56, 11, 5.5, '#9CC9DF') + G(52, 50, C(0, 0, 37, WH) + C(0, 0, 31, GREEN) + tick(WH, 10)); },
  t2_back: (c) => tri(-32, -1, c.p.ink) + tri(24, -1, c.p.ink), t2_stop: (c) => R(-37, -40, 28, 80, 8, c.p.ink) + R(9, -40, 28, 80, 8, c.p.ink), t2_play: (c) => G(3, 0, tri(0, 1, c.p.ink), 1.22),
  t2_time: (c) => R(-10, -62, 20, 18, 5, c.p.ink) + R(-19, -68, 38, 13, 6, c.p.ink) + G(0, 2, R(-6, -56, 12, 14, 4, c.p.ink), 1, 42) + C(0, 2, 46, c.p.ink) + C(0, 2, 35, WH) + D('M0 2 V-33 A35 35 0 0 1 30 20Z', c.p.pop) + P('M0 2 V-22 M0 2 L18 13', c.p.ink, 8) + C(0, 2, 6, c.p.ink),
  q2_spots: () => `<g transform="translate(0 3) scale(.86)">` + G(-72, 0, R(-30, -72, 60, 130, 6, BARK) + R(-23, -65, 46, 123, 4, KRAFT) + C(16, 6, 5, GOLD) + G(-2, -30, tag(24, BLU), 1, -4)) + G(3, 6, D('M-33 -14 H33 L41 62 H-41Z', RED) + P('M-16 -12 V-26 C-16 -48 16 -48 16 -26 V-12', RED, 8) + G(0, 26, tag(28, RED))) + G(76, 0, R(-3, -84, 6, 16, 2, c0) + R(-27, -72, 54, 122, 0, GREEN) + R(-31, -76, 62, 9, 4, c0) + R(-36, 48, 72, 11, 5, c0) + G(0, -14, tag(28, GREEN))) + '</g>',
  q2_dyn: (c) => { const k = c.p.ink; return G(-34, 8, R(-58, -58, 116, 116, 14, WH) + mark(84, k), 1, -5) + G(54, -26, D('M-34 26 L-46 58 L-4 34Z', GREEN, `stroke="${WH}" stroke-width="14" stroke-linejoin="round"`) + R(-48, -36, 96, 72, 20, GREEN, `stroke="${WH}" stroke-width="7"`) + D('M-30 24 L-46 58 L-4 30Z', GREEN) + P('M-32 0 H0 M-16 -16 V16', WH, 10) + T(21, 19, c.N(1), 53, WH), 1, 4); },
  q2_week: (c) => { const k = c.p.ink; return R(-74, -58, 148, 126, 16, WH) + D('M-74 -22 V-42 q0 -16 16 -16 H58 q16 0 16 16 V-22Z', RED) + [-34, 34].map((x) => R(x - 6, -72, 12, 30, 6, k)).join('') + [0, 1, 2, 3, 4, 5, 6].map((i) => { const x = -47 + (i % 4) * 31.5, y = 4 + Math.floor(i / 4) * 34; return i === 6 ? C(x + 1, y + 1, 18, GREEN) + G(x + 1, y + 1, tick(WH, 14), .52) : R(x - 10, y - 9, 21, 20, 5, k); }).join(''); },
  q2_rank: (c) => { const k = c.p.ink; return `<g transform="translate(-4 4) scale(.94)">` + G(-46, 6, R(-38, -36, 76, 102, 0, GREEN) + R(-44, -42, 88, 12, 5, k) + R(-50, 60, 100, 14, 6, k) + G(0, -12, smile(k, true), 1.05) + G(0, 37, tag(26, GREEN)) + D('M-28 -44 L-35 -76 L-14 -61 L0 -83 L14 -61 L35 -76 L28 -44Z', WH, `stroke="${k}" stroke-width="7" stroke-linejoin="round"`)) + G(56, 16, R(-34, -46, 68, 98, 5, WH) + R(-27, -39, 54, 44, 0, '#2AA8E0') + G(0, -20, smile(k, false), .86) + G(0, 27, mark(30, k)), 1, 8) + P('M72 -56 h15 l-15 17 h15 M97 -80 h20 l-20 23 h20', k, 7) + '</g>'; },
};
export const LAYOUT: Record<string, Lay> = {
  /** خزانة أدراج: كل درج خطوة ومقبضه رقمها، ومن طرفه يطلع بطلها. والأول هو الجوال نفسه يقوم من نومه. */
  o2_drawers: (c, st, s, top, end, X, mir) => { const {ink} = s.palette, y0 = top + 20, a = y0 + 50, bot = end - 32, H = (bot - a) / st.length, ft = 142, op = H - ft - 4, [hx, hy] = c.en ? [208, 14] : [232, 6];
    let o = R(100, bot - 8, 88, 34, 9, '#8A5320') + R(892, bot - 8, 88, 34, 9, '#8A5320') + R(66, y0 + 20, 948, bot - y0 - 20, 14, BARK);
    st.forEach((q, i) => { const y = a + i * H, f = y + op, m = f + ft / 2 + 5;
      o += R(96, y, 888, op + 30, 0, '#8A5320') + R(96, y, 888, 15, 0, ink, 'opacity=".3"') + D(`M96 ${y + 6} L46 ${f + 6} V${f + 40} H96Z M984 ${y + 6} L1034 ${f + 6} V${f + 40} H984Z`, KRAFT);
      if (i === 0) o += R(30, y0, 1020, 52, 16, BARK) + R(30, y0, 1020, 33, 16, WOOD) + R(52, y0 + 6, 976, 7, 3.5, TAPE, 'opacity=".7"') + mir(G(188, Math.max(f - 158, 232), `<g>${P(`M146 60 Q${hx - 6} 74 ${hx} ${hy}`, ink, 17)}${G(hx, hy, `<g transform="scale(-1 1)">${glove(ink, 'open')}</g>`, 1.12, 12)}</g>` + uncle(c, .75, .35), .78, -5));
      o += (i < st.length - 1 ? R(66, f + ft - 4, 948, 12, 0, ink, 'opacity=".22"') : '') + R(46, f, 988, ft, 20, BARK) + R(46, f, 988, ft - 9, 18, WOOD) + R(46, f, 988, 19, 9.5, TAPE) + (POP[q.art] ? mir(G(206, f, POP[q.art](c))) : '');
      if (i === 0) o += mir([[190, 196, 80, -8], [268, 286, 64, 6]].map(([x0, x1, dy, r]) => R(x0 - 8.5, f - 1, 17, 14, 0, ink) + P(`M${x0} ${f + 9} C${x0} ${f + 30} ${x1} ${f + 24} ${x1} ${f + dy}`, ink, 17) + S2(x1, f + dy + 6, shoe(ink), .95, .95, r)).join(''))
        + mir(G(96, f + 16, P('M-6 -96 Q-34 -50 0 -6', ink, 13.5) + glove(ink, 'fist'), .92, -4));
      o += C(X(962), m + 6, 43, BARK) + C(X(962), m, 41, GOLD) + P(`M${X(962) - 26} ${m - 14} A30 30 0 0 1 ${X(962) - 10} ${m - 28}`, WH, 6, 'opacity=".8"') + T(X(962), m + 18, c.N(i + 1), 50, ink) + say(c, X(894), m - 10, q, 486, ink, 53, 37); });
    return o; },
  /** مفتاح ذهبي عملاق: وجهه في زاوية العنوان، وكل سنّ من أسنانه خطوة، ونقطة كلمة السر رقمها. */
  s2_key: (c, st, s, top, end, X, mir) => { const {ink} = s.palette, hx = 186, hy = 194, k = 1.08, a = Math.max(top + 40, hy + 100 * k + 58), bot = end - 28, gap = 25, h = (bot - a - gap * (st.length - 1)) / st.length, x2 = (i: number) => i % 2 ? 1004 : 1036, dark = '#D9981C', tz = Math.min(...st.map((q) => one(q.h, 56, 424)));
    const tooth = (i: number, dy = 0, hh = h) => { const y = a + i * (h + gap) + dy; return `M${hx} ${y} H${x2(i) - 38} q38 0 38 38 V${y + hh - 38} q0 38 -38 38 H${hx}Z`; };
    const loops = [[0, -106], [-104, -14], [104, -14]].map(([x, y]) => [hx + x * k, hy + y * k]), form = (f: string) => loops.map(([x, y]) => C(x, y, 40 * k, 'none', `stroke="${f}" stroke-width="${25 * k}"`)).join('') + C(hx, hy, 100 * k, f) + R(hx - 58, hy + 96 * k, 116, 34, 15, f) + R(hx - 46, hy + 96 * k + 36, 92, 22, 11, f) + R(hx - 34, hy + 90 * k, 68, bot + 14 - hy - 90 * k, 30, f) + R(hx, a, 96, bot - a, 0, f) + st.map((_, i) => D(tooth(i), f)).join('');
    let o = `<g transform="translate(10 13)" opacity=".14">${form(ink)}</g>` + form(GOLD) + C(hx, hy, 86 * k, 'none', `stroke="${dark}" stroke-width="8" opacity=".7"`) + R(hx - 58, hy + 96 * k + 20, 116, 14, 7, dark, 'opacity=".75"') + R(hx + 4, hy + 96 * k + 62, 22, bot - hy - 96 * k - 74, 11, dark, 'opacity=".6"') + P(`M${hx - 88} ${hy - 50} A${101 * k * .8} ${101 * k * .8} 0 0 1 ${hx - 50} ${hy - 88}`, '#FFE3A1', 9) + G(hx, hy, keyface(ink, .75, .35), k);
    o += st.map((_, i) => { const y = a + i * (h + gap); return D(`M${hx + (i < st.length - 1 ? 96 : 34)} ${y + h - 13} H${x2(i) - 12} Q${x2(i) - 26} ${y + h} ${x2(i) - 38} ${y + h} H${hx + (i < st.length - 1 ? 96 : 34)}Z`, dark, 'opacity=".7"') + R(hx + 78, y + 9, x2(i) - hx - 128, 7, 3.5, '#FFE3A1', 'opacity=".75"'); }).join('');
    o = mir(o);
    st.forEach((q, i) => { const m = a + i * (h + gap) + h / 2 - 3, nx = x2(i) - 70; o += C(X(nx), m, 45, ink) + T(X(nx), m + 19, c.N(i + 1), 54, GOLD) + say(c, X(nx - 72), m - 6, q, x2(i) - 598, ink, tz, 38) + mini(c, q, X(358), m, Math.min(1, h / 172)); });
    return o; },
  /** شريط شرطة حول مسرح الإعلان: كل شريط خطوة، والرقم علامة دليل، والمحقق واقف وراء الشريط الأول. */
  q2_tape: (c, st, s, top, end, X, mir) => { const {vivid, light, deep, pop} = s.palette, n = st.length, a = top + 101, bot = end - 23, gap = 25, h = (bot - a - gap * (n - 1)) / n, rot = [1.15, -.95, 1.05, -.85];
    const bars = (x: number, y: number, hh: number, w = 30) => D(`M${x} ${y + hh} L${x + hh * .42} ${y} h${w} L${x + w} ${y + hh}Z`, deep);
    // المحقق وعدسته في زاوية العنوان
    const cap = G(0, -478, el(0, -78, 178, 30, deep) + D('M-108 -82 C-116 -190 -78 -222 -34 -206 Q0 -192 34 -206 C78 -222 116 -190 108 -82 Q0 -58 -108 -82Z', deep) + D('M-109 -112 Q0 -84 109 -112 L108 -80 Q0 -54 -108 -80Z', pop), .56), hands: [number, number][] = [[-122, -196], [122, -338]];
    const glass = G(66, -484, R(-10, 64, 20, 96, 8, deep) + C(0, 0, 60, WH) + C(0, 0, 60, SKIN) + el(0, 2, 44, 46, WH) + C(14, -2, 25, deep) + C(5, -11, 8, WH) + P('M-40 -46 q38 -24 80 -4', HAIR, 13) + C(0, 0, 64, 'none', `stroke="${deep}" stroke-width="15"`), 1, -16);
    let o = mir(`<defs><clipPath id="q2man"><rect x="-60" y="0" width="620" height="${top + 38}"/></clipPath></defs><g clip-path="url(#q2man)">` + C(150, 206, 180, light) + G(146, 796, boss({...c, en: false, ink: deep, bg: light}, 1, 0, {x: .9, y: -.1, mouth: 'smile', brow: .7}) + cap + sleeves(c, hands, 1) + glass + sleeves(c, hands, 2), 1.27) + '</g>');
    // الشريط الرفيع
    const z = 38, w = c.S('ممنوع التخمين', 'NO GUESSING'), ww = width(w, z), step = ww + 118, y1 = top + 18; o += `<g transform="rotate(${c.en ? -1.9 : 1.9} 540 ${y1 + 30})">` + R(-60, y1 + 7, 1200, 60, 0, '#000', 'opacity=".35"') + R(-60, y1, 1200, 60, 0, vivid) + [-2, -1, 0, 1, 2].map((i) => T(540 + i * step, y1 + 43, w, z, deep) + bars(540 + (i + .5) * step - 34, y1, 60, 18) + bars(540 + (i + .5) * step, y1, 60, 18)).join('') + '</g>';
    st.forEach((q, i) => { const y = a + i * (h + gap), m = y + h / 2; o += `<g transform="rotate(${rot[i % 4] * (c.en ? -1 : 1)} 540 ${m})">` + R(-60, y + 9, 1200, h, 0, '#000', 'opacity=".4"') + R(-60, y, 1200, h, 0, vivid) + R(-60, y + h - 11, 1200, 11, 0, '#D39C00') + mir([-118, -62, 1022, 1078].map((x) => bars(x, y, h)).join(''))
      + G(X(942), m - 2, mir0(c, D('M36 -52 L62 40 L46 52Z', '#2A3550') + D('M-48 52 L-34 -52 H36 L50 52Z', deep)) + T(0, 24, c.N(i + 1), 68, vivid)) + say(c, X(866), m - 8, q, 500, deep, 58, 39) + mini(c, q, X(206), m - 2, Math.min(1.06, h / 156)) + '</g>'; });
    return o; },
  /** مسجّل كبير سمّاعاته عجلات: الشريط «رحلة أمس»، وكل زرّ خطوة. اتجاه أزرار التشغيل واحد في اللغتين. */
  t2_deck: (c, st, s, top, end, X, mir) => { const {ink, pop, light, soft} = s.palette, y0 = top + 26, bot = end - 26, n = st.length, sh = '#C9620F', kh = 372, ky = bot - 32 - kh, uh = ky - y0 - 116, cy = y0 + 25 + uh / 2, kw = 232, kg = 12, x0 = 540 - (n * kw + (n - 1) * kg) / 2;
    let o = mir(G(262, y0 + 2, `<g transform="scale(-1 1)">${van()}</g>`, .6) + [0, 1, 2].map((i) => P(`M${c.en ? 128 : 122 - i * 7} ${y0 - 92 + i * 32} h${-62 + i * 8}`, pop, 9)).join('')) + R(40, y0 + 14, 1000, bot - y0, 62, '#000', 'opacity=".28"') + R(40, y0, 1000, bot - y0, 62, sh) + R(40, y0, 1000, bot - y0 - 20, 62, pop) + R(96, y0 + 9, 888, 8, 4, '#FFC38C', 'opacity=".8"');
    const r = Math.min(122, uh / 2 - 2); o += [184, 896].map((x) => G(x, cy, wheel(r), 1, x < 540 ? 12 : -20)).join('');
    // باب الشريط
    const w = 424, dh = uh, l = 540 - w / 2, t = cy - dh / 2, q1 = t + dh - 84; o += R(l, t, w, dh, 30, TYRE) + R(l + 20, t + 20, w - 40, dh - 40, 20, CREAM) + R(l + 40, t + 36, w - 80, 76, 10, WH) + R(l + 40, t + 104, w - 80, 11, 0, AIR) + T(540, t + 89, c.S('رحلة أمس', 'Yesterday’s trip'), c.en ? 38 : 54, ink) + R(540 - 156, q1 - 52, 312, 104, 52, ink) + P(`M${540 - 98} ${q1} H${540 + 98}`, ROAD, 48) + P(`M${540 - 34} ${q1} H${540 + 34}`, DASH, 7, 'stroke-dasharray="16 16"') + [-103, 103].map((x) => G(540 + x, q1, C(0, 0, 36, WH) + C(0, 0, 29, TYRE) + C(0, 0, 16, ASH) + [0, 1, 2].map((i) => G(0, 0, R(-2.5, -16, 5, 32, 0, '#8794AE'), 1, i * 60)).join(''), 1.16, 18)).join('');
    const lb = c.S('السيارة فيها جهاز، والسائق يدري', 'The van has a tracker, and the driver knows'), lz = one(lb, 38, 700), lw = width(lb, lz) + 64; o += G(540, ky - 48, R(-lw / 2 - 14, -28, lw + 28, 64, 12, sh) + R(-lw / 2 - 14, -34, lw + 28, 64, 12, WH) + [-1, 1].map((v) => C(v * (lw / 2 - 4), -2, 6, soft)).join('') + T(0, lz * (c.en ? .3 : .24), lb, lz, ink));
    // الأزرار
    st.forEach((q, i) => { const cx = X(x0 + kw / 2 + (n - 1 - i) * (kw + kg)), dn = i === 0 ? 18 : 0, y = ky + dn, f = i === 0 ? DASH : WH, rows = q.s.split('\n'), sz = Math.min(...st.flatMap((v) => v.s.split('\n')).map((x) => one(x, 38, kw - 20, 500))), sg = c.en ? -1 : 1;
      o += R(cx - kw / 2 - 5, ky - 6, kw + 10, kh + 34, 30, TYRE, 'opacity=".38"') + R(cx - kw / 2, y, kw, kh + 20 - dn, 26, i === 0 ? '#C99A1E' : soft) + R(cx - kw / 2, y, kw, kh - 6 - dn, 26, f) + R(cx - kw / 2 + 24, y + 9, kw - 48, 7, 3.5, i === 0 ? '#FFE79B' : light)
        + G(cx, y + 92, MINI[q.art](c)) + C(cx + sg * (kw / 2 - 36), y + 40, 25, ink) + T(cx + sg * (kw / 2 - 36), y + 51, c.N(i + 1), 32, WH) + T(cx, y + 210, q.h, one(q.h, 62, kw - 24), ink) + rows.map((x, j) => T(cx, y + 264 + j * 46, x, sz, ink, 'middle', 500)).join(''); });
    return o; },
};
export const OWN: Record<string, (c: Ctx, st: Step[], s: Still, end: number) => string> = {};
