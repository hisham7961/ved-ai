/* عدّة رسومات المنتجات التقنية: نوافذ وأظرف وأجراس وأجهزة. توضيح مرسوم، لا صورة شاشة حقيقية. */
import {R, C, D, P, T, G, b, cl, lerp, sin, width} from './kit';
import {GOLD, RED, GREEN, SKIN} from './goods';
export const NAVY = '#0A2846', BLUE = '#1C59A4', SKY = '#8FB4DC', MIST = '#DCE7F4', WH = '#FFFFFF', AMBER = '#C98A12';
/** قرص أزرق خلف المشهد: يحمل الأشخاص والأدوات الداكنة على الأرضية الكحلية. */
export const disc = (y = 990, r = 400, c = BLUE) => C(540, y, r, c);
/** نافذة متصفّح مرساتها المركز. */
export const win = (w: number, h: number, url = '', inner = '', k = BLUE) => R(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 30, k) + R(-w / 2, -h / 2, w, h, 24, WH) + D(`M${-w / 2} ${-h / 2 + 62} V${-h / 2 + 24} q0 -24 24 -24 H${w / 2 - 24} q24 0 24 24 V${-h / 2 + 62}Z`, k)
  + [RED, GOLD, GREEN].map((q, i) => C(-w / 2 + 34 + i * 28, -h / 2 + 31, 8.5, q)).join('') + R(-w / 2 + 130, -h / 2 + 12, w - 166, 38, 19, WH) + (url ? T(48, -h / 2 + 41, url, 27, NAVY) : '') + inner;
/** ظرف: open من ٠ مغلق إلى ١ مفتوح. */
export const env = (w: number, c: string, open = 0, inside = '', fold = '#0A2846') => { const h = w * .64, x = -w / 2, y = -h / 2, tip = lerp(y + h * .56, y - h * .46, open); const flap = D(`M${x + w * .02} ${y + 5} L0 ${tip} L${x + w * .98} ${y + 5}Z`, c) + P(`M${x + w * .03} ${y + 6} L0 ${tip} L${x + w * .97} ${y + 6}`, fold, w * .022, 'opacity=".45"');
  return (open > .5 ? flap : '') + (open > .5 ? inside : '') + R(x, y, w, h, w * .05, c) + P(`M${x + w * .03} ${y + h - 6} L${-w * .1} ${y + h * .48} M${x + w * .97} ${y + h - 6} L${w * .1} ${y + h * .48}`, fold, w * .018, 'opacity=".3"') + (open > .5 ? P(`M${x + w * .03} ${y + 6} L0 ${y + h * .56} L${x + w * .97} ${y + 6}`, fold, w * .022, 'opacity=".45"') : flap); };
export const bell = (c: string, t = 0, ring = 0) => G(0, -90, G(0, 90, C(12 * ring * Math.sin(t * 26), 66, 18, c) + D('M-64 46 C-46 26 -50 -4 -46 -28 C-40 -66 -22 -80 0 -80 C22 -80 40 -66 46 -28 C50 -4 46 26 64 46Z', c) + R(-74, 40, 148, 18, 9, c) + C(0, -86, 13, c)), 1, ring * 13 * Math.sin(t * 26));
export const coin = (x: number, y: number, r = 34, sq = 1) => `<g transform="translate(${x} ${y}) scale(${sq} 1)">` + C(0, 0, r, GOLD) + C(0, 0, r * .68, 'none', `stroke="${AMBER}" stroke-width="${r * .16}"`) + '</g>';
/** قفل: open من ٠ مغلق إلى ١ مفتوح. */
export const lock = (c: string, open = 0, hole = WH) => P(`M-46 -8 V${-50 - 30 * open} C-46 ${-118 - 30 * open} 46 ${-118 - 30 * open} 46 ${-50 - 30 * open} V${open > .1 ? -44 - 30 * open : -8}`, SKY, 20) + R(-78, -18, 156, 128, 24, c) + C(0, 36, 18, hole) + R(-8, 38, 16, 42, 7, hole);
/** خزانة خادم: كل صف وعليه ضوؤه. */
export const rackbox = (w: number, n: number, c: string, face: string, t = 0, on1 = 1) => { const h = n * 74 + 24; return R(-w / 2, -h / 2, w, h, 18, c) + Array.from({length: n}, (_, i) => { const y = -h / 2 + 18 + i * 74; return R(-w / 2 + 16, y, w - 32, 60, 10, face) + [0, 1, 2].map((k) => R(-w / 2 + 34 + k * 26, y + 18, 14, 24, 4, c)).join('') + C(w / 2 - 48, y + 30, 9, on1 ? (sin(t, .8, i * 1.7 + 1) > -.4 ? GREEN : '#BFE8CC') : '#9AA9BC') + C(w / 2 - 78, y + 30, 9, on1 ? GOLD : '#9AA9BC'); }).join(''); };
export const cursor = (x: number, y: number, s = 1, press = 0) => G(x, y, D('M0 0 V62 L15 48 L25 72 L37 67 L27 43 L47 42Z', WH, `stroke="${NAVY}" stroke-width="6" stroke-linejoin="round"`), s * (1 - .14 * press));
/** رأس وكتفان داخل دائرة. */
export const face = (r: number, shirt: string, hair = '#2B2320', bg = WH) => { const k = r / 100; return C(0, 0, r, bg) + G(0, r * .2, C(0, -42, 34, SKIN) + D('M-60 66 C-60 -4 60 -4 60 66 C40 84 -40 84 -60 66Z', shirt) + D('M-34 -46 C-34 -92 34 -92 34 -46 C18 -64 -18 -64 -34 -46Z', hair), k); };
/** هاتف: inner يُرسم داخل الشاشة، والمرساة المركز. */
export const phone = (w: number, h: number, inner = '', k = NAVY, scr = WH) => R(-w / 2, -h / 2, w, h, 52, k) + R(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 38, scr) + R(-54, -h / 2 + 28, 108, 20, 10, k) + inner;
/** تقويم صغير: day نص اليوم. */
export const cal = (w: number, h: number, c: string, inner = '') => R(-w / 2, -h / 2, w, h, 24, WH) + D(`M${-w / 2} ${-h / 2 + 84} V${-h / 2 + 24} q0 -24 24 -24 H${w / 2 - 24} q24 0 24 24 V${-h / 2 + 84}Z`, c) + [-1, 1].map((s) => R(s * w * .26 - 9, -h / 2 - 22, 18, 52, 9, SKY)).join('') + inner;
export const gauge = (r: number, k: number, c: string) => P(`M${-r} 0 A${r} ${r} 0 0 1 ${r} 0`, MIST, r * .26) + P(`M${-r} 0 A${r} ${r} 0 0 1 ${r} 0`, c, r * .26, `pathLength="1" stroke-dasharray="${cl(k)} 2"`) + G(0, 0, D(`M-9 0 L0 ${-r * .74} L9 0Z`, NAVY), 1, -90 + 180 * cl(k)) + C(0, 0, r * .14, NAVY);
/** لوحة اسم نطاق معلّقة. */
export const plate = (s: string, c: string, fg = WH, z = 74, w = 0) => { const q = w || width(s, z) + 90; return R(-q / 2, -z * .95, q, z * 1.9, 22, c) + R(-q / 2 + 12, -z * .95 + 12, q - 24, z * 1.9 - 24, 13, 'none', `stroke="${fg}" stroke-width="4" opacity=".55"`) + T(0, z * .34, s, z, fg); };
export const ringq = (x: number, y: number, k: number, bg: string, fg: string, s: string, r = 58) => k <= 0 ? '' : G(x, y, C(0, 0, r, bg) + T(0, r * .42, s, r * 1.25, fg), k);
export const glow = (x: number, y: number, r: number, c: string, op = .2) => C(x, y, r, c, `opacity="${op.toFixed(3)}"`) + C(x, y, r * .72, c, `opacity="${op.toFixed(3)}"`);
export const spark = (x: number, y: number, k: number, c: string, r0 = 70, r1 = 120, n = 10) => k <= 0 || k >= 1 ? '' : Array.from({length: n}, (_, i) => { const a = i / n * 6.283, q = lerp(r0, r1, k); return P(`M${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)} L${(x + (q + 26 * (1 - k)) * Math.cos(a)).toFixed(1)} ${(y + (q + 26 * (1 - k)) * Math.sin(a)).toFixed(1)}`, c, 9 * (1 - k) + 2); }).join('');
/** عربة تسوّق: المرساة منتصف السلة. load يُرسم خلف الشبك. */
export const cart = (c: string, load = '', t = 0, roll = 0) => P('M-232 -170 H-176 L-112 92 H128', c, 20) + load + D('M-160 -112 H176 L140 44 H-122Z', WH, `opacity=".28"`) + P('M-160 -112 H176 L140 44 H-122Z M-76 -112 L-62 44 M8 -112 V44 M92 -112 L78 44 M-140 -34 H158', c, 11) + [-72, 98].map((x) => G(x, 138, C(0, 0, 30, c) + C(0, 0, 12, WH) + R(-3, -26, 6, 14, 3, WH), 1, t * roll * 260)).join('');
/** شاحنة: المرساة على الأرض في الوسط، ومقدّمتها لليسار. */
export const truck = (c: string, cab: string, load: string, t = 0, roll = 0) => R(-120, -330, 380, 270, 18, c) + R(-104, -314, 348, 238, 10, WH, 'opacity=".94"') + load + D('M-130 -60 V-236 H-210 Q-236 -236 -250 -210 L-290 -136 V-60Z', cab) + D('M-152 -150 V-212 H-204 Q-216 -212 -222 -200 L-248 -150Z', '#DDF1FF') + R(-300, -72, 574, 26, 8, '#0A2846') + [-206, 20, 180].map((x) => G(x, -34, C(0, 0, 42, '#0A2846') + C(0, 0, 18, '#DCE7F4') + R(-4, -36, 8, 16, 3, '#DCE7F4'), 1, -t * roll * 300)).join('');
export const cloud = (x: number, y: number, s: number, c = WH, op = 1) => G(x, y, D('M-90 40 a44 44 0 0 1 6 -88 a62 62 0 0 1 116 -16 a50 50 0 0 1 62 104Z', c), s, 0, op);
export const plane = (c: string, d: string) => D('M-150 -10 L150 -96 L40 96 L-6 26Z', c) + D('M-6 26 L150 -96 L-40 6 L-34 92Z', d);
export {b};
