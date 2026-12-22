/* صور منتجات لنوميا: أيقونات خطوات (MINI) وتخطيطات شرح (LAYOUT) وتخطيطات ترسم عنوانها بنفسها (OWN)، يجمعها still.ts. */
import {T, R, C, D, P, G, pin, type Ctx} from './kit';
import {item, GOLD, GREEN, RED, SKIN, BARK} from './goods';
import {phone, face, truck, NAVY, BLUE, SKY, MIST, WH} from './gear';
import {num} from './care';
import {TAPE, RUST, TAN} from './folk';
import {say, mini, one, start, type Lay, type Step, type Still} from './still';

const oval = (x: number, y: number, rx: number, ry: number, f: string, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${e}/>`;
/** رموز القنوات والخدمات: أشكال عامة لا شعار أحد. كلها حول الصفر ونصف قطرها ٣٤. */
const sign: Record<string, (f: string, g: string) => string> = {
  chat: (f, g) => D('M0 -32 C22 -32 36 -18 36 0 C36 19 21 31 0 31 C-6 31 -12 30 -17 28 L-36 36 L-30 17 C-34 12 -36 6 -36 0 C-36 -18 -22 -32 0 -32Z', f) + [-16, 0, 16].map((x) => C(x, 0, 5.4, g)).join(''),
  web: (f, g) => C(0, 0, 33, f) + oval(0, 0, 14, 33, 'none', `stroke="${g}" stroke-width="5"`) + P('M-31 0 H31', g, 5),
  mail: (f, g) => R(-37, -26, 74, 52, 9, f) + P('M-29 -18 L0 7 L29 -18', g, 6),
  code: (f, g) => R(-39, -25, 78, 50, 13, f) + [-22, 0, 22].map((x) => P(`M${x} -8.5 V8.5 M${x - 7.4} -4.3 L${x + 7.4} 4.3 M${x + 7.4} -4.3 L${x - 7.4} 4.3`, g, 4.2)).join(''),
  cal: (f, g) => R(-31, -27, 62, 60, 10, f) + R(-19, -38, 9, 20, 4.5, f) + R(10, -38, 9, 20, 4.5, f) + R(-31, -12, 62, 5, 0, g) + [0, 1, 2].map((i) => R(-21 + i * 16, 2, 10, 9, 2, g) + (i < 2 ? R(-21 + i * 16, 17, 10, 9, 2, g) : '')).join(''),
  qr: (f, g) => [[-31, -31], [5, -31], [-31, 5]].map(([x, y]) => R(x, y, 26, 26, 5, f) + R(x + 6, y + 6, 14, 14, 2, g) + R(x + 10, y + 10, 6, 6, 0, f)).join('') + R(5, 5, 11, 11, 0, f) + R(20, 5, 11, 11, 0, f) + R(12, 20, 11, 11, 0, f),
  car: (f, g) => D('M-40 14 V-2 Q-40 -8 -32 -10 L-22 -12 L-11 -26 Q-8 -29 -3 -29 H14 Q19 -29 22 -25 L31 -12 Q40 -10 40 -2 V14 Q40 18 35 18 H-35 Q-40 18 -40 14Z', f) + D('M-13 -11 L-5 -21 H4 V-11Z M10 -11 V-21 H14 L22 -11Z', g) + [-20, 20].map((x) => C(x, 18, 10.5, f, `stroke="${g}" stroke-width="5"`)).join(''),
};

/** ألوان خدمات لنوميا الخمس كما هي في صفحاتها. */
const SERV: Record<string, string> = {chat: '#DB2777', code: '#E63B3F', cal: '#3DB5E6', qr: '#F6B900', car: '#F58220'};

export const MINI: Record<string, (c: Ctx) => string> = {
  /** بيت القطة: كل القنوات تدخل من باب واحد. */
  onehome: (c) => R(-66, -14, 132, 90, 10, BLUE) + D('M-86 -10 L0 -76 L86 -10 L76 2 L0 -54 L-76 2Z', c.p.pop, `stroke="${c.p.pop}" stroke-width="8" stroke-linejoin="round"`) + D('M-46 76 V30 Q-46 -10 0 -10 Q46 -10 46 30 V76Z', NAVY) + G(-20, 40, sign.chat(c.p.soft, NAVY), .5) + G(21, 36, sign.mail(WH, NAVY), .46) + G(0, 12, sign.web(c.p.pop, NAVY), .42),
  /** بطاقة الطوق: اسم من يمسك المحادثة. */
  nametag: (c) => P('M-84 -58 Q0 -6 84 -58', c.p.vivid, 24) + C(0, -28, 15, 'none', `stroke="${NAVY}" stroke-width="8"`) + G(0, 28, R(-92, -40, 184, 84, 26, c.p.pop) + T(0, c.en ? 15 : 14, c.S('الدعم', 'Support'), c.en ? 40 : 50, NAVY), 1, -5),
  /** ملاحظة يراها الفريق، وعين العميل مغمضة عنها. */
  hush: (c) => G(-16, 0, R(-62, -66, 124, 126, 12, c.p.pop) + D('M62 28 V48 Q62 60 50 60 H24Z', RUST) + R(-42, -40, 84, 13, 6.5, NAVY) + R(c.en ? -42 : -14, -14, 56, 13, 6.5, NAVY), 1, -7) + G(46, 34, C(0, 0, 45, WH) + C(0, 0, 38, NAVY) + P('M-20 -4 Q0 14 20 -4 M-14 6 L-19 14 M0 9 V18 M14 6 L19 14', WH, 6)),
  who: (c) => { const u = c.en ? -1 : 1; return G(-10 * u, 0, C(0, 0, 76, WH) + face(68, c.p.vivid)) + G(58 * u, 28, phone(150, 250, '', c.p.ink, GREEN) + P('M-26 16 L-6 36 L32 -10', WH, 20), .38, 8 * u); },
  what: () => G(-6, 0, item.shirt(RED), 1.5) + G(54, 38, D('M-40 -26 H22 L46 0 L22 26 H-40Z', GOLD, `stroke="${WH}" stroke-width="6" stroke-linejoin="round"`) + T(-10, 16, 'M', 44, NAVY), 1, -8),
  where: () => D('M-84 -40 L-28 -58 L28 -40 L84 -58 V50 L28 68 L-28 50 L-84 68Z', WH) + D('M-28 -58 L28 -40 V68 L-28 50Z', '#DDE2FF') + P('M-66 36 Q-30 -8 4 22 T66 6', '#8E94E8', 9, 'stroke-dasharray="4 18"') + pin(12, 14, 1.05, RED),
  state: (c) => G(8, 46, truck(c.p.vivid, GOLD, G(70, -196, P('M-44 0 L-12 32 L48 -36', GREEN, 26))), .31),
  /** صحن القطة مليان أجوبة محفوظة. */
  dinner: (c) => [[-44, -26, c.p.vivid], [44, -26, c.p.vivid], [0, -50, c.p.pop]].map(([x, y, f]) => G(+x, +y, sign.chat(String(f), WH), +x > 0 ? .98 : 1)).join('') + D('M-92 6 H92 L74 60 Q71 70 60 70 H-60 Q-71 70 -74 60Z', BLUE) + R(-98, -4, 196, 22, 11, NAVY) + G(0, 42, P('M-20 0 L-7 13 L20 -12', WH, 10)),
};

/** قطّة اسمها محادثة: كبر جسمها حتى حمل سطور الرسالة كلها. */
export const LAYOUT: Record<string, Lay> = {
  /** قطة طويلة: رأسها بجنب العنوان وجسمها فقاعة، وكل سطر في الفقاعة خطوة. */
  longcat: (c, st, s, top, end, X, mir) => { const {vivid: V, deep: d, soft, pop} = s.palette, bx = 62, bw = 872, xr = bx + bw, hx = 274, hy = top + 4, by = hy + 98, gap = 14, r0 = hy + 204, rh = (end - 76 - r0 - gap * (st.length - 1)) / st.length;
    const ear = (sx: number) => `<g transform="translate(${hx + sx * 132} ${hy - 104}) scale(${sx} 1) rotate(7)">` + D('M-74 6 L-6 -100 Q6 -116 18 -98 C48 -48 76 15 85 84 L20 60Z', V) + D('M-34 2 L4 -66 C24 -34 38 -6 44 26Z', soft) + '</g>', leg = (x: number, f: string) => R(x - 48, end - 150, 96, 150, 42, f) + P(`M${x - 15} ${end - 6} v-22 M${x + 15} ${end - 6} v-22`, f === V ? d : V, 6);
    let o = P(`M${xr - 70} ${end - 118} C${xr + 70} ${end - 104} ${xr + 108} ${end - 214} ${xr + 66} ${end - 316} C${xr + 34} ${end - 392} ${xr + 40} ${end - 462} ${xr + 92} ${end - 482}`, V, 58) + leg(306, d) + leg(690, d) + leg(156, V) + leg(840, V) + R(bx, by, bw, end - 46 - by, 116, V) + ear(-1) + ear(1) + R(hx - 206, hy - 158, 412, 330, 140, V);
    o += P(`M${hx - 176} ${hy + 128} Q${hx} ${hy + 206} ${hx + 176} ${hy + 128}`, pop, 27) + C(hx, hy + 172, 25, pop, `stroke="${V}" stroke-width="5"`) + C(hx, hy + 179, 6, NAVY);
    o += P(`M${hx + 148} ${hy + 60} l84 -14 M${hx + 150} ${hy + 78} l88 4 M${hx - 148} ${hy + 60} l-84 -14 M${hx - 150} ${hy + 78} l-88 4`, NAVY, 6) + [-76, 76].map((x) => C(hx + x, hy - 38, 53, WH) + C(hx + x + 16, hy - 30, 32, NAVY) + C(hx + x + 28, hy - 44, 10, WH)).join('');
    o += oval(hx - 41, hy + 60, 54, 41, soft) + oval(hx + 41, hy + 60, 54, 41, soft) + D(`M${hx - 22} ${hy + 18} h44 q7 0 3 8 l-18 19 q-7 7 -14 0 l-18 -19 q-4 -8 3 -8Z`, NAVY) + P(`M${hx} ${hy + 48} v10 M${hx - 46} ${hy + 58} q23 34 46 2 q23 32 46 -2`, NAVY, 8);
    o = mir(o);
    st.forEach((q, i) => { const y = r0 + i * (rh + gap), m = y + rh / 2; o += mir(R(100, y, 796, rh, 46, WH)) + num(X(836), m, c.N(i + 1), i % 2 ? d : V, WH, 1, 37) + say(c, X(780), m - 9, q, 468, NAVY, 52, 37) + mini(c, q, X(208), m, Math.min(1, rh / 178)); });
    return o; },
  /** يد مفتوحة: كل إصبع شغلة من اليوم، وعليه خيط تذكير بلون خدمته. */
  hand: (c, st, s, top, end, X, mir) => { const y0 = top + 26, u = (end - 24 - y0) / 800, sg = c.en ? 1 : -1, bx = 962;
    // لكل إصبع: ارتفاع قاعدته، وزاويته، وطوله، وسماكته. الإبهام أولاً، والكفّ يخرج من الحافة
    const F = [[172, 11, 744, 140], [292, 2.4, 868, 136], [426, 0, 906, 140], [557, -2.4, 868, 136], [677, -4.6, 744, 124]], base = F.map(([y]) => y0 + y * u);
    let o = mir(R(934, base[0] + 10, 200, base[4] - base[0] - 20, 0, SKIN));
    st.forEach((q, i) => { const [, a, L] = F[i], h = F[i][3] * Math.max(1, u), k = 200 - L, col = SERV[q.art], loop = (d: number) => P(`M${k} 0 C${k + d * 36} -60 ${k + d * 114} -60 ${k + d * 110} -6 C${k + d * 106} 44 ${k + d * 40} 36 ${k} 0`, col, 13);
      o += `<g transform="translate(${X(bx)} ${base[i]}) rotate(${-sg * a})">` + `<g transform="scale(${-sg} 1)">` + R(-L, -h / 2, L + 190, h, h / 2, SKIN) + R(12 - L, -h * .27, h * .5, h * .54, h * .22, '#FFE8D2', `stroke="${TAN}" stroke-opacity=".45" stroke-width="4"`) + (i ? P('M56 -26 q15 26 0 52', TAN, 8) : '')
        + [-13, 0, 13].map((x) => P(`M${k + x} ${-h / 2 - 1} q5 ${h / 2 + 1} 0 ${h + 2}`, col, 11)).join('') + loop(-1) + loop(1) + P(`M${k - 14} 34 q-10 32 -42 46 M${k + 14} 34 q10 32 42 46`, col, 12) + '</g>'
        + G(-sg * k, 0, C(0, 0, 50, col) + C(0, 0, 41, WH) + G(0, 0, sign[q.art](NAVY, WH), .8)) + say(c, sg * 26, -8, q, L - 362, NAVY, 49, 36) + '</g>'; });
    return o; },
  /** صندوق من أربع قطع أحجية: كل قطعة معلومة، والقطة تدفع آخر قطعة. */
  jigbox: (c, st, s, top, end, X, mir) => { const {vivid: V, ink} = s.palette, x0 = 104, w = 452, y0 = top + 32, h = (end - 62 - y0) / 2, mx = x0 + w, my = y0 + h, sg = c.en ? 1 : -1, A = '#E6B87B', B = '#D59E58';
    /** حدود قطعة: لكل ضلع ١ لسان و-١ فراغ و٠ مستقيم، بترتيب أعلى يمين أسفل يسار. */
    const jig = (q: number[], low = 0) => { let d = 'M0 0'; q.forEach((v, i) => { const L = i % 2 ? h : w, m = L / 2 + (i === 1 ? low : i === 3 ? -low : 0), p = (a: number, z: number) => (i === 0 ? [a, -z * v] : i === 1 ? [w + z * v, a] : i === 2 ? [w - a, h + z * v] : [-z * v, h - a]).map((n) => n.toFixed(1)).join(' ');
      if (v) d += ` L${p(m - 34, 0)} C${p(m - 12, 0)} ${p(m - 14, 18)} ${p(m - 30, 30)} C${p(m - 58, 52)} ${p(m - 34, 86)} ${p(m, 86)} C${p(m + 34, 86)} ${p(m + 58, 52)} ${p(m + 30, 30)} C${p(m + 14, 18)} ${p(m + 12, 0)} ${p(m + 34, 0)}`; d += ` L${p(L, 0)}`; }); return d + 'Z'; };
    // قطع العربية بترتيب القراءة: أعلى يمين، أعلى يسار، أسفل يمين، أسفل يسار. وجه الصندوق في ملتقاها، فلا يكتمل إلا بالقطعة الأخيرة
    const Q: [number, number, string, number[]][] = [[mx, y0, B, [0, 0, -1, 1]], [x0, y0, A, [0, -1, 1, 0]], [mx, my, A, [1, 0, 0, -1]], [x0, my, B, [-1, 1, 0, 0]]];
    let o = mir([336, 776].map((x) => P(`M${x} ${end - 90} V${end - 16}`, WH, 20) + R(x - 40, end - 24, 64, 26, 12, WH)).join(''));
    st.forEach((q, i) => { const [x, y, f, d] = Q[i], up = i < 2, right = i % 2 === 0, z = right ? 1 : -1, ex = right ? 74 : w - 74, k = right ? 0 : w, ty = up ? y + 76 : y + h - 84, tx = X(x + w - (right ? 32 : 54));
      const part = up ? C(ex, h - 50, 22, ink) + C(ex + 8, h - 59, 7.5, WH) : P(`M${k} 66 Q${k + z * 40} 64 ${k + z * 64} 24`, ink, 14);
      const body = mir(G(x, y, D(jig(d, up ? 12 : 0), f, `stroke="${BARK}" stroke-width="6" stroke-linejoin="round"`) + (up ? R(right ? 0 : w - 40, -3, 40, 58, 0, TAPE) : '') + part)) + num(tx + sg * 36, ty - 18, c.N(i + 1), V, WH, 1, 36) + start(c.en, tx + sg * 88, ty, q.h, one(q.h, 54, i ? 300 : 280), ink) + start(c.en, tx, ty + 56, q.s, one(q.s, 37, 372, 500), ink, 500) + mini(c, q, X(x + [w - 110, 124, w - 110, 186][i]), up ? y + h - 136 : y + (i > 2 ? 156 : 128), i > 2 ? .95 : 1.02);
      o += i === 3 ? `<g transform="translate(${sg * 32} 18) rotate(${-sg * 3.6} ${X(x + w / 2)} ${y + h / 2})">${body}</g>` : body; });
    // كفّ القطة نفسها التي سرقت الورقة في البوستر
    const py = my + h * .515; return o + mir(P(`M-60 ${py + 74} Q0 ${py + 36} 62 ${py + 14}`, GOLD, 84) + P(`M9 ${py - 3} l12 28`, RUST, 13) + C(76, py + 8, 47, GOLD) + [[106, -27], [123, 7], [108, 42]].map(([x, y]) => C(x, py + y, 24, GOLD)).join('') + P(`M106 ${py - 9} h22 M108 ${py + 25} h22`, RUST, 6)); },
};
export const OWN: Record<string, (c: Ctx, st: Step[], s: Still, end: number) => string> = {};
