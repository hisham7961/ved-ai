/* مشاهد نكسورا أو بي: ألف رقم تمطر على مدير واحد، ورقم واحد منها فقط يرفع يده. المدير نفسه والشمسية نفسها
   والبلاطة الذهبية نفسها من أول مشهد إلى آخره. كلها استعارات: لا شاشة من النظام، ولا رقم يُقرأ كإحصاء. */
import {T, R, C, D, P, G, b, e, io, cl, lerp, sin, on, box, check, cross, type Ctx} from './kit';
import {item, person, note, RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {truck, spark, cloud} from './gear';
const INK = '#02162E', TEAL = '#00BDB6', SOFT = '#7FDEDA', MIST = '#E6F7F6', POP = '#818CF8', WH = '#FFFFFF', HAIR = '#2B2320';
type Sc = (c: Ctx) => string;
type Arm = [number, number, number, number];
type Pose = {l?: Arm; r?: Arm; back?: boolean; look?: [number, number]; brow?: number; mouth?: string; legs?: boolean; tilt?: number; under?: 'l' | 'r'; held?: string};
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const deg = (a: number) => a * Math.PI / 180;
const flip = (x: number, y: number, s: string, k = 1, sx = 1, r = 0) => k <= 0 ? '' : `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k * sx} ${k})">${s}</g>`;
/** لون أغمق من لوحة المشروع نفسها: طبقة حبر خفيفة فوق الشكل. */
const dark = (f: (c: string, x?: string) => string, c: string, k = .28) => f(c) + f(INK, `opacity="${k}"`);
/** حدّ كحلي واحد حول أجزاء متراكبة، ثم تعبئتها. */
const inked = (f: (c: string, x: string) => string, c = WH, w = 12) => f(INK, `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`) + f(c, '');
/* ---------- البلاطات ---------- */
const SET = ['7', '#', '3', '5', '+', '9', '2', '%', '8', '?', '4', '6', '=', '1'];
/** خانة واحدة أو رمز، للزينة فقط. */
const mark = (c: Ctx, i: number) => { const m = SET[i % SET.length]; return m === '?' ? c.S('؟', '?') : m === '%' ? c.S('٪', '%') : m >= '0' && m <= '9' ? c.N(m) : m; };
/** بلاطة ١٠٠×١٠٠ مركزها الصفر وتحتها سماكتها. gap لون الفراغ حولها. */
const tile = (s: string, f = WH, fg = INK, side = SOFT, gap = '') => (gap ? R(-57, -57, 114, 126, 30, gap) : '') + R(-50, -38, 100, 100, 24, side) + R(-50, -50, 100, 100, 24, f) + (s ? T(0, 25, s, 72, fg) : '');
const tone = (i: number): [string, string, string] => i % 7 === 3 ? [INK, WH, '#0B1F37'] : i % 5 === 1 ? [SOFT, INK, WH] : [WH, INK, SOFT];
/** كفّ مفتوحة: المرساة المعصم. */
const palm = (f: string, sg = 1, x = '') => [-34, -12, 11, 33].map((a, i) => G(0, -20, R(-6, [-42, -48, -47, -40][i], 12, 44, 6, f, x), 1, a)).join('') + G(-sg * 12, -8, R(-6.5, -34, 13, 34, 6.5, f, x), 1, -sg * 74) + R(-19, -36, 38, 44, 16, f, x);
/** إصبع يشير يميناً: المرساة المعصم. */
const point = (f: string, x = '') => R(30, -24, 66, 22, 11, f, x) + R(0, -26, 56, 54, 20, f, x) + G(16, -18, R(-9, -30, 18, 36, 9, f, x), 1, 16);
type Kid = {wave?: number; mood?: 'hi' | 'oh'; legs?: boolean; ph?: number; gap?: string; look?: number; f?: string; buzz?: number};
/** البلاطة التي تحتاجك: بوجه ويد مرفوعة جهة sg. القدمان عند +١٠٠. */
const kid = (t: number, sg = 1, o: Kid = {}) => { const {wave = 1, mood = 'hi', legs = false, ph = 0, gap = '', look = 0, f = GOLD, buzz = 0} = o, bl = (t * .33 + .2 + ph * .13) % 1 < .04 ? .15 : 1, d = `M0 0 Q${sg * 40} -8 ${sg * 33} -68`, bz = `M${sg * 33 - 54} -128 q-12 18 -4 38 M${sg * 33 + 54} -128 q12 18 4 38`;
  const arm = (q: string, w: number) => P(d, q, w) + G(sg * 33, -72, palm(q, sg, w > 24 ? `stroke="${q}" stroke-width="14"` : ''));
  return (legs ? P('M-20 50 V88 M20 50 V88', INK, 12) + P('M-36 94 H-18 M18 94 H36', INK, 14) : '') + G(sg * 40, -12, (gap ? arm(gap, 34) : '') + arm(f, 20) + (buzz > .1 ? (gap ? P(bz, gap, 22) : '') + P(bz, INK, 8) : ''), 1, wave * 12 * sin(t, 1.25, ph))
    + (gap ? R(-57, -57, 114, 126, 30, gap) : '') + (legs ? P(`M${-sg * 44} 6 q${-sg * 26} 12 ${-sg * 18} 40`, f, 19) : '') + dark((q, x) => R(-50, -38, 100, 100, 24, q, x), f) + R(-50, -50, 100, 100, 24, f)
    + [-18, 18].map((x) => G(x + look, -10, `<ellipse rx="7.5" ry="${8.5 * bl}" fill="${INK}"/>`)).join('') + (mood === 'hi' ? P('M-15 14 q15 16 30 0', INK, 6.5) : `<ellipse cx="0" cy="20" rx="8" ry="10" fill="${INK}"/>`); };
/* ---------- المدير ---------- */
/** المدير نفسه في كل المشاهد. الذراع: كوع ثم كفّ. القدمان عند +١٦٦ كما في person. brow موجب قلق وسالب عناد. */
const boss = (x: number, y: number, s: number, t: number, o: Pose = {}) => { const [dx, dy] = o.look || [0, 0], bl = (t * .27 + .4) % 1 < .03 ? .12 : 1, br = o.brow || 0, by = -79 + dy * .4, bx = dx * .5;
  const arm = (sx: number, a?: Arm) => { if (!a) return ''; const [ex, ey, hx, hy] = a, L = Math.hypot(hx - ex, hy - ey) || 1, ux = (hx - ex) / L, uy = (hy - ey) / L, d = `M${sx} -4 L${ex} ${ey} L${hx - ux * 27} ${hy - uy * 27}`; return C(hx, hy, 15, SKIN) + P(d, INK, 26) + P(d, WH, 26, 'opacity=".1"') + G(hx - ux * 14, hy - uy * 14, R(-4, -13, 8, 26, 3, WH), 1, Math.atan2(uy, ux) * 180 / Math.PI); };
  const M: Record<string, string> = {smile: P('M-9 -47 q9 8 18 0', HAIR, 4), flat: P('M-7 -45 h14', HAIR, 4), oh: C(0, -45, 5, HAIR), wavy: P('M-11 -44 q5 -6 10 0 t10 0', HAIR, 4)};
  const face = C(0, -68, 38, SKIN) + D('M-39 -68 C-44 -126 44 -126 39 -68 C35 -84 26 -93 8 -94 C-10 -95 -30 -90 -39 -68Z', HAIR) + [-13, 13].map((q) => G(q + dx, -65 + dy, `<ellipse rx="4.4" ry="${4.8 * bl}" fill="${INK}"/>`)).join('') + P(br ? `M${bx - 20} ${by + br} L${bx - 8} ${by - br} M${bx + 20} ${by + br} L${bx + 8} ${by - br}` : `M${bx - 20} ${by} q6 -5 12 -1 M${bx + 20} ${by} q-6 -5 -12 -1`, HAIR, 4.2) + (M[o.mouth || 'smile'] || '');
  const head = R(-12, -50, 24, 26, 8, SKIN) + C(-38, -66, 8, SKIN) + C(38, -66, 8, SKIN) + (o.back ? C(0, -68, 38.5, HAIR) : face), L = arm(-44, o.l), A = arm(44, o.r);
  return G(x, y, (o.legs === false ? '' : R(-28, 84, 25, 76, 9, INK) + R(3, 84, 25, 76, 9, INK) + R(-38, 152, 36, 14, 7, INK) + R(2, 152, 36, 14, 7, INK)) + (o.under === 'l' ? L : '') + (o.under === 'r' ? A : '') + D('M-54 98 V14 C-54 -22 -34 -34 -14 -36 H14 C34 -34 54 -22 54 14 V98Z', INK) + (o.back ? P('M0 40 V96', WH, 3, 'opacity=".25"') : D('M-19 -37 H19 L0 24Z', WH) + D('M-7 -31 H7 L4 -20 L10 8 L0 21 L-10 8 L-4 -20Z', POP)) + G(0, -40, G(0, 40, head), 1, o.tilt || 0) + (o.back ? D('M-20 -34 Q0 -44 20 -34 L16 -24 Q0 -32 -16 -24Z', WH) : '') + (o.held || '') + (o.under === 'l' ? '' : L) + (o.under === 'r' ? '' : A), s); };
/** موظف بوجه بسيط، وبحجاب إن أُعطي لونه. */
const crew = (x: number, y: number, s: number, f: string, t: number, veil = '') => person(x, y, s, f, t, 0, '', INK) + G(x, y, (veil ? D('M-46 -64 C-50 -130 50 -130 46 -64 C46 -40 40 -20 46 0 C20 14 -20 14 -46 0 C-40 -20 -46 -40 -46 -64Z', veil) + `<ellipse cx="0" cy="-64" rx="28" ry="32" fill="${SKIN}"/>` : '') + [-12, 12].map((q) => C(q, -65, 4.8, INK)).join('') + P('M-9 -49 q9 8 18 0', HAIR, 4), s);
/** الشمسية المفتوحة: المرساة الكفّ. */
const umb = (r: number, L: number, H: number) => { const xs = [-1, -.6, -.2, .2, .6, 1].map((q) => q * r), top = -L - H, m = top + H * .42;
  return P(`M0 30 V${-L - H * .5}`, INK, 11) + P('M0 30 q0 22 -19 22 q-17 0 -17 -18', INK, 11) + xs.slice(0, 5).map((a, i) => { const z = xs[i + 1], w = z - a; return D(`M0 ${top} C${a * .78} ${top} ${a} ${m} ${a} ${-L} q${w / 2} ${-r * .13} ${w} 0 C${z} ${m} ${z * .78} ${top} 0 ${top}Z`, i % 2 ? WH : POP); }).join('') + R(-5, top - 16, 10, 22, 5, INK); };
/** الشمسية المطوية معلّقة من مقبضها على حافة. */
const furled = () => P('M0 70 V6 q0 -22 -20 -22 q-18 0 -18 20', INK, 12) + D('M-9 58 H9 L29 100 L7 238 H-7 L-29 100Z', POP) + D('M-3 58 H3 L11 100 L2.5 238 H-2.5 L-11 100Z', WH) + R(-25, 120, 50, 11, 5, INK) + R(-4, 232, 8, 26, 4, INK);
const cup = (f: string) => P('M36 -20 C74 -20 74 30 34 28', f, 13) + D('M-46 -40 H40 V26 q0 34 -34 34 H-12 q-34 0 -34 -34Z', f) + R(-46, -40, 86, 12, 6, INK, 'opacity=".16"');
const steam = (x: number, y: number, t: number, c: string) => [0, 1, 2].map((i) => { const k = (t * .45 + i / 3) % 1; return G(x + (i - 1) * 22, y - 46 * k, P('M0 0 q11 -12 0 -24 t0 -24', c, 7), .8 + .3 * k, 0, .85 * Math.sin(k * Math.PI)); }).join('');
/** نابض بين نقطتين: لفّات أمامية سميكة وخلفية أخفّ. */
const coil = (x0: number, y0: number, x1: number, y1: number, n = 6, a = 30) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1, h = L / n; let back = '', fr = ''; for (let i = 0; i < n; i++) { back += `M${a} ${((i + .55) * h).toFixed(1)} L${-a} ${((i + 1) * h).toFixed(1)}`; fr += `M${-a} ${(i * h).toFixed(1)} L${a} ${((i + .55) * h).toFixed(1)}`; } return G(x0, y0, P(back, INK, 9, 'opacity=".38"') + P(fr, INK, 13), 1, Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI - 90); };
/** ملف عنيد: وجه وإصبع يشير بزاوية ang من جهة sd. k من ٠ نائم إلى ١ صاحٍ. */
const stub = (label: string, f: string, k: number, sd: 1 | -1, ang: number, bars: number[], spec = false) => { const a = cl(k), lx = 8 * Math.cos(deg(ang)), ly = 8 * Math.sin(deg(ang)), hy = 30 + 30 * Math.sin(deg(ang)), back = (q: string, x = '') => D('M-134 100 V-98 q0 -18 18 -18 H-40 q8 0 12 7 l12 21 H116 q18 0 18 18 V100Z', q, x);
  return dark(back, f, .32) + G(8, -92, R(-104, -42, 208, 110, 8, WH) + bars.map((h, i) => R(-82 + i * 34, 28 - h, 24, h, 4, INK)).join(''), 1, sd * 2.5) + R(-140, -64, 280, 172, 24, f)
    + (a > .5 ? [-38, 38].map((x) => C(x, -18, 24, WH) + C(x + lx, -18 + ly, 11, INK)).join('') + P('M-66 -52 L-22 -40 M66 -52 L22 -40', INK, 9) + (spec ? [-38, 38].map((x) => C(x, -18, 29, 'none', `stroke="${INK}" stroke-width="7"`)).join('') + P('M-9 -18 H9', INK, 7) : '') + P('M-13 21 h26', INK, 7) : P('M-56 -18 q16 14 32 0 M24 -18 q16 14 32 0', INK, 7)) + T(0, 84, label, label.length > 8 ? 46 : 56, INK, 'middle', 700, `opacity="${a.toFixed(2)}"`)
    + (k > .3 ? G(sd * 122, hy, inked(point), cl((k - .3) / .5), ang) : ''); };
/** ديك الصبح يواجه اليسار. المرساة القدمان. */
const rooster = (t: number, crow: number) => P('M-8 -50 V-4 M28 -50 V-4 M-30 0 H6 M8 0 H46', INK, 9) + D('M84 -138 C96 -200 150 -240 198 -214 C160 -206 138 -176 128 -120Z', TEAL) + D('M92 -128 C120 -178 178 -190 210 -154 C170 -158 144 -140 128 -98Z', POP) + D('M92 -112 C128 -142 176 -136 196 -102 C164 -112 140 -104 116 -78Z', INK)
  + G(-20, -130, G(20, 130, D('M-74 -228 C-86 -260 -60 -264 -56 -246 C-52 -272 -28 -270 -30 -246 C-20 -260 -4 -246 -22 -220 C-36 -236 -58 -238 -74 -228Z', RED) + G(-80, -206, D(`M4 -12 L-42 ${-2 - 16 * crow} L4 8Z`, WOOD) + D(`M4 0 L-32 ${8 + 14 * crow} L4 12Z`, BARK)) + D('M-82 -206 C-82 -242 -24 -244 -24 -206 C-22 -172 0 -150 20 -120 L-60 -70 C-84 -90 -88 -130 -86 -150Z', WH) + D('M-80 -192 C-94 -172 -80 -152 -68 -164 C-60 -174 -64 -188 -70 -194Z', RED) + C(-58, -212, 6, INK)), 1, 10 * crow)
  + D('M-86 -122 C-84 -150 -20 -158 14 -150 C60 -146 96 -150 112 -168 C114 -96 84 -42 14 -42 C-44 -42 -84 -72 -86 -122Z', WH) + D('M-26 -112 C-10 -138 50 -136 76 -110 C62 -78 8 -68 -16 -90Z', SOFT) + P('M2 -96 q22 10 44 -4', WH, 6)
  + (crow > 0 ? P('M-146 -236 L-176 -252 M-150 -206 H-186 M-146 -176 L-176 -160', INK, 9, `opacity="${crow.toFixed(2)}"`) : '');
/** سيارة لعبة من الخلف ومفتاحها يدور. المرساة على الأرض. */
const toy = (f: string, t: number, run: number) => R(-52, -28, 28, 30, 9, INK) + R(24, -28, 28, 30, 9, INK) + G(0, -108, P('M0 4 V-18', INK, 9) + `<g transform="translate(0 -30) scale(${Math.cos(t * (2 + run * 9)).toFixed(2)} 1)">` + C(-15, 0, 12, 'none', `stroke="${INK}" stroke-width="8"`) + C(15, 0, 12, 'none', `stroke="${INK}" stroke-width="8"`) + '</g>') + D('M-44 -60 L-33 -104 Q-31 -112 -22 -112 H22 Q31 -112 33 -104 L44 -60Z', f) + D('M-31 -66 L-23 -99 H23 L31 -66Z', INK, 'opacity=".78"') + R(-60, -70, 120, 54, 17, f) + C(-42, -46, 9, RED) + C(42, -46, 9, RED) + R(-17, -42, 34, 15, 5, WH);
/* مفرق الطريق: متناظر، فلا يحتاج عكساً بين اللغتين. */
const ROAD = 'M416 1440 C424 1340 432 1280 424 1226 C408 1120 250 980 92 792 L236 672 C340 810 470 890 540 990 C610 890 740 810 844 672 L988 792 C830 980 672 1120 656 1226 C648 1280 656 1340 664 1440Z';
const LANE = ['M590 1300 C600 1200 660 1110 730 1030 C800 950 860 880 922 716', 'M490 1300 C480 1200 420 1110 350 1030 C280 950 220 880 158 716'];
export const NEXORA: Record<string, Sc> = {
  /* ٠ · عاصفة أرقام، والمدير إلى ذقنه، وواحدة تلوّح ولا يراها */
  numberrain: (c) => { const {t} = c, a = c.at('يحتاجك|needs', 2.2), sg = c.en ? -1 : 1, X = (x: number) => 540 + sg * (x - 540), up = 120 * (1 - io(t, -.5, 2)), k = b(t, a - .05, .45), hit = Math.exp(-((t * .8 + .22) % .5) * 9); let o = '';
    const txt = (x: number, i: number) => x < 20 || x > 1060 ? '' : mark(c, i);
    // أربعة أعمدة مطر، ثلاث بلاطات في كل عمود بلا تراكب
    o += [84, 190, 938, 1032].map((x0, j) => [0, 1, 2].map((n) => { const i = j * 5 + n, q = (t * [.62, .5, .56, .68][j] + [.1, .27, .16, .02][j] + n / 3) % 1, y = lerp(740, 1270, q ** 1.3), x = X(x0), from = Math.max(770, y - 124); return (from < y - 70 ? P(`M${x} ${from} V${y - 66}`, WH, 8, 'opacity=".5"') : '') + G(x, y, tile(mark(c, i * 3 + 1), ...tone(i * 2)), lerp(.36, .78, cl(q * 9)), 40 * (rnd(i + 9) - .5)); }).join('')).join('');
    // بلاطات تضرب الشمسية وتتدحرج عن طرفها البعيد عن اليد المرفوعة
    o += [0, 1].map((i) => { const q = (t * .62 + i * .5) % 1, z = cl((q - .26) / .74), y = q < .26 ? lerp(700, 772, (q / .26) ** 2) : 772 - 560 * z * (1 - z) + 498 * z * z; return G(X(lerp(520, 852, z ** .6)), y, tile(mark(c, i * 4 + 8), ...tone(i * 6 + 6)), .68, sg * z * 170); }).join('');
    const puff = (L: number[][], q: string, x = '') => L.map(([x0, y, r], i) => C(X(x0), y + 3 * sin(t, .3, i), r, q, x)).join('');
    o += dark((q, x) => puff([[226, 678, 58], [484, 660, 66], [748, 664, 66], [900, 690, 50]], q, x), TEAL, .55) + puff([[84, 736, 50], [168, 712, 60], [288, 692, 72], [420, 704, 62], [552, 680, 82], [692, 698, 68], [812, 688, 74], [930, 712, 60], [1016, 736, 50], [214, 754, 36], [340, 758, 38], [470, 754, 36], [604, 758, 40], [738, 756, 38], [868, 752, 36]], INK) + R(84, 704, 932, 66, 33, INK);
    const row = (r: number) => { const hw = [190, 380, 570, 650, 650][r], n = Math.round(hw * 2 / 102); return Array.from({length: n + 1}, (_, j) => { const i = r * 17 + j, x = 540 - hw + j * 2 * hw / n; return G(x + 24 * (rnd(i) - .5), 1126 + r * 74 + 24 * (rnd(i + 70) - .5) + 44 * ((x - 540) / 640) ** 2, tile(txt(x, i * 5 + r), ...tone(i * 3 + r), TEAL), .94 + .03 * r, 38 * (rnd(i + 31) - .5)); }).join(''); };
    o += G(0, up * .3, flip(X(640), 1062 + 6 * hit, umb(186, 164, 116), 1, sg, sg * (-24 + 2.5 * sin(t, .7))) + boss(540, 1150, 2, t, {[sg > 0 ? 'r' : 'l']: [sg * 76, 8, sg * 50, -44], look: [sg * (4 + 3 * sin(t, .35)), -2], brow: 4, mouth: 'wavy', legs: false}));
    o += G(0, up, row(0) + row(1) + row(2) + spark(X(214), 1220, (t - a) / .7, WH, 110, 190, 12) + G(X(214), 1244 - 22 * k, kid(t, sg, {wave: 1 + k, mood: 'oh', gap: TEAL, f: k > .3 ? GOLD : WH, buzz: cl(k)}), 1.14 + .34 * k) + row(3) + row(4));
    return o; },
  /* ١ · ثلاث ملفات على نوابض، وكل واحد يشير إلى جهة */
  threefiles: (c) => { const {t, S} = c, A = [c.at('المبيعات|sales', .1), c.at('المخزون|stock', 1.6), c.at('المحاسب|accounting', 3)], sg = c.en ? -1 : 1, X = (x: number) => 540 + sg * (x - 540); let o = '';
    const FP = [[X(798), 1004, 8 * sg], [X(282), 1004, -8 * sg], [540, 806, 0]], RP = [[540, 1210, 24 * sg], [540, 1210, -24 * sg], [540, 1200, 0]], Q = [TEAL, GOLD, POP], N = [S('المبيعات', 'Sales'), S('المخزون', 'Stock'), S('المحاسب', 'Accounting')], sd = [sg, -sg, 1] as (1 | -1)[], AN = [c.en ? -152 : -28, c.en ? 24 : 156, -84], BR = [[58, 34, 70, 46], [34, 52, 26], [70, 62, 74, 52, 66]];
    const K3 = A.map((a) => b(t, a - .05, .55)), now = t > A[2] ? 2 : t > A[1] ? 1 : 0, P3 = K3.map((k, i) => [lerp(RP[i][0], FP[i][0], k), lerp(RP[i][1], FP[i][1], k) + 5 * sin(t, .7, i * 2) * cl(k)]);
    o += P3.map(([x, y], i) => K3[i] > .02 ? coil(540, 1250, x, y + 100, 6, 30) : '').join('');
    [2, 1, 0].forEach((i) => { const q = cl(K3[i]); if (q > .02) o += G(P3[i][0], P3[i][1], stub(N[i], Q[i], K3[i], sd[i], AN[i], BR[i], i === 2), lerp(.4, 1.06, q), lerp(RP[i][2], FP[i][2], q) + 2.6 * sin(t, .55, i * 2) * q); });
    const dz = t > A[2] + .3, lk = (dz ? [7 * Math.cos(t * 7), 5 * Math.sin(t * 7)] : [[7 * sg, -2], [-7 * sg, -2], [0, -7]][now]) as [number, number];
    return o + boss(540, 1390 - 166 * 1.44, 1.44, t, {l: [-88, -42, -36, -96], r: [88, -42, 36, -96], look: lk, brow: 4, mouth: now ? 'wavy' : 'flat', tilt: dz ? 5 * sin(t, .7) : 0}); },
  /* ٢ · أربع غرف متفرقة تتجمّع وتضيء، ثم سقف واحد يركب */
  oneroof: (c) => { const {t, S} = c, A = [c.at('المبيعات|sales', 1.4), c.at('المالية|finance', 2.1), c.at('المخزون|stock', 2.8), c.at('الموردين|suppliers', 3.4)], r = Math.min(c.at('سقف|roof', 4.3), c.d - .8), sg = c.en ? -1 : 1; let o = '';
    const N = [S('المبيعات', 'Sales'), S('المالية', 'Finance'), S('المخزون', 'Stock'), S('الموردين', 'Suppliers')], drop = io(t, r - .45, .45), land = t - r, bo = land > 0 ? 9 * Math.exp(-land * 6) * Math.cos(land * 26) : 0;
    const coins = (x: number, y: number, n: number) => Array.from({length: n}, (_, i) => dark((q, w) => R(x - 27, y - 14 - i * 15, 54, 14, 7, q, w), GOLD, .3) + R(x - 27, y - 15 - i * 15, 54, 10, 5, GOLD)).join(''), desk = (x: number, w: number, f: string) => R(x - w / 2 + 12, 44, w - 24, 74, 8, f) + R(x - w / 2, 32, w, 18, 6, WOOD);
    const IN = [
      (k: number) => crew(-sg * 96, 2, .7, POP, t) + desk(0, 340, TEAL) + G(sg * 88, 0, item.bag(RED), .74 * k, 3 * sin(t, .6)) + G(sg * 8, -4, item.scent(GOLD), .6 * k),
      (k: number) => R(-sg * 118 - 66, -28, 132, 138, 18, INK) + R(-sg * 118 - 52, 106, 26, 12, 3, INK) + R(-sg * 118 + 26, 106, 26, 12, 3, INK) + G(-sg * 118, 40, C(0, 0, 40, 'none', `stroke="${SOFT}" stroke-width="10"`) + [0, 60, 120].map((q) => G(0, 0, R(-40, -4, 80, 8, 4, SOFT), 1, q)).join('') + C(0, 0, 13, SOFT), 1, 150 * e(t, A[1], 1)) + crew(sg * 76, 32, .62, INK, t, TEAL) + desk(sg * 76, 210, POP) + coins(sg * 18, 33, Math.round(4 * k)) + coins(sg * 134, 33, Math.round(3 * k)),
      (k: number) => [[-146, 80], [-70, 80], [6, 80], [-108, 6], [-32, 6]].map(([x, y], i) => box(sg * x, y, .44 * b(t, A[2] + i * .06, .3))).join('') + crew(sg * 124, 18, .62, TEAL, t) + box(sg * 124, 58, .4 * k),
      () => flip(lerp(-sg * 420, -sg * 34, io(t, A[3] - .3, .7)), 118, truck(RED, POP, box(10, -138, .66) + box(130, -138, .66), t * sg, 1 - io(t, A[3] - .3, .7)), .5, sg)];
    N.forEach((n, i) => { const s = i % 2 ? -sg : sg, x = 540 + s * 209, y = 1390 - (i < 2 ? 378 : 131), k = b(t, A[i], .4), j = io(t, A[i] - .15, .4), lit = t > A[i] && !(t - A[i] > .1 && t - A[i] < .16), w = n.length * (c.en ? 24 : 20) + 56, off = 1 - j;
      o += G(x + s * 24 * off, y - (i < 2 ? 14 : 6) * off + bo, R(-219, -133, 438, 264, 7, INK) + R(-202, -118, 404, 234, 8, lit ? WH : '#0B1F37') + (lit ? R(-202, -118, 404, 234, 8, GOLD, 'opacity=".26"') + D(`M${-s * 0 - sg * 78 - 24} -86 h48 L${-sg * 78 + 122} 116 h-244Z`, WH, 'opacity=".5"') : R(-202, -118, 404, 234, 8, TEAL, 'opacity=".12"')) + P(`M${-sg * 78} -118 V-98`, lit ? INK : TEAL, 5) + D(`M${-sg * 78 - 28} -84 q28 -36 56 0Z`, lit ? INK : TEAL, lit ? '' : 'opacity=".5"') + (lit && i !== 3 ? IN[i](k) : '') + (i === 3 && t > A[3] - .3 ? IN[3](1) : '') + G(sg * (190 - w / 2), -80, R(-w / 2, -30, w, 60, 14, lit ? INK : '#0B1F37') + T(0, 16, n, 44, WH), k), 1, s * (i < 2 ? -2.6 : 2) * off); });
    o += G(540, lerp(794, 866, drop) + bo, D('M-484 14 L0 -194 L484 14Z', INK) + D('M-398 8 L0 -160 L398 8Z', POP) + R(-490, 0, 980, 27, 11, INK) + T(0, -40, S('نكسورا أو بي', 'Nexora OP'), 66, INK), 1, (1 - drop) * (-4 + 1.6 * sin(t, .4)));
    return o + (land > 0 ? spark(64, 878, land / .5, WH, 30, 90, 8) + spark(1016, 878, land / .5, WH, 30, 90, 8) : ''); },
  /* ٣ · طابور الصبح: الأرقام نائمة، وثلاثة فقط تتقدّم وترفع يدها */
  tapshoulder: (c) => { const {t} = c, a = c.at('يحتاجك|needs', 1.4), m = c.at('يومك|أول|morning', a + 1.6), sg = c.en ? -1 : 1, X = (x: number) => 540 + sg * (x - 540), up = 1 - io(t, -.4, 1.5), crow = t > m && t < m + 1.1 ? Math.abs(Math.sin((t - m) * 9)) : 0; let o = '';
    o += G(540, 966 + 130 * up, Array.from({length: 14}, (_, i) => { const g = ((i * 360 / 14 + t * 5 + 180) % 360) - 180; return G(0, 0, R(-11, -336 - 8 * sin(t, .4, i), 22, 62, 11, GOLD), cl((68 - Math.abs(g)) / 8) * (Math.abs(g + sg * 46) < 20 ? 1 - cl(crow * 3) : 1), g); }).join('') + C(0, 0, 250, MIST) + C(0, 0, 250, GOLD, 'opacity=".5"') + C(0, 0, 204, GOLD, 'opacity=".5"'));
    o += dark((q, x) => R(88, 950, 904, 480, 26, q, x), MIST, .36) + flip(X(528), 952, rooster(t, crow), .98, sg) + G(X(186), 952 - 78, cup(POP), 1.3) + steam(X(182), 806, t, INK);
    const slot = [[1, 2], [3, 3], [6, 2]], out = slot.map((_, i) => io(t, a - .1 + i * .22, .55)), TX = [X(822), 540, X(258)];
    for (let r = 0; r < 4; r++) for (let q = 0; q < 8; q++) { const x = X(932 - q * 112), y = 1006 + r * 112, s = slot.findIndex(([u, v]) => u === q && v === r); o += s >= 0 && out[s] > 0 ? '' : G(x, y, dark((f, w) => R(-52, -40, 104, 104, 24, f, w), MIST, .28) + dark((f, w) => R(-52, -52, 104, 104, 24, f, w), MIST, .14) + P('M-30 -4 q10 10 20 0 M10 -4 q10 10 20 0', INK, 6, 'opacity=".5"'), 1 + .012 * sin(t, .22, r + q)); }
    return o + [0, 1, 2].map((i) => { const k = out[i]; if (k <= 0) return ''; const [q, r] = slot[i], x0 = X(932 - q * 112), y0 = 1006 + r * 112, s = lerp(1.04, 1.6, k); return `<ellipse cx="${lerp(x0, TX[i], k)}" cy="1392" rx="${90 * k}" ry="13" fill="${INK}" opacity="${.22 * k}"/>` + G(lerp(x0, TX[i], k), lerp(y0, 1390 - 100 * 1.6, k) - 90 * Math.sin(k * Math.PI), kid(t, i === 2 ? -sg : sg, {legs: true, ph: i * 1.4, wave: k, gap: MIST}), s); }).join(''); },
  /* ٤ · مفرق آخره غيم: لعبتان تروحان قبلك، فينكشف وين الحفرة */
  whatif: (c) => { const {t, S} = c, go = c.at('لو|what', 1.8), dec = Math.max(go + .9, c.at('القرار|decision', go + 1.2)), sg = c.en ? -1 : 1, X = (x: number) => 540 + sg * (x - 540), k = io(t, go - .2, dec - go), see = io(t, dec - .6, .45), over = io(t, dec - .28, .24), sink = io(t, dec - .02, .24), pick = io(t, dec + .45, .5); let o = '';
    o += D(ROAD, INK, 'opacity=".22" transform="translate(0 18)"') + D(ROAD, WH) + P('M540 1430 V1240', TEAL, 11, 'stroke-dasharray="36 30"') + flip(540, 0, P('M72 1160 C130 1060 260 960 356 760 M-72 1160 C-117 1082 -206 1004 -289 879', TEAL, 11, 'stroke-dasharray="36 30"'), 1, sg);
    const HX = X(232), HY = 812, rim = `M-300 -400 H300 V0 H84 A84 38 0 0 1 -84 0 H-300Z`;
    o += `<ellipse cx="${HX}" cy="${HY}" rx="84" ry="38" fill="${INK}"/><ellipse cx="${HX}" cy="${HY + 12}" rx="68" ry="25" fill="${TEAL}" opacity=".28"/>`;
    o += G(X(956), 748, P('M0 0 V-132', INK, 12) + D(`M${sg * 5} -132 H${sg * (100 + 5 * sin(t, 1))} L${sg * (77 + 5 * sin(t, 1, 1))} -98 L${sg * (100 + 5 * sin(t, 1))} -64 H${sg * 5}Z`, GREEN));
    const good = on(LANE[sg > 0 ? 0 : 1], lerp(.46, .86, k)), bad = on(LANE[sg > 0 ? 1 : 0], lerp(.46, .8, k)), run = k > 0 && k < 1 ? 1 : 0, sc = lerp(1.16, .9, k);
    o += G(good.x, good.y, toy(POP, t, run || .15), sc, 2.4 * sin(t, 2.4) * run);
    const car = G(lerp(bad.x, HX, over) - HX, lerp(bad.y, HY + 4, over) - HY + 52 * sink, toy(GOLD, t, run || (sink > 0 ? .7 : .15)), sc, sg * (-15 * sink + 2.4 * sin(t, 2.4) * run));
    o += `<defs><clipPath id="nxhole"><path d="${rim}"/></clipPath></defs><g transform="translate(${HX} ${HY})"${over >= 1 ? ' clip-path="url(#nxhole)"' : ''}>${car}</g>` + spark(HX, HY - 30, (t - dec - .1) / .5, TEAL, 92, 126, 8);
    if (see < 1) o += [[X(196), -1], [X(884), 1]].map(([x, s]) => cloud(x + s * sg * 90 * see - 36, 722 - 30 * see, 1.05 * (1 - see), WH) + cloud(x + s * sg * 90 * see + 22, 800 - 60 * see + 5 * sin(t, .3, s), 1.24 * (1 - see ** 2), SOFT)).join('');
    o += dark((f, w) => `<ellipse cx="540" cy="944" rx="54" ry="14" fill="${f}" ${w || ''}/>`, TEAL, .3) + R(529, 690, 22, 256, 9, INK) + G(540, 776, dark((f, w) => D('M-190 4 L-134 -54 H134 L190 4 L134 62 H-134Z', f, w), WOOD, .35) + D('M-190 -4 L-134 -62 H134 L190 -4 L134 54 H-134Z', WOOD) + T(0, 24, S('لو…', 'If…'), 88, INK), 1 + .08 * (b(t, go, .4) - cl((t - go) / .4)), 1.6 * sin(t, .4));
    const hold = G(-86, -18, R(-24, -22, 48, 66, 11, GOLD) + C(0, 2, 11, INK) + C(-9, 28, 5, INK) + C(9, 28, 5, INK) + P('M12 -22 L26 -92', INK, 6) + C(26, -94, 8, RED) + (run ? [0, 1].map((i) => { const z = (t * 1.4 + i * .5) % 1; return P(`M${26 - 18 - 16 * z} ${-108 - 10 * z} Q26 ${-128 - 22 * z} ${26 + 18 + 16 * z} ${-108 - 10 * z}`, INK, 5, `opacity="${(1 - z).toFixed(2)}"`); }).join('') : ''));
    o += flip(540, 1390 - 166 * 1.26, boss(0, 0, 1, t, {back: true, held: hold, l: [-86, 44, -86, 22], r: [lerp(70, 90, pick), lerp(46, -34, pick), lerp(58, 150, pick), lerp(94, -74, pick)], tilt: lerp(3 * sin(t, .5), 7, pick)}), 1.26, sg);
    return o + check(X(800), 668, 48, b(t, dec + .1, .35)) + cross(X(334), 684, 48, b(t, dec + .2, .35)); },
  /* ٥ · رقم عملاق يفتح بابه ويشرح من وش يتكوّن */
  opennumber: (c) => { const {t, S} = c, op = c.at('صفحة|تشرح|page|explains', 2.2), sg = c.en ? -1 : 1, X = (x: number) => 540 + sg * (x - 540), gx = X(416), th = io(t, op - .1, .6) * deg(112), dw = 440, y0 = 862, dh = 440, hx = X(416 - 220), fx = hx + sg * dw * Math.cos(th), per = 40 * Math.sin(th); let o = '';
    o += P(`M${gx - 110} 1330 V1384 M${gx + 110} 1330 V1384`, INK, 30) + P(`M${gx - 146} 1384 H${gx - 104} M${gx + 104} 1384 H${gx + 146}`, INK, 22) + dark((f, w) => R(gx - 292, 656, 584, 696, 98, f, w), TEAL, .34) + R(gx - 292, 634, 584, 696, 98, TEAL);
    const at3 = [0, 1, 2].map((i) => op + .3 + i * .32), cur = t < at3[1] ? 0 : t < at3[2] ? 1 : 2, lk = t > op ? [sg * 6, 12] : [sg * 16, 2], bl = (t * .3) % 1 < .035 ? .1 : 1;
    o += [-90, 90].map((x) => G(gx + x, 748, `<ellipse rx="48" ry="${48 * bl}" fill="${WH}"/>` + (bl < 1 ? '' : C(lk[0], lk[1], 23, INK) + C(lk[0] + 7, lk[1] - 8, 7, WH)))).join('') + P(`M${gx - 34} 808 q34 30 68 0`, INK, 13);
    const Y = [y0 + 84, y0 + 220, y0 + 356]; o += R(gx - 220, y0, dw, dh, 30, INK) + [0, 1].map((i) => R(gx - 200, y0 + 145 + i * 136, dw - 40, 10, 5, SOFT)).join('');
    const inv = (r: number, x: number) => G(x, 0, R(-46, -60, 92, 118, 8, WH) + R(-30, -42, 60, 13, 6, POP) + R(-30, -16, 60, 9, 4, SOFT) + R(-30, 2, 60, 9, 4, SOFT) + R(-30, 26, 32, 13, 6, INK), 1, r);
    const pile = (x: number, n: number) => Array.from({length: n}, (_, i) => dark((f, w) => R(x - 34, 40 - i * 21, 68, 20, 10, f, w), GOLD, .3) + R(x - 34, 38 - i * 21, 68, 14, 7, GOLD)).join('');
    const PT = [box(-58, 0, .68) + G(62, -2, item.bag(POP), .98, 3 * sin(t, .5)), dark((f, w) => G(-30, 2, R(-46, -58, 92, 116, 8, f, w), 1, -9), WH, .2) + inv(4, 34), pile(-86, 4) + pile(-8, 2) + note(88, 16, .92, -8)];
    o += PT.map((s, i) => G(gx + sg * 34, Y[i], s, b(t, at3[i], .4))).join('') + [0, 1].map((i) => G(gx - sg * 158, Y[i] + 66, C(0, 0, 42, GOLD) + P('M-19 0 H19 M0 -19 V19', INK, 12), b(t, at3[i + 1], .35))).join('');
    // الباب ومفصله
    const cs = Math.cos(th); o += D(`M${hx} ${y0} L${fx} ${y0 - per} V${y0 + dh + per} L${hx} ${y0 + dh}Z`, cs > 0 ? WH : SOFT, `stroke="${INK}" stroke-width="11" stroke-linejoin="round"`) + (cs > .04 ? `<g transform="translate(${hx + sg * dw * cs / 2} ${y0 + dh / 2}) scale(${cs.toFixed(3)} 1)">` + G(0, 0, T(0, 116, S('؟', '?'), 330, INK), 1 + .02 * sin(t, .9), 5 * sin(t, .45)) + C(sg * 178, 0, 18, GOLD) + '</g>' : '');
    // عصا المعلّم تنتقل من جزء إلى جزء
    const tk = e(t, at3[cur] - .1, .28), tip = lerp(cur ? Y[cur - 1] : Y[0] - 60, Y[cur], tk), Hx = gx + sg * 326, Hy = 1098 + 5 * sin(t, .8), w = b(t, op + .05, .35);
    if (w > 0) o += P(`M${gx + sg * 288} 992 Q${Hx + sg * 20} 1000 ${Hx} ${Hy - 10}`, INK, 26) + P(`M${Hx + sg * 34} ${Hy + 12} L${lerp(Hx, gx + sg * 176, cl(w))} ${lerp(Hy, tip, cl(w))}`, WOOD, 13) + C(lerp(Hx, gx + sg * 176, cl(w)), lerp(Hy, tip, cl(w)), 11, RED) + G(Hx, Hy, inked((f, x) => R(-25, -24, 50, 48, 19, f, x) + G(-sg * 8, -12, R(-9, -26, 18, 34, 9, f, x), 1, -sg * 28)), cl(w));
    const near: Arm = [sg * -82, 44, sg * -20, -24], far: Arm = [sg * 68, 46, sg * 58, 92];
    return o + boss(X(934), 1390 - 166 * 1.42, 1.42, t, {l: sg > 0 ? near : far, r: sg > 0 ? far : near, look: [-7 * sg, t > op ? 0 : -4], brow: t > op + .6 ? 0 : 3, mouth: t > op + .6 ? 'smile' : 'flat', tilt: -4 * sg + 3 * sin(t, .35)}); },
  /* ٦ · المكتب نفسه بعد العاصفة: كل رقم في مكانه، وواحد فقط يرفع يده */
  morningposter: (c) => { const {t} = c, a = c.at('يحتاجني|needs', 2.6), sg = c.en ? -1 : 1, X = (x: number) => 540 + sg * (x - 540), k = b(t, a - .1, .5), up = 1 - io(t, -.5, 1.4), bx = X(576), s = 2.2, by = 1130 - 98 * s; let o = '';
    o += G(540, 892 + 90 * up, [-54, -28, 28, 54].map((g, i) => G(0, 0, R(-12, -354 - 7 * sin(t, .5, i), 24, 56, 12, SOFT), 1, g)).join('') + C(0, 0, 278, SOFT)) + cloud(X(120) - (sg > 0 ? 0 : 6) + 6 * sin(t, .08), 660, .6, WH);
    o += k > 0 ? C(X(250), 1010, 190 + 9 * sin(t, .8), WH, `opacity="${(.3 * cl(k)).toFixed(2)}"`) + C(X(250), 1010, 146 + 7 * sin(t, .8, 1), WH, `opacity="${(.45 * cl(k)).toFixed(2)}"`) : '';
    const cupArm: Arm = [sg * -80, 58, sg * -50, 38], rest: Arm = [sg * 104, -58, sg * 26, -76];
    o += R(bx - 152, 858, 304, 290, 64, POP) + boss(bx, by, s, t, {l: sg > 0 ? cupArm : rest, r: sg > 0 ? rest : cupArm, under: sg > 0 ? 'r' : 'l', look: [-6 * sg, 3], mouth: 'smile', legs: false, tilt: 5 * sg});
    o += flip(bx - sg * 22 * s, by + 36 * s, cup(POP), 1.12, -sg) + C(bx - sg * 49 * s, by + 39 * s, 15 * s, SKIN) + steam(bx - sg * 27 * s, by + 10 * s, t, WH);
    o += [[852, 4], [960, 3]].map(([x, n], j) => Array.from({length: n}, (_, i) => G(X(x), 1076 - i * 95, tile(mark(c, i * 3 + j * 5 + 1)), .92)).join('')).join('');
    const ky = 1130 - lerp(62, 101, cl(k, 0, 1.06)) * 1.42;
    o += (k > 0 ? spark(X(250), 1010, (t - a) / .6, WH, 120, 186, 12) : '') + G(X(250), ky, k > 0 ? kid(t, -sg, {legs: true, buzz: cl(k)}) : tile('') + P('M-30 -4 q10 10 20 0 M10 -4 q10 10 20 0', INK, 6), 1.42 * (1 + .012 * sin(t, .3)));
    o += R(74, 1156, 932, 160, 0, MIST) + R(74, 1156, 932, 18, 0, SOFT) + R(40, 1130, 1000, 32, 14, WH) + [0, 1].map((i) => R(X(840) - 116, 1190 + i * 56, 232, 46, 10, WH) + R(X(840) - 26, 1208 + i * 56, 52, 10, 5, INK)).join('') + G(X(600), 1148, furled(), .62);
    return o; },
};
