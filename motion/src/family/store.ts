/* مشاهد «متجر أونلاين»: المحل مسكّر والمتجر فاتح. الألوان من هوية المشروع، فالمشهد واحد لعلامتين. */
import {T, R, C, D, P, G, b, e, io, cl, lerp, sin, chip, bubble, type Ctx} from './kit';
import {item, person, front, sign, shelf, moon, hand, swap, RED, GREEN, GOLD, WOOD, BARK} from './goods';
type Sc = (c: Ctx) => string;
const G6 = (c: Ctx): [string, string][] => [['bag', c.p.pop], ['shirt', GREEN], ['scent', GOLD], ['shoe', RED], ['watch', c.p.ink], ['cup', c.p.soft]];
/** نافذة المتجر المضيئة: k(i) ظهور كل قطعة. */
const window6 = (c: Ctx, w: number, h: number, k: (i: number) => number, mark = -1) => { const {t} = c, x = -w / 2, rh = (h - 62) / 2, cw = w / 3; let z = R(x - 16, -16, w + 32, h + 32, 36, '#FFF3D2', `opacity="${(.3 + .12 * sin(t, .4)).toFixed(2)}"`) + R(x - 5, -5, w + 10, h + 10, 26, c.p.ink) + R(x, 0, w, h, 22, '#FFF3D2') + D(`M${x} 62 V22 q0 -22 22 -22 H${x + w - 22} q22 0 22 22 V62Z`, c.p.ink);
  z += [RED, GOLD, GREEN].map((q, i) => C(x + 34 + i * 30, 31, 9, q)).join('') + R(x + 140, 12, w - 300, 38, 19, '#fff') + T(c.en ? x + 170 : x + w - 190, 41, c.S('متجرك', 'Your store'), 26, c.p.ink, 'start') + R(x + w - 132, 12, 112, 38, 19, GREEN) + T(x + w - 76, 41, c.S('مفتوح', 'Open'), 26, '#fff');
  z += [0, 1].map((r) => shelf(x, 62 + rh * (r + 1) - 24, w)).join('');
  return z + G6(c).map(([n, col], i) => { const cx = x + cw * (2 - i % 3) + cw / 2, cy = 62 + rh * Math.floor(i / 3) + rh / 2 - 12; return (mark === i ? R(cx - cw / 2 + 12, cy - rh / 2 + 24, cw - 24, rh - 46, 18, '#fff', `stroke="${GREEN}" stroke-width="7"`) : '') + G(cx, cy, item[n](col), (h > 460 ? 1.12 : .92) * k(i) * (mark === i ? 1 + .05 * sin(t, 1) : 1)); }).join(''); };
export const STORE: Record<string, Sc> = {
  shutter: (c) => { const {t, S} = c, q = c.at('والمحل|closed', 1.8), drop = lerp(.34, 0, e(t, 0, .5)); const jolt = t > .45 && t < .75 ? 7 * Math.sin((t - .45) * 60) * (1 - (t - .45) / .3) : 0;
    let o = G(540, 610 + jolt, front(c, 900, 790, drop, '', sign(-210, 190, S('مغلق', 'CLOSED'), RED, t, b(t, .35, .4), 46)));
    const x = lerp(c.en ? -140 : 1220, 640, e(t, -.25, 1.1)); o += person(x, 1160, 1.42, c.p.soft, t, t < .85 ? 1 : 0);
    o += bubble(c.en ? 370 : 400, 960, S('في مقاس وسط؟', 'Got a medium?'), '#fff', c.p.ink, 1, b(t, 1, .4), 54) + (t > q ? bubble(c.en ? 330 : 300, 1140, S('وين صاحب المحل؟', 'Anyone there?'), c.p.pop, c.p.pop === '#2B57A5' ? '#fff' : c.p.ink, 1, b(t, q, .4), 54) : '');
    return o; },
  walkaway: (c) => { const {t, S, p} = c, go = c.at('ويروح|وبيروح|and', 1.6), buy = c.at('يشتري|بيشتري|buys', 2), L = c.en ? 1 : -1; const mine = 540 - L * 262, other = 540 + L * 262;
    let o = G(mine, 700, front(c, 760, 760, 0, '', sign(0, 210, S('مغلق', 'CLOSED'), RED, t, 1, 48)), .6) + G(other, 700, front(c, 760, 760, 1, R(-380, 60, 760, 700, 0, '#FFF3D2') + [0, 1].map((r) => shelf(-356, 300 + r * 200, 712) + ['shirt', 'scent', 'shoe'].map((n, i) => G(-230 + i * 230, 228 + r * 200, item[r ? ['cup', 'bag', 'watch'][i] : n]([RED, GOLD, GREEN][(i + r) % 3]), 1)).join('')).join('') + sign(0, 610, S('مفتوح', 'OPEN'), GREEN, t, 1, 48), '', p.soft, p.ink), .6);
    o += chip(mine, 1262, S('محلك', 'Your shop'), p.ink, '#fff', 46) + chip(other, 1262, S('غيرك', 'Someone else'), p.soft, p.ink, 46);
    const k = io(t, go - .1, 1.5), x = lerp(mine, other, k); o += person(x, 1010, 1.02, c.p.vivid, t, k > 0 && k < 1 ? 1 : 0, t > buy && k > .9 ? G(0, 0, item.bag(RED), 1.5 * b(t, Math.max(buy, go + 1.3), .35)) : '');
    if (k <= 0) o += bubble(x + L * 10, 820, S('؟', '?'), '#fff', p.ink, 1, b(t, .2, .4), 70);
    return o + P(`M${mine - 200} 1168 H${mine + 200} M${other - 200} 1168 H${other + 200}`, '#C6D1E3', 6); },
  litstore: (c) => { const {t, S, p} = c, im = c.at('الصورة|photo', 3), sz = c.at('والمقاس|size', 3.5), pr = c.at('والسعر|price', 4), or = c.at('ويطلب|وبيطلب|orders', 4.6);
    let o = G(540, 640, front(c, 940, 810, 0, '', G(0, 150, window6(c, 780, 560, (i) => b(t, .25 + i * .13, .4), t > im - .2 ? 1 : -1), b(t, -.15, .5))));
    [[im, S('الصورة', 'Photo'), 760], [sz, S('المقاس', 'Size'), 540], [pr, S('السعر', 'Price'), 320]].forEach(([a, s, x]) => { const xx = c.en ? 1080 - (x as number) : x as number; o += chip(xx, 1398, s as string, '#fff', p.ink, 46, b(t, a as number, .4)); });
    if (t > or) o += G(540, 1090, R(-270, -92, 540, 184, 30, GREEN, 'stroke="#fff" stroke-width="10"') + T(c.en ? 40 : -40, 26, S('طلب جديد', 'New order'), 78, '#fff') + G(c.en ? -200 : 200, 0, item.shirt('#fff'), .82), b(t, or, .4), -3);
    return o; },
  themes: (c) => { const {t, S, p} = c, sw = c.at('وتبدّله|وتبدله|وبتغيّره|وبتغيره|switch', 3.4), A = [p.vivid, RED, GREEN, GOLD], n = t < sw ? 0 : 1 + Math.floor((t - sw) / .95), i = n % 4, loc = t < sw ? 1 : ((t - sw) % .95) / .3, col = A[i], flat = loc < 1 ? .86 + .14 * swap(loc) : 1; const w = 780, h = 620, x = -w / 2;
    const cards = (k: number) => { const it = ['shirt', 'shoe', 'bag', 'watch']; if (k === 0) return R(x + 30, 100, w - 60, 200, 20, col) + G(-190, 200, item.shoe('#fff'), 1.5) + R(30, 150, 280, 26, 13, '#fff') + R(30, 196, 200, 26, 13, '#fff', 'opacity=".7"') + [0, 1, 2].map((a) => R(x + 30 + a * 246, 330, 228, 250, 18, '#fff') + G(x + 144 + a * 246, 430, item[it[a]](col), 1.05) + R(x + 60 + a * 246, 530, 168, 20, 10, p.soft)).join('');
      if (k === 1) return [0, 1, 2, 3].map((a) => R(x + 30 + (a % 2) * 366, 100 + Math.floor(a / 2) * 246, 350, 230, 18, a % 3 ? '#fff' : col) + G(x + 205 + (a % 2) * 366, 205 + Math.floor(a / 2) * 246, item[it[a]](a % 3 ? col : '#fff'), 1.1)).join('');
      if (k === 2) return R(x + 30, 100, 300, 480, 20, col) + G(x + 180, 330, item.bag('#fff'), 1.9) + [0, 1, 2].map((a) => R(x + 356, 100 + a * 164, w - 386, 148, 18, '#fff') + G(x + 440, 176 + a * 164, item[it[a]](col), .88) + R(x + 530, 146 + a * 164, 190, 22, 11, p.ink) + R(x + 530, 186 + a * 164, 130, 20, 10, p.soft)).join('');
      return C(0, 330, 190, col) + G(0, 330, item.watch('#fff'), 1.9) + [-1, 1].map((a) => R(a * 280 - 80, 140, 160, 380, 18, '#fff') + G(a * 280, 270, item[a < 0 ? 'shirt' : 'scent'](col), 1) + R(a * 280 - 50, 400, 100, 20, 10, p.soft)).join(''); };
    let o = G(540, 590, G(0, 310, `<g transform="scale(${flat.toFixed(3)} 1) translate(0 -310)">` + R(x - 12, -12 + 18, w + 24, h + 24, 34, '#0B1D3A', 'opacity=".14"') + R(x - 10, -10, w + 20, h + 20, 32, p.ink) + R(x, 0, w, h, 24, p.light) + D(`M${x} 70 V24 q0 -24 24 -24 H${x + w - 24} q24 0 24 24 V70Z`, col) + T(c.en ? x + 30 : x + w - 30, 48, S('متجرك', 'Your store'), 38, '#fff', 'start') + cards(i) + '</g>'), b(t, -.1, .5));
    A.forEach((q, k) => { const xx = 540 + (k - 1.5) * 150; o += (k === i ? C(xx, 1316, 60, 'none', `stroke="${p.ink}" stroke-width="8"`) : '') + C(xx, 1316, 46, q); });
    const press = t > sw ? cl(1 - ((t - sw) % .95) / .25) : 0; return o + hand(540 + (i - 1.5) * 150 + 10, 1326, .74, press); },
  onepanel: (c) => { const {t, S, p} = c, L: [string, number, (k: number) => string][] = [
      [S('الطلبات', 'Orders'), c.at('والطلبات|orders', 1), (k) => ['shirt', 'shoe', 'bag'].map((n, i) => G(-60 - i * 150, -8, R(-58, -70, 116, 128, 12, '#fff') + G(0, -8, item[n]([GREEN, RED, p.vivid === '#18B6D6' ? p.pop : p.vivid][i]), .74), b(k, .1 + i * .14, .4), -4 + i * 4)).join('')],
      [S('الشحن', 'Shipping'), c.at('والشحن|shipping', 1.6), (k) => [0, 1].map((i) => G(-80 - i * 170, 0, D('M-86 -50 L0 -84 L86 -50 V50 L0 86 L-86 50Z', WOOD) + D('M-86 -50 L0 -16 V86 L-86 50Z', '#C28842') + D('M-44 -67 L42 -33 V4 L20 -4 V-24 L-66 -58Z', '#F2D3A0'), .8 * b(k, .1 + i * .16, .4))).join('')],
      [S('المخزون', 'Stock'), c.at('والمخزون|stock', 2.2), (k) => [0, 1, 2, 3].map((i) => R(-40 - i * 100 - 36, 56 - (40 + ((i * 37) % 78)) * e(k, .1 + i * .1, .5), 72, (40 + ((i * 37) % 78)) * e(k, .1 + i * .1, .5), 8, [GREEN, GOLD, RED, GREEN][i])).join('')]];
    let o = G(c.en ? 880 : 200, 640 + 90 * (1 - e(t, 0, .9)), C(0, 0, 74, GOLD) + Array.from({length: 10}, (_, i) => G(0, 0, R(-7, -128, 14, 34, 7, GOLD), 1, i * 36 + t * 14)).join(''));
    o += R(96, 716, 888, 724, 34, p.ink) + R(96, 716, 888, 724, 34, 'none', 'stroke="#fff" stroke-width="8"');
    L.forEach(([s, a, f], i) => { const y = 744 + i * 226, k = e(t, a - .15, .45), m = c.en ? -1 : 1; o += G(540, y + 104, R(-416, -100, 832, 208, 22, k > 0 ? '#fff' : '#fff', `opacity="${(.22 + .78 * k).toFixed(2)}"`) + (k > 0 ? T(m * 384, 24, s, 70, p.ink, 'start') + `<g transform="translate(${c.en ? 390 : 0} 0)">${G(c.en ? 0 : 60, 0, f(t - a), .96)}</g>` : T(m * 384, 24, s, 70, '#fff', 'start')), 1 + .03 * Math.sin(Math.PI * cl((t - a) / .4))); });
    return o; },
  five: (c) => { const {t, p} = c, a = c.at('بخمس|خمس|five|products', 2.6), it: [string, string][] = [['shirt', GREEN], ['shoe', RED], ['bag', p.pop], ['watch', p.ink], ['scent', GOLD]];
    // الكومة الكبيرة تبهت، والخمسة تتقدّم
    const dim2 = 1 - io(t, a - .7, .6), dim = .22 + .78 * dim2; let o = `<g opacity="${dim.toFixed(2)}">` + Array.from({length: 18}, (_, i) => G(130 + (i % 6) * 164, 640 + 230 * dim2 + Math.floor(i / 6) * 150 + 5 * sin(t, .4, i), item[it[(i * 3 + 1) % 5][0]](it[(i * 2) % 5][1]), .8 * b(t, i * .025 - .2, .3), (i * 23) % 26 - 13)).join('') + '</g>';
    o += R(60, 1128, 960, 268, 24, '#fff', `opacity="${e(t, a - .3, .4)}" stroke="${p.vivid}" stroke-width="8"`) + (t > a - .3 ? shelf(64, 1330, 952) : '');
    it.forEach(([n, q], i) => { const k = a + i * .3, x = c.en ? 160 + i * 190 : 920 - i * 190; if (t > k - .1) { const f = cl(1 - (t - k) / .25); o += G(x, lerp(1100, 1256, b(t, k, .4)), item[n](q), 1.1) + (f > 0 && f < 1 ? C(x, 1250, 120 * (1.2 - f), '#fff', `opacity="${f}"`) : '') + chip(x, 1142, c.N(i + 1), p.vivid, p.on, 38, b(t, k + .1, .3), 34); } });
    return o; },
  nightposter: (c) => { const {t} = c, lit = c.at('افتح|open', 2.2), m = c.p.vivid === '#18B6D6' ? '#FFF3D2' : GOLD; return moon(116, 160, .7, m, t) + G(540, 588, front(c, 888, 660, 0, '', G(0, 176, window6(c, 700, 412, (i) => b(t, lit + i * .1, .4)), lerp(.86, 1, b(t, lit - .2, .5))) + sign(-280, 122, c.S('مغلق', 'CLOSED'), RED, t, .8, 44))); },
};
