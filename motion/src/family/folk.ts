/* أهل المشاهد: صاحب المتجر (رأس، وجذع، وواقف كامل) وقطّه، وكرتونة بوجه، وفقاعة تمشي. يستعملها كل من يحتاج بطلاً يعود من فيديو إلى آخر.
   ألوان الثياب من هوية المشروع c.p، والملامح عامة لا تشبه أحداً. */
import {R, C, D, P, G, lerp, sin, type Ctx} from './kit';
import {RED, GREEN, GOLD, WOOD, SKIN} from './goods';
export const WH = '#fff', HAIR = '#2B2320', TAN = '#D9A56F', NECK = '#E3B388', KRAFT = '#C28842', TAPE = '#F2D3A0', CREAM = '#FFF3D2', ASH = '#D5DDEB', STEEL = '#AFBCD2', LEAD = '#8E9DB8', RUST = '#C98A12';
export const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) / 255; };
/** حبر أو أبيض: أيّهما يُقرأ فوق لون الهوية هذا. */
export const over = (c: Ctx, bg: string) => lum(bg) > .52 ? c.p.ink : WH;
export const trou = (c: Ctx) => lum(c.bg) < .45 ? c.p.soft : c.p.ink;
export const X = (c: Ctx, x: number) => c.en ? 1080 - x : x;
/** يعكس رسمة لها اتجاه في النسخة الإنجليزية. */
export const F = (c: Ctx, s: string) => c.en ? `<g transform="scale(-1 1)">${s}</g>` : s;
export const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
export const drop = (w: number, h: number, r: number) => R(-w / 2 + 7, -h / 2 + 10, w, h, r, '#000', 'opacity=".14"');
export type Look = {x?: number; y?: number; eyes?: 'wide' | 'dot' | 'calm'; mouth?: 'smile' | 'grin' | 'worry' | 'oh'; brow?: number; cap?: boolean};
/** رأس صاحب المتجر: المرساة مركز الوجه ونصف عرضه ١٠٠. ملامح عامة لا تشبه أحداً. */
export const head = (t: number, {x = 0, y = 0, eyes = 'dot', mouth = 'smile', brow = 0, cap = true}: Look = {}) => { const shut = (t + .9) % 3.3 < .12 ? .12 : 1;
  return [-1, 1].map((s) => C(s * 99, 14, 22, SKIN)).join('') + D('M-98 -52 A98 24 0 0 0 98 -52 V26 C98 92 54 128 0 128 C-54 128 -98 92 -98 26Z', SKIN) + (cap ? D('M-98 0 V-40 C-98 -110 98 -110 98 -40 V0Z', SKIN) : '')
    + D(`M-105 ${cap ? -72 : -46} C-108 -10 -105 12 -101 28 C-98 100 -56 137 0 137 C56 137 98 100 101 28 C105 12 108 -10 105 ${cap ? -72 : -46} L90 ${cap ? -66 : -40} C92 0 92 40 62 47 C40 50 24 40 0 40 C-24 40 -40 50 -62 47 C-92 40 -92 0 -90 ${cap ? -66 : -40}Z`, HAIR)
    + ({smile: P('M-26 74 q26 24 52 0', SKIN, 10), grin: D('M-34 66 H34 C30 104 -30 104 -34 66Z', WH), worry: P('M-28 84 q9 -14 18 0 t18 0 t18 0', SKIN, 9), oh: `<ellipse cx="0" cy="82" rx="15" ry="19" fill="${SKIN}"/>`})[mouth]
    + P('M-2 -2 q-13 24 6 26', TAN, 8)
    + [-1, 1].map((s) => eyes === 'calm' ? P(`M${s * 42 - 17} -14 q17 17 34 0`, HAIR, 8) : `<g transform="translate(${s * 42} -14) scale(1 ${shut})">` + (eyes === 'wide' ? C(0, 0, 25, WH) : '') + C(x * (eyes === 'wide' ? 13 : 6), y * (eyes === 'wide' ? 13 : 5), 11, HAIR) + '</g>').join('')
    + (brow < 0 ? [] : [-1, 1]).map((s) => P(`M${s * 24} ${-48 - brow * 4} q${s * 20} ${-10 - brow * 6} ${s * 42} ${2 + brow * 8}`, HAIR, 9)).join('') + (cap ? hair : ''); };
export const hair = D('M-107 -30 C-122 -104 -84 -146 -18 -146 C34 -156 122 -128 107 -30 C102 -44 98 -54 90 -62 C44 -58 4 -68 -30 -88 C-46 -72 -70 -60 -92 -56 C-100 -48 -104 -40 -107 -30Z', HAIR);
export const torso = (c: Ctx, h: number) => R(-40, 92, 80, 84, 30, NECK) + D(`M-182 ${h} V244 C-182 178 -128 152 -56 140 H56 C128 152 182 178 182 244 V${h}Z`, c.p.pop) + D('M-58 138 L0 200 L58 138 L38 126 L0 162 L-38 126Z', WH);
/** كفّ مفتوحة: المرساة المعصم، والأصابع لفوق. */
export const palm = (x: number, y: number, k: number, r: number) => G(x, y, P('M-19 -56 L-26 -92 M-7 -62 L-9 -106 M7 -62 L9 -104 M19 -56 L26 -88', SKIN, 14) + P('M-20 -26 L-48 -52', SKIN, 16) + R(-28, -70, 56, 74, 24, SKIN), k, r);
/** قطّ يمشي لليسار وفي فمه ورقة. المرساة على الأرض تحت بطنه. */
export const cat = (c: Ctx, t: number, walk: number, mouth: string) => { const leg = (x: number, ph: number, q: string) => G(x, -84, P('M0 0 V62', q, 32) + R(-26, 60, 44, 24, 12, q), 1, 22 * walk * sin(t, 1.5, ph)), bob = 4 * walk * Math.abs(sin(t, 1.5));
  return F(c, G(104, -118, P('M0 0 C54 -4 78 -48 58 -96 C46 -128 72 -150 96 -138', GOLD, 28) + P('M60 -92 l4 12 M36 -26 l10 12', RUST, 10), 1, 7 * sin(t, .8)) + leg(-56, 1.6, RUST) + leg(82, 4.4, RUST) + G(0, -bob, D('M-88 -150 C-60 -188 72 -192 114 -160 C138 -138 132 -76 98 -68 H-62 C-104 -70 -112 -122 -88 -150Z', GOLD) + P('M-14 -176 v28 M22 -180 v32 M58 -176 v28', RUST, 13)) + leg(-32, 0, GOLD) + leg(60, 3.1, GOLD))
    + G(c.en ? 132 : -132, -176 - bob, mouth) + F(c, G(-120, -198 - bob, D('M-60 -22 L-52 -88 L-8 -50Z M60 -22 L52 -88 L8 -50Z', GOLD) + D('M-50 -40 L-46 -70 L-24 -50Z M50 -40 L46 -70 L24 -50Z', RUST) + `<ellipse cx="0" cy="0" rx="68" ry="56" fill="${GOLD}"/>` + P('M-6 -52 v18 M12 -52 v22 M30 -48 v18', RUST, 9) + P('M-46 -6 q14 -16 28 0 M10 -6 q14 -16 28 0', HAIR, 8) + `<ellipse cx="-8" cy="26" rx="32" ry="20" fill="${WH}"/>` + D('M-18 12 H2 L-8 24Z', HAIR) + P('M18 22 l40 -8 M18 32 l40 4 M-34 22 l-40 -8 M-34 32 l-40 4', WH, 4), 1, 3 * sin(t, .75))); };
export type Box = {arms?: number; leg?: number; look?: number; calm?: boolean; step?: number; tag?: string};
/** كرتونة بوجه ورجلين، والمرساة على الأرض. arms من ٠ نازلة إلى ١ تلوّح، و-1 بلا يدين. */
export const pal = (c: Ctx, w: number, h: number, tape: string, t: number, {arms = 0, leg = 44, look = 0, calm = false, step = 0, tag = ''}: Box = {}) => { const y = -h - leg, k = c.ink, q = [-1, 1];
  return (leg ? q.map((s) => { const a = step * 18 * sin(t, 1.7, s * 1.57); return P(`M${s * w * .2} ${-leg - 6} L${s * w * .2 + a} -9`, k, 14) + R(s * w * .2 + a - (c.en ? 11 : 25), -17, 36, 17, 8, k); }).join('') : '')
    + (arms < 0 ? [] : q).map((s) => P(`M${s * (w / 2 - 6)} ${y + h * .56} Q${s * (w / 2 + 36)} ${y + h * lerp(.8, .62, arms)} ${s * (w / 2 + lerp(12, 42, arms))} ${y + h * lerp(.98, .04, arms) + arms * 9 * sin(t, 2.2, s)}`, k, 13)).join('')
    + R(-w / 2, y, w, h, 16, WOOD) + D(`M${w / 2 - w * .13} ${y} H${w / 2 - 16} q16 0 16 16 V${y + h - 16} q0 16 -16 16 H${w / 2 - w * .13}Z`, KRAFT) + R(-w * .12, y, w * .24, h * .32, 0, tape)
    + (calm ? q.map((s) => P(`M${s * w * .16 - w * .06} ${y + h * .55} q${w * .06} ${h * .07} ${w * .12} 0`, HAIR, 7)).join('') : q.map((s) => C(s * w * .16 + look * w * .035, y + h * .55, w * .046, HAIR)).join('')) + P(`M${-w * .08 + look * w * .03} ${y + h * .69} q${w * .08} ${h * .11} ${w * .16} 0`, HAIR, 7) + q.map((s) => C(s * w * .29, y + h * .68, w * .05, RED, 'opacity=".3"')).join('') + tag; };
/** كرتونة طلب المحادثة: لاصقها أخضر وعليها فقاعة صغيرة، وتبقى نفسها من الصفّ إلى المتجر. */
export const hero = (c: Ctx, w: number, h: number, t: number, o: Box = {}) => pal(c, w, h, GREEN, t, {...o, tag: F(c, G(-w * .36, -h - (o.leg ?? 44) + h * .05, R(-34, -27, 68, 54, 22, GREEN, `stroke="${WH}" stroke-width="6"`) + D('M-20 20 L-30 44 L6 24Z', GREEN) + [-1, 0, 1].map((i) => C(i * 17, 0, 6, WH)).join(''), w / 190))});
/** طلب المحادثة: فقاعة خضراء برجلين. */
export const chatty = (c: Ctx, w: number, h: number, t: number, look = 0, step = 0) => { const L = 44, y = -h - L, k = c.ink, q = [-1, 1]; return q.map((s) => { const a = step * 18 * sin(t, 1.7, s * 1.57); return P(`M${s * w * .18} ${-L - 6} L${s * w * .18 + a} -9`, k, 14) + R(s * w * .18 + a - (c.en ? 11 : 25), -17, 36, 17, 8, k); }).join('') + R(-w / 2, y, w, h, 46, GREEN) + F(c, D(`M${w * .16} ${y + 10} L${w * .52} ${y - 34} L${w * .44} ${y + h * .4}Z`, GREEN)) + q.map((s) => C(s * w * .17 + look * 8, y + h * .45, w * .055, WH)).join('') + P(`M${-w * .1 + look * 8} ${y + h * .63} q${w * .1} ${h * .16} ${w * .2} 0`, WH, 9); };
/** ذراعا الواقف: part 1 الكمّان وحدهما، و2 الكفّان وحدهما، ليمرّ المحمول بينهما. */
export const sleeves = (c: Ctx, hands: [number, number][], part = 0) => hands.map(([x, y], i) => { const s = i ? 1 : -1; return (part < 2 ? P(`M${s * 84} -358 Q${s * 140 + (x - s * 120) * .3} ${(y - 358) / 2 + 40} ${x} ${y}`, c.p.pop, 46) : '') + (part === 1 ? '' : C(x, y, 27, SKIN)); }).join('');
/** صاحب المتجر واقفاً بلا ذراعين: القدمان على المرساة وطوله ٥٦٠. */
export const boss = (c: Ctx, t: number, walk: number, l: Look) => { const q = trou(c), by = -walk * 8 * Math.abs(sin(t, 1.7));
  return [-1, 1].map((s) => G(s * 34, -200, P('M0 0 V166', q, 58) + D(c.en ? 'M-30 170 H8 q28 4 28 30 H-30Z' : 'M30 170 H-8 q-28 4 -28 30 H30Z', c.ink), 1, s * walk * 16 * sin(t, 1.7))).join('') + G(0, by, D('M-100 -176 V-330 C-100 -396 -54 -412 0 -412 C54 -412 100 -396 100 -330 V-176Z', c.p.pop) + D('M-34 -412 L0 -366 L34 -412Z', WH) + D('M-64 -176 V-322 H64 V-176Z', c.p.ink) + P('M-52 -318 L-46 -396 M52 -318 L46 -396', c.p.ink, 12) + R(-34, -262, 68, 44, 8, 'none', `stroke="${c.p.soft}" stroke-width="6"`)
    + G(0, -478, head(t, l), .56)); };
/** القطّ نفسه نايم: المرساة أسفله. */
export const nap = (c: Ctx, t: number) => F(c, G(0, 0, D('M-128 0 C-150 -92 -58 -132 34 -124 C126 -114 156 -52 140 0Z', GOLD) + P('M18 -122 v30 M54 -118 v32 M90 -102 v28', RUST, 13) + P('M126 -16 C70 12 -10 8 -52 -8', RUST, 28), 1 + .012 * sin(t, .4))
  + G(-92, -58 + 1.5 * sin(t, .4), D('M-60 -22 L-54 -86 L-10 -48Z M58 -22 L50 -86 L8 -48Z', GOLD) + D('M-49 -40 L-46 -68 L-25 -48Z M47 -40 L43 -68 L23 -48Z', RUST) + `<ellipse cx="0" cy="0" rx="66" ry="54" fill="${GOLD}"/>` + P('M-14 -50 v16 M2 -52 v20 M18 -50 v16', RUST, 8) + P('M-44 -6 q14 14 28 0 M10 -6 q14 14 28 0', HAIR, 8) + `<ellipse cx="-6" cy="24" rx="30" ry="18" fill="${WH}"/>` + D('M-15 11 H3 L-6 22Z', HAIR), 1, -4));
