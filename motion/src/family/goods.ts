/* رسومات مشتركة بين المتاجر والتوصيل والتنظيف: بضاعة، أشخاص، واجهة محل، نقود. */
import {R, C, P, D, G, T, sin, cl, type Ctx} from './kit';
const OP85 = 'opacity=".85"';
export const RED = '#E11D48', GREEN = '#16A34A', GOLD = '#F2B233', WOOD = '#D9A25E', BARK = '#A87434', SKIN = '#F2C79A';
export const item: Record<string, (c: string) => string> = {
  bag: (c) => D('M-44 -20 H44 L54 62 H-54Z', c) + P('M-22 -18 C-22 -62 22 -62 22 -18', c, 9) + R(-14, 4, 28, 16, 4, '#fff', OP85),
  shirt: (c) => D('M-26 -52 L-62 -28 L-48 2 L-34 -6 V60 H34 V-6 L48 2 L62 -28 L26 -52 C16 -36 -16 -36 -26 -52Z', c),
  scent: (c) => R(-34, -16, 68, 78, 14, c) + R(-13, -40, 26, 24, 4, '#4A3A10') + R(-20, -58, 40, 20, 6, '#C98A12') + R(-20, 10, 40, 28, 4, '#fff', OP85),
  shoe: (c) => D('M-62 10 L-52 -30 C-34 -18 -18 -22 -6 -34 C12 -10 34 4 60 10 C70 14 70 34 64 40 H-62Z', c) + R(-64, 38, 132, 20, 9, '#fff', 'stroke="#D5DDEB" stroke-width="2"') + P('M4 -14 L-8 -2 M18 -4 L6 8', '#fff', 5),
  cup: (c) => D('M-40 -34 H34 V30 q0 30 -30 30 H-10 q-30 0 -30 -30Z', c) + P('M36 -14 C66 -14 66 26 36 26', c, 11) + P('M-16 -46 q10 -8 0 -18 M10 -46 q10 -8 0 -18', '#C98A12', 5),
  watch: (c) => R(-16, -66, 32, 132, 8, c) + C(0, 0, 38, '#fff') + C(0, 0, 38, 'none', `stroke="${c}" stroke-width="9"`) + P('M0 -18 V2 L14 10', c, 6),
};
/** شخص بلا ملامح: k خطوة المشي، hold ما يحمله. */
export const person = (x: number, y: number, s: number, c: string, t = 0, walk = 0, hold = '', leg = '#0B1D3A') => { const a = walk * 24 * sin(t, 1.7), y1 = y - walk * 9 * Math.abs(sin(t, 1.7));
  return G(x, y1, G(-15, 74, R(-13, 0, 26, 92, 12, leg), 1, a) + G(15, 74, R(-13, 0, 26, 92, 12, leg), 1, -a) + D('M-52 92 V10 C-52 -40 52 -40 52 10 V92Z', c) + C(0, -68, 38, SKIN) + D('M-38 -72 C-38 -122 38 -122 38 -72 C20 -92 -20 -92 -38 -72Z', '#2B2320') + G(-44, 6, R(-11, 0, 22, 74, 11, c) + G(0, 92, hold, .62), 1, -a * .5) + G(44, 6, R(-11, 0, 22, 74, 11, c), 1, a * .5), s); };
export const note = (x: number, y: number, s: number, r = 0) => G(x, y, R(-70, -40, 140, 80, 10, '#16A34A') + R(-60, -30, 120, 60, 6, 'none', 'stroke="#fff" stroke-width="4" opacity=".75"') + C(0, 0, 17, '#fff', 'opacity=".85"'), s, r);
export const moon = (x: number, y: number, s: number, c: string, t: number) => G(x, y, D('M18 -62 A62 62 0 1 0 62 26 A50 50 0 1 1 18 -62Z', c), s, -18 + 3 * sin(t, .15)) + [[150, -40, 7], [240, 60, 5], [-90, 110, 6], [120, 96, 4]].map(([a, d, r], i) => C(x + a, y + d, r * (1 + .4 * sin(t, .5, i * 2)), c, 'opacity=".8"')).join('');
/** واجهة محل: open من ٠ (الدرّابة نازلة) إلى ١. inside يُرسم خلف الدرّابة، over فوقها. المرساة أعلى الوسط. */
export const front = (c: Ctx, w: number, h: number, open: number, inside = '', over = '', awn = c.p.pop, dark = c.p.ink) => {
  const x = -w / 2, n = 8, aw = (w + 60) / n, top = 60, hh = h - top, down = hh * (1 - open); let z = R(x, top, w, hh, 0, '#FFF3D2') + inside;
  if (down > 2) { z += R(x, top, w, down, 0, '#AFBCD2'); for (let y = down - 30; y > -30; y -= 30) { const yy = Math.max(0, y); z += R(x, top + yy, w, Math.min(15, y + 15 - yy + 0), 0, '#C6D1E3') + (y + 26 > 0 ? R(x, top + y + 26, w, 4, 0, '#8E9DB8') : ''); } z += R(x, top + down - 14, w, 14, 0, '#8E9DB8'); }
  z += over + R(x, top, 24, hh, 0, dark) + R(-x - 24, top, 24, hh, 0, dark) + R(x - 18, h - 6, w + 36, 26, 6, dark);
  for (let i = 0; i < n; i++) { const ax = x - 30 + i * aw; z += D(`M${ax} 0 H${ax + aw + .5} V72 A${aw / 2} ${aw / 2.6} 0 0 1 ${ax} 72Z`, i % 2 ? '#fff' : awn); }
  return z + R(x - 38, -22, w + 76, 30, 8, dark);
};
export const sign = (x: number, y: number, s: string, bg: string, t: number, k = 1, z = 44) => G(x, y, P('M-46 -8 L0 -40 L46 -8', '#5B6884', 5) + R(-110, -12, 220, 76, 10, bg) + T(0, 41, s, z, '#fff'), k, 4 * sin(t, .5));
export const shelf = (x: number, y: number, w: number) => R(x, y, w, 16, 0, WOOD) + R(x, y + 16, w, 7, 0, BARK);
export const hand = (x: number, y: number, s: number, press = 0) => G(x, y, D('M-12 -4 V-74 a14 14 0 0 1 28 0 V-20 l40 10 q22 6 18 30 l-8 46 q-4 20 -26 20 H4 q-14 0 -22 -14 L-46 26 q-8 -16 6 -22 q12 -4 20 8Z', '#fff', 'stroke="#0B1D3A" stroke-width="6" stroke-linejoin="round" transform="translate(0 76)"'), s * (1 - .1 * press));
export const swap = (k: number) => Math.abs(Math.cos(cl(k) * Math.PI));
