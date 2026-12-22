/* عدّة فيلم «يوم في المحل»: الساعة صاحبة الوجه، وصندوق الطلب الضاحك. يتقاسمها dayshop.ts وdayshop2.ts. دوالّ خالصة في الزمن. */
import {R, C, D, P, T, G, cl, lerp, sin, type Pal} from './kit';
import {RED, GOLD, WOOD} from './goods';
import {WH, HAIR, KRAFT, TAPE, ASH, STEEL, RUST} from './folk';
export type Clock = {mood?: 'guilty' | 'happy' | 'calm' | 'oh'; hands?: [number, number]; marks?: number | number[]; legs?: 'none' | 'stand' | 'walk' | 'sit'; look?: [number, number]; num?: (n: number) => string; arms?: [number, number][]; limb?: string};
/** Clock. Anchor = centre of the dial, outer radius 210. Soles at y=+340 (legs 'stand'|'walk') or about +300 ('sit', dangling). hands = [hour°, minute°] clockwise from 12 (default: a moustache that follows the mood). marks = how many hours are in place, or a list of 0..11 (0 is twelve o'clock). num: pass c.N to get numerals (scene 0 does), otherwise bars. arms = where the gloves go, [[left x,y],[right x,y]]. limb = colour of legs and arms (default p.soft, visible on navy and on light). */
export const clocky = (p: Pal, t: number, {mood = 'happy', hands, marks = 12, legs = 'none', look = [0, 0], num, arms = [], limb = p.soft}: Clock = {}): string => {
  const here = (i: number) => typeof marks === 'number' ? i < marks : marks.includes(i), shut = (t + 1.7) % 3.7 < .12 ? .12 : 1, q = [-1, 1];
  const [h, m] = hands || ({guilty: [236, 124], happy: [294, 66], calm: [284, 76], oh: [306, 54]} as Record<string, [number, number]>)[mood];
  const shoe = (s: number) => D(`M-20 -18 H16 q2 0 2 6 V4 q0 14 -14 14 H-34 q-14 0 -14 -12 q0 -14 28 -12Z`, p.pop, `transform="scale(${s < 0 ? 1 : -1} 1)"`);
  const leg = legs === 'none' ? '' : q.map((s) => legs === 'sit' ? G(s * 58, 178, P(`M0 0 q${s * 16} 44 ${s * 6} 92`, limb, 17) + G(s * 6, 100, shoe(s)), 1, 7 * sin(t, .55, s)) : G(s * 58, 170, P('M0 0 V140', limb, 17) + G(0, 152, shoe(s)), 1, legs === 'walk' ? s * 20 * sin(t, 1.7) : 0)).join('');
  const arm = arms.map(([x, y], i) => { const s = i ? 1 : -1; return P(`M${s * 196} 30 Q${s * 262 + (x - s * 230) * .2} ${y * .5 + 70} ${x} ${y}`, limb, 17) + C(x, y, 25, WH, `stroke="${p.ink}" stroke-width="5"`); }).join('');
  const mark = Array.from({length: 12}, (_, i) => { const a = i * Math.PI / 6, on = here(i), r = 129, x = r * Math.sin(a), y = -r * Math.cos(a);
    return !on ? C(x, y, 5, STEEL) : num ? T(x, y + 17, num(i || 12), 50, p.ink) : G(0, 0, i % 3 ? R(-7, -150, 14, 34, 6, p.deep) : R(-10, -152, 20, 44, 8, p.ink), 1, i * 30); }).join('');
  const eye = q.map((s) => mood === 'calm' ? P(`M${s * 44 - 17} -36 q17 17 34 0`, p.ink, 9) : `<g transform="translate(${s * 44} -36) scale(1 ${shut})">` + C(0, 0, 27, ASH) + C(0, 0, 24, WH) + C(look[0] * 11, look[1] * 11, 14, p.ink) + '</g>').join('');
  const brow = q.map((s) => mood === 'guilty' ? P(`M${s * 22} -86 q${s * 22} 4 ${s * 42} 22`, p.ink, 10) : mood === 'oh' ? P(`M${s * 26} -84 q${s * 20} -14 ${s * 40} 0`, p.ink, 10) : '').join('');
  const mouth = ({guilty: P('M-26 66 q8 -13 17 0 t17 0 t17 0', p.ink, 9), happy: D('M-38 52 H38 C32 98 -32 98 -38 52Z', p.ink) + D('M-20 76 C-8 66 8 66 20 76 C10 88 -10 88 -20 76Z', RED), calm: P('M-24 60 q24 20 48 0', p.ink, 9), oh: `<ellipse cx="0" cy="68" rx="15" ry="19" fill="${p.ink}"/>`} as Record<string, string>)[mood];
  return leg + P('M-22 -196 C-26 -250 26 -250 22 -196', p.soft, 13) + C(0, 0, 210, p.soft) + C(0, 0, 198, p.ink) + C(0, 0, 166, WH) + D('M-140 88 A166 166 0 0 0 166 0 A166 166 0 0 0 140 -88 A176 176 0 0 1 -140 88Z', ASH, 'opacity=".6"')
    + mark + q.map((s) => C(s * 78, 28, 17, RED, 'opacity=".26"')).join('') + brow + eye + mouth
    + G(0, 14, D('M-9 6 L-5 -84 Q0 -94 5 -84 L9 6Z', GOLD), 1, m) + G(0, 14, D('M-13 6 L-7 -56 Q0 -68 7 -56 L13 6Z', GOLD), 1, h) + C(0, 14, 17, RUST) + C(0, 14, 9, GOLD) + arm; };
export type Grin = {gap?: number; gold?: number; look?: number | [number, number]; arms?: number};
const lip = (x: number) => { const s = (x + 272) / 544; return {y: -330 + 2 * s * (1 - s) * 104, a: Math.atan2(104 * 2 * (1 - 2 * s), 544) * 60 / Math.PI}; }, TX = (i: number) => (i - 4) * 56, TH = (i: number) => 128 - Math.abs(i - 4) * 9;
/** Centre of the missing tooth in the box's own coordinates (y already inside the mouth), its tilt and its height. */
export const GAP = {i: 5, x: TX(5), y: lip(TX(5)).y + TH(5) / 2 - 4, a: lip(TX(5)).a, h: TH(5)};
/** One tooth = a phone key with a dot. Anchor = its centre, 50 wide, h high. gold: gold key with a check instead of the dot. */
export const tooth = (p: Pal, h = GAP.h, gold = false): string => R(-25, -h / 2, 50, h, 13, gold ? RUST : STEEL) + R(-25, -h / 2, 50, h - 9, 13, gold ? GOLD : WH) + (gold ? P('M-12 -4 L-3 7 L13 -14', WH, 8) + P(`M-15 ${-h / 2 + 14} v18`, WH, 6, 'opacity=".8"') : C(0, -3, 11.5, p.ink));
/** Grinning order box. Anchor = middle of its base on the ground; 640 wide, 540 high, no legs. Nine key-teeth = the phone number in dots; tooth 5 is the missing one (see GAP). gap 0 → tooth in place, 1 → gone (between: it drops out). gold 0..1 → the gold tooth clicks in. look −1..1 or [x,y] moves the pupils. arms 0..1 adds little arms (0 none). */
export const grinbox = (p: Pal, t: number, {gap = 1, gold = 0, look = 0, arms = 0}: Grin = {}): string => {
  const [lx, ly] = typeof look === 'number' ? [look, 0] : look, shut = (t + .4) % 3.9 < .13 ? .1 : 1, q = [-1, 1], k = cl(gold), g = cl(gap);
  const teeth = Array.from({length: 9}, (_, i) => { const x = TX(i), {y, a} = lip(x), h = TH(i); if (i === GAP.i) return ''; return G(x, y + h / 2 - 4, tooth(p, h), 1, a); }).join('');
  const own = k > 0 || g >= 1 ? '' : G(GAP.x + 26 * g, GAP.y + 170 * g * g, tooth(p), 1, GAP.a + 50 * g, 1 - .9 * cl(g * 1.6 - .6)), au = k > 0 ? G(GAP.x, GAP.y + 26 * (1 - k), tooth(p, GAP.h, true), lerp(1.7, 1, k), GAP.a + 24 * (1 - k)) : '';
  return (arms > 0 ? q.map((s) => P(`M${s * 312} -230 Q${s * 390} ${lerp(-150, -240, arms)} ${s * lerp(350, 392, arms)} ${lerp(-90, -352, arms) + 8 * sin(t, 1.1, s)}`, HAIR, 18)).join('') : '')
    + R(-320, -540, 640, 540, 30, WOOD) + D('M250 -540 H290 q30 0 30 30 V-30 q0 30 -30 30 H250Z', KRAFT) + D('M-64 -540 H64 V-444 l-16 14 l-16 -14 l-16 14 l-16 -14 l-16 14 l-16 -14 l-16 14 l-16 -14Z', TAPE) + q.map((s) => C(s * 262, -330, 34, RED, 'opacity=".24"')).join('')
    + q.map((s) => `<g transform="translate(${s * 124} -404) scale(1 ${shut})">` + C(0, 0, 52, WH) + C(lx * 22, ly * 22, 25, HAIR) + C(lx * 22 - 8, ly * 22 - 9, 7, WH) + '</g>' + P(`M${s * 84} ${-478} q${s * 40} -26 ${s * 82} 4`, HAIR, 13)).join('')
    + D('M-272 -330 Q0 -226 272 -330 C262 -128 128 -52 0 -52 C-128 -52 -262 -128 -272 -330Z', HAIR) + D('M-128 -96 C-84 -156 84 -156 128 -96 C76 -62 -76 -62 -128 -96Z', RED) + teeth + own + P('M-284 -336 Q0 -228 284 -336', HAIR, 13) + au; };
// READY
