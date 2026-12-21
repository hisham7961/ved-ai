import {W, T, TL, R, C, D, P, PD, G, IMG, b, e, io, cl, lerp, sin, qr, chip, paper, lines, check, type Ctx} from './kit';
const U = 'https://qr.lynomia.com/';
const flyer = (c: Ctx, q = 250, x2 = '') => paper(430, 590, R(-215, -295, 430, 96, 10, c.p.ink) + T(0, -230, c.S('المنيو', 'Menu'), 56) + `<g transform="translate(${-q / 2} -165)">${qr(U, q, c.p.ink)}</g>` + lines(-150, 130, [300, 240, 270], '#D9DEE8', 20, 42), x2);
const lock = (x: number, y: number, s: number, c: string) => G(x, y, P('M-26 -6 V-34 A26 26 0 0 1 26 -34 V-6', c, 13) + R(-44, -8, 88, 70, 14, c) + C(0, 24, 10, '#fff'), s);
export const QR: Record<string, (c: Ctx) => string> = {
  /* البوستر نفسه: الكود ثابت، والبطاقات الثلاث تتأرجح ويتبدّل الفعّال بينها */
  posterqr: (c) => { const {t, S, p} = c, names = [S('منيو الصيف', 'Summer'), S('منيو اليوم', 'Today'), S('منيو رمضان', 'Ramadan')], now = Math.min(2, Math.floor(Math.max(0, t - .5) / .8)); let o = '';
    [815, 540, 265].forEach((x, i) => { const on = i === [2, 0, 1][now], y = 1132 + (on ? 14 : 0), k = b(t, .15 + i * .1, .5), col = on ? '#fff' : '#DDA400', fg = on ? p.ink : '#7A5A00'; o += `<g transform="rotate(${3.2 * sin(t, .5, i * 1.7)} ${x} 1030)">` + P(`M${x} 1010 V${y + 22}`, p.ink, 5) + G(x, y, D('M-97 0 H97 L131 38 V150 H-131 V38Z', col) + C(0, 22, 9, p.ink) + T(0, 104, names[i], 44, fg) + (on ? '' : P('M-92 90 H92', fg, 5)), k) + '</g>'; });
    return o + G(540, 838, R(-256, -256, 512, 512, 22, '#fff') + `<g transform="translate(-210 -210)">${qr(U, 420, p.ink)}</g>`, b(t, 0, .45)); },
  /* كومة منيوهات مطبوعة، ثم يتبدّل الرابط تحتها */
  flyer: (c) => { const {t, S, p} = c, k = c.at('تغيّر|changed', .9); let o = '';
    for (let i = 4; i >= 0; i--) { const q = e(t, -.12 + (4 - i) * .07, .4); o += G(540 + (i - 2) * 58 * (i ? 1 : 0), 960 + (1 - q) * -760 + (i ? 14 : 0), flyer(c), i ? 1 : 1.08, i ? (i - 2.4) * 8 : -3 + 1.6 * sin(t, .5) + (t > k ? 3 * sin(t, 7) * Math.exp(-(t - k) * 4) : 0)); }
    const y = 1372; o += t < k + .16 ? G(540, y, R(-330, -50, 660, 100, 20, '#fff') + T(0, 18, 'shop.com/menu', 54, p.ink, 'middle', 500) + PD('M-230 4 H230', '#E11D48', 12, (t - k + .1) / .22), b(t, .1, .4)) : chip(540, y, 'shop.com/new-menu', '#E11D48', '#fff', 54, b(t, k + .16, .35), 20);
    return o; },
  /* الرابط مقفول داخل الكود، والطابعة تعيد الشغل */
  reprint: (c) => { const {t, S, p} = c, k = c.at('تطبع|print', 3.4), a = c.at('الرابط|link', .8); const g = io(t, k - .55, .6); let o = '';
    const qx = 540, qy = lerp(1000, 790, g), qs = lerp(1.62, .82, g);
    o += G(qx, qy, R(-210, -210, 420, 420, 22, '#fff') + `<g transform="translate(-170 -170)">${qr(U, 340, p.ink)}</g>`, qs * b(t, .05, .45));
    const f = e(t, a, .5); if (f > 0) o += G(qx, lerp(700, qy, f), R(-190, -42, 380, 84, 18, '#E11D48') + T(22, 16, S('الرابط القديم', 'Old link'), 46) , lerp(1, .82, f) * qs) + lock(qx + 178 * qs, qy + 150 * qs, b(t, a + .45, .4) * 1.15 * qs, p.ink);
    if (g > 0) { const y = 1500 - 330 * g; let sh = '';
      for (let i = 0; i < 5; i++) { const s = (t - k) - i * .55, q = cl(s / .5); if (s > 0) sh += G(540 + (i % 2 ? 1 : -1) * i * 9, lerp(y - 10, 1385 - i * 13, e(q, 0, 1)), R(-150, -92, 300, 184, 8, '#fff', `stroke="${p.soft}" stroke-width="4"`) + `<g transform="translate(-52 -60)">${qr(U, 104, p.ink)}</g>` + lines(-90, 62, [180], '#D9DEE8', 14), 1, (i - 2) * 2.2); }
      o += `<g opacity="${g}">` + sh + R(300, y - 142, 480, 150, 24, p.ink) + R(276, y - 34, 528, 44, 14, '#2A3550') + C(728, y - 92, 14, Math.floor(t * 4) % 2 ? '#F6B900' : '#E11D48') + R(350, y - 104, 210, 22, 11, '#48556F') + '</g>'; }
    return o; },
  /* الورقة ثابتة والوجهة تتبدّل */
  dynamic: (c) => { const {t, S, p} = c, k = c.at('تبدّل|change|switch', 1.6), n = c.at('الورقة|paper|sheet', 3.4), names = [S('منيو الصيف', 'Summer menu'), S('منيو رمضان', 'Ramadan menu'), S('منيو اليوم', "Today's menu")], cols = ['#E11D48', '#1D4ED8', '#16A34A'];
    let o = G(540, 960, flyer(c, 280), 1.04 * b(t, .04, .45), 1.2 * sin(t, .28));
    const hold = e(t, n, .4); if (hold > 0) o += G(540, 960, R(-248, -330, 496, 660, 26, 'none', `stroke="${p.ink}" stroke-width="${10 + 4 * sin(t, 1.4)}" stroke-dasharray="34 22" stroke-dashoffset="${-t * 60}"`), 1, 0, hold);
    const step = t < k ? 0 : t < k + .95 ? 1 : 2, born = step === 0 ? .3 : step === 1 ? k : k + .95, sw = 9 * sin(t - born, 1.1) * Math.exp(-(t - born) * 1.6);
    if (step) { const f = cl((t - born) / .5), y = 1386 - 40 * f; o += G(540 + (step % 2 ? 620 : -620) * f * f, y, tag(names[step - 1], cols[step - 1]), 1, 14 * f * (step % 2 ? 1 : -1), 1 - f * f); }
    o += P(`M540 1262 V1320`, p.ink, 6) + G(540, 1318, G(0, 70, tag(names[step], cols[step])), b(t, born, .4), sw);
    return o; },
  /* شعارك داخل الكود، وعدّاد الفتح يزيد */
  logoqr: (c) => { const {t, S, N, p} = c, l = c.at('بشعارك|logo', 2.4), k = c.at('كم|how', 3.8), up = io(t, k - .4, .5); let o = '';
    const y = lerp(1010, 850, up), z = lerp(1.5, 1.02, up);
    o += G(540, y, R(-250, -250, 500, 500, 26, '#fff') + `<g transform="translate(-205 -205)">${qr(U, 410, p.ink, 'H')}</g>` + G(0, 0, R(-62, -62, 124, 124, 20, '#fff') + D('M0 -44 L13 -14 L45 -12 L20 9 L29 41 L0 23 L-29 41 L-20 9 L-45 -12 L-13 -14Z', '#E11D48'), b(t, l, .5)), z * b(t, .04, .45), 1.4 * sin(t, .25));
    if (up > 0) { const cnt = 1 + Math.max(0, Math.floor((t - k) / .32)), pulse = 1 + .08 * Math.max(0, 1 - ((t - k) % .32) / .2);
      for (let i = 0; i < 3; i++) { const q = ((t * .9 + i / 3) % 1); o += C(540, y, 250 * z + q * 60, 'none', `stroke="${p.on}" stroke-width="8" opacity="${(1 - q) * .5 * up}"`); }
      o += G(540, 1330, R(-300, -100, 600, 200, 30, p.ink) + T(c.en ? -150 : 150, 20, S('انفتح', 'Scanned'), 62, '#fff') + G(c.en ? 130 : -130, 0, T(0, 40, N(cnt), 120, c.p.vivid), pulse) + T(0, 82, S('مثال توضيحي', 'Illustration'), 26, '#B8C3D6', 'middle', 500), up); }
    return o; },
};
const tag = (s: string, col: string) => D('M-150 -62 H150 L190 -22 V72 H-190 V-22Z', '#fff') + D('M-190 44 H190 V72 H-190Z', col) + C(0, -44, 11, col) + T(0, 28, s, s.length > 11 ? 46 : 56, '#111827');
void [W, TL, IMG, check];
