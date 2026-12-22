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

/* ── القميص فوق القبّوط ── المرساة مركز وجه الأفندي، والجذع حتى h. pops مقدار انفكاك كل زرّ من ٠ إلى ١، وpuff نفَسه. */
export const BY = [264, 392, 520];
/** كُمّ القبّوط من تحت كُمّ القميص: كاروهات ثم صوف ثم الكفّ. */
const coatEnd = (c: Ctx, a: Arm) => { const K = c.p.ink; return M(a.x, a.y, M(0, -34, palm(K, a.hand || 'fist', NECK), a.flip || 1, 1) + ink(K, [[rr(-58, 2, 116, 50, 14), TEAL]], 13) + P('M-28 4v44M22 4v44', c.p.pop, 4, 'opacity=".75"') + ink(K, [[rr(-65, -30, 130, 42, 20), CREAM]], 13) + P('M-46 -10q9 9 18 0M-8 -10q9 9 18 0M28 -10q9 9 18 0', K, 4, 'opacity=".28"'), 1, 1, a.r || 0); };
export const effChoke = (c: Ctx, t: number, {pops = [0, 0, 0], puff = 0, h = 700, L = {x: -290, y: 452, q: 26, r: 194} as Arm, R: Q = {x: 290, y: 452, q: -26, r: 166, flip: -1} as Arm} = {}) => { const K = c.p.ink, w = 226 + 8 * puff, H = [0, ...pops.map((o) => 92 * o), 50 + 46 * pops[2]], Y = [190, ...BY, 624], base = [20, 92 + 16 * puff, 100 + 16 * puff, 64], near = [pops[0], Math.max(pops[0], pops[1]), Math.max(pops[1], pops[2]), pops[2]];
  const side = (s: number, down: boolean) => { const I = [0, 1, 2, 3]; return (down ? I : I.reverse()).map((i) => { const z = down ? i + 1 : i; return `Q${f1(s * lerp(base[i], Math.max(H[i], H[i + 1]), near[i]))} ${f1((Y[i] + Y[i + 1]) / 2)} ${f1(s * H[z])} ${Y[z]}`; }).join(''); };
  const gap = `M0 ${Y[0]}${side(1, true)}L${f1(-H[4])} ${Y[4]}${side(-1, false)}Z`;
  const skirt = `M${-w + 4} 550L${-w - 40} ${h}H${w + 40}L${w - 4} 550Z`, shirt = `M-70 168C-150 172 ${-w + 14} 200 ${-w} 292C${-w - 14} 400 ${-w - 12} 510 ${-w + 6} 590C${-w * .6} 634 -76 642 -44 622H44C76 642 ${w * .6} 634 ${w - 6} 590C${w + 12} 510 ${w + 14} 400 ${w} 292C${w - 14} 200 150 172 70 168Z`, fold = (x: number, d: number) => `M${x} ${300 + d}C${f1(x * 1.06)} 390 ${f1(x * 1.05)} 490 ${f1(x * .95)} ${578 + d}`;
  return ink(K, [[skirt, TEAL]], 15) + cut(skirt, plaid(c, -300, 520, 300, h + 20) + D('M-260 556C-120 660 120 660 260 556V620C120 710 -120 710 -260 620Z', K, 'opacity=".3"'))
    + two((s) => { const a = s < 0 ? L : Q; return cord(K, bent(s * 186, 262, a.x, a.y, a.q || 0), 104, WH) + coatEnd(c, a) + P(`M${s * 238} 316q${s * 18} 10 ${s * 38} 2M${s * 250} 362q${s * 16} 8 ${s * 36} -2`, K, 5, 'opacity=".35"'); })
    + ink(K, [[shirt, WH]], 15) + P(two((s) => fold(s * (w - 34), 0) + fold(s * (w - 80), 6)), c.p.soft, 7)
    + BY.map((y, i) => pops[i] > .5 ? '' : two((s) => P(`M${s * 92} ${y - 4}l${s * 32} -17M${s * 96} ${y + 4}l${s * 38} 1M${s * 90} ${y + 13}l${s * 30} 18`, K, 5, 'opacity=".45"'))).join('')
    + D(gap, K, `stroke="${K}" stroke-width="15" stroke-linejoin="round"`) + cut(gap, plaid(c, -180, 170, 180, 660) + D('M-180 170h360v84q-180 -44 -360 0Z', K, 'opacity=".22"')); };
/** ياقة صوف القبّوط محشورة تحت الذقن: خلف الرأس. */
export const effRuff = (c: Ctx) => wool(c.p.ink, [[-104, 70, 30], [-128, 116, 36], [-114, 164, 36], [-66, 180, 34], [104, 70, 30], [128, 116, 36], [114, 164, 36], [66, 180, 34], [-76, 126, 32], [76, 126, 32], [-30, 158, 36], [30, 158, 36]]);
export const effCollar = (c: Ctx) => { const K = c.p.ink; return ink(K, [['M-92 158Q-60 184 0 190Q60 184 92 158L118 206L30 226L0 200L-30 226L-118 206Z', WH]], 13) + G(0, 204, tie(K, .98)); };

/* ── القبّوط فوق القميص ── k من ٠ مفتوح إلى ١ مسكّر. الأزرار نفسها ترتاح تحته. */
export const effShirt = (c: Ctx, h = 700) => { const K = c.p.ink; return ink(K, [[rr(-36, 100, 72, 80, 20), NECK], [`M-64 168C-130 176 -170 204 -176 280V${h}H176V280C170 204 130 176 64 168Z`, WH]], 15) + P(`M0 214V${h}`, K, 6, 'opacity=".5"') + P(`M-92 230V${h}M92 230V${h}`, c.p.soft, 7); };
export const effCoat = (c: Ctx, k: number, h = 700, puff = 0) => { const K = c.p.ink, w = 222 + 8 * puff; return two((s) => { const lo = s * lerp(126, -12, k), mid = s * lerp(96, 4, k), d = `M${s * 58} 150C${s * 140} 160 ${s * (w - 12)} 196 ${s * w} 290C${s * (w + 14)} 400 ${s * (w + 12)} 540 ${s * (w + 34)} ${h}H${f1(lo)}L${f1(mid)} 400Q${s * lerp(116, 60, k)} 290 ${s * 58} 150Z`;
    return ink(K, [[d, TEAL]], 15) + cut(d, plaid(c, -300, 130, 300, h + 20)) + D(`M${f1(lo)} ${h}L${f1(mid)} 400l${s * 26} 0L${f1(lo + s * 26)} ${h}Z`, K, 'opacity=".22"') + wool(K, many2(9, (i) => { const u = i / 8; return [s * lerp(74 + 36 * Math.sin(u * 2.6), Math.abs(mid) + 30, u ** 1.6), 142 + u * 262, 40 - u * 6]; })); }); };
const many2 = <Q,>(n: number, f: (i: number) => Q): Q[] => Array.from({length: n}, (_, i) => f(i));
/** خطّا الكاروهات حول الكُمّ. */
const bands = (c: Ctx, x0: number, y0: number, a: Arm) => { const L = Math.hypot(a.x - x0, a.y - y0) || 1, cx = (x0 + a.x) / 2 - (a.y - y0) / L * (a.q || 0), cy = (y0 + a.y) / 2 + (a.x - x0) / L * (a.q || 0), d = [.3, .58, .84].map((u) => { const v = 1 - u, x = v * v * x0 + 2 * u * v * cx + u * u * a.x, y = v * v * y0 + 2 * u * v * cy + u * u * a.y, dx = 2 * v * (cx - x0) + 2 * u * (a.x - cx), dy = 2 * v * (cy - y0) + 2 * u * (a.y - cy), q = 48 / (Math.hypot(dx, dy) || 1); return `M${f1(x - dy * q)} ${f1(y + dx * q)}L${f1(x + dy * q)} ${f1(y - dx * q)}`; }).join(''); return `<g stroke-linecap="butt">` + D(d, 'none', `stroke="${c.p.ink}" stroke-width="13" opacity=".3"`) + D(d, 'none', `stroke="${c.p.pop}" stroke-width="4" opacity=".75"`) + '</g>'; };
/** كُمّ القبّوط كاملاً: خطّان فاتحان وصوف عند الرسغ. */
export const coatArm = (c: Ctx, s: number, a: Arm) => { const K = c.p.ink, d = bent(s * 192, 262, a.x, a.y, a.q || 0); return cord(K, d, 100, TEAL) + bands(c, s * 192, 262, a) + (a.held ? G(a.x, a.y, a.held) : '') + M(a.x, a.y, M(0, -30, palm(K, a.hand || 'fist', NECK), a.flip || 1, 1) + ink(K, [[rr(-64, -28, 128, 46, 21), CREAM]], 13) + P('M-46 -8q9 9 18 0M-8 -8q9 9 18 0M28 -8q9 9 18 0', K, 4, 'opacity=".28"'), 1, 1, a.r || 0); };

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
type Cop = {L?: Arm; R?: Arm; blow?: number; tin?: boolean; eyes?: Eyes; look?: Pt; brow?: number; key?: number; lean?: number; cap?: Pt; base?: boolean; legs?: boolean; mouth?: 'smile' | 'none'};
/** صفّارة نحاس: فمها عند الصفر وبطنها لليمين. */
const whistle = (k: string) => ink(k, [[rr(-4, -12, 42, 21, 5), GOLD], [oval(46, 4, 21, 21), GOLD]], 11) + C(47, 3, 8, k) + P('M2 -6H30', WH, 5, 'opacity=".7"');
const DOWN = {x: -96, y: -150, q: -14, r: 186} as Arm;
export const cop = (c: Ctx, t: number, {L = DOWN, R: Q = {...DOWN, x: 96, q: 14, r: 174}, blow = 0, tin = false, eyes = 'open', look = [0, 0], brow = 0, key = 0, lean = 0, cap = [0, 0], base = true, legs = true, mouth = 'smile'}: Cop = {}) => { const K = c.p.ink, [lx, ly] = look, kk = Math.cos(key * 6.283), puff = 1 + .13 * blow;
  const arm = (s: number, a: Arm) => cord(K, bent(s * 72, -262, a.x, a.y, a.q || 0), 38, TEAL, 13) + (a.held ? G(a.x, a.y, a.held) : '') + M(a.x, a.y, M(0, -14, palm(K, a.hand || 'fist', WH, ASH), a.flip || (s > 0 ? -1 : 1), 1) + ink(K, [[rr(-30, -10, 60, 26, 10), WH]], 14), a.s || .68, a.s || .68, a.r || 0), front = (a: Arm) => a.y < -230;
  return (base ? ink(K, [[rr(-98, -36, 196, 36, 15), ROSE], [oval(0, -38, 98, 18), ROSE]], 13) + O(0, -39, 98, 18, WH, 'opacity=".22"') + P('M-84 -14H84', GOLD, 6) : '')
    + M(0, -34, (legs ? two((s) => ink(K, [[rr(s * 25 - 22, -132, 44, 118, 8), HAIR]], 12) + P(`M${s * 39} -124V-26`, ROSE, 6) + ink(K, [[`M${s * 25 - 28} -6V-22Q${s * 25 - 26} -36 ${s * 25} -36Q${s * 25 + 26} -36 ${s * 25 + 28} -22V-6Z`, K]], 6) + P(`M${s * 25 - 14} -26q8 -5 14 -4`, WH, 4, 'opacity=".5"')) : '')
      + M(-84, -206, P('M0 0H40', K, 20) + P('M0 0H40', GOLD, 9) + M(-6, 0, ink(K, [['M0 0C-10 -20 -38 -58 -60 -40C-76 -24 -50 -2 0 0Z', GOLD], ['M0 0C-10 20 -38 58 -60 40C-76 24 -50 2 0 0Z', GOLD]], 12) + two((s) => C(-42, s * 27, 8, K)), 1, Math.abs(kk) < .2 ? .2 : kk))
      + (front(L) ? '' : arm(-1, L)) + (front(Q) ? '' : arm(1, Q))
      + ink(K, [['M-34 -304C-74 -300 -90 -274 -88 -240L-76 -112H76L88 -240C90 -274 74 -300 34 -304Z', TEAL]], 13) + P('M-58 -290L54 -128', K, 27) + P('M-58 -290L54 -128', WH, 15) + ink(K, [[rr(-80, -154, 160, 26, 5), WH]], 11) + ink(K, [[rr(-17, -159, 34, 36, 6), GOLD]], 9) + C(0, -141, 5, K) + C(26, -250, 8, GOLD, `stroke="${K}" stroke-width="4"`) + C(30, -214, 8, GOLD, `stroke="${K}" stroke-width="4"`)
      + two((s) => ink(K, [[rr(s * 70 - 25, -306, 50, 20, 8), GOLD]], 10)) + ink(K, [[rr(-32, -318, 64, 26, 10), WH]], 11)
      + M(0, -312, G(0, 312, two((s) => O(s * 74, -362, 17, 19, K) + O(s * 74, -362, 11, 13, SKIN)) + ink(K, [[oval(0, -372, 72 * puff, 70), SKIN]], 13) + two((s) => C(s * 47 * puff, -348, 13 + 6 * blow, RED, 'opacity=".42"')
          + (eyes === 'calm' ? P(`M${s * 27 - 14} -376Q${s * 27} -362 ${s * 27 + 14} -376`, HAIR, 7) : eyes === 'joy' ? P(`M${s * 27 - 14} -368Q${s * 27} -388 ${s * 27 + 14} -368`, HAIR, 7) : eyes === 'wide' ? C(s * 25, -377, 19, WH, `stroke="${K}" stroke-width="5"`) + C(s * 25 + lx * 7, -377 + ly * 7, 9, HAIR) + C(s * 25 + lx * 7 + 3, -380 + ly * 7, 3.5, WH) : G(s * 27, -374, `<g transform="scale(1 ${blink(t, .4)})">` + O(lx * 4, ly * 3, 9, 12, HAIR) + C(lx * 4 + 3, ly * 3 - 4, 3.5, WH) + '</g>')))
        + C(0, -354, 12, TINT) + (tin ? '' : mouth === 'none' ? '' : P('M-12 -316Q0 -308 12 -316', K, 5)) + D('M0 -340C-10 -352 -40 -354 -54 -332C-44 -318 -14 -320 0 -331C14 -320 44 -318 54 -332C40 -354 10 -352 0 -340Z', HAIR) + (tin ? G(-4, -314, whistle(K), 1.08, 8) : '')
        + M(cap[0], -424 + cap[1], ink(K, [['M-88 0C-106 -60 -54 -84 0 -84C54 -84 106 -60 88 0Z', WH], [rr(-80, -16, 160, 28, 8), ROSE]], 13) + ink(K, [['M-72 10Q0 -4 72 10C62 28 32 31 0 31C-32 31 -62 28 -72 10Z', HAIR]], 10) + P('M-46 17Q-20 13 4 13', WH, 5, 'opacity=".4"') + C(0, -36, 20, K) + C(0, -36, 14, GOLD) + C(0, -36, 5, K))), 1, 1, lean)
      + (front(L) ? arm(-1, L) : '') + (front(Q) ? arm(1, Q) : '')); };

/* ── والدا السيروم ── برتقالة بعباءة، وحبّة دوّار شمس بزهرتها. المرساة على الأرض. */
type Kin = {eyes?: 'open' | 'joy' | 'calm'; look?: Pt; tear?: number; mouth?: 'smile' | 'grin' | 'wobble'; L?: Arm; R?: Arm; badge?: number; wave?: number; step?: number};
const kinFace = (k: string, t: number, x: number, y: number, {eyes = 'open', look = [0, 0], tear = 0, mouth = 'smile'}: Kin, ph = 0, g = 36) => { const [lx, ly] = look; return two((s) => C(x + s * (g + 27), y + 32, 14, RED, 'opacity=".32"')
    + (eyes === 'joy' ? P(`M${x + s * g - 18} ${y + 8}Q${x + s * g} ${y - 18} ${x + s * g + 18} ${y + 8}`, HAIR, 9) : eyes === 'calm' ? P(`M${x + s * g - 18} ${y}Q${x + s * g} ${y + 18} ${x + s * g + 18} ${y}`, HAIR, 8) : G(x + s * g, y, `<g transform="scale(1 ${blink(t, ph)})">` + O(lx * 5, ly * 4, 14, 18, HAIR) + C(lx * 5 + 5, ly * 4 - 6, 5.5, WH) + C(lx * 5 - 4, ly * 4 + 7, 3, WH, 'opacity=".75"') + '</g>'))
    + (tear > 0 ? G(x + s * (g + 8), y + 22 + 16 * tear, D('M0 -15C9 -3 11 4 11 8A11 11 0 0 1 -11 8C-11 4 -9 -3 0 -15Z', '#BFE3EE', `stroke="${k}" stroke-width="4"`), .5 + .5 * tear) : ''))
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
/** ضربات صوت: أقواس تكبر وتخفت. dir بالدرجات. */
const toot = (k: string, x: number, y: number, r: number, dir: number, w = 9) => r <= 0 || r >= 1 ? '' : G(x, y, [0, 1, 2].map((i) => { const q = 26 + 26 * i + 40 * r; return P(`M${f1(q * .8)} ${f1(-q * .6)}Q${f1(q * 1.25)} 0 ${f1(q * .8)} ${f1(q * .6)}`, k, w * (1 - r * .5)); }).join(''), 1, dir, 1 - r);
/** خطوط جهد قصيرة تطلع من نقطة. */
const burst = (k: string, x: number, y: number, r: number, n = 7, a0 = 0, a1 = 360, q0 = 26, L = 34, w = 9) => r <= 0 || r >= 1 ? '' : G(x, y, many(n, (i) => { const a = (a0 + (a1 - a0) * i / Math.max(1, n - (a1 - a0 >= 360 ? 0 : 1))) * Math.PI / 180, q = q0 + 40 * r, z = L * (1 - r * .6); return P(`M${f1(q * Math.cos(a))} ${f1(q * Math.sin(a))}L${f1((q + z) * Math.cos(a))} ${f1((q + z) * Math.sin(a))}`, k, w * (1 - r) + 2); }));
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
  return R(-80, 800, 330, 640, 0, q) + R(-80, 780, 350, 26, 4, q) + R(330, 860, 180, 560, 0, q) + R(318, 842, 204, 24, 4, q) + R(600, 810, 190, 620, 0, q) + R(588, 792, 214, 24, 4, q) + R(850, 770, 330, 640, 0, q) + R(834, 750, 360, 26, 4, q) + sh(300, 920) + sh(646, 900) + win(360, 1080) + win(420, 1080) + win(690, 1080) + win(740, 1080)
    + [[570, 640, 1], [304, 690, .72]].map(([x, y, z]) => G(x, y, P('M0 0C10 180 -10 420 4 760', q, 30) + [[-1, -20, 110, -10, 150, 60], [-1, -70, 90, -80, 150, -20], [1, -20, 110, -10, 150, 60], [1, -70, 90, -80, 150, -20], [1, 30, 60, 60, 80, 130], [-1, 30, 60, 60, 80, 130]].map(([s, y1, x2, y2, x3, y3]) => P(`M0 0Q${s * x2 * .6} ${y1 - 20} ${s * x3} ${y3}`, q, 22)).join(''), z)).join(''); };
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

/* ═══ ٠ · عركة على الرفّ ═══ ثلاث عبوات تطلع سوا من باب ضيّق، والصفّارة تجمّد كل شي. */
const shelffight: Sc = (c) => { const {t, p} = c, K = p.ink, tC = c.at('الكريم', .72), tW = c.at('منو', 1.59), tA = c.at('أول', 2.22), go = 1 - cl((t - tW) / .07), H = 522, Y = 1400;
  const push = go * hop(t, .28, .5), shove = go * hop(t, tC - .04, .55), wob = go * sin(t, 2.4), wo2 = go * sin(t, 3.1, 1.3), hit = Math.max(push, shove);
  const sx = 640 + 3 * wo2 + 10 * shove, rs = go * (1.1 * sin(t, 2.7, .6)) + 1.6 * shove, sy = Y - 16 * push;
  const wS = H * RAT[SE], wA = H * RAT[HA], wY = H * RAT[HY], ra = 6 + .9 * wob + 2.4 * push + 1.8 * shove, ry = -6 + .9 * wo2 - 2.4 * push + 2.6 * shove, ax = sx + wS / 2 + wA / 2 + 2 + 5 * hit, yx = sx - wS / 2 - 2 - .313 * wY - 4 * push;
  const at = (x: number, r: number, u: number, v: number): Pt => { const a = r * Math.PI / 180; return [x + u * Math.cos(a) + v * Math.sin(a), Y + u * Math.sin(a) - v * Math.cos(a)]; };
  // قائمتا الباب تتبعان حافّتي العبوتين فتنفتحان من فوق
  const l0 = at(yx, ry, -.313 * wY - 9, -4), l1 = at(yx, ry, -.5 * wY - 9, H + 22), r0 = at(ax, ra, wA / 2 + 9, -4), r1 = at(ax, ra, wA / 2 + 9, H + 22), W = 60, bow = 16 + 10 * hit, tl = Math.min(l1[1], r1[1]) - 4;
  const LP = `M${f1(l0[0])} 1400Q${f1((l0[0] + l1[0]) / 2 - bow)} ${f1((l0[1] + l1[1]) / 2)} ${f1(l1[0])} ${f1(l1[1])}L${f1(l1[0] - W - 14)} ${f1(l1[1] - 14)}Q${f1((l0[0] + l1[0]) / 2 - bow - W - 14)} ${f1((l0[1] + l1[1]) / 2 + 10)} ${f1(l0[0] - W)} 1400Z`, RP = `M${f1(r0[0])} 1400Q${f1((r0[0] + r1[0]) / 2 + bow)} ${f1((r0[1] + r1[1]) / 2)} ${f1(r1[0])} ${f1(r1[1])}L${f1(r1[0] + W + 10)} ${f1(r1[1] - 14)}Q${f1((r0[0] + r1[0]) / 2 + bow + W + 14)} ${f1((r0[1] + r1[1]) / 2 + 10)} ${f1(r0[0] + W)} 1400Z`;
  const xl = l1[0] - W - 22, xr = r1[0] + W + 18, cx = (xl + xr) / 2, up = tl - 22 - 12 * hit, LI = `M${f1(xl)} ${f1(l1[1] + 8)}V${f1(l1[1] - 62)}Q${f1(cx)} ${f1(up - 74)} ${f1(xr)} ${f1(r1[1] - 62)}V${f1(r1[1] + 8)}Q${f1(cx)} ${f1(up + 4)} ${f1(xl)} ${f1(l1[1] + 8)}Z`, CO = `M${f1(xl - 20)} ${f1(l1[1] - 62)}Q${f1(cx)} ${f1(up - 76)} ${f1(xr + 20)} ${f1(r1[1] - 62)}V${f1(r1[1] - 92)}Q${f1(cx)} ${f1(up - 110)} ${f1(xl - 20)} ${f1(l1[1] - 92)}Z`, top = (u: number) => { const y0 = l1[1] - 92, y2 = r1[1] - 92, v = 1 - u; return v * v * y0 + 2 * u * v * (up - 110) + u * u * y2; }, tx = (u: number) => { const v = 1 - u; return v * v * (xl - 20) + 2 * u * v * cx + u * u * (xr + 20); };
  // البطّة: تطير مع الدفشة وتتجمّد بالصفّارة، ثم تحطّ
  const fly = t < tW ? 16 * Math.abs(sin(t, 1.5)) + 34 * hit : lerp(46, 0, e(t, tA + .1, .22)), dr = t < tW ? 9 * sin(t, 1.5, .5) : lerp(-15, 0, e(t, tA + .1, .22)), frozen = t > tW && t < tA + .1;
  const blow = cl((t - tW + .16) / .14) * (1 - cl((t - tW - .75) / .2)), lean = t < tW - .1 ? 2 * sin(t, 1.2) : -5 * blow, look = t < tW - .1 ? 0 : lerp(.9, -.1, 0), swing = go * 5 * sin(t, 1.9) + 6 * hit;
  return wall(c.bg) + D(`M${f1(l0[0] - 6)} 1400L${f1(l1[0] - 20)} ${f1(l1[1])}L${f1(cx)} ${f1(up - 30)}L${f1(r1[0] + 20)} ${f1(r1[1])}L${f1(r0[0] + 6)} 1400Z`, TEAL) + D(`M${f1(l1[0] - 24)} ${f1(l1[1])}L${f1(cx)} ${f1(up - 30)}L${f1(r1[0] + 24)} ${f1(r1[1])}V${f1(r1[1] + 60)}Q${f1(cx)} ${f1(up + 40)} ${f1(l1[0] - 20)} ${f1(l1[1] + 60)}Z`, K, 'opacity=".34"')
    // درفة الباب معلّقة بمفصل واحد
    + G(f1(r1[0] + 26), f1(r1[1] + 40), ink(K, [['M0 0L74 34V452L0 420Z', p.light]], 14) + D('M14 50L60 72V200L14 182Z', p.soft, `stroke="${K}" stroke-width="7" stroke-linejoin="round"`) + D('M14 226L60 244V404L14 382Z', p.soft, `stroke="${K}" stroke-width="7" stroke-linejoin="round"`) + C(62, 222, 9, GOLD, `stroke="${K}" stroke-width="6"`), 1, -4 - swing)
    + shade(yx, Y - 2, wY * .8, K, .5) + shade(ax, Y - 2, wA * 1.3, K, .5)
    + c.pic(HY, yx, Y, H, {rot: ry}) + c.pic(HA, ax, Y, H, {rot: ra}) + c.pic(SE, sx, sy, H, {rot: rs})
    + ink(K, [[LP, p.light], [RP, p.light]], 15) + ink(K, [[LI, p.light]], 15) + ink(K, [[CO, p.soft]], 15)
    + P(`M${f1(l0[0] - 26)} 1384Q${f1((l0[0] + l1[0]) / 2 - bow - 26)} ${f1((l0[1] + l1[1]) / 2)} ${f1(l1[0] - 32)} ${f1(l1[1] + 34)}M${f1(r0[0] + 26)} 1384Q${f1((r0[0] + r1[0]) / 2 + bow + 26)} ${f1((r0[1] + r1[1]) / 2)} ${f1(r1[0] + 30)} ${f1(r1[1] + 34)}`, p.soft, 9)
    // شقوق عند التقاء القائمة بالعتبة
    + P(`M${f1(l1[0] + 4)} ${f1(l1[1] - 6)}l-16 -22 18 -14 -10 -26M${f1(r1[0] - 6)} ${f1(r1[1] - 4)}l18 -20 -16 -16 12 -26M${f1(cx + 40)} ${f1(up - 4)}l-14 -24 16 -14 -8 -20`, K, 6)
    // قلب خشب على العتبة
    + G(f1(cx - 60), f1(up - 36), D('M0 16C-30 -4 -20 -26 0 -11C20 -26 30 -4 0 16Z', ROSE, `stroke="${K}" stroke-width="7" stroke-linejoin="round"`))
    // على السطح: كوب فرشاتين يرتجف وبطّة
    + G(f1(tx(.2)), f1(top(.2) + 2), P('M-14 -60L-30 -128M10 -60L28 -132', K, 20) + P('M-14 -60L-30 -128', TEAL, 9) + P('M10 -60L28 -132', ROSE, 9) + P('M-30 -128l-8 -20M28 -132l8 -20', K, 24) + P('M-30 -128l-8 -20M28 -132l8 -20', WH, 12) + ink(K, [['M-40 -74H40L32 0H-32Z', p.pop]], 13) + P('M-36 -48H36', WH, 7, 'opacity=".7"'), 1, 5 * wob + 8 * hit)
    + G(f1(tx(.72)), f1(top(.72) + 2 - fly), duck(c, t, {eyes: t > tW ? 'wide' : 'open', flap: frozen ? 1 : hit}), .88, dr)
    // دفشات عند نقاط التماسّ
    + (go > 0 ? burst(p.pop, sx - wS / 2, 852, cl((t - tC) / .34), 5, 200, 340, 18, 40)  : '')
    // الشرطي
    + G(150, 1400, cop(c, t, {tin: true, blow, eyes: 'wide', brow: t < tW - .1 ? .2 : 1, look: [.9, t < tW ? -.2 + .4 * sin(t, .9) : .1], lean, key: go * t * .8, L: {x: 58, y: -276, q: 46, r: 40, s: .6}, R: t < tW - .1 ? {x: 104, y: -150, q: 12, r: 168} : {x: lerp(104, 112, e(t, tW - .1, .22)), y: lerp(-150, -322, e(t, tW - .1, .22)), q: 46, r: lerp(120, 6, e(t, tW - .1, .22)), hand: 'open', s: .9}}), .84)
    + blast(K, p.pop, 150, 1010, cl((t - tW + .02) / .55), [-150, -122, -94, -66], 112) + blast(K, p.pop, 150, 1010, cl((t - tW - .42) / .5), [-150, -122, -94, -66], 112); };

/* ═══ ١ · القميص فوق القبّوط ═══ أفندي مزهوّ، والأزرار وحدها تعرف الحقيقة. زرّ يسبح بالچاي وزرّ يطير، والثالث صامد. */
const shirtovercoat: Sc = (c) => { const {t, p} = c, K = p.ink, tS = c.at('القميص', 1.1), tF = c.at('فوق', 1.54), tQ = c.at('القبوط', 1.84), tH = c.at('حتى', 2.76), tB = c.at('بشرتك', 3.38), tI = c.at('إلها', 3.94), tT = c.at('ترتيب', 4.29);
  const go = io(t, 0, 1.15), step = 1 - cl((t - 1) / .25), X = lerp(700, 540, go), bob = -11 * step * Math.abs(sin(t, 1.55)) - 3 * (1 - step) * sin(t, .42), tilt = 1.6 * step * sin(t, 1.55), Z = .88, FY = 790;
  const puff = e(t, tS - .1, .4) * (1 + .12 * sin(t, .42)), o1 = b(t, tF, .3), o2 = b(t, tQ, .3), pops = [0, cl(o1, 0, 1.1), cl(o2, 0, 1.1)];
  const by = (i: number): Pt => [X, FY + bob + BY[i] * Z];
  // الزرّ الأوسط يسبح بالچاي
  const u = cl((t - tF) / .66), [mx, my] = by(1), GX = 226, GY = 1300, fx = lerp(mx, GX, u), fy = lerp(my, GY - 14, u) - 330 * Math.sin(u * Math.PI) * (1 - .25 * u), sunk = t - tF - .66, swim = sunk > 0;
  // الزرّ الأسفل يطير نحونا ثم يخرج من اليمين
  const v = cl((t - tQ) / .85), [lx, ly] = by(2), qx = lerp(lx, 1190, v ** 1.15), qy = lerp(ly, 640, Math.sin(v * Math.PI * .56) / Math.sin(Math.PI * .56) * .96);
  const pour = 1 - cl((t - tF - .62) / .12), spill = e(t, .5, 1.6), teaLook: Pt = swim ? [.35, 1] : [1, .25];
  const us = e(t, tH, .3), hand = b(t, tB, .34), sheEyes: Eyes = t < tH ? 'wide' : t > tB + .1 && t < tT ? 'joy' : 'open';
  const tea = G(150, 912, G(0, 0, teaBody(c, 700) + teaTowel(c)) + G(0, 0, teaHead(c, t, {look: teaLook, brow: swim ? .3 : 1, mouth: swim && sunk > .25 ? 'smile' : 'oh', eyes: swim && sunk > .9 ? 'joy' : 'wide'}), 1, swim ? 3 : 5), .74);
  const potR = lerp(26, 0, 1 - pour), potArm = G(150, 912, limb(K, -146, 268, {x: -78, y: 330, q: 70, r: 60, s: .95, held: ''}, 74, CREAM, TAN), .74);
  const she = G(926, 908, sheBody(c, 700, 164) + D('M-60 134Q0 190 60 134L72 190Q0 238 -72 190Z', CREAM, `stroke="${K}" stroke-width="14" stroke-linejoin="round"`) + ink(K, [['M-58 176L-20 196L-36 330L-84 322Z', CREAM]], 14) + P('M-74 300l42 8', ROSE, 9) + G(0, 0, sheHead(c, t, {eyes: sheEyes, look: t < tH ? [-1, .55] : [0, 0], mouth: t < tH ? 'oh' : t > tB ? 'grin' : 'smile', brow: t < tH ? 1 : .2}), 1, lerp(-5, 4 * hand, us)) + (hand > 0 ? limb(K, 142, 470, {x: lerp(150, 116, hand), y: lerp(470, 140, hand), q: -14, r: lerp(10, -14, hand), hand: 'flat', s: .92, flip: -1, cuff: CREAM}, 78, ROSE, SKIN) : ''), .74);
  const stream = pour > 0 ? P(`M${GX - 4} ${1132}C${GX + 6} 1180 ${GX} 1230 ${GX} ${GY - 6}`, K, 21 * pour) + P(`M${GX - 4} ${1132}C${GX + 6} 1180 ${GX} 1230 ${GX} ${GY - 6}`, TEA, 10 * pour) : '';
  return street(c) + tea + she
    + G(f1(X), f1(FY + bob), effRuff(c) + effChoke(c, t, {pops, puff, h: 730}) + G(0, 0, effHead(c, t, t > tT + .12 ? {eyes: 'wide', look: [0, 1], brow: 1, mouth: 'oh'} : {eyes: 'calm', brow: .5 + .3 * puff, mouth: 'smile'}), 1, -3 * go) + effCollar(c) + BY.map((y, i) => i && pops[i] > 0 ? '' : G(0, y, btn(c, t, i === 0 && t > tT + .12 ? 'peek' : 'grit', 1, i * 2.1))).join(''), Z, f1(tilt))
    // بخار النفس بالبرد
    + [0, 1].map((i) => { const q = ((t * .62 + i * .5) % 1); return G(f1(X - 104 - 70 * q), f1(FY + 74 - 26 * q), O(0, 0, 30, 20, WH) + O(-24, 6, 20, 14, WH) + O(22, 8, 18, 12, WH), .5 + .7 * q, 0, .85 * Math.sin(q * Math.PI)); }).join('')
    // الچاي نسي نفسه
    + O(GX, 1396, 60 + 84 * spill, 9, TEA) + G(GX, 1396, istikan(c, 1, spill)) + stream + G(GX - 116, 1206, teapot(c), .86, potR) + potArm
    + (u > 0 && u < 1 ? M(fx, fy, btn(c, t, 'scream', .5), .88, .88, -520 * u) : '')
    + (swim ? cut(box4(GX - 60, GY - 120, 120, 108), G(GX, GY - 20 + 26 * hop(t, tF + .66, .5) + 3 * sin(t, .9), btn(c, t, sunk > .5 ? 'glad' : 'scream', 0), .72, 6 * sin(t, .6))) + (sunk < .42 ? [-2, -1, 1, 2].map((s) => { const q = cl(sunk / .42); return C(f1(GX + s * 30 * q), f1(GY - 20 - 84 * Math.sin(q * Math.PI) * (1 - Math.abs(s) * .16)), f1(12 * (1 - q * .4)), TEA, `stroke="${K}" stroke-width="6"`); }).join('') : '') : '')
    + (v > 0 && v < 1 ? M(qx, qy, btn(c, t, 'scream', .6), .88 + 1.25 * Math.sin(v * Math.PI * .72), .88 + 1.25 * Math.sin(v * Math.PI * .72), 300 * v) : '')
    // ثلاثة أدوار ببالها
    + (t > tI - .1 ? (() => { const k = b(t, tI - .1, .34); return G(838, 668, ink(K, [[`M-124 34C-164 24 -160 -34 -112 -34C-100 -72 -40 -74 -20 -52C4 -82 64 -76 76 -46C126 -58 160 -6 124 26C118 56 60 58 40 44C10 62 -40 62 -58 44C-80 60 -116 56 -124 34Z`, WH]], 14), .98 * k) + C(900, 742, 11 * k, WH, `stroke="${K}" stroke-width="7"`); })() + [1, 2, 3].map((n) => disc(c, 838 + (2 - n) * 78, 666, n, 29, b(t, tI + .06 + (n - 1) * (tT - tI) * .5, .26))).join('') : ''); };

/* ═══ ٢ · رقم واحد، تفضّلي ═══ وجه مغسول بالمرآة، والعبوة الأولى تتقدّم إلى شبّاكها. ثم ريشة وقطرة ومنديل، كل واحدة على كلمتها. */
const ticketone: Sc = (c) => { const {t, p} = c, K = p.ink, tY = c.at('شي', .62), tW = c.at('وجه', 1.1), tN = c.at('نظيف', 1.42), tA = c.at('وعليه', 2.06), tM = c.at('ميدي', 2.54), tK = c.at('خفيف', 3.78), tR = c.at('ويرطب', 4.58), tL = c.at('وما', 5.64), tT = c.at('ملمس', 6.3), tD = c.at('دهني', 6.78);
  const X = 640, go = e(t, tA - .06, .98), px = lerp(1190, X, go), bare = e(t, tW - .04, .4), dry = 1 - cl((t - tW + .1) / .1), D1: Desk = {x: X, n: c.N(1), k: cl((t - .5) / .3), roll: b(t, .3, .5), col: TEAL, lit: hop(t, tY - .1, .5) + hop(t, tM, .6)};
  // المرآة
  const mx = 226, my = 960, rx = 164, ry = 214, hx = 0, hy = 30, kf = t - tK, fall = io(t, tK - .12, .72), gone = io(t, tL - .3, .5), dab = b(t, tL + .02, .34), show = io(t, tT - .04, .4), rub = dab * (1 - show) * Math.sin((t - tL) * 15);
  const eyes: Eyes = t < tW ? 'calm' : t < tN ? 'open' : t < tA ? 'joy' : t > tR + .12 && t < tL - .35 ? 'joy' : t > tL && t < tT ? 'calm' : t > tD ? 'joy' : 'open', look: Pt = t < tK - .1 ? [cl((t - tA) / .3), 0] : t < tR ? [-.5, -.8 + .9 * fall] : t < tT ? [-.5, .3] : [0, 0];
  const FX = lerp(-150, -52, fall) + 26 * Math.sin(fall * 9) * (1 - fall) - 40 * gone, FYY = lerp(-330, 44, fall) - 330 * gone, drops = [[-158, -62, .8, 0], [150, -104, .66, .12], [158, 36, .9, .24]];
  const face = G(hx, hy, G(0, 0, sheBody(c, 420) + sheHead(c, t, {eyes, look, mouth: t < tW ? 'smile' : t > tN && t < tA + .5 ? 'grin' : t > tD ? 'grin' : 'smile', brow: t > tK && t < tR ? .8 : .2}), 1, 2.4 * dry * Math.sin(t * 13) + (t > tT ? 4 * show : 0))
      // قطرات ترطيب: تنزل ثم تستقرّ لمعة على الخدّ
      + drops.map(([x, y, s, d]) => { const k = b(t, tR - .06 + d, .3) * (1 - cl((t - tL + .25) / .2)); return drip(c, x, y + 7 * sin(t, .7, d * 20), s * k); }).join('')
      + (kf > -.12 && gone < 1 ? G(f1(FX), f1(FYY), feather(c), .82, f1(lerp(-40, -16, fall) + 22 * Math.sin(fall * 9) * (1 - fall) + 60 * gone)) : '')
      // منشفة التنشيف تنزل عن الوجه
      + (t < tN + 1.2 ? (() => { const y = lerp(28, 330, bare) + 60 * cl((t - tN - .5) / .5), sx = 15 * dry * Math.sin(t * 13), d = `M${-122 + sx} ${y - 24}Q0 ${y + 4} ${122 + sx} ${y - 24}L${134 + sx} ${y + 168}Q0 ${y + 196} ${-134 + sx} ${y + 168}Z`; return ink(K, [[d, CREAM]], 14) + cut(d, P(`M-200 ${y + 116}Q0 ${y + 146} 200 ${y + 116}M-200 ${y + 142}Q0 ${y + 172} 200 ${y + 142}`, ROSE, 11)) + two((s) => M(s * 118 + sx, y + 16, palm(K, 'fist', SKIN), -s * .92, .92, s * 14)); })() : '')
      // منديل يبقى أبيض
      + (dab > 0 ? limb(K, -150, 400, {x: lerp(lerp(-190, -92, dab), -136, show) + 7 * rub, y: lerp(lerp(420, 132, dab), 176, show), q: 26, r: lerp(18, -10, show), hand: 'fist', s: .95, cuff: CREAM, held: G(lerp(16, -6, show), lerp(-60, -92, show), ink(K, [[`M${-46 - 12 * show} -52L${50 + 12 * show} -58L${56 + 10 * show} ${40 + 10 * show}L${-42 - 12 * show} ${46 + 8 * show}Z`, WH]], 13) + P(`M${-44 - 10 * show} -4L${52 + 10 * show} -8M4 -54L8 ${42 + 8 * show}`, K, 4, 'opacity=".25"'), .92, lerp(16, -6, show))}, 74, ROSE, SKIN) : ''), .8);
  const mirror = O(mx, my, rx + 42, ry + 42, K) + O(mx, my, rx + 34, ry + 34, p.deep) + O(mx, my, rx + 21, ry + 21, 'none', `stroke="${GOLD}" stroke-width="6"`) + O(mx, my, rx + 8, ry + 8, K) + cut(oval(mx, my, rx, ry), R(mx - rx, my - ry, 2 * rx, 2 * ry, 0, p.light) + G(mx, my, face) + P(`M${mx - 176} ${my - 60}L${mx - 40} ${my - 230}M${mx - 184} ${my - 10}L${mx + 6} ${my - 240}`, WH, 13, 'opacity=".5"')) + G(mx, my - ry - 38, ink(K, [['M-52 12C-70 -22 -24 -30 0 -8C24 -30 70 -22 52 12Z', GOLD]], 13));
  return wall(c.bg) + G(950, 762, hung(c, 116, 296, CREAM, ROSE, 3 * sin(t, .3)), 1) + G(952, 1398, basin(c, t), .92) + mirror + G(226, 1400, folded(c, 300, [[WH, TEAL], [ROSE, CREAM]]))
    + blind(c, D1) + counter(c, D1) + c.pic(HA, px, 1400, 610); };
const tickettwo: Sc = (c) => wall(c.bg);
const ticketthree: Sc = (c) => wall(c.bg);
const threeinline: Sc = (c) => wall(c.bg);
const shelfposter: Sc = (c) => wall(c.bg);

export const SERUMFIRST: Record<string, Sc> = {shelffight, shirtovercoat, ticketone, tickettwo, ticketthree, threeinline, shelfposter};
