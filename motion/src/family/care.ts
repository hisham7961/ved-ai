/* رسومات العناية والتجميل المشتركة: عبوات بلا أسماء، ووجه بلا هوية، وباب يستلم الطلب. لا صورة منتج حقيقي هنا. */
import {R, C, D, P, T, G, b, io, e, cl, lerp, sin, chip, check, box, type Ctx} from './kit';
import {person, note, GOLD, SKIN, WOOD, BARK} from './goods';
const WH = '#FFFFFF';
export const HEART = 'M0 26 C-46 -6 -30 -40 0 -16 C30 -40 46 -6 0 26Z';
/** عبوات ارتفاعها نحو ٢٠٠، ومركزها الصفر، وقاعدتها عند ١٠٠. */
export const pot: Record<string, (c: string, d?: string) => string> = {
  tube: (c, d = WH) => D('M-50 -100 H50 L38 56 H-38Z', c) + R(-36, 54, 72, 46, 9, d) + R(-50, -106, 100, 14, 3, c) + R(-22, -62, 44, 70, 6, WH, 'opacity=".85"'),
  serum: (c, d = '#2B2320') => R(-46, -22, 92, 122, 18, c) + R(-15, -42, 30, 24, 3, WH) + R(-24, -100, 48, 62, 13, d) + R(-28, 14, 56, 48, 6, WH, 'opacity=".85"'),
  jar: (c, d = GOLD) => R(-66, 14, 132, 86, 18, c) + R(-72, -22, 144, 42, 10, d) + R(-34, 40, 68, 30, 5, WH, 'opacity=".85"'),
  lip: (c, d = '#2B2320') => D('M-17 -20 V-72 L17 -98 V-20Z', c) + R(-21, -24, 42, 40, 3, GOLD) + R(-27, 12, 54, 88, 6, d),
  compact: (c) => C(0, -36, 58, c) + C(0, -36, 45, '#DDF1F7') + P('M-20 -30 L6 -60', WH, 7) + C(0, 48, 58, c) + C(0, 48, 43, '#F19C9C'),
  wand: (c) => R(-16, -100, 32, 106, 14, c) + R(-16, 10, 32, 90, 14, c) + R(-16, 2, 32, 12, 0, GOLD),
  brush: (c) => R(-8, -10, 16, 110, 8, c) + R(-13, -26, 26, 30, 3, GOLD) + D('M-13 -26 C-44 -60 -18 -100 0 -104 C18 -100 44 -60 13 -26Z', '#F19C9C'),
  scent: (c) => R(-48, -20, 96, 120, 14, c) + R(-15, -44, 30, 26, 3, GOLD) + R(-26, -78, 52, 38, 8, '#2B2320') + R(-28, 18, 56, 40, 5, WH, 'opacity=".85"'),
  pills: (c) => R(-46, -34, 92, 134, 16, c) + R(-50, -72, 100, 42, 9, WH) + [-26, 0, 26].map((x) => P(`M${x} -64 V-40`, '#C9CFDD', 5)).join('') + R(-46, 6, 92, 52, 0, WH, 'opacity=".9"') + C(-14, 32, 10, c) + C(16, 32, 10, GOLD),
  wash: (c, d = WH) => R(-48, -26, 96, 126, 20, c) + R(-10, -58, 20, 34, 0, d) + P('M-4 -62 H-46 V-48', d, 14) + R(-28, 14, 56, 46, 6, WH, 'opacity=".85"'),
};
/** سيدة بلا ملامح: head لون الشعر أو الشال. القدمان عند ١٦٦. */
export const lady = (x: number, y: number, s: number, dress: string, head: string, t = 0, walk = 0, hold = '') => { const a = walk * 18 * sin(t, 1.7), y1 = y - walk * 8 * Math.abs(sin(t, 1.7));
  return G(x, y1, G(-15, 120, R(-9, 0, 18, 46, 8, SKIN), 1, a) + G(15, 120, R(-9, 0, 18, 46, 8, SKIN), 1, -a) + D('M-46 40 C-60 -30 -52 -130 0 -132 C52 -130 60 -30 46 40Z', head) + D('M-40 -20 C-40 -40 40 -40 40 -20 L30 34 L78 134 H-78 L-30 34Z', dress) + C(0, -72, 34, SKIN) + D('M-36 -66 C-40 -120 40 -120 36 -66 C26 -92 -8 -98 -36 -66Z', head) + G(-36, -12, R(-9, 0, 18, 72, 9, dress) + G(0, 84, hold, .6), 1, 10 - a * .5) + G(36, -12, R(-9, 0, 18, 72, 9, dress), 1, -10 + a * .5), s); };
/** وجه كبير بعينين مغمضتين. shawl يغطي الكتفين. */
export const bust = (head: string, dress: string, shawl: boolean, t: number, over = '') => { const bl = Math.sin(t * 1.3) > .96 ? 6 : 0;
  return D('M-270 330 C-262 214 -150 196 -90 170 H90 C150 196 262 214 270 330Z', shawl ? head : dress) + R(-48, 96, 96, 104, 34, '#E3B388') + D(shawl ? 'M-206 236 C-180 60 -196 -230 0 -236 C196 -230 180 60 206 236 C120 292 -120 292 -206 236Z' : 'M-196 190 C-232 -60 -170 -236 0 -240 C170 -236 232 -60 196 190 C150 214 122 150 122 100 H-122 C-122 150 -150 214 -196 190Z', head)
    + (shawl ? '' : R(-48, 96, 96, 104, 34, '#E3B388')) + `<ellipse cx="0" cy="-26" rx="126" ry="158" fill="${SKIN}"/>` + D(shawl ? 'M-130 -30 C-128 -206 128 -206 130 -30 C104 -140 -104 -140 -130 -30Z' : 'M-130 -20 C-134 -214 60 -214 66 -170 C20 -110 -70 -120 -130 -20Z M130 -20 C130 -130 96 -190 52 -176 C70 -120 110 -90 130 -20Z', head)
    + P(`M-76 ${-26 + bl} q26 20 50 0 M26 ${-26 + bl} q26 20 50 0`, '#2B2320', 8) + P('M-78 -66 q26 -18 52 -4 M26 -70 q26 -14 52 4', '#2B2320', 7) + P('M-4 -14 q-10 34 4 38', '#D79C6C', 6) + D('M-34 66 C-16 52 -6 58 0 62 C6 58 16 52 34 66 C16 88 -16 88 -34 66Z', '#D64550') + over; };
export const hearts = (t: number, a: number, L: number[][], c: string) => L.map(([x, y, s], i) => G(x, y + 10 * sin(t, .35, i), D(HEART, c), s * b(t, a + i * .1, .4), 10 * sin(t, .3, i * 2))).join('');
export const floor = (y: number, c: string, op = .18) => `<ellipse cx="540" cy="${y}" rx="470" ry="24" fill="${c}" opacity="${op}"/>`;
/** باب البيت: المندوب يسلّم والمبلغ يُدفع عندها. */
export const cod = (c: Ctx, dress: string, head: string) => { const {t, p} = c, L = c.en ? 1 : -1, a = Math.min(Math.max(c.at('الطلب|order', .9), .5), Math.max(.6, c.d - 2.1)), walk = io(t, 0, a + .3), give = io(t, a + .3, .6), y = 1130, cx = lerp(540 - L * 520, 540 - L * 130, walk), hx = 540 + L * 236;
  return floor(1384, p.ink) + G(hx + L * 30, 990, R(-196, -330, 392, 724, 22, c.bg === p.vivid ? p.ink : p.vivid) + R(-160, -294, 320, 688, 10, '#FFF3D2') + D(L > 0 ? 'M160 -294 L64 -250 V430 L160 394Z' : 'M-160 -294 L-64 -250 V430 L-160 394Z', p.soft) + C(L > 0 ? 84 : -84, 80, 11, GOLD) + R(-60, -384, 120, 40, 12, p.ink)) + lady(hx - L * 20, y + 60, 1.48, dress, head, t) + person(cx, y + 60, 1.36, p.ink, t, 1 - walk) + box(lerp(cx + L * 96, hx - L * 124, give), y + 96 - 60 * Math.sin(give * Math.PI), .92) + (give > .35 ? note(lerp(hx - L * 130, cx + L * 70, io(t, a + .6, .6)), y - 96, 1.1, -8 + 4 * sin(t, .6)) : '') + (() => { const k = b(t, a + 1.1, .4); return check(540 - L * 20, 700, 74, k); })(); };
export const rack = (x: number, y: number, w: number) => R(x, y, w, 20, 3, WOOD) + R(x, y + 20, w, 9, 0, BARK);
export const num = (x: number, y: number, s: string, bg: string, fg: string, k = 1, r = 46) => G(x, y, C(0, 0, r, bg) + T(0, r * .38, s, r * 1.1, fg), k);
export {chip, e, cl};
