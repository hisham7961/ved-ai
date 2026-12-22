/* فيلم «خمسة أبواب» لمنظومة لنوميا: كل سؤال من يوم التاجر نكتة مرسومة، والحلّ ينزل مع اسم المنتج نفسه.
   صاحب المتجر من folk.ts في كل مشهد. رسم توضيحي: لا شاشة منتج، ولا شعار أحد، ولا رقم. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, width, qr, type Ctx} from './kit';
import {RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {spark} from './gear';
import {WH, HAIR, TAN, KRAFT, TAPE, CREAM, ASH, STEEL, LEAD, RUST, trou, head, torso, chatty, type Look} from './folk';
type Sc = (c: Ctx) => string;
type Pt = [number, number];
type Un = (s: string) => string;
type Face = (l: Look) => string;
/** النسخة الإنجليزية مرآة العربية: المشهد كله ينقلب، وun يعيد الكلام مقروءاً، وface وجه الرجل نفسه بلا انقلاب. */
const film = (draw: (c: Ctx, un: Un, face: Face) => string): Sc => (c) => { const un: Un = (s) => c.en ? `<g transform="scale(-1 1)">${s}</g>` : s, s = draw({...c, en: false}, un, (l) => un(head(c.t, {...l, x: (l.x || 0) * (c.en ? -1 : 1)}))); return c.en ? `<g transform="translate(1080 0) scale(-1 1)">${s}</g>` : s; };
const oval = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${Math.max(0, rx)}" ry="${Math.max(0, ry)}" fill="${f}" ${x2}/>`;
/** تحجيم بمحورين مختلفين. */
const S2 = (x: number, y: number, s: string, sx: number, sy: number, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})">${s}</g>`;
const turn = ([x, y]: Pt, a: number, ox = 0, oy = 0): Pt => { const r = a * Math.PI / 180, u = x - ox, v = y - oy; return [ox + u * Math.cos(r) - v * Math.sin(r), oy + u * Math.sin(r) + v * Math.cos(r)]; };
const mix = (p: Pt, q: Pt, k: number): Pt => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
/** كوع أو ركبة بين طرفين: طول العظمتين l وm، وside جهة الثني. */
const joint = ([x0, y0]: Pt, [x1, y1]: Pt, l: number, m: number, side: number): Pt => { const u = x1 - x0, v = y1 - y0, q = Math.hypot(u, v) || 1, L = Math.min(q, l + m - .5), k = (l * l - m * m + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l * l - k * k)); return [x0 + u / q * k - side * v / q * h, y0 + v / q * k + side * u / q * h]; };
/** هزّة تخمد بعد اللحظة a. */
const jolt = (t: number, a: number, w = 24, q = 7) => t < a ? 0 : Math.exp(-(t - a) * q) * Math.sin((t - a) * w);
/** صاحب المتجر نفسه (folk.boss) لكنه ينثني: drop نزول الحوض، وlean ميل الجذع. المرساة بين القدمين. */
type Pose = {drop?: number; lean?: number; feet?: [Pt, Pt]; toe?: Pt; knee?: Pt; tilt?: number; look: Look};
const legs = (c: Ctx, {drop: dy = 0, lean = 0, feet = [[-34, 0], [34, 0]], toe = [1, 1], knee = [1, -1]}: Pose) => feet.map(([x, y], i) => { const h = turn([i ? 34 : -34, -200 + dy], lean * .4, 0, -190 + dy), a: Pt = [x, y - 36], k = joint(h, a, 86, 86, knee[i]); return P(`M${h[0]} ${h[1]} L${k[0]} ${k[1]} L${a[0]} ${a[1]}`, trou(c), 58) + S2(x, y, D('M30 -32 H-8 q-28 4 -28 32 H30Z', c.ink), toe[i], 1); }).join('');
const trunk = (c: Ctx, face: Face, {drop: dy = 0, lean = 0, tilt = 0, look}: Pose) => `<g transform="translate(0 ${dy}) rotate(${lean} 0 -190)">` + D('M-100 -176 V-330 C-100 -396 -54 -412 0 -412 C54 -412 100 -396 100 -330 V-176Z', c.p.pop) + D('M-34 -412 L0 -366 L34 -412Z', WH) + D('M-64 -176 V-322 H64 V-176Z', c.p.ink) + P('M-52 -318 L-46 -396 M52 -318 L46 -396', c.p.ink, 12) + R(-34, -262, 68, 44, 8, 'none', `stroke="${c.p.soft}" stroke-width="6"`) + G(0, -478, G(0, 0, face(look), .56), 1, tilt) + '</g>';
/** موضع الكتف بعد الانثناء: i صفر لليسار وواحد لليمين. */
const shoulder = (i: number, {drop: dy = 0, lean = 0}: Pose): Pt => { const [x, y] = turn([i ? 84 : -84, -358], lean, 0, -190); return [x, y + dy]; };
/** النصف العلوي الكبير خلف طاولة، بمريوله نفسه. h أسفل الجذع. */
const bust = (c: Ctx, h: number, face: string) => torso(c, h) + P('M-92 290 L-82 150 M92 290 L82 150', c.p.ink, 21) + D(`M-114 ${h} V282 H114 V${h}Z`, c.p.ink) + face;
/** أربع أصابع على حافة: dir واحد من تحت لفوق، وسالب من فوق لتحت. */
const grip = (x: number, y: number, s: number, dir = 1) => S2(x, y, [0, 1, 2, 3].map((i) => R(-50 + i * 25, -32 + 4 * Math.abs(i - 1.5), 23, 56, 11.5, SKIN)).join('') + R(-50, 2, 98, 32, 16, SKIN) + P('M-26 4 v14 M-1 4 v14 M24 4 v14', TAN, 3), s, s * dir);

/* ─── ٠ عشر أدوات في سكّين جيب واحد، ولا واحدة منها مطرقة ─── كل أداة قاعدتها الصفر وتشير لفوق. */
const TOOL: Record<string, (c: Ctx) => string> = {
  umbrella: (c) => P('M0 0 V-420', ASH, 13) + [0, 1, 2, 3, 4].map((i) => { const u = -180 + i * 72, v = u + 72; return D(`M0 -452 C${u * .7} -446 ${u} -388 ${u} -300 q36 -30 72 0 C${v} -388 ${v * .7} -446 0 -452Z`, i % 2 ? WH : c.p.soft); }).join('') + R(-6, -474, 12, 30, 6, ASH),
  ladle: () => P('M0 0 V-352', STEEL, 20) + D('M-14 -356 H96 C96 -268 -14 -268 -14 -356Z', STEEL) + oval(41, -356, 55, 13, LEAD) + P('M8 -318 q10 18 26 22', WH, 7),
  comb: () => R(-32, -352, 28, 300, 10, GREEN) + Array.from({length: 11}, (_, i) => R(-14, -346 + i * 23, 50, 12, 6, GREEN)).join(''),
  trumpet: () => P('M0 0 V-196', GOLD, 17) + P('M0 -84 C54 -84 54 -170 0 -170', GOLD, 13) + [0, 1, 2].map((i) => R(-34, -156 + i * 27, 34, 14, 7, RUST)).join('') + D('M-9 -188 C-9 -236 -56 -252 -66 -282 H66 C56 -252 9 -236 9 -188Z', GOLD) + oval(0, -282, 66, 15, RUST),
  torch: (c) => R(-25, -140, 50, 120, 8, c.p.soft) + R(-7, -112, 14, 34, 7, WH) + D('M-25 -134 L-46 -184 H46 L25 -134Z', ASH) + R(-48, -198, 96, 20, 9, LEAD),
  ruler: (c) => R(-28, -402, 56, 380, 6, TAPE) + Array.from({length: 13}, (_, i) => P(`M-25 ${-386 + i * 24} h${i % 3 ? 13 : 25}`, c.p.ink, 5)).join(''),
  whisk: () => R(-15, -164, 30, 160, 13, WOOD) + P('M0 -164 C-86 -236 -64 -342 0 -342 C64 -342 86 -236 0 -164 M0 -164 C-40 -236 -32 -340 0 -342 C32 -340 40 -236 0 -164', ASH, 8),
  saw: () => D(`M30 0 V-268 L-34 -254 ${Array.from({length: 9}, (_, i) => `L-52 ${-242 + i * 24} L-32 ${-230 + i * 24}`).join(' ')} V0Z`, STEEL) + P('M14 -238 V-60', WH, 7, 'opacity=".7"'),
  spoon: () => P('M0 0 V-160', WH, 17) + oval(0, -190, 38, 52, WH) + oval(0, -186, 25, 37, ASH),
  rod: () => D('M-10 0 L-3 -440 H3 L10 0Z', WOOD) + C(17, -120, 23, RUST) + C(17, -120, 9, CREAM) + [0, 1, 2].map((i) => C(7, -200 - i * 84, 5, ASH)).join(''),
};
/** مسمار محرج: المرساة عند سطح اللوح. */
const nail = (c: Ctx, t: number, shy: number) => D('M-22 6 V-134 H22 V6Z', STEEL) + R(9, -134, 13, 140, 0, LEAD, 'opacity=".55"') + R(-54, -162, 108, 32, 14, ASH) + R(-54, -142, 108, 12, 6, LEAD) + [-1, 1].map((s) => C(s * 15, -92, 14, WH) + C(s * 15 + 5, -98, 7, HAIR) + C(s * 17, -62, 9, RED, `opacity="${(.4 + .55 * shy).toFixed(2)}"`)).join('') + P('M-9 -54 q5 -7 9 0 t9 0', HAIR, 5) + (shy > 0 ? G(46, -104 + 5 * sin(t, .9), D('M0 -16 C10 0 10 12 0 12 C-10 12 -10 0 0 -16Z', c.p.soft), cl(shy)) : '');
const tentools = film((c, un, face) => { const {t, p} = c, n = c.at('عشر|ten', .8), m = c.at('أدوات|tools', 1.1), q = c.at('وحدة|one', 2.2), X0 = 566, Y0 = 1352, z = 1.12, sway = 2.3 * sin(t, .42), KY = -262, shy = e(t, q - .1, .3);
  const pose: Pose = {drop: 84 + 5 * sin(t, .84), feet: [[-88, -14 * Math.max(0, sin(t, .84))], [88, -14 * Math.max(0, -sin(t, .84))]], knee: [1, -1], toe: [1, -1], look: {x: -1, y: .9, eyes: 'wide', mouth: 'worry', brow: 1}};
  const L: [string, number, number][] = [['ladle', -205, -13], ['comb', -205, -42], ['trumpet', -205, -72], ['torch', -205, -118], ['ruler', 205, 12], ['rod', 205, 28], ['whisk', 205, 47], ['saw', 205, 74], ['spoon', 205, 103]];
  const pop = (i: number) => { const u = t - n - i * .045; return u > 0 ? .1 * Math.exp(-u * 7) * Math.cos(u * 22) : 0; };
  const tool = ([k, x, a]: [string, number, number], i: number) => { const late = k === 'spoon' ? b(t, m, .3) : 1; return G(x, KY - 8, TOOL[k](c), late * (1 + pop(i)), a * (k === 'spoon' ? .3 + .7 * late : 1) + 1.4 * sin(t, .84, i * 1.3)); };
  const tip = turn([205, KY - 8 - 440], 28 + 1.4 * sin(t, .84, 6.5), 205, KY - 8), lamp = turn([-205, KY - 8 - 196], -118 + 1.4 * sin(t, .84, 3.9), -205, KY - 8);
  let o = C(X0, 1000, 398, p.deep);
  o += R(30, Y0, 1020, 76, 8, WOOD) + R(30, Y0 + 44, 1020, 32, 8, BARK) + [[210, 90], [420, 150], [720, 110], [900, 70]].map(([x, w], i) => P(`M${x} ${Y0 + 16 + (i % 2) * 12} h${w}`, KRAFT, 5)).join('');
  const [lx, ly] = turn(lamp, sway), on1 = t > q - .06; if (on1) o += D(`M${(X0 + lx - 24).toFixed(1)} ${(Y0 + ly - 40).toFixed(1)} L-80 1196 V${Y0} H270 L${(X0 + lx + 22).toFixed(1)} ${(Y0 + ly + 40).toFixed(1)}Z`, '#FFE9B8', `opacity="${(.92 - .5 * Math.exp(-(t - q + .06) * 30)).toFixed(2)}"`);
  o += G(132, Y0, nail(c, t, shy), 1, 1.5 * sin(t, .6));
  o += G(X0, Y0, G(0, 0, legs(c, pose), z) + G(0, KY - 8, TOOL.umbrella(c), 1 + pop(4)) + L.map(tool).join('') + (on1 ? G(lamp[0], lamp[1], R(-48, -11, 96, 21, 10, '#FFE9B8'), 1, -118 + 1.4 * sin(t, .84, 3.9)) : '') + G(tip[0], tip[1], P('M0 0 V74', WH, 4) + P('M0 74 v18 q0 16 -14 16 t-12 -14', ASH, 6), 1, 7 * sin(t, .7) - sway)
    + G(0, 0, trunk(c, face, pose), z)
    + [-1, 1].map((s) => P(`M${s * 94} -300 Q${s * 286} -92 ${s * 166} -182`, p.pop, 52)).join('')
    + R(-276, KY - 92, 552, 44, 12, STEEL) + R(-292, KY - 76, 584, 152, 76, RED) + D(`M-292 ${KY} A76 76 0 0 0 -216 ${KY + 76} H216 A76 76 0 0 0 292 ${KY} Z`, '#000', 'opacity=".12"') + P(`M-206 ${KY - 46} H60 M96 ${KY - 46} h14`, WH, 11, 'opacity=".5"') + [-205, 205].map((x) => C(x, KY, 25, GOLD) + C(x, KY, 10, RUST)).join('')
    + [-1, 1].map((s) => grip(s * 166, KY + 72, 1)).join(''), 1, sway);
  return o + spark(X0 + 410, Y0 + KY + 40, (t - m - .1) / .4, GOLD, 60, 110, 8); });

/* ─── ١ لعبة الأكواب ─── رسالة العميل تحت واحد من ثلاثة تطبيقات، والرجل يرفع الغلط مرتين. */
const GLYPH: ((q: string) => string)[] = [
  (q) => D('M0 -32 C22 -32 37 -18 37 0 C37 19 22 31 0 31 C-6 31 -12 30 -17 28 L-37 37 L-30 17 C-35 12 -37 6 -37 0 C-37 -18 -22 -32 0 -32Z', q) + [-16, 0, 16].map((x) => C(x, 0, 5.5, WH)).join(''),
  (q) => R(-38, -27, 76, 54, 10, q) + P('M-29 -18 L0 7 L29 -18', WH, 7),
  (q) => C(0, 0, 35, q) + oval(0, 0, 15, 35, 'none', `stroke="${WH}" stroke-width="5"`) + P('M-32 0 H32 M-28 -18 H28 M-28 18 H28', WH, 4.5),
];
/** كوب مقلوب عليه أيقونة تطبيق عامة. المرساة وسط حافته السفلى. */
const cup = (q: string, i: number) => D('M-82 -222 Q-78 -242 -60 -242 H60 Q78 -242 82 -222 L112 0 H-112Z', q) + D('M46 -242 H60 Q78 -242 82 -222 L112 0 H70Z', '#000', 'opacity=".16"') + R(-122, -27, 244, 29, 14, q) + R(-122, -27, 244, 29, 14, '#000', 'opacity=".18"') + R(-54, -176, 108, 108, 28, WH) + G(0, -122, GLYPH[i](q), 1.02);
/** رسالة العميل: فقاعة خضراء بوجه ورجلين، والمرساة على الأرض. */
const letter = (c: Ctx, t: number, look: number, step: number, wave = 0) => { const q = [-1, 1]; return q.map((s) => { const a = step * 16 * sin(t, 2.6, s * 1.57); return P(`M${s * 30} -50 L${s * 30 + a} -9`, c.p.ink, 13) + R(s * 30 + a - 24, -17, 35, 17, 8, c.p.ink); }).join('')
  + (wave ? P(`M70 -96 q34 -14 ${40 + 8 * sin(t, 2)} -${46 + 8 * sin(t, 2)}`, c.p.ink, 12) : '') + D('M-58 -58 L-86 -10 L-14 -46Z', GREEN) + R(-84, -174, 168, 128, 44, GREEN) + q.map((s) => C(s * 27 + look * 9, -122, 9, WH)).join('') + P(`M${-20 + look * 9} -92 q20 22 40 0`, WH, 9) + q.map((s) => C(s * 56, -96, 9, WH, 'opacity=".3"')).join(''); };
/** عثّة تطلع من الفاضي. */
const moth = (x: number, y: number, t: number, op: number) => G(x, y, [-1, 1].map((s) => S2(s * 4, 0, D('M0 0 C10 -34 44 -40 46 -16 C46 2 22 8 0 4Z M0 2 C16 8 34 18 26 30 C16 38 4 20 0 4Z', LEAD), s * (.45 + .55 * Math.abs(Math.sin(t * 17))), 1)).join('') + R(-5, -14, 10, 34, 5, HAIR) + P('M-2 -14 q-6 -12 -14 -14 M2 -14 q6 -12 14 -14', HAIR, 3), 1.15, 14 * Math.sin(t * 5), op);
const scatteredmsgs = film((c, un, face) => { const {t, d, p, S} = c, W = cl(c.at('كتب|wrote', .5) + .3, .7, .9), Q = c.at('أي|which', d * .38), K = c.at('شات|chat', d * .8), Q2 = Q + .52, z = 1.22, hy = 806, BY = 1240, COL = [p.vivid, p.deep, p.ink];
  // كوب الرسالة رقم صفر: يبدأ في الوسط، وبعد بدلتين يصير في اليسار
  const s0 = W + .2, sd = (Q - .04 - s0) / 2, SX = [872, 540, 208], slot = [1, 0, 2], pos = slot.map((s) => ({x: SX[s], y: 0, z: 1}));
  [[1, 0], [0, 2]].forEach(([a, w], i) => { const u = io(t, s0 + i * sd, sd * .98), h = Math.sin(Math.PI * u), A = slot.indexOf(a), B = slot.indexOf(w); if (u <= 0) return; pos[A] = {x: lerp(SX[a], SX[w], u), y: 20 * h, z: 1 + .07 * h}; pos[B] = {x: lerp(SX[w], SX[a], u), y: -26 * h, z: 1 - .07 * h}; slot[A] = w; slot[B] = a; });
  const fall = 1 - Math.pow(cl((t - W + .2) / .2), 2), fly = cl((t - K + .4) / .4), land = t > K, off = e(t, K - .42, .36), u1 = e(t, Q + .14, .26), u2 = e(t, Q2 + .14, .26), peek = e(t, Q + .2, .2) * (1 - e(t, K - .95, .16)), tray = b(t, K - .92, .42);
  const pose = [ // [x, y, دوران] لكل كوب
    [pos[0].x + 122 * fall + 88 * off, BY + pos[0].y - 214 * fall - 46 * peek - 112 * off - 110 * Math.sin(Math.PI * off), 21 * fall - 8 * peek * (.6 + .4 * sin(t, 2.6)) - 97 * off],
    [pos[1].x - 226 * u2, BY + pos[1].y - 252 * u2, -14 * u2 + 2 * u2 * sin(t, .7, 2)],
    [pos[2].x + 30 * u1, BY + pos[2].y - 150 * u1, 13 * u1 + 2 * u1 * sin(t, .7)]];
  const look: Look = t > K - .4 ? {x: lerp(-1, 0, fly), y: .9} : t > K - 1 ? {x: -1, y: .9} : t > Q2 ? {x: -.2, y: 1} : t > Q - .1 ? {x: 1, y: .8} : {x: (pos[0].x - 540) / 340, y: .9};
  let o = C(540, 960, 390, p.soft, 'opacity=".34"') + G(540, hy, bust(c, 366, face({...look, eyes: 'wide', mouth: land ? 'grin' : t > Q + .2 ? 'oh' : t > W ? 'worry' : 'smile', brow: land || t < W ? .3 : 1})), z, 1.2 * sin(t, .5));
  // ذراعان ترفعان الكوب من رأسه
  const top = (i: number): Pt => { const [x, y, r] = pose[i]; return turn([x, y - 244], r, x, y); };
  const arm = (sg: number, u: number, i: number) => { const h = mix([540 + sg * 270, 1300], top(i), u), q = mix([540 + sg * 260, 1160], [540 + sg * (i === 2 ? 420 : 190), i === 2 ? 1110 : 1000], u); return P(`M${540 + sg * 196} 1092 Q${q[0]} ${q[1]} ${h[0]} ${h[1]}`, p.pop, 74); };
  const g1 = e(t, Q - .14, .26), g2 = e(t, Q2 - .14, .26); o += arm(1, g1, 2) + arm(-1, g2, 1);
  o += [[900, Q + .2, 40], [560, Q2 + .2, -30]].map(([x, a, w]) => { const k = (t - a) / .95; return k > 0 && k < 1 ? moth(x + w * k + 22 * Math.sin(k * 12), BY - 34 - 150 * k, t, cl(Math.sin(Math.PI * k) * 1.6)) : ''; }).join('');
  o += R(24, BY - 6, 1032, 30, 12, WOOD) + D(`M44 ${BY + 24} H1036 V1430 H44Z`, p.vivid) + R(24, BY + 16, 1032, 9, 4, BARK) + Array.from({length: 8}, (_, i) => D(`M${44 + i * 124} ${BY + 24} h124 v26 a62 42 0 0 1 -124 0Z`, i % 2 ? WH : p.soft)).join('');
  // الرسالة نفسها: تحت كوبها، ثم تنطّ إلى الصينية
  const sq = land ? 1 + .16 * jolt(t, K, 26, 6) : 1, big = lerp(1, 1.3, fly), tx = 540 + 900 * (1 - tray), msg = S2(lerp(pos[0].x, 540, fly), lerp(BY, BY - 14, fly) - 270 * Math.sin(Math.PI * fly), letter(c, t, fly > 0 && !land ? .6 : 0, fly > 0 && !land ? 2 : peek > .2 ? 1 : 0, t < W || land ? 1 : 0), big / sq, big * sq);
  o += (fly > 0 ? '' : msg) + [2, 1, 0].sort((a, w) => pos[a].y - pos[w].y).map((i) => G(pose[i][0], pose[i][1], cup(COL[i], i), pos[i].z, pose[i][2])).join('') + (g1 > .5 ? grip(top(2)[0], top(2)[1] - 6, 1.05, -1) : '') + (g2 > .5 ? grip(top(1)[0], top(1)[1] - 6, 1.05, -1) : '');
  return o + (tray > 0 ? R(tx - 214, BY - 142, 428, 140, 18, p.ink) : '') + (fly > 0 ? msg : '') + (tray > 0 ? G(tx, BY, R(-238, -100, 476, 106, 20, WH, `stroke="${p.vivid}" stroke-width="10"`) + G(0, -47, un(T(0, 31, S('شات', 'Chat'), 90, p.vivid)), land ? 1 + .14 * Math.exp(-(t - K) * 8) : 1)) : '') + spark(540, BY - 170, (t - K) / .45, p.pop, 200, 270, 12); });

/* ─── ٢ ماكينة الأفكار ─── سبعة لوالب فاضية، ويده تدوّر جوّا من فتحة التسليم. */
/** لولب فاضٍ يُرى من طرفه. */
const coil = (x: number, y: number, r: number, q: string) => [1, .8, .62, .46].map((k, i) => C(x + i * 3, y - i * 5, r * k, 'none', `stroke="${q}" stroke-width="${(6 - i).toFixed(1)}" opacity="${(1 - i * .2).toFixed(2)}"`)).join('');
/** منشور صغير: صورة ملوّنة وسطران. */
const post = (c: Ctx, w: number, h: number, q: string, art: string, z = 1) => R(-w / 2 + 5, -h / 2 + 7, w, h, 14, '#000', 'opacity=".16"') + R(-w / 2, -h / 2, w, h, 14, WH) + R(-w / 2 + 8, -h / 2 + 8, w - 16, h - 40, 8, q) + G(0, -16, art, z) + R(-w / 2 + 12, h / 2 - 24, w - 24, 6, 3, c.p.ink, 'opacity=".5"') + R(-w / 2 + 12, h / 2 - 14, w * .5, 5, 2.5, c.p.ink, 'opacity=".28"');
const POST: ((c: Ctx) => [string, string])[] = [
  () => [RED, D('M-13 -20 L23 0 L-13 20Z', WH)], (c) => [c.p.ink, P('M-8 -20 L-14 20 M12 -20 L6 20 M-22 -7 H22 M-24 9 H20', GOLD, 7)], () => [GREEN, C(16, -12, 8, '#FFE9B8') + D('M-34 24 L-12 -8 L4 12 L14 2 L34 24Z', WH)],
  () => [GOLD, D('M0 -26 L8 -9 L27 -7 L13 6 L17 25 L0 15 L-17 25 L-13 6 L-27 -7 L-8 -9Z', WH)], () => [WOOD, D('M-24 -12 H24 L29 26 H-29Z', WH) + P('M-12 -10 C-12 -32 12 -32 12 -10', WH, 6)], (c) => [c.p.vivid, D('M0 24 C-42 -4 -28 -34 0 -14 C28 -34 42 -4 0 24Z', RED)], (c) => [c.p.ink, R(-28, -20, 56, 34, 13, WH) + D('M-18 10 L-24 26 L-2 13Z', WH) + [-13, 0, 13].map((x) => C(x, -3, 4, c.p.ink)).join('')],
];
const bulb = (on1: number, c: Ctx) => (on1 ? Array.from({length: 7}, (_, i) => { const a = (-200 + i * 36.6) * Math.PI / 180; return P(`M${(46 * Math.cos(a)).toFixed(1)} ${(-12 + 46 * Math.sin(a)).toFixed(1)} L${(62 * Math.cos(a)).toFixed(1)} ${(-12 + 62 * Math.sin(a)).toFixed(1)}`, WH, 7); }).join('') : '') + D('M-16 22 C-16 8 -34 4 -34 -16 A34 34 0 0 1 34 -16 C34 4 16 8 16 22Z', on1 ? '#FFE9B8' : ASH) + R(-15, 24, 30, 8, 4, c.p.ink) + R(-11, 35, 22, 7, 3, c.p.ink) + P('M-9 18 V-2 L0 6 L9 -2 V18', on1 ? RUST : LEAD, 4);
const postwhat = film((c, un, face) => { const {t, d, p, S} = c, N = c.at('نفس|same', d * .32), Ly = c.at('لنوميا|lynomia', d * .62), K = c.at('سوشال|social', d * .8), on1 = t > K - .04 ? 1 : 0;
  const dn = io(t, N - .3, .45) * (1 - io(t, Ly - .15, .4)), sh = t < N - .3 ? 1 : 0, rat = cl((t - Ly - .1) / (K - Ly)) * (t < K + .1 ? 1 : Math.exp(-(t - K - .1) * 9)), wob = sh * (.5 + .5 * Math.sin(t * 3)) * Math.sin(t * 31) * 1.5 + rat * 1.7 * Math.sin(t * 46), MX = 388, MY = 1398;
  // الماكينة: مرساتها أسفل الوسط
  const slots: [number, number, number][] = [[-206, -522, 122], [-70, -522, 122], [66, -522, 122], [-172, -374, 190], [32, -374, 190], [-172, -226, 190], [32, -226, 190]];
  let m = R(-300, -34, 96, 34, 8, p.ink) + R(204, -34, 96, 34, 8, p.ink) + R(-322, -786, 644, 762, 38, p.ink);
  m += R(-292, -758, 584, 124, 22, on1 ? GOLD : p.soft) + G(-44, -668, un(T(0, 0, S('أفكار', 'Ideas'), 92, p.ink)));
  m += R(-292, -612, 416, 474, 16, on1 ? CREAM : p.vivid, on1 ? '' : 'opacity=".3"') + [-460, -312, -164].map((y) => R(-292, y, 416, 12, 0, on1 ? WOOD : p.soft, on1 ? '' : 'opacity=".55"')).join('');
  m += slots.map(([x, y]) => coil(x, y, 46, on1 ? STEEL : ASH)).join('');
  const inner = slots.map(([x, y, w], i) => { const a = K - .1 + [2, 5, 0, 4, 1, 3, 6][i] * .05, u = cl((t - a) / .22), h = i < 3 ? 104 : 112; if (u <= 0) return ''; const [q, art] = POST[i](c), bo = u >= 1 ? -16 * Math.abs(jolt(t, a + .22, 17, 7)) : 0; return G(x, y + 62 - h / 2 + 4 - 150 * (1 - u * u) + bo, post(c, i < 3 ? 100 : 150, h, q, art, i < 3 ? .9 : 1.12)); }).join('');
  // يده من جوّا: تصعد من الفتحة وتتحسس اللولب
  const reach = dn, hx = -196 + 26 * sin(t, 1.5), hy = lerp(-120, -508, reach), arm = reach > .15 ? P(`M-130 -120 C-120 -260 -210 -330 ${hx} ${hy}`, p.pop, 50) + G(hx, hy, P('M-19 -44 L-26 -76 M-7 -50 L-9 -88 M7 -50 L9 -86 M19 -44 L26 -72', SKIN, 14) + P('M-20 -20 L-46 -42', SKIN, 16) + R(-28, -58, 56, 66, 24, SKIN), 1, 12 * sin(t, 1.5, 1)) : '';
  m += `<clipPath id="fdVend"><rect x="-292" y="-612" width="416" height="474" rx="16"/></clipPath><g clip-path="url(#fdVend)">${inner}${arm}</g>` + P('M-262 -580 L-262 -430 M-238 -580 V-520', WH, 10, 'opacity=".35"');
  // لوحة أزرار بلا أرقام، وفتحة التسليم
  m += R(148, -612, 146, 64, 12, on1 ? '#FFE9B8' : p.deep) + R(148, -612, 146, 64, 12, 'none', `stroke="${p.soft}" stroke-width="5"`) + P(on1 ? 'M176 -580 l16 16 l34 -34' : 'M176 -580 H266', on1 ? GREEN : p.soft, 8) + [0, 1, 2, 3].map((r) => [0, 1, 2].map((k) => C(174 + k * 47, -510 + r * 46, 15, on1 ? [RED, GOLD, p.vivid][(r + k) % 3] : p.soft)).join('')).join('') + R(196, -310, 50, 14, 7, p.soft) + R(168, -276, 106, 92, 14, 'none', `stroke="${p.soft}" stroke-width="6"`);
  m += R(-268, -118, 368, 74, 14, '#050D2B') + (reach > .3 ? P(`M112 -80 C40 -70 -60 -60 -130 -96`, p.pop, 50) : '') + D(`M-262 -114 H94 L${94 + 10 * reach} ${lerp(-52, -92, reach)} H${-262 - 10 * reach}Z`, p.soft) + R(-120, -106, 72, 10, 5, p.ink, 'opacity=".5"');
  let o = oval(MX, 1402, 340, 14, p.ink, 'opacity=".25"') + G(MX, MY, m, 1, wob);
  // اللافتة: معلّقة، ثم تفلت وتقع
  const lab = S('نفدت الكمية', 'Out of stock'), lw = width(lab, 66) + 70, off = t - K + .5, sx = MX - 84, sy = MY - 372;
  if (off < .7) { const r = -6 + 1.5 * sin(t, .8) + wob * 2 + (off > 0 ? 58 * e(off, 0, .3) : 0), y = off > .2 ? 1500 * (off - .2) ** 2 : 0; o += G(sx, sy + y, G(0, 0, R(-lw / 2 + 6, -56 + 9, lw, 112, 14, '#000', 'opacity=".22"') + R(-lw / 2, -56, lw, 112, 14, WH, `stroke="${p.pop}" stroke-width="8"`) + un(T(0, 23, lab, 66, p.pop)) + [-1, 1].map((s) => G(s * (lw / 2 - 6), -52, R(-30, -13, 60, 26, 3, TAPE, 'opacity=".95"'), 1, s * 38)).join('')), 1, r); }
  // الرجل: يهزّ، ثم ينزل ويمدّ يده في الفتحة، ثم يفرح
  const joy = e(t, K - .05, .3), z = 1.12, FX = lerp(872, 884, dn) + 26 * io(t, Ly - .1, .4), pose: Pose = {drop: 122 * dn - 10 * Math.abs(sin(t, 1.6)) * joy, lean: lerp(lerp(-13 + wob * 1.4, -30, dn), 0, io(t, Ly - .1, .4)), feet: [[lerp(-20, -56, dn), 0], [lerp(66, 158, dn), 8 * dn]], toe: [1, 1], knee: [1, dn > .3 ? 1 : -1], tilt: lerp(6, 26, dn), look: joy > .5 ? {x: -.6, y: -.5, eyes: 'wide', mouth: 'grin', brow: .4} : t > Ly ? {x: -1, y: -.2, eyes: 'wide', mouth: 'oh', brow: 1} : dn > .5 ? {x: -1, y: -1, eyes: 'wide', mouth: 'worry', brow: 1} : {x: -1, y: -.1, mouth: 'worry', brow: 1}};
  const loc = (x: number, y: number): Pt => [(x - FX) / z, (y - MY) / z], back = io(t, Ly - .1, .4), hand = (i: number): Pt => { const push = i ? loc(MX + 330, 1000) : loc(MX + 330, 1120), low: Pt = i ? turn([112, -206 + 122 * dn], pose.lean || 0, 0, -190 + 122 * dn) : loc(MX + 118, MY - 80), up: Pt = i ? [158, -520 + 14 * sin(t, 1.7)] : [-138, -520 + 14 * sin(t, 1.7, 1)]; return mix(mix(push, low, dn), mix([i ? 150 : -150, -300], up, joy), back); };
  const sleeve = (i: number) => { const a = shoulder(i, pose), h = hand(i), k = joint(a, h, 128, 128, back > .5 ? (i ? 1 : -1) * (joy > .5 ? 1 : -1) : i ? 1 : -1); return P(`M${a[0]} ${a[1]} Q${k[0]} ${k[1]} ${h[0]} ${h[1]}`, p.pop, 46) + (dn > .4 && !i ? '' : C(h[0], h[1], 27, SKIN)); };
  o += G(FX, MY, legs(c, pose) + sleeve(1) + trunk(c, face, pose) + sleeve(0), z);
  o += G(MX + 178, MY - 700, bulb(on1, c), on1 ? 1.15 + .12 * Math.exp(-(t - K) * 8) : 1, wob);
  return o; });

/* ─── ٣ كشك الهاتف ─── الطرد جاهز بشنطته والسمّاعة على أذنه، والسلك مقطوع. */
/** سلك هاتف ملولب بين نقطتين، ونقطة ثالثة تشدّه. */
const curl = (a: Pt, m: Pt, z: Pt, n: number, r: number, q: string, w = 8) => { const N = n * 10, L = Array.from({length: N + 1}, (_, i) => { const k = i / N, g = 2 * Math.PI * n * k, f = Math.min(1, Math.min(k, 1 - k) * n), u = (1 - k) * (1 - k), v = 2 * k * (1 - k), s = k * k; return `${(a[0] * u + m[0] * v + z[0] * s + r * f * Math.sin(g)).toFixed(1)} ${(a[1] * u + m[1] * v + z[1] * s - r * .8 * f * (1 - Math.cos(g))).toFixed(1)}`; }); return P('M' + L.join(' L'), q, w); };
/** طرف مقطوع بأسلاكه الثلاثة. */
const fray = (x: number, y: number, r: number, t: number) => G(x, y, R(-10, -14, 20, 24, 5, LEAD) + P('M-6 10 q-10 12 -15 26', RED, 7) + P('M0 10 v32', GOLD, 7) + P('M6 10 q10 12 16 24', GREEN, 7) + ((t * 1.7) % 1 < .25 ? P('M-26 46 l-12 14 M0 54 v17 M25 44 l12 14', RUST, 6) : ''), 1, r);
/** تذكرة رمز: أربع نقاط، ولا رقم. */
const ticket = (q: string) => D('M-92 -62 H92 q16 0 16 16 V-20 a20 20 0 0 0 0 40 V46 q0 16 -16 16 H-92 q-16 0 -16 -16 V20 a20 20 0 0 0 0 -40 V-46 q0 -16 16 -16Z', q, `stroke="${WH}" stroke-width="9" stroke-linejoin="round"`) + [-57, -19, 19, 57].map((x) => C(x, 0, 13.5, WH)).join('');
type Mood = {eyes: 'dot' | 'shut' | 'joy'; mouth: 'flat' | 'sad' | 'grin'; look?: number};
/** طرد بوجه يتغيّر مزاجه. المرساة أسفله بلا رجلين. */
const crate = (w: number, h: number, tape: string, {eyes, mouth, look = 0}: Mood) => R(-w / 2, -h, w, h, 16, WOOD) + D(`M${w / 2 - w * .13} ${-h} H${w / 2 - 16} q16 0 16 16 V-16 q0 16 -16 16 H${w / 2 - w * .13}Z`, KRAFT) + R(-w * .12, -h, w * .24, h * .27, 0, tape)
  + [-1, 1].map((s) => { const x = s * w * .17 + look * w * .04, y = -h * .5; return eyes === 'dot' ? C(x, y, w * .048, HAIR) : P(eyes === 'joy' ? `M${x - w * .06} ${y + 6} q${w * .06} ${-h * .1} ${w * .12} 0` : `M${x - w * .06} ${y} q${w * .06} ${h * .06} ${w * .12} 0`, HAIR, 9) + (eyes === 'shut' ? P(`M${x - w * .07} ${y - 26 - s * 8} L${x + w * .07} ${y - 26 + s * 8}`, HAIR, 8) : ''); }).join('')
  + (mouth === 'grin' ? D(`M${-w * .13} ${-h * .36} H${w * .13} C${w * .12} ${-h * .12} ${-w * .12} ${-h * .12} ${-w * .13} ${-h * .36}Z`, HAIR) + oval(0, -h * .215, w * .07, h * .042, RED) : P(mouth === 'sad' ? `M${-w * .08 + look * 8} ${-h * .25} q${w * .08} ${-h * .09} ${w * .16} 0` : `M${-w * .06 + look * 8} ${-h * .29} h${w * .12}`, HAIR, 9)) + [-1, 1].map((s) => C(s * w * .31, -h * .35, w * .05, RED, 'opacity=".32"')).join('');
const wrongnum = film((c, un) => { const {t, d, p, S} = c, G1 = c.at('غلط|wrong', d * .36), K = c.at('أو|otp', d * .74), X0 = 614, Y0 = 1396, ok = t > K, on1 = e(t, K, .2), sad = t > G1 - .05 && t < K - .3, fly = cl((t - K + .5) / .5);
  const hop = ok ? 62 * Math.abs(Math.sin(Math.PI * cl((t - K - .04) / .92) * 2)) * (t - K < .5 ? 1 : .5) : 0, sigh = (t - G1) % 1.5, slump = sad ? 1 - .075 * Math.sin(Math.PI * cl(sigh / 1.1)) : ok ? 1 + .05 * Math.sin(hop / 62 * 1.6) : 1 + .008 * sin(t, .6);
  // جوّا الكشك: زجاجه ومصباحه وهاتفه
  let k = R(-304, -600, 608, 560, 0, on1 > .5 ? CREAM : ASH) + P('M-102 -600 V-40 M102 -600 V-40 M-304 -458 H304 M-304 -318 H304 M-304 -178 H304', p.vivid, 9, 'opacity=".17"') + R(-304, -600, 608, 20, 0, '#000', 'opacity=".1"');
  k += D('M-60 -586 H60 L160 -44 H-160Z', GOLD, `opacity="${(.3 * on1).toFixed(2)}"`) + D('M-56 -586 H56 C50 -548 -50 -548 -56 -586Z', ok ? WH : STEEL) + R(-70, -592, 140, 14, 6, p.ink);
  k += R(136, -548, 156, 252, 20, p.ink) + R(158, -524, 62, 12, 6, p.soft) + C(264, -518, 11, ok ? GREEN : RED) + [0, 1, 2].map((r) => [0, 1, 2].map((i) => C(176 + i * 38, -466 + r * 37, 12.5, WH)).join('')).join('') + R(170, -344, 88, 24, 8, p.soft) + P('M136 -512 h-22 v-16 M114 -512 v16', STEEL, 10);
  // الطرد ورجلاه، والشنطة بيده
  const w = 262, h = 240, PX = -158, FY = -44, by = FY - 58 - hop, rx = PX + 162, ry = by - 138 + (ok ? 0 : 3 * sin(t, .6)), splay = hop > 4 ? 14 : 0;
  k += [-1, 1].map((s) => P(`M${PX + s * 54} ${by - 6} L${PX + s * (54 + splay)} ${FY - hop * .82 - 10}`, p.ink, 16) + R(PX + s * (54 + splay) - 29, FY - hop * .82 - 19, 42, 19, 9, p.ink)).join('');
  k += S2(PX, by, crate(w, h, p.pop, ok ? {eyes: 'joy', mouth: 'grin'} : sad ? {eyes: 'shut', mouth: 'sad', look: .3} : {eyes: 'dot', mouth: 'flat', look: t < G1 ? 1 : .4}), 2 - slump, slump);
  // رقم كلّه نقاط: غلط، ثم صحيح
  const say = b(t, G1 - .06, .35); if (say > 0) k += G(-84, -494 + 3 * sin(t, .6), R(-172, -52, 344, 104, 30, WH) + D('M150 -18 L206 4 L150 26Z', WH) + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => C(-74 + i * 23 + Math.floor(i / 3) * 14, 0, 8.5, p.ink)).join('') + (ok ? C(-128, 0, 33, GREEN) + P('M-142 1 L-132 12 L-113 -11', WH, 8) : C(-128, 0, 33, p.vivid) + P('M-140 -12 L-116 12 M-116 -12 L-140 12', WH, 8)), say * (ok ? 1 + .1 * Math.exp(-(t - K) * 8) : 1));
  // السلك: طرفان مقطوعان يتدليان، ثم تجمعهما التذكرة
  const TX = 168, TY = -150, sw = 1 - io(t, K - .3, .3), e1: Pt = mix([TX - 116, TY], [62 + 11 * sin(t, .5), -110], sw), e2: Pt = mix([TX + 112, TY], [206 + 10 * sin(t, .5, 2), -146], sw), rec: Pt = [rx - 2, ry + 72];
  k += curl(rec, mix([rx + 6, TY + 76], [rx + 4, -112], sw), e1, sw > .5 ? 4 : 5, 13, p.ink) + curl([214, -298], mix([316, -250], [220, -230], sw), e2, 7, 14, p.ink);
  if (sw > .3) k += fray(e1[0], e1[1] + 8, -8 + 8 * sin(t, .5), t) + fray(e2[0], e2[1] + 8, 8 * sin(t, .5, 2), t + .3);
  // السمّاعة على أذنه وذراعه تمسكها
  k += G(rx, ry, R(-17, -78, 34, 156, 17, p.pop) + R(-42, -90, 48, 54, 17, p.pop) + R(-42, 36, 48, 54, 17, p.pop), 1, 6) + P(`M${PX + 122} ${by - 74} Q${PX + 170} ${by - 58} ${rx + 8} ${ry + 14}`, p.ink, 15) + R(rx - 20, ry - 4, 43, 25, 12, p.ink);
  if (ok) k += [0, 1].map((i) => { const u = ((t - K) * 1.3 + i * .5) % 1; return P(`M${rx + 38 + 24 * u} ${ry - 92 - 8 * u} q${20 + 12 * u} ${30 + 6 * u} 0 ${62 + 16 * u}`, p.vivid, 9, `opacity="${(1 - u).toFixed(2)}"`); }).join('');
  // الإطار الأحمر فوق كل ما في الداخل، وبابه مفتوح
  const pane = (u: number, v: number) => `${(-352 - 150 * u).toFixed(1)} ${lerp(lerp(-690, -722, u), lerp(-44, 20, u), v).toFixed(1)}`, leaf = `M${pane(0, 0)} L${pane(1, 0)} L${pane(1, 1)} L${pane(0, 1)}Z`;
  k += D('M-386 -694 C-330 -806 330 -806 386 -694Z', p.vivid) + D('M-386 -694 C-330 -806 330 -806 386 -694 C320 -744 -320 -744 -386 -694Z', WH, 'opacity=".16"') + R(-360, -700, 58, 660, 0, p.vivid) + R(302, -700, 58, 660, 0, p.vivid) + R(-360, -700, 720, 108, 0, p.vivid) + R(-396, -712, 792, 26, 10, p.vivid) + R(-396, -712, 792, 26, 10, '#000', 'opacity=".18"') + R(-262, -676, 524, 72, 12, WH) + G(0, -640, un(T(0, 20, S('هاتف', 'Phone'), 60, p.ink))) + R(330, -592, 12, 540, 0, '#000', 'opacity=".12"') + R(-396, -44, 792, 44, 8, p.ink);
  k += D(leaf, p.vivid) + D(leaf, '#000', 'opacity=".12"') + [0, 1, 2, 3].map((r) => { const v = .05 + r * .225; return D(`M${pane(.16, v)} L${pane(.84, v)} L${pane(.84, v + .19)} L${pane(.16, v + .19)}Z`, CREAM, 'opacity=".85"'); }).join('') + C(-480, -330, 11, GOLD);
  k += P(`M${PX - 126} ${by - 104} Q${PX - 176} ${by - 74} -350 ${-128 - hop * 1.1}`, p.ink, 15) + G(-350, -hop * 1.1 - 2, P('M-24 -112 V-130 q0 -10 10 -10 h28 q10 0 10 10 v18', RUST, 11) + R(-78, -114, 156, 114, 16, GOLD) + R(-50, -114, 16, 114, 0, RUST) + R(34, -114, 16, 114, 0, RUST) + R(-15, -68, 30, 21, 5, WH), 1, hop * .12);
  let o = oval(540, 1402, 470, 12, p.ink, 'opacity=".12"') + G(X0, Y0, k);
  if (fly > 0) { const u = 1 - Math.pow(1 - fly, 2), x = lerp(-420, TX, u), y = lerp(-540, TY, fly * fly) - 40 * Math.sin(Math.PI * fly); o += G(X0 + x, Y0 + y, ticket(p.pop), lerp(.7, 1.1, fly) * (ok ? 1 + .16 * Math.exp(-(t - K) * 9) : 1), lerp(-220, 0, u) + (ok ? 9 * jolt(t, K, 30, 7) : 0)); }
  return o + spark(X0 + TX, Y0 + TY, (t - K) / .45, GOLD, 128, 205, 14); });

/* ─── ٤ «قريب» ─── الكاميرا ترجع لورا: السيارة واقفة على القمر، والأرض نقطة في الزاوية. */
/** وجه السائق: قبعة وشنب، وblush من ٠ إلى ١ احمراره. */
const driver = (t: number, blush: number, x: number, y: number, caught: number) => { const shut = (t + .4) % 2.9 < .11 ? .12 : 1; return R(-24, 40, 48, 46, 18, '#E3B388') + [-1, 1].map((s) => C(s * 63, 6, 15, SKIN) + C(s * 63, 6, 15, RED, `opacity="${(.75 * blush).toFixed(2)}"`)).join('') + D('M-62 -20 C-62 48 -36 74 0 74 C36 74 62 48 62 -20Z', SKIN) + D('M-62 -20 C-62 48 -36 74 0 74 C36 74 62 48 62 -20Z', RED, `opacity="${(.72 * blush).toFixed(2)}"`) + D('M-65 -8 V-34 H-50 V-18Z M65 -8 V-34 H50 V-18Z', HAIR)
  + [-1, 1].map((s) => caught > .5 ? C(s * 25, -2, 17, WH) + C(s * 25 + x * 8, -2 + y * 8, 8, HAIR) : `<g transform="translate(${s * 25 + x * 4} 0) scale(1 ${shut})">` + C(0, 0, 8, HAIR) + '</g>').join('') + (caught > .5 ? P('M-40 -30 q14 -12 28 -4 M40 -30 q-14 -12 -28 -4', HAIR, 7) : P('M-40 -18 q14 -10 28 -2 M40 -18 q-14 -10 -28 -2', HAIR, 7)) + P('M-1 6 q-10 14 4 17', TAN, 6)
  + (caught > .5 ? P('M-14 54 q7 -9 14 0 t14 0', HAIR, 6) : D('M-22 44 H22 C18 66 -18 66 -22 44Z', WH)) + D('M-40 38 C-30 18 -8 22 0 30 C8 22 30 18 40 38 C22 48 8 44 0 40 C-8 44 -22 48 -40 38Z', HAIR)
  + D('M-66 -22 C-74 -104 74 -104 66 -22Z', GOLD) + R(-104, -36, 150, 21, 10, RUST) + C(0, -84, 8, RUST) + R(-20, -72, 40, 26, 6, WH); };
/** قبضة وإبهام لفوق: bend ينزّل الإبهام. */
const thumb = (bend: number) => G(-10, -22, R(-13, -56, 26, 66, 13, SKIN), 1, -8 + 118 * bend) + R(-34, -28, 66, 60, 20, SKIN) + P('M-30 -8 h30 M-31 9 h30', TAN, 4) + R(-36, 26, 70, 22, 9, WH);
/** سيارة توصيل مقدّمتها لليسار، والمرساة على الأرض تحت وسطها. */
const van = (c: Ctx, roll: number, inside: string) => { const p = c.p; return D('M-96 -326 H232 q30 0 30 30 V-44 H-96Z', WH) + D('M-96 -326 H-120 Q-178 -326 -204 -286 L-252 -196 Q-292 -184 -292 -148 V-44 H-96Z', WH) + R(-96, -326, 8, 282, 0, ASH) + D('M-292 -96 H262 V-44 H-292Z', p.ink) + R(-292, -112, 554, 16, 0, p.pop) + D('M-128 -292 H-134 Q-166 -292 -182 -264 L-216 -200 H-196 L-196 -190 H-112 V-292Z', p.ink)
  + inside + R(-222, -196, 118, 14, 7, STEEL) + R(-296, -152, 22, 32, 8, '#FFE9B8') + R(-306, -70, 26, 26, 8, LEAD) + R(254, -70, 18, 26, 6, LEAD) + G(100, -210, C(0, 0, 54, p.light) + D('M-30 -14 L0 -28 L30 -14 V18 L0 32 L-30 18Z', WOOD) + P('M-30 -14 L0 0 L30 -14 M0 0 V32', BARK, 5)) + [-186, 160].map((x) => D(`M${x - 66} -44 A66 66 0 0 1 ${x + 66} -44Z`, p.ink) + G(x, -40, C(0, 0, 50, HAIR) + C(0, 0, 23, ASH) + [0, 1, 2, 3].map((i) => G(0, 0, R(-3, -20, 6, 14, 2, LEAD), 1, i * 90 + 20)).join(''), 1, roll)).join(''); };
/** نجمة أو قرص الأرض من بعيد. */
const earth = (t: number) => C(0, 0, 82, WH, 'opacity=".16"') + C(0, 0, 64, '#3DB5E6') + `<clipPath id="fdEarth"><circle cx="0" cy="0" r="64"/></clipPath><g clip-path="url(#fdEarth)" transform="rotate(-14)"><g transform="translate(${((t * 5) % 128).toFixed(1)} 0)">` + [-128, 0].map((x) => G(x, 0, D('M-52 -34 C-30 -56 4 -44 -4 -24 C-10 -8 -30 -14 -34 4 C-38 22 -58 6 -60 -10Z M10 6 C26 -6 48 2 44 22 C40 44 22 56 14 40 C8 28 -2 16 10 6Z M22 -46 C36 -52 52 -40 46 -30 C38 -22 18 -34 22 -46Z', GREEN))).join('') + '</g></g>';
const wherevan = film((c, un) => { const {t, d, p, S} = c, near = c.at('قريب|almost', d * .3), w = c.at('وين|where', d * .53), K = c.at('جي|gps', d * .82), k = io(t, w - .62, .95), zm = Math.exp(lerp(Math.log(1.8), 0, k)), fx = lerp(402, 540, k), fy = lerp(846, 1000, k), sy = lerp(1098, 1000, k), hit = t > K, red = e(t, K + .02, .35), caught = t > K - .02 ? 1 : 0;
  const MX = 566, MY = 1716, MR = 634, on2 = (x: number) => MY - Math.sqrt(MR * MR - (x - MX) * (x - MX)), VX = 574, VY = MY - MR + 4, bump = hit ? 16 * Math.abs(jolt(t, K, 14, 6)) : 0;
  // السماء لا تظهر إلا حين ترجع الكاميرا
  let sky = [[96, 660, 7], [420, 640, 5], [640, 668, 8], [1010, 860, 6], [66, 880, 5], [760, 650, 4], [1000, 1010, 5], [250, 632, 4]].map(([x, y, r], i) => C(x, y, r * (1 + .35 * sin(t, .5, i * 2)), WH, `opacity="${(k * .9).toFixed(2)}"`)).join('') + G(944, 700, earth(t), .4 + .6 * k, 0, k > .3 ? cl((k - .3) / .5) : 0);
  let g = C(MX, MY, MR, p.light) + C(MX, MY, MR - 26, WH, 'opacity=".35"') + [[330, 1236, 54], [700, 1300, 70], [930, 1330, 44], [170, 1370, 46], [470, 1376, 40], [560, 1190, 26], [820, 1206, 30]].map(([x, y, r]) => oval(x, y, r, r * .42, p.soft) + oval(x, y + r * .1, r * .84, r * .3, p.soft, 'opacity=".5"') + P(`M${x - r * .8} ${y - r * .3} a${r} ${r * .42} 0 0 1 ${r * 1.6} 0`, WH, 6, 'opacity=".8"')).join('');
  // العلم مغروز في السطح
  const FX2 = 902, FY2 = on2(FX2); g += G(FX2, FY2, P('M0 6 V-250', ASH, 13) + C(0, -254, 11, GOLD) + D(`M6 -244 C44 ${-262 + 8 * sin(t, .5)} 70 ${-222 + 8 * sin(t, .5, 1)} 118 ${-238 + 8 * sin(t, .5, 2)} V${-150 + 8 * sin(t, .5, 2)} C76 ${-132 + 8 * sin(t, .5, 1)} 44 ${-172 + 8 * sin(t, .5)} 6 -152Z`, RED), .84, 21);
  // السيارة والسائق طالع من شبّاكها
  const lean = 1.6 * sin(t, .55), hide = 26 * red, inside = P(`M-120 -168 Q-170 -150 -176 ${-196 + hide * .5}`, GOLD, 66) + G(-172, -258 + hide, driver(t, red, lerp(0, -1, caught), -.1, caught), 1.02, lean - 7);
  g += oval(VX, VY + 2, 300, 12, p.ink, 'opacity=".2"') + G(VX, VY - bump, van(c, 0, inside) + P(`M-150 -170 Q${-226 - 10 * sin(t, .9)} -120 ${-286} ${-208 + 40 * red}`, GOLD, 40) + G(-290, -236 + 40 * red, thumb(e(t, K + .1, .35)), 1.12, -6 + 4 * sin(t, 1.1) * (1 - red)));
  // الدبّوس ينزل عنده بوجه لا يجامل
  const fall = cl((t - K + .3) / .3); if (fall > 0) { const x = 136, y = on2(x) + 6, sq = hit ? 1 + .2 * jolt(t, K, 26, 7) : 1; g += oval(x, y, 60 * fall, 11, p.ink, 'opacity=".25"') + S2(x, y - 330 * (1 - fall * fall), D('M0 0 C-60 -92 -128 -150 -128 -232 A128 128 0 1 1 128 -232 C128 -150 60 -92 0 0Z', p.pop, `stroke="${WH}" stroke-width="12"`) + C(0, -232, 84, WH) + [-1, 1].map((s) => C(s * 30 + 9, -238, 11, HAIR) + P(`M${s * 30 + 9 - 20} ${-262 + s * 5} L${s * 30 + 9 + 20} ${-262 - s * 5 + (s > 0 ? -6 : 0)}`, HAIR, 9)).join('') + P('M-10 -196 h36', HAIR, 9), (.56 + .38 * fall) / sq, (.56 + .38 * fall) * sq); if (hit) g += [-1, 1].map((s) => [0, 1].map((i) => { const u = cl((t - K) / .55); return C(x + s * (50 + (70 + 30 * i) * u), y - 8 - 34 * i * u, 20 * (1 - u), WH, 'opacity=".8"'); }).join('')).join(''); }
  // «قريب»: ثلاث نقاط أولاً، ثم الكلمة على نطقها
  const word = S('قريب', 'Almost there'), z = word.length > 6 ? 62 : 92, W1 = width(word, z) + 78, on3 = t > near - .1, u = on3 ? b(t, near - .1, .35) : 0, bw = lerp(150, W1, u), bh = lerp(92, z * 1.1 + 56, u), sc = b(t, .1, .35) * (1 - .1 * k) * (hit ? 1 - .25 * e(t, K, .3) : 1), bx = Math.min(VX - 40, 700 - W1 / 2) - 66 * k, by2 = VY - 362 - bh / 2 * (1 - .1 * k);
  g += G(bx - (1 - u) * 60, by2 + 4 * sin(t, .5) + 24 * red, R(-bw / 2, -bh / 2, bw, bh, 34, WH) + D(`M${-bw / 2 + 34} ${bh / 2 - 8} L${-bw / 2 + 10} ${bh / 2 + 42} L${-bw / 2 + 92} ${bh / 2 - 8}Z`, WH) + (on3 ? G(0, 0, un(T(0, z * .35, word, z, p.ink)), cl(u, .3, 1)) : [-1, 0, 1].map((i) => C(i * 34, -7 * Math.max(0, sin(t, 1.3, -i * .9)), 10, p.ink)).join('')), sc, red * 8);
  return sky + `<g transform="translate(540 ${sy.toFixed(1)}) scale(${zm.toFixed(4)}) translate(${(-fx).toFixed(1)} ${(-fy).toFixed(1)})">${g}</g>`; });

/* ─── ٥ الملصق يضحك ─── الممحاة تدغدغه والكود باقٍ، ثم يلفّ السهم اللي وراه إلى باب جديد. */
/** ممحاة وردية بغلاف ورق: مقبضها عند الصفر وطرفها لليسار بطول L، وكل حكّة تقصّرها. */
const eraser = (L: number) => { const h = 132, x = -L, body = `M${x + 34} ${-h / 2} H20 V${h / 2} H${x + 6} q-22 0 -18 -20 L${x + 8} ${-h / 2 + 22} q4 -22 26 -22Z`; return D(body, WH) + D(body, RED, 'opacity=".5"') + D(`M-62 ${-h / 2 - 5} H48 q12 0 12 12 V${h / 2 - 7} q0 12 -12 12 H-76Z`, LEAD) + D(`M-62 ${-h / 2 - 5} h22 L-54 ${h / 2 + 5} h-22Z`, WH); };
/** ملصق حيّ: المرساة وسط حافته العليا، والكود بطنه. k مقدار الدغدغة. */
const placard = (c: Ctx, un: Un, t: number, mood: 'laugh' | 'smug' | 'happy', k: number) => { const {p} = c, w = 334, h = 566, ey = 108, q = [-1, 1], jaw = ey + 114 + 9 * sin(t, 4.6), n = (v: number) => v.toFixed(1);
  const eye = (s: number) => mood === 'laugh' ? P(`M${s * 90} ${ey - 21} L${s * 48} ${ey} L${s * 90} ${ey + 21}`, p.ink, 13) : mood === 'happy' && s < 0 ? P(`M${s * 66 - 25} ${ey + 7} q25 -32 50 0`, p.ink, 13) : C(s * 66 + (mood === 'smug' ? 6 : 0), ey, 15, p.ink);
  const arm = (s: number) => { const point = mood === 'happy' && s < 0, a: Pt = [s * 160, lerp(222, 128, k)], m = mix(point ? [-206, 236] : [s * 216, 246], [s * 214, 112], k), z = mix(point ? [-232 + 5 * sin(t, 1.6), 300] : [s * 176, 296], [s * (200 + 12 * sin(t, 3.1, s)), 14 + 14 * sin(t, 3.1, s * 1.4)], k); return P(`M${n(a[0])} ${n(a[1])} Q${n(m[0])} ${n(m[1])} ${n(z[0])} ${n(z[1])}`, p.ink, 15); };
  return q.map((s) => G(s * 66, h - 8, P('M0 0 V58', p.ink, 16) + R(-34, 50, 46, 21, 10, p.ink), 1, k * 28 * sin(t, 2.4, s * 1.57))).join('') + R(-w / 2 + 8, 12, w, h, 16, '#000', 'opacity=".14"') + R(-w / 2, 0, w, h, 16, WH) + R(-w / 2 + 11, 11, w - 22, h - 22, 9, 'none', `stroke="${p.vivid}" stroke-width="8"`) + q.map((s) => C(s * 137, 32, 12, LEAD) + C(s * 137 - 3, 29, 4, WH)).join('')
    + q.map(eye).join('') + q.map((s) => C(s * 110, ey + 54, 19, RED, 'opacity=".3"')).join('') + (mood === 'laugh' ? D(`M-60 ${ey + 34} H60 C56 ${n(jaw)} -56 ${n(jaw)} -60 ${ey + 34}Z`, p.ink) + oval(0, ey + 82, 28, 13, RED) : mood === 'smug' ? P(`M-32 ${ey + 52} q38 28 68 -8`, p.ink, 13) : D(`M-44 ${ey + 36} H44 C40 ${ey + 96} -40 ${ey + 96} -44 ${ey + 36}Z`, p.ink) + oval(0, ey + 70, 20, 9, RED))
    + G(0, 398, un(G(-130, -130, qr('https://qr.lynomia.com/', 260, p.ink)))) + q.map(arm).join(''); };
/** باب بإطار: المرساة أسفل وسطه، وopen يفتحه على نور. */
const gate = (c: Ctx, w: number, h: number, q: string, open = 0) => R(-w / 2 - 15, -h - 15, w + 30, h + 15, 10, c.p.ink) + R(-w / 2, -h, w, h, 4, open > 0 ? CREAM : c.p.deep) + (open > 0 ? D(`M${-w / 2} 0 L${-w * .22} ${-h * .2} H${w / 2} V0Z`, GOLD, 'opacity=".55"') : '') + `<g transform="translate(${-w / 2} 0) skewY(${(9 * open).toFixed(2)}) scale(${(1 - .72 * open).toFixed(3)} 1)">` + R(0, -h, w, h, 4, q) + R(w * .14, -h * .9, w * .72, h * .34, 6, '#000', 'opacity=".13"') + R(w * .14, -h * .47, w * .72, h * .36, 6, '#000', 'opacity=".13"') + C(w * .86, -h * .5, 11, GOLD) + '</g>';
const linkchanged = film((c, un, face) => { const {t, d, p, S} = c, A = c.at('رابط|link', d * .3), B = c.at('تغي|changed', d * .42), Ly = c.at('لنوميا|lynomia', d * .6), K = c.at('كيو|qr', d * .8), X0 = 632, Y0 = 632, G0 = 1396, z = 1.1, ok = t > K, stop = io(t, B - .02, .3), rub = 1 - stop, rb = rub * sin(t, 2.5);
  let o = C(632, 990, 396, p.soft, 'opacity=".3"') + oval(560, G0 + 6, 480, 12, p.ink, 'opacity=".12"');
  // بيت ببابين: القديم فوق ينسدّ، والجديد تحت ينفتح
  const slam = (a: number) => cl((t - a + .16) / .16), open = b(t, K - .02, .34), dy = 5 * jolt(t, A, 34, 9) + 5 * jolt(t, B, 34, 9);
  o += R(26, 664, 232, G0 - 664, 0, p.vivid) + D('M2 672 L142 598 L282 672Z', p.ink) + R(26, 672, 232, 14, 0, '#000', 'opacity=".12"') + R(40, 984, 204, 18, 6, p.ink) + [[34, 1112], [222, 1164], [34, 1270], [214, 704], [34, 760], [222, 1330], [34, 930]].map(([x, y]) => R(x, y, 28, 13, 3, RUST, 'opacity=".55"')).join('');
  o += G(142 + dy, 984, gate(c, 130, 232, LEAD));
  o += [[A, -21], [B, 21]].map(([a, r]) => { const u = slam(a); return u > 0 ? G(142 + dy, 866, R(-108, -20, 216, 40, 6, WOOD) + R(-108, 10, 216, 10, 4, BARK) + [-88, 88].map((x) => C(x, -2, 7, HAIR)).join(''), 2.1 - 1.1 * u, r, u) : ''; }).join('');
  if (open > 0) o += D(`M66 ${G0} L218 ${G0} L330 1424 H20Z`, GOLD, `opacity="${(.5 * cl(open)).toFixed(2)}"`);
  o += G(142, G0, gate(c, 148, 268, GREEN, open)) + R(62, 1036, 160, 64, 12, WH, `stroke="${p.ink}" stroke-width="7"`) + G(142, 1068, un(T(0, 17, S('جديد', 'New'), 50, p.ink)));
  // السهم على العمود نفسه وراء الملصق
  const creak = t > Ly && t < K - .34 ? .9 * Math.sin(t * 40) * cl((t - Ly) / .2) : 0, sw = cl((t - K + .34) / .34), ang = lerp(17, -26, sw * sw) + creak + 9 * jolt(t, K, 20, 5), tag = S('الرابط', 'Link');
  o += R(X0 - 19, 606, 38, G0 - 606, 8, WOOD) + R(X0 + 5, 606, 14, G0 - 606, 6, BARK) + R(X0 - 60, G0 - 24, 120, 28, 12, BARK);
  o += G(X0, 1000, D('M-382 0 L-296 -72 V-46 H60 V46 H-296 V72Z', RED, `stroke="${WH}" stroke-width="8" stroke-linejoin="round"`) + G(-266, 0, un(T(0, 16, tag, tag.length > 4 ? 48 : 56, WH))), 1, ang);
  // الملصق يتلوّى من الدغدغة
  o += G(X0, Y0, placard(c, un, t, ok ? 'happy' : rub > .3 ? 'laugh' : 'smug', rub), 1, rub * (1.5 * sin(t, 4.6) + 1.5 * rb) + .5 * sin(t, .5));
  // الرجل بممحاة بحجم رغيف، تذوب والكود باقٍ
  const wear = cl(t / Math.max(1, B)), L = lerp(268, 122, wear), MX = 918 - 10 * rb, slap = e(t, K, .16), pose: Pose = {drop: 6 + 6 * Math.abs(rb), lean: lerp(-11 + 3 * rb, 1, stop), feet: [[-66 + 10 * rb / z, 0], [48 + 10 * rb / z, 0]], toe: [1, 1], knee: [1, -1], tilt: lerp(-4, ok ? -9 * slap : 6, stop), look: ok ? {x: -1, y: .1, mouth: 'grin', brow: .6} : t > Ly ? {x: -1, y: .2, eyes: 'wide', mouth: 'oh', brow: 1} : stop > .4 ? {x: -1, y: .6, eyes: 'wide', mouth: 'worry', brow: 1} : {x: -1, y: .7, mouth: 'worry', brow: .2}};
  const hold = mix([756 + 40 * rb, 1076 - 26 * rb], [800, 1190], stop), sh = (i: number): Pt => { const [x, y] = shoulder(i, pose); return [MX + x * z, G0 + y * z]; }, reach = (i: number, h: Pt, side: number, l = 96) => { const s = sh(i), k = joint(s, h, l * z, l * z, side), q: Pt = [2 * k[0] - (s[0] + h[0]) / 2, 2 * k[1] - (s[1] + h[1]) / 2], m = mix(k, q, .45); return P(`M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${h[0].toFixed(1)} ${h[1].toFixed(1)}`, p.pop, 50); };
  // فتات الممحاة: يتساقط ويتكوّم
  const heap = Array.from({length: 26}, (_, i) => { const r = Math.floor(Math.sqrt(i)), k = i - r * r, x = 736 + (k - r) * 15, y = G0 - 4 - (4 - r) * 13; return wear * 26 > 25 - i ? C(x, y, 11, WH) + C(x, y, 11, (i * 7) % 3 ? RED : LEAD, 'opacity=".62"') : ''; }).join('');
  // يد على الممحاة، والثانية معها، ثم على راسه حين يفهم
  const rot = lerp(lerp(-9, 24, stop), 52, slap), h0 = mix([hold[0] - 4, hold[1] - 38], [808, 1218 + 16 * slap], stop), scratch = ok ? 0 : 10 * sin(t, 2.2), far = mix([hold[0] + 22, hold[1] + 44], [MX + 54 + scratch, 798 - 6 * slap], stop), mine = G(lerp(hold[0], 800, slap), lerp(hold[1], 1222, slap), eraser(L), 1, rot);
  o += G(MX, G0, legs(c, pose), z) + heap + (rub > .2 ? Array.from({length: 9}, (_, i) => { const u = (t * 1.9 + i * .37) % 1, x = 700 - 30 * (i % 4) + 26 * u + 9 * i, y = 1110 + 262 * u * u, r = 8 + (i % 3) * 2; return C(x, y, r, WH) + C(x, y, r, i % 3 ? RED : LEAD, 'opacity=".62"'); }).join('') : '');
  o += (stop > .5 ? mine : '') + G(MX, G0, trunk(c, face, pose), z) + (stop > .5 ? '' : reach(1, far, 1) + mine) + reach(0, h0, -1) + (stop > .5 ? reach(1, far, 1, 100) : '');
  o += stop > .5 ? G(h0[0], h0[1] - 6, grip(0, 0, .76, -1), 1, rot - 20) + G(far[0] - 6, far[1] + 4, grip(0, 0, .82, -1), 1, -26) : G(h0[0], h0[1] + 4, grip(0, 0, .74, -1), 1, rot) + G(far[0] - 8, far[1] - 2, grip(0, 0, .74, 1), 1, rot);
  // قطرات تعب
  if (rub > .4) o += [0, 1].map((i) => { const u = (t * 1.5 + i * .5) % 1; return G(972 + 34 * u + 8 * i, 800 - 60 * u + 90 * u * u + i * 24, D('M0 -18 C11 0 11 13 0 13 C-11 13 -11 0 0 -18Z', LEAD), 1.3 + .3 * i, 38, cl(3 * Math.sin(Math.PI * u))); }).join('');
  return o + spark(142, 1250, (t - K) / .45, GOLD, 110, 190, 14) + (ok ? spark(MX + 48, 800, (t - K) / .3, p.ink, 62, 92, 7) : ''); });

/* ─── ٦ شارع الأبواب ─── خمسة أبواب بوجوه: واحد ينفتح ويكبر على قدّه، والأربعة ترتاح. */
/** غرض كل باب على لوحته: فقاعة، وورقة تقويم، ونقاط رمز، ودبّوس، ومربّع كود. لا شعار ولا رقم. */
const SIGN: ((q: string, k: string) => string)[] = [
  (q) => D('M0 -30 C24 -30 38 -17 38 0 C38 18 24 30 0 30 C-6 30 -11 29 -16 27 L-36 37 L-29 17 C-35 12 -38 6 -38 0 C-38 -17 -24 -30 0 -30Z', q) + [-16, 0, 16].map((x) => C(x, 0, 5.5, WH)).join(''),
  (q, k) => R(-35, -30, 70, 66, 9, q) + R(-28, -10, 56, 40, 4, WH) + [-18, 18].map((x) => R(x - 4, -40, 8, 20, 4, k)).join('') + [0, 1, 2, 3, 4, 5].map((i) => R(-23 + (i % 3) * 17, -4 + Math.floor(i / 3) * 17, 12, 12, 3, i === 4 ? RED : ASH)).join(''),
  () => '',
  (q) => D('M0 38 C-24 8 -30 -2 -30 -14 A30 30 0 1 1 30 -14 C30 -2 24 8 0 38Z', q) + C(0, -13, 12, WH),
  (q, k) => [[-34, -34], [10, -34], [-34, 10]].map(([x, y]) => R(x, y, 26, 26, 5, k) + R(x + 6, y + 6, 14, 14, 2, WH) + R(x + 10, y + 10, 6, 6, 1, k)).join('') + [[10, 10], [24, 10], [17, 18], [10, 28], [28, 26], [-4, -20], [-4, 2], [2, 16]].map(([x, y]) => R(x, y, 8, 8, 1, k)).join(''),
];
type Face5 = {eyes: 'wide' | 'shut' | 'half' | 'joy'; mouth: 'slot' | 'smile' | 'yawn' | 'oh'; x?: number; y?: number; k?: number};
/** باب بوجه: عينان على عتبته وفمه فتحة البريد. المرساة أسفل وسطه. */
const chum = (c: Ctx, i: number, q: string, w: number, h: number, f: Face5) => { const k = c.p.ink, u = w / 2, ey = -h + 72, my = ey + 46, X = f.x || 0, Y = f.y || 0;
  const top = i === 0 ? D(`M${-u} ${-h + u} A${u} ${u} 0 0 1 ${u} ${-h + u} V0 H${-u}Z`, q) : i === 4 ? D(`M${-u} 0 V${-h + 44} H${-u + 26} V${-h + 20} H${-u + 52} V${-h - 4} H${u - 52} V${-h + 20} H${u - 26} V${-h + 44} H${u} V0Z`, q) : i === 3 ? D(`M${-u} 0 V${-h + 60} C${-u} ${-h - 24} ${u} ${-h - 24} ${u} ${-h + 60} V0Z`, q) : R(-u, -h, w, h, 14, q);
  const awn = i === 1 ? [0, 1, 2, 3].map((n) => { const a = w + 20, x = -a / 2 + n * a / 4; return D(`M${x} ${-h + 4} h${a / 4} v20 a${a / 8} 17 0 0 1 ${-a / 4} 0Z`, n % 2 ? WH : c.p.soft); }).join('') + R(-w / 2 - 10, -h - 10, w + 20, 18, 8, WH) : '';
  const eye = (s: number) => { const x = s * w * .19; return f.eyes === 'shut' ? P(`M${x - 17} ${ey} q17 15 34 0`, k, 8) : f.eyes === 'joy' ? P(`M${x - 17} ${ey + 5} q17 -22 34 0`, k, 8) : C(x, ey, 21, WH) + C(x + X * 9, ey + Y * 9, 10, k) + (f.eyes === 'half' ? D(`M${x - 22} ${ey + 1} A22 22 0 0 1 ${x + 22} ${ey + 1}Z`, q) + D(`M${x - 22} ${ey + 1} A22 22 0 0 1 ${x + 22} ${ey + 1}Z`, '#000', 'opacity=".16"') : ''); };
  const mouth = f.mouth === 'slot' ? R(-20, my - 6, 40, 12, 6, k) : f.mouth === 'smile' ? P(`M-17 ${my - 4} q17 17 34 0`, k, 8) : f.mouth === 'oh' ? oval(0, my + 2, 11, 13, k) : oval(0, my + 4, 9 + 9 * (f.k || 0), 5 + 21 * (f.k || 0), k) + oval(0, my + 4 + 13 * (f.k || 0), 10 * (f.k || 0), 6 * (f.k || 0), RED);
  return top + awn + D(`M${-u + 13} 0 V${-h + 160} q0 -12 12 -12 H${u - 25} q12 0 12 12 V0Z`, '#000', 'opacity=".17"') + [-1, 1].map(eye).join('') + mouth + R(-48, -h + 172, 96, 96, 18, WH) + G(0, -h + 220, SIGN[i](q, k), .98) + C(u - 32, -h * .28, 10, WH) + C(u - 32, -h * .28, 10, '#000', 'opacity=".12"') + R(-u - 8, -13, w + 16, 15, 5, c.p.soft); };
const doorsposter = film((c, un, face) => { const {t, d, p} = c, HUE = ['#DB2777', '#3DB5E6', '#E63B3F', '#F58220', '#F6B900'], A = Math.max(.52, c.at('باب|door', d * .24)), N = c.at('لنوميا|lynomia', d * .7), G0 = 1262, g = b(t, A, .5), op = e(t, A - .06, .34), calm = e(t, A + .5, .45), lit = op > .02;
  const w = lerp(176, 316, g), h = lerp(430, 634, g), sw = lerp(176, 152, g), hop = (i: number) => (1 - op) * 13 * Math.abs(sin(t, 1.5, i * 1.1));
  // شارع خلف الأبواب
  let o = C(540, 960, 400, p.deep, 'opacity=".55"') + [[60, 150, 560], [214, 130, 500], [352, 120, 590], [728, 130, 580], [866, 140, 510], [1020, 140, 570]].map(([x, a, q], i) => { const y = G0 - q; return D(i % 2 ? `M${x - a / 2} ${G0} V${y} H${x + a / 2} V${G0}Z` : `M${x - a / 2} ${G0} V${y} L${x} ${y - 54} L${x + a / 2} ${y} V${G0}Z`, p.deep, 'opacity=".62"') + [-26, 26].map((s) => R(x + s - 13, y + 30, 26, 32, 4, (i + (s > 0 ? 1 : 0)) % 3 ? p.soft : GOLD, (i + (s > 0 ? 1 : 0)) % 3 ? 'opacity=".28"' : '')).join(''); }).join('');
  if (lit) o += C(540, 960, 340 + 10 * sin(t, .5) + 30 * op, p.soft, `opacity="${(.3 * op).toFixed(2)}"`) + spark(540, G0 - 300, (t - A - .06) / .5, GOLD, 250, 390, 18);
  o += R(0, G0 - 2, 1080, 60, 0, p.deep) + [90, 270, 450, 630, 810, 990].map((x) => P(`M${x} ${G0 + 4} l${(x - 540) * .09} 40`, p.ink, 4, 'opacity=".35"')).join('');
  // الباب المختار: عتبة بعينين ونقاط رمز على جملونه، وفتحته نور
  const u = w / 2, q = HUE[2], ty = -h + 150, iw = w - 44, ray = Array.from({length: 9}, (_, i) => { const a = (-90 + (i - 4) * 24 + 7 * sin(t, .18)) * Math.PI / 180, r = (k: number) => `${(900 * Math.cos(a + k)).toFixed(0)} ${(-200 + 900 * Math.sin(a + k)).toFixed(0)}`; return D(`M0 -200 L${r(-.1)} L${r(.1)}Z`, GOLD, 'opacity=".38"'); }).join('');
  const leaf = (k: number) => `<g transform="translate(${iw / 2} 0) skewY(${(-7 * op).toFixed(2)}) scale(${k.toFixed(3)} 1)">` + R(-iw, ty, iw, -ty, 6, q) + R(-iw, ty, iw, -ty, 6, '#000', 'opacity=".17"') + [.1, .53].map((v) => R(-iw * .84, ty - ty * v, iw * .68, -ty * .36, 8, '#000', 'opacity=".14"')).join('') + C(-iw * .89, ty * .44, 11, WH) + '</g>';
  const look = lit ? 0 : -1, dots = R(-58, -h + 26, 116, 36, 18, p.ink) + [-36, -12, 12, 36].map((x, i) => C(x, -h + 44, 8 + 2.5 * Math.max(0, sin(t, .8, -i * .7)) * op, WH)).join(''), he = -h + 104;
  const hero = D(`M${-u - 14} ${-h + 74} L0 ${-h - 22} L${u + 14} ${-h + 74}Z`, q, `stroke="${q}" stroke-width="12" stroke-linejoin="round"`) + D(`M${-u - 14} ${-h + 74} H${u + 14}`, q) + R(-u, -h + 60, w, h - 60, 6, q) + R(-u, -h + 74, w, 9, 0, '#000', 'opacity=".16"') + dots
    + [-1, 1].map((s) => op > .5 ? P(`M${s * w * .2 - 19} ${he + 16} q19 -26 38 0`, p.ink, 10) : C(s * w * .2, he + 12, 21, WH) + C(s * w * .2 + look * 9, he + 18, 10, p.ink)).join('')
    + `<clipPath id="fdDoor"><rect x="${(-iw / 2).toFixed(1)}" y="${ty.toFixed(1)}" width="${iw.toFixed(1)}" height="${(-ty).toFixed(1)}" rx="8"/></clipPath><g clip-path="url(#fdDoor)">` + R(-iw / 2, ty, iw, -ty, 0, CREAM) + ray + leaf(lerp(1, .17, op)) + '</g>' + R(-u - 10, -13, w + 20, 16, 5, p.soft);
  // الجيران: متحمّسون، ثم يندفعون، ثم يرتاحون
  const push = 8 * jolt(t, A + .12, 20, 6), yawn = e(t, A + .62, .5) * (.92 + .08 * sin(t, .9)), wave = calm * 20 * sin(t, 1.7);
  const near: [number, number, number, Face5, number][] = [
    [0, lerp(932, 952, g), 440, calm > .5 ? {eyes: 'joy', mouth: 'smile'} : {eyes: 'wide', mouth: lit ? 'oh' : 'slot', x: -1, y: lit ? -.3 : .4}, 2 * calm],
    [1, lerp(736, 788, g), 412, calm > .5 ? {eyes: 'shut', mouth: 'yawn', k: yawn} : {eyes: 'wide', mouth: lit ? 'oh' : 'slot', x: -1, y: lit ? -.3 : .4}, 0],
    [3, lerp(344, 292, g), 418, calm > .5 ? {eyes: 'shut', mouth: 'smile'} : {eyes: 'wide', mouth: lit ? 'oh' : 'slot', x: 1, y: lit ? -.3 : .8}, -5.5 * calm + .8 * calm * sin(t, .4)],
    [4, lerp(148, 128, g), 446, calm > .5 ? {eyes: 'half', mouth: 'smile', x: .8, y: .5} : {eyes: 'wide', mouth: lit ? 'oh' : 'slot', x: 1, y: lit ? -.3 : .4}, 0]];
  o += near.map(([i, x, H, f, r]) => { const sd = x > 540 ? 1 : -1; const px = i === 3 ? -sw / 2 : 0; let s = G(x + sd * push + px, G0 - hop(i), G(-px, 0, chum(c, i, HUE[i], sw, H, f)), 1, r + sd * push * .5);
    if (i === 0 && calm > .1) s = G(x + 22, G0 - 420, P('M0 0 V-62', HUE[0], 17) + G(0, -60, [-14, 0, 14].map((a) => R(a - 6, -46, 12, 36, 6, WH)).join('') + P('M12 -4 L26 -20', WH, 12) + R(-22, -20, 44, 40, 17, WH), 1, wave * .6), cl(calm * 1.2), 6 + wave) + s;
    if (i === 3 && calm > .5) s += G(x + 8, G0 - 300, C(0, 0, 15 + 7 * sin(t, .55), WH, 'opacity=".45"') + C(-5, -6, 4, WH));
    return s; }).join('');
  o += (lit ? D(`M${540 - iw / 2 * op} ${G0} H${540 + iw / 2 * op} L${540 + 240 * op} 1312 H${540 - 240 * op}Z`, GOLD, `opacity="${(.92 * op).toFixed(2)}"`) : '') + G(540, G0 - hop(2), hero);
  // صاحب المتجر يتلصّص من ثقب المفتاح، ثم يوقف في النور
  const up = b(t, A + .04, .42), z = .93, MX = lerp(372, 540, io(t, A - .02, .4)), pose: Pose = {drop: 128 * (1 - up) - 7 * up, lean: 25 * (1 - up) + 1.2 * op * sin(t, .5), feet: [[lerp(-62, -36, up), -16 * Math.sin(Math.PI * cl(up))], [lerp(52, 38, up), 0]], toe: [lerp(-1, 1, op) > 0 ? 1 : -1, -1], knee: [lit ? 1 : -1, -1], tilt: lerp(-6, 0, up), look: lit ? {x: 0, y: 0, mouth: t > A + .2 ? 'grin' : 'oh', brow: .7, eyes: t > A + .2 ? 'dot' : 'wide'} : {x: 1, y: .1, eyes: 'wide', mouth: 'oh', brow: 1}};
  const sh = (i: number): Pt => { const [x, y] = shoulder(i, pose); return [MX + x * z, G0 + 12 + y * z]; }, wv = 16 * sin(t, 1.5) * cl((t - A - .4) / .3), rise = e(t, A + .1, .4);
  const hR = mix([540 - w / 2 + 40, G0 - 150], [688, G0 - 306], rise), hL = mix([MX - 40, G0 - 158], [398 + wv, G0 - 494], rise), reach = (i: number, a: Pt, side: number, l: number) => { const s = sh(i), k = joint(s, a, l * z, l * z, side), m = mix(k, [2 * k[0] - (s[0] + a[0]) / 2, 2 * k[1] - (s[1] + a[1]) / 2], .5); return P(`M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${a[0].toFixed(1)} ${a[1].toFixed(1)}`, p.pop, 44); };
  o += oval(MX, G0 + 14, 104, 9, p.ink, 'opacity=".3"') + G(MX, G0 + 12, legs(c, pose), z) + G(MX, G0 + 12, trunk(c, face, pose), z) + reach(0, hL, rise > .3 ? 1 : 1, 92) + reach(1, hR, rise > .3 ? 1 : 1, 92);
  o += rise > .5 ? G(hL[0], hL[1], P('M-17 -34 L-24 -62 M-6 -38 L-8 -72 M6 -38 L8 -70 M17 -34 L23 -58', SKIN, 12) + P('M18 -10 L40 -28', SKIN, 14) + R(-25, -46, 50, 54, 21, SKIN), .94, wv * .9) + C(hR[0], hR[1], 25, SKIN) : C(hL[0], hL[1], 25, SKIN) + C(hR[0], hR[1], 25, SKIN);
  return o + spark(540, G0 - 640, (t - N) / .5, WH, 60, 110, 9); });

export const FIVEDOORS: Record<string, Sc> = {tentools, scatteredmsgs, postwhat, wrongnum, wherevan, linkchanged, doorsposter};
