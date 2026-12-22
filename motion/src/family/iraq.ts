/* مشاهد عراق كوزمتكس: الشمس طالعة والواقي منسي. من الشارع إلى الواقي يمّ الباب. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, chip, check, type Ctx} from './kit';
import {front, GOLD, WOOD, BARK} from './goods';
import {pot, lady, bust, floor, cod, num} from './care';
const K = '#4B2614', HONEY = '#FFC861', CREAM = '#FFF3D2', ROSE = '#C2452D', SAGE = '#5F8A66', HAIR = '#2B2320';
/** شمس بأشعة تدور ببطء. shades = نظارة وابتسامة. */
const sun = (t: number, r: number, c = HONEY, shades = false) => Array.from({length: 12}, (_, i) => G(0, 0, D(`M${-r * .15} ${-r * 1.16} L0 ${-r * (1.44 + .06 * sin(t, .5, i))} L${r * .15} ${-r * 1.16}Z`, c), 1, i * 30 + t * 9)).join('') + C(0, 0, r, c) + (shades ? P(`M${-r * .7} ${-r * .2} H${r * .7}`, K, r * .07) + R(-r * .62, -r * .26, r * .54, r * .36, r * .15, K) + R(r * .08, -r * .26, r * .54, r * .36, r * .15, K) + P(`M${-r * .5} ${-r * .14} l${r * .14} ${r * .12} M${r * .2} ${-r * .14} l${r * .14} ${r * .12}`, '#fff', r * .04) + P(`M${-r * .28} ${r * .38} q${r * .28} ${r * .26} ${r * .56} 0`, K, r * .075) : '');
/** عبوة الواقي: شمس صغيرة على الملصق، بلا اسم. */
const spf = () => D('M-50 -100 H50 L38 56 H-38Z', HONEY) + R(-36, 54, 72, 46, 9, K) + R(-50, -106, 100, 14, 3, HONEY) + C(0, -28, 34, '#fff') + G(0, -28, sun(0, 14, ROSE));
const web = (c: string) => P('M0 0 H78 M0 0 V78 M0 0 L58 58 M30 0 Q28 28 0 30 M54 0 Q50 50 0 54 M76 0 Q72 72 0 76', c, 3.4);
const KIT: [string, () => string][] = [['غسول', () => pot.wash('#8CB7A0')], ['سيروم', () => pot.serum(ROSE)], ['مرطّب', () => pot.jar('#E4B794', ROSE)], ['واقي الشمس', spf]];
export const IRAQ: Record<string, (c: Ctx) => string> = {
  bigsun: (c) => { const {t} = c, q = c.at('شنو', 2.2), x = lerp(1150, 742, io(t, -.35, Math.max(1.1, q))), w = 1 - cl((t - q + .15) / .2);
    let o = G(350, 890, sun(t, 212, HONEY, true), lerp(.86, 1, e(t, -.1, .7)));
    o += [0, 1, 2].map((i) => PD(`M${604 + i * 6} ${838 + i * 74} q30 -26 60 0 t60 0`, HONEY, 13, io((t * .8 + i * .3) % 1.7, 0, 1))).join('');
    o += R(60, 1392, 960, 14, 7, c.p.deep) + `<ellipse cx="${x + 26}" cy="1390" rx="120" ry="13" fill="${c.p.deep}"/>` + lady(x, 1070, 1.92, CREAM, HAIR, t, w, G(0, 6, R(-40, -10, 80, 78, 10, ROSE) + P('M-22 -8 C-22 -48 22 -48 22 -8', ROSE, 9), 1.1));
    return o + chip(905, 752, '؟', '#fff', K, 104, b(t, q, .4), 90); },
  forgot: (c) => { const {t} = c, m = c.at('المكياج', .5), f = c.at('وتنسين|الواقي', 1.6), I: [string, string][] = [['lip', ROSE], ['compact', K], ['wand', GOLD], ['brush', K], ['lip', '#8E2F5C']];
    let o = R(150, 610, 520, 620, 60, c.p.vivid) + R(176, 636, 468, 594, 40, '#fff') + D('M200 760 L330 640 H420 L200 850Z M560 1210 L640 1130 V1180 L610 1210Z', '#fff', 'opacity=".6"') + G(410, 966, bust(HAIR, c.p.vivid, false, t, C(-70, 40, 26, '#F19C9C', `opacity="${.8 * cl((t - m - .5) * 2)}"`) + C(70, 40, 26, '#F19C9C', `opacity="${.8 * cl((t - m - .7) * 2)}"`)), .8);
    o += R(60, 1376, 960, 22, 6, WOOD) + R(60, 1398, 960, 10, 0, BARK) + I.map(([n, q], i) => G(148 + i * 132, 1376 - 118, pot[n](q), 1.18 * b(t, m - .1 + i * .13, .4), 3 * sin(t, .5, i))).join('');
    const k = e(t, f - .1, .5), sad = G(0, -28, P('M-13 -4 v5 M13 -4 v5', K, 7) + P('M-10 18 q10 -9 20 0', K, 5));
    o += G(884, 1250, C(0, -26, 178, HONEY, `opacity="${(.34 * k).toFixed(2)}"`) + D('M-50 -100 H50 L38 56 H-38Z', HONEY) + R(-36, 54, 72, 46, 9, K) + R(-50, -106, 100, 14, 3, HONEY) + C(0, -28, 36, '#fff') + sad, 1.2, -7 * k + 2 * k * sin(t, .8));
    return o + G(1020, 1376, web('#B99C86'), 1.7, 180) + chip(866, 1000, 'والواقي؟', K, '#fff', 58, b(t, f, .4)); },
  foursteps: (c) => { const {t} = c, A = [c.at('غسول', 1.2), c.at('سيروم', 2), c.at('مرطّب|مرطب', 2.8), c.at('واقي', 3.8)]; let o = '';
    KIT.forEach(([s, f], i) => { const x = 900 - i * 240, y = 1230 - i * 104, k = io(t, i * .08 - .2, .5), a = A[i], on = cl((t - a) / .25), last = i === 3; const h = 1400 - y;
      o += R(x - 117, y + (1 - k) * 60, 234, h, 16, on ? (last ? HONEY : CREAM) : c.p.deep, `opacity="${k}"`) + (last && on ? G(x, y - 150, sun(t, 118, HONEY), b(t, a, .5), 0, .55) : '') + G(x, lerp(y - 380, y - 118, e(t, a - .12, .34)), f(), 1.2 * b(t, a - .12, .36)) + num(x, y + 74, c.N(i + 1), on ? c.p.vivid : c.p.vivid, '#fff', k, 42) + (on ? T(x, y + 160, s, last ? 42 : 50, K, 'middle', 700, `opacity="${on}"`) : ''); });
    return o; },
  fourshelf: (c) => { const {t} = c, a = c.at('الأربعة', 1.5), N = ['غسولات', 'سيروم', 'مرطّبات', 'واقيات شمس'];
    const cell = KIT.map(([, f], i) => { const x = i % 2 ? -196 : 196, y = 260 + Math.floor(i / 2) * 304, k = b(t, a - .2 + i * .22, .42); return R(x - 178, y - 126, 356, 276, 18, '#fff', `opacity="${(.45 + .55 * cl(k)).toFixed(2)}"`) + G(x, y - 8, f(), 1.02 * k, 2 * sin(t, .4, i)) + R(x - 178, y + 98, 356, 58, 14, i === 3 ? HONEY : c.p.soft) + T(x, y + 141, N[i], 42, K); }).join('');
    return G(540, 620, front(c, 860, 778, io(t, -.1, .9), cell, '', c.p.vivid, K)) + G(540, 606, C(0, 0, 60, '#fff') + sun(t, 27, HONEY), b(t, .15, .4)); },
  doorcash: (c) => cod(c, ROSE, HAIR),
  tubedoor: (c) => { const {t} = c, d = c.at('الباب', .9), o1 = lerp(.2, 1, io(t, .1, 1)), w = 330 - 150 * o1;
    let o = C(752, 900, 260, HONEY, 'opacity=".38"') + R(70, 556, 420, 742, 16, K) + R(96, 582, 368, 716, 6, CREAM) + G(278, 800, sun(t, 82, HONEY)) + D('M96 1150 Q190 1080 280 1142 T464 1120 V1298 H96Z', '#A9C29A') + D(`M96 582 L${96 + w} ${582 + 46 * o1} V${1298 + 30 * o1} L96 1298Z`, c.p.vivid) + D(`M${96 + w * .2} 668 L${96 + w * .82} ${668 + 26 * o1} V${900 + 10 * o1} L${96 + w * .2} 892Z M${96 + w * .2} 950 L${96 + w * .82} ${958 + 12 * o1} V${1210 + 20 * o1} L${96 + w * .2} 1206Z`, c.p.deep, 'opacity=".45"') + C(96 + w * .84, 946 + 14 * o1, 13, HONEY);
    o += D('M470 1298 L640 1330 H60 V1298Z', HONEY, `opacity="${(.4 * o1).toFixed(2)}"`) + R(40, 1296, 1000, 12, 6, K);
    // طاولة صغيرة والواقي فوقها، والمفاتيح معلّقة يمّه
    o += R(560, 1084, 440, 26, 8, K) + P('M606 1110 V1296 M954 1110 V1296', K, 20) + ((z) => G(752, 1084 - 100 * z, spf(), z, 0))(lerp(1.4, 1.9, b(t, d - .3, .5)));
    o += R(864, 640, 130, 20, 8, K) + [0, 1].map((i) => G(900 + i * 56, 660, P('M0 0 V26', K, 7) + C(0, 52, 25, 'none', `stroke="${i ? ROSE : GOLD}" stroke-width="13"`) + P('M0 78 V146 M0 118 H20 M0 140 H16', i ? ROSE : GOLD, 13), .92, 7 * sin(t, .55, i))).join('');
    return o + check(908, 1016, 50, b(t, c.at('تنسينه', 1.8), .4), SAGE); },
};
