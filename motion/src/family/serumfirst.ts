/* «منو يجي أول؟» لعراق كوزمتكس: ثلاث عبوات حقيقية انحشرت بباب خزانة، وشرطي تنك يرتّبها دوراً دوراً حتى تأخذ كل واحدة طاقها.
   ترتيب العبوات ثابت بالفيلم كله من اليمين: HA ثم السيروم ثم هيدرا، ولكل واحدة لون ستارتها: فيروزي ثم طابوقي ثم ورديّ.
   العبوة صورة حقيقية: لا وجه عليها ولا يد ولا شيء فوق ملصقها، وما حولها هو الذي يتحرّك. */
import {T, R, C, D, P, G, b, e, io, cl, lerp, sin, shade, type Ctx} from './kit';
import {RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {HAIR, TAN, NECK, CREAM, ASH, RUST} from './folk';
type Sc = (c: Ctx) => string;
type Pt = [number, number];
const WH = '#FFFFFF';
/** فيروزي قاشاني الإطار: ستارة HA وقبّوط الأفندي وسترة الشرطي. */
export const TEAL = '#1F7A74';
/** ورديّ بتلات قوس الإطار: ستارة هيدرا وثوب صاحبة الخزانة. */
export const ROSE = '#B5434E';
/** قشرة البرتقالة. */
const PEEL = '#F0892B';
/** ظلّ البشرة: أنف وطيّة كفّ. */
const TINT = '#D79C6C';

/* ── أدوات ── */
const f1 = (v: number) => +v.toFixed(1);
const O = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(Math.max(0, rx))}" ry="${f1(Math.max(0, ry))}" fill="${f}" ${q}/>`;
const two = (f: (s: number) => string) => f(-1) + f(1);
const many = (n: number, f: (i: number) => string) => Array.from({length: n}, (_, i) => f(i)).join('');
/** مجموعة بمقياسين: للمطّ والانضغاط وللمرآة. */
const M = (x: number, y: number, s: string, sx = 1, sy = 1, r = 0) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})">${s}</g>`;
/** قفزة واحدة: صفر ثم ذروة ثم صفر. */
const hop = (t: number, a: number, d = .4) => { const k = (t - a) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
/** اهتزاز يخمد. */
const jolt = (t: number, a: number, f = 3, z = 4) => t < a ? 0 : Math.exp(-(t - a) * z) * Math.sin((t - a) * f * 6.283);
const blink = (t: number, ph = 0) => (t + ph) % 3.1 < .12 ? .1 : 1;
/** أشكال بحدّ حبر واحد: الحدّ خلف الجميع ثم الألوان، فتلتحم القطع. */
const ink = (k: string, L: [string, string][], w = 14) => L.map(([d]) => D(d, k, `stroke="${k}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`)).join('') + L.map(([d, f]) => D(d, f)).join('');
/** أنبوب بحدّ حبر: ذراع أو حبل. */
const cord = (k: string, d: string, w: number, f: string, o = 14) => P(d, k, w + o) + P(d, f, w);
const bent = (x0: number, y0: number, x1: number, y1: number, q: number) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1; return `M${f1(x0)} ${f1(y0)}Q${f1((x0 + x1) / 2 - (y1 - y0) / L * q)} ${f1((y0 + y1) / 2 + (x1 - x0) / L * q)} ${f1(x1)} ${f1(y1)}`; };
let uid = 0;
/** يقصّ ما بداخله على شكل مسار. */
const cut = (d: string, inner: string) => { const id = `sf${uid = (uid + 1) % 1e6}`; return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g>`; };
const box4 = (x: number, y: number, w: number, h: number) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
const oval = (x: number, y: number, rx: number, ry = rx) => `M${f1(x - rx)} ${f1(y)}A${f1(rx)} ${f1(ry)} 0 1 1 ${f1(x + rx)} ${f1(y)}A${f1(rx)} ${f1(ry)} 0 1 1 ${f1(x - rx)} ${f1(y)}Z`;
/** مستطيل مدوّر كمسار، ليدخل في الحدّ المشترك. */
const rr = (x: number, y: number, w: number, h: number, r: number) => `M${f1(x + r)} ${f1(y)}h${f1(w - 2 * r)}q${r} 0 ${r} ${r}v${f1(h - 2 * r)}q0 ${r} ${-r} ${r}h${f1(2 * r - w)}q${-r} 0 ${-r} ${-r}v${f1(2 * r - h)}q0 ${-r} ${r} ${-r}Z`;

/* ── أكفّ ── المرساة المعصم والأصابع لفوق، والإبهام لليسار. للكفّ الثانية تُقلب بـ M. */
type Hand = 'fist' | 'open' | 'flat' | 'none';
const FINGERS = 'M-17 -40L-28 -76M-6 -44L-10 -88M7 -44L11 -86M19 -38L31 -70M-18 -14L-46 -34', MITT = 'M-26 8V-50C-26 -84 -12 -98 2 -98C18 -98 30 -84 30 -50V8Z';
const palm = (k: string, h: Hand, f: string, line = TINT) => h === 'none' ? '' : h === 'open'
  ? P(FINGERS, k, 29) + D(rr(-27, -52, 56, 62, 24), k, `stroke="${k}" stroke-width="12"`) + P(FINGERS, f, 16) + D(rr(-27, -52, 56, 62, 24), f) + P('M-8 -14Q6 -24 20 -16', line, 4)
  : h === 'flat' ? P('M-16 -16L-42 -44', k, 31) + D(MITT, k, `stroke="${k}" stroke-width="13" stroke-linejoin="round"`) + P('M-16 -16L-42 -44', f, 18) + D(MITT, f) + P('M-7 -90V-58M9 -92V-58', line, 4)
  : D(rr(-29, -46, 58, 54, 24), k, `stroke="${k}" stroke-width="13"`) + D(rr(-29, -46, 58, 54, 24), f) + P('M-10 -44v14M5 -45v15', line, 4) + P('M-24 -16Q-6 -28 12 -18', k, 5);

/* ── ملامح مشتركة ── */
type Eyes = 'open' | 'wide' | 'joy' | 'calm';
type Mouth = 'smile' | 'grin' | 'oh' | 'flat';
type Face = {eyes?: Eyes; look?: Pt; mouth?: Mouth; brow?: number; cheek?: number};

/* ── صاحبة الخزانة ── المرساة مركز الوجه ونصف عرضه ٩٤. طوق منشفة ورديّ بفيونكة وكعكة شعر، وحلقة ذهب صغيرة. */
const SHEFACE = 'M-94 -30V28C-94 82 -52 124 0 124C52 124 94 82 94 28V-30C94 -90 58 -118 0 -118C-58 -118 -94 -90 -94 -30Z';
export const sheHead = (c: Ctx, t: number, {eyes = 'open', look = [0, 0], mouth = 'smile', brow = 0, cheek = .34}: Face = {}) => { const K = c.p.ink, [lx, ly] = look, BAND = 'M-101 -34C-98 -102 -58 -130 0 -130C58 -130 98 -102 101 -34';
  return ink(K, [[oval(0, -210, 58, 50), HAIR], ['M-108 -14C-124 -110 -78 -182 0 -184C78 -182 124 -110 108 -14C106 26 -106 26 -108 -14Z', HAIR]], 15) + P('M-30 -226Q-6 -246 22 -236', CREAM, 7, 'opacity=".3"')
    + two((s) => O(s * 98, 24, 24, 27, K) + O(s * 98, 24, 17, 20, SKIN) + C(s * 104, 58, 11, 'none', `stroke="${K}" stroke-width="13"`) + C(s * 104, 58, 11, 'none', `stroke="${GOLD}" stroke-width="6"`))
    + ink(K, [[SHEFACE, SKIN]], 15)
    + two((s) => D(`M${s * 101} -50C${s * 112} -16 ${s * 108} 14 ${s * 92} 36C${s * 88} 6 ${s * 88} -20 ${s * 84} -50Z`, HAIR))
    + cord(K, BAND, 38, ROSE, 14) + P('M-84 -88C-66 -116 -36 -125 -8 -127', WH, 6, 'opacity=".35"')
    + M(40, -142, ink(K, [['M0 0C-20 -40 -66 -44 -70 -12C-72 18 -26 24 0 0Z', ROSE], ['M0 0C20 -40 66 -44 70 -12C72 18 26 24 0 0Z', ROSE], [oval(0, -2, 15, 17), ROSE]], 13) + P('M-52 -12Q-34 -14 -18 -4M52 -12Q34 -14 18 -4', K, 4, 'opacity=".5"'), .92, .92, 16)
    + two((s) => O(s * 63, 48, 21, 13, ROSE, `opacity="${cheek}"`)
      + P(`M${s * 21} ${-38 - brow * 9}Q${s * 41} ${-55 - brow * 13} ${s * 66} ${-37 - brow * 5}`, HAIR, 9)
      + (eyes === 'joy' ? P(`M${s * 41 - 23} 12Q${s * 41} -20 ${s * 41 + 23} 12`, HAIR, 10) + P(`M${s * 64} 8l${s * 10} -5`, HAIR, 6)
        : eyes === 'calm' ? P(`M${s * 41 - 23} 0Q${s * 41} 23 ${s * 41 + 23} 0`, HAIR, 9) + P(`M${s * 61} 5l${s * 11} 6M${s * 49} 12l${s * 7} 10`, HAIR, 5)
        : G(s * 41, 4, `<g transform="scale(1 ${blink(t)})">` + (eyes === 'wide' ? O(0, 0, 29, 32, K) + O(0, 0, 23, 26, WH) + C(lx * 10, ly * 11, 13, HAIR) + C(lx * 10 + 4, ly * 11 - 5, 4.5, WH) : O(lx * 5, ly * 4, 15, 20, HAIR) + C(lx * 5 + 5, ly * 4 - 7, 6, WH) + C(lx * 5 - 5, ly * 4 + 8, 3, WH, 'opacity=".7"') + P('M-19 -8Q0 -29 19 -8', HAIR, 6)) + P(`M${s * 19} -11l${s * 12} -8M${s * 11} -20l${s * 9} -10`, HAIR, 5) + '</g>')))
    + P('M-4 26Q-12 45 6 46', TINT, 7)
    + (mouth === 'grin' ? D('M-38 62Q0 73 38 62C36 108 -36 108 -38 62Z', K) + D('M-31 68Q0 76 31 68L28 80Q0 86 -28 80Z', WH) + O(0, 96, 16, 8, ROSE) : mouth === 'oh' ? O(0, 82, 17, 21, K) + O(0, 91, 10, 9, ROSE) : mouth === 'flat' ? P('M-20 76Q0 70 20 76', K, 8)
      : D('M-37 65C-24 58 -10 58 0 64C10 58 24 58 37 65C22 95 -22 95 -37 65Z', ROSE) + P('M-39 64Q0 81 39 64', K, 5)); };
/** كتفاها وثوبها، من تحت الرقبة إلى h. */
export const sheBody = (c: Ctx, h = 420, w = 172) => { const K = c.p.ink; return ink(K, [[rr(-33, 84, 66, 80, 20), NECK]], 14) + D('M-27 116Q0 142 27 116V130Q0 156 -27 130Z', TINT, 'opacity=".55"')
    + ink(K, [[`M-40 150C-120 158 ${-w} 192 ${-w - 6} 292V${h}H${w + 6}V292C${w} 192 120 158 40 150Z`, ROSE]], 15) + ink(K, [['M-44 150Q-46 138 -34 138Q0 152 34 138Q46 138 44 150L0 274Z', CREAM]], 13)
    + P(`M-52 150L0 278V${h}M52 150L0 278`, K, 22) + P(`M-52 150L0 278V${h}M52 150L0 278`, CREAM, 10); };

/* ── الأفندي ── سدارة بغدادية وشارب مبروم وفخامة لا تهتزّ. المرساة مركز الوجه ونصف عرضه ٩٢. */
export const effHead = (c: Ctx, t: number, {eyes = 'calm', look = [0, 0], mouth = 'smile', brow = 0, cheek = .3}: Face = {}) => { const K = c.p.ink, [lx, ly] = look, MO = (s: number) => `M0 50C${s * 16} 40 ${s * 40} 42 ${s * 58} 56C${s * 72} 66 ${s * 86} 58 ${s * 82} 40C${s * 100} 52 ${s * 98} 84 ${s * 70} 86C${s * 42} 88 ${s * 16} 80 0 68Z`;
  return two((s) => O(s * 95, 12, 26, 30, K) + O(s * 95, 12, 19, 23, NECK) + P(`M${s * 98} 2q${s * 8} 10 ${s * -2} 20`, TINT, 5))
    + ink(K, [['M-92 -70V22C-92 78 -66 132 0 132C66 132 92 78 92 22V-70Z', NECK]], 15) + two((s) => D(`M${s * 92} -66H${s * 74}V-24Q${s * 78} -4 ${s * 92} 6Z`, HAIR))
    + ink(K, [['M-106 -48C-112 -96 -96 -150 -64 -176C-46 -190 -26 -186 -8 -166C14 -190 44 -202 66 -186C98 -162 110 -108 106 -54C60 -74 -56 -72 -106 -48Z', HAIR]], 15) + P('M-8 -164C-20 -136 -16 -104 -2 -72', K, 7) + P('M-80 -92C-78 -126 -68 -146 -54 -158', CREAM, 7, 'opacity=".28"') + P('M34 -166C54 -172 68 -160 76 -140', CREAM, 6, 'opacity=".2"')
    + two((s) => O(s * 60, 34, 20, 13, ROSE, `opacity="${cheek}"`) + P(`M${s * 18} ${-32 - brow * 10}Q${s * 42} ${-54 - brow * 12} ${s * 68} ${-30 - brow * 4}`, HAIR, 14)
      + (eyes === 'calm' ? P(`M${s * 41 - 21} -8Q${s * 41} 10 ${s * 41 + 21} -8`, HAIR, 8) : eyes === 'joy' ? P(`M${s * 41 - 21} 2Q${s * 41} -24 ${s * 41 + 21} 2`, HAIR, 9)
        : G(s * 41, -6, `<g transform="scale(1 ${blink(t, .7)})">` + (eyes === 'wide' ? O(0, 0, 26, 28, K) + O(0, 0, 20, 22, WH) + C(lx * 8, ly * 9, 11, HAIR) + C(lx * 8 + 4, ly * 9 - 4, 4, WH) : O(lx * 5, ly * 4, 12, 15, HAIR) + C(lx * 5 + 4, ly * 4 - 5, 4.5, WH)) + '</g>')))
    + D('M-10 -14C-16 10 -30 24 -26 38C-22 52 22 52 26 38C30 24 16 10 10 -14Z', TINT, 'opacity=".55"') + P('M-26 34C-30 50 26 52 27 34', K, 5, 'opacity=".55"')
    + (mouth === 'grin' ? D('M-28 78H28C26 112 -26 112 -28 78Z', K) + D('M-22 80H22V89H-22Z', WH) : mouth === 'oh' ? O(0, 98, 14, 17, K) : P('M-18 98Q0 110 18 98', K, 7)) + two((s) => D(MO(s), HAIR)); };
/** طرف: من الكتف إلى المعصم بانثناء q، ثم كفّ بزاوية r. cuff لون الكُمّ عند الرسغ، وheld ما بين الكفّ والأصابع. */
type Arm = {x: number; y: number; q?: number; r?: number; hand?: Hand; flip?: number; s?: number; held?: string; cuff?: string};
const limb = (k: string, x0: number, y0: number, a: Arm, w: number, f: string, skin: string) => { const {x, y, q = 0, r = 0, hand = 'fist', flip = 1, s = 1, held = '', cuff = ''} = a;
  return cord(k, bent(x0, y0, x, y, q), w, f) + (held ? G(x, y, held) : '') + M(x, y, palm(k, hand, skin), s * flip, s, r) + (cuff ? M(x, y, ink(k, [[rr(-w * .58, -2, w * 1.16, w * .44, w * .2), cuff]], 13), 1, 1, r) : ''); };
/** كاروهات القبّوط: خطّان غامق وفاتح على فيروزي. */
const plaid = (c: Ctx, x0: number, y0: number, x1: number, y1: number, g = 74) => { let v = '', h = ''; for (let x = Math.ceil(x0 / g) * g; x < x1; x += g) v += `M${x} ${y0}V${y1}`; for (let y = Math.ceil(y0 / g) * g; y < y1; y += g) h += `M${x0} ${y}H${x1}`; return R(x0, y0, x1 - x0, y1 - y0, 0, TEAL) + P(v + h, c.p.ink, 13, 'opacity=".3"') + P(v + h, c.p.pop, 4, 'opacity=".75"'); };
/** صوف الياقة: خطّ سميك حافّته متموّجة. */
const wool = (k: string, L: [number, number, number][], f = CREAM) => L.map(([x, y, r]) => C(x, y, r + 7, k)).join('') + L.map(([x, y, r]) => C(x, y, r, f)).join('') + P(L.map(([x, y, r], i) => i % 2 ? '' : `M${f1(x - r * .4)} ${f1(y)}q${f1(r * .4)} ${f1(r * .5)} ${f1(r * .8)} 0`).join(''), k, 4, 'opacity=".28"');
const tie = (k: string, s = 1) => G(0, 0, ink(k, [['M0 0C-26 -34 -70 -36 -72 -4C-70 30 -26 32 0 0Z', ROSE], ['M0 0C26 -34 70 -36 72 -4C70 30 26 32 0 0Z', ROSE], [rr(-15, -17, 30, 34, 10), ROSE]], 13) + P('M-54 -6Q-36 -10 -22 -4M54 -6Q36 -10 22 -4', k, 4, 'opacity=".5"'), s);

/* ── الأزرار ── ثقبا كل زرّ عيناه، وخيطه ذراعاه. */
export type Mood = 'grit' | 'scream' | 'glad' | 'peek';
export const btn = (c: Ctx, t: number, mood: Mood, arms = 1, ph = 0) => { const K = c.p.ink, z = mood === 'grit' ? 1.6 * Math.sin(t * 62 + ph) : 0;
  return (arms > 0 ? two((s) => P(`M${s * 30} 4L${f1(s * (34 + 36 * arms))} ${f1(2 + z)}`, K, 15) + C(s * (36 + 36 * arms), 2 + z, 15, K)) : '') + G(z, 0, C(0, 0, 45, K) + C(0, 0, 38, c.p.pop) + C(0, 0, 29, 'none', `stroke="${GOLD}" stroke-width="5"`))
    + (arms > 0 ? two((s) => P(`M${s * 30} 4L${f1(s * (34 + 36 * arms))} ${f1(2 + z)}`, c.p.pop, 6) + C(s * (36 + 36 * arms), 2 + z, 9, c.p.pop)) : '')
    + G(z, 0, mood === 'grit' ? P('M-20 -14L-8 -8L-20 -2M20 -14L8 -8L20 -2', K, 6) + D(rr(-15, 8, 30, 14, 5), WH, `stroke="${K}" stroke-width="5"`) + P('M-5 8V22M5 8V22', K, 3.5) : mood === 'scream' ? two((s) => C(s * 13, -9, 9, WH, `stroke="${K}" stroke-width="4"`) + C(s * 13, -9, 4, K)) + O(0, 16, 9, 11, K)
      : mood === 'peek' ? two((s) => C(s * 13, -6, 6.5, K)) + P('M-9 14Q0 10 9 14', K, 5) : P('M-22 -5Q-14 -16 -6 -5M6 -5Q14 -16 22 -5', K, 6) + P('M-13 8Q0 23 13 8', K, 6)); };

/* ── الأفندي من الكتف إلى النعل ── المرساة مركز وجهه، وذيل القبّوط عند ٧١٢، ونعله على ٨٠٠. القبّوط واحد في المشهدين: كاروهات فيروزي وصوف عند الياقة والرسغ والذيل. */
const HEM = 712, way = (L: Pt[]) => 'M' + L.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L');
/** زاوية الكفّ التي تكمّل الساعد من الكوع إلى الرسغ. */
const aim = ([x0, y0]: Pt, [x, y]: Pt) => Math.atan2(x - x0, y0 - y) * 57.2958;
const mid = (a: Pt, z: Pt, k: number): Pt => [lerp(a[0], z[0], k), lerp(a[1], z[1], k)];
/** كُمّ قطعة واحدة: كتف وكوع ورسغ بحدّ واحد، ثم الكفّ، ثم حافّة الكُمّ. */
const sleeve = (k: string, L: Pt[], w: number, f: string) => cord(k, way(L), w, f);
const wrist = (k: string, [x, y]: Pt, r: number, hand: Hand, flip: number, skin: string, cuff: string, z = 1, out = 28) => M(x, y, M(0, -out * z, palm(k, hand, skin), flip * z, z) + cuff, 1, 1, r);
const plain = (k: string, w: number, f: string) => ink(k, [[rr(-w * .58, -w * .3, w * 1.16, w * .46, w * .2), f]], 13);
const fleece = (k: string) => ink(k, [[rr(-64, -32, 128, 48, 22), CREAM]], 13) + P('M-46 -11q9 9 18 0M-8 -11q9 9 18 0M28 -11q9 9 18 0', k, 4, 'opacity=".28"');
/** كُمّ القبّوط: كاروهاته خطّ بطوله وخطوط حوله تتبع انثناءه. وإن انطوى الساعد على العضد يُرسم فوقه قطعة ثانية، فلا تتشابك الخطوط. */
const coatSleeve = (c: Ctx, L: Pt[], w = 98): string => { const [[ax, ay], [bx, by], [dx, dy]] = L.length > 2 ? L : [L[0], L[1], L[1]]; if (L.length > 2 && ((bx - ax) * (dx - bx) + (by - ay) * (dy - by)) / (Math.hypot(bx - ax, by - ay) * Math.hypot(dx - bx, dy - by) || 1) < -.2) return coatSleeve(c, L.slice(0, 2), w) + coatSleeve(c, L.slice(1), w);
  const d = way(L) + L.slice(1).map(([x, y], i) => { const [a, z] = L[i], n = Math.hypot(x - a, y - z) || 1, q = (w / 2 - 1) / n; return (n > 120 ? [.3, .78] : [.56]).map((u) => { const X = lerp(a, x, u), Y = lerp(z, y, u); return `M${f1(X - (y - z) * q)} ${f1(Y + (x - a) * q)}L${f1(X + (y - z) * q)} ${f1(Y - (x - a) * q)}`; }).join(''); }).join('');
  return sleeve(c.p.ink, L, w, TEAL) + '<g stroke-linecap="butt" stroke-linejoin="round">' + D(d, 'none', `stroke="${c.p.ink}" stroke-width="13" opacity=".3"`) + D(d, 'none', `stroke="${c.p.pop}" stroke-width="4" opacity=".75"`) + '</g>'; };
/** ذراع القبّوط كاملة: كُمّ وصوف وكفّ. turn ميل زائد للكفّ. */
const coatLimb = (c: Ctx, L: Pt[], hand: Hand = 'fist', flip = 1, turn = 0, w = 98) => coatSleeve(c, L, w) + wrist(c.p.ink, L[2], aim(L[1], L[2]) + turn, hand, flip, NECK, fleece(c.p.ink), .98, 44);
/** بنطلونه ونعله اللامع. */
const effLegs = (c: Ctx) => { const K = c.p.ink; return ink(K, [['M-132 500H132L114 782H18L7 596H-7L-18 782H-114Z', HAIR]], 14) + two((s) => P(`M${s * 74} 548L${s * 66} 744`, CREAM, 4, 'opacity=".28"')) + two((s) => ink(K, [[`M${s * 10} 793V778Q${s * 14} 750 ${s * 56} 750Q${s * 96} 752 ${s * 118} 772Q${s * 142} 778 ${s * 142} 793Z`, BARK]], 13) + P(`M${s * 60} 764q${s * 26} 0 ${s * 42} 14`, WH, 6, 'opacity=".5"')); };
/** صوف ذيل القبّوط: شريط متموّج قطعة واحدة، ووسطه عند y. */
const trim = (k: string, x0: number, x1: number, y: number, n: number, h = 12) => { const r = (x1 - x0) / n / 2, q = f1(r * 1.05), d = `M${f1(x0)} ${y - h}` + many(n, () => `a${q} ${q} 0 0 1 ${f1(2 * r)} 0`) + `V${y + h}` + many(n, () => `a${q} ${q} 0 0 1 ${f1(-2 * r)} 0`) + 'Z'; return ink(k, [[d, CREAM]], 13) + P(many(n, (i) => i % 2 ? '' : `M${f1(x0 + (2 * i + 1) * r - 8)} ${y - 2}q8 8 16 0`), k, 4, 'opacity=".28"'); };
const flapOf = (k: string, s: number, y: number) => M(s * 138, y, ink(k, [[rr(-44, -15, 88, 34, 9), '#17625D']], 11) + C(0, 4, 5, GOLD), 1, 1, s * 5);

/* ── القميص فوق القبّوط ── قميص مخطّط قصير وضيّق على قبّوط سميك: كاروهات القبّوط تطلع من كُمّه ومن تحت ذيله ومن بين أزراره. */
/** مكان الأزرار الأربعة: الأول والأخير صامدان، والثاني والثالث يطيران. */
export const BY = [250, 347, 444, 541];
const lens = (y: number, a: number, z: number, amp: number) => y <= a || y >= z ? 0 : amp * Math.sin((y - a) / (z - a) * Math.PI) ** (z - a > 120 ? 1.15 : .8);
/** نصف فتحة القميص عند ارتفاع y: عدسات بين الأزرار تلتحم كلما انفكّ زرّ. */
const gape = (y: number, o1: number, o2: number, puff: number) => 5 + lens(y, 192, BY[0], 12) + (y > BY[3] ? 34 * ((y - BY[3]) / 66) ** .8 : 0) + lerp(lerp(lens(y, BY[0], BY[1], 32 + 9 * puff) + lens(y, BY[1], BY[2], 34 + 9 * puff) + lens(y, BY[2], BY[3], 32 + 9 * puff), lens(y, BY[0], BY[2], 62) + lens(y, BY[2], BY[3], 38), o1), lens(y, BY[0], BY[3], 84), o2);
/** كُمّ القميص القصير يعصر كُمّ القبّوط: من الكتف باتجاه الكوع. */
const tee = (c: Ctx, [x0, y0]: Pt, [x1, y1]: Pt) => { const K = c.p.ink, d = 'M-58 -34C-66 6 -68 40 -72 66Q0 92 72 66C68 40 66 6 58 -34Q0 -70 -58 -34Z'; return M(x0, y0, ink(K, [[d, WH]], 14) + cut(d, P('M-36 -70V100M0 -80V110M36 -70V100', ROSE, 5, 'opacity=".38"')) + P('M-70 48Q0 74 70 48', K, 5, 'opacity=".5"') + P('M-58 70q6 -14 2 -28M58 70q-6 -14 -2 -28M-20 82q3 -10 1 -18M22 82q-3 -10 -1 -18', K, 4, 'opacity=".4"'), 1, 1, Math.atan2(x0 - x1, y1 - y0) * 57.2958); };
export const effChoke = (c: Ctx, o1 = 0, o2 = 0, puff = 0) => { const K = c.p.ink, w = 206 + 9 * puff, ys = Array.from({length: 42}, (_, i) => 200 + i * 10), side = (s: number, off: number, k = 1) => ys.map((y): Pt => [s * (gape(y, o1, o2, puff) * k + off), y]), gap = way([...side(1, 0), ...side(-1, 0).reverse()]) + 'Z';
  const shirt = `M-58 170C-140 172 ${-w + 18} 204 ${-w} 286C${-w - 12} 372 ${-w - 8} 470 ${-w + 6} 530Q${-w + 14} 562 ${-w + 48} 558C-134 552 -98 606 -26 608H26C98 606 134 552 ${w - 48} 558Q${w - 14} 562 ${w - 6} 530C${w + 8} 470 ${w + 12} 372 ${w} 286C${w - 18} 204 140 172 58 170Z`, skirt = `M-194 500L-236 ${HEM - 16}H236L194 500Z`;
  return ink(K, [[skirt, TEAL]], 15) + cut(skirt, plaid(c, -300, 490, 300, HEM + 8) + D('M-280 548Q-150 570 -90 622Q0 640 90 622Q150 570 280 548V500H-280Z', K, 'opacity=".34"')) + P(`M0 610V${HEM - 36}`, K, 8) + two((s) => flapOf(K, s, 636)) + trim(K, -240, 240, HEM - 14, 12)
    + ink(K, [[shirt, WH]], 15) + cut(shirt, two((s) => P(many(5, (j) => way(side(s, 54 + 32 * j, 1 - (j + 1) / 6.4))), ROSE, 5, 'opacity=".38"')) + D(`M-300 520Q0 660 300 520V640H-300Z`, K, 'opacity=".07"'))
    // جيب ومنديله على صدر القميص
    + M(148, 334, ink(K, [['M-28 4L-20 -24L-6 -8L6 -28L16 -8L28 -20V4Z', ROSE]], 9) + ink(K, [['M-34 0H34V52Q34 60 26 62L0 72L-26 62Q-34 60 -34 52Z', WH]], 10) + P('M-34 15H34', K, 4, 'opacity=".45"'), 1.02, 1.02, -3)
    // حافّة الأزرار ثم الفتحة وما تحتها: القبّوط
    + two((s) => P(way(side(s, 24)), K, 4, 'opacity=".45"')) + D(gap, K, `stroke="${K}" stroke-width="14" stroke-linejoin="round"`) + cut(gap, plaid(c, -190, 190, 190, 620, 62) + D(gap, 'none', `stroke="${K}" stroke-width="26" opacity=".22"`)); };
/** شدّ القماش حول زرّ صامد. */
const strain = (k: string, y: number) => two((s) => P(`M${s * 88} ${y - 6}l${s * 34} -15M${s * 92} ${y + 4}l${s * 42} 2M${s * 88} ${y + 14}l${s * 32} 17`, k, 5, 'opacity=".5"'));
/** ياقة صوف القبّوط طالعة من فتحة القميص على الأكتاف. الرقبة مكشوفة تحت الذقن، فلا تُقرأ لحية. */
export const effRuff = (c: Ctx) => wool(c.p.ink, [[-68, 132, 25], [-98, 146, 31], [-134, 170, 33], [-166, 202, 28], [68, 132, 25], [98, 146, 31], [134, 170, 33], [166, 202, 28]]) + ink(c.p.ink, [[rr(-36, 96, 72, 92, 20), NECK]], 14) + D('M-29 128Q0 152 29 128V142Q0 166 -29 142Z', TINT, 'opacity=".6"');
export const effCollar = (c: Ctx) => { const K = c.p.ink; return ink(K, [['M-88 160Q-56 184 0 190Q56 184 88 160L112 208L30 228L0 202L-30 228L-112 208Z', WH]], 13) + G(0, 202, tie(K, .98)); };

/* ── القبّوط فوق القميص ── القميص المخطّط نفسه بمكانه الصحيح: داخل البنطلون وتحت القبّوط. k من ٠ مفتوح إلى ١ مسكّر. */
export const effShirt = (c: Ctx) => { const K = c.p.ink, d = 'M-58 168C-122 176 -150 204 -152 280V524H152V280C150 204 122 176 58 168Z'; return ink(K, [[rr(-36, 96, 72, 92, 20), NECK]], 14) + D('M-29 128Q0 152 29 128V142Q0 166 -29 142Z', TINT, 'opacity=".6"')
    + ink(K, [[d, WH]], 15) + cut(d, P([-126, -92, -58, 58, 92, 126].map((x) => `M${x} 160V540`).join(''), ROSE, 5, 'opacity=".38"')) + P('M-23 214V520M23 214V520', K, 4, 'opacity=".45"') + [276, 356, 436].map((y) => C(0, y, 9, c.p.pop, `stroke="${K}" stroke-width="5"`)).join('')
    + ink(K, [[rr(-144, 506, 288, 32, 6), BARK]], 11) + ink(K, [[rr(-27, 499, 54, 46, 8), GOLD]], 10) + R(-12, 512, 24, 20, 3, BARK); };
/** طيّة ياقة صوف عريضة على الصدر: حافّتها البرّانية متموّجة قطعة واحدة، فلا تشبه خصل شعر. */
const lapel = (K: string, s: number, k: number) => { const B = (u: number): Pt => { const v = 1 - u, cx = lerp(116, 60, k), ex = lerp(96, 4, k); return [v * v * 58 + 2 * u * v * cx + u * u * ex, 150 * v * v + 580 * u * v + 400 * u * u]; }, IN = [0, .2, .4, .58, .7].map(B), OUT = [[.7, 0], [.56, 44], [.4, 70], [.22, 86], [.04, 84]].map(([u, w]): Pt => { const [x, y] = B(u); return [x + w, y - (u < .1 ? 6 : 0)]; });
  let d = `M${s * 60} 106L${IN.map(([x, y]) => `${f1(s * x)} ${f1(y)}`).join('L')}`; for (let i = 1; i < OUT.length; i++) { const [x0, y0] = OUT[i - 1], [x, y] = OUT[i], r = Math.hypot(x - x0, y - y0) * .56; d += `A${f1(r)} ${f1(r)} 0 0 ${s > 0 ? 0 : 1} ${f1(s * x)} ${f1(y)}`; }
  d += `A34 34 0 0 ${s > 0 ? 0 : 1} ${s * 96} 96Z`; return ink(K, [[d, CREAM]], 14) + P([[104, 168], [122, 206], [92, 232], [108, 262]].map(([x, y]) => `M${f1(s * lerp(x + 26, x, k) - 9)} ${y}q9 9 18 0`).join(''), K, 4, 'opacity=".28"'); };
export const effCoat = (c: Ctx, k: number, puff = 0) => { const K = c.p.ink, w = 204 + 7 * puff; return two((s) => { const lo = s * lerp(120, -8, k), md = s * lerp(98, 2, k), d = `M${s * 58} 150C${s * 132} 160 ${s * (w - 12)} 196 ${s * w} 288C${s * (w + 10)} 400 ${s * (w + 14)} 560 ${s * (w + 30)} ${HEM - 16}H${f1(lo)}L${f1(md)} 400Q${s * lerp(116, 60, k)} 290 ${s * 58} 150Z`;
    return ink(K, [[d, TEAL]], 15) + cut(d, plaid(c, -300, 130, 300, HEM + 8)) + D(`M${f1(lo)} ${HEM - 16}L${f1(md)} 400l${s * 22} 0L${f1(lo + s * 22)} ${HEM - 16}Z`, K, 'opacity=".24"') + flapOf(K, s, 606) + trim(K, Math.min(f1(lo), s * 240), Math.max(f1(lo), s * 240), HEM - 14, 6) + lapel(K, s, k); }); };
const many2 = <Q,>(n: number, f: (i: number) => Q): Q[] => Array.from({length: n}, (_, i) => f(i));
/** ياقة القبّوط مرفوعة حول الرقبة: ظهرها كاروهات خلف الرأس، وبطانتها طوق صوف سمين قدّام الفكّ. k من ٠ نازلة إلى ١. */
export const effBack = (c: Ctx, k: number) => { const K = c.p.ink, y = (v: number) => f1(v + 96 * (1 - k)), d = `M-188 ${y(250)}C-196 ${y(170)} -190 ${y(80)} -158 ${y(36)}Q-140 ${y(16)} -118 ${y(38)}Q0 ${y(74)} 118 ${y(38)}Q140 ${y(16)} 158 ${y(36)}C190 ${y(80)} 196 ${y(170)} 188 ${y(250)}Z`; return ink(K, [[d, TEAL]], 14) + cut(d, plaid(c, -220, -10, 220, 380, 56) + D(`M-116 ${y(60)}Q0 ${y(96)} 116 ${y(60)}V${y(250)}H-116Z`, K, 'opacity=".5"')) + ink(K, [[rr(-36, 96, 72, 130, 20), NECK]], 14) + D('M-29 128Q0 152 29 128V142Q0 166 -29 142Z', TINT, 'opacity=".6"'); };
export const effUp = (c: Ctx, k: number) => wool(c.p.ink, ([[118, 56, 27], [134, 98, 34], [126, 146, 37], [96, 190, 37], [54, 218, 37], [14, 232, 35]] as [number, number, number][]).flatMap(([x, y, r]): [number, number, number][] => [[-x, y + 96 * (1 - k), r], [x, y + 96 * (1 - k), r]]));

/* ── بيّاع الچاي ── نظارة وشارب أبيض وقبّعة صوف. المرساة مركز الوجه ونصف عرضه ٩٦. */
export const teaHead = (c: Ctx, t: number, {eyes = 'wide', look = [0, 0], mouth = 'oh', brow = 0, cheek = .3}: Face = {}) => { const K = c.p.ink, [lx, ly] = look;
  return two((s) => O(s * 98, 18, 25, 28, K) + O(s * 98, 18, 18, 21, TAN)) + ink(K, [['M-96 -40V26C-96 88 -56 128 0 128C56 128 96 88 96 26V-40C96 -90 -96 -90 -96 -40Z', TAN]], 15)
    + two((s) => ink(K, [[`M${s * 100} -46C${s * 118} -40 ${s * 120} -8 ${s * 98} -4C${s * 86} -14 ${s * 84} -34 ${s * 86} -46Z`, WH]], 11))
    + ink(K, [[oval(0, -190, 25, 23), ROSE], ['M-104 -56C-112 -140 -62 -176 0 -176C62 -176 112 -140 104 -56Z', WOOD]], 15) + P('M-50 -160C-60 -134 -64 -112 -64 -92M0 -172V-92M50 -160C60 -134 64 -112 64 -92', BARK, 7) + ink(K, [[rr(-114, -92, 228, 46, 21), GOLD]], 15) + P('M-76 -84v30M-38 -84v30M0 -84v30M38 -84v30M76 -84v30', RUST, 6)
    + two((s) => O(s * 66, 46, 19, 12, ROSE, `opacity="${cheek}"`) + P(`M${s * 18} ${-32 - brow * 8}Q${s * 42} ${-46 - brow * 12} ${s * 68} ${-28 - brow * 4}`, K, 21) + P(`M${s * 18} ${-32 - brow * 8}Q${s * 42} ${-46 - brow * 12} ${s * 68} ${-28 - brow * 4}`, WH, 11)
      + C(s * 42, 6, 33, WH, `stroke="${K}" stroke-width="8"`) + (eyes === 'joy' ? P(`M${s * 42 - 16} 12Q${s * 42} -10 ${s * 42 + 16} 12`, HAIR, 8) : eyes === 'calm' ? P(`M${s * 42 - 16} 4Q${s * 42} 18 ${s * 42 + 16} 4`, HAIR, 8) : G(s * 42, 6, `<g transform="scale(1 ${blink(t, 1.4)})">` + C(lx * 13, ly * 13, eyes === 'wide' ? 11 : 13, HAIR) + C(lx * 13 + 4, ly * 13 - 5, 4, WH) + '</g>')))
    + P('M-10 2Q0 -6 10 2', K, 8) + O(0, 38, 19, 16, TINT) + P('M-18 42Q0 60 18 42', K, 5, 'opacity=".5"')
    + (mouth === 'oh' ? O(0, 98, 15, 17, K) : mouth === 'grin' ? D('M-24 88H24C22 116 -22 116 -24 88Z', K) : P('M-15 100Q0 110 15 100', K, 7))
    + ink(K, [['M0 60C-22 48 -58 52 -78 86C-54 98 -20 94 0 80C20 94 54 98 78 86C58 52 22 48 0 60Z', WH]], 12) + P('M-40 68l-10 12M40 68l10 12M-14 66l-4 12M14 66l4 12', ASH, 5); };
/** قميص بلون الكريم وصدرية وفوطة على كتفه. */
export const teaBody = (c: Ctx, h = 420, w = 178) => { const K = c.p.ink; return ink(K, [[rr(-36, 92, 72, 80, 18), NECK]], 14) + ink(K, [[`M-44 152C-124 160 ${-w} 194 ${-w - 4} 292V${h}H${w + 4}V292C${w} 194 124 160 44 152Z`, CREAM]], 15) + ink(K, [[`M-52 158L-118 178Q-132 300 -124 ${h}H-6L0 300Z`, BARK], [`M52 158L118 178Q132 300 124 ${h}H6L0 300Z`, BARK]], 13) + ink(K, [['M-46 150L0 200L46 150L30 138L0 158L-30 138Z', CREAM]], 11) + two((s) => C(s * 28, 352, 9, GOLD, `stroke="${K}" stroke-width="5"`)); };
export const teaTowel = (c: Ctx) => { const K = c.p.ink, d = 'M-150 168Q-112 146 -80 160L-70 330H-160Z'; return ink(K, [[d, WH]], 13) + cut(d, P('M-170 286H-60M-170 304H-60', ROSE, 9)); };

/* ── شرطي المرور ── لعبة تنك لها قاعدة ومفتاح. المرساة على الأرض تحت القاعدة، وطوله ٥٠٠. L وR ذراعاه: الشمال ثم اليمين كما نراه. */
type Cop = {L?: Arm; R?: Arm; blow?: number; tin?: boolean; eyes?: Eyes; look?: Pt; brow?: number; key?: number; lean?: number; cap?: Pt; capR?: number; base?: boolean; legs?: boolean; mouth?: 'smile' | 'none'; lap?: boolean};
/** صفّارة نحاس: فمها عند الصفر وبطنها لليمين. */
const whistle = (k: string) => ink(k, [[rr(-4, -12, 42, 21, 5), GOLD], [oval(46, 4, 21, 21), GOLD]], 11) + C(47, 3, 8, k) + P('M2 -6H30', WH, 5, 'opacity=".7"');
const DOWN = {x: -96, y: -150, q: -14, r: 186} as Arm;
export const cop = (c: Ctx, t: number, {L = DOWN, R: Q = {...DOWN, x: 96, q: 14, r: 174}, blow = 0, tin = false, eyes = 'open', look = [0, 0], brow = 0, key = 0, lean = 0, cap = [0, 0], capR = 0, base = true, legs = true, mouth = 'smile', lap = false}: Cop = {}) => { const K = c.p.ink, [lx, ly] = look, kk = Math.cos(key * 6.283), puff = 1 + .13 * blow;
  const arm = (s: number, a: Arm) => cord(K, bent(s * 72, -262, a.x, a.y, a.q || 0), 38, TEAL, 13) + (a.held ? G(a.x, a.y, a.held) : '') + M(a.x, a.y, M(0, -14, palm(K, a.hand || 'fist', WH, ASH), a.flip || (s > 0 ? -1 : 1), 1) + ink(K, [[rr(-30, -10, 60, 26, 10), WH]], 14), a.s || .68, a.s || .68, a.r || 0), front = (a: Arm) => lap || a.y < -230;
  return (base ? ink(K, [[rr(-98, -36, 196, 36, 15), ROSE], [oval(0, -38, 98, 18), ROSE]], 13) + O(0, -39, 98, 18, WH, 'opacity=".22"') + P('M-84 -14H84', GOLD, 6) : '')
    + M(0, -34, (legs ? two((s) => ink(K, [[rr(s * 25 - 22, -132, 44, 118, 8), HAIR]], 12) + P(`M${s * 39} -124V-26`, ROSE, 6) + ink(K, [[`M${s * 25 - 28} -6V-22Q${s * 25 - 26} -36 ${s * 25} -36Q${s * 25 + 26} -36 ${s * 25 + 28} -22V-6Z`, K]], 6) + P(`M${s * 25 - 14} -26q8 -5 14 -4`, WH, 4, 'opacity=".5"')) : '')
      + M(-80, -200, P('M0 0H36', K, 18) + P('M0 0H36', GOLD, 8) + M(-2, 0, ink(K, [['M0 0C-10 -20 -38 -58 -60 -40C-76 -24 -50 -2 0 0Z', GOLD], ['M0 0C-10 20 -38 58 -60 40C-76 24 -50 2 0 0Z', GOLD]], 12) + two((s) => C(-42, s * 27, 9, K)), .66, .66 * (Math.abs(kk) < .2 ? .2 : kk)))
      + (front(L) ? '' : arm(-1, L)) + (front(Q) ? '' : arm(1, Q))
      + ink(K, [['M-34 -304C-74 -300 -90 -274 -88 -240L-76 -112H76L88 -240C90 -274 74 -300 34 -304Z', TEAL]], 13) + P('M-58 -290L54 -128', K, 27) + P('M-58 -290L54 -128', WH, 15) + ink(K, [[rr(-80, -154, 160, 26, 5), WH]], 11) + ink(K, [[rr(-17, -159, 34, 36, 6), GOLD]], 9) + C(0, -141, 5, K) + C(26, -250, 8, GOLD, `stroke="${K}" stroke-width="4"`) + C(30, -214, 8, GOLD, `stroke="${K}" stroke-width="4"`)
      + two((s) => ink(K, [[rr(s * 70 - 25, -306, 50, 20, 8), GOLD]], 10)) + ink(K, [[rr(-32, -318, 64, 26, 10), WH]], 11)
      + M(0, -312, G(0, 312, two((s) => O(s * 74, -362, 17, 19, K) + O(s * 74, -362, 11, 13, SKIN)) + ink(K, [[oval(0, -372, 72 * puff, 70), SKIN]], 13) + two((s) => C(s * 47 * puff, -348, 13 + 6 * blow, RED, 'opacity=".42"')
          + (eyes === 'calm' ? P(`M${s * 27 - 14} -376Q${s * 27} -362 ${s * 27 + 14} -376`, HAIR, 7) : eyes === 'joy' ? P(`M${s * 27 - 14} -368Q${s * 27} -388 ${s * 27 + 14} -368`, HAIR, 7) : eyes === 'wide' ? C(s * 25, -377, 19, WH, `stroke="${K}" stroke-width="5"`) + C(s * 25 + lx * 7, -377 + ly * 7, 9, HAIR) + C(s * 25 + lx * 7 + 3, -380 + ly * 7, 3.5, WH) : G(s * 27, -374, `<g transform="scale(1 ${blink(t, .4)})">` + O(lx * 4, ly * 3, 9, 12, HAIR) + C(lx * 4 + 3, ly * 3 - 4, 3.5, WH) + '</g>')))
        + C(0, -354, 12, TINT) + (tin ? '' : mouth === 'none' ? '' : P('M-12 -316Q0 -308 12 -316', K, 5)) + D('M0 -340C-10 -352 -40 -354 -54 -332C-44 -318 -14 -320 0 -331C14 -320 44 -318 54 -332C40 -354 10 -352 0 -340Z', HAIR) + (tin ? G(-4, -314, whistle(K), 1.08, 8) : '')
        + M(cap[0], -424 + cap[1], ink(K, [['M-88 0C-106 -60 -54 -84 0 -84C54 -84 106 -60 88 0Z', WH], [rr(-80, -16, 160, 28, 8), ROSE]], 13) + ink(K, [['M-72 10Q0 -4 72 10C62 28 32 31 0 31C-32 31 -62 28 -72 10Z', HAIR]], 10) + P('M-46 17Q-20 13 4 13', WH, 5, 'opacity=".4"') + C(0, -36, 20, K) + C(0, -36, 14, GOLD) + C(0, -36, 5, K), 1, 1, capR)), 1, 1, lean)
      + (front(L) ? arm(-1, L) : '') + (front(Q) ? arm(1, Q) : '')); };

/* ── والدا السيروم ── برتقالة بعباءة، وحبّة دوّار شمس بزهرتها. المرساة على الأرض. */
type Kin = {eyes?: 'open' | 'joy' | 'calm'; look?: Pt; glad?: number; mouth?: 'smile' | 'grin' | 'wobble'; L?: Arm; R?: Arm; badge?: number; wave?: number; step?: number};
const kinFace = (k: string, t: number, x: number, y: number, {eyes = 'open', look = [0, 0], glad = 0, mouth = 'smile'}: Kin, ph = 0, g = 36) => { const [lx, ly] = look; return two((s) => C(x + s * (g + 27), y + 32, 14, RED, 'opacity=".32"')
    + (eyes === 'joy' ? P(`M${x + s * g - 18} ${y + 8}Q${x + s * g} ${y - 18} ${x + s * g + 18} ${y + 8}`, HAIR, 9) : eyes === 'calm' ? P(`M${x + s * g - 18} ${y}Q${x + s * g} ${y + 18} ${x + s * g + 18} ${y}`, HAIR, 8) : G(x + s * g, y, `<g transform="scale(1 ${blink(t, ph)})">` + O(lx * 5, ly * 4, 14, 18, HAIR) + C(lx * 5 + 5, ly * 4 - 6, 5.5, WH) + C(lx * 5 - 4, ly * 4 + 7, 3, WH, 'opacity=".75"') + '</g>'))
    + (glad > 0 ? G(x + s * (g + 36), y - 32, ink(k, [[spark(4, 19, 7), CREAM]], 8), glad, 14 * sin(t, .6, s)) : ''))
    + (mouth === 'grin' ? D(`M${x - 28} ${y + 34}Q${x} ${y + 42} ${x + 28} ${y + 34}C${x + 26} ${y + 72} ${x - 26} ${y + 72} ${x - 28} ${y + 34}Z`, k) + O(x, y + 60, 13, 7, ROSE) : mouth === 'wobble' ? P(`M${x - 24} ${y + 44}q8 -12 16 0t16 0t16 0`, k, 7) : P(`M${x - 24} ${y + 36}Q${x} ${y + 60} ${x + 24} ${y + 36}`, k, 8)); };
const badge = (k: string, x: number, y: number, s: string, z: number) => G(x, y, C(0, 0, 41, k) + C(0, 0, 34, CREAM) + C(0, 0, 27, 'none', `stroke="${GOLD}" stroke-width="5"`) + T(0, 18, s, 50, k, 'middle', 800), z);
const kinArm = (k: string, x0: number, y0: number, a: Arm, f: string) => cord(k, bent(x0, y0, a.x, a.y, a.q || 0), 22, f, 13) + (a.held ? G(a.x, a.y, a.held) : '') + M(a.x, a.y, palm(k, a.hand || 'fist', WH, ASH) + ink(k, [[rr(-27, -6, 54, 22, 9), WH]], 13), (a.s || .74) * (a.flip || 1), a.s || .74, a.r || 0);
export const orange = (c: Ctx, t: number, o: Kin = {}) => { const K = c.p.ink, {L = {x: -128, y: -108, q: 16, r: 200}, R: Q = {x: 128, y: -108, q: -16, r: 160, flip: -1}, badge: z = 1, wave = 0, step = 0} = o, w = 10 * wave * sin(t, 1.3);
  return ink(K, [[`M-70 -262C-150 -190 -176 -90 ${f1(-190 - w)} -22Q${f1(-140 - w)} -40 -96 -20Q-40 -44 0 -22Q40 -44 96 -20Q140 -40 ${f1(190 + w * .4)} -22C176 -90 150 -190 70 -262Z`, ROSE]], 14) + D(`M-60 -240C-126 -180 -150 -90 ${f1(-164 - w)} -36L-120 -34Q-110 -120 -40 -220Z`, K, 'opacity=".16"')
    + two((s) => { const d = step ? 12 * Math.sin(t * 13 + s) : 0; return P(`M${s * 34} -50L${f1(s * 36 + d)} -22`, K, 24) + ink(K, [[`M${f1(s * 36 + d - 24)} 0V-14Q${f1(s * 36 + d)} -36 ${f1(s * 36 + d + 24)} -14V0Z`, HAIR]], 9); })
    + ink(K, [[oval(0, -154, 118, 113), PEEL]], 15) + cut(oval(0, -154, 118, 113), D('M-130 -130C-90 -50 90 -50 130 -130V-20H-130Z', RED, 'opacity=".16"') + O(-54, -222, 34, 17, WH, 'opacity=".34" transform="rotate(-28 -54 -222)"') + [[-92, -120], [-74, -76], [84, -90], [58, -56], [98, -140], [70, -232], [-20, -248], [-6, -56]].map(([x, y]) => C(x, y, 4, K, 'opacity=".3"')).join(''))
    + ink(K, [['M-8 -262Q-10 -286 6 -300L20 -292Q8 -280 10 -262Z', BARK], ['M12 -284C30 -330 86 -334 104 -308C84 -276 42 -268 12 -284Z', GREEN]], 12) + P('M26 -290Q56 -308 86 -308', K, 4, 'opacity=".5"')
    + kinFace(K, t, 0, -190, o, .3) + cut(oval(0, -154, 118, 113), P('M-126 -112Q0 -56 126 -112', K, 35) + P('M-126 -112Q0 -56 126 -112', ROSE, 21)) + badge(K, 0, -82, 'C', z) + kinArm(K, -100, -138, L, PEEL) + kinArm(K, 100, -138, Q, PEEL); };
export const seed = (c: Ctx, t: number, o: Kin = {}) => { const K = c.p.ink, {L = {x: -116, y: -112, q: 14, r: 200}, R: Q = {x: 116, y: -112, q: -14, r: 160, flip: -1}, badge: z = 1, step = 0} = o, B = 'M0 -344C52 -300 104 -232 104 -146C104 -72 62 -40 0 -40C-62 -40 -104 -72 -104 -146C-104 -232 -52 -300 0 -344Z';
  return two((s) => { const d = step ? 12 * Math.sin(t * 13 + s) : 0; return P(`M${s * 30} -50L${f1(s * 32 + d)} -22`, K, 22) + ink(K, [[`M${f1(s * 32 + d - 24)} 0V-14Q${f1(s * 32 + d)} -34 ${f1(s * 32 + d + 24)} -14V0Z`, ROSE]], 11); })
    + ink(K, [[B, HAIR]], 15) + cut(B, two((s) => P(`M${s * 6} -350C${s * 44} -290 ${s * 66} -210 ${s * 62} -30`, CREAM, 17) + P(`M${s * 10} -350C${s * 76} -290 ${s * 100} -210 ${s * 94} -30`, CREAM, 11))) + ink(K, [[oval(0, -168, 78, 70), CREAM]], 9)
    + G(0, -326, G(0, 0, many(12, (i) => `<g transform="rotate(${i * 30})">` + ink(K, [['M0 -22C-22 -44 -14 -78 0 -84C14 -78 22 -44 0 -22Z', i % 2 ? GOLD : c.p.pop]], 9) + '</g>') + C(0, 0, 35, K) + C(0, 0, 29, BARK) + [[0, 0], [-12, -9], [12, -9], [-12, 10], [12, 10], [0, -18], [0, 18]].map(([x, y]) => C(x, y, 4, K, 'opacity=".6"')).join(''), 1, 4 * sin(t, .35)), .86, 14)
    + kinFace(K, t, 0, -180, o, 1.1, 32) + badge(K, 0, -84, 'E', z * .92) + kinArm(K, -88, -138, L, CREAM) + kinArm(K, 88, -138, Q, CREAM); };
/** بطّة حمّام صغيرة تسكن سطح الخزانة. المرساة قاعدتها، وتنظر لليمين. */
export const duck = (c: Ctx, t: number, {eyes = 'open', flap = 0}: {eyes?: 'open' | 'wide' | 'calm'; flap?: number} = {}) => { const K = c.p.ink; return ink(K, [['M-62 -8C-84 -28 -84 -58 -66 -66C-54 -44 -30 -44 -6 -50C-18 -92 0 -116 30 -116C62 -116 78 -90 68 -62C78 -36 62 -6 36 -2H-36Q-52 -2 -62 -8Z', c.p.pop], ['M66 -92Q92 -96 96 -84Q92 -70 66 -72Z', PEEL]], 12)
    + G(-22, -30, ink(K, [['M22 -8C6 -22 -20 -18 -28 -4C-14 12 12 12 22 -8Z', GOLD]], 9), 1, -30 * flap) + (eyes === 'calm' ? P('M32 -90q9 9 18 0', K, 6) : eyes === 'wide' ? C(42, -92, 12, WH, `stroke="${K}" stroke-width="5"`) + C(45, -90, 5, K) : C(42, -92, 6.5, K) + C(44, -94, 2.4, WH)) + C(26, -72, 7, RED, 'opacity=".3"'); };

/* ── أثاث المشاهد ── */
/** جدار داخل الشباك كله، فيغطّي الطاقة الفاتحة خلف الصورة حين يكون للمشهد أثاثه. */
const wall = (f: string) => R(-80, 480, 1240, 960, 0, f);
/** نسب العبوات: العرض من الارتفاع. */
const HA = 'medee-ha', SE = 'medee-serum-10', HY = 'medee-hydra', RAT: Record<string, number> = {[HA]: .3103, [SE]: .3142, [HY]: .5087};
/** نفخة صفّارة: خطوط غليظة بحدّ حبر حول مركز، تطلع وتنكمش. */
const blast = (k: string, f: string, x: number, y: number, r: number, A: number[], q0: number, L = 44) => r <= 0 || r >= 1 ? '' : (() => { const q = q0 + 26 * r, z = L * Math.sin(Math.min(1, r * 1.6) * Math.PI * .5) * (1 - cl((r - .6) / .4)), d = A.map((g) => { const a = g * Math.PI / 180; return `M${f1(x + q * Math.cos(a))} ${f1(y + q * Math.sin(a))}L${f1(x + (q + z) * Math.cos(a))} ${f1(y + (q + z) * Math.sin(a))}`; }).join(''); return P(d, k, 23) + P(d, f, 11); })();
/** لون دور كل عبوة: قرص رقمها هنا، ثم ستارتها، ثم طاقها بالخزانة. */
const TINTS = (c: Ctx) => [TEAL, c.p.vivid, ROSE];
const disc = (c: Ctx, x: number, y: number, n: number, r: number, k = 1) => G(x, y, C(0, 0, r + 7, c.p.ink) + C(0, 0, r, TINTS(c)[n - 1]) + T(0, r * .42, c.N(n), r * 1.32, WH, 'middle', 800), k);
/** ستكانة چاي بصحنها. المرساة قاعدة الصحن، وfull مقدار الچاي. */
const TEA = '#C2571F';
const istikan = (c: Ctx, full: number, over = 0) => { const K = c.p.ink, B = 'M-34 -112C-30 -84 -17 -76 -18 -58C-19 -40 -34 -34 -29 -10H29C34 -34 19 -40 18 -58C17 -76 30 -84 34 -112Z', y = lerp(-14, -100, full); return ink(K, [[rr(-60, -14, 120, 14, 7), WH]], 12) + (over ? O(0, -8, 56 * over, 7, TEA) : '') + D(B, WH, `stroke="${K}" stroke-width="13" stroke-linejoin="round"`) + D(B, WH) + cut(B, R(-50, y, 100, 120, 0, TEA) + R(-50, y, 100, 6, 0, '#E08A4A')) + P('M-22 -100C-20 -84 -10 -78 -10 -62', WH, 6, 'opacity=".75"') + (over ? P(`M-33 -108C-38 -84 -22 -72 -23 -56S-40 -34 -34 -12M33 -108C38 -84 22 -72 23 -56S40 -34 34 -12`, TEA, 8 * over) : ''); };
/** إبريق خزف: المرساة أسفل بطنه، وصنبوره لليمين. */
const teapot = (c: Ctx) => { const K = c.p.ink; return P('M-58 -78C-112 -92 -112 -22 -54 -26', K, 30) + P('M-58 -78C-112 -92 -112 -22 -54 -26', WH, 15) + ink(K, [['M50 -34C86 -40 80 -84 106 -98L122 -84C104 -66 108 -20 54 -10Z', WH], ['M-62 -52C-62 -96 -34 -110 0 -110C34 -110 62 -96 62 -52C62 -12 38 0 0 0C-38 0 -62 -12 -62 -52Z', WH], [rr(-32, -124, 64, 18, 9), ROSE], [oval(0, -132, 11, 10), GOLD]], 13) + P('M-56 -34Q0 -14 56 -34', ROSE, 8) + two((s) => C(s * 22, -62, 8, ROSE)) + C(0, -62, 8, TEAL); };
/** بيوت بغداد وشناشيلها ظلالاً خلف المشهد. */
const street = (c: Ctx) => { const q = c.p.soft, h = c.bg, win = (x: number, y: number) => R(x, y, 26, 44, 6, h), sh = (x: number, y: number) => R(x, y, 118, 96, 6, q) + D(`M${x - 10} ${y}h138l-16 -22h-106Z M${x + 8} ${y + 96}h102l-18 22h-66Z`, q) + many(4, (i) => R(x + 10 + i * 26, y + 14, 18, 62, 5, h)) + P(`M${x + 6} ${y + 84}h106`, h, 5);
  return R(-80, 800, 330, 640, 0, q) + R(-80, 780, 350, 26, 4, q) + R(330, 860, 180, 560, 0, q) + R(318, 842, 204, 24, 4, q) + R(600, 810, 190, 620, 0, q) + R(588, 792, 214, 24, 4, q) + R(850, 770, 330, 640, 0, q) + R(834, 750, 360, 26, 4, q) + D('M-80 1346H1160V1440H-80Z', q) + sh(300, 920) + sh(646, 900) + win(360, 1080) + win(420, 1080) + win(690, 1080) + win(740, 1080)
    + [[342, 664, .84], [770, 700, .66]].map(([x, y, z]) => G(x, y, P('M0 0C10 180 -10 420 4 760', q, 30) + [[-1, -20, 110, -10, 150, 60], [-1, -70, 90, -80, 150, -20], [1, -20, 110, -10, 150, 60], [1, -70, 90, -80, 150, -20], [1, 30, 60, 60, 80, 130], [-1, 30, 60, 60, 80, 130]].map(([s, y1, x2, y2, x3, y3]) => P(`M0 0Q${s * x2 * .6} ${y1 - 20} ${s * x3} ${y3}`, q, 22)).join(''), z)).join(''); };
/* ── شبّاك الدور ── صندوق رقم أسود تنسحب منه ستارة بلون العبوة، فتقف أمام سطح سادة. x المركز، وw العرض، وtop أعلاه. */
/** رقم يُقلب: a القديم وb الجديد وk من ٠ إلى ١. المرساة المركز. */
const flap = (c: Ctx, a: string, b2: string, k: number, w = 112, h = 118) => { const K = '#15110F', face = (s: string) => R(-w / 2, -h / 2, w, h, 12, '#3A302B') + (s ? T(0, 45, s, 134, c.p.pop, 'middle', 800, `stroke="${c.p.pop}" stroke-width="3"`) : R(-22, -5, 44, 10, 5, c.p.pop, 'opacity=".4"')), up = box4(-w / 2 - 4, -h / 2 - 4, w + 8, h / 2 + 4), dn = box4(-w / 2 - 4, 0, w + 8, h / 2 + 4), q = cl(k);
  return R(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14, 16, K) + cut(up, face(b2)) + cut(dn, face(q >= 1 ? b2 : a)) + (q > 0 && q < 1 ? q < .5 ? M(0, 0, cut(up, face(a)) + R(-w / 2, -h / 2, w, h / 2, 12, '#000', `opacity="${(q * .7).toFixed(2)}"`), 1, Math.max(.02, 1 - 2 * q)) : M(0, 0, cut(dn, face(b2)) + R(-w / 2, 0, w, h / 2, 12, '#000', `opacity="${((1 - q) * .7).toFixed(2)}"`), 1, 2 * q - 1) : '') + R(-w / 2, -1.5, w, 3, 0, K, 'opacity=".7"') + two((s) => R(s * (w / 2 + 3) - 4, -10, 8, 20, 3, RUST)); };
type Desk = {x: number; w?: number; top?: number; a?: string; n: string; k: number; roll?: number; col: string; lit?: number};
/** الستارة وحدها، ثم الصندوق فوقها. */
const blind = (c: Ctx, {x, w = 400, top = 590, roll = 1, col}: Desk) => { const K = c.p.ink, y = top + 120, z = lerp(y, 1384, roll), W = w - 36; return R(x - W / 2 - 7, y, W + 14, z - y + 7, 6, K) + R(x - W / 2, y, W, z - y, 3, col) + (roll > .5 ? shade(x, 1070, W, WH, f1(.3 * cl(roll * 2 - 1)), 1.7) : '') + R(x - W / 2, y, W, 26, 0, K, 'opacity=".28"') + R(x - W / 2 - 12, z - 20, W + 24, 25, 11, K) + R(x - W / 2 - 6, z - 14, W + 12, 13, 6, WOOD); };
const counter = (c: Ctx, {x, w = 400, top = 590, a = '', n, k, lit = 0}: Desk) => { const K = c.p.ink; return R(x - w / 2 - 7, top - 7, w + 14, 158, 32, K) + R(x - w / 2, top, w, 144, 26, HAIR) + R(x - w / 2 + 9, top + 9, w - 18, 126, 19, 'none', `stroke="${GOLD}" stroke-width="4"`) + G(x - 62, top + 72, flap(c, a, n, k)) + T(x + 92, top + 92, 'رقم', 66, CREAM, 'middle', 700) + two((s) => C(x + s * (w / 2 - 30), top + 30, 9, lit > 0 ? c.p.pop : BARK, `opacity="${(.5 + .5 * lit).toFixed(2)}"`) + (lit > 0 ? C(x + s * (w / 2 - 30), top + 30, 9 + 9 * lit, c.p.pop, `opacity="${(.3 * lit).toFixed(2)}"`) : '')); };
/** منشفة مطوية: طبقات n. المرساة قاعدتها. */
const folded = (c: Ctx, w: number, L: [string, string][]) => { const K = c.p.ink; return L.map(([f, s], i) => { const y = -52 * (i + 1), q = (i % 2) * 8; return ink(K, [[rr(-w / 2 + q, y, w - 2 * q, 50, 23), f]], 13) + P(`M${-w / 2 + q + 24} ${y + 25}H${w / 2 - q - 30}`, K, 4, 'opacity=".35"') + R(w / 2 - q - 66, y + 1, 11, 48, 0, s) + R(w / 2 - q - 48, y + 1, 6, 48, 0, s); }).join(''); };
/** منشفة على علّاقة: المرساة وسط العلّاقة. */
const hung = (c: Ctx, w: number, h: number, f: string, s: string, sway = 0) => { const K = c.p.ink, d = `M${-w / 2} 0H${w / 2}L${f1(w / 2 + sway)} ${h}H${f1(-w / 2 + sway)}Z`; return P(`M${-w / 2 - 34} 0H${w / 2 + 34}`, K, 27) + P(`M${-w / 2 - 34} 0H${w / 2 + 34}`, GOLD, 14) + ink(K, [[d, f]], 14) + cut(d, P(`M${-w} ${h - 74}H${w}M${-w} ${h - 48}H${w}`, s, 13)) + D(`M${-w / 2 + 14} 6H${w / 2 - 14}V${f1(h * .6)}H${-w / 2 + 14}Z`, f, `stroke="${K}" stroke-width="7" stroke-linejoin="round"`) + P(`M${-w / 2 + 14} ${f1(h * .6 - 30)}H${w / 2 - 14}`, s, 10) + O(0, 0, w / 2 + 6, 9, f, `stroke="${K}" stroke-width="7"`); };
const drip = (c: Ctx, x: number, y: number, s: number, f = TEAL) => s <= 0 ? '' : G(f1(x), f1(y), D('M0 -40C22 -8 30 6 30 20A30 30 0 0 1 -30 20C-30 6 -22 -8 0 -40Z', c.p.ink, `stroke="${c.p.ink}" stroke-width="14" stroke-linejoin="round"`) + D('M0 -40C22 -8 30 6 30 20A30 30 0 0 1 -30 20C-30 6 -22 -8 0 -40Z', f) + P('M-15 20Q-14 34 0 37', WH, 6, 'opacity=".75"'), s);
const feather = (c: Ctx) => { const K = c.p.ink; return ink(K, [['M70 34C40 40 -20 34 -62 4C-86 -14 -92 -36 -84 -50C-52 -58 6 -40 40 -4C52 10 62 22 70 34Z', WH]], 12) + P('M-70 -36C-20 -20 30 10 88 46', K, 6) + P('M-34 -22l-8 22M-4 -8l-10 26M-20 -40l-6 14M14 -22l-4 20', K, 4, 'opacity=".45"'); };
/** مغسلة صغيرة وحنفيتها ورغوة. المرساة قاعدة الحوض. */
const basin = (c: Ctx, t: number) => { const K = c.p.ink, q = (t * .55) % 1; return P('M58 -96V-176Q58 -206 28 -206Q2 -206 2 -180V-166', K, 33) + P('M58 -96V-176Q58 -206 28 -206Q2 -206 2 -180V-166', GOLD, 19) + ink(K, [[rr(38, -232, 40, 18, 9), GOLD]], 12) + (q < .5 ? G(2, f1(-150 + 60 * (q * 2) ** 2), D('M0 -13C7 -3 9 2 9 6A9 9 0 0 1 -9 6C-9 2 -7 -3 0 -13Z', '#BFE3EE', `stroke="${K}" stroke-width="4"`)) : '')
  + two((s) => C(s * 34 - 6, -84, 24, K) + C(s * 34 - 6, -84, 17, WH)) + C(0, -92, 28, K) + C(0, -92, 21, WH) + ink(K, [['M-84 -78H84C84 -26 54 -10 30 -8V0H-30V-8C-54 -10 -84 -26 -84 -78Z', WH], [rr(-92, -88, 184, 22, 11), WH]], 13) + P('M-58 -50Q-50 -30 -34 -24', ASH, 8); };
/** حبل أعلام صغيرة بين نقطتين. */
const bunting = (c: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, t: number, ph = 0) => { const K = c.p.ink, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + sag, F = [TEAL, GOLD, ROSE, c.p.vivid], q = (u: number): Pt => { const v = 1 - u; return [v * v * x0 + 2 * u * v * cx + u * u * x1, v * v * y0 + 2 * u * v * cy + u * u * y1]; };
  return P(`M${x0} ${y0}Q${f1(cx)} ${f1(cy)} ${x1} ${y1}`, K, 7) + many(n, (i) => { const [x, y] = q((i + .5) / n), [a, b3] = q((i + .4) / n), [d, g] = q((i + .6) / n), r = Math.atan2(g - b3, d - a) * 180 / Math.PI; return G(f1(x), f1(y), ink(K, [['M-29 0H29L0 60Z', F[(i + ph) % 4]]], 11), 1, f1(r + 4 * Math.sin(t * 2.2 + i * 1.3 + ph))); }); };
/** كاميرا قديمة. المرساة مركزها. */
const camera = (c: Ctx) => { const K = c.p.ink; return ink(K, [[rr(-66, -36, 132, 84, 14), HAIR], [rr(-26, -56, 52, 26, 8), HAIR], [rr(36, -54, 24, 18, 5), GOLD]], 13) + R(-62, -14, 124, 40, 4, BARK) + C(0, 8, 33, K) + C(0, 8, 26, ASH) + C(0, 8, 17, HAIR) + C(-7, 1, 5, WH) + R(-20, -50, 40, 14, 4, WH); };
/** نجمة ومضة: n رؤوس بين نصفي قطر. */
const spark = (n: number, a: number, z: number) => 'M' + many2(2 * n, (i) => { const r = i % 2 ? z : a, g = i * Math.PI / n; return `${f1(r * Math.sin(g))} ${f1(-r * Math.cos(g))}`; }).join('L') + 'Z';
/** ينتقل الذراع بين وقفتين: k من ٠ إلى ١، والكفّ وما فيها يتبدّلان عند النصف. */
const pose = (a: Arm, z: Arm, k: number): Arm => { const q = cl(k), m = q < .5 ? a : z, n = (u: number | undefined, v: number | undefined, d: number) => lerp(u ?? d, v ?? d, q); return {...m, x: lerp(a.x, z.x, q), y: lerp(a.y, z.y, q), q: n(a.q, z.q, 0), r: n(a.r, z.r, 0), s: n(a.s, z.s, .74)}; };
const hanky = (c: Ctx, s = 1) => G(0, 0, ink(c.p.ink, [['M-34 -30L30 -38L38 26Q14 20 4 40Q-14 24 -38 30Z', WH]], 12) + P('M-20 -14L18 -18M-22 6L20 2', ROSE, 5, 'opacity=".5"'), s);
/** كوب فرشاتين يسكن سطح الخزانة. */
const cup = (c: Ctx) => { const K = c.p.ink; return P('M-14 -60L-30 -128M10 -60L28 -132', K, 20) + P('M-14 -60L-30 -128', TEAL, 9) + P('M10 -60L28 -132', ROSE, 9) + P('M-30 -128l-8 -20M28 -132l8 -20', K, 24) + P('M-30 -128l-8 -20M28 -132l8 -20', WH, 12) + ink(K, [['M-40 -74H40L32 0H-32Z', c.p.pop]], 13) + P('M-36 -48H36', WH, 7, 'opacity=".7"'); };
/** علّاقة خشب فاضية على مسمار: المرساة المسمار. */
const hanger = (c: Ctx, r = 0) => { const K = c.p.ink, H = 'M0 6C22 0 22 -26 4 -26M0 6V30M0 30L-74 78Q-86 88 -70 90H70Q86 88 74 78L0 30'; return G(0, 22, P(H, K, 24) + P('M0 6C22 0 22 -26 4 -26M0 6V30', GOLD, 9) + P('M0 30L-74 78Q-86 88 -70 90H70Q86 88 74 78L0 30', WOOD, 12), 1, r) + C(0, -2, 13, K) + C(0, -2, 7, GOLD); };
/** نفخة نفَس بيضاء: تكبر وتطلع وتخفت. q من ٠ إلى ١. */
const puffy = (x: number, y: number, q: number, z = 1) => q <= 0 || q >= 1 ? '' : G(f1(x), f1(y), O(0, 0, 30, 20, WH) + O(-24, 6, 20, 14, WH) + O(22, 8, 18, 12, WH), z * (.5 + .7 * q), 0, .92 * Math.sin(q * Math.PI));
/** بخار: خيطان يتلوّيان ويخفتان. */
const steam = (c: Ctx, t: number, f: string = CREAM) => two((s) => { const y = 3 * Math.sin(t * 2.6 + s); return P(`M${s * 13} -8C${f1(s * 13 - 14 + y)} -26 ${f1(s * 13 + 14 + y)} -44 ${f1(s * 13 - y)} -64`, f, 9, 'opacity=".9"'); });
/** لوح الدور الطويل: ثلاث خانات فوق ثلاث ستائر. lit إضاءة كل خانة. */
type Bay = {x: number; w: number; n: number; lit: number; col: string};
const triple = (c: Ctx, L: Bay[], top: number, h: number) => { const K = c.p.ink, x0 = Math.min(...L.map((q) => q.x - q.w / 2)), x1 = Math.max(...L.map((q) => q.x + q.w / 2));
  return L.map((q) => { const y = top + h - 14, z = 1384, W = q.w - 14; return R(q.x - W / 2 - 7, y, W + 14, z - y + 7, 6, K) + R(q.x - W / 2, y, W, z - y, 3, q.col) + shade(q.x, 1090, W, WH, .3, 1.7) + R(q.x - W / 2, y, W, 26, 0, K, 'opacity=".28"') + R(q.x - W / 2 - 8, z - 20, W + 16, 25, 11, K) + R(q.x - W / 2 - 2, z - 14, W + 4, 13, 6, WOOD); }).join('')
    + R(x0 - 7, top - 7, x1 - x0 + 14, h + 14, 30, K) + R(x0, top, x1 - x0, h, 24, HAIR) + R(x0 + 8, top + 8, x1 - x0 - 16, h - 16, 18, 'none', `stroke="${GOLD}" stroke-width="4"`)
    + L.map((q) => G(q.x, top + h / 2, R(-51, -h / 2 + 16, 102, h - 32, 14, '#15110F') + R(-45, -h / 2 + 22, 90, h - 44, 10, '#3A302B') + T(0, 37, c.N(q.n), 108, c.p.pop, 'middle', 800, `opacity="${(.5 + .5 * q.lit).toFixed(2)}" stroke="${c.p.pop}" stroke-width="3"`) + R(-45, -1.5, 90, 3, 0, '#15110F', 'opacity=".7"')) + two((s) => C(q.x + s * (q.w / 2 - 28), top + h / 2, 9, q.lit > .5 ? c.p.pop : BARK) + (q.lit > 0 ? C(q.x + s * (q.w / 2 - 28), top + h / 2, 9 + 8 * q.lit, c.p.pop, `opacity="${(.3 * q.lit).toFixed(2)}"`) : ''))).join(''); };
/** كرسي قشّ للشرطي: المرساة على الأرض وسط قوائمه، والمقعد على ارتفاع ١١٦. */
const chair = (c: Ctx) => { const K = c.p.ink; return P('M-66 -116V0M66 -116V0M-66 -52H66', K, 27) + P('M-66 -116V-300M66 -116V-300', K, 27) + P('M-66 -276H66M-66 -222H66', K, 30) + P('M-66 -276H66M-66 -222H66', GOLD, 16) + P('M-66 -300V0M66 -300V0M-66 -52H66', WOOD, 14) + ink(K, [[rr(-82, -130, 164, 28, 11), WOOD]], 13); };
/* ── الخزانة بعد الترتيب ── ثلاثة طيقان بعقد مفصّص، كل واحد بلون دور صاحبته. x0 وx1 حدّاها، وfoot الأرض. */
type Room = {a: number; b: number; col: string};
/** عقد مفصّص: خمس فصوص على نصف بيضة، رأسه عند apex وارتفاعه ry. */
const lobes = (a: number, b2: number, apex: number, ry: number, foot: number, n = 5) => { const m = (a + b2) / 2, w = (b2 - a) / 2 - 9, q = (i: number): Pt => { const g = Math.PI * (1 - i / n); return [m + w * Math.cos(g), apex + ry - ry * Math.sin(g)]; }; let d = `M${a} ${foot}V${apex + ry}H${a + 9}`; for (let i = 1; i <= n; i++) { const [x0, y0] = q(i - 1), [x, y] = q(i), r = Math.hypot(x - x0, y - y0) * .54; d += `A${f1(r)} ${f1(r)} 0 0 1 ${f1(x)} ${f1(y)}`; } return d + `H${b2}V${foot}Z`; };
const dresser = (c: Ctx, x0: number, x1: number, top: number, foot: number, floor: number, L: Room[]) => { const K = c.p.ink, apex = top + 52, ry = 84;
  return two((s) => ink(K, [[s < 0 ? `M${x0 + 6} ${foot - 22}h74l-16 22h-42Z` : `M${x1 - 6} ${foot - 22}h-74l16 22h42Z`, c.p.soft]], 12)).toString()
    + ink(K, [[rr(x0, top + 14, x1 - x0, floor + 12 - top - 14, 7), c.p.light]], 15)
    + L.map((q) => { const d = lobes(q.a, q.b, apex, ry, floor), m = (q.a + q.b) / 2; return D(d, K, `stroke="${K}" stroke-width="15" stroke-linejoin="round"`) + D(d, q.col) + cut(d, shade(m, floor - 190, (q.b - q.a) * .96, WH, .3, 1.9) + G(0, 15, D(d, 'none', `stroke="${K}" stroke-width="30" opacity=".22"`)) + R(q.a, floor - 26, q.b - q.a, 40, 0, K, 'opacity=".28"')); }).join('')
    + L.slice(1).map((q, i) => { const m = (q.b + L[i].a) / 2; return D(`M${m} ${top + 48}l9 15l-9 15l-9 -15Z`, ROSE, `stroke="${K}" stroke-width="6" stroke-linejoin="round"`); }).join('')
    + ink(K, [[`M${x0 - 14} ${top}H${x1 + 14}L${x1 + 2} ${top + 26}H${x0 - 2}Z`, c.p.soft], [rr(x0 - 20, top - 18, x1 - x0 + 40, 22, 10), c.p.light]], 14); };

/* ═══ ٠ · عركة على الرفّ ═══ ثلاث عبوات تطلع سوا من باب ضيّق، والصفّارة تجمّد كل شي. */
const shelffight: Sc = (c) => { const {t, p} = c, K = p.ink, tC = c.at('الكريم', .72), tW = c.at('منو', 1.59), tA = c.at('أول', 2.22), go = 1 - cl((t - tW) / .07), H = 522, Y = 1400;
  const push = go * hop(t, .28, .5), shove = go * hop(t, tC - .04, .55), wob = go * sin(t, 2.4), wo2 = go * sin(t, 3.1, 1.3), hit = Math.max(push, shove);
  const sx = 616 + 3 * wo2 + 3 * shove, rs = go * (1.1 * sin(t, 2.7, .6)) + 1.6 * shove, sy = Y - 16 * push;
  const wS = H * RAT[SE], wA = H * RAT[HA], wY = H * RAT[HY], ra = Math.min(6.4, 5.2 + .6 * wob + 1.4 * push + 1 * shove), ry = Math.max(-8, -6 + .7 * wo2 - 1.8 * push + 1.6 * shove), ax = sx + wS / 2 + wA / 2 + 2 + 2 * hit, yx = sx - wS / 2 - 2 - .313 * wY - 4 * push;
  const at = (x: number, r: number, u: number, v: number): Pt => { const a = r * Math.PI / 180; return [x + u * Math.cos(a) + v * Math.sin(a), Y + u * Math.sin(a) - v * Math.cos(a)]; };
  // قائمتا الباب تتبعان حافّتي العبوتين فتنفتحان من فوق
  const l0 = at(yx, ry, -.313 * wY - 9, -4), l1 = at(yx, ry, -.5 * wY - 9, H + 22), r0 = at(ax, ra, wA / 2 + 9, -4), r1 = at(ax, ra, wA / 2 + 9, H + 22), W = 52, bow = 16 + 10 * hit, tl = Math.min(l1[1], r1[1]) - 4;
  const LP = `M${f1(l0[0])} 1400Q${f1((l0[0] + l1[0]) / 2 - bow)} ${f1((l0[1] + l1[1]) / 2)} ${f1(l1[0])} ${f1(l1[1])}L${f1(l1[0] - W - 14)} ${f1(l1[1] - 14)}Q${f1((l0[0] + l1[0]) / 2 - bow - W - 14)} ${f1((l0[1] + l1[1]) / 2 + 10)} ${f1(l0[0] - W)} 1400Z`, RP = `M${f1(r0[0])} 1400Q${f1((r0[0] + r1[0]) / 2 + bow)} ${f1((r0[1] + r1[1]) / 2)} ${f1(r1[0])} ${f1(r1[1])}L${f1(r1[0] + W + 10)} ${f1(r1[1] - 14)}Q${f1((r0[0] + r1[0]) / 2 + bow + W + 14)} ${f1((r0[1] + r1[1]) / 2 + 10)} ${f1(r0[0] + W)} 1400Z`;
  const xl = l1[0] - W - 22, xr = r1[0] + W + 18, cx = (xl + xr) / 2, up = tl - 22 - 12 * hit, LI = `M${f1(xl)} ${f1(l1[1] + 8)}V${f1(l1[1] - 62)}Q${f1(cx)} ${f1(up - 74)} ${f1(xr)} ${f1(r1[1] - 62)}V${f1(r1[1] + 8)}Q${f1(cx)} ${f1(up + 4)} ${f1(xl)} ${f1(l1[1] + 8)}Z`, CO = `M${f1(xl - 14)} ${f1(l1[1] - 62)}Q${f1(cx)} ${f1(up - 76)} ${f1(xr + 14)} ${f1(r1[1] - 62)}V${f1(r1[1] - 92)}Q${f1(cx)} ${f1(up - 110)} ${f1(xl - 14)} ${f1(l1[1] - 92)}Z`, top = (u: number) => { const y0 = l1[1] - 92, y2 = r1[1] - 92, v = 1 - u; return v * v * y0 + 2 * u * v * (up - 110) + u * u * y2; }, tx = (u: number) => { const v = 1 - u; return v * v * (xl - 14) + 2 * u * v * cx + u * u * (xr + 14); };
  // البطّة: تطير مع الدفشة وتتجمّد بالصفّارة، ثم تحطّ
  const fly = t < tW ? 16 * Math.abs(sin(t, 1.5)) + 34 * hit : lerp(46, 0, e(t, tA + .1, .22)), dr = t < tW ? 9 * sin(t, 1.5, .5) : lerp(-15, 0, e(t, tA + .1, .22)), frozen = t > tW && t < tA + .1;
  const blow = cl((t - tW + .16) / .14) * (1 - cl((t - tW - .75) / .2)), lean = t < tW - .1 ? 2 * sin(t, 1.2) : -5 * blow;
  return wall(c.bg) + D(`M${f1(l0[0] - 6)} 1400L${f1(l1[0] - 20)} ${f1(l1[1])}L${f1(cx)} ${f1(up - 30)}L${f1(r1[0] + 20)} ${f1(r1[1])}L${f1(r0[0] + 6)} 1400Z`, TEAL) + D(`M${f1(l1[0] - 24)} ${f1(l1[1])}L${f1(cx)} ${f1(up - 30)}L${f1(r1[0] + 24)} ${f1(r1[1])}V${f1(r1[1] + 60)}Q${f1(cx)} ${f1(up + 40)} ${f1(l1[0] - 20)} ${f1(l1[1] + 60)}Z`, K, 'opacity=".34"')
    + shade(yx, Y - 2, wY * .8, K, .5) + shade(ax, Y - 2, wA * 1.3, K, .5)
    + c.pic(HY, yx, Y, H, {rot: ry}) + c.pic(HA, ax, Y, H, {rot: ra}) + c.pic(SE, sx, sy, H, {rot: rs})
    + ink(K, [[LP, p.light], [RP, p.light]], 15) + ink(K, [[LI, p.light]], 15) + ink(K, [[CO, p.soft]], 15)
    + P(`M${f1(l0[0] - 26)} 1384Q${f1((l0[0] + l1[0]) / 2 - bow - 26)} ${f1((l0[1] + l1[1]) / 2)} ${f1(l1[0] - 32)} ${f1(l1[1] + 34)}M${f1(r0[0] + 26)} 1384Q${f1((r0[0] + r1[0]) / 2 + bow + 26)} ${f1((r0[1] + r1[1]) / 2)} ${f1(r1[0] + 30)} ${f1(r1[1] + 34)}`, p.soft, 9)
    // شقوق عند التقاء القائمة بالعتبة
    + P(`M${f1(l1[0] + 4)} ${f1(l1[1] - 6)}l-16 -22 18 -14 -10 -26M${f1(r1[0] - 6)} ${f1(r1[1] - 4)}l18 -20 -16 -16 12 -26M${f1(cx + 40)} ${f1(up - 4)}l-14 -24 16 -14 -8 -20`, K, 6)
    // قلب خشب على العتبة
    + G(f1(cx - 60), f1(up - 23), D('M0 16C-30 -4 -20 -26 0 -11C20 -26 30 -4 0 16Z', ROSE, `stroke="${K}" stroke-width="7" stroke-linejoin="round"`))
    // على السطح: كوب فرشاتين يرتجف وبطّة
    + G(f1(tx(.2)), f1(top(.2) + 2), cup(c), 1, 5 * wob + 8 * hit)
    + G(f1(tx(.72)), f1(top(.72) + 2 - fly), duck(c, t, {eyes: t > tW ? 'wide' : 'open', flap: frozen ? 1 : hit}), .88, dr)
    + (fly > 24 ? G(f1(tx(.72)), f1(top(.72) - fly + 14), P('M-40 0v12M-4 4v14M32 0v12', K, 7), 1, 0, cl((fly - 24) / 12)) : '')
    // الشرطي
    + G(146, 1400, cop(c, t, {tin: true, blow, eyes: 'wide', brow: t < tW - .1 ? .2 : 1, look: [.9, t < tW ? -.2 + .4 * sin(t, .9) : .1], lean, key: go * t * .8, L: {x: 58, y: -276, q: 46, r: 40, s: .6}, R: t < tW - .1 ? {x: 104, y: -150, q: 12, r: 168} : {x: lerp(104, 112, e(t, tW - .1, .22)), y: lerp(-150, -322, e(t, tW - .1, .22)), q: 46, r: lerp(120, 6, e(t, tW - .1, .22)), hand: 'open', s: .9}}), .84)
    + blast(K, p.pop, 146, 1010, cl((t - tW + .02) / .55), [-124, -104, -84], 114) + blast(K, p.pop, 146, 1010, cl((t - tW - .42) / .5), [-124, -104, -84], 114); };

/* ═══ ١ · القميص فوق القبّوط ═══ أفندي مزهوّ بعصاه، والأزرار وحدها تعرف الحقيقة. زرّ يسبح بالچاي وزرّ يطير، والأول والأخير صامدان. */
const shirtovercoat: Sc = (c) => { const {t, p} = c, K = p.ink, tS = c.at('القميص', 1.1), tF = c.at('فوق', 1.54), tQ = c.at('القبوط', 1.84), tH = c.at('حتى', 2.76), tB = c.at('بشرتك', 3.38), tI = c.at('إلها', 3.94), tT = c.at('ترتيب', 4.29);
  const X = 546, Z = .78, FY = 1400 - 800 * Z, puff = e(t, tS - .16, .36) * (1 + .1 * sin(t, .42)) * (t > tT + .1 ? .6 : 1), sway = 1.1 * sin(t, .36), o1 = cl(b(t, tF, .3), 0, 1.12), o2 = cl(b(t, tQ, .3), 0, 1.12), by = (i: number): Pt => [X, FY + BY[i] * Z];
  // الزرّ الثاني يسبح بالچاي
  const u = cl((t - tF) / .66), [mx, my] = by(1), GX = 262, GY = 1300, fx = lerp(mx, GX, u), fy = lerp(my, GY - 14, u) - 330 * Math.sin(u * Math.PI) * (1 - .25 * u), sunk = t - tF - .66, swim = sunk > 0;
  // الزرّ الثالث يطير نحونا من فوق كتفه ثم يخرج من فوق
  const v = cl((t - tQ) / .85), [lx, ly] = by(2), qx = lerp(lx, 354, Math.min(1, v * 1.5) ** .8), qy = lerp(ly, 420, v ** 1.25), big = .82 + 1.25 * Math.sin(Math.min(1, v * 1.25) * Math.PI * .5);
  const pour = 1 - cl((t - tF - .62) / .12), spill = e(t, .5, 1.6), us = e(t, tH, .3), hand = b(t, tB, .34), sheEyes: Eyes = t < tH ? 'wide' : t > tB + .1 && t < tT ? 'joy' : 'open';
  // بيّاع الچاي: بنطلون ونعل، وعينه على الأفندي لا على الستكان
  const tea = G(168, 910, two((s) => ink(K, [[`M${s * 3} 460H${s * 136}L${s * 118} 680H${s * 20}Z`, '#5A4632']], 14) + ink(K, [[`M${s * 12} 693V678Q${s * 16} 654 ${s * 54} 654Q${s * 92} 656 ${s * 112} 676Q${s * 130} 682 ${s * 130} 693Z`, HAIR]], 12)) + teaBody(c, 492) + teaTowel(c) + G(0, 0, teaHead(c, t, {look: swim ? [.35, 1] : [1, .05], brow: swim ? .3 : 1, mouth: swim && sunk > .25 ? 'smile' : 'oh', eyes: swim && sunk > .9 ? 'joy' : 'wide'}), 1, swim ? 3 : 5), .7);
  const potR = lerp(26, 0, 1 - pour), potArm = G(168, 910, sleeve(K, [[-138, 262], [-134, 392], [-116, lerp(352, 366, 1 - pour)]], 70, CREAM) + wrist(K, [-116, lerp(352, 366, 1 - pour)], 24, 'fist', 1, TAN, '', .95), .7);
  const she = G(930, 910, two((s) => ink(K, [[`M${s * 14} 693V676Q${s * 20} 654 ${s * 58} 654Q${s * 98} 658 ${s * 104} 693Z`, HAIR]], 12)) + sheBody(c, 664, 158) + D('M-60 134Q0 190 60 134L72 190Q0 238 -72 190Z', CREAM, `stroke="${K}" stroke-width="14" stroke-linejoin="round"`) + ink(K, [['M34 178L-2 198L14 330L62 320Z', CREAM]], 14) + P('M14 300l44 -9', ROSE, 9)
    + G(26, 474, P('M-44 0C-44 -66 44 -66 44 0', K, 27) + P('M-44 0C-44 -66 44 -66 44 0', GOLD, 13) + ink(K, [['M-78 -6Q0 -18 78 -6L92 104Q0 122 -92 104Z', TEAL]], 15) + P('M-72 34Q0 24 76 34', p.pop, 5) + C(0, 28, 17, K) + C(0, 28, 10, GOLD))
    + sleeve(K, [[122, 262], [126, 372], [52, 432]], 74, ROSE) + wrist(K, [52, 432], 236, 'fist', -1, SKIN, plain(K, 74, CREAM), .84)
    + G(0, 0, sheHead(c, t, {eyes: sheEyes, look: t < tH ? [-1, .45] : [0, 0], mouth: t < tH ? 'oh' : t > tB ? 'grin' : 'smile', brow: t < tH ? 1 : .2}), 1, lerp(-5, -4 * hand, us))
    + (() => { const E = mid([-128, 376], [-172, 358], hand), W = mid([-24, 432], [-116, 176], hand); return sleeve(K, [[-122, 262], E, W], 74, ROSE) + wrist(K, W, lerp(118, 22, hand), hand > .5 ? 'flat' : 'fist', 1, SKIN, plain(K, 74, CREAM), .88); })(), .7);
  // يبرم شاربه بفخر، ثم تتجمّد يده لمّا ينتبه للفتحة
  const down = e(t, tT + .08, .26), spin = t * 5.2, E1: Pt = [288 + 4 * puff, 214 - 10 * puff], W1: Pt = [lerp(162 + 5 * Math.cos(spin), 190, down), lerp(112 + 5 * Math.sin(spin), 168, down)], E2: Pt = [-250, 376], W2: Pt = [-256, 460], cane = P('M-258 500L-270 788', K, 27) + P('M-258 500L-270 782', BARK, 13) + ink(K, [[box4(-284, 772, 26, 20), GOLD]], 9);
  const man = effLegs(c) + cane + coatLimb(c, [[-164, 262], E2, W2]) + effChoke(c, o1, o2, puff) + effRuff(c) + BY.map((y, i) => (i === 1 && o1 > 0) || (i === 2 && o2 > 0) ? '' : strain(K, y)).join('')
    + G(0, 0, effHead(c, t, t > tT + .12 ? {eyes: 'wide', look: [0, 1], brow: 1, mouth: 'oh'} : {eyes: 'calm', brow: .5 + .3 * puff, mouth: 'smile'}), 1, -3) + effCollar(c)
    + BY.map((y, i) => (i === 1 && o1 > 0) || (i === 2 && o2 > 0) ? '' : G(0, y, btn(c, t, i === 0 && t > tT + .12 ? 'peek' : 'grit', 1, i * 2.1), .9)).join('')
    + coatLimb(c, [[164, 262], E1, W1], 'fist', -1, 4 * Math.sin(spin) * (1 - down)) + tee(c, [-170, 252], E2) + tee(c, [170, 254], E1);
  const flow = `M269 1178C280 1192 ${GX + 4} 1220 ${GX} ${GY - 8}`, stream = pour > 0 ? P(flow, K, 19 * pour) + P(flow, TEA, 9 * pour) : '';
  return street(c) + tea + she + G(X, 1400, G(0, -800, man), Z, f1(sway))
    // بخار النفس بالبرد
    + [0, .5].map((h) => { const q = (t * .62 + h) % 1; return puffy(X - 96 - 70 * q, FY + 62 - 26 * q, q); }).join('')
    // الچاي نسي نفسه
    + O(GX, 1396, 60 + 84 * spill, 9, TEA) + G(GX, 1396, istikan(c, 1, spill)) + stream + G(GX - 116, 1206, teapot(c), .86, potR) + potArm
    + (u > 0 && u < 1 ? M(fx, fy, btn(c, t, 'scream', .5), .84, .84, -520 * u) : '')
    + (swim ? cut(box4(GX - 60, GY - 120, 120, 108), G(GX, GY - 20 + 26 * hop(t, tF + .66, .5) + 3 * sin(t, .9), btn(c, t, sunk > .5 ? 'glad' : 'scream', 0), .72, 6 * sin(t, .6))) + (sunk < .42 ? [-2, -1, 1, 2].map((s) => { const q = cl(sunk / .42); return C(f1(GX + s * 30 * q), f1(GY - 20 - 84 * Math.sin(q * Math.PI) * (1 - Math.abs(s) * .16)), f1(12 * (1 - q * .4)), TEA, `stroke="${K}" stroke-width="6"`); }).join('') : '') : '')
    + (v > 0 && v < 1 ? M(qx, qy, btn(c, t, 'scream', .6), big, big, -300 * v) : '')
    // ثلاثة أدوار ببالها
    + (t > tI - .1 ? (() => { const k = b(t, tI - .1, .34); return G(812, 670, ink(K, [[`M-124 34C-164 24 -160 -34 -112 -34C-100 -72 -40 -74 -20 -52C4 -82 64 -76 76 -46C126 -58 160 -6 124 26C118 56 60 58 40 44C10 62 -40 62 -58 44C-80 60 -116 56 -124 34Z`, WH]], 13), 1.14 * k) + C(878, 748, 12 * k, WH, `stroke="${K}" stroke-width="7"`); })() + [1, 2, 3].map((n) => disc(c, 812 + (2 - n) * 90, 667, n, 35, b(t, tI + .06 + (n - 1) * (tT - tI) * .5, .26))).join('') : ''); };

/* ═══ ٢ · رقم واحد، تفضّلي ═══ وجه مغسول بالمرآة، والعبوة الأولى تتقدّم إلى شبّاكها. ثم ريشة تحطّ على شعرها، وقطرات حول العبوة، ومنديل يطلع أبيض: كل واحدة على كلمتها. */
const ticketone: Sc = (c) => { const {t, p} = c, K = p.ink, tY = c.at('شي', .62), tW = c.at('وجه', 1.1), tN = c.at('نظيف', 1.42), tA = c.at('وعليه', 2.06), tM = c.at('ميدي', 2.54), tK = c.at('خفيف', 3.78), tR = c.at('ويرطب', 4.58), tL = c.at('وما', 5.64), tT = c.at('ملمس', 6.3), tD = c.at('دهني', 6.78);
  const X = 692, go = e(t, tA - .02, .92), px = lerp(1200, X, go), bare = e(t, tW - .04, .4), dry = 1 - cl((t - tW + .1) / .1), D1: Desk = {x: X, w: 346, n: c.N(1), k: cl((t - .5) / .3), roll: b(t, tA - .12, .46), col: TEAL, lit: hop(t, tY - .1, .5) + hop(t, tM, .6)};
  // المرآة
  const mx = 226, my = 960, rx = 164, ry = 214, fall = io(t, tK - .2, .74), gone = io(t, tL - .34, .5), dab = b(t, tL + .02, .34), show = io(t, tT - .04, .4), rub = dab * (1 - show) * Math.sin((t - tL) * 15);
  const eyes: Eyes = t < tW ? 'calm' : t < tN ? 'open' : t < tA ? 'joy' : t > tR + .1 && t < tL - .3 ? 'joy' : t > tL && t < tT ? 'calm' : t > tD ? 'joy' : 'open', look: Pt = t < tK - .14 ? [cl((t - tA) / .3), 0] : t < tR ? [-.2, -1] : t < tL ? [-.6, -.8] : [0, 0];
  const flake = G(f1(lerp(120, -26, fall) + 62 * Math.sin(fall * 8.4) * (1 - fall) - 150 * gone), f1(lerp(-352, -190, fall) - 170 * gone), feather(c), 1.12, f1(lerp(-50, -14, fall) + 30 * Math.sin(fall * 8.4) * (1 - fall) - 50 * gone));
  const face = G(0, 30, G(0, 0, sheBody(c, 420) + sheHead(c, t, {eyes, look, mouth: t < tW ? 'smile' : t > tN && t < tA + .5 ? 'grin' : t > tK && t < tR ? 'oh' : t > tD || (t > tR && t < tL) ? 'grin' : 'smile', brow: t > tK && t < tR ? 1 : .2}), 1, 2.4 * dry * Math.sin(t * 13) + (t > tT ? 4 * show : 0))
      + (t > tK - .2 && gone < 1 ? flake : '')
      // منشفة التنشيف تنزل عن الوجه
      + (t < tN + 1.2 ? (() => { const y = lerp(28, 330, bare) + 60 * cl((t - tN - .5) / .5), sx = 15 * dry * Math.sin(t * 13), d = `M${-122 + sx} ${y - 24}Q0 ${y + 4} ${122 + sx} ${y - 24}L${134 + sx} ${y + 168}Q0 ${y + 196} ${-134 + sx} ${y + 168}Z`; return ink(K, [[d, CREAM]], 14) + cut(d, P(`M-200 ${y + 116}Q0 ${y + 146} 200 ${y + 116}M-200 ${y + 142}Q0 ${y + 172} 200 ${y + 142}`, ROSE, 11)) + two((s) => M(s * 118 + sx, y + 16, palm(K, 'fist', SKIN), -s * .92, .92, s * 14)); })() : '')
      // المنديل: يلمس الخدّ ثم ينعرض علينا أبيض كما كان
      + (dab > 0 ? limb(K, -160, 420, {x: lerp(lerp(-200, -106, dab), -112, show) + 7 * rub, y: lerp(lerp(440, 158, dab), 214, show), q: 22, r: lerp(14, -4, show), hand: 'fist', s: 1, cuff: CREAM, held: G(lerp(18, 6, show), lerp(-84, -96, show), ink(K, [['M-54 -56L56 -62L62 50L-48 56Z', WH]], 13) + P('M-52 -2L60 -7M3 -58L8 52', K, 4, 'opacity=".25"'), lerp(.92, 1.14, show), lerp(10, -3, show))}, 78, ROSE, SKIN) : '')
      + [[-166, 62, 0], [-44, 60, .14]].map(([x, y, d]) => { const k = b(t, tD - .04 + d, .3); return k <= 0 ? '' : M(x, y, ink(K, [[spark(4, 30, 11), p.pop]], 10), k, k, 12 * sin(t, .5, d * 9)); }).join(''), .8);
  // المرآة أول المشهد كبيرة بالنصّ، ثم تفسح مكانها للعبوة
  const aside = io(t, tA - .2, .62), mirror = O(mx, my, rx + 42, ry + 42, K) + O(mx, my, rx + 34, ry + 34, p.deep) + O(mx, my, rx + 21, ry + 21, 'none', `stroke="${GOLD}" stroke-width="6"`) + O(mx, my, rx + 8, ry + 8, K) + cut(oval(mx, my, rx, ry), R(mx - rx, my - ry, 2 * rx, 2 * ry, 0, p.light) + P(`M${mx - 176} ${my - 60}L${mx - 40} ${my - 230}M${mx - 184} ${my - 10}L${mx + 6} ${my - 240}`, WH, 13, 'opacity=".6"') + G(mx, my, face)) + G(mx, my - ry - 38, ink(K, [['M-52 12C-70 -22 -24 -30 0 -8C24 -30 70 -22 52 12Z', GOLD]], 13));
  // قطرات ترطيب تتزحلق على الستارة حول العبوة
  const dew = [[554, 850, .98, 0], [832, 936, .84, .13], [552, 1096, .82, .26], [832, 1196, .98, .39]].map(([x, y, q, d]) => { const k = b(t, tR - .06 + d, .3) * (1 - cl((t - tL - .02 - d * .5) / .22)); return drip(c, x, y + 26 * cl((t - tR - d) / 1.2), q * k, '#BFE3EE'); }).join('');
  return wall(c.bg) + G(952, 762, hung(c, 108, 296, CREAM, ROSE, 3 * sin(t, .3)), .94) + G(954, 1398, basin(c, t), .84) + blind(c, D1) + counter(c, D1) + G(f1(lerp(486, 268, aside)), f1(lerp(1084, 934, aside)), G(-mx, -my, mirror), lerp(1.2, 1.11, aside)) + G(236, 1400, folded(c, 300, [[WH, TEAL], [ROSE, CREAM]]))
    + dew + c.pic(HA, px, 1400, 610); };

/* ═══ ٣ · رقم اثنين، دورك ═══ برتقالة وحبّة دوّار شمس يوصّلان ولدهما إلى الشبّاك، وصورة للذكرى، ثم كفّان على الخدّين وبعدها تحت العينين. */
const tickettwo: Sc = (c) => { const {t, p} = c, K = p.ink, tS = c.at('سيروم', 1.35), tC = c.at('فيتامين', 2.53), tE = c.at('وفيتامين', 3.46), tI = c.at('إي', 4.18), tF = c.at('للوجه', 4.66), tU = c.at('ولتحت', 5.43), tN = c.at('العين', 5.89);
  // البرتقالة تدفع العبوة من حافّتها، ثم تقف بمسافة عنها
  const X = 540, px = lerp(1190, X, e(t, .42, tS - .36)), ox = Math.max(846, px + 300), there = ox <= 847, D2: Desk = {x: X, w: 372, a: c.N(1), n: c.N(2), k: cl((t - .42) / .34), roll: b(t, .28, .5), col: p.vivid, lit: hop(t, .62, .4) + hop(t, tS, .5)};
  const cs = tC + .56, hoC = 34 * hop(t, tC, .42) + 20 * hop(t, tC + .4, .3), hoE = 34 * hop(t, tE, .42) + 20 * hop(t, tE + .4, .3), hoA = 16 * Math.abs(Math.sin(t * 9)) * (1 - cl((t - tS) / .2)), bc = 1 + .42 * hop(t, cs, .5), be = 1 + .42 * hop(t, tI, .5);
  const face = e(t, tF - .04, .3), under = io(t, tU - .04, .34), glad = b(t, tN + .1, .3), shot = tS + .62, cam = b(t, tS + .22, .3) * (1 - e(t, tC - .14, .24)), flash = cl((t - shot) / .4), push = 1 - e(t, tS - .1, .26);
  // «للوجه»: كفّان على الخدّين. «ولتحت العين»: أطراف الأصابع تطبطب تحت العينين
  const REST = (s: number, w: number): Arm => ({x: s * w, y: -110, q: s * -15, r: s < 0 ? 200 : 160, flip: s < 0 ? 1 : -1}), pat = 5 * Math.sin(t * 13);
  const care = (s: number, from: Arm, g: number): Arm => pose(pose(from, {x: s * (g + 62 + pat * (1 - under)), y: -134, q: s * -40, r: s * -15, hand: 'flat', flip: s, s: .64}, face), {x: s * (g + 50), y: -131 - pat, q: s * -46, r: s * -56, hand: 'flat', flip: s, s: .58}, under);
  const joyF = (t > tF && t < tU - .04) || t > tN - .02;
  const or: Kin = {step: there ? 0 : 1, wave: t < tS + .2 ? 1 : .35 + hop(t, tC, .8), badge: bc, look: [-1, -.35], eyes: joyF || (t > cs - .5 && t < cs + .6) ? 'joy' : t > tU ? 'calm' : 'open', mouth: t > tS && t < tU ? 'grin' : 'smile', glad, L: face > 0 ? care(-1, REST(-1, 128), 38) : pose(REST(-1, 128), {x: -158, y: -170, q: 6, r: -84, hand: 'open', flip: -1}, push), R: care(1, REST(1, 126), 38)};
  const wave1: Arm = {x: 146, y: -236 + 12 * Math.sin(t * 15), q: 26, r: 18 + 16 * Math.sin(t * 15), hand: 'open', flip: -1};
  const sd: Kin = {look: [1, -.35], badge: be, eyes: joyF || (t > tE && t < tI + .4) ? 'joy' : t > tU ? 'calm' : 'open', mouth: (t > tS && t < tC) || (t > tE && t < tU) ? 'grin' : 'smile', glad, L: face > 0 ? care(-1, REST(-1, 116), 32) : pose(REST(-1, 116), {x: -84, y: -150, q: 22, r: -20}, cam),
    R: t < tS + .2 ? pose(wave1, REST(1, 116), (t - tS + .04) / .22) : cam > 0 ? pose(REST(1, 116), {x: 84, y: -150, q: -22, r: 20, flip: -1}, cam) : care(1, REST(1, 116), 32)};
  return wall(c.bg) + bunting(c, X - 186, 640, 20, 716, 46, 4, t) + bunting(c, X + 186, 640, 1060, 716, 46, 4, t, 2) + blind(c, D2) + counter(c, D2)
    + (ox < 1300 ? G(f1(ox), f1(1400 - (there ? hoC : hoA)), orange(c, t, or), 1.02, there ? 0 : -5) : '') + c.pic(SE, px, 1400, 610)
    + G(204, f1(1400 - hoE - (t < tS ? hoA : 0)), seed(c, t, sd) + (cam > 0 ? G(0, f1(lerp(-96, -196, cam)), camera(c), .9 * cam) : ''), 1.12)
    + (flash > 0 && flash < 1 ? G(252, 1132, ink(K, [[spark(12, 74, 34), WH]], 13), Math.sin(Math.min(1, flash * 1.5) * Math.PI) * .9 + .02, 20 * flash) : ''); };

/* ═══ ٤ · هسه البسي القبّوط ═══ هيدرا يوصل آخر الدور، وأفندي المشهد الأول يعكس لبسه: القميص تحت والقبّوط فوق، والأزرار أخيراً بمكانها. */
const ticketthree: Sc = (c) => { const {t, p} = c, tY = c.at('شي', .37), tH = c.at('هيدرا', 1.28), tK = c.at('كريم', 2.16), tR = c.at('ترطيب', 2.48), tF = c.at('للوجه', 2.96), tN = c.at('والرقبة', 3.48);
  const X = 706, px = lerp(1240, X, e(t, tY, tH - tY - .08)), D3: Desk = {x: X, w: 432, top: 602, a: c.N(2), n: c.N(3), k: cl((t - .4) / .34), roll: b(t, .28, .5), col: ROSE, lit: hop(t, .62, .4) + hop(t, tH, .5)};
  const shut = io(t, tK - .42, .44), face = e(t, tF - .04, .3) * (1 - e(t, tN - .06, .22)), up = b(t, tN - .02, .34), free = e(t, tR + .1, .32), sigh = cl((t - tR + .02) / .52), breath = hop(t, tK - .5, .55) - .6 * hop(t, tR, .7) + .1 * sin(t, .4), Z = .76, FY = 1400 - 800 * Z, mx = 254;
  // الذراعان: تمسكان حافّتي القبّوط، ثم تزرّرانه نزولاً، ثم ترتاحان. وبعدها كفّ على الخدّ، ثم كفّان ترفعان الياقة
  const run = io(t, tK, .46), leg = (s: number): Pt[] => { const on = s > 0 ? face : 0, step = (o: Pt, z: Pt, r: Pt, h: Pt, u: Pt) => mid(mid(mid(mid(o, z, shut), r, free), h, on), u, Math.min(1, up)); const E = step([224, 392], [224, 400], [228, 378], [240, 388], [234, 396]), W = step([152, 446], [82, lerp(452, 580, run)], [214, 470], [142, 172], [140, 296]); return [[s * 172, 264], [s * E[0], E[1]], [s * W[0], W[1]]]; };
  const man = effLegs(c) + effShirt(c) + effCoat(c, shut, breath) + [396, 488, 580].map((y, i) => { const k = b(t, tK + .06 + i * .15, .28); return k > 0 ? G(0, y, btn(c, t, 'glad', 0), .9 * k) : ''; }).join('');
  const head = effHead(c, t, {eyes: t < tH - .2 ? 'open' : t < tK - .42 ? 'wide' : t > tR && t < tN + .1 ? 'joy' : t > tN + .1 ? 'calm' : 'open', look: t < tK - .42 ? [.75, .1] : [.2, .7], brow: t < tK - .42 ? .8 : .3, mouth: t > tR && t < tR + .5 ? 'oh' : t > tF ? 'grin' : 'smile', cheek: .3 + .25 * face});
  return wall(c.bg) + G(976, 806, hanger(c, 13 * jolt(t, .1, .8, 1.1)), .7) + blind(c, D3) + counter(c, D3)
    + G(mx, FY - 3 * breath, man + (up > 0 ? effBack(c, up) : '') + G(0, 0, head, 1, t < tK - .42 ? 4 : 0) + (up < .7 ? effCollar(c) : '') + (up > 0 ? effUp(c, up) : '') + two((s) => coatLimb(c, leg(s), s > 0 && face > .5 ? 'flat' : 'fist', -s, 0, 92)), Z)
    // زفير راحة
    + puffy(mx + 88 + 80 * sigh, FY + 70 - 10 * sigh, sigh, 1.05)
    + G(986, 1398, istikan(c, 1), .86) + G(986, 1290, steam(c, t), .9) + c.pic(HY, px, 1400, 640); };

/* ═══ ٥ · خلصت العركة ═══ ثلاث ستائر وثلاث عبوات كل واحدة تحت رقمها تردّ «حاضر» عند اسمها، والشرطي ما بقى عنده شغل فنام. */
const threeinline: Sc = (c) => { const {t, p} = c, K = p.ink, tE = c.at('سهل', 1.04), tA = c.at('إتش', 1.73), tM = c.at('سيروم', 2.72), tY = c.at('هيدرا', 3.77), H = 545, Y = 1400;
  const k = 1 - io(t, .45, tE - .4), on = (a: number) => cl((t - a) / .12), up = (a: number) => 13 * hop(t, a, .34), L: Bay[] = [{x: 915, w: 216, n: 1, lit: on(tA), col: TEAL}, {x: 697, w: 220, n: 2, lit: on(tM), col: p.vivid}, {x: 422, w: 330, n: 3, lit: on(tY), col: ROSE}];
  const nod = e(t, tE - .14, .5), br = Math.sin(t * 2.5), q = nod * cl((t - tE - .2) / .5);
  const zed = G(134, 1400, chair(c) + G(0, 26, cop(c, t, {base: false, legs: false, lap: nod > .5, eyes: t < .95 ? 'open' : 'calm', look: [1, -.1], cap: [lerp(0, 10, nod), lerp(0, 9, nod)], capR: 9 * nod, lean: lerp(0, 11, nod) + 1.4 * br * nod, key: .05 * Math.sin(t * 1.2), L: {x: lerp(-84, -22, nod), y: lerp(-172, -150, nod), q: lerp(-14, 44, nod), r: lerp(186, 96, nod)}, R: {x: lerp(84, 26, nod), y: lerp(-172, -146, nod), q: lerp(14, -44, nod), r: lerp(174, 264, nod)}}))
      + two((s) => cord(K, `M${s * 30} -118Q${s * 46} -112 ${s * 46} -84V-24`, 40, HAIR, 12) + P(`M${s * 58} -84V-30`, ROSE, 5) + ink(K, [[`M${s * 48 - 28} 0V-16Q${s * 48 - 26} -34 ${s * 48} -34Q${s * 48 + 26} -34 ${s * 48 + 30} -16V0Z`, K]], 6))
      + (q > 0 ? [0, .5].map((h) => { const u = (t * .4 + h) % 1; return puffy(96 + 44 * u, -300 - 58 * u, u * q, .8); }).join('') : ''), .82);
  return wall(c.bg) + triple(c, L, 700, 134) + zed
    // الصفّارة معلّقة: خلص الدوام
    + P(`M134 746C96 800 104 832 122 846M134 746C172 800 160 830 134 846`, K, 13) + P(`M134 746C96 800 104 832 122 846M134 746C172 800 160 830 134 846`, ROSE, 5) + C(134, 744, 13, K) + C(134, 744, 7, GOLD) + G(100, 862, whistle(K), 1.45, 5 * sin(t, .5)) + G(697, 697, duck(c, t, {eyes: t < tE ? 'open' : 'calm'}), .7, 1.2 * br * nod)
    + c.pic(HY, lerp(422, 436, k), Y - up(tY), H, {rot: 2 * k}) + c.pic(HA, lerp(915, 846, k), Y - up(tA), H, {rot: 3.2 * k}) + c.pic(SE, lerp(697, 688, k), Y - up(tM), H, {rot: -1.6 * k}); };

/* ═══ ٦ · كل واحد عرف مكانه ═══ الخزانة نفسها ولكل عبوة طاقها، وهي تردّ درفتها مبتسمة، والشرطي لعبة على سطحها بين البطّة والكوب يأخذ التحية. */
const shelfposter: Sc = (c) => { const {t, p} = c, K = p.ink, tI = c.at('آي', 1.14), S = 1285, TOP = 734;
  const X0 = 312, X1 = 984, L: Room[] = [{a: 794, b: 960, col: TEAL}, {a: 610, b: 776, col: p.vivid}, {a: 336, b: 592, col: ROSE}], F = S - 28, H = 440, Q = [877, 693, 464];
  const shut = io(t, .58, .8), xe = X0 - lerp(160, 96, shut), joy = t > tI, kn = cl((t - 1.3) / .34), sal = e(t, .9, .3);
  // الدرفة: مفصلها على حافّة الخزانة وطرفها أقرب إلينا
  const u = (k: number) => f1(lerp(X0 - 6, xe, k)), leaf = `M${X0 - 6} ${TOP + 34}L${f1(xe)} ${TOP + 14}V1266L${X0 - 6} 1250Z`, pan = (y0: number, y1: number, q: number) => `M${u(.2)} ${y0}L${u(.8)} ${f1(y0 - 11)}V${f1(y1 + q)}L${u(.2)} ${y1}Z`;
  const hx = lerp(152, 164, shut), hy = 812, Z = .72, body = G(f1(hx), hy, two((s) => ink(K, [[`M${s * 10} 650V634Q${s * 16} 614 ${s * 50} 614Q${s * 86} 618 ${s * 92} 650Z`, HAIR]], 12)) + sheBody(c, 624, 112), Z), head = G(f1(hx), hy, sheHead(c, t, {eyes: joy ? 'joy' : 'open', look: [joy ? 0 : .9, .2], mouth: joy ? 'grin' : 'smile', brow: .3}), Z, lerp(2, 7, shut));
  // كفّ من ورا الدرفة، وكفّ تعبر قدّامها إلى الحافّة نفسها
  const ex = (xe - hx) / Z, hands = M(f1(xe + 5), 958, palm(K, 'fist', SKIN), -.62, .62, 84) + G(f1(hx), hy, limb(K, -84, 306, {x: f1(ex - 22), y: 306, q: -40, r: 82, hand: 'fist', flip: -1, s: .9, cuff: CREAM}, 70, ROSE, SKIN), Z);
  return wall(c.bg) + dresser(c, X0, X1, TOP, S, F, L) + body
    + ink(K, [[leaf, p.light]], 15) + [[812, 962, 5], [1006, 1206, 9]].map(([a, z, q]) => D(pan(a, z, q), p.soft, `stroke="${K}" stroke-width="8" stroke-linejoin="round"`)).join('')
    + Q.map((x, i) => shade(x, F, [150, 150, 190][i], K, .5)).join('') + c.pic(HY, Q[2], F, H) + c.pic(SE, Q[1], F, H) + c.pic(HA, Q[0], F, H)
    + G(478, TOP - 17, duck(c, t, {}), .62) + G(886, TOP - 17, cup(c), .5) + hands + head
    + blast(K, p.pop, X0 - 40, TOP, kn, [-130, -95, -60], 16, 26)
    + G(684, TOP - 16, cop(c, t, {eyes: joy ? 'joy' : 'open', look: [-.6, .3], key: t * .3, R: {x: lerp(96, 84, sal), y: lerp(-150, -404, sal), q: lerp(14, 70, sal), r: lerp(174, -58, sal), hand: sal > .5 ? 'flat' : 'fist', s: .68, flip: sal > .5 ? 1 : -1}}), .255); };

export const SERUMFIRST: Record<string, Sc> = {shelffight, shirtovercoat, ticketone, tickettwo, ticketthree, threeinline, shelfposter};
