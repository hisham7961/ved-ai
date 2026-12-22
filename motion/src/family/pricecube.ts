/* مشاهد «السعر أولاً» لروبك سوريا (price-first).
   طاقم واحد يتكرّر: صاحب البيت بشواربه وكنزته الحمرا، والمكعّب نفسه من messy-cube-v2، وعدّة التنضيف، والمتر.
   حدّ الصدق: السعر والوقت «تقريبي»، والنهائي يُؤكَّد قبل الشغل، والدفع بعده. لا أرقام في أي مشهد. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, on, bubble, check, cross, pin, type Ctx} from './kit';
import {RED, GREEN, SKIN, BARK, swap, note} from './goods';
import {WH, HAIR, TAN, NECK} from './folk';
import {spark} from './gear';
import {place} from './rubik';
import {HEART} from './care';
type Sc = (c: Ctx) => string;
type Pt = [number, number];
const O = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${Math.max(0, rx).toFixed(1)}" ry="${Math.max(0, ry).toFixed(1)}" fill="${f}" ${x2}/>`;
/** مجموعة بمقياسين منفصلين: للعكس وللانضغاط. */
const M = (x: number, y: number, s: string, sx = 1, sy = 1, r = 0) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})">${s}</g>`;

/* ---------- صاحب البيت ---------- */
type Face = {x?: number; y?: number; eyes?: 'dot' | 'wide' | 'bored' | 'joy'; mouth?: 'smile' | 'grin' | 'flat' | 'worry' | 'oh'; brow?: number};
/** رأسه: المرساة مركز الوجه ونصف عرضه ١٠٠. شوارب بلا لحية، وملامح لا تشبه أحداً. */
const mug = (t: number, {x = 0, y = 0, eyes = 'dot', mouth = 'smile', brow = 0}: Face = {}) => { const shut = (t + .9) % 3.4 < .12, tw = 2.2 * sin(t, .9);
  return [-1, 1].map((s) => C(s * 97, 12, 23, SKIN) + P(`M${s * 97} 2 q${s * 10} 10 ${-s * 2} 20`, TAN, 6)).join('') + D('M-97 -46 C-97 -122 97 -122 97 -46 V28 C97 98 56 134 0 134 C-56 134 -97 98 -97 28Z', SKIN)
    + D('M-103 8 C-122 -58 -116 -126 -54 -140 C-8 -162 76 -156 101 -104 C114 -74 112 -30 103 8 C97 -4 97 -22 93 -40 C88 -54 82 -62 70 -72 C32 -56 -22 -58 -58 -86 C-64 -68 -78 -54 -92 -42 C-96 -22 -97 -4 -103 8Z', HAIR)
    + [-1, 1].map((s) => G(s * 41, -12, eyes === 'joy' ? P('M-18 6 q18 -22 36 0', HAIR, 9) : shut ? P('M-18 0 q18 12 36 0', HAIR, 8) : eyes === 'dot' ? C(x * 7, y * 6, 11.5, HAIR) : C(0, 0, 27, WH) + C(x * 13, y * 13 + (eyes === 'bored' ? 7 : 0), 12, HAIR) + (eyes === 'bored' ? D('M-29 1 A29 29 0 0 1 29 1Z', TAN) + P('M-29 1 H29', HAIR, 7) : ''))).join('')
    + [-1, 1].map((s) => P(`M${s * 18} ${-52 - brow * 9} q${s * 24} ${-12 - brow * 2} ${s * 48} ${brow * 13}`, HAIR, 13)).join('')
    + ({smile: P('M-24 92 q24 20 48 0', HAIR, 8), grin: D('M-36 84 H36 C32 122 -32 122 -36 84Z', HAIR) + D('M-24 86 H24 V96 H-24Z', WH), flat: P('M-20 98 H20', HAIR, 8), worry: P('M-28 102 q9 -13 18.5 0 t18.5 0 t18.5 0', HAIR, 8), oh: O(0, 102, 13, 16, HAIR)})[mouth]
    + G(0, 62, D('M0 -12 C-14 -28 -46 -26 -64 0 C-72 10 -84 10 -90 2 C-88 30 -54 40 -28 28 C-14 22 -4 12 0 6 C4 12 14 22 28 28 C54 40 88 30 90 2 C84 10 72 10 64 0 C46 -26 14 -28 0 -12Z', HAIR), 1, tw)
    + O(0, 36, 21, 17, TAN) + O(-6, 31, 6, 4, SKIN); };
/** جذعه خلف شيء: كنزة وقبّة قميص. المرساة مركز الوجه. */
const bust = (h: number, col = RED) => R(-42, 100, 84, 90, 30, NECK) + D(`M-190 ${h} V262 C-190 190 -132 166 -58 152 H58 C132 166 190 190 190 262 V${h}Z`, col) + D('M-60 150 L0 206 L60 150 L40 136 L0 170 L-40 136Z', WH);

/** واقفاً كاملاً: القدمان على المرساة وطوله ٥٨٠. الذراعان تُرسمان بـ limb فوقه. */
const dad = (c: Ctx, t: number, f: Face, walk = 0) => { const {p} = c, q = c.bg === p.vivid ? p.soft : p.ink, by = -walk * 8 * Math.abs(sin(t, 1.7)), hem = 'M-96 -176 V-330 C-96 -396 -52 -412 0 -412 C52 -412 96 -396 96 -330 V-176 Q0 -160 -96 -176Z';
  return [-1, 1].map((s) => G(s * 36, -196, P('M0 0 V160', q, 60) + P('M-14 0 V158 M14 0 V158', WH, 5, 'opacity=".32"') + D(`M${-s * 34} 190 C${-s * 38} 152 ${s * 20} 146 ${s * 44} 172 Q${s * 54} 184 ${s * 50} 190Z`, p.pop) + R(-46 + (s > 0 ? 8 : -8), 188, 92, 11, 5, c.bg === p.vivid ? p.ink : RED), 1, s * walk * 15 * sin(t, 1.7))).join('') + G(0, by, D(hem, RED) + D('M-96 -200 V-176 Q0 -160 96 -176 V-200 Q0 -184 -96 -200Z', p.ink, 'opacity=".2"') + D('M-34 -410 L0 -376 L34 -410 L22 -420 L0 -398 L-22 -420Z', WH) + G(0, -478, mug(t, f), .58)); };
/** ذراع: كتف ثم كوع ثم معصم. */
const limb = (a: Pt, m: Pt, z: Pt, w = 46, col = RED) => P(`M${a[0]} ${a[1]} Q${m[0]} ${m[1]} ${z[0]} ${z[1]}`, col, w);
/** كفّ تعدّ: n من ٠ إلى ٥ أصابع مرفوعة، والمرساة المعصم. side جهة الإبهام. */
const tally = (n: number, side = 1) => { const q = (i: number) => { const k = cl(n - i); return k * (2 - k); }; return [[-23, 50, -10], [-8, 60, -3], [8, 57, 3], [23, 44, 10]].map(([x, l, a], i) => { const j = side > 0 ? 3 - i : i; return P(`M${x} -52 L${x + a * q(j)} ${-60 - l * q(j)}`, SKIN, 16); }).join('') + P(`M${side * 20} -26 L${side * (30 + 26 * q(4))} ${-36 - 20 * q(4)}`, SKIN, 18) + R(-31, -72, 62, 76, 25, SKIN) + [0, 1, 2, 3].map((i) => { const j = side > 0 ? 3 - i : i; return q(j) < .5 ? P(`M${-22 + i * 15} -62 V-40`, TAN, 5) : ''; }).join(''); };

/* ---------- المكعّب ---------- نفسه من الفيديو الأول: جسم كحلي، وبلاطات بيضاء، ونجمة سماوية في الوسط. */
const SKY = '#18A6E8', ORANGE = '#FF8A1F', DIRT = '#6B4A2A', NAMES = ['window', 'sofa', 'tap', 'bed', 'star', 'pan', 'rug', 'desk', 'door'], MESS = ['rogybrwoy', 'gyorwbyro', 'ygobwrgyb'];
const paint = (c: Ctx, q: string) => ({r: RED, o: ORANGE, y: c.p.pop, g: GREEN, b: '#1C50C8', w: WH})[q] || WH;
const splat = (k: number, s = 1, op = .6) => G(0, 0, D('M-26 -6 C-30 -26 -6 -30 4 -20 C18 -32 34 -12 22 0 C34 14 14 30 2 20 C-10 32 -34 16 -26 -6Z', DIRT) + C(34, -26, 5, DIRT) + C(-34, 28, 4, DIRT), s, k * 47, op);
type Pose = {yaw?: number; pitch?: number};
/** محاور المكعّب على الشاشة. yaw=45 وpitch=35.26 هو وقوفه المعروف، وyaw=0 يواجهنا. */
const axes = (E: number, {yaw = 45, pitch = 35.264}: Pose = {}) => { const a = yaw * Math.PI / 180, q = pitch * Math.PI / 180; return {ux: E * Math.cos(a), uy: -E * Math.sin(a) * Math.sin(q), wx: E * Math.sin(a), wy: E * Math.cos(a) * Math.sin(q), v: E * Math.cos(q)}; };
/** المكعّب: (x,y) وسط حدوده، وE طول ضلعه الحقيقي. tile(وجه، خانة) محتوى بلاطة ١٠٠×١٠٠ مركزها الصفر. الوجوه: ٠ يسار، ١ يمين، ٢ فوق. */
const cube = (c: Ctx, x: number, y: number, E: number, tile: (f: number, i: number) => string, pose: Pose = {}, over2 = '') => { const {ux, uy, wx, wy, v} = axes(E, pose), cx = x - (ux - wx) / 2, cy = y - (v + uy - wy) / 2, k = 300;
  const f = (n: number, a: number, b1: number, c1: number, d1: number, x0: number, y0: number, shade = 0, extra = '') => Math.abs(a * d1 - b1 * c1) < 40 ? '' : `<g transform="matrix(${(a / k).toFixed(4)} ${(b1 / k).toFixed(4)} ${(c1 / k).toFixed(4)} ${(d1 / k).toFixed(4)} ${x0.toFixed(1)} ${y0.toFixed(1)})">` + R(-1, -1, 302, 302, 13, c.p.ink) + Array.from({length: 9}, (_, i) => G((i % 3) * 100 + 50, Math.floor(i / 3) * 100 + 50, tile(n, i))).join('') + (shade ? R(0, 0, 300, 300, 13, c.p.ink, `opacity="${shade}"`) : '') + extra + '</g>';
  return f(2, ux, uy, wx, wy, cx - wx, cy - wy, 0, over2) + f(0, wx, wy, 0, v, cx - wx, cy - wy, .13) + f(1, ux, uy, 0, v, cx, cy); };
const pad = (f: string, inner = '') => R(-46, -46, 92, 92, 14, f) + inner;
const clean = (c: Ctx, f: number, i: number) => i === 4 ? pad(SKY, f === 2 ? '' : G(0, 0, place.star(WH), .88)) : pad(WH, f === 2 ? '' : G(0, 0, place[NAMES[i]](c.p.vivid), .88));
const dirty = (c: Ctx, f: number, i: number) => pad(paint(c, MESS[f][i]), (i * 5 + f * 2) % 9 < 5 ? splat(i, .88) : '');
/** بلاطة تنقلب من وسخها إلى نظافتها. */
const turn = (k: number, a: string, z: string) => { const q = k <= 0 || k >= 1 ? 1 : swap(k); return `<g transform="scale(${Math.max(.02, q).toFixed(3)} 1)">${k > .5 ? z : a}</g>`; };
const house = (col: string, door1 = WH) => D('M-40 -4 L0 -40 L40 -4 L33 4 L0 -26 L-33 4Z', col) + D('M-28 2 L0 -23 L28 2 V38 H-28Z', col) + R(-9, 10, 18, 28, 3, door1);

/** عين المكعّب: بلاطة من بلاطاته، وحرفه الأمامي أنفه. */
const eye = (c: Ctx, x: number, y: number, shut = false) => pad(WH, shut ? P('M-24 2 q24 16 48 0', c.p.ink, 11) : C(x * 15, y * 15, 23, c.p.ink) + C(x * 15 - 8, y * 15 - 9, 7.5, WH));
/** المكعّب الواقف المعروف بعينين وابتسامة. look اتجاه النظر. */
const buddy = (c: Ctx, x: number, y: number, E: number, look: Pt, over2 = '', joy = false) => { const {v} = axes(E), sh = (c.t + .6) % 3.1 < .12; return cube(c, x, y, E, (f, i) => f === 2 && over2 ? '' : f === 0 && i === 2 || f === 1 && i === 0 ? eye(c, look[0], look[1], sh || joy) : f === 0 && i === 5 || f === 1 && i === 3 ? pad(WH) : clean(c, f, i), {}, over2) + G(x, y - (v + 2 * axes(E).wy) / 2 + 2 * axes(E).wy + v * .47, P('M-34 -6 Q0 40 34 -6', c.p.ink, 12), E / 370); };
/** نابض بين نقطتين: لفّات أمامية وخلفية. */
const coil = (x0: number, y0: number, x1: number, y1: number, n = 6, a = 30, col = WH, dim = '#7FB4F0') => { const L = Math.hypot(x1 - x0, y1 - y0) || 1, h = L / n; let bk = '', fr = ''; for (let i = 0; i < n; i++) { fr += `M${-a} ${(i * h).toFixed(1)} L${a} ${((i + .55) * h).toFixed(1)}`; bk += `M${a} ${((i + .55) * h).toFixed(1)} L${-a} ${((i + 1) * h).toFixed(1)}`; } return G(x0, y0, P(bk, dim, 9) + P(fr, col, 13), 1, Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI - 90); };
/** بطاقة سعر: رأسها لليمين وفيه الثقب. المرساة وسطها. */
const label = (c: Ctx, w: number, h: number, s: string, z: number, col = c.p.pop, fg = c.p.ink) => { const n = h * .42, d = `M${-w / 2 + 12} ${-h / 2 + 12} H${w / 2 - n} L${w / 2 - 12} 0 L${w / 2 - n} ${h / 2 - 12} H${-w / 2 + 12}Z`; return D(d, '#000', `opacity=".16" transform="translate(7 11)" stroke="#000" stroke-width="24" stroke-linejoin="round"`) + D(d, col, `stroke="${col}" stroke-width="24" stroke-linejoin="round"`) + C(w / 2 - n * .78, 0, h * .085, c.p.ink) + T(-n * .34, z * .34, s, z, fg); };
/** منبّه بجرسين: عقربه متردّد ووراءه ظلاله، لأن الوقت تقريبي. */
const alarm = (c: Ctx, r: number, t: number, ring = 0) => { const {p} = c, A = 100 + 32 * sin(t, .42), at = (d: number) => `${(r * .7 * Math.sin(d * Math.PI / 180)).toFixed(1)} ${(-r * .7 * Math.cos(d * Math.PI / 180)).toFixed(1)}`; return [-1, 1].map((s) => P(`M${s * r * .5} ${r * .8} L${s * r * .76} ${r * 1.2}`, p.ink, r * .15) + G(s * r * .66, -r * .8, D(`M${-r * .36} 0 A${r * .36} ${r * .36} 0 0 1 ${r * .36} 0Z`, p.pop), 1, s * 40 + ring * 6 * Math.sin(t * 60))).join('') + R(-r * .06, -r * 1.24, r * .12, r * .3, r * .05, p.ink) + C(0, 0, r, p.ink) + C(0, 0, r * .84, WH) + D(`M0 0 L${at(52)} A${r * .7} ${r * .7} 0 0 1 ${at(148)}Z`, p.pop) + Array.from({length: 12}, (_, i) => G(0, 0, R(-r * .025, -r * .77, r * .05, i % 3 ? r * .08 : r * .14, 3, p.ink), 1, i * 30)).join('') + P(`M0 0 V${-r * .46}`, p.ink, r * .1) + [-26, 26, 0].map((d) => G(0, 0, P(`M0 0 V${-r * .62}`, p.ink, r * .075), 1, A + d, d ? .22 : 1)).join('') + C(0, 0, r * .1, RED); };
/** تقويم بلا أرقام: يوم واحد معلَّم. المرساة وسطه. */
const calendar = (c: Ctx, w: number, h: number, k: number, day = 8) => { const {p} = c, hd = h * .25, n = 5, m = 3, cw = (w - 28) / n, ch = (h - hd - 24) / m; return R(-w / 2 + 8, -h / 2 + 12, w, h, 26, '#000', 'opacity=".16"') + R(-w / 2, -h / 2, w, h, 26, WH) + D(`M${-w / 2} ${-h / 2 + hd} V${-h / 2 + 26} q0 -26 26 -26 H${w / 2 - 26} q26 0 26 26 V${-h / 2 + hd}Z`, RED) + [-1, 1].map((s) => R(s * w * .26 - 9, -h / 2 - 20, 18, hd * .86, 9, p.ink)).join('') + Array.from({length: n * m}, (_, i) => { const x = -w / 2 + 14 + (i % n) * cw, y = -h / 2 + hd + 12 + Math.floor(i / n) * ch, on1 = i === day && k > 0; return R(x + 4, y + 4, cw - 8, ch - 8, 9, on1 ? p.pop : p.light) + (on1 ? check(x + cw / 2, y + ch / 2, Math.min(cw, ch) * .52 * (1 + .25 * (1 - cl(k))), k) : ''); }).join(''); };

/** خطوط دقّة على الأرض: نصفها الأعلى فقط، فلا تنزل على التذييل. */
const thud = (x: number, y: number, k: number, r0: number, r1: number, col = WH, n = 9) => k <= 0 || k >= 1 ? '' : Array.from({length: n}, (_, i) => { const a = Math.PI * (1.04 + .92 * i / (n - 1)), q = lerp(r0, r1, 1 - (1 - k) ** 2), l = 54 * (1 - k); return P(`M${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * .62 * Math.sin(a)).toFixed(1)} L${(x + (q + l) * Math.cos(a)).toFixed(1)} ${(y + (q + l) * .62 * Math.sin(a)).toFixed(1)}`, col, 10 * (1 - k) + 2); }).join('');

/* ---------- البيت والأبواب ---------- */
/** باب بإطاره: المرساة أسفل الوسط. knob جهة المقبض. */
const door = (w: number, h: number, col: string, trim: string, knob = 1) => R(-w / 2 - w * .09, -h - w * .09, w * 1.18, h + w * .09, w * .05, trim) + R(-w / 2, -h, w, h, w * .03, col) + [[-.9, .4], [-.44, .36]].map(([y, q]) => [-1, 1].map((s) => R(s * w * .21 - w * .15, h * y, w * .3, h * q, w * .035, WH, 'opacity=".2"')).join('')).join('') + C(knob * w * .4, -h * .47, w * .055, '#FFCB2E');

/** بيت بخصر: k عرض الخصر نسبةً إلى الجدار. المرساة أسفل الوسط. */
const home = (c: Ctx, w: number, h: number, rf: number, k = 1, by = h * .3, eave = 46) => { const {p} = c, W = w / 2, side = (s: number) => `C${s * W * 1.03} ${-h * .72} ${s * W * k} ${-by - h * .24} ${s * W * k} ${-by} S${s * W * 1.03} ${-h * .05} ${s * W} 0`;
  return R(W * .42, -h - rf * .92, 52, rf * .8, 6, RED) + R(W * .42 - 8, -h - rf * .98, 68, 24, 6, p.ink) + D(`M${-W} ${-h} ${side(-1)} H${W} C${W * 1.03} ${-h * .05} ${W * k} ${-by + h * .24} ${W * k} ${-by} S${W * 1.03} ${-h * .72} ${W} ${-h}Z`, p.vivid) + D(`M${-W - eave} ${-h + 6} L0 ${-h - rf} L${W + eave} ${-h + 6}Z`, p.ink, `stroke="${p.ink}" stroke-width="22" stroke-linejoin="round"`); };
/** واحد من الفريق: بدلة زرقاء وطاقية وكفوف صفر. القدمان على المرساة وطوله ٣٠٠. arms: ارتفاع الكفّين. */
const crew = (c: Ctx, i: number, hands: [Pt, Pt], glad = true) => { const {p, t} = c, veil = i % 3 === 1, bl = (t * .3 + i * .27) % 1 < .04;
  return [-1, 1].map((s) => R(s * 20 - 15, -100, 30, 92, 9, p.ink) + D(`M${s * 20 - 20} 0 V-8 Q${s * 20 - 18} -22 ${s * 20} -22 Q${s * 20 + 18} -22 ${s * 20 + 20} -8 V0Z`, RED)).join('') + hands.map(([x, y], j) => limb([j ? 46 : -46, -178], [(j ? 74 : -74), (y - 178) / 2 + 8], [x, y], 27, p.vivid) + C(x, y, 16, p.pop)).join('') + D('M-56 -78 V-150 C-56 -198 -34 -208 0 -208 C34 -208 56 -198 56 -150 V-78Z', p.vivid) + R(-56, -98, 112, 12, 0, p.ink) + G(0, -148, place.star(WH), .5)
    + (veil ? D('M-46 -246 C-52 -312 52 -312 46 -246 C46 -222 62 -204 56 -178 C36 -162 -36 -162 -56 -178 C-62 -204 -46 -222 -46 -246Z', p.soft) + O(0, -246, 30, 33, SKIN) : R(-13, -222, 26, 26, 8, NECK) + C(0, -248, 38, SKIN) + D('M-39 -250 C-41 -232 -34 -230 -31 -234 L-28 -262 H28 L31 -234 C34 -230 41 -232 39 -250 L36 -274 H-36Z', HAIR))
    + D('M-42 -262 C-46 -310 46 -310 42 -262Z', p.pop) + R(-46, -270, 92, 14, 7, p.pop) + P('M-40 -258 H40', p.ink, 4, 'opacity=".25"') + [-1, 1].map((s) => bl ? P(`M${s * 13 - 6} -245 h12`, HAIR, 4) : C(s * 13, -245, 4.8, HAIR)).join('') + (glad ? D('M-13 -234 H13 C11 -218 -11 -218 -13 -234Z', HAIR) : P('M-9 -230 q9 7 18 0', HAIR, 4.5)); };
/** متر القياس: علبة صفراء بوجه، ولسانها الشريط. المرساة على الأرض تحت وسطها، وفمه جهة اليسار. */
const meter = (c: Ctx, t: number, {x = -1, y = 0, joy = false, grit = false, walk = 0}: {x?: number; y?: number; joy?: boolean; grit?: boolean; walk?: number} = {}) => { const {p} = c, bl = (t + 1.1) % 3 < .12;
  return [-1, 1].map((s) => { const a = walk * 20 * sin(t, 2.4, s * 1.57); return P(`M${s * 44} -46 L${s * 44 + a} -10`, p.ink, 17) + R(s * 44 + a - 34, -18, 54, 18, 9, RED); }).join('') + G(0, -34, R(-106, -206, 212, 206, 56, p.pop) + D('M-106 -92 H106 V-56 C106 -20 86 0 50 0 H-50 C-86 0 -106 -20 -106 -56Z', p.ink) + R(-118, -78, 40, 52, 12, p.ink) + P('M62 -178 Q84 -170 86 -146', WH, 10, 'opacity=".8"')
    + [-1, 1].map((s) => G(s * 36 - 12, -136, joy ? P('M-18 6 q18 -22 36 0', p.ink, 9) : bl ? P('M-18 0 q18 11 36 0', p.ink, 8) : C(0, 0, 27, WH) + C(x * 11, y * 11, 13, p.ink) + C(x * 11 - 4, y * 11 - 5, 4.5, WH))).join('') + (grit ? P('M-66 -174 L-28 -160 M44 -174 L6 -160', p.ink, 9) : ''), 1); };
/** شريط المتر: علامات بلا أرقام. من x0 إلى x1 عند y. */
const strip = (c: Ctx, x0: number, x1: number, y: number, h = 44, sag = 0) => { const {p} = c, w = x1 - x0; if (w < 2) return ''; let d = ''; for (let x = x1 - 22, i = 1; x > x0 + 6; x -= 22, i++) { const u = (x - x0) / w, dy = sag * 4 * u * (1 - u); d += `M${x.toFixed(1)} ${(y - h / 2 + dy).toFixed(1)} v${i % 4 ? h * .3 : h * .58}`; } const q = (yy: number) => `Q${(x0 + x1) / 2} ${yy + sag * 2} `; return D(`M${x0} ${y - h / 2} ${q(y - h / 2)}${x1} ${y - h / 2} V${y + h / 2} ${q(y + h / 2)}${x0} ${y + h / 2}Z`, p.pop) + P(d, p.ink, 5); };

/* ---------- جنود العدّة ---------- كلها قدماها على المرساة، ووجهتها اليسار. step زاوية الخطوة بالدرجات. */
type Kit = {stick?: number; step?: number; lx?: number; ly?: number; shut?: boolean; mouth?: 'o' | 'smile' | 'flat' | 'grin'; arms?: [Pt, Pt]};
const legs = (c: Ctx, w: number, L: number, a: number, x = 0, shoe = RED) => [-1, 1].map((s) => G(x + s * w, -L, P(`M0 0 V${L - 12}`, c.p.ink, 17) + D(`M${14} ${L} H-34 Q-40 ${L} -38 ${L - 9} Q-32 ${L - 22} -6 ${L - 24} H14Z`, shoe), 1, s * a)).join('');
const eyes2 = (c: Ctx, x: number, y: number, gap: number, r: number, o: Kit) => [-1, 1].map((s) => o.shut ? P(`M${x + s * gap - r * .8} ${y} q${r * .8} ${r * .7} ${r * 1.6} 0`, c.p.ink, r * .34) : C(x + s * gap, y, r, WH) + C(x + s * gap + (o.lx ?? -1) * r * .4, y + (o.ly ?? 0) * r * .4, r * .52, c.p.ink)).join('');
const lips = (c: Ctx, x: number, y: number, w: number, m: Kit['mouth'] = 'smile', col = c.p.ink) => m === 'o' ? O(x, y + w * .2, w * .28, w * .36, col) : m === 'flat' ? P(`M${x - w * .5} ${y} h${w}`, col, w * .2) : m === 'grin' ? D(`M${x - w * .7} ${y - w * .15} H${x + w * .7} C${x + w * .6} ${y + w * .75} ${x - w * .6} ${y + w * .75} ${x - w * .7} ${y - w * .15}Z`, col) : P(`M${x - w * .5} ${y} q${w * .5} ${w * .55} ${w} 0`, col, w * .22);
const sticks = (c: Ctx, a: [Pt, Pt], from: [Pt, Pt], w = 15) => a.map((z, i) => limb(from[i], [(from[i][0] + z[0]) / 2 + (i ? 14 : -14), (from[i][1] + z[1]) / 2 + 16], z, w, c.p.ink) + C(z[0], z[1], 15, WH, `stroke="${c.p.ink}" stroke-width="6"`)).join('');
const pail = (c: Ctx, o: Kit = {}) => legs(c, 38, 44, o.step || 0) + P('M-96 -214 C-96 -330 96 -330 96 -214', c.p.ink, 11) + [[-62, -226, 34], [-18, -244, 42], [34, -238, 38], [70, -222, 28]].map(([x, y, r]) => C(x, y, r, WH, `stroke="${c.p.soft}" stroke-width="7"`)).join('') + D('M-100 -212 H100 L78 -52 Q76 -36 60 -36 H-60 Q-76 -36 -78 -52Z', c.p.pop) + R(-108, -226, 216, 28, 14, c.p.pop) + R(-100, -200, 200, 9, 0, c.p.ink, 'opacity=".16"') + eyes2(c, -8, -134, 32, 21, o) + lips(c, -8, -96, 34, o.mouth) + (o.arms ? sticks(c, o.arms, [[-88, -130], [88, -130]]) : '');
const broom = (c: Ctx, o: Kit = {}) => legs(c, 30, 46, o.step || 0) + R(-11, -200 - (o.stick ?? 440), 22, o.stick ?? 440, 11, '#D9A25E') + R(-13, -200 - (o.stick ?? 440), 26, 40, 13, RED) + D('M-62 -206 H62 C74 -130 92 -80 100 -36 L74 -48 L52 -34 L26 -48 L0 -34 L-26 -48 L-52 -34 L-74 -48 L-100 -36 C-92 -80 -74 -130 -62 -206Z', c.p.pop) + P('M-44 -80 L-50 -52 M-14 -72 V-50 M18 -72 V-50 M48 -80 L54 -52', c.p.ink, 6, 'opacity=".3"') + R(-70, -226, 140, 34, 12, RED) + eyes2(c, -8, -150, 27, 19, o) + lips(c, -8, -114, 30, o.mouth) + (o.arms ? sticks(c, o.arms, [[-74, -130], [74, -130]]) : '');
const mop = (c: Ctx, o: Kit = {}) => legs(c, 32, 44, o.step || 0) + R(-11, -200 - (o.stick ?? 440), 22, o.stick ?? 440, 11, '#D9A25E') + R(-13, -200 - (o.stick ?? 440), 26, 40, 13, c.p.vivid) + [-4, 4, -3, 3, -2, 2, -1, 1, 0].map((i) => P(`M${i * 11} -226 C${i * 26} -200 ${i * 31} -120 ${i * 27 + (i % 2 ? 5 : -5)} ${-42 - 5 * Math.abs(i % 3)}`, i % 2 ? c.p.soft : WH, 33)).join('') + eyes2(c, -8, -134, 30, 21, o) + P('M-4 -222 C-2 -190 -10 -160 -6 -128 M22 -218 C34 -190 30 -168 40 -150', c.p.soft, 21) + lips(c, -8, -92, 30, o.mouth) + R(-56, -250, 112, 36, 14, c.p.vivid) + (o.arms ? sticks(c, o.arms, [[-84, -120], [84, -120]]) : '');
/** مكنسة كهربا: خرطومها مرفوع كالبوق. */
const vac = (c: Ctx, o: Kit = {}, toot = 0) => legs(c, 48, 42, o.step || 0) + P('M52 -196 C120 -330 60 -430 -40 -400 C-70 -391 -84 -380 -100 -366', c.p.ink, 40) + P('M52 -196 C120 -330 60 -430 -40 -400 C-70 -391 -84 -380 -100 -366', c.p.soft, 28) + P('M52 -196 C120 -330 60 -430 -40 -400 C-70 -391 -84 -380 -100 -366', c.p.ink, 28, 'stroke-dasharray="4 20" style="stroke-linecap:butt" opacity=".35"') + G(-100, -366, D('M14 -20 C-20 -22 -44 -40 -62 -66 V66 C-44 40 -20 22 14 20Z', c.p.pop) + O(-62, 0, 17, 66, '#D9A25E') + O(-62, 0, 9, 46, c.p.ink), 1 + .08 * toot, 40) + D('M-128 -62 V-104 C-128 -196 -72 -232 0 -232 C72 -232 128 -196 128 -104 V-62Z', RED) + D('M-136 -72 H136 V-58 Q136 -34 112 -34 H-112 Q-136 -34 -136 -58Z', c.p.ink) + P('M70 -204 Q104 -184 106 -140', WH, 11, 'opacity=".7"') + eyes2(c, -34, -150, 32, 23, o) + lips(c, -34, -108, 34, o.mouth) + (o.arms ? sticks(c, o.arms, [[-104, -110], [104, -110]]) : '');

/* ---------- الدفع والقياس ---------- */
/** كنبة كبيرة نضيفة: المرساة أسفل الوسط، وعرضها ٩٤٠. */
const couch = (c: Ctx) => { const {p} = c, ln = `stroke="${p.soft}" stroke-width="8"`; return [-1, 1].map((s) => R(s * 350 - 24, -48, 48, 48, 10, p.ink)).join('') + R(-410, -372, 820, 300, 78, WH) + P('M0 -364 V-200', p.soft, 8) + C(-205, -286, 9, p.soft) + C(205, -286, 9, p.soft)
  + G(-268, -236, R(-74, -74, 148, 148, 26, p.pop) + P('M-46 -46 L46 46 M46 -46 L-46 46', p.ink, 6, 'opacity=".18"'), 1, -14) + G(262, -238, R(-70, -70, 140, 140, 26, RED) + C(0, 0, 16, WH), 1, 12)
  + [-1, 1].map((s) => R(s * 184 - 182, -212, 364, 116, 38, WH, ln)).join('') + R(-400, -112, 800, 78, 26, p.light) + [-1, 1].map((s) => R(s * 408 - 66, -272, 132, 238, 62, WH, ln)).join(''); };
/** كفّ مفتوحة لفوق، ممدودة لليسار والمرساة المعصم. skin لونها وcuff كمّها. */
const thumb = (skin: string) => P('M-90 -26 C-112 -68 -132 -88 -166 -98', skin, 46);
const open = (skin: string, line: string, cuff: string, trim: string, th = true) => (th ? thumb(skin) : '') + R(20, -56, 420, 112, 20, cuff) + R(-6, -64, 62, 128, 24, trim) + D('M4 -48 C-40 -54 -90 -30 -140 -26 L-262 -46 Q-298 -50 -302 -22 Q-302 0 -272 6 L-168 22 C-126 54 -60 58 4 46Z', skin) + P('M-262 -20 L-176 -4 M-60 26 Q-100 26 -128 8', line, 7);
/** مكبّرة: المرساة وسط عدستها، ومقبضها لتحت اليمين. inner ما يُرى فيها، وid للقصّ. */
const lens = (c: Ctx, r: number, id: string, inner: string) => { const {p} = c, a = r * .72; return P(`M${a} ${a} L${a + r * .92} ${a + r * .92}`, p.pop, 46) + P(`M${a} ${a} L${a + r * .24} ${a + r * .24}`, p.ink, 30) + `<defs><clipPath id="${id}"><circle r="${r}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g>` + C(0, 0, r, 'none', `stroke="${p.ink}" stroke-width="22"`) + P(`M${-r * .7} ${-r * .28} A${r * .76} ${r * .76} 0 0 1 ${-r * .2} ${-r * .72}`, WH, 11, 'opacity=".8"'); };
/** عين على رجلين: تقيس بإبهامها. القدمان على المرساة، ونصف قطرها ١٥٠. lid من ٠ مفتوحة إلى ١ مطبقة. */
const peeper = (c: Ctx, {x = 0, y = 0, lid = .3, step = 0, thumb = 0, oh = 0}: {x?: number; y?: number; lid?: number; step?: number; thumb?: number; oh?: number}) => { const {p} = c, r = 150, cy = -r - 74, id = 'pceye';
  const a: Pt = [lerp(-150, -236, thumb), lerp(-120, -262, thumb)];
  return legs(c, 52, 96, step) + `<defs><clipPath id="${id}"><circle cx="0" cy="${cy}" r="${r}"/></clipPath></defs>` + limb([-120, cy + 60], [-190, cy + 90], a, 20, p.ink) + limb([120, cy + 60], [196, cy + 100], [150 + 40 * oh, lerp(-96, cy - 10, oh)], 20, p.ink) + C(150 + 40 * oh, lerp(-96, cy - 10, oh), 28, WH, `stroke="${p.ink}" stroke-width="8"`)
    + C(0, cy, r, WH) + P(`M-130 ${cy + 40} q26 14 44 40 M124 ${cy + 50} q-24 10 -38 34`, RED, 6, 'opacity=".45"') + `<g clip-path="url(#${id})">` + C(x * 62, cy + y * 54, 76, p.vivid) + C(x * 62, cy + y * 54, 76, 'none', `stroke="${p.deep}" stroke-width="12"`) + C(x * 68, cy + y * 59, 36, p.ink) + C(x * 62 - 26, cy + y * 54 - 30, 17, WH) + R(-r, cy - r - 4, 2 * r, 2 * r * lid + 4, 0, TAN) + P(`M${-r} ${cy - r + 2 * r * lid} H${r}`, p.ink, 13) + '</g>' + C(0, cy, r, 'none', `stroke="${p.ink}" stroke-width="13"`)
    + [-1, 0, 1].map((i) => P(`M${i * 62} ${cy - r + (i ? 14 : -2)} l${i * 22} ${i ? -36 : -44}`, p.ink, 12)).join('') + G(a[0], a[1], R(-32, -30, 64, 62, 24, WH, `stroke="${p.ink}" stroke-width="8"`) + (thumb > .3 ? R(-16, -92, 32, 78, 16, WH, `stroke="${p.ink}" stroke-width="8"`) + R(-12, -40, 24, 26, 4, WH) : '') + P('M-14 -4 V16 M4 -4 V18', p.ink, 5), 1, 6); };
/** سهم قياس: خطّ برأسين. wob مقدار تعرّجه. */
const span = (x0: number, x1: number, y: number, wob: number, t: number) => Array.from({length: 41}, (_, i) => { const u = i / 40; return `${i ? 'L' : 'M'}${lerp(x0, x1, u).toFixed(1)} ${(y + wob * Math.sin(u * 13 + t * 3) * Math.sin(u * Math.PI)).toFixed(1)}`; }).join('');

/* ---------- التلفون القديم ---------- */
/** سمّاعة من الجنب، فتحتاها لليمين. المرساة وسطها وطولها ٣٨٠. */
const handset = (c: Ctx) => D('M36 -190 C58 -190 72 -174 72 -154 V-106 C72 -88 58 -78 42 -78 H18 C6 -78 -4 -68 -8 -52 C-16 -18 -16 18 -8 52 C-4 68 6 78 18 78 H42 C58 78 72 88 72 106 V154 C72 174 58 190 36 190 H2 C-34 190 -60 148 -70 98 C-81 40 -81 -40 -70 -98 C-60 -148 -34 -190 2 -190Z', c.p.pop)
  + D('M46 -188 C62 -184 72 -172 72 -154 V-106 C72 -90 62 -80 46 -78Z M46 188 C62 184 72 172 72 154 V106 C72 90 62 80 46 78Z', c.p.ink) + P('M-44 -112 C-56 -50 -56 10 -50 50', WH, 11, 'opacity=".6"');
/** جسم التلفون: قرص بلا أرقام. المرساة أسفل الوسط، وعرضه ٦٤٠. */
const dialer = (c: Ctx, turn = 0) => { const {p} = c; return [-1, 1].map((s) => D(`M${s * 92} -262 V-306 Q${s * 92} -330 ${s * 116} -330 Q${s * 138} -330 ${s * 138} -306 V-290 H${s * 176} V-306 Q${s * 176} -330 ${s * 198} -330 Q${s * 222} -330 ${s * 222} -304 V-262Z`, p.pop)).join('')
  + D('M-196 -276 H196 C226 -276 244 -258 254 -232 L316 -70 C330 -30 316 0 280 0 H-280 C-316 0 -330 -30 -316 -70 L-254 -232 C-244 -258 -226 -276 -196 -276Z', p.pop) + D('M-318 -58 C-328 -24 -314 0 -280 0 H280 C314 0 328 -24 318 -58Z', p.ink, 'opacity=".14"') + P('M-206 -238 L-252 -118', WH, 13, 'opacity=".7"')
  + C(0, -138, 118, p.ink) + G(0, -138, Array.from({length: 10}, (_, i) => { const a = (i * 30 - 60) * Math.PI / 180; return C(82 * Math.sin(a), -82 * Math.cos(a), 17, WH); }).join(''), 1, turn) + C(0, -138, 44, p.soft) + C(0, -138, 24, WH) + P('M74 -78 L98 -54', RED, 15); };
/** سلك ملفوف على مسار نقاطه pts. */
const curly = (pts: Pt[], a = 15, pitch = 25, ph = 0) => { let d = '', s = 0; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0), tx = (x1 - x0) / L, ty = (y1 - y0) / L; for (let q = 0; q < L; q += 2.6) { const f = (s + q) / pitch * 6.2832 + ph, u = a * Math.cos(f), v = a * .95 * Math.sin(f); d += `${d ? 'L' : 'M'}${(x0 + tx * (q + v) - ty * u).toFixed(1)} ${(y0 + ty * (q + v) + tx * u).toFixed(1)}`; } s += L; } return d; };
/** لفّة حول الجسم: نصفها الأمامي يتدلّى، والخلفي يختفي وراءه. */
const loop = (x: number, y: number, rx: number, front: boolean, sag = 58): Pt[] => front ? bez(x - rx, y - 24, x - rx * .9, y + sag, x + rx * .9, y + sag, x + rx, y - 24) : bez(x + rx, y - 24, x + rx * 1.04, y - 24 - sag * 1.2, x - rx * 1.04, y - 24 - sag * 1.2, x - rx, y - 24);
const bez = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): Pt[] => Array.from({length: 25}, (_, i) => { const u = i / 24, v = 1 - u; return [v ** 3 * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u ** 3 * x3, v ** 3 * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u ** 3 * y3]; });

/* ---------- العنكبوت وشبكته ---------- */
/** شبكة دائرية تُنسج: k من ٠ إلى ١. تعيد الرسم ومسار الحلزون ليمشي عليه العنكبوت. */
const orb = (cx: number, cy: number, far: Pt[], turns: number, k: number, w = 5) => { const n = far.length, A = far.map(([x, y]) => [Math.atan2(y - cy, x - cx), Math.hypot(x - cx, y - cy)] as Pt); let d = `M${cx} ${cy}`; const N = turns * n; for (let i = 1; i <= N; i++) { const [a, r] = A[i % n], q = Math.pow(i / N, .9) * .86, x = cx + Math.cos(a) * r * q, y = cy + Math.sin(a) * r * q, [a0, r0] = A[(i - 1) % n], q0 = Math.pow((i - 1) / N, .9) * .86, mx = cx + (Math.cos(a) * r * q + Math.cos(a0) * r0 * q0) / 2 * .86, my = cy + (Math.sin(a) * r * q + Math.sin(a0) * r0 * q0) / 2 * .86; d += ` Q${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }
  return {svg: P(far.map(([x, y]) => `M${cx} ${cy} L${x} ${y}`).join(' '), WH, w * .8, 'opacity=".8"') + PD(d, WH, w, k), d}; };
const spider = (c: Ctx, x: number, y: number, s: number, lx = 0, ly = 0, run = 1) => { const {t, p} = c; return G(x, y, [-1, 1].map((q) => [0, 1, 2, 3].map((i) => { const a = 5 * run * Math.sin(t * 17 + i * 1.9 + q), yy = -22 + i * 15; return P(`M${q * 20} ${yy} Q${q * (52 + a)} ${yy - 40 + i * 9} ${q * (66 + a)} ${yy - 14 + i * 21}`, p.ink, 8); }).join('')).join('') + O(0, 0, 40, 44, p.ink) + D('M-14 24 L0 6 L14 24 L0 40Z', RED) + [-1, 1].map((q) => C(q * 16, -16, 14.5, WH) + C(q * 16 + lx * 6, -16 + ly * 6, 7, HAIR)).join('') + P('M-8 4 q8 7 16 0', WH, 4), s); };

export const PRICECUBE: Record<string, Sc> = {
  /* مربوط بسلك التلفون لفّة فوق لفّة، والعنكبوت وحده يشتغل */
  phonehold: (c) => { const {t, p} = c, ask = c.at('ليش', 2.1), hold = c.at('وتنطر', 3.2), A = [-1, c.at('تنضيف', .9), ask, c.at('تتّصل', 2.7), hold], mx = 606, my = 810, z = 1.2;
    const L: [number, number, number][] = [[1112, 266, 1.5], [1072, 258, -2], [1034, 248, 2.5], [998, 232, -2], [962, 196, 2]];
    let o = C(mx, 960, 372, p.soft, 'opacity=".28"');
    const nk = lerp(.34, 1, cl(t / 3.7)), web = orb(214, 876, [[440, 905], [400, 1030], [300, 1118], [180, 1120], [40, 1060], [-60, 930], [-60, 780], [80, 676], [214, 640], [330, 700], [428, 760]], 5, nk), sp = on(web.d, nk);
    const cord = (i: number, front: boolean) => { const [y, rx, r] = L[i], q = b(t, A[i], .42); return q <= 0 ? '' : G(mx, y - 70 * (1 - q), P(curly(loop(0, 0, rx * (1 + .5 * (1 - q)), front), 17, 31, i * 1.7), p.ink, 9.5), 1, r); };
    o += L.map((_, i) => cord(i, false)).join('');
    o += G(mx, my, bust(420) + mug(t, t > hold - .1 ? {x: -1, y: .2, eyes: 'wide', mouth: 'worry', brow: .6} : t > ask ? {x: -.4, y: .3, eyes: 'bored', mouth: 'flat', brow: -.2} : {x: .8, y: -.7, eyes: 'dot', mouth: 'smile', brow: 0}), z, 1.6 * sin(t, .5));
    o += web.svg + P(curly(bez(372, 1030, 330, 1100, 330, 1140, 372, 1090), 15, 30), p.ink, 9.5) + G(424, 850, handset(c), .98, -7);
    o += L.map((_, i) => cord(i, true)).join('') + P(curly(bez(300, 1330, 190, 1370, 190, 1200, 345, 1090), 17, 31), p.ink, 9.5);
    const ring = t > A[3] - .05 && t < A[3] + .7 ? Math.sin(t * 60) * 3 : 0, turn = 200 * (io(t, .2, .6) - io(t, .9, .9));
    return o + G(588 + ring, 1398, dialer(c, turn), .98) + spider(c, sp.x, sp.y, 1.02, .9, -.1) + bubble(904, 752 + 5 * sin(t, .5), 'قدّيش؟', WH, p.ink, -1, 1, 74); },
  /* كم غرفة؟ أبواب إلى آخر الدنيا، وأصابع خلصت قبل الغرف */
  countrooms: (c) => { const {t, p} = c, q = c.at('بيسألوك', .96), n = c.at('بتعدّهن', 2.4), r = c.at('منردّلك', 3.9), vx = 420, hy = 905, done = r - .35, go = .22 * Math.min(t, n) + (t > n ? 3.2 * io(t, n - .2, done - n + .5) : 0);
    let o = D(`M${vx - 20} ${hy} L-120 1396 H1200 L${vx + 20} ${hy}Z`, p.soft, 'opacity=".26"') + D(`M${vx - 8} ${hy} L190 1396 H650 L${vx + 8} ${hy}Z`, p.soft, 'opacity=".5"');
    const f = go - Math.floor(go), K = Math.floor(go); for (let i = 11; i >= -2; i--) { const z = Math.pow(.79, i + f), q1 = Math.min(1, z); if (z > 1.35) continue; [-1, 1].forEach((s) => { o += G(vx + s * 640 * z, hy + 491 * q1, door(232, 590, (i - K + 60) % 3 === 0 ? p.deep : p.vivid, WH, -s), q1, 0, cl((z - .07) / .07)); }); }
    const cnt = 1 + 9 * cl((t - n) / Math.max(.5, done - n)), wait = t > r, sx = 1.22, dx = vx, bob = 5 * Math.abs(sin(t, .9)) * (t < done ? 1 : .2);
    o += O(dx, 1398, 190, 16, p.ink, 'opacity=".2"') + G(dx, 1396 - bob, dad(c, t, wait ? {x: .6, y: -.4, eyes: 'bored', mouth: 'flat'} : t > n ? {x: Math.sin(t * 9), y: -.2, eyes: 'wide', mouth: 'worry', brow: .5} : t > q ? {x: .8, y: -.5, eyes: 'dot', mouth: 'oh', brow: .2} : {x: .7, y: -.2, mouth: 'smile'})
      + G(-72, -448, handset(c), .5, -6) + limb([-88, -352], [-196, -250], [-168, -196 - 44]) + limb([88, -352], [196, -250], [168, -196 - 44]) + G(-170, -236, tally(cl(cnt - 5, 0, 5), 1), 1.12, -8 + 2 * sin(t, 1.1)) + G(170, -236, tally(cl(cnt, 0, 5), -1), 1.12, 8 - 2 * sin(t, 1.1)), sx);
    const say = (s: string, a: number, z: number) => bubble(770, 706 + 5 * sin(t, .5), s, wait ? p.ink : p.vivid, WH, -1, b(t, a, .4), z);
    const sp = b(t, r + .3, .6), sy = lerp(760, 884, sp) + 8 * sin(t, .7); if (t > r + .25) o += P(`M968 740 V${sy.toFixed(1)}`, p.ink, 5) + spider(c, 968, sy + 30, .92, -1, -.3, .5);
    return o + (wait ? say('منردّلك خبر', r - .05, 72) : t > q ? say('كم غرفة؟', q - .05, 72) : say('...', -1, 72)); },
    /* المكعّب ينزل على التلفون، ثم يلفّ لعندك فيطلع حاسبة: كل زر شغلة */
  calcube: (c) => { const {t, p} = c, land = c.at('روبك', .7), tw = c.at('في', 1.6), pick = c.at('بتختار', 3), W: [number, number, string, string][] = [[2, c.at('بيت', 4.9), 'بيت', 'home'], [0, c.at('مكتب', 5.4), 'مكتب', 'desk'], [8, c.at('كنب', 6), 'كنب', 'sofa'], [6, c.at('سجّاد', 6.8), 'سجّاد', 'rug']];
    const k = io(t, tw, .75), sq = cl((t - land + .14) / .14) ** 2, hop = 44 * Math.sin(Math.PI * cl((t - land + .5) / .4)), hit = t > land ? Math.exp(-(t - land) * 6) : 0, E = lerp(lerp(304, 430, sq), 566, k), pose = {yaw: lerp(45, 0, k), pitch: lerp(35.264, 20, k)}, {v} = axes(E, pose), bottom = lerp(1122, 1326, sq) - hop, H = v + axes(E, pose).wy - axes(E, pose).uy, cy = bottom - H / 2;
    let o = C(540, 980, 400, p.soft, 'opacity=".26"');
    o += M(540, 1398, dialer(c, 0), lerp(.9, 1.16, sq), lerp(.9, .3, sq) + .1 * hit);
    const scr = cl((t - tw - .35) / .3), icon = (n: string, col: string, dr = WH) => n === 'home' ? house(col, dr) : place[n](col);
    const key = (i: number) => { const w = W.find(([j]) => j === i), sg: Record<number, string> = {1: 'M-20 0 H20 M0 -20 V20', 3: 'M-20 0 H20', 5: 'M-15 -15 L15 15 M15 -15 L-15 15', 7: 'M-20 -10 H20 M-20 10 H20'}; if (!w) return i === 4 ? pad(SKY, G(0, 0, place.star(WH), .88)) : pad(p.soft, P(sg[i], p.ink, 11)); const on1 = t > w[1] - .06, lit = on1 ? p.pop : WH; return pad(lit, G(0, -13, icon(w[3], on1 ? p.ink : p.vivid, lit), .74) + T(0, 38, w[2], 25, p.ink)); };
    const tile = (f: number, i: number) => { if (f === 2 && scr >= 1) return ''; const s = (t - land + .1 - (f * 9 + i) * .02) / .3, wave = t > pick && t < pick + 1.1 ? .09 * Math.max(0, Math.sin((t - pick) * 9 - i * .7)) : 0, g = f === 1 ? turn((t - tw - .1 - i * .05) / .3, clean(c, f, i), key(i)) : clean(c, f, i); return G(0, 0, turn(s, dirty(c, f, i), g), 1 + (f === 1 ? wave : 0)); };
    const lk = t > W[0][1] - .1 ? W.filter((w) => t > w[1] - .1).pop()! : null, lx = lk ? (lk[0] % 3 ? 1 : -1) : Math.sin(t * 2.4), ly = lk ? 1 : t > pick ? .8 : 0;
    const face = R(9, 16, 282, 268, 12, p.light) + R(9, 16, 282, 46, 12, p.soft, 'opacity=".5"') + `<g transform="translate(150 166) scale(1 ${(1 / Math.sin(20 * Math.PI / 180)).toFixed(3)})">` + [-1, 1].map((s) => (t + .4) % 2.7 < .12 ? P(`M${s * 46 - 14} -6 q14 9 28 0`, p.ink, 7) : O(s * 46, -8, 14, 16, p.ink) + C(s * 46 + 1 + lx * 5, -11 + ly * 6, 5.5, WH)).join('') + P(`M-18 14 q18 ${lk ? 18 : 12} 36 0`, p.ink, 7) + '</g>';
    o += cube(c, 540, cy + 8 * hit, E, tile, pose, scr > 0 ? `<g opacity="${scr}">${face}</g>` : '');
    o += thud(540, 1366, (t - land) / .5, 400, 520);
    // البلاطة تطلع من مكانها على كلمتها، كبيرة ومقروءة
    const a1 = axes(E, pose), x0 = 540 - a1.ux / 2, y0 = bottom - a1.v; W.forEach(([i, at, s, n], j) => { const z = W[j + 1]?.[1] ?? 99, up = b(t, at - .05, .32) * (1 - io(t, z - .12, .22)); if (up <= .02) return; const x = x0 + (i % 3 + .5) * E / 3, y = y0 + (Math.floor(i / 3) + .5) * a1.v / 3, q = E / 300 * (1 + .52 * up); o += G(x + (i % 3 ? 26 : -26) * up, y - 10 * up, R(-50, -44, 100, 100, 18, p.ink, 'opacity=".3"') + R(-50, -50, 100, 100, 18, p.ink) + pad(p.pop, G(0, -14, icon(n, p.ink, p.pop), .78) + T(0, 38, s, 29, p.ink)), q) + thud(x, y, (t - at) / .45, 250, 310); });
    return o; },
    /* خصر البيت يُقاس كما يقيس الخيّاط، والفريق يُفرد ويُطوى كورق مقصوص */
  dials: (c) => { const {t, p} = c, m = c.at('المساحة', .4), w = c.at('عامل', 1.5), bk = c.at('بدّك', 1.8), pull = b(t, m, .4), k = lerp(1.05, .84, pull), hx = 376, hy = 1024, HW = 480, HH = 256, by = 92;
    let o = O(500, 1030, 460, 15, p.soft, 'opacity=".45"');
    const eyeY = -182, look1 = t > m ? 1 : 0; o += G(hx, hy, home(c, HW, HH, 138, k, by) + [-1, 1].map((s) => R(s * 86 - 40, eyeY - 38, 80, 76, 16, WH) + (t > m && t < m + .5 ? P(`M${s * 86 - 20} ${eyeY - 12} l20 12 l-20 12`.replace('l20', s > 0 ? 'l-20' : 'l20').replace('l-20 12', s > 0 ? 'l20 12' : 'l-20 12'), p.ink, 9) : C(s * 86 + 12 * look1, eyeY + 10 * look1, 15, p.ink))).join('') + (t > m ? O(0, eyeY + 44, 15, 12, p.ink) + O(-150, eyeY + 46, 25, 15, RED, 'opacity=".55"') + O(150, eyeY + 46, 25, 15, RED, 'opacity=".55"') : P(`M-22 ${eyeY + 36} q22 16 44 0`, p.ink, 9)) + strip(c, -HW / 2 * k - 6, HW / 2 * k + 6, -by, 52, 9), 1 + .006 * sin(t, 1));
    const cx = 846 + 22 * pull; o += strip(c, hx + HW / 2 * k + 4, cx - 122, hy - by, 52) + G(cx, hy, meter(c, t, {x: -1, y: .1, grit: t > m - .1, walk: t < m + .2 ? 1 : 0}), 1.1, 8 * pull);
    // القرص يلفّ والسلسلة تطول وتقصر معه
    const lv = 2 + 2 * io(t, w - .45, .5) - 1 * io(t, bk + .02, .32), dx = 876, dy = 1250, ang = lerp(-120, 120, (lv - 1) / 3.2);
    o += Array.from({length: 15}, (_, i) => { const a = (-120 + i * 240 / 14) * Math.PI / 180, on1 = -120 + i * 240 / 14 <= ang + 4, l = 12 + i * 2.2; return P(`M${(dx + 126 * Math.sin(a)).toFixed(1)} ${(dy - 126 * Math.cos(a)).toFixed(1)} L${(dx + (126 + l) * Math.sin(a)).toFixed(1)} ${(dy - (126 + l) * Math.cos(a)).toFixed(1)}`, on1 ? p.vivid : p.soft, 13); }).join('') + C(dx, dy + 9, 104, p.ink, 'opacity=".2"') + C(dx, dy, 104, p.ink) + C(dx, dy, 78, p.pop) + G(dx, dy, R(-11, -70, 22, 62, 11, p.ink) + C(0, 0, 20, p.ink), 1, ang);
    let edge = 716; o += O(716 - 81.5 * lv, 1396, 81.5 * lv + 14, 14, p.soft, 'opacity=".5"'); for (let i = 0; i < 4; i++) { const q = cl(lv - i); if (q <= .02) break; const w1 = 163 * q; o += M(edge - w1 / 2, 1392, crew(c, i, [[-81.5, -112], [81.5, -112]], true), .98 * q, .98 * (1 + .015 * sin(t, 1.3, i))); edge -= w1; }
    return o; },
    /* حمّاصة: السعر والوقت ينطّان من المكعّب على نابضين، والاثنان تقريبيان */
  pricetag: (c) => { const {t, p} = c, a = c.at('بالتقريب', .5), w = c.at('ساعة', 2.6), k1 = b(t, a, .55), k2 = b(t, w, .55), E = 346, cx = 540, bot = 1392, ax = axes(E), cy = bot - (ax.v + 2 * ax.wy) / 2, top = bot - ax.v - ax.wy, rum = (q: number) => { const z = q - t; return z > 0 && z < .45 ? 5 * Math.sin(t * 70) : 0; }, sh = rum(a) + rum(w);
    let o = C(540, 960, 400, p.soft, 'opacity=".26"') + O(540, 1392, 330, 20, p.deep, 'opacity=".8"');
    const slot = [[70], [186]].map(([y]) => R(26, y, 248, 46, 23, p.ink)).join(''), top2 = R(4, 4, 292, 292, 14, WH) + slot;
    o += buddy(c, cx + sh, cy, E, t > w - .1 ? [.7, -.8] : t > a - .1 ? [-.7, -.8] : [0, -.9], top2);
    const jump = (k: number, x0: number, y0: number, x1: number, y1: number, r: number, sw: number, s: string, n: number) => { if (k <= 0) return ''; const sy = 9 * sin(t, .6, x1), x = lerp(x0, x1, k) + 7 * sin(t, .45, x1), y = lerp(y0, y1, k) + sy, q = lerp(.35, 1, cl(k)); return coil(x0, y0, x, y + sw * .7, n, 27) + G(x, y, s, q, r + 2.4 * sin(t, .45, x1)); };
    o += jump(k2, cx + 48 + sh, top + 26, 812, 772, 7, 118, alarm(c, 136, t, t < w + .7 ? 1 : 0), 7) + jump(k1, cx - 47 + sh, top - 28, 290, 720, -8, 96, label(c, 470, 222, 'تقريبي', 114), 7);
    return o + thud(290, 712, (t - a - .1) / .45, 276, 300) + thud(812, 790, (t - w - .1) / .5, 200, 260); },
    /* كل قطعة تلاقي مكانها على البيت: التقويم على حيطه، والساعة بقلب سقفه، والدبوس فوقه */
  daypin2: (c) => { const {t, p} = c, lk = c.at('السعر', .45), A = [c.at('اليوم', 1.6), c.at('والساعة', 2), c.at('عالخريطة', 3.9)], hx = 540, hy = 1352, HW = 500, HH = 330, RF = 212;
    const hop = (a: number) => { const k = (t - a - .16) / .38; return k > 0 && k < 1 ? Math.sin(k * Math.PI) * (1 - k * .3) : 0; }, sq = .05 * (hop(A[0]) + hop(A[1])) + .085 * hop(A[2]), drop = (a: number, h: number) => { const k = cl((t - a + .1) / .26); return -h * (1 - k * k); };
    let o = `<defs><clipPath id="pcmap"><path d="M110 1252 L400 1232 L690 1252 L970 1232 L1064 1392 L712 1410 L370 1392 L16 1410Z"/></clipPath></defs><g clip-path="url(#pcmap)">` + R(0, 1200, 1080, 230, 0, '#CFE4C9') + D('M-20 1330 C160 1290 220 1360 330 1420 H-20Z', p.soft) + P('M-40 1290 C200 1250 300 1330 560 1330 S900 1250 1120 1320 M250 1200 C230 1300 160 1360 180 1440 M860 1200 C880 1290 960 1340 950 1440', WH, 26) + D('M400 1200 L690 1252 V1200Z M400 1232 L370 1392 L712 1410 L690 1252Z', p.ink, 'opacity=".06"') + '</g>';
    o += [[150, 1262, .42], [262, 1246, .34], [838, 1246, .36], [950, 1264, .46]].map(([x, y, s]) => G(x, y, D('M-120 0 V-150 H120 V0Z M-160 -146 L0 -270 L160 -146Z', p.soft) + R(-30, -84, 60, 84, 6, WH) + R(-92, -112, 46, 42, 6, WH) + R(46, -112, 46, 42, 6, WH), s)).join('');
    const got = (i: number) => t > A[i] + .16, joy = got(2);
    const body = home(c, HW, HH, RF, 1.02, 100, 62) + (got(1) ? '' : C(0, -HH - 88, 84, p.ink) + C(0, -HH - 88, 80, 'none', `stroke="${p.soft}" stroke-width="6" stroke-dasharray="18 15"`)) + (got(0) ? '' : R(-168, -292, 336, 262, 24, 'none', `stroke="${p.soft}" stroke-width="7" stroke-dasharray="22 17"`));
    o += M(hx, hy, body, 1 + sq, 1 - sq) + O(hx, hy + 4, 280, 13, p.ink, 'opacity=".16"');
    const Y = (y: number) => hy - y * (1 - sq), cal = t > A[0] - .1, clk = t > A[1] - .1;
    if (cal) o += G(hx, Y(161) + drop(A[0], 420), calendar(c, 344, 268, cl((t - A[0] - .3) / .3)), 1, -7 * (1 - cl((t - A[0] + .1) / .26)));
    if (clk) o += G(hx, Y(HH + 88) + drop(A[1], 330), C(0, 0, 94, WH) + C(0, 0, 82, 'none', `stroke="${p.vivid}" stroke-width="11"`) + Array.from({length: 12}, (_, i) => G(0, 0, R(-3, -70, 6, i % 3 ? 9 : 15, 3, p.ink), 1, i * 30)).join('') + G(0, 0, P('M0 0 V-34', p.ink, 11), 1, 300 * io(t, A[1], .8)) + G(0, 0, P('M0 0 V-52', p.vivid, 8), 1, 720 * io(t, A[1], .8)) + C(0, 0, 9, RED));
    if (t > A[2] - .1) o += G(hx, Y(HH + RF + 6) + drop(A[2], 170), pin(0, 0, 2.05, RED));
    // البطاقة من المشهد السابق معلّقة على طرف السقف، والقلب جواب «عجبك السعر؟»
    const sw = 5 * sin(t, .5) + 10 * Math.exp(-Math.max(0, t - lk) * 3) * Math.sin((t - lk) * 9); o += G(206, 1026, P('M0 0 V54', p.ink, 6) + G(0, 122, label(c, 268, 130, 'تقريبي', 62)), 1, sw) + G(110, 900 - 34 * io(t, lk, .8) + 6 * sin(t, .6), D(HEART, RED), 2.1 * b(t, lk - .05, .4), -12 + 5 * sin(t, .5));
    return o + (joy ? '' : '') + [0, 1, 2].map((i) => thud(hx, [Y(161), Y(HH + 88), Y(HH + RF)][i], (t - A[i] - .14) / .45, [230, 150, 90][i], [320, 230, 180][i], p.vivid, 8)).join(''); },
    /* العدّة مجمّدة بقالب جليد، وما بيفكّه إلا ختم السعر النهائي */
  stampfirst: (c) => { const {t, p} = c, hit = c.at('منأكّده', .95), you = c.at('معك', 1.52), bef = c.at('قبل', 1.9), out = c.at('مو', 2.7), press = b(t, you - .06, .35), dn = t < hit ? io(t, hit - .28, .28) ** 2 : 1, after = t - hit, sh = after > 0 ? 9 * Math.exp(-after * 6) * Math.sin(after * 60) + (t > you ? 6 * Math.exp(-(t - you) * 7) * Math.sin((t - you) * 60) : 0) : 0, crack = cl(after / .25), free = b(t, out - .1, .5), melt = cl((t - out + .1) / .35);
    const iy = 1044, ib = 1392, kit = (f: number): Kit => ({stick: 330, step: free > 0 ? 9 * Math.sin(t * 9 + f) : 20, lx: 0, ly: t > hit ? -.9 : -.5 + .2 * sin(t, .8), mouth: free > .4 ? 'grin' : t > hit ? 'o' : 'flat'}), hop = (f: number) => free > 0 && melt >= 1 ? 12 * Math.abs(Math.sin(t * 9 + f)) : 0;
    let o = C(540, 1000, 400, p.soft, 'opacity=".26"');
    o += G(284, ib - 20 - hop(0), broom(c, kit(0)), 1.12, -9) + G(806, ib - 20 - hop(1), mop(c, kit(1)), 1.12, 9) + G(546, ib - 18 - hop(2), pail(c, kit(2)), 1.2) + O(540, ib + 4, 460, 14, p.deep, 'opacity=".7"');
    // القالب: وجه شفاف فوقهم، وحافة فوقانية، وتشقّقات على كلماتها
    const ice = R(96, iy, 872, ib - iy, 30, WH, 'opacity=".4"') + R(96, iy, 872, ib - iy, 30, 'none', `stroke="${WH}" stroke-width="10"`) + D(`M112 ${iy} L176 ${iy - 52} H1034 L956 ${iy}Z`, p.light, 'opacity=".9"') + D(`M968 ${iy + 6} L1034 ${iy - 48} V${ib - 66} L968 ${ib - 8}Z`, p.soft, 'opacity=".75"') + P(`M134 ${iy + 60} V${iy + 170} M134 ${iy + 206} V${iy + 226}`, WH, 15) + P(`M900 ${ib - 180} L820 ${ib - 60} M936 ${ib - 150} L882 ${ib - 66}`, WH, 11, 'opacity=".75"')
      + PD(`M540 ${iy} L500 ${iy + 70} L560 ${iy + 120} L488 ${iy + 210} L530 ${iy + 270} L500 ${ib}`, p.vivid, 10, crack) + PD(`M500 ${iy + 70} L400 ${iy + 110} L350 ${iy + 190} L230 ${iy + 220}`, p.vivid, 8, cl((t - you) / .4)) + PD(`M560 ${iy + 120} L680 ${iy + 140} L720 ${iy + 220} L870 ${iy + 250}`, p.vivid, 8, cl((t - you) / .4)) + PD(`M400 ${iy + 110} L330 ${iy + 60} L220 ${iy + 90}`, p.vivid, 7, cl((t - bef) / .4)) + PD(`M680 ${iy + 140} L760 ${iy + 70} L890 ${iy + 100}`, p.vivid, 7, cl((t - bef) / .4));
    if (melt < 1) o += G(sh, 0, ice, 1, 0, 1 - melt);
    if (melt > 0) o += [[170, 1110, 78, -1], [320, 1010, 58, -1], [470, 1050, 46, -1], [640, 1010, 62, 1], [790, 1060, 52, 1], [920, 1130, 82, 1], [220, 1300, 52, -1], [870, 1310, 46, 1]].map(([x, y, r, q], i) => { const k = (t - out + .1) / .75; return k > 1 ? '' : G(x + q * 190 * k, y - 170 * k + 400 * k * k, D(`M${-r} ${-r * .3} L${-r * .2} ${-r} L${r} ${-r * .4} L${r * .6} ${r * .8} L${-r * .6} ${r * .7}Z`, i % 2 ? p.light : WH), 1, q * 140 * k + i * 30, 1 - cl((k - .5) / .5)); }).join('');
    // الختم: يدنا عليه أولاً، ويد صاحب البيت معنا على «معك»
    const y = lerp(904, iy - 22, dn) - (melt > 0 ? 34 * free : 0) + 5 * sin(t, .5) * (t > out ? 1 : 0), sx = 540 + sh * .4, ky = y - 214, fist = (skin: string, line: string, s: number) => M(0, 0, R(-20, -52, 128, 104, 46, skin) + P('M4 -26 H52 M0 0 H56 M4 26 H52', line, 7), s, 1);
    const arm = (s: number, skin: string, line: string, slv: string, x: number, q: number) => limb([sx + s * 700, q - 74], [sx + s * 380, q - 60], [x + s * 150, q], 88, slv) + G(x + s * 128, q, R(-24, -54, 48, 108, 18, WH), 1, s * 5) + G(x, q, fist(skin, line, s));
    o += G(sx, y, R(-312, -132, 624, 132, 28, RED) + R(-312, -26, 624, 26, 12, p.ink) + D('M-70 -132 C-44 -152 -40 -168 -46 -190 H46 C40 -168 44 -152 70 -132Z', BARK) + R(-52, -254, 104, 88, 40, '#D9A25E') + T(0, -50, 'السعر النهائي', 96, WH));
    if (press > 0) o += arm(-1, SKIN, TAN, RED, sx - 34 - 420 * (1 - press), ky - 34 - 130 * (1 - cl(press)));
    o += arm(1, p.pop, '#D9A25E', p.deep, sx + 34, ky + 14);
    return o + thud(540, iy - 6, (t - hit) / .5, 380, 470, WH, 10); },
  /* فرقة عسكرية من سيارة الشغل إلى الباب، وصاحب البيت شغلته يفتح */
  march: (c) => { const {t, p} = c, op = c.at('افتح', 2.25), k = io(t, op - .14, .42), st = Math.sin(t * 9.4), gy = 1390, sal = b(t, op + .12, .35);
    let o = R(-80, gy - 2, 1240, 16, 0, p.soft, 'opacity=".6"') + C(610, 1000, 372, p.soft, 'opacity=".22"');
    // السيارة مفتوحة من ورا، والمكعّب على بابها
    o += G(964, gy, R(-168, -612, 420, 540, 34, p.vivid) + R(-168, -190, 420, 44, 0, p.pop) + R(-146, -584, 196, 470, 16, p.ink) + D('M-168 -604 L-238 -566 V-72 L-168 -104Z', p.deep) + R(-190, -104, 460, 34, 10, p.ink) + C(74, -56, 62, p.ink) + C(74, -56, 27, WH) + cube(c, 120, -390, 96, (f, i) => clean(c, f, i)));
    // الباب وصاحبه: كاسة شاي بإيد، والباب بالإيد التانية
    const dx = 126, glass = G(150, -334, D('M-22 -44 C-14 -22 -14 -14 -24 12 Q-24 22 0 22 Q24 22 24 12 C14 -14 14 -22 22 -44Z', WH, 'opacity=".95"') + D('M-15 -26 C-11 -14 -12 -8 -18 10 Q-16 16 0 16 Q16 16 18 10 C12 -8 11 -14 15 -26Z', BARK) + R(-34, 22, 68, 9, 4, WH) + [0, 1].map((i) => P(`M${-7 + i * 14} ${-56 - 4 * sin(t, .8, i)} q-8 -10 0 -20 t0 -20`, p.soft, 5, 'opacity=".9"')).join(''));
    o += `<defs><clipPath id="pcdoor"><rect x="${dx - 124}" y="${gy - 676}" width="560" height="690"/></clipPath></defs>` + R(dx - 150, gy - 700, 300, 700, 14, WH) + R(dx - 124, gy - 676, 248, 676, 6, p.pop, 'opacity=".26"') + (k > .02 ? `<g clip-path="url(#pcdoor)">` + G(dx + 6, gy, dad(c, t, {x: .9, y: .15, eyes: 'joy', mouth: 'grin'}) + limb([-88, -352], [-150, -290], [-104, -236]) + limb([88, -352], [140, -250], [150, -306]) + glass + G(150, -306, R(-24, -20, 50, 42, 18, SKIN) + P('M-10 -8 H18 M-10 6 H16', TAN, 5)), 1.1) + '</g>' : '');
    o += M(dx - 124, gy, G(124, 0, door(248, 674, k > .5 ? p.deep : p.vivid, 'none', 1)), Math.max(.13, 1 - .87 * k), 1);
    // الفرقة: كل واحد بدوره من السيارة، والمكنسة الكهربائية بوقهم
    const X = [388, 546, 716, 900], D0 = [-1.15, -.75, -.3, .2], who = (i: number) => { const q = io(t, D0[i], 1); if (q <= 0) return ''; const x = lerp(1040, X[i], q), y = gy - 11 * Math.abs(Math.sin(t * 9.4 + i * .3)), on1 = sal > .3, u: Kit = {step: 24 * Math.sin(t * 9.4 + i * .3), lx: -1, ly: on1 ? -.35 : 0, stick: [470, 318][i], mouth: on1 && i < 3 ? 'grin' : i === 3 ? 'o' : 'smile'}, sw = 24 * st;
      const up = (ax: number, ay: number, bx: number, by: number): Pt => [lerp(ax, bx, cl(sal)), lerp(ay, by, cl(sal))];
      const flag = `<path d="M10 -660 C50 -690 90 -640 170 -668 V-560 C90 -532 50 -584 10 -556Z" fill="${p.pop}"/>` + G(88, -612, place.star(p.ink), .86);
      const g = [() => (flag) + broom(c, {...u, arms: [up(-128, -96 - sw, -62, -184), [104, -92 + sw]]}), () => mop(c, {...u, arms: [up(-124, -84 + sw, -66, -168), [118, -84 - sw]]}), () => pail(c, {...u, arms: [[-54, -274 + 34 * Math.max(0, st)], [44, -274 + 34 * Math.max(0, -st)]]}), () => vac(c, {...u, arms: [[-140, -70 - sw], [138, -70 + sw]]}, Math.max(0, st))][i](); return G(x, y, g, [1, 1, .94, .9][i]); };
    o += who(3) + who(2) + who(1) + who(0);
    // نوطات من البوق
    if (t > .9) o += [0, 1, 2].map((i) => { const q = ((t - .9) * .55 + i / 3) % 1, x = 742 - 96 * q + 24 * Math.sin(q * 7 + i), y = 968 - 296 * q; return G(x, y, O(-16, 0, 20, 15, p.ink, 'transform="rotate(-18 -16 0)"') + P(`M1 -4 V-72${i % 2 ? '' : ' Q26 -62 30 -36'}`, p.ink, 9) + (i % 2 ? O(38, -8, 20, 15, p.ink) + P('M55 -12 V-80 M1 -72 L55 -80', p.ink, 9) : ''), .5 + .5 * Math.min(1, q * 3), 10 * Math.sin(t * 5 + i), Math.min(1, q * 6) * (1 - cl((q - .75) / .25))); }).join('');
    return o; },
  /* عين بحجم المكبّرة تفتّش الكنبة، وبعدها بس بتدفع */
  inspect: (c) => { const {t, p} = c, see = c.at('بتشوفه', 1.1), own = c.at('بعينك', 1.6), then = c.at('وبعدها', 2.25), pay = c.at('بتدفع', 2.6), wow = b(t, own - .05, .4), look = t > then ? -1 : Math.sin(t * 3.1), kg = b(t, then - .1, .45), kp = io(t, pay - .22, .4), mx = 604 + 10 * sin(t, .5), my = 806 + 6 * sin(t, .8);
    let o = C(540, 1000, 410, p.soft, 'opacity=".26"');
    o += [[158, 702, 2.1, 0], [330, 632, 1.3, .8], [936, 690, 1.5, 1.7], [96, 926, 1.1, 2.6]].map(([x, y, q, f], i) => G(x, y, place.star(i % 2 ? p.pop : WH), q * (.86 + .14 * Math.sin(t * 4 + f)) * (i === 3 ? 1 - kg : 1), 8 * sin(t, .4, f))).join('');
    // صاحب البيت خلف الكنبة
    o += G(mx, my, bust(400) + mug(t, {x: look * .5, y: .9, eyes: t > then ? 'joy' : 'dot', mouth: t > own ? 'grin' : 'oh', brow: .4}), 1.25);
    const ex = look * 22, ey = 16, eyeball = R(-140, -140, 280, 280, 0, SKIN) + O(0, 4, 92 + 8 * wow, 78 + 12 * wow, WH) + C(ex, ey, 48, SKY) + C(ex, ey, 48, 'none', `stroke="${p.vivid}" stroke-width="9"`) + C(ex, ey, 24, p.ink) + (wow > 0 ? G(ex + 2, ey - 2, place.star(WH), .78 * wow) : C(ex - 16, ey - 18, 11, WH)) + P(`M-96 ${-2 - 6 * wow} C-60 ${-92 - 14 * wow} 60 ${-92 - 14 * wow} 96 ${-2 - 6 * wow}`, HAIR, 13) + P('M-70 -110 Q0 -138 70 -110', HAIR, 18);
    const lx = mx + 84 + 14 * look * (t > see ? 1 : .4), ly = my - 14, r = 126; o += G(lx, ly, lens(c, r, 'pclens', eyeball));
    o += limb([mx + 196, 1040], [mx + 300, 1070], [lx + r * 1.24 + 6, ly + r * 1.24 + 34], 62) + G(lx + r * 1.24, ly + r * 1.24, R(-42, -36, 84, 74, 32, SKIN) + P('M-14 -22 V22 M12 -22 V22', TAN, 6), 1, -45);
    // يده اليسرى تطلع بالمصاري من خلف الكنبة
    const nx = lerp(400, 246, kp), ny = lerp(1110, 872, Math.sin(kp * Math.PI / 2)); o += limb([mx - 200, 1070], [mx - 250, 960], [nx + 116, ny + 26], 62) + note(nx, ny, 1.55, -8 + 3 * sin(t, .7)) + G(nx + 100, ny + 10, R(-40, -34, 84, 68, 30, SKIN) + P('M-46 -14 H-10', SKIN, 28), 1, 14);
    o += G(540, 1392, couch(c)) + O(540, 1396, 440, 12, p.deep, 'opacity=".7"');
    o += [[250, 1210, 1.05, 0], [792, 1236, 1.25, 1.4], [500, 1120, .8, 2.4], [930, 1160, .7, 3.3]].map(([x, y, q, f]) => G(x, y, place.star(SKY), q * Math.max(0, Math.sin(t * 2.6 + f)))).join('');
    if (kg > 0) o += M(lerp(-460, 24, kg), 968 + 5 * sin(t, .9), open(p.pop, '#D9A25E', p.deep, WH), -1, 1);
    return o + spark(lx, ly, (t - own) / .5, WH, 150, 200, 12) + spark(236, 880, (t - pay - .18) / .4, WH, 130, 180, 10); },
  /* العين تحزر بإبهامها، والمتر يعضّ الحيط ويخلص الجدل */
  tape: (c) => { const {t, p} = c, no = c.at('لا', 1.25), gs = c.at('المساحة', 1.7) + .55, get = c.at('جيب', 3), go = c.at('المتر', 3.25), calc = c.at('الحساب', 4.4), ok = c.at('أصحّ', 4.8), hitT = go + .5, gy = 1386, wl = 92, wr = 988;
    let o = R(wl - 10, 640, wr - wl + 20, 660, 0, WH) + D(`M${wl - 10} 1296 H${wr + 10} V${gy + 4} H${wl - 10}Z`, p.soft, 'opacity=".8"') + R(wl - 10, 1278, wr - wl + 20, 20, 0, p.soft);
    // التخمين: سهم متعرّج وعلامة سؤال، ثم يتكسّر
    const fall = Math.max(0, t - gs), drawn = e(t, -.4, 1.1), y = 764;
    if (fall < .8) { o += fall <= 0 ? `<path d="${span(wl + 34, lerp(wl + 70, wr - 34, drawn), y, 40, t)}" fill="none" stroke="${p.ink}" stroke-width="14" stroke-linecap="round" stroke-dasharray="32 29"/>` + P(`M${wl + 68} ${y - 32} L${wl + 30} ${y} L${wl + 68} ${y + 32}`, p.ink, 14) + (drawn > .95 ? P(`M${wr - 68} ${y - 32} L${wr - 30} ${y} L${wr - 68} ${y + 32}`, p.ink, 14) : '')
      : Array.from({length: 14}, (_, i) => G(wl + 40 + i * 64, Math.min(gy - 16 - 14 * ((i * 3) % 3), y + 34 * Math.sin(i * .87) + 1500 * fall * fall * (.7 + .3 * ((i * 7) % 5) / 5)), P('M-16 0 H16', p.ink, 14), 1, (i % 2 ? 1 : -1) * 400 * fall, 1 - cl((fall - .45) / .3))).join('');
      o += G(716, y + 4 + 900 * fall * fall, C(0, 0, 106, p.pop) + T(0, 52, '؟', 158, p.ink) + (t > no ? cross(80, 78, 56, (t - no) / .35) : ''), (1 + .04 * sin(t, 1.2)) * (1 - cl((fall - .4) / .3)), 8 * sin(t, .8) + 220 * fall); }
    // العين
    const sad = t > gs - .05; o += G(400, gy, peeper(c, t > hitT - .2 ? {x: -.7, y: .8, lid: .04, oh: 1} : t > get ? {x: 1, y: .5, lid: .08, oh: .4} : sad ? {x: 0, y: .7, lid: .5} : {x: -.9 + .1 * sin(t, 1), y: -.35, lid: .42 + .05 * sin(t, 1.3), thumb: 1}), 1.24 * (1 + .012 * sin(t, 1)));
    // المتر يمشي لجوّا ثم يرمي لسانه
    const mx = lerp(1290, 842, io(t, get - .15, .5)), pull = cl((t - go) / .5), hy = gy - 107, x0 = lerp(mx - 130, wl + 52, pull * pull), kick = t > hitT ? 7 * Math.exp(-(t - hitT) * 7) * Math.sin((t - hitT) * 50) : 0, bite = t > hitT ? 0 : 1;
    const jaw = (q: number) => R(-6, -26, 26, 52, 6, p.ink) + G(4, -4, D('M6 6 H-34 Q-62 6 -62 -26 Q-34 -44 6 -34Z', RED) + D('M-54 2 l9 15 l9 -15 l9 15 l9 -15Z', WH), 1, 30 * q) + G(4, 4, D('M6 -6 H-34 Q-62 -6 -62 26 Q-34 44 6 34Z', RED) + D('M-54 -2 l9 -15 l9 15 l9 -15 l9 15Z', WH), 1, -30 * q);
    if (t > get - .2) { if (pull > 0) o += strip(c, x0, mx - 128, hy + kick, 60); o += G(mx, gy, meter(c, t, {x: t > calc - .2 ? -.2 : -1, y: t > calc - .2 ? -.9 : .1, grit: t > go && t < calc - .2, joy: t > ok, walk: t < go - .05 ? 1 : 0}), 1.25, pull > 0 && pull < 1 ? 7 : 0); }
    // الحيطان: طوب، والعضّة فيها
    const wall = (x: number) => R(x, 606, 66, gy - 602, 6, p.vivid) + Array.from({length: 13}, (_, i) => P(`M${x} ${664 + i * 58} H${x + 66} M${x + (i % 2 ? 22 : 44)} ${608 + i * 58} V${662 + i * 58}`, WH, 5, 'opacity=".45"')).join('');
    o += wall(26) + wall(988) + R(26, 606, 1028, 40, 8, p.ink) + R(10, gy, 1060, 14, 7, p.ink);
    if (pull > 0) { if (!bite) o += D(`M${wl + 2} ${hy - 58} Q${wl - 22} ${hy - 56} ${wl - 26} ${hy - 34} Q${wl - 52} ${hy - 26} ${wl - 44} ${hy} Q${wl - 52} ${hy + 26} ${wl - 26} ${hy + 34} Q${wl - 22} ${hy + 56} ${wl + 2} ${hy + 58}Z`, p.light); o += G(x0, hy + kick, jaw(bite ? .4 + .6 * Math.abs(Math.sin(t * 16)) : 0), 1.3); const k = (t - hitT) / .6; if (k > 0 && k < 1) o += [[1, -170], [.6, -260], [1.7, -120], [.3, -330], [1.3, -220]].map(([q, v], i) => G(wl + 20 + q * 90 * k, hy - 30 + v * k + 420 * k * k, R(-14, -9, 28, 18, 4, p.vivid), 1, i * 70 + 300 * k, 1 - cl((k - .6) / .4))).join(''); }
    // الحساب: المكعّب ينزل على رأس المتر
    if (t > calc - .1) { const q = cl((t - calc + .1) / .3), E = 236, h = 1.633 * E; o += G(mx, lerp(560, gy - 300 - h / 2 + 14, q * q), buddy(c, 0, 0, E, [-.6, .7], '', t > ok), 1, 5 * sin(t, .7) * q) ; }
    return o + check(622, 748, 88, (t - ok) / .3); },
  /* الملصق: المكعّب على كفّ صاحبه، لابس بطاقته، والتقويم وراه */
  priceposter: (c) => { const {t, p} = c, tag = c.at('السعر', 1.6), hold = c.at('بإيدك', 2), end = c.at('روبك', 3.5), up = b(t, hold - .12, .5), E = 344, h = 1.633 * E, bob = 5 * sin(t, .5), y = 1262 - h / 2 - 62 * up + bob * cl(up), x = 634, happy = t > end - .05;
    let o = C(540, 926, 374, p.soft, 'opacity=".26"') + O(x, 1262, 300, 20, p.deep, `opacity="${(.8 * (1 - cl(up))).toFixed(2)}"`);
    o += G(812, 802 + 4 * sin(t, .4), calendar(c, 420, 372, 1, 9), 1, 8 + 1.2 * sin(t, .35));
    const hx = lerp(1310, 862, up), hy = 1214 + bob; if (up > 0) o += G(hx, hy, thumb(SKIN), 1.22);
    o += buddy(c, x, y, E, t < tag ? [-.8, .5] : t > hold && t < hold + .8 ? [.2, .9] : [-.7, .3], '', happy);
    if (up > 0) o += G(hx, hy, open(SKIN, TAN, RED, WH, false), 1.22);
    // البطاقة معلّقة بزاوية المكعّب: سؤال ينقلب جواباً تقريبياً
    const kf = cl((t - tag + .16) / .34), q = kf <= 0 || kf >= 1 ? 1 : swap(kf), ax = x - .7071 * E * .9, ay = y - h / 2 + .4082 * E * 1.1, sw = 4 * sin(t, .5) + (t > tag ? 12 * Math.exp(-(t - tag) * 3) * Math.sin((t - tag) * 9) : 0) + (t > hold ? 8 * Math.exp(-(t - hold) * 3) * Math.sin((t - hold) * 9) : 0);
    o += G(ax, ay, P('M0 0 C-18 40 8 76 -8 118', p.ink, 9) + G(-8, 118, M(-136, 20, label(c, 410, 210, kf > .5 ? 'تقريبي' : '؟', kf > .5 ? 104 : 150), 1, Math.max(.05, q)), 1, -7) + C(0, 0, 14, p.ink), 1, sw);
    return o + [[182, 716, 2, 0], [338, 640, 1.1, 1.3], [78, 800, .9, 2.2], [1000, 1092, 1.3, .7]].map(([a1, a2, g, f], i) => G(a1, a2, place.star(i % 2 ? p.pop : WH), g * (.85 + .15 * Math.sin(t * 4 + f)) * lerp(.7, 1.15, b(t, end, .4)), 8 * sin(t, .4, f))).join(''); },
};
