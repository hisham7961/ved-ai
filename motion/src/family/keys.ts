/* مشاهد «كلمة السر» للنوميا سوشال: المفتاح شخصية، وأسنانه نقاط كلمة السر، يدور على الأيادي ثم يستقرّ عند صاحبه.
   صاحب المتجر من folk، ومساعدوه الثلاثة أنفسهم من أول الفيلم إلى آخره: مصمّم بقبّعته، وموظف بصبّارته، وابن عمّ بفانوس رمضان. رسم توضيحي لا صورة شاشة. */
import {T, R, C, D, P, G, b, e, io, cl, lerp, sin, width, stamp, type Ctx} from './kit';
import {item, front, RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {spark} from './gear';
import {WH, HAIR, TAN, NECK, KRAFT, TAPE, CREAM, ASH, STEEL, LEAD, RUST, head, torso, sleeves, boss, palm, type Look} from './folk';
import {food} from './social';
type Sc = (c: Ctx) => string;
/* ألوان المساعدين من brandColors في هوية المشروع: بنفسجي وأزرق، وثوب أبيض لابن العم. */
const VIO = '#7C3AED', BLU = '#1D4ED8', INK = '#0B1B4D';
const el = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${Math.max(0, ry)}" fill="${f}" ${x2}/>`;
const ring = (x: number, y: number, r: number, w: number, f: string, x2 = '') => C(x, y, r, 'none', `stroke="${f}" stroke-width="${w}" ${x2}`);

/* ─── المفتاح ─── مركز وجهه الصفر، ونصف قطره ١٠٠، وساقه لتحت بطول len. */
type Mood = 'smile' | 'grin' | 'oh' | 'worry' | 'sleep' | 'dizzy' | 'smug' | 'dead';
type KM = {len?: number; mood?: Mood; x?: number; y?: number; dot?: string; side?: number; f?: string; d?: string; up?: number};
const mugOf = (t: number, m: Mood, x: number, y: number, up = 0) => { const shut = (t + .4) % 2.9 < .11 ? .12 : 1, E = [-1, 1];
  const eyes = m === 'sleep' ? E.map((s) => P(`M${s * 37 - 20} -14 q20 20 40 0`, INK, 9)).join('') : m === 'dead' ? E.map((s) => P(`M${s * 37 - 15} -31 l30 30 m0 -30 l-30 30`, INK, 9)).join('')
    : m === 'dizzy' ? E.map((s) => G(s * 37, -16, C(0, 0, 28, WH) + P('M0 0 a6 6 0 0 1 12 0 a11 11 0 0 1 -23 0 a16 16 0 0 1 33 0', INK, 6), 1, s * t * 420)).join('')
    : E.map((s) => `<g transform="translate(${s * 37} -16) scale(1 ${shut})">` + C(0, 0, 28, WH) + C(x * 12, y * 12 + (m === 'smug' ? 4 : 0), 14, INK) + C(x * 12 - 5, y * 12 - 5 + (m === 'smug' ? 4 : 0), 4.6, WH) + (m === 'smug' ? D('M-31 -4 A31 31 0 0 1 31 -4Z', GOLD) + P('M-28 -4 H28', INK, 7) : '') + '</g>').join('');
  const mouth = {smile: P('M-25 38 q25 26 50 0', INK, 9), grin: D('M-34 32 H34 C30 78 -30 78 -34 32Z', INK) + D('M-20 58 Q0 44 20 58 Q0 74 -20 58Z', RED), oh: el(0, 48, 13, 17, INK), worry: P('M-28 50 q9 -14 18.6 0 t18.6 0 t18.6 0', INK, 8.5), sleep: P('M-13 40 q13 12 26 0', INK, 8), dizzy: P('M-28 50 q9 -14 18.6 0 t18.6 0 t18.6 0', INK, 8.5), smug: P('M-22 46 q26 14 46 -10', INK, 9), dead: P('M-20 48 h40', INK, 9)}[m];
  return E.map((s) => C(s * 66, 26, 14, RED, 'opacity=".28"')).join('') + eyes + (up && m !== 'sleep' && m !== 'dead' ? E.map((s) => P(`M${s * 22} ${-56 - up * 5} q${s * 14} ${-8 - up * 5} ${s * 32} ${4 + up * 7}`, INK, 8)).join('') : '') + mouth; };
const key = (t: number, {len = 420, mood = 'smile', x = 0, y = 0, dot = INK, side = 1, f = GOLD, d = RUST, up = 0}: KM = {}, rot = 0) => { const B = len - 128, q = side < 0 ? -230 : 0, tx = (i: number) => side * (49 + i * 52);
  return [[0, -104], [-98, -8], [98, -8]].map(([a, v]) => ring(a, v, 38, 23, f)).join('') + R(-22, 80, 44, len - 80, 18, f) + R(4, 100, 18, len - 112, 9, d, 'opacity=".5"')
    + R(8 * side + q, B, 222, 46, 12, f) + [0, 1, 2, 3].map((i) => R(tx(i) - 22, B + 6, 44, 97, 22, f) + C(tx(i), B + 79, 17, dot)).join('') + R(8 * side + q, B, 222, 12, 6, d, 'opacity=".55"')
    + R(-40, 98, 80, 26, 12, f) + R(-40, 112, 80, 12, 6, d, 'opacity=".6"') + R(-32, 130, 64, 18, 9, f) + R(-32, B - 30, 64, 18, 9, f) + C(0, 0, 100, f) + ring(0, 0, 86, 7, d, 'opacity=".55"') + G(0, 0, mugOf(t, mood, x, y, up), 1, -rot); };

/* ─── المساعدون ─── القدمان على المرساة والطول ٥٦٠ كصاحب المتجر، فيقف الأربعة بمقاس واحد. */
type Who = 'art' | 'emp' | 'cuz';
const TOP: Record<Who, string> = {art: VIO, emp: BLU, cuz: WH};
const face0 = D('M-98 -60 C-98 -132 98 -132 98 -60 V26 C98 92 54 128 0 128 C-54 128 -98 92 -98 26Z', SKIN);
const feat = (t: number, {x = 0, y = 0, eyes = 'dot', mouth = 'smile', brow = 0}: Look, ph = 0) => { const shut = (t + ph) % 3.1 < .12 ? .12 : 1;
  return [-1, 1].map((s) => C(s * 62, 42, 17, RED, 'opacity=".16"')).join('') + P('M-2 -2 q-13 24 6 26', TAN, 8)
    + [-1, 1].map((s) => eyes === 'calm' ? P(`M${s * 42 - 17} -14 q17 17 34 0`, HAIR, 8) : `<g transform="translate(${s * 42} -14) scale(1 ${shut})">` + (eyes === 'wide' ? C(0, 0, 25, WH) : '') + C(x * (eyes === 'wide' ? 13 : 6), y * (eyes === 'wide' ? 13 : 5), 11.5, HAIR) + '</g>').join('')
    + (brow < 0 ? '' : [-1, 1].map((s) => P(`M${s * 24} ${-48 - brow * 4} q${s * 20} ${-10 - brow * 6} ${s * 42} ${2 + brow * 8}`, HAIR, 9)).join(''))
    + ({smile: P('M-28 64 q28 28 56 0', HAIR, 9), grin: D('M-38 58 H38 C34 106 -34 106 -38 58Z', HAIR) + D('M-32 60 H32 L30 72 H-30Z', WH), worry: P('M-28 78 q9 -14 18 0 t18 0 t18 0', HAIR, 9), oh: el(0, 78, 14, 18, HAIR)})[mouth]; };
const mhead = (who: Who, t: number, l: Look = {}) => who === 'art'
  ? D('M-106 -50 C-116 24 -112 66 -78 80 L-80 -50Z M106 -50 C116 24 112 66 78 80 L80 -50Z', HAIR) + face0 + feat(t, l, .3)
    + [-1, 1].map((s) => ring(s * 42, -14, 33, 8, INK)).join('') + P('M-10 -18 q10 -8 20 0 M-75 -20 L-98 -28 M75 -20 L98 -28', INK, 8) + P('M0 44 C-12 32 -32 40 -46 34 q-14 -6 -12 -20 M0 44 C12 32 32 40 46 34 q14 -6 12 -20', HAIR, 9) + D('M-13 106 H13 L0 142Z', HAIR)
    + D('M-112 -58 C-104 -84 104 -84 112 -58 C104 -44 -104 -44 -112 -58Z', INK, 'opacity=".9"') + D('M-116 -62 C-156 -100 -96 -170 14 -172 C122 -174 176 -122 138 -86 C116 -66 60 -78 0 -78 C-52 -78 -90 -70 -116 -62Z', VIO) + P('M22 -168 q2 -18 14 -24', VIO, 13) + P('M-96 -104 q30 -34 84 -40', WH, 8, 'opacity=".35"')
  : who === 'emp'
  ? [-1, 1].map((s) => C(s * 99, 14, 22, SKIN)).join('') + face0 + feat(t, l, 1.4) + D('M-106 -8 C-124 -92 -96 -146 -30 -150 C-12 -176 60 -170 84 -142 C118 -118 118 -60 106 -8 C100 -26 96 -48 88 -62 C44 -58 6 -76 -14 -104 C-34 -76 -62 -62 -90 -58 C-98 -44 -102 -26 -106 -8Z', HAIR)
  : D('M-120 -40 C-134 -168 134 -168 120 -40 C124 40 142 96 158 150 C100 178 -100 178 -158 150 C-142 96 -124 40 -120 -40Z', WH) + D('M-120 -40 C-134 -168 134 -168 120 -40 C124 40 142 96 158 150 C120 168 96 172 78 172 C104 90 112 20 96 -60 H-96 C-112 20 -104 90 -78 172 C-96 172 -120 168 -158 150 C-142 96 -124 40 -120 -40Z', ASH, 'opacity=".55"') + face0 + feat(t, l, 2.2) + D('M-17 100 q17 -10 34 0 q-4 34 -17 36 q-13 -2 -17 -36Z', HAIR) + P('M-30 52 q30 -16 60 0', HAIR, 9)
    + D('M-98 40 C-114 -60 -104 -100 -96 -104 C-40 -86 40 -86 96 -104 C104 -100 114 -60 98 40 C110 -30 92 -64 84 -66 C40 -80 -40 -80 -84 -66 C-92 -64 -110 -30 -98 40Z', WH) + D('M-116 -76 C-120 -168 120 -168 116 -76 C60 -96 -60 -96 -116 -76Z', WH) + P('M-114 -92 C-60 -116 60 -116 114 -92', HAIR, 15) + P('M-110 -114 C-60 -138 60 -138 110 -114', HAIR, 13);
const paws = (who: Who, hands: ([number, number] | null)[], part = 0) => hands.map((h, i) => { if (!h) return ''; const [x, y] = h, s = i ? 1 : -1, d = `M${s * 82} -356 Q${s * 142 + (x - s * 120) * .3} ${(y - 358) / 2 + 40} ${x} ${y}`;
  return (part < 2 ? (who === 'cuz' ? P(d, ASH, 54) : '') + P(d, TOP[who], 46) : '') + (part === 1 ? '' : C(x, y, 27, SKIN)); }).join('');
const mate = (who: Who, t: number, walk = 0, l: Look = {}, tag = true) => { const by = -walk * 8 * Math.abs(sin(t, 1.7)), sw = (s: number) => s * walk * 16 * sin(t, 1.7);
  if (who === 'cuz') return [-1, 1].map((s) => G(s * 42 + sw(s) * .9, 0, R(-26, -34, 46, 30, 12, SKIN) + R(-34, -9, 60, 11, 5, BARK))).join('') + G(0, by, D(`M-108 -26 L-100 -330 C-100 -396 -54 -412 0 -412 C54 -412 100 -396 100 -330 L108 -26 Q0 -10 -108 -26Z`, WH) + D('M58 -400 C90 -390 100 -366 100 -330 L108 -26 Q86 -20 66 -19Z', ASH, 'opacity=".7"') + P('M0 -396 V-276', ASH, 7) + R(24, -330, 46, 52, 8, 'none', `stroke="${ASH}" stroke-width="6"`) + G(0, -478, mhead(who, t, l), .56));
  const q = who === 'art' ? VIO : BARK;
  return [-1, 1].map((s) => G(s * 34, -200, P('M0 0 V166', INK, 58) + D('M30 168 H-8 q-30 4 -30 32 H30Z', q) + R(-38, 194, 68, 8, 4, WH), 1, sw(s))).join('')
    + G(0, by, R(-26, -424, 52, 40, 14, NECK) + D('M-100 -170 V-330 C-100 -396 -54 -412 0 -412 C54 -412 100 -396 100 -330 V-170Z', TOP[who])
      + (who === 'art' ? [-356, -308, -260, -212].map((y, i) => R(i ? -100 : -97, y, i ? 200 : 194, 22, 0, WH)).join('') + D('M-46 -416 C-20 -396 20 -396 46 -416 L52 -386 C20 -366 -20 -366 -52 -386Z', INK) + D('M20 -384 l34 48 l-30 6 l-20 -46Z', INK)
        : D('M-46 -414 L0 -362 L46 -414 L30 -420 L0 -392 L-30 -420Z', WH) + (tag ? P('M-30 -404 L0 -300 L30 -404', WH, 8) + R(-32, -304, 64, 82, 9, WH) + C(0, -274, 13, SKIN) + D('M-20 -246 C-18 -262 18 -262 20 -246Z', BLU) + R(-18, -238, 36, 7, 3, ASH) : ''))
      + G(0, -478, mhead(who, t, l), .56)); };

/* ─── أغراضهم ─── */
/** فانوس رمضان: المرساة حلقته. glow من ٠ إلى ١. */
const fanous = (t: number, glow = 1) => (glow > 0 ? C(0, 112, 120 + 5 * sin(t, .9), GOLD, `opacity="${(.22 * glow).toFixed(2)}"`) + C(0, 112, 84 + 3 * sin(t, 1.1), GOLD, `opacity="${(.3 * glow).toFixed(2)}"`) : '') + ring(0, 10, 13, 8, RED) + D('M-34 62 C-30 28 30 28 34 62Z', RED) + R(-46, 60, 92, 15, 5, RED) + D('M-38 74 H38 L50 154 H-50Z', glow > .5 ? CREAM : TAPE)
  + (glow > 0 ? D(`M0 ${94 - 8 * glow} C16 110 15 134 0 142 C-15 134 -16 110 0 ${94 - 8 * glow}Z`, GOLD) : '') + P('M-38 76 L-50 154 M38 76 L50 154 M-13 76 L-17 154 M13 76 L17 154', RED, 8) + R(-56, 152, 112, 16, 5, RED) + D('M-40 168 H40 L28 188 H-28Z', RED);
/** صبّارة الموظف: المرساة قاعدة الأصيص. */
const cactus = (t: number, wave = 0, mood: 'smile' | 'sad' = 'smile') => G(0, -46, P(`M-22 -44 H-50 V${-78}`, GREEN, 24) + G(22, -34, P(`M0 0 H28 V-40`, GREEN, 24), 1, wave ? -8 + 14 * wave * sin(t, 1.8) : 0) + R(-29, -122, 58, 132, 29, GREEN) + P('M-10 -106 v9 M10 -88 v9 M-12 -12 v9 M12 -22 v9', WH, 5, 'opacity=".7"') + [-10, 10].map((x) => C(x, -58, 5, INK)).join('') + P(mood === 'smile' ? 'M-8 -44 q8 9 16 0' : 'M-8 -39 q8 -9 16 0', INK, 5) + [0, 72, 144, 216, 288].map((a) => G(0, -126, el(0, -13, 9, 12, RED), 1, a)).join('') + C(0, -126, 7, GOLD)) + D('M-42 -50 H42 L32 0 H-32Z', KRAFT) + R(-48, -58, 96, 18, 5, WOOD);
/** كرتونة الأغراض وفيها الصبّارة: المرساة أسفلها. */
const things = (t: number, wave = 0, mood: 'smile' | 'sad' = 'smile') => G(34, -84, cactus(t, wave, mood), .92, 3) + G(-48, -112, R(-22, -60, 44, 84, 5, WH) + R(-15, -52, 30, 34, 3, VIO, 'opacity=".5"') + C(0, -36, 9, SKIN), 1, -9) + D('M-104 -118 L-126 -142 H-28 L-14 -118Z M104 -118 L126 -142 H92 L76 -118Z', TAPE) + R(-104, -120, 208, 120, 8, WOOD) + R(-104, -120, 208, 20, 5, KRAFT) + R(-26, -78, 52, 18, 9, KRAFT);
/* ─── أيادٍ كبيرة من طرف الكادر ─── side=1 من اليمين. المرساة وسط الكفّ حيث تمرّ ساق المفتاح. */
type Arm = Who | 'own';
const SLV: Record<Arm, string> = {...TOP, own: RED};
const limb = (who: Arm, side: number, ex: number, ey: number, hx: number, hy: number, grip: boolean, rot: number, t: number, ph = 0, s = 1, [lead, reach] = [120, 150]) => { const a = rot * Math.PI / 180, wx = hx + side * 118 * s * Math.cos(a), wy = hy + side * 118 * s * Math.sin(a), d = `M${ex + side * 400} ${ey} H${ex} C${ex - side * lead} ${ey} ${(wx + side * reach * Math.cos(a)).toFixed(1)} ${(wy + side * reach * Math.sin(a)).toFixed(1)} ${wx.toFixed(1)} ${wy.toFixed(1)}`, w = 124 * s, raw = (c: string, ww: number, x2 = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${ww}" ${x2}/>`;
  const hand = grip ? R(30, -36, 100, 72, 22, SKIN) + R(-64, -60, 124, 120, 46, SKIN) + [-29, 1, 31].map((y) => P(`M-58 ${y} H-16`, TAN, 7)).join('') + P('M50 -40 Q14 -76 -22 -56', SKIN, 34) + P('M-36 -36 Q4 -48 34 -20', TAN, 7)
    : [0, 1, 2, 3].map((i) => { const l = [70, 86, 84, 62][i]; return G(-34, -39 + i * 26, R(-l, -13.5, l + 30, 27, 13.5, SKIN), 1, (1.5 - i) * 9 + 5 * sin(t, 1.7, i + ph)); }).join('') + G(22, -40, R(-84, -15, 100, 30, 15, SKIN), 1, 40 + 4 * sin(t, 1.7, ph)) + R(-48, -54, 120, 108, 42, SKIN) + R(40, -36, 90, 72, 14, SKIN) + P('M-2 34 q30 -12 38 -44', TAN, 6);
  return (who === 'cuz' ? raw(ASH, w + 12) : '') + raw(SLV[who], w) + (who === 'art' ? raw(WH, w, `stroke-dasharray="${30 * s} ${42 * s}"`) : '')
    + `<g transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${side * s} ${s})">` + hand + R(104, -70, 34, 140, 12, who === 'emp' ? WH : who === 'cuz' ? ASH : who === 'art' ? VIO : RED) + (who === 'own' ? R(104, -70, 34, 140, 12, INK, 'opacity=".25"') : '') + '</g>'; };

/* ─── العدّة ─── */
/** حساب بشكل عام (قلب، كاميرا، تشغيل، فقاعة) لا شعار منصّة. المرساة مركزه، وk=1 مضوي. */
const acct = (i: number, r: number, k = 1, bg = WH) => { const q = (z: string) => k > .5 ? z : ASH; return C(0, 0, r, bg) + G(0, 0, [
  D('M0 36 C-28 17 -42 1 -38 -16 C-34 -36 -11 -38 0 -19 C11 -38 34 -36 38 -16 C42 1 28 17 0 36Z', q(RED)),
  D('M-18 -20 L-10 -34 H12 L20 -20Z', q(INK)) + R(-38, -21, 76, 52, 10, q(INK)) + C(0, 5, 18, WH) + C(0, 5, 11, q(BLU)) + R(22, -13, 10, 7, 3, k > .5 ? GOLD : WH),
  D('M-20 -26 Q-20 -36 -11 -31 L32 -6 Q40 0 32 6 L-11 31 Q-20 36 -20 26Z', q(GOLD)),
  R(-37, -31, 74, 50, 17, q(VIO)) + D('M-16 14 L-22 37 L8 17Z', q(VIO)) + R(-21, -17, 42, 7, 3.5, WH) + R(-21, -2, 27, 7, 3.5, WH)][i], r / 60); };
/** المنشور نفسه من التجهيز إلى الختم إلى الختام: ٨٢٠×٤٨٦ والمرساة وسطه. txt وpic وclk من ٠ إلى ١. */
type PO = {txt?: number; pic?: number; clk?: number; hm?: number; face?: '' | 'smile' | 'oh' | 'grin'; x?: number};
const strawb = (t: number, face: PO['face'] = '', x = 0) => food.heart + (face ? [-1, 1].map((v) => G(v * 25, -8, `<g transform="scale(1 ${(t + .2) % 2.7 < .1 ? .1 : 1})">` + C(0, 0, 17, WH) + C(x * 7, 2, 9, INK) + '</g>')).join('') + (face === 'oh' ? el(0, 30, 8, 11, INK) : face === 'grin' ? D('M-18 20 H18 C16 46 -16 46 -18 20Z', INK) : P('M-14 24 q14 14 28 0', INK, 7)) : '');
const dial = (r: number, hm: number, rim = INK) => C(0, 0, r, WH) + ring(0, 0, r - r * .07, r * .14, rim) + Array.from({length: 12}, (_, i) => G(0, 0, R(-r * .03, -r * .78, r * .06, r * (i % 3 ? .08 : .16), r * .02, rim), 1, i * 30)).join('') + G(0, 0, R(-r * .055, -r * .46, r * .11, r * .52, r * .05, INK), 1, hm / 12) + G(0, 0, R(-r * .04, -r * .68, r * .08, r * .74, r * .04, RED), 1, hm) + C(0, 0, r * .09, INK);
const shot = (p: Ctx['p'], t: number, face: PO['face'] = '', x = 0) => R(-170, -145, 340, 290, 24, p.light) + D('M-170 70 Q-60 30 170 84 V121 q0 24 -24 24 H-146 q-24 0 -24 -24Z', p.vivid) + el(0, 104, 108, 17, INK, 'opacity=".18"') + G(0, -8, strawb(t, face, x), 1.26);
const post = (c: Ctx, u: U, {txt = 1, pic = 1, clk = 1, hm = 300, face = '', x = 0}: PO = {}) => { const {t, p} = c, W4 = [330, 286, 204];
  return R(-400, -229, 820, 486, 38, '#000', 'opacity=".13"') + R(-410, -243, 820, 486, 38, WH) + C(336, -178, 36, RED) + D('M314 -192 H358 L364 -176 H308Z', WH) + R(317, -174, 38, 20, 3, WH) + R(140, -199, 142, 18, 9, INK) + R(196, -170, 86, 13, 6.5, p.soft)
    + (pic >= 1 ? '' : R(-368, -200, 336, 286, 24, p.light, `opacity=".6"`) + R(-364, -196, 328, 278, 22, 'none', `stroke="${p.soft}" stroke-width="8" stroke-dasharray="26 18"`) + P('M-200 -88 V-26 M-231 -57 H-169', p.soft, 11)) + (pic > 0 ? G(-200, -55, shot(p, t, face, x), pic >= 1 ? 1 : pic) : '')
    + W4.map((w, i) => { const k = cl(txt * 3 - i), y = -112 + i * 50; return R(372 - w, y, w, 24, 12, ASH, 'opacity=".6"') + (k > 0 ? R(372 - w * k, y, w * k, 24, 12, i ? p.soft : INK) : ''); }).join('')
    + G(-338, 156, D('M0 30 C-24 14 -36 1 -32 -14 C-29 -31 -10 -33 0 -16 C10 -33 29 -31 32 -14 C36 1 24 14 0 30Z', RED)) + G(-248, 154, R(-30, -26, 60, 42, 14, p.soft) + D('M-12 12 L-18 31 L8 14Z', p.soft)) + R(-196, 142, 96, 18, 9, ASH)
    + (clk < 1 ? ring(262, 132, 88, 8, p.soft, 'stroke-dasharray="25 18"') : '') + (clk > 0 ? u(262, 132, dial(97, hm), clk) : ''); };
/** صدر صاحب المتجر بمريلته خلف الطاولة: بوحدات head. */
const chest = (c: Ctx, h: number) => torso(c, h) + R(-114, 278, 228, Math.max(0, h - 278), 0, INK) + P('M-93 288 L-84 150 M93 288 L84 150', INK, 21);
/** ختم خشبي: المرساة وجهه السفلي. */
const seal = () => D('M-26 -180 H26 L42 -58 H-42Z', WOOD) + D('M4 -180 H26 L42 -58 H10Z', BARK, 'opacity=".5"') + el(0, -190, 74, 48, WOOD) + D('M20 -236 C62 -230 82 -204 72 -180 C62 -156 32 -146 10 -143 C52 -164 58 -206 20 -236Z', BARK, 'opacity=".5"') + R(-138, -66, 276, 50, 16, INK) + R(-150, -24, 300, 24, 8, GREEN);
const padlock = (f: string, sh: string, hole: string, open = 0) => P(`M-54 0 V${-62 - 40 * open} C-54 ${-146 - 40 * open} 54 ${-146 - 40 * open} 54 ${-62 - 40 * open} V${open > .05 ? -36 - 40 * open : 0}`, sh, 26) + R(-92, -20, 184, 156, 30, f) + R(-92, 104, 184, 32, 16, '#000', 'opacity=".14"') + C(0, 40, 22, hole) + D('M-9 46 H9 L15 94 H-15Z', hole);

/* ─── الإخراج ─── كل مشهد يُرسم مرة واحدة باتجاه العربية، والإنجليزية مرآته؛ وما لا ينعكس (نص، ساعة، علامة صح) يمرّ عبر u. */
type U = (x: number, y: number, s: string, k?: number, r?: number) => string;
const act = (f: (c: Ctx, u: U) => string): Sc => (c) => { const u: U = (x, y, s, k = 1, r = 0) => G(x, y, c.en ? `<g transform="scale(-1 1)">${s}</g>` : s, k, r), o = f({...c, en: false}, u); return c.en ? `<g transform="translate(1080 0) scale(-1 1)">${o}</g>` : o; };
export const KEYS: Record<string, Sc> = {
  /* المفتاح يُرمى من يد إلى يد، ويد صاحبه أول من فقده */
  keypass: act((c, u) => { const {t, d, p, S} = c, A = [0, .25 * d, .44 * d, .62 * d], Q = Math.min(c.at('الحين|now', d * .6), d - .7), fly = .32, s = 1.12, gy = 225;
    const H: {w: Arm; sd: number; e: [number, number]; r: [number, number]; g: [number, number]; a: number}[] = [
      {w: 'own', sd: 1, e: [1200, 1290], r: [1008, 1200], g: [668, 1056], a: 9}, {w: 'art', sd: -1, e: [-120, 800], r: [72, 850], g: [420, 1036], a: -12},
      {w: 'emp', sd: 1, e: [1200, 850], r: [1012, 905], g: [664, 1030], a: 12}, {w: 'cuz', sd: -1, e: [-120, 1300], r: [74, 1215], g: [412, 1062], a: -10}];
    let i = 0; while (i < 3 && t >= A[i + 1]) i++; const n = Math.min(3, i + 1), k = i < 3 ? cl((t - A[n] + fly) / fly) : 0, q = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2, air = k > 0 && k < 1, land = Math.exp(-(t - A[i]) * 7) * Math.sin((t - A[i]) * 24) * (i ? 1 : 0);
    const kx = lerp(H[i].g[0], H[n].g[0], q), ky = lerp(H[i].g[1], H[n].g[1], q) - 70 * Math.sin(q * Math.PI), dir = H[n].g[0] < H[i].g[0] ? -1 : 1, rot = lerp(H[i].a, H[n].a + (i < 3 ? 360 * dir : 0), q) + 7 * land + (air ? 0 : 1.6 * sin(t, .9));
    const back = H.map((h, j) => { if (j === i && !air) return ''; const near = j === n && i < 3 ? e(t, A[n] - .34, .34) : 0, off = j <= i ? 1 - e(t, (A[j + 1] ?? 9) - fly, .3) : 0, m = Math.max(near, off), w = 14 * sin(t, 1.3, j * 1.7); return limb(h.w, h.sd, h.e[0], h.e[1], lerp(h.r[0] + w, h.g[0] + h.sd * 60, m), lerp(h.r[1] - w * .5, h.g[1], m), false, lerp(h.sd * (h.e[1] > 1000 ? 14 : -10), 0, m), t, j); }).join('');
    // المفتاح ينقلب حول ساقه وهو طاير، فتبقى أسنانه بعيدة عن اليد التي تمسكه
    const mood: Mood = i === 3 && t > A[3] + .1 ? 'dizzy' : air ? 'oh' : i ? 'worry' : 'smile', g = H[i], sd = (k > .5 ? H[n] : g).sd, turn = air ? .42 + .58 * Math.abs(Math.cos(k * Math.PI)) : 1;
    let o = C(540, 1010, 402, p.light, 'opacity=".34"') + back + G(kx, ky, `<g transform="scale(${turn.toFixed(3)} 1)">` + G(0, -gy * s, key(t, {len: 520, mood, x: air ? 0 : -.8 * g.sd, y: -.1, up: i ? 1 : .4, side: -sd}), s) + '</g>', 1, rot);
    if (!air) o += limb(g.w, g.sd, g.e[0], g.e[1], kx, ky, true, rot * .6, t);
    return o + (t > Q ? u(752, 862 + 6 * sin(t, .8), T(0, 0, S('؟', '?'), 320, WH), b(t, Q, .35), 6 * sin(t, .8)) : ''); }),
  /* ثلاثة ثقوب مفاتيح معتمة، وعند كل اسم يضوي ثقبه ويطلع صاحبه */
  threekeys: act((c, u) => { const {t, d, p, S} = c, A = [Math.min(.12, c.at('المصمّم|designer', .1)), c.at('الموظف|employee', d * .2), c.at('ابن|cousin', d * .5)], L = c.at('ترك|left', d * .32), Rm = Math.min(c.at('رمضان|Ramadan', d * .8), d - .8), X = [902, 590, 272], W: Who[] = ['art', 'emp', 'cuz'], s = 1.24, GY = 1396, HX = -126, HY = -446;
    let o = R(30, GY, 1020, 12, 6, p.soft), men = '', keys = '';
    X.forEach((x, i) => { const w = W[i], k = b(t, A[i], .4), lit = cl((t - A[i]) / .14), on1 = t >= A[i], hole = (c1: string, wd: number, x2 = '') => C(x, 822, 154, c1, x2) + D(`M${x - lerp(80, 124, wd)} 880 H${x + lerp(80, 124, wd)} L${x + 154} ${GY} H${x - 154}Z`, c1, x2);
      o += hole(INK, 0) + (lit > 0 ? hole(p.vivid, e(t, A[i], .3), `opacity="${lit.toFixed(2)}"`) : '');
      const jig = on1 ? 9 * Math.exp(-(t - A[i]) * 1.6) * sin(t, 3) + 3 * sin(t, .7, i) : 2 * sin(t, .6, i), ky = G(HX, HY, G(0, -104, key(t + i, {len: 400, mood: on1 ? 'grin' : 'smug', x: on1 ? .7 : 0, side: -1}), .48), 1, -7 + jig);
      if (!on1) { const bl = (t + i * .8) % 2.2 < .1 ? .1 : 1, q = 5 * sin(t, .5, i); men += [-1, 1].map((v) => G(x + v * 34 + q, 818, `<g transform="scale(1 ${bl})">` + C(0, 0, 26, WH) + C(-9 + q, 1, 12, INK) + '</g>')).join('') + u(x, 1200, T(0, 0, S('؟', '?'), 160, p.vivid)); keys += G(x, GY, P(`M-78 -350 Q-150 -384 ${HX} ${HY}`, INK, 46) + ky + C(HX, HY, 27, INK), s); return; }
      const box = w === 'emp' ? e(t, L - .15, .3) : 0, R1: [number, number] = w === 'art' ? [66, -262] : w === 'emp' ? [lerp(122, 112, box), lerp(-196, -214, box)] : [122, -272], sw = 7 * sin(t, .55), S1 = s * (.9 + .1 * k);
      const prop = w === 'art' ? G(44, -262, D('M-84 -8 C-92 -66 -20 -84 34 -70 C88 -56 94 2 62 30 C40 48 24 20 2 28 C-22 38 -10 62 -34 58 C-66 52 -80 26 -84 -8Z', WOOD) + el(30, 6, 15, 12, VIO) + [[-52, -22, RED], [-28, -48, GREEN], [8, -52, p.vivid], [42, -38, GOLD], [-44, 14, BLU]].map(([m, v, q]) => C(m as number, v as number, 12, q as string)).join(''), 1, -6) : w === 'emp' ? G(16, lerp(-430, -176, box), `<g transform="scale(-1 1)">${things(t, 1)}</g>`, .84 * cl(box * 3)) : G(122, -268, fanous(t, io(t, Rm - .1, .4)), .9, sw);
      const look: Look = w === 'art' ? {mouth: 'smile', x: -.4} : w === 'emp' ? {mouth: t > L ? 'smile' : 'grin', x: t > L ? .6 : 0, y: t > L ? .6 : 0} : {mouth: 'grin', x: t > Rm ? .8 : 0, y: t > Rm ? .6 : 0};
      men += G(x, GY, mate(w, t, 0, look, box < .5) + (w === 'cuz' ? paws(w, [null, R1], 1) + prop : prop) + paws(w, [null, R1]), S1) + spark(x, 860, (t - A[i]) / .5, GOLD, 190, 236, 12);
      keys += G(x, GY, paws(w, [[HX, HY], null], 1) + ky + paws(w, [[HX, HY], null], 2), S1); });
    return o + men + keys; }),
  /* آلة تصوير تنسخ مفتاح المحل، والمحل ينفتح لحاله وراها */
  copymachine: act((c, u) => { const {t, d, p, S} = c, m = c.at('محل|shop', d * .7), GY = 1396, N = 8, st = (d - 1.15) / (N - 1), T0 = (i: number) => .18 + i * st, open = lerp(.42, 1, io(t, .1, 1)), ph = cl(((t - .02 + 9 * st) % st) / st), run = t < T0(N - 1) + .3;
    let o = G(540, 664, front(c, 880, 732, open, R(-440, 60, 880, 672, 0, p.light) + R(-404, 424, 420, 18, 0, WOOD) + R(-404, 442, 420, 8, 0, BARK) + ([['bag', RED], ['shirt', GREEN], ['shoe', BLU]] as const).map(([n, q], i) => G(-338 + i * 136, 362, item[n](q), 1.04)).join('') + R(-440, 700, 880, 32, 0, p.soft)));
    // صاحب المحل يضغط الزر بنفسه ومرتاح
    const pr = run ? Math.exp(-ph * 7) : 0; o += G(914, GY, boss(c, t, 0, {x: -1, y: .5, mouth: 'grin'}), 1.16);
    // الغطاء مفتوح مثل فم، والمفتاح مكبوس بينه وبين الزجاج
    const X0 = 632, Y0 = 962, glow = run ? .3 + .7 * Math.max(0, Math.sin(ph * Math.PI)) : .3, ang = 22 + (run ? 2.5 * Math.sin(ph * 6.283) : 0);
    let m1 = D(`M${X0 - 200} ${Y0} L${X0 + 176} ${Y0} L${X0 - 176} ${Y0 - 158}Z`, WH, `opacity="${(.4 + glow * .6).toFixed(2)}"`) + G(X0 - 116, Y0 - 64, key(t, {len: 430, mood: run ? 'oh' : 'worry', x: run ? lerp(-1, 1, ph) : 0, y: .3, up: 1, side: -1}, -90), .6, -90) + (run ? R(X0 - 184 + 330 * ph, Y0 - 30 - 128 * (1 - ph), 20, 34 + 128 * (1 - ph), 8, CREAM) : '');
    m1 += R(X0 - 206, Y0, 412, GY - Y0, 26, WH) + D(`M${X0 + 116} ${Y0} H${X0 + 180} q26 0 26 26 V${GY - 26} q0 26 -26 26 H${X0 + 116}Z`, ASH) + R(X0 - 192, GY - 14, 384, 20, 8, INK) + [0, 1].map((i) => R(X0 - 176, 1212 + i * 82, 270, 66, 12, p.vivid) + R(X0 - 78, 1238 + i * 82, 74, 14, 7, INK)).join('');
    m1 += G(X0 + 188, Y0 - 8, R(-396, -36, 404, 40, 15, INK) + R(-390, 0, 384, 12, 5, p.soft), 1, ang) + R(X0 - 218, Y0 - 12, 436, 40, 14, INK) + R(X0 + 44, Y0 + 48, 148, 96, 14, INK) + R(X0 + 56, Y0 + 62, 56, 36, 5, p.light) + C(X0 + 158, Y0 + 94, 24 - 4 * pr, GREEN) + R(X0 + 56, Y0 + 110, 56, 12, 6, p.vivid);
    // فم الآلة: فتحة ولسان تنزلق عليه النسخ
    m1 += R(X0 - 190, 1076, 176, 42, 14, INK) + D(`M${X0 - 40} 1100 H${X0 - 186} L${X0 - 292} 1148 L${X0 - 278} 1166 L${X0 - 176} 1128 H${X0 - 40}Z`, p.vivid);
    o += m1 + G(914, GY, sleeves(c, [[-(914 - X0 - 158) / 1.16 + 6, -296 + 8 * pr], [128, -204]]), 1.16);
    // نسخة بعد نسخة: تطير من الفتحة وتتكوّم قدام المحل
    const heap: [number, number, number][] = [[70, 1362, -78], [170, 1368, 96], [276, 1364, -98], [360, 1368, 82], [120, 1318, 70], [226, 1314, -66], [330, 1318, 104], [172, 1266, -104], [282, 1262, 74], [226, 1212, -84], [96, 1262, 118], [352, 1262, -62]];
    heap.forEach(([x, y, r], i) => { const j = i - 4, a = T0(j), k = j < 0 ? 1 : cl((t - a) / .56), M: Mood = (['smug', 'grin', 'smile'] as const)[i % 3]; if (k <= 0) return; const sx = X0 - 190, z = lerp(.32, .42, cl(k * 2)), bn = k >= 1 && j >= 0 ? 7 * Math.exp(-(t - a - .56) * 8) * Math.sin((t - a - .56) * 26) : 0, rot = lerp(90, r + (k < 1 ? -360 : 0), k); o += G(lerp(sx, x, k), lerp(1096, y - 24, k * k) - 190 * Math.sin(k * Math.PI) * (1 - .3 * k) + bn, G(0, -84, key(t + i, {len: 400, mood: M, side: i % 2 ? 1 : -1, x: .4 * sin(t, .4, i)}, k >= 1 ? r * .72 : 0)), z, rot); });
    return o + G(292, 726, P('M-84 0 L-60 44 M84 0 L60 44', INK, 7) + R(-158, 40, 316, 118, 20, GREEN) + R(-145, 53, 290, 92, 11, 'none', `stroke="${WH}" stroke-width="5"`) + u(0, 122, T(0, 0, S('مفتوح', 'OPEN'), 70, WH)), 1 + .1 * Math.sin(cl((t - m) / .4) * Math.PI), 3.5 * sin(t, .5)); }),
  /* الموظف يدخل ببطاقته على الحسابات، والمفتاح نايم في خزانة زجاج ما لمسه */
  staffdoor: act((c, u) => { const {t, d, p, S} = c, GY = 1396, emp = c.at('الموظف|employee', d * .35), A = c.at('حسابات|accounts', d * .53), W1 = c.at('بدون|without', d * .66), K1 = Math.min(c.at('كلمة|password', d * .8), d - .75), B = Math.max(.55, emp - .8), op = io(t, B + .12, .5), go = io(t, B + .45, .85), arr = Math.min(.75, B - .3), wk = t < arr || (t > B + .45 && t < B + 1.3) ? 1 : 0, ex = lerp(lerp(870, 742, cl(t / arr)), 466, go), s = 1.14;
    let o = R(30, GY, 1020, 12, 6, p.soft);
    // الغرفة خلف الباب، والحسابات على جدارها
    o += R(44, 700, 392, GY - 700, 14, INK) + R(68, 724, 344, GY - 724, 0, p.vivid) + D(`M68 1310 H412 V${GY} H68Z`, BLU, 'opacity=".55"') + [0, 1, 2, 3].map((i) => { const k = b(t, A + i * .13, .35), x = 132 + (i % 2) * 126, y = 802 + (i > 1 ? 1 : 0) * 130; return u(x, y, acct(i, 56, k), .9 + .1 * k + .06 * Math.sin(cl((t - A - i * .13) / .4) * Math.PI)) + spark(x, y, (t - A - i * .13) / .45, GOLD, 60, 82, 10); }).join('') + R(68, 1186, 270, 22, 0, WOOD) + R(68, 1208, 270, 8, 0, BARK) + R(296, 1216, 20, 180, 0, BARK) + G(136, 1186, cactus(t, 1), .92) + D('M196 1186 L208 1112 H308 L320 1186Z', INK) + D('M208 1176 L217 1122 H299 L308 1176Z', p.light) + R(186, 1178, 144, 10, 5, ASH);
    o += '<clipPath id="kd"><rect x="68" y="724" width="344" height="672"/></clipPath><g clip-path="url(#kd)">' + G(-352 * op, 0, R(68, 724, 344, 672, 0, WH) + R(100, 764, 280, 236, 14, p.light) + R(100, 1040, 280, 316, 14, p.light) + R(352, 1010, 20, 92, 10, INK)) + '</g>';
    const sg = c.S('حساباتك', 'Your accounts'), sz = sg.length > 9 ? 50 : 62; o += R(30, 634, 420, 92, 20, INK) + u(240, 0, T(0, 700, sg, sz, WH));
    // قارئ البطاقات
    const ok = t > B; o += R(548, 946, 88, 158, 18, INK) + C(592, 986, 19, ok ? GREEN : RED) + [0, 1, 2].map((i) => R(566, 1024 + i * 21, i > 1 ? 34 : 52, 9, 4.5, p.soft)).join('') + spark(592, 986, (t - B) / .45, GREEN, 32, 70, 10);
    // خزانة الزجاج والمفتاح النايم
    const cx = 852, sh = io(t, K1, .7), br = 1 + .012 * sin(t, .32); o += R(cx - 176, 1162, 352, GY - 1162, 12, WH) + R(cx + 104, 1162, 72, GY - 1162, 12, ASH) + R(cx - 208, 1132, 416, 40, 12, INK) + R(cx - 194, GY - 22, 388, 26, 8, INK);
    const pl = c.S('كلمة السر', 'Password'); o += R(cx - 146, 1220, 270, 100, 16, INK) + u(cx - 11, 0, T(0, 1287, pl, 54, WH));
    o += R(cx - 192, 760, 384, 374, 20, WH, 'opacity=".55"') + D(`M${cx - 160} 1132 C${cx - 188} 1110 ${cx - 186} 1062 ${cx - 156} 1044 C${cx - 60} 1064 ${cx + 60} 1064 ${cx + 156} 1044 C${cx + 186} 1062 ${cx + 188} 1110 ${cx + 160} 1132Z`, RED) + [-1, 1].map((v) => C(cx + v * 166, 1118, 13, GOLD)).join('');
    o += G(cx + 88, 966, key(t, {len: 400, mood: 'sleep', side: 1}, 90), .635 * br, 90 - 2) + u(cx + 50, 892, [0, 1, 2].map((i) => { const q = (t * .42 + i / 3) % 1; return T(-16 + 58 * q, -76 * q, 'z', 40 + 26 * q, INK, 'middle', 700, `opacity="${(Math.sin(q * Math.PI) * .9).toFixed(2)}"`); }).join(''));
    o += '<clipPath id="kg"><rect x="660" y="760" width="384" height="372" rx="20"/></clipPath><g clip-path="url(#kg)">' + D(`M${cx - 92} 1132 L${cx + 24} 760 H${cx + 66} L${cx - 50} 1132Z`, WH, 'opacity=".5"') + D(`M${lerp(cx - 420, cx + 300, sh)} 1132 l116 -372 h70 l-116 372Z`, WH, 'opacity=".75"') + '</g>' + R(cx - 192, 760, 384, 374, 20, 'none', `stroke="${INK}" stroke-width="12"`) + R(cx - 204, 744, 408, 30, 10, INK);
    // الموظف: يمدّ بطاقته للقارئ ثم يده على الحسابات
    const back1 = io(t, W1, .3) * (1 - io(t, W1 + 1, .3)), tap = 5 * sin(t, 1.6), rz = io(t, arr - .2, .35), hx = lerp(lerp(-70, -106, rz), -92, go), hy = lerp(lerp(-262, -318, rz), -440 + (t > A ? tap : 0), go), tb = io(t, B + .35, .35), tgx = lerp(hx - 10, 0, tb), tgy = lerp(hy - 34, -300, tb);
    o += G(ex, GY, mate('emp', t, wk, {x: back1 > .5 ? 1 : -1, y: go > .5 && back1 < .5 ? -.2 : .2, mouth: t > A ? 'grin' : 'smile'}, false) + paws('emp', [[hx, hy], [104, -196]], 1) + P(`M-30 -404 L${tgx} ${tgy} L30 -404`, WH, 8) + G(tgx, tgy + 34, R(-32, -38, 64, 82, 9, WH, `stroke="${ASH}" stroke-width="4"`) + C(0, -8, 13, SKIN) + D('M-20 20 C-18 4 18 4 20 20Z', BLU) + R(-18, 28, 36, 7, 3, ASH)) + paws('emp', [[hx, hy], [104, -196]], 2), s);
    return o; }),
  /* موظف بأربع أيادٍ يجمّع المنشور قطعة قطعة، وكل يد عند كلمتها */
  assemble: act((c, u) => { const {t, d, p} = c, Up = c.at('يرفع|upload', d * .4), Pk = c.at('يختار|pick', d * .7), Tm = Math.min(c.at('الوقت|time', d * .83), d - .7), CX = 540, CY = 1150, wr = cl(t / Math.max(.8, Up - .15)), up = io(t, Up - .05, .5), ck = b(t, Pk, .35), SL = 74;
    const row = Math.min(2, Math.floor(wr * 3)), q = wr >= 1 ? 1 : wr * 3 - row, W4 = [330, 286, 204], done = io(t, Up - .12, .3), tx = lerp(CX + 372 - W4[row] * q, 976, done), ty = lerp(CY - 100 + row * 50, 1010, done) + (wr < 1 ? 5 * Math.sin(t * 46) : 5 * sin(t, .8));
    const arm = (d1: string, w = SL) => P(d1, BLU, w), fist = (x: number, y: number) => C(x, y, 43, SKIN);
    const look: Look = t > Tm + .15 ? {mouth: 'grin'} : t > Pk ? {x: 1, y: 1} : t > Up ? {x: -1, y: .9, mouth: 'smile'} : {x: .9, y: 1};
    // خلف البطاقة: الرأس والكتفان والمرافق
    let o = C(540, 1000, 420, p.light, 'opacity=".3"') + arm('M430 900 C330 830 250 960 168 862') + arm('M640 900 C760 850 1010 850 1044 962') + arm('M860 1210 C960 1190 1050 1200 1052 1280') + arm('M220 1120 C120 1096 40 1130 30 1210') + D('M330 990 C330 890 430 872 540 872 C650 872 750 890 750 990Z', BLU) + R(502, 850, 76, 60, 20, NECK) + D('M474 872 L540 930 L606 872 L584 862 L540 902 L496 862Z', WH) + G(CX, 770, mhead('emp', t, look), .8, 2 * sin(t, .5));
    o += G(150, 846, cactus(t, 1), 1.04, 4 * sin(t, .6)) + fist(160, 852);
    o += G(CX, CY, post(c, u, {txt: wr, pic: up >= 1 ? 1 : 0, clk: ck, hm: lerp(-60, 330, io(t, Pk + .1, Math.max(.35, Tm - Pk + .15)))}));
    // الصورة تطلع بيده إلى مكانها
    const px = lerp(66, CX - 200, up), py = lerp(1330, CY - 55, up), pr = lerp(-16, 0, up) + 2 * sin(t, .7) * (1 - up); if (up < 1) o += G(px, py, R(-178, -153, 356, 306, 28, WH) + shot(p, t), lerp(.8, 1, up), pr);
    const back = io(t, Up + .6, .4), lx = lerp(px - 110, 92, back), ly = lerp(py + 126, 1300, back), hx = lerp(996, 926, io(t, Pk - .2, .3)), hy = lerp(1330, 1340, io(t, Pk - .2, .3)) + (t > Pk && t < Tm ? 7 * Math.sin((t - Pk) * 22) : 0);
    o += arm(`M30 1210 C20 1300 ${lx - 60} ${ly + 40} ${lx} ${ly}`) + fist(lx, ly) + arm(`M1052 1280 C1058 1352 ${hx + 90} ${hy + 34} ${hx} ${hy}`) + fist(hx, hy);
    // القلم: رأسه على السطر الذي يُكتب
    o += G(tx, ty, D('M0 0 L-16 -46 L16 -46Z', TAPE) + D('M0 0 L-6 -17 L6 -17Z', INK) + R(-16, -216, 32, 172, 0, GOLD) + R(4, -216, 12, 172, 0, RUST, 'opacity=".5"') + R(-16, -236, 32, 24, 0, ASH) + R(-16, -262, 32, 30, 12, RED), 1, lerp(38, 24, done)) + arm(`M1044 962 C1066 1030 ${tx + 160} ${ty - 10} ${tx + 74} ${ty - 84}`) + fist(tx + 70, ty - 90);
    return o + spark(CX + 262, CY + 132, (t - Tm) / .45, GOLD, 104, 140, 14) + spark(CX - 200, CY - 55, (t - Up - .45) / .4, GOLD, 180, 214, 12); }),
  /* المنشور جاهز وواقف عند الحاجز، وما يفتحه إلا ختم صاحبه */
  approvalgate: act((c, u) => { const {t, d, p, S} = c, A = Math.min(c.at('بموافقتك|approval', d * .68), d - .85), M = c.at('ما|doesn', d * .3), CY = 1262, K = .62, bx = 306;
    const walk = cl(t / .5), bump = t > M ? Math.exp(-(t - M) * 6) * Math.sin((t - M) * 22) : 0, hop = t > A + .3 ? Math.abs(Math.sin((t - A - .3) * 7)) * 26 * Math.exp(-(t - A - .3) * 1.4) : 0, up = b(t, A + .22, .42), hit = t > A ? Math.exp(-(t - A) * 9) : 0, x = lerp(bx + 90, bx, e(t, 0, .5)) - 16 * Math.max(0, bump);
    let o = C(560, 960, 400, WH, 'opacity=".55"');
    // صاحب المتجر خلف الطاولة، ويده على الختم
    const hx = 838, hy = 814, l: Look = t > A + .1 ? {x: -1, y: .5, mouth: 'grin'} : t > M ? {x: -1, y: .5, mouth: 'smile', brow: 1} : {x: -1, y: .5, mouth: 'smile'};
    o += G(hx, hy, chest(c, (CY - hy) / 1.22) + G(0, 0, head(t, l), 1, -3 + 2 * sin(t, .4)), 1.22);
    o += R(20, CY, 1040, 36, 14, INK) + R(48, CY + 36, 984, 98, 0, p.vivid) + [0, 1, 2, 3, 4, 5].map((i) => R(72 + i * 160, CY + 52, 136, 66, 10, WH, 'opacity=".28"')).join('') + P(`M1040 1100 Q1086 1190 1000 ${CY - 24}`, RED, 60) + C(994, CY - 20, 34, SKIN);
    // المنشور برجليه ووجهه
    const cy = CY - 46 - 151 - hop, sq = 1 - .07 * hit; o += [-1, 1].map((v) => { const st = walk < 1 ? 20 * Math.sin(t * 20 + v) : 0; return P(`M${x + v * 90} ${cy + 140} L${x + v * 90 + st} ${CY - 12 - hop}`, INK, 17) + R(x + v * 90 + st - 34, CY - 20 - hop, 50, 20, 9, INK); }).join('') + `<g transform="translate(${x} ${cy + 151}) rotate(${(-6 * bump).toFixed(2)}) scale(${(K * (1 + .05 * hit)).toFixed(3)} ${(K * sq).toFixed(3)}) translate(0 -243)">` + post(c, u, {face: t > A + .1 ? 'grin' : t > M && t < M + .7 ? 'oh' : 'smile', x: t > M && t < A ? 1 : -.6}) + '</g>';
    const wd = S('موافق', 'Approved'); if (t > A) o += u(x + 62, cy + 84, stamp(0, 0, wd, GREEN, 1, -9, wd.length > 6 ? 74 : 92), 1 + .1 * hit);
    // الحاجز: يهتزّ مع الصدمة ثم يرتفع
    o += R(40, 1096, 52, CY - 1096, 10, INK) + G(66, 1150, R(-34, -20, 560, 40, 14, WH) + [0, 1, 2, 3, 4].map((i) => D(`M${20 + i * 104} -20 h52 l-20 40 h-52Z`, RED)).join('') + R(-34, -20, 560, 40, 14, 'none', `stroke="${INK}" stroke-width="7"`) + C(0, 0, 30, GOLD) + C(0, 0, 11, INK), 1, -82 * up + 2.4 * bump);
    // الختم: معلّق فوقه، يرتفع ثم ينزل، ثم يكشف الكلمة
    const pre = io(t, A - .42, .26), dn = cl((t - A + .12) / .12) ** 2, off = io(t, A + .14, .4), up5 = lerp(1, off, dn), sx = lerp(x + 62, lerp(428, 440, off), up5), sy = lerp(cy + 130, 862 + 7 * sin(t, .7) - 30 * pre * (1 - dn), up5), tr = lerp(-9, 9, up5), fa = lerp(12, 22, up5);
    o += spark(x + 62, cy + 84, (t - A) / .4, GREEN, 180, 250, 14) + G(sx, sy, seal(), .94, tr);
    const ha = tr * Math.PI / 180, gx = sx + 130 * Math.sin(ha), gy = sy - 130 * Math.cos(ha); return o + limb('own', 1, 678, 1092, gx, gy, true, fa, t, 0, .72, [lerp(60, 30, up5), 90]); }),
  /* طلع بصبّارته وجيوبه مقلوبة، والمفتاح معلّق مكانه */
  leaves: act((c) => { const {t, d, p} = c, N = c.at('ما|no', d * .48), K1 = c.at('مفتاح|key', d * .64), GY = 1396, s = 1.28, g = io(t, 0, Math.max(1.2, N - .1)), x = lerp(520, 322, g) - 10 * cl((t - N) / 2), wk = 1 - io(t, N - .3, .35), pk = b(t, N, .45), KX = 822, KY = 852;
    // باب الخروج
    let o = R(24, 650, 420, GY - 650, 14, INK) + R(50, 676, 368, GY - 676, 0, p.light) + C(150, 776, 46, WH) + C(204, 760, 58, WH) + C(262, 780, 44, WH) + R(150, 776, 112, 46, 23, WH) + R(50, 1330, 368, GY - 1330, 0, p.soft) + R(-20, GY, 1120, 14, 0, INK);
    // لوحة المفتاح
    const see: Mood = t > K1 ? 'grin' : 'smile'; o += C(KX, 1010, 330, p.light, 'opacity=".34"') + R(KX - 176, 656, 352, 88, 22, WOOD) + R(KX - 176, 722, 352, 22, 11, BARK) + [-1, 1].map((v) => C(KX + v * 142, 692, 9, BARK)).join('');
    o += G(KX, 716, G(0, 0, G(0, 136, key(t, {len: 430, mood: see, x: -1, y: .2, up: t > K1 ? .8 : .3, side: 1}, 2.6 * sin(t, .45)), 1.12), 1, 2.6 * sin(t, .45))) + P(`M${KX} 690 V720 q0 26 -26 24`, STEEL, 17) + C(KX, 690, 17, STEEL) + spark(KX, KY, (t - K1) / .5, WH, 168, 220, 14);
    // الموظف: كفّ فاضية وصبّارة تلوّح
    const sad = 5 * sin(t, .8), h1: [number, number] = [-158, -372 + sad * .6], h2: [number, number] = [lerp(140, 168, pk), lerp(-214, -330, pk) + sad];
    const lin = (v: number) => pk <= 0 ? '' : G(v * 84, -196, `<g transform="scale(1 ${pk.toFixed(3)})">` + D('M-20 -8 H20 L30 66 Q0 92 -30 66Z', WH) + P('M-19 58 Q0 74 19 58', ASH, 5) + '</g>', 1, -v * (38 + 6 * sin(t, .9, v)));
    o += G(x, GY, mate('emp', t, wk, t > N ? {x: 0, y: 0, mouth: 'smile', brow: 1} : {x: -1, mouth: 'smile'}, false) + lin(-1) + lin(1) + G(h1[0], h1[1] + 12, cactus(t, 1), .94, -4) + paws('emp', [h1, h2]) + (pk > 0 ? palm(h2[0] + 4, h2[1] + 12, .56 * pk, 32) : ''), s);
    // عثّة تطلع من الجيب الفاضي
    const mk = cl((t - N - .25) / 1.5), mp = (q: number): [number, number] => [lerp(x + 150, 622, Math.sin(q * 1.57)) + 16 * Math.sin(q * 13), 1180 - 372 * q * q - 20 * Math.sin(q * 9)]; if (mk > 0) { const [mx, my] = mp(mk), fl = .35 + .65 * Math.abs(Math.sin(t * 22)); o += [1, 2, 3, 4].map((i) => { const q = mk - i * .05; return q > 0 ? C(mp(q)[0], mp(q)[1], 6, WH, 'opacity=".8"') : ''; }).join('') + G(mx, my, `<g transform="scale(${fl.toFixed(2)} 1)">` + el(-20, -8, 21, 15, WH) + el(20, -8, 21, 15, WH) + el(-14, 12, 14, 11, ASH) + el(14, 12, 14, 11, ASH) + '</g>' + R(-5, -20, 10, 42, 5, INK) + P('M-2 -20 l-9 -14 M2 -20 l9 -14', INK, 4), 1.5, 14 * sin(t, 1)); }
    return o; }),
  /* القفل يتغيّر أول، وبعده الحسابات تشبك واحداً واحداً، والمفتاح الجديد في جيبه */
  changelock: act((c, u) => { const {t, d, p, S} = c, O = c.at('كلمة|Set', d * .24), Nw = c.at('جديدة|new', d * .32), F1 = c.at('أول|first', d * .37), Th = c.at('وبعدها|then', d * .48), Cn = c.at('اربط|connect', d * .57), Kp = Math.min(c.at('ولا|And', d * .75), d - 1.6), GY = 1396, LX = 304, LY = 834, OX = 826, s = 1.2;
    let o = R(30, GY, 1020, 12, 6, p.soft);
    // اللوحة: رزّة القفل فوق، والمقابس تحت
    const live = t > F1 + .12; o += R(44, 634, 512, GY - 634, 34, INK) + R(66, 1040, 468, 8, 4, p.vivid, 'opacity=".55"') + R(LX - 104, 676, 208, 34, 12, STEEL) + ring(LX, 722, 24, 15, STEEL);
    const tg = (x: number, y: number, a: string, z: string, k: number, col: string) => { const w = S(a, z), q = width(w, 50) + 50; return k <= 0 ? '' : G(x, y, R(-q / 2, -41, q, 82, 22, col, `stroke="${p.light}" stroke-width="8"`) + u(0, 0, T(0, 17, w, 50, WH)), k, -5); };
    for (let i = 0; i < 4; i++) { const a = Cn + i * Math.min(.36, (Kp - Cn - .1) / 4), k = b(t, a, .34), lit = live ? GREEN : LEAD, x = 124 + i * 117, py = lerp(1330, 1236, k), sw = 3 * sin(t, .7, i) * (1 - cl(k)); o += R(x - 48, 1084, 96, 78, 16, live ? p.light : STEEL) + [-1, 1].map((v) => R(x + v * 18 - 6, 1104, 12, 32, 6, INK)).join('') + C(x, 1064, 9, t > a + .2 ? GREEN : live ? GOLD : lit) + P(`M${x} ${py + 40} Q${x + 14 + sw * 3} ${GY - 10} ${x - 26} ${GY + 6}`, p.vivid, 12) + G(x, py, R(-24, -104, 13, 54, 3, GOLD) + R(11, -104, 13, 54, 3, GOLD) + R(-34, -76, 68, 44, 12, p.vivid) + u(0, 0, acct(i, 52, t > a + .1 ? 1 : 0)), 1, sw) + spark(x, 1122, (t - a - .16) / .4, GOLD, 54, 84, 10); }
    // القفل القديم ومعه نسخ المفتاح يطيرون للزبالة
    const BX = 648, fk = cl((t - O - .08) / .5), wob = t < O ? 3.5 * sin(t, 1.1) : 0; const old = padlock(LEAD, STEEL, INK, t > O ? 1 : 0) + D('M-60 96 l22 -30 l14 20 l20 -34', 'none', `stroke="${INK}" stroke-width="6" opacity=".45"`) + ring(0, 146, 26, 10, STEEL) + [[-46, 24], [-2, 4], [44, -20]].map(([x, r], i) => G(x, 128, G(0, 62, key(t + i, {len: 330, mood: t > O ? 'dead' : 'smug', side: i % 2 ? 1 : -1, f: t > O + .3 ? STEEL : GOLD, d: t > O + .3 ? LEAD : RUST}, r + 8 * sin(t, 1.1, i)), .4), 1, r + 8 * sin(t, 1.1, i))).join('');
    if (fk < 1) o += G(lerp(LX, BX, fk), lerp(LY, 1290, fk * fk) - 130 * Math.sin(fk * Math.PI), old, lerp(1.12, .5, fk), wob + 220 * fk);
    if (fk > .82) o += `<clipPath id="kb"><rect x="${BX - 130}" y="1040" width="260" height="200"/></clipPath><g clip-path="url(#kb)">` + G(BX - 26, 1196, G(0, 40, key(t, {len: 300, mood: 'dead', f: STEEL, d: LEAD}, -16), .42), 1, -16) + G(BX + 32, 1190, G(0, 40, key(t, {len: 300, mood: 'dead', f: STEEL, d: LEAD, side: -1}, 18), .42), 1, 18) + '</g>';
    o += D(`M${BX - 74} 1246 H${BX + 74} L${BX + 60} ${GY} H${BX - 60}Z`, p.vivid) + [-36, 0, 36].map((v) => P(`M${BX + v * 1.1} 1286 L${BX + v} ${GY - 26}`, INK, 8, 'opacity=".35"')).join('') + R(BX - 84, 1228, 168, 30, 12, WH, `stroke="${INK}" stroke-width="7"`);
    // الجديد يقفل بصوت
    const nk = cl((t - Nw) / Math.max(.2, F1 - Nw)), shut = cl((t - F1) / .12), pop = 1 + .1 * Math.exp(-Math.max(0, t - F1) * 7) * (t > F1 ? 1 : 0); if (t > Nw) o += G(LX, lerp(730, LY, 1 - (1 - nk) ** 3), padlock(GREEN, STEEL, WH, 1 - shut), 1.12 * pop * lerp(.35, 1, e(nk, 0, .7)), lerp(-24, 0, nk)) + spark(LX, LY + 40, (t - F1) / .5, GOLD, 170, 226, 14);
    o += tg(112, 700, 'أول', 'First', b(t, F1, .35), RED) + tg(116, 1002, 'وبعدها', 'Then', b(t, Th, .35), RED);
    // ثلاث أيادٍ تطلب المفتاح الجديد
    const beg = e(t, Kp, .4), H: [Arm, number, number][] = [['art', 806, 0], ['emp', 1010, 1], ['cuz', 1210, 2]]; o += H.map(([w, y, i]) => { const k = e(t, Kp + i * .12, .4); return k > 0 ? limb(w, 1, 1240, y + 30, lerp(1200, 1026, k) + 10 * sin(t, 1.4, i), y + 8 * sin(t, 1.1, i * 2), false, 0, t, i, .72) : ''; }).join('');
    // صاحب المتجر: يحمل الجديد ثم يخبّيه في جيب مريلته
    const hold = e(t, Math.max(Nw, O + .6), .35), hide = io(t, Kp + .1, .45), wv = 4 * sin(t, .8), k0 = hold * (1 - hide), rc = io(t, O - .55, .4) * (1 - io(t, O + .1, .35)), th = 1 - io(t, O - .55, .3), hp: [number, number] = [lerp(lerp(lerp(lerp(-132, -30, th), -356, rc), -166, hold), -40, hide), lerp(lerp(lerp(lerp(-214, -392 + 4 * sin(t, 1.2), th), -410, rc), -404, hold) + wv * hold, -214, hide)], hs: [number, number] = [lerp(124, 152, hide), lerp(-200, -368, hide)];
    const l: Look = hide > .4 ? {x: 1, y: .1, mouth: 'grin', brow: 1} : t < F1 + .3 ? {x: -1, y: t < O - .5 ? .3 : .1, mouth: t > F1 ? 'grin' : t < O - .5 ? 'worry' : 'smile', brow: 1} : t > Cn - .2 ? {x: -1, y: .8, mouth: 'smile'} : {x: -.4, mouth: 'smile'};
    const kx = lerp(hp[0], 0, hide), ky = lerp(hp[1] - 86, -292, hide), nw = hold > 0 ? G(kx, ky, key(t, {len: 330, mood: hide > .4 ? 'grin' : 'smile', x: hide > .4 ? .8 : -.6, up: .6, dot: GREEN, side: -1}, -8 * k0), .44 * hold, -8 * k0) : '';
    o += G(OX, GY, boss(c, t, 0, l) + (hide > .5 ? '<clipPath id="pk"><rect x="-90" y="-420" width="180" height="186"/></clipPath><g clip-path="url(#pk)">' + nw + '</g>' + R(-52, -256, 104, 70, 14, INK) + R(-52, -256, 104, 70, 14, 'none', `stroke="${p.soft}" stroke-width="6"`) : '') + sleeves(c, [hp, hs], 1) + (hide > .5 ? '' : nw) + sleeves(c, [hp, hs], 2) + (hide > .2 ? palm(hs[0], hs[1] + 14, .6 * hide, 12 + 7 * sin(t, 1.3)) : ''), s);
    return o; }),
  /* الختام: صاحب المتجر حاضن المفتاح، والفريق يشتغل ورا الزجاج */
  keyposter: act((c, u) => { const {t, d, p} = c, Wk = Math.max(.35, c.at('الشغل|work', d * .18)), K1 = c.at('المفتاح|key', d * .42), Ln = Math.min(c.at('لنوميا|Lynomia', d * .7), d - .8), GY = 1285, OX = 856, s = 1.2, hug = io(t, K1 - .25, .45), sq = 1 + .012 * sin(t, .5), ty = 1096, H0 = 612;
    // الغرفة الزجاجية وفيها الثلاثة أنفسهم
    let o = C(OX - 60, 950, 316, p.light, 'opacity=".3"') + R(-60, H0, 636, GY - H0, 10, INK) + R(-60, H0 + 22, 614, GY - H0 - 22, 0, p.light) + '<clipPath id="kr"><rect x="-60" y="634" width="614" height="651"/></clipPath><g clip-path="url(#kr)">';
    o += [0, 1, 2, 3].map((i) => R(-3 + i * 139, 634, 139, 134, 0, i % 2 ? WH : p.vivid, `opacity="${i % 2 ? .55 : .3}"`) + u(66 + i * 139, 701, acct(i, 48), 1 + .13 * Math.sin(cl((t - Ln - i * .09) / .35) * Math.PI))).join('');
    const B8 = (ph: number) => GY + 24 - 5 * Math.abs(sin(t, .8, ph)), mt = (w: Who, x: number, l: Look, ph: number) => G(x, B8(ph), mate(w, t + ph, 0, l, true), .84), hd = (w: Who, x: number, h: ([number, number] | null)[], ph: number, part: number) => G(x, B8(ph), paws(w, h, part), .84);
    o += mt('cuz', 108, {mouth: 'grin', x: 1, y: .4}, 0) + mt('emp', 282, {mouth: 'smile', x: 0, y: 1}, 1) + mt('art', 456, {mouth: 'grin', x: -1, y: .4}, 2);
    o += R(-60, ty, 614, 26, 0, WOOD) + R(-60, ty + 26, 614, 10, 0, BARK) + R(-60, ty + 36, 614, GY - ty - 36, 0, p.vivid) + [0, 1, 2].map((i) => R(8 + i * 180, ty + 62, 164, GY - ty - 84, 12, WH, 'opacity=".28"')).join('');
    // على الطاولة: المنشور بين أيديهم، والفانوس والصبّارة
    const ck = b(t, Wk, .4), cw = .72 + .28 * ck; o += G(48, ty - 118, fanous(t, 1), .62) + G(512, ty, cactus(t, 1), .76) + hd('cuz', 108, [null, [66, -246]], 0, 1) + hd('art', 456, [[-60, -246], null], 2, 1);
    o += G(282, 1024 + 3 * sin(t, .8), post(c, u, {face: 'grin'}), .335 * cw, -2 + 2 * sin(t, .6)) + hd('cuz', 108, [null, [66, -246]], 0, 2) + hd('art', 456, [[-60, -246], null], 2, 2) + '</g>';
    o += R(-60, 768, 620, 12, 0, INK) + [1, 2, 3].map((i) => R(-8 + i * 139, 626, 10, 148, 0, INK)).join('') + P('M180 856 L216 794 M180 906 L246 794', WH, 11, 'opacity=".9"');
    // هو والمفتاح
    o += R(0, GY - 4, 1080, 14, 7, INK) + G(OX, GY, boss(c, t, 0, {x: -.6, y: .2, eyes: hug > .5 ? 'calm' : 'dot', mouth: 'smile'}), s);
    const kx = lerp(640, 690, hug), ky = 752; o += G(kx, ky, key(t, {len: 510, mood: t > K1 ? 'grin' : 'smile', x: .7, up: .8, dot: GREEN, side: 1}, 4 * hug), .98 * sq, 4 * hug) + G(OX, GY, sleeves(c, [[lerp(-190, -186, hug), -300], [lerp(30, -92, hug), lerp(-240, -262, hug)]]), s);
    return o + spark(kx, ky, (t - K1) / .5, WH, 150, 210, 14); }),
};
