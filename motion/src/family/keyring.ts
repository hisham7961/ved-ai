/* مشاهد «علّاقة المفاتيح»: مين عطى المصوّر مفتاح الخزنة؟
   الخزنة هي الشخصية الوحيدة ذات الوجه بين الأشياء، والمفاتيح بلا وجوه. ولكل موظف لون يبقى معه من أول الفيلم لآخره:
   المصوّر أحمر، والمغلّف كرتوني، وخدمة العملاء خضراء، والمندوب بلون الهوية، والذهبي لمفتاح الخزنة وحده.
   كل مشهد يُرسم مرة باتجاه العربية، والإنجليزية مرآته عبر act، فيخدم النسخ السورية والخليجية والإنجليزية معاً. */
import {T, R, C, D, P, G, b, e, io, cl, lerp, sin, width, cross, type Ctx} from './kit';
import {RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {spark} from './gear';
import {WH, HAIR, TAN, NECK, KRAFT, TAPE, CREAM, ASH, STEEL, LEAD, RUST, lum, over, trou, head, sleeves, boss} from './folk';
type Sc = (c: Ctx) => string;
const el = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${Math.max(0, rx)}" ry="${Math.max(0, ry)}" fill="${f}" ${x2}/>`;
const ring = (x: number, y: number, r: number, w: number, f: string, x2 = '') => C(x, y, r, 'none', `stroke="${f}" stroke-width="${w}" ${x2}`);
/** ظلّ فوق أي لون: لا يضيف لوناً جديداً إلى اللوحة. */
const DK = (op = .15) => `opacity="${op}"`;
const Q = [-1, 1];

/* ─── الخزنة ─── شخصية الفيلم: خضراء بخطّ ذهبي، قرصها أنفها وثقب المفتاح فمها. المرساة على الأرض، وعرضها ٣٠٠ وارتفاعها ٣٤٦. */
type Mood = 'worry' | 'oh' | 'smile' | 'sleep' | 'mad';
type SL = {x?: number; y?: number; mood?: Mood; dial?: number; wide?: number};
const visage = (c: Ctx, t: number, {x = 0, y = 0, mood = 'worry', dial = 0, wide = 0}: SL = {}) => { const k = c.p.ink, shut = (t + .7) % 2.7 < .11 ? .1 : 1, r = 33 + 5 * wide;
  return (mood === 'sleep' ? Q.map((s) => P(`M${s * 50 - 26} -212 q26 24 52 0`, k, 10)).join('') : Q.map((s) => `<g transform="translate(${s * 50} -212) scale(1 ${shut})">` + C(0, 0, r, WH) + C(x * 14, y * 14, 15, k) + C(x * 14 - 5, y * 14 - 6, 4.6, WH) + '</g>').join(''))
    + (mood === 'worry' || mood === 'oh' ? Q.map((s) => P(`M${s * 24} ${-268 - 8 * wide} q${s * 26} ${4} ${s * 50} ${20}`, k, 10)).join('') : mood === 'mad' ? Q.map((s) => P(`M${s * 18} -244 L${s * 76} -270`, k, 12)).join('') : '')
    + C(0, -158, 25, GOLD) + ring(0, -158, 17, 4.5, RUST) + G(0, -158, R(-3, -23, 6, 16, 3, k), 1, dial)
    + (mood === 'sleep' || mood === 'smile' ? P('M-30 -118 q30 30 60 0', k, 10) : mood === 'mad' ? P('M-26 -104 q26 -18 52 0', k, 10) : G(0, -112, C(0, 0, 15, k) + D('M-8 2 L-17 38 H17 L8 2Z', k), 1 + .22 * wide)); };
const safe = (c: Ctx, t: number, l: SL = {}, face = true) => Q.map((s) => C(s * 104, -18, 18, LEAD) + C(s * 104, -18, 7, GOLD)).join('') + R(-150, -336, 300, 304, 30, GREEN) + D('M110 -336 H120 q30 0 30 30 V-62 q0 30 -30 30 H110Z', '#000', DK()) + R(-118, -298, 236, 230, 20, '#000', DK(.13)) + R(-128, -308, 256, 250, 26, 'none', `stroke="${GOLD}" stroke-width="5"`)
  + R(-162, -350, 324, 30, 12, GREEN) + D('M-162 -334 H162 V-332 q0 12 -12 12 H-150 q-12 0 -12 -12Z', '#000', DK()) + R(-162, -52, 324, 24, 10, GREEN) + D('M-162 -40 H162 V-38 q0 10 -10 10 H-152 q-10 0 -10 -10Z', '#000', DK()) + [-268, -140].map((y) => R(-146, y, 26, 46, 7, GOLD) + R(-146, y + 20, 26, 6, 0, RUST)).join('') + (face ? visage(c, t, l) : '');
/** الخزنة وبابها: k من ٠ مغلق إلى ١ مفتوح، ووجهها يبقى على الباب. */
const vault = (c: Ctx, t: number, k: number, l: SL) => { if (k <= 0) return safe(c, t, l); const a = k * 1.2, z = Math.cos(a), dy = 26 * Math.sin(a);
  return safe(c, t, l, false) + R(-118, -298, 236, 230, 14, c.p.ink) + R(-118, -190, 236, 10, 0, STEEL) + G(24, -72, coins(4), 1.1) + G(48, -190, bars(), .8) + `<g transform="matrix(${z.toFixed(3)} ${(-dy / 236).toFixed(3)} 0 1 ${(-118 + 118 * z).toFixed(1)} ${(-dy / 2).toFixed(1)})">` + R(-118, -298 - dy * .6, 236, 230 + dy * 1.2, 18, GREEN) + R(-104, -284 - dy * .6, 208, 202 + dy * 1.2, 14, '#000', DK(.13)) + R(-118, -298 - dy * .6, 236, 230 + dy * 1.2, 18, 'none', `stroke="${GOLD}" stroke-width="5"`) + visage(c, t, l) + '</g>'; };

/* ─── المفاتيح ─── المرساة ثقب التعليق، والنصل لتحت. */
type Job = 'cam' | 'box' | 'chat' | 'ride';
const JOB: Record<Job, string> = {
  cam: R(-30, -17, 60, 40, 9, WH) + R(-11, -26, 22, 12, 4, WH),
  box: D('M-28 -14 H28 V26 H-28Z', WH) + D('M-28 -18 L-20 -32 H20 L28 -18Z', WH),
  chat: R(-30, -26, 60, 44, 15, WH) + D('M-18 12 L-22 34 L4 14Z', WH),
  ride: R(-34, -20, 40, 34, 5, WH) + D('M10 -10 H22 L34 4 V14 H10Z', WH),
};
const icon = (j: Job, ink: string) => JOB[j] + ({cam: C(0, 4, 12, ink) + C(0, 4, 5, WH), box: R(-5, -32, 10, 58, 0, ink), chat: Q.concat(0).map((i) => C(i * 15, -4, 4.6, ink)).join(''), ride: Q.map((s) => C(s * 19 + 1, 17, 8.5, ink) + C(s * 19 + 1, 17, 3.4, WH)).join('')})[j];
type Cap = {f: string; ink: string; job?: Job; shape?: number};
/** مفتاح موظف: قبضة ملوّنة عليها شغله، ونصل فولاذ. */
const key = (c: Ctx, {f, ink, job, shape = 0}: Cap, len = 330) => { const lt = lum(c.bg) > .8, m = lt ? STEEL : ASH, n = Math.max(2, Math.round((len - 170) / 34)), st = 126, z = (len - 34 - st) / n; let d = `M-21 60 H21 V${st}`;
  for (let i = 0; i < n; i++) { const w = [12, 18, 8, 15, 10][i % 5]; d += ` L${21 - w} ${(st + z * (i + .5)).toFixed(1)} L21 ${(st + z * (i + 1)).toFixed(1)}`; }
  d += ` L2 ${len} L-21 ${len - 26}Z`;
  const cap = shape === 1 ? 'M-34 -26 H34 Q58 -26 58 -2 V70 Q58 94 34 94 H-34 Q-58 94 -58 70 V-2 Q-58 -26 -34 -26Z' : shape === 2 ? 'M0 -34 L58 -2 V66 L0 98 L-58 66 V-2Z' : 'M0 -28 A62 62 0 1 1 -.1 -28Z';
  return D(d, m) + R(-9, 104, 8, len - 160, 4, LEAD, 'opacity=".75"') + D(cap + ' M0 -12 A12 12 0 1 0 .1 -12Z', f, 'fill-rule="evenodd"') + (job ? G(0, 50, icon(job, ink), .92) : ''); };
/** مفتاح الخزنة: ذهبي وقبضته خزنة صغيرة، وأسنانه من الجهتين. */
const gold = (len = 380) => D('M-34 -30 H34 Q62 -30 62 -2 V66 Q62 94 34 94 H-34 Q-62 94 -62 66 V-2 Q-62 -30 -34 -30Z M0 0 A32 32 0 1 0 .1 0Z', GOLD, 'fill-rule="evenodd"') + ring(0, 32, 40, 6, RUST) + [[-44, -12], [44, -12], [-44, 76], [44, 76]].map(([x, y]) => C(x, y, 6, RUST)).join('') + R(-15, 92, 30, len - 92, 13, GOLD) + R(3, 112, 12, len - 126, 6, RUST, DK(.6)) + R(-32, 94, 64, 18, 9, GOLD) + R(-26, 118, 52, 14, 7, GOLD) + R(-32, 106, 64, 7, 3, RUST, DK(.6))
  + D(`M12 ${len - 116} H66 V${len - 84} H44 V${len - 66} H66 V${len - 26} H12Z M-12 ${len - 116} H-66 V${len - 92} H-46 V${len - 58} H-66 V${len - 26} H-12Z`, GOLD) + R(12, len - 116, 54, 8, 0, RUST, DK(.6)) + R(-66, len - 116, 54, 8, 0, RUST, DK(.6));

/** قوارير العطر: المرساة قاعدتها، وطولها نحو ١٨٠. */
const flask = (n: number, f: string, top = GOLD) => { const lab = (y: number, k = 1) => G(0, y, D('M0 -20 C12 -4 14 4 14 9 A14 14 0 0 1 -14 9 C-14 4 -12 -4 0 -20Z', WH, 'opacity=".9"'), k);
  return n === 0 ? D('M-50 0 C-84 -40 -66 -108 -20 -112 H20 C66 -108 84 -40 50 0Z', f) + D('M50 0 C84 -40 66 -108 20 -112 H4 C44 -104 58 -40 26 0Z', '#000', DK(.12)) + P('M-46 -76 C-56 -58 -54 -40 -46 -26', WH, 8, 'opacity=".75"') + lab(-44) + R(-20, -130, 40, 20, 5, top) + R(-11, -148, 22, 20, 5, RUST) + P('M8 -140 C34 -156 56 -150 66 -130', RUST, 6) + el(80, -112, 18, 23, RED) + P('M80 -88 V-66', top, 6)
    : n === 1 ? R(-48, -116, 96, 116, 14, f) + D('M24 -116 H34 Q48 -116 48 -102 V-14 Q48 0 34 0 H24Z', '#000', DK(.12)) + R(-34, -98, 9, 66, 4, WH, 'opacity=".7"') + lab(-48) + R(-18, -134, 36, 20, 4, top) + C(0, -156, 25, f) + C(-7, -164, 7, WH, 'opacity=".75"')
    : n === 2 ? D('M-30 0 L-38 -130 Q-38 -152 -16 -152 H16 Q38 -152 38 -130 L30 0Z', f) + D('M8 -152 H16 Q38 -152 38 -130 L30 0 H12Z', '#000', DK(.12)) + P('M-24 -128 L-19 -40', WH, 8, 'opacity=".7"') + lab(-66) + R(-14, -168, 28, 18, 4, top) + D('M0 -218 C26 -190 22 -166 0 -166 C-22 -166 -26 -190 0 -218Z', top)
    : D('M-62 -34 L-40 -92 H40 L62 -34 L44 0 H-44Z', f) + D('M40 -92 L62 -34 L44 0 H20 L34 -34 L22 -92Z', '#000', DK(.12)) + P('M-34 -78 L-46 -42', WH, 8, 'opacity=".7"') + lab(-38) + R(-15, -108, 30, 18, 4, top) + R(-24, -140, 48, 34, 10, top); };
/** ومضة الكاميرا: نجمة تنفتح وتختفي. k من ٠ إلى ١. */
const flash = (x: number, y: number, k: number, r = 120) => { if (k <= 0 || k >= 1) return ''; const q = r * (.35 + .65 * Math.sin(Math.min(1, k * 2.2) * Math.PI / 2)), op = 1 - k * k; let d = ''; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832 - 1.5708, z = i % 2 ? q * .34 : i % 4 ? q * .72 : q; d += `${i ? 'L' : 'M'}${(z * Math.cos(a)).toFixed(1)} ${(z * Math.sin(a)).toFixed(1)} `; } return G(x, y, C(0, 0, q * .8, CREAM, 'opacity=".45"') + D(d + 'Z', WH) + C(0, 0, q * .2, CREAM), 1, 20 * k, op); };
const tear = (x: number, y: number, s: number, r: number, f = WH, op = 1) => G(x, y, D('M0 -20 C12 -4 14 4 14 9 A14 14 0 0 1 -14 9 C-14 4 -12 -4 0 -20Z', f), s, r, op);
/** عرق يطير من صاحبه. */
const sweat = (t: number, x: number, y: number, L: [number, number][], f = WH) => L.map(([dx, dy], i) => { const k = (t * 1.1 + i / L.length) % 1; return tear(x + dx * (.55 + .5 * k), y + dy * (.55 + .5 * k), .8, Math.atan2(dy, dx) * 180 / Math.PI + 90, f, Math.sin(k * Math.PI)); }).join('');
/* ─── المصوّر ─── رفيع وطويل: قبعة مقلوبة وسترة جيوب وكاميرا صغيرة. */
const cam = (c: Ctx, s = 1, lens = 0) => G(0, 0, (lum(c.bg) < .45 ? R(-29, -61, 58, 30, 12, c.p.soft) + R(-69, -45, 138, 96, 20, c.p.soft) : '') + R(-24, -56, 48, 28, 9, c.p.ink) + R(-64, -40, 128, 86, 16, c.p.ink) + R(-64, -26, 128, 13, 0, STEEL) + C(0, 8, 33, WH) + C(0, 8, 25, c.p.vivid) + C(lens * 6, 8, 13, c.p.ink) + C(-9, -2, 7, WH) + C(46, -4, 6, RED) + R(-52, -50, 22, 11, 5, RED), s);
type FL = {x?: number; y?: number; eyes?: 'wide' | 'dot' | 'calm'; mouth?: 'smile' | 'grin' | 'worry' | 'oh' | 'pant' | 'push'; brow?: number};
const mug = (t: number, {x = 0, y = 0, eyes = 'dot', mouth = 'smile', brow = 0}: FL = {}) => { const shut = (t + 1.7) % 3.1 < .12 ? .12 : 1;
  return Q.map((s) => C(s * 88, -36, 28, HAIR) + C(s * 98, -4, 23, HAIR) + C(s * 90, 24, 17, HAIR)).join('') + Q.map((s) => C(s * 82, 18, 18, SKIN)).join('') + D('M-80 -60 C-80 -124 80 -124 80 -60 V30 C80 102 46 142 0 142 C-46 142 -80 102 -80 30Z', SKIN) + Q.map((s) => C(s * 78, -40, 17, HAIR) + C(s * 54, 52, 16, RED, 'opacity=".2"')).join('')
    + D('M-92 -48 C-102 -162 102 -162 92 -48 C60 -76 -60 -76 -92 -48Z', RED) + D('M28.7 -130.1 C65.8 -121 96 -93.6 92 -48 C84 -55 76 -60 66 -64 C72 -92 58 -114 28.7 -130.1Z', '#000', DK()) + D('M-36 -70 C-32 -112 32 -112 36 -70 C12 -75 -12 -75 -36 -70Z', HAIR) + P('M-42 -66 Q0 -78 42 -66', RED, 13) + C(0, -134, 9, RED) + C(0, -134, 9, '#000', DK())
    + P('M-2 -8 q-22 42 8 44', TAN, 8)
    + Q.map((s) => eyes === 'calm' ? P(`M${s * 38 - 16} -14 q16 16 32 0`, HAIR, 8) : `<g transform="translate(${s * 38} -14) scale(1 ${shut})">` + (eyes === 'wide' ? C(0, 0, 23, WH) : '') + C(x * (eyes === 'wide' ? 12 : 6), y * (eyes === 'wide' ? 12 : 5), 11, HAIR) + '</g>').join('')
    + (brow < 0 ? '' : Q.map((s) => P(`M${s * 20} ${-46 - brow * 5} q${s * 18} ${-8 - brow * 5} ${s * 38} ${2 + brow * 8}`, HAIR, 8)).join(''))
    + ({smile: P('M-22 84 q22 20 44 0', HAIR, 8), grin: D('M-32 80 H32 C28 116 -28 116 -32 80Z', HAIR) + D('M-27 81 H27 L24 92 H-24Z', WH), worry: P('M-26 92 q8 -12 17 0 t17 0 t17 0', HAIR, 8), oh: el(0, 96, 13, 17, HAIR), pant: D('M-28 82 H28 C26 112 -26 112 -28 82Z', HAIR) + D('M-16 92 H18 V122 q-17 18 -34 0Z', RED), push: R(-30, 80, 60, 26, 10, WH, `stroke="${HAIR}" stroke-width="6"`) + P('M-10 80 V106 M10 80 V106', HAIR, 4)})[mouth]
    + P('M0 66 C-12 54 -30 60 -46 50 M0 66 C12 54 30 60 46 50', HAIR, 9); };
/** المصوّر واقفاً بلا ذراعين: القدمان على المرساة وطوله ٦٦٠. */
const foto = (c: Ctx, t: number, walk = 0, l: FL = {}, belt = '') => { const q = trou(c), by = -walk * 8 * Math.abs(sin(t, 1.7));
  return Q.map((s) => G(s * 25, -300, P('M0 0 V262', q, 42) + D('M22 268 H-6 q-30 4 -30 32 H22Z', RED) + R(-38, 292, 62, 9, 4, WH), 1, s * walk * 14 * sin(t, 1.7))).join('')
    + G(0, by, R(-13, -540, 26, 60, 12, NECK) + D('M-56 -286 V-446 C-56 -484 -34 -500 0 -500 C34 -500 56 -484 56 -446 V-286Z', RED) + Q.map((s) => D(`M${s * 60} -282 V-446 C${s * 60} -482 ${s * 42} -497 ${s * 22} -500 L${s * 13} -282Z`, TAPE) + R(s * 38 - 17, -392, 34, 34, 6, WOOD) + R(s * 38 - 17, -392, 34, 9, 4, KRAFT) + R(s * 38 - 17, -334, 34, 38, 6, WOOD) + R(s * 38 - 17, -334, 34, 9, 4, KRAFT)).join('') + R(-60, -298, 120, 16, 5, c.p.ink) + belt + G(0, -584, mug(t, l), .55)); };
/** ذراعان من كتفين معلومين: part 1 الكمّ وحده، و2 الكفّ وحدها، ليمرّ المحمول بينهما. */
type Hands = ([number, number] | null)[];
const limb = (hands: Hands, f: string, sx: number, sy: number, w: number, part = 0, r = 22) => hands.map((h, i) => { if (!h) return ''; const [x, y] = h, s = i ? 1 : -1; return (part < 2 ? P(`M${s * sx} ${sy} Q${(s * sx * 1.9 + (x - s * sx * 1.8) * .3).toFixed(1)} ${((y + sy) / 2 + 40).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`, f, w) : '') + (part === 1 ? '' : C(+x.toFixed(1), +y.toFixed(1), r, SKIN)); }).join('');
const thin = (hands: Hands, part = 0, w = 34) => limb(hands, RED, 50, -462, w, part);

/* ─── بقية الفريق ─── لكل واحد لونه وهيئته، فيُعرف من بعيد. المرساة القدمان. */
const peep = (t: number, {x = 0, y = 0, eyes = 'dot', brow = 0}: FL, s0: number, y0: number, ph = 0, th = 9) => { const shut = (t + ph) % 3.4 < .12 ? .12 : 1;
  return Q.map((s) => eyes === 'calm' ? P(`M${s * s0 - 16} ${y0} q16 16 32 0`, HAIR, 8) : `<g transform="translate(${s * s0} ${y0}) scale(1 ${shut})">` + (eyes === 'wide' ? C(0, 0, 24, WH) : '') + C(x * (eyes === 'wide' ? 12 : 6), y * (eyes === 'wide' ? 12 : 5), 11, HAIR) + '</g>').join('') + Q.map((s) => brow < 0 ? P(`M${s * (s0 - 20)} ${y0 - 24} L${s * (s0 + 20)} ${y0 - 40}`, HAIR, th) : P(`M${s * (s0 - 19)} ${y0 - 34 - brow * 5} q${s * 18} ${-8 - brow * 5} ${s * 40} ${2 + brow * 8}`, HAIR, th)).join(''); };
/** المغلّف: قصير مدوّر أصلع وشاربه أعرض من فمه، ومريوله بلون الكرتون. */
const packer = (c: Ctx, t: number, walk = 0, l: FL = {}) => { const q = trou(c), by = -walk * 8 * Math.abs(sin(t, 1.7)), m = l.mouth ?? 'smile';
  return Q.map((s) => G(s * 46, -100, P('M0 0 V60', q, 56) + D('M28 68 H-8 q-32 4 -32 32 H28Z', c.ink), 1, s * walk * 14 * sin(t, 1.7))).join('')
    + G(0, by, D('M-126 -92 V-196 C-126 -288 -76 -320 0 -320 C76 -320 126 -288 126 -196 V-92 Q126 -74 108 -74 H-108 Q-126 -74 -126 -92Z', WOOD) + D('M-78 -74 V-232 Q-78 -240 -70 -240 H70 Q78 -240 78 -232 V-74Z', KRAFT) + P('M-62 -236 L-52 -308 M62 -236 L52 -308', KRAFT, 13) + ring(0, -150, 27, 15, TAPE) + ring(0, -150, 17, 5, BARK) + P('M34 -150 q6 22 -8 42', TAPE, 11)
      + G(0, -384, Q.map((s) => C(s * 104, 12, 24, SKIN)).join('') + el(0, 0, 106, 112, SKIN) + Q.map((s) => D(`M${s * 104} -44 C${s * 134} -14 ${s * 128} 44 ${s * 104} 54 C${s * 88} 24 ${s * 88} -14 ${s * 104} -44Z`, HAIR) + C(s * 62, 34, 17, RED, 'opacity=".2"')).join('') + P('M-54 -76 q22 -22 50 -22', WH, 10, 'opacity=".75"') + peep(t, l, 40, -14, 1.1, 12)
        + (m === 'grin' ? D('M-30 76 H30 C26 108 -26 108 -30 76Z', HAIR) + D('M-24 77 H24 L20 88 H-20Z', WH) : m === 'oh' ? el(0, 94, 12, 14, HAIR) : m === 'worry' ? P('M-16 94 H16', HAIR, 8) : P('M-18 88 q18 14 36 0', HAIR, 8)) + D('M0 38 C-22 24 -80 28 -96 76 C-64 94 -22 88 0 64 C22 88 64 94 96 76 C80 28 22 24 0 38Z', HAIR) + C(0, 26, 20, TAN), .62)); };
const stout = (hands: Hands, part = 0) => limb(hands, WOOD, 92, -262, 46, part, 25);
/** موظفة خدمة العملاء: ثوب أخضر طويل وحجاب فاتح وسمّاعة. */
const aide = (c: Ctx, t: number, l: FL = {}) => { const h = c.p.light, k = trou(c);
  return Q.map((s) => R(s * 34 - 26, -26, 52, 26, 12, c.ink)).join('') + G(0, 0, D('M-54 -396 C-92 -388 -104 -344 -108 -284 L-132 -36 Q-132 -20 -116 -20 H116 Q132 -20 132 -36 L108 -284 C104 -344 92 -388 54 -396Z', GREEN) + D('M60 -396 C94 -386 104 -344 108 -284 L132 -36 Q132 -20 116 -20 H78 L62 -284Z', '#000', DK(.12)) + P('M-122 -54 H122', WH, 7, 'opacity=".5"')
    + D('M-80 -480 C-88 -574 88 -574 80 -480 C82 -440 92 -414 108 -376 C64 -336 -64 -336 -108 -376 C-92 -414 -82 -440 -80 -480Z', h) + P('M-66 -404 C-30 -376 40 -376 92 -390', '#000', 6, DK(.12)) + el(0, -478, 50, 58, SKIN) + D('M-52 -492 C-54 -556 54 -556 52 -492 C30 -522 -30 -522 -52 -492Z', h)
    + G(0, -474, peep(t, {brow: 0, ...l}, 38, 0, 2.2, 8) + Q.map((s) => C(s * 62, 34, 16, RED, 'opacity=".25"') + P(`M${s * 52} -4 l${s * 12} -8`, HAIR, 6)).join('') + P('M-2 12 q-10 18 4 20', TAN, 7) + (l.mouth === 'oh' ? el(0, 58, 11, 13, RED) : l.mouth === 'grin' ? D('M-26 48 H26 C22 80 -22 80 -26 48Z', RED) + D('M-20 49 H20 L17 58 H-17Z', WH) : P('M-22 52 q22 20 44 0', RED, 9)), .52)
    + P('M-80 -484 C-86 -580 86 -580 80 -484', k, 11) + Q.map((s) => R(s * 80 - 14, -500, 28, 50, 13, k) + R(s * 88 - 5, -492, 10, 34, 5, GREEN)).join('') + P('M-78 -452 Q-72 -420 -26 -424', k, 7) + el(-22, -424, 11, 8, k)); };
const slim = (hands: Hands, part = 0) => limb(hands, GREEN, 74, -350, 42, part);
/** المندوب: خوذة وسترة بشريط عاكس وصندوق على ظهره. */
const rider = (c: Ctx, t: number, walk = 0, l: FL = {}) => { const f = ride(c), dark = lum(c.bg) < .45, q = dark ? c.p.light : c.p.ink, by = -walk * 8 * Math.abs(sin(t, 1.7));
  return G(0, by, R(-118, -430, 236, 220, 20, dark ? c.p.light : WH) + R(-118, -330, 236, 26, 0, f)) + Q.map((s) => G(s * 32, -200, P('M0 0 V166', q, 52) + D('M28 170 H-8 q-28 4 -28 30 H28Z', c.ink), 1, s * walk * 16 * sin(t, 1.7))).join('')
    + G(0, by, R(-15, -440, 30, 50, 12, NECK) + D('M-90 -182 V-336 C-90 -396 -50 -412 0 -412 C50 -412 90 -396 90 -336 V-182Z', f) + D('M52 -404 C80 -394 90 -372 90 -336 V-182 H58 V-336Z', '#000', DK(.14)) + P('M0 -400 V-190', '#000', 6, DK(.3)) + R(-90, -286, 180, 22, 0, WH, 'opacity=".9"') + D('M-34 -414 L0 -380 L34 -414 L24 -424 H-24Z', '#000', DK(.25))
      + G(0, -478, Q.map((s) => C(s * 86, 26, 18, SKIN)).join('') + D('M-84 -40 H84 V34 C84 100 48 134 0 134 C-48 134 -84 100 -84 34Z', SKIN) + P('M-86 0 C-86 90 -44 140 0 140 C44 140 86 90 86 0', c.p.ink, 9) + peep(t, l, 38, 14, .4) + P('M-2 22 q-14 26 6 28', TAN, 8) + Q.map((s) => C(s * 58, 62, 15, RED, 'opacity=".2"')).join('') + (l.mouth === 'oh' ? el(0, 98, 13, 16, HAIR) : l.mouth === 'grin' ? D('M-32 80 H32 C28 114 -28 114 -32 80Z', HAIR) + D('M-27 81 H27 L24 92 H-24Z', WH) : P('M-26 84 q26 22 52 0', HAIR, 8))
        + D('M-114 -26 C-124 -172 124 -172 114 -26 Q112 -12 98 -12 H-98 Q-112 -12 -114 -26Z', f) + D('M-22 -134 C-8 -136 8 -136 22 -134 L26 -12 H-26Z', WH) + D('M60 -118 C96 -104 118 -76 114 -26 Q112 -12 98 -12 H78 C86 -50 82 -88 60 -118Z', '#000', DK(.14)) + R(-120, -26, 240, 20, 10, '#000', DK(.22)), .56)); };
const sport = (c: Ctx, hands: Hands, part = 0) => limb(hands, ride(c), 78, -358, 44, part, 24);

type U = (x: number, y: number, s: string, k?: number, r?: number) => string;
/** كل مشهد يُرسم مرة باتجاه العربية والإنجليزية مرآته، وما لا ينعكس (نص) يمرّ عبر u. */
const act = (f: (c: Ctx, u: U, lat: boolean) => string): Sc => (c) => { const u: U = (x, y, s, k = 1, r = 0) => G(x, y, c.en ? `<g transform="scale(-1 1)">${s}</g>` : s, k, r), o = f({...c, en: false}, u, c.en); return c.en ? `<g transform="translate(1080 0) scale(-1 1)">${o}</g>` : o; };
/** قبضات الموظفين: لون لكل واحد، ويرجع هو نفسه من أول الفيلم لآخره. */
const ride = (c: Ctx) => lum(c.p.pop) > .6 ? c.p.soft : c.p.pop;
const caps = (c: Ctx): Cap[] => [{f: RED, ink: RED, job: 'cam'}, {f: KRAFT, ink: KRAFT, job: 'box', shape: 1}, {f: GREEN, ink: GREEN, job: 'chat', shape: 2}, {f: ride(c), ink: ride(c), job: 'ride', shape: 1}];
/* ما في الخزائن: بضاعة وطلبات وزبائن وتقارير وفلوس، بلا رقم. */
const bars = (f = WH) => [[-46, 44, GOLD], [-14, 70, f], [18, 56, GREEN], [50, 96, RED]].map(([x, h, q]) => R((x as number) - 13, 56 - (h as number), 26, h as number, 5, q as string)).join('') + R(-68, 56, 140, 9, 4, f);
const parcel = (rib: string, f = WOOD) => R(-64, -96, 128, 96, 8, f) + D('M42 -96 H56 q8 0 8 8 V-8 q0 8 -8 8 H42Z', '#000', DK(.12)) + R(-13, -96, 26, 96, 0, rib) + R(-64, -62, 128, 22, 0, rib) + D('M0 -96 C-14 -134 -58 -130 -46 -104 C-40 -94 -16 -94 0 -96 C16 -94 40 -94 46 -104 C58 -130 14 -134 0 -96Z', rib) + C(0, -98, 11, rib) + C(0, -98, 11, '#000', DK(.2));
const faceCard = (c: Ctx) => R(-52, -60, 104, 122, 12, WH) + C(0, -20, 23, SKIN) + D('M-24 -22 C-26 -56 26 -56 24 -22 C12 -34 -12 -34 -24 -22Z', HAIR) + D('M-36 38 C-36 6 36 6 36 38Z', c.p.pop) + R(-34, 46, 68, 8, 4, c.p.soft);
const coins = (n: number) => [[-36, n], [4, n + 2], [42, n - 1]].map(([x, m]) => Array.from({length: m}, (_, i) => R(x - 21, -12 - i * 13, 42, 11, 5, GOLD) + R(x - 21, -5 - i * 13, 42, 4, 2, RUST, DK(.7))).join('')).join('');
/** قصاصة لاصقة تصفرّ مع الأيام: age من ٠ إلى ١. */
const memo = (c: Ctx, u: U, rows: string[], w: number, h: number, z: number, age: number) => { const L = `M${-w / 2} ${-h / 2} H${w / 2} V${h / 2 - 46 * age - 8} L${w / 2 - 46 * age - 8} ${h / 2} H${-w / 2}Z`;
  return D(L, '#000', 'opacity=".16" transform="translate(8 12)"') + D(L, WH) + D(L, GOLD, `opacity="${(.62 * age).toFixed(2)}"`) + D(L, KRAFT, `opacity="${(.2 * age).toFixed(2)}"`) + (age > 0 ? D(`M${w / 2 - 46 * age - 8} ${h / 2} L${w / 2 - 40 * age - 8} ${h / 2 - 40 * age - 4} L${w / 2} ${h / 2 - 46 * age - 8}Z`, WOOD) + `<g opacity="${age.toFixed(2)}">` + ring(-w * .3, h * .28, 26, 5, BARK, 'opacity=".45"') + P(`M${-w / 2} ${-h * .16} l16 7 l-7 12 M${w * .1} ${-h / 2} l6 18 l12 6`, BARK, 4, 'opacity=".6"') + '</g>' : '') + u(0, 0, rows.map((r, i) => T(0, z * .27 + (i - (rows.length - 1) / 2) * z * 1.06, r, z, c.p.ink)).join('')); };
/** ورقة تقويم بلا أرقام. */
const leaf = (c: Ctx) => R(-52, -58, 112, 128, 12, '#000', 'opacity=".14"') + R(-60, -68, 120, 136, 12, WH) + D('M-60 -34 V-56 q0 -12 12 -12 H48 q12 0 12 12 V-34Z', RED) + Q.map((s) => R(s * 28 - 4, -80, 8, 24, 4, LEAD)).join('') + [0, 1, 2].map((r) => [0, 1, 2, 3].map((i) => R(-46 + i * 25, -20 + r * 28, 17, 17, 4, r === 1 && i === 2 ? RED : c.p.soft)).join('')).join('');
/** إصبع يشير إليك أنت: المرساة رأس السبّابة وبصمتها قدّامك، والباقي قبضة خلفها. */
const aim = () => { const pill = (x: number, y: number, w: number, h: number) => R(x, y, w, h, h / 2, SKIN, `stroke="${TAN}" stroke-width="7"`);
  return D('M-196 -30 C-150 -92 -60 -100 0 -84 L46 150 C-10 190 -110 180 -150 134 Q-176 108 -206 100Z', SKIN) + pill(-70, 126, 128, 54) + pill(-78, 80, 156, 58) + pill(-82, 30, 178, 62) + P('M-100 -40 Q-60 -116 26 -116', TAN, 66) + P('M-100 -40 Q-60 -116 26 -116', SKIN, 53) + D('M-150 -70 L-62 -70 L-70 20 L-150 40Z', SKIN) + P('M2 -128 q22 -4 30 6', WH, 11, 'opacity=".8"')
    + C(0, 0, 92, TAN) + C(0, 0, 86, SKIN) + D('M-62 -34 A70 70 0 0 1 62 -34 A92 92 0 0 0 -62 -34Z', WH, 'opacity=".5"') + [24, 44].map((r) => P(`M${(-r * .86).toFixed(1)} ${(r * .5 + 16).toFixed(1)} A${r} ${r} 0 1 1 ${(r * .86).toFixed(1)} ${(r * .5 + 16).toFixed(1)}`, TAN, 5.5, 'opacity=".8"')).join('') + P('M0 14 V32', TAN, 5.5, 'opacity=".8"'); };
export const KEYRING: Record<string, Sc> = {
  /* المصوّر منحنٍ تحت علّاقة أكبر منه، والخزنة متعلّقة بمفتاحها وتنجرّ وراه */
  bentkeys: act((c) => { const {t, d, p} = c, F0 = c.at('المصور|photographer', d * .2), K0 = c.at('مفتاح|all', d * .42), Z0 = c.at('خزنتك|keys', d * .6), GY = 1392, m = 1.12, ax = 322 - 5 * t, st = sin(t, 1.05), pull = Math.max(0, st), q = trou(c), dip = 5 * Math.abs(st);
    const RX = ax + 206, RY = 836 + 4 * st, r = 190, at = (a: number, rr = r): [number, number] => [RX + rr * Math.cos(a * Math.PI / 180), RY + rr * Math.sin(a * Math.PI / 180)];
    let o = C(560, 1010, 392, p.soft, 'opacity=".3"') + R(16, GY, 1048, 12, 6, c.ink);
    // رفّ المعطرة
    o += G(918, 968, R(-122, 0, 252, 18, 0, WOOD) + R(-122, 18, 252, 8, 0, BARK) + G(-62, 0, flask(3, WH), .9) + G(22, 0, flask(2, p.soft)) + G(92, 0, flask(1, p.light), .72));
    const shoe = D('M24 -6 H-8 q-34 4 -34 34 H24Z', RED) + R(-42, 26, 68, 9, 4, WH), leg = P('M88 -250 L84 -136 L156 -40', q, 44) + G(156, -34, shoe, 1, -14) + P('M54 -250 L-34 -154 L-4 -36', q, 44) + G(-4, -34, shoe);
    const trunk = P('M-116 -404 L-190 -350', NECK, 30) + D('M116 -230 C130 -330 70 -440 -50 -446 C-110 -446 -138 -412 -128 -374 C-64 -356 6 -318 20 -228Z', RED) + D('M116 -230 C130 -330 70 -440 -50 -446 L-42 -392 C28 -376 66 -310 64 -230Z', TAPE) + G(66, -330, R(-20, -20, 40, 40, 7, WOOD) + R(-20, -20, 40, 10, 4, KRAFT), 1, 52);
    const up = [at(196), at(222)].map(([x, y]) => [(x - ax) / m, (y - GY + dip) / m]), arm = (i: number) => P(`M-92 -410 Q${-150 + i * 30} ${-520 - i * 40} ${up[i][0]} ${up[i][1]}`, RED, 36), fist = (i: number) => C(up[i][0], up[i][1], 25, SKIN);
    o += G(ax, GY - dip, leg + trunk + arm(1), m) + ring(RX, RY, r, 34, ASH) + ring(RX, RY, r - 10, 10, LEAD, 'opacity=".55"') + P(`M${at(200, r + 9).join(' ')} A${r + 9} ${r + 9} 0 0 1 ${at(300, r + 9).join(' ')}`, WH, 6);
    // المفاتيح تجرجر على الأرض
    const K: [number, number, number][] = [[121, 3, 9], [99, 1, 11], [77, 2, 13], [54, 0, 14]];
    o += K.map(([a, i, rot]) => { const [x, y] = at(a), rr = rot + 1.6 * sin(t, 1.05, i), len = (GY - y + 2) / Math.cos(rr * Math.PI / 180) / .94; return G(x, y, key(c, caps(c)[i], len), .94, -rr); }).join('');
    // الخزنة ماسكة مفتاحها
    const jolt = 1 + .5 * Math.exp(-Math.max(0, t - K0) * 3) * (t > K0 ? 1 : 0), sx = 918 - 5 * t - 8 * pull, [gx, gy] = at(6), hx = sx - 150, hy = 1286, tx = hx + 4, ty = hy + 34, ga = Math.atan2(tx - gx, ty - gy) * -180 / Math.PI, gl = Math.hypot(tx - gx, ty - gy), big = t > Z0 ? b(t, Z0, .3) : 0;
    const sh = (s1: string) => G(sx, GY, s1, .84, -5 - 2.4 * pull * jolt);
    o += sh(P('M-144 -232 Q-150 -282 -186 -290', c.ink, 17) + P('M-146 -176 Q-152 -146 -178 -150', c.ink, 17)) + G(gx, gy, gold(gl), 1, ga) + sh(safe(c, t, {mood: 'oh', x: -1, y: -.3, wide: .5 + .7 * big, dial: 30 * sin(t, 2.1)}) + [[-202, -292], [-190, -152]].map(([x, y]) => [0, 1, 2].map((i) => R(x - 27, y - 25 + i * 17, 54, 14, 7, c.ink)).join('')).join(''));
    o += [0, 1, 2].map((i) => { const k = (t * 1.05 + i / 3) % 1; return P(`M${sx + 150 + 60 * k} ${GY - 16 - i * 26} h${26 + 16 * i}`, c.ink, 8, `opacity="${(.8 * (1 - k)).toFixed(2)}"`); }).join('');
    // المصوّر من قدّام: قبضتاه ورأسه وكاميرته الصغيرة
    const cx = 6 * sin(t, 1.05, 1); o += G(ax, GY - dip, fist(1) + arm(0) + fist(0) + P('M-196 -372 Q-250 -250 -196 -190 M-150 -372 Q-120 -260 -176 -190', c.ink, 7) + G(-186, -190, G(0, 32, cam(c, .8)), 1, cx) + G(-216, -330, mug(t, {mouth: 'push', eyes: 'wide', x: .6, y: .2, brow: 1}), .6, -10 + 2 * st), m);
    o += sweat(t, ax - 240, GY - 390, [[-52, -92], [10, -112], [-92, -44]]) + sweat(t, sx + 20, GY - 300, [[70, -60], [104, -14], [30, -84]]) + flash(ax - 208, GY - 170, (t - F0) / .5, 150);
    return o; }),
  /* «بس اليوم» على القصاصة، والتقويم طار، وكل باب ودرج انفتح */
  onlytoday: act((c, u, lat) => { const {t, d, p, S} = c, G0 = Math.max(.95, c.at('عطيته|gave', d * .25)), D0 = Math.max(G0 + .5, c.at('السر|password', d * .42)), N0 = Math.max(D0 + .45, c.at('ولسا|والحين|now', d * .66)), A0 = Math.min(c.at('شي|everything', d * .86), d - .95), GY = 1392;
    const k = p.ink, seen = (i: number) => lerp(N0 + .1, A0, i / 5), op = (i: number) => io(t, seen(i), .32), age = io(t, N0 - .15, .8), pt = 1 - io(t, G0 - .3, .34), giv = e(t, G0 - .1, .45), tak = io(t, D0 - .1, .4), rel = io(t, N0 - .3, .35), last = op(5);
    let o = R(16, GY, 1048, 12, 6, k) + C(540, 1040, 350, WH, 'opacity=".6"');
    // خزانة الحائط: خمسة أبواب تنفتح باباً باباً
    const W5 = 196, X5 = 50, cell = [G(0, 60, flask(0, WH), .82), G(0, 0, bars(), 1), G(0, 60, parcel(p.pop), .8), G(0, 6, faceCard(c), 1), G(0, 62, coins(3), 1)];
    o += R(X5 - 14, 590, W5 * 5 + 28, 178, 20, p.soft) + R(X5 - 14, 754, W5 * 5 + 28, 14, 7, '#000', DK(.12)) + cell.map((s1, i) => { const x = X5 + i * W5 + 8, w = W5 - 16, q = op(i), a = q * 1.38, cw = w * Math.cos(a), dy = 14 * Math.sin(a); return R(x, 603, w, 142, 10, p.vivid) + R(x, 603, w, 14, 0, '#000', DK()) + G(x + w / 2 + 14 * q, 674, s1, .74 + .18 * q) + D(`M${x} 603 L${x + cw} ${603 - dy} V${745 + dy} L${x} 745Z`, WH) + D(`M${x + cw * .12} ${620 - dy * .12} L${x + cw * .88} ${620 - dy * .88} V${728 + dy * .88} L${x + cw * .12} ${728 + dy * .12}Z`, 'none', `stroke="${p.soft}" stroke-width="6"`) + C(x + cw * .8, 675, 9, GOLD); }).join('');
    // الخزنة في الوسط، وبابها آخر ما ينفتح
    o += G(540, GY, vault(c, t, last, {mood: last > .3 ? 'oh' : 'worry', x: t < N0 ? 0 : Math.sin(t * 5), y: t < N0 ? -1 : -.6, wide: last}), .82);
    // المصوّر يسار وصاحب العطور يمين
    const fx = 176, fs = .945, mx = 902, ms = 1.1, kx = lerp(lerp(760, 548, giv), 470, rel), ky = lerp(960, 858, giv), kr = lerp(0, -5, rel) + 1.6 * sin(t, .5), kz = .3 + .7 * giv, half = 190 * kz;
    const bowX = kx + half * Math.cos(kr / 57.3), bowY = ky + half * Math.sin(kr / 57.3), bitX = kx - half * Math.cos(kr / 57.3), bitY = ky - half * Math.sin(kr / 57.3), inv = (x: number, y: number, ax: number, z: number): [number, number] => [(x - ax) / z, (y - GY) / z];
    const mL = inv(lerp(bowX + 6, mx - 76, rel), lerp(bowY + 8, GY - 452 * ms, rel), mx, ms), mR: [number, number] = [lerp(lerp(96, 150, e(t, D0 - .1, .3)), 69, rel), lerp(lerp(-290, -470, e(t, D0 - .1, .3)), -452, rel)];
    o += G(mx, GY, boss(c, t, 0, t < G0 ? {eyes: 'wide', mouth: 'oh', brow: 1, x: 0} : rel > .4 ? {eyes: 'wide', mouth: 'oh', x: -1, y: -1, brow: 1} : {mouth: 'grin', x: -1, y: 0}), ms);
    o += G(fx, GY, foto(c, t, 0, rel > .4 ? {eyes: 'wide', mouth: 'grin', x: 1, y: -1, brow: .6} : t < G0 ? {mouth: 'smile', x: 1, brow: .4} : {mouth: 'grin', x: 1, y: .2}) + P('M-24 -496 L-26 -392 M24 -496 L26 -392', k, 7) + G(0, -352, cam(c, .6)), fs);
    const fR = tak > 0 ? inv(lerp(fx + 84, bitX + 30, tak), lerp(1090, bitY, tak), fx, fs) : [84, -262] as [number, number];
    o += G(fx, GY, thin([[-78, -268], pt > .02 ? null : fR], 1), fs) + G(mx, GY, sleeves(c, [mL, mR], 1), ms);
    if (giv > .02) o += G(kx, ky, G(190, 0, gold(380), 1, 90) + G(-6, 128, memo(c, u, [S('بس', 'Just for'), S('اليوم', 'today')], 250, 216, lat ? 62 : 92, age), 1, 2 * sin(t, .6)) + R(-36, 4, 60, 26, 4, RED, 'opacity=".9"'), kz, kr);
    o += G(fx, GY, thin([[-78, -268], pt > .02 ? null : fR], 2), fs) + G(mx, GY, sleeves(c, [mL, mR], 2) + (tak > 0 && rel < .9 ? P(`M${mR[0]} ${mR[1]} v-44`, SKIN, 19) : ''), ms);
    // أوراق التقويم تطير
    o += [0, 1, 2, 3, 4, 5, 6].map((i) => { const q = (t - N0 + .38 - i * .12) / .95; if (q <= 0 || q >= 1) return ''; return G(lerp(1120, -60, q), 1150 - 330 * Math.sin(q * 3.1) + [0, 70, 130, 30, 170, 90, 150][i], leaf(c), .9, -40 * q * (i % 2 ? 6 : -5) + i * 40); }).join('');
    // كل باب ينفتح تلمع كاميرته
    o += [1, 3, 5].map((i) => flash(fx, GY - 344, (t - seen(i) - .1) / .34, 120)).join('');
    // إنت ما غيرك
    if (pt > .02) { const jab = (a: number) => t > a ? .13 * Math.exp(-(t - a) * 6) * Math.cos((t - a) * 15) : 0, hx = lerp(fx + 50, 562, pt), hy = lerp(950, 946, pt), z = lerp(.12, 1.2, pt) * (1 + jab(.42) + .012 * sin(t, 1.2)); o += D(`M${fx + 40} 928 L${hx - 150 * z} ${hy - 40 * z} L${hx - 160 * z} ${hy + 104 * z} L${fx + 32} 968Z`, RED) + G(hx, hy, R(-216, -56, 56, 172, 22, RED) + R(-216, -56, 56, 172, 22, '#000', DK()) + aim(), z); }
    return o; }),
  /* متر الخيّاط صار علّاقة: كل مفتاح ينقاس على صاحبه، والحلقة الفاضية لعبة */
  keyhooks: act((c) => { const {t, d, p} = c, k = c.ink, GY = 1392, B0 = Math.min(c.at('موظف|employee', d * .3), c.at('صلاحيات|permissions', d * .45)) - .36, F0 = c.at('قد|fit', d * .66) - .08, E0 = Math.min(F0 + .95, d - 1), CC = caps(c);
    const fr = t - B0, sag = fr < 0 ? 74 + 7 * sin(t, .9) : 74 * Math.exp(-5.5 * fr) * Math.cos(17 * fr), TY = 646, ty = (x: number) => TY + sag * (1 - ((x - 540) / 600) ** 2), fitk = io(t, F0, .5);
    // المتر
    let o = C(540, 1040, 372, p.soft, 'opacity=".28"') + R(16, GY, 1048, 12, 6, k);
    o += P(`M-70 ${TY} Q540 ${TY + 2 * sag} 1150 ${TY}`, GOLD, 50) + Array.from({length: 43}, (_, i) => { const x = -48 + i * 28, big = i % 5 === 0, y = ty(x); return R(x - 2.5, y + (big ? -4 : 8), 5, big ? 29 : 17, 2, '#000', 'opacity=".62"'); }).join('');
    const PX = [130, 372, 634, 888], order = [0, 1, 2, 3], drop4 = [0, 150, 40, 14];
    // الناس يدخلون لمّا تنفكّ الحلقة، وقبلها يطلّون من الجنبين
    const come = (i: number) => e(t, B0 - .1 + i * .05, .5), px = (i: number) => lerp([60, 236, 838, 1012][i], PX[i], come(i)), hop = (i: number) => { const q = come(i); return q > 0 && q < 1 ? -46 * Math.sin(q * Math.PI) : 0; };
    const S4 = [.73, .84, .84, .84], lookUp: FL = {eyes: 'wide', mouth: 'oh', y: -1, brow: 1};
    const LEN = [440, 216, 290, 350], KS = [.84, 1.04, .94, .88], KW = [.86, 1.1, 1, 1];
    // اليد المرفوعة: عندها ينتهي المفتاح
    const HAND: [number, number][] = [[118, -404], [150, -236], [150, -326], [138, -330]];
    const hand = (i: number): [number, number] => { const q = e(t, F0 - .15 + i * .06, .4); return [lerp([82, 124, 104, 108][i], HAND[i][0], q), lerp([-280, -170, -236, -232][i], HAND[i][1] + 5 * Math.sin(t * 5 + i) * q, q)]; };
    const sy = 1 - .19 * e(t, B0 + .1, .4) * (1 - b(t, F0 + .05, .45)), sx = 1 + (1 - sy) * .4, stand = (i: number, s1: string) => G(px(i), GY + hop(i), `<g transform="scale(${sx.toFixed(3)} ${sy.toFixed(3)})">${s1}</g>`, S4[i]);
    const lk = (i: number): FL => t < B0 + .5 ? {...lookUp, x: [1, 1, -1, -1][i]} : fitk < .4 ? {eyes: 'wide', mouth: 'worry', y: -1, brow: 1} : {mouth: i === 1 || i === 3 ? 'grin' : 'smile', eyes: i === 2 ? 'calm' : 'dot', x: .8, y: -.4};
    // الحلقة: معلّقة، ثم تطير لخصر المصوّر
    const rq = io(t, B0, .6), up = b(t, E0, .4), rx = lerp(lerp(158, 128, rq), 122, up), ry = lerp(158, 30, rq), sway = up * 13 * Math.sin((t - E0) * 9), rcx = lerp(540, px(0), rq) + sway, rcy = lerp(ty(540) + 208, GY - 8, rq) - 190 * Math.sin(rq * Math.PI) - up * 262, half = (f: number) => P(`M${rcx - rx} ${rcy} A${rx} ${ry} 0 0 ${f} ${rcx + rx} ${rcy}`, ASH, 28) + P(`M${rcx - rx} ${rcy + 5} A${rx} ${ry} 0 0 ${f} ${rcx + rx} ${rcy + 5}`, LEAD, 8, 'opacity=".55"');
    const body = (i: number) => stand(i, [() => foto(c, t, 0, lk(0)) + P('M-24 -496 L-26 -392 M24 -496 L26 -392', p.ink, 7) + G(0, -352, cam(c, .55)), () => packer(c, t, 0, lk(1)), () => aide(c, t, lk(2)), () => rider(c, t, 0, lk(3))][i]() + arms(i, 1));
    const arms = (i: number, part: number) => { const H: Hands = [[-[84, 128, 108, 112][i], [-272, -160, -236, -232][i]], hand(i)]; return [thin(H, part), stout(H, part), slim(H, part), sport(c, H, part)][i]; };
    if (rq > .5) o += half(1);
    o += order.map(body).join('');
    if (rq <= .5) o += R(532, ty(540), 16, 56, 6, ASH) + C(rcx, rcy, 0, WH) + `<ellipse cx="${rcx}" cy="${rcy}" rx="${rx}" ry="${ry}" fill="none" stroke="${ASH}" stroke-width="32"/>` + `<ellipse cx="${rcx}" cy="${rcy}" rx="${rx - 9}" ry="${Math.max(4, ry - 9)}" fill="none" stroke="${LEAD}" stroke-width="9" opacity=".55"/>`;
    else o += half(0);
    // المفاتيح: على الحلقة، ثم كل واحد على علّاقته، ثم على قدّ صاحبه
    o += order.map((i) => { const q = io(t, B0 + .06 + i * .07, .55), a = [122, 101, 79, 58][i] * Math.PI / 180, x0 = 540 + 158 * Math.cos(a), y0 = ty(540) + 208 + 158 * Math.sin(a), by = ty(PX[i]) + drop4[i] * fitk + 60, H = hand(i), hx = px(i) + H[0] * S4[i] * sx, hy = GY + H[1] * S4[i] * sy, tl = LEN[i] * KS[i];
      const x1 = lerp(x0, PX[i], q), y1 = lerp(y0, by + 26, q) - 150 * Math.sin(q * Math.PI), sw = q >= 1 ? 11 * Math.exp(-3 * (t - B0 - .6)) * Math.sin(9 * (t - B0)) : 0, r0 = lerp([14, 5, -5, -14][i] + 2 * sin(t, .9, i), sw, q) + (q > 0 && q < 1 ? 200 * Math.sin(q * Math.PI) * (i < 2 ? -1 : 1) * .35 : 0);
      const z = lerp(lerp(.9, .84, q), KS[i], fitk), len = lerp(330, LEN[i], fitk), fx = lerp(x1, hx, fitk), fy = lerp(y1, hy - tl + 34, fitk);
      return G(fx, fy, `<g transform="scale(${lerp(1, KW[i], fitk).toFixed(3)} 1)">` + key(c, CC[i], len) + '</g>', z, r0 * (1 - fitk) + 4 * sin(t, .6, i) * fitk); }).join('');
    // البطاقات وعلّاقاتها
    o += order.map((i) => { const y = ty(PX[i]), z = drop4[i] * fitk; return (z > 1 ? P(`M${PX[i]} ${y + 20} V${y + z}`, k, 6) : '') + P(`M${PX[i]} ${y + z + 40} v26 q0 20 18 16`, fitk > .6 ? k : ASH, 9) + G(PX[i], y + z, C(0, 0, 53, WH) + C(0, 0, 45, CC[i].f) + G(0, 0, icon(CC[i].job!, CC[i].f), .9)); }).join('');
    o += order.map((i) => stand(i, arms(i, 2))).join('');
    o += spark(540, ty(540) + 218, (t - B0) / .5, WH, 190, 300, 14) + order.map((i) => spark(px(i) + HAND[i][0] * S4[i], GY + HAND[i][1] * S4[i] - LEN[i] * KS[i] + 70, (t - F0 - .4 - i * .06) / .4, WH, 62, 92, 8)).join('');
    return o; }),
  /* بابان: كل مفتاح يفتح بابه، ويهزّ راسه «لا» عند باب غيره */
  tworooms: act((c) => { const {t, d, p} = c, GY = 1392, P0 = c.at('المنتجات|products', d * .24), K0 = c.at('يغلف|packer', d * .54), O0 = c.at('الطلبات|orders', d * .75), CC = caps(c), TOP = 612, W2 = 474, H2 = GY - TOP;
    const o1 = io(t, P0 - .42, .5), o2 = io(t, O0 - .42, .5), rch = io(t, P0 + .42, .4) * (1 - io(t, K0 - .02, .34)), no = rch > .9 ? Math.sin((t - P0 - .8) * 26) : 0, turn1 = io(t, P0 - .8, .34);
    // غرفة: x حافتها اليسرى، وs جهة المفصّلة (١ يمين، -١ يسار)
    const room = (x: number, s: number, f: string, k: number, inside: string, sign: string) => { const hx = s > 0 ? x + W2 - 16 : x + 16, a = k * 1.8, w = (W2 - 32) * Math.cos(a), dy = 46 * Math.sin(a), X1 = (q: number) => (hx - s * w * q).toFixed(1), Y1 = (q: number, y: number) => (y + (y < 1000 ? -1 : 1) * dy * q * (y < 1000 ? 1 : .45)).toFixed(1), top = TOP + 16;
      const leaf2 = (q0: number, q1: number, y0: number, y1: number) => `M${X1(q0)} ${Y1(q0, y0)} L${X1(q1)} ${Y1(q1, y0)} L${X1(q1)} ${Y1(q1, y1)} L${X1(q0)} ${Y1(q0, y1)}Z`;
      return R(x, TOP, W2, H2, 14, f) + R(x, TOP, W2, H2, 14, '#000', DK(.2)) + R(x + 16, top, W2 - 32, GY - top, 4, p.vivid) + (k > 0 ? inside : '') + D(leaf2(0, 1, top, GY - 2), f) + (Math.abs(w) > 6 ? D(leaf2(.09, .91, top + 34, 1010), '#000', DK(.13)) + D(leaf2(.09, .91, 1140, GY - 40), '#000', DK(.13)) : '') + (w > 0 ? `<g transform="matrix(${Math.cos(a).toFixed(3)} 0 0 1 ${hx - s * w / 2} 0)">` + G(-s * 34, 818, C(0, 0, 112, WH) + sign) + G(-s * (W2 / 2 - 62), 1076, R(-24, -48, 48, 96, 14, GOLD) + C(0, -8, 11, p.ink) + D('M-6 -4 L-11 26 H11 L6 -4Z', p.ink)) + '</g>' : ''); };
    const board = (x: number, y: number, w: number) => R(x, y, w, 15, 0, WOOD) + R(x, y + 15, w, 7, 0, BARK);
    // غرفة العطور
    const rx = 556, col = [WH, RED, p.soft, GOLD, p.pop], bottles = [0, 1, 2].map((r) => board(rx + 16, 806 + r * 204, W2 - 32) + [0, 1, 2, 3].map((i) => G(rx + 74 + i * 109, 806 + r * 204, flask((i * 3 + r * 2 + 1) % 4, col[(i * 2 + r * 3) % 5], (i * 2 + r * 3) % 5 === 3 ? WH : GOLD), (i * 3 + r * 2 + 1) % 4 === 2 ? .66 : .82)).join('')).join('');
    // غرفة الطلبات
    const lx = 50, rib = [RED, p.pop, GREEN, WH, GOLD], boxes = [[0, 0, 1.24], [1, 0, 1.1], [2, 0, 1.24], [0, 1, 1.1], [1, 1, 1.2], [2, 1, 1.05], [0, 2, 1.08], [1, 2, 1], [2, 2, 1.12], [0, 3, 1.04], [1, 3, 1.05], [2, 3, 1], [0, 4, 1], [1, 4, .92]].map(([cx, r, z], i) => G(lx + 91 + cx * 146, GY - 4 - r * 148, parcel(rib[(i * 2 + cx) % 5], i % 2 ? WOOD : TAPE), z * .98, r > 2 ? (r - 2) * 1.3 * sin(t, .5, cx) : 0)).join('');
    let o = R(16, GY, 1048, 12, 6, p.ink);
    o += room(rx, 1, RED, o1, bottles, G(-8, 74, flask(0, p.soft), 1.02)) + room(lx, -1, BARK, o2, boxes, G(0, 58, parcel(RED), 1.08));
    // المصوّر في غرفته
    const shot = b(t, P0 - .02, .3) * (1 - io(t, P0 + .42, .3)) + b(t, O0 + .1, .3), aimk = Math.min(1, shot), fx = lerp(948, 806, o1), fs = .93;
    const lockL: [number, number] = [lx + W2 - 62 - 16, 1076], lockR: [number, number] = [rx + 62 + 16, 1076], rel = (x: number, y: number, ax: number, z: number): [number, number] => [(x - ax) / z, (y - GY) / z];
    // يده بالمفتاح الأحمر: على قفله، ثم تمتدّ لباب الجيران
    const kx = lerp(lerp(lockR[0], 676, io(t, P0 - .3, .3)), lockL[0], rch), ky = lerp(lerp(1076, 1150, io(t, P0 - .3, .3)), 1076, rch), ka = lerp(lerp(90, -10, io(t, P0 - .3, .3)), 90, rch) + 24 * no;
    const kz = .62, gr = 118, H1 = rel(kx + gr * Math.sin(ka / 57.3) * (1 - .55 * Math.abs(Math.cos(ka / 57.3))), ky - gr * Math.cos(ka / 57.3) * .55 + 4, fx, fs);
    const camUp = G(0, lerp(-352, -574, aimk), cam(c, lerp(.6, .82, aimk)));
    const left: [number, number] = [lerp(H1[0], -62, aimk), lerp(H1[1], -556, aimk)], right: [number, number] = [lerp(82, 62, aimk), lerp(-268, -556, aimk)];
    const lens = {eyes: 'dot' as const, mouth: (rch > .4 ? 'worry' : 'grin') as FL['mouth'], x: rch > .2 ? -1 : -.4, y: .2, brow: rch > .4 ? 1 : .3};
    o += G(fx, GY, foto(c, t, 0, lens) + (aimk < .05 ? P('M-24 -496 L-26 -392 M24 -496 L26 -392', p.ink, 7) : '') + camUp + thin([left, right], 1), fs);
    if (aimk < .5) o += G(kx, ky, G(0, 0, G(0, -330 * kz + 8, `<g transform="scale(${(t < P0 - .3 ? Math.cos(turn1 * 3.1416) : 1).toFixed(3)} 1)">` + key(c, CC[0], 330) + '</g>', kz), 1, ka));
    o += G(fx, GY, thin([left, right], 2), fs) + flash(fx, GY - 574 * fs, (t - P0 - .16) / .5, 210) + flash(fx, GY - 574 * fs, (t - O0 - .34) / .45, 170);
    if (rch > .9) o += cross(lockL[0] - 6, 948, 46, cl((t - P0 - .84) / .2));
    // المغلّف: ينتظر، ثم مفتاحه يفتح بابه
    const pk = io(t, K0 - .1, .32), done = io(t, O0 - .1, .35), ox = lerp(210, 246, o2), ps = .94, PH = rel(lerp(lerp(330, lockL[0] - 112, pk), 300, done), lerp(lerp(1172, 1078, pk), 1150, done), ox, ps);
    o += G(ox, GY, packer(c, t, 0, done > .5 ? {mouth: 'grin', x: .6, y: -.4, brow: .6} : rch > .4 ? {eyes: 'wide', mouth: 'worry', x: 1, y: -.2, brow: -1} : {mouth: 'smile', x: 1, y: 0}) + stout([[lerp(-126, -92, done), lerp(-150, -176, done)], [lerp(PH[0], 100, done), lerp(PH[1], -176, done)]], 1), ps);
    o += done > .5 ? '' : G(lerp(326, lockL[0], pk), lerp(1206, 1076, pk), G(0, -290 * kz + 8, key(c, CC[1], 290), kz), 1, lerp(10, -90, pk));
    o += (done > .5 ? '' : G(ox, GY, stout([[-126, -150], PH], 2), ps)) + (done > .5 ? G(ox + 4, 1272, parcel(RED, TAPE), 1.34 * b(t, O0 - .02, .35)) + G(ox, GY, stout([[-92, -176], [100, -176]], 2), ps) : '');
    return o; }),
  /* خيمة لحاف وكتاب أطول من الليل، ولمّا تسمع «لعيونك وبس» ما يبقى ظاهر غير عينيه */
  nightbook: act((c, u) => { const {t, d, p, S} = c, GY = 1392, K0 = c.at('خلي|خلها|keep', d * .42), E0 = c.at('لعيونك|eyes', d * .58), O0 = c.at('بس|only', d * .8), TX = 470, q = p.pop;
    const lift = io(t, E0 - .2, .34), shut = io(t, O0 - .14, .28), on = 1 - shut, mid = (K0 + E0) / 2, gx = t < K0 ? .8 * Math.sin(t * 6.5) : lerp(lerp(.8 * Math.sin(K0 * 6.5), -1, io(t, K0, .16)), 1, io(t, mid, .22)) * (1 - io(t, O0 - .1, .2)) + io(t, O0 + .02, .2) * .9 * Math.sin((t - O0) * 6), gy = t < K0 ? .9 : lerp(.9, 0, io(t, K0, .15));
    let o = D(`M52 ${GY} V1016 C52 752 268 596 540 596 C812 596 1028 752 1028 1016 V${GY}Z`, p.ink) + G(838, 756, D('M18 -62 A62 62 0 1 0 62 26 A50 50 0 1 1 18 -62Z', GOLD), 1.12, -18 + 3 * sin(t, .15)) + [[214, 760, 7], [150, 900, 5], [300, 668, 5], [704, 690, 6], [972, 930, 6]].map(([x, y, r], i) => C(x, y, r + 1.4 * sin(t, .7, i * 2), WH)).join('');
    // السرير واللحاف
    o += R(74, 1036, 792, 330, 46, WOOD) + R(104, 1066, 732, 300, 28, BARK);
    const tent = `M58 ${GY} C78 1230 170 1010 302 806 C366 706 424 672 ${TX} 672 C516 672 574 706 638 806 C770 1010 862 1230 882 ${GY}Z`, dots = Array.from({length: 40}, (_, i) => { const r = Math.floor(i / 8), x = 70 + (i % 8) * 116 + (r % 2) * 58, y = 756 + r * 132; return G(x, y, D('M0 -26 L7 -7 L26 0 L7 7 L0 26 L-7 7 L-26 0 L-7 -7Z', p.light, 'opacity=".75"'), 1, 12 * (i % 3)); }).join('');
    const quilt = D(tent, q) + `<g clip-path="url(#krq)">` + dots + D(`M638 806 C770 1010 862 1230 882 ${GY} H720 C726 1200 690 990 590 790Z`, '#000', DK(.13)) + '</g>';
    o += `<clipPath id="krq"><path d="${tent}"/></clipPath>` + quilt;
    // فتحة الخيمة ونورها
    const mouth = `M${TX - 262} ${GY} C${TX - 240} 1190 ${TX - 160} 930 ${TX} 744 C${TX + 160} 930 ${TX + 240} 1190 ${TX + 262} ${GY}Z`;
    o += D(mouth, p.ink) + `<g opacity="${on.toFixed(3)}">` + D(mouth, GOLD) + `<clipPath id="krm"><path d="${mouth}"/></clipPath><g clip-path="url(#krm)">` + C(TX, 1000, 268, CREAM, 'opacity=".5"') + D(`M${TX - 24} 808 H${TX + 24} L${TX + 250} ${GY} H${TX - 250}Z`, CREAM, 'opacity=".75"') + '</g></g>' + P(mouth, p.light, 12, `opacity="${(.85 * on).toFixed(3)}"`);
    // القارئ ومصباحه
    const by = lerp(1230, 1146, lift) + 3 * sin(t, .6);
    if (on > .01) o += `<g opacity="${on.toFixed(3)}">` + D(`M${TX - 176} ${GY} C${TX - 176} 1160 ${TX - 90} 1112 ${TX} 1112 C${TX + 90} 1112 ${TX + 176} 1160 ${TX + 176} ${GY}Z`, WH) + G(TX, 996, head(t, {eyes: 'wide', x: gx, y: gy, mouth: t < K0 ? 'grin' : 'oh', brow: t < K0 ? .5 : 1}), 1) + G(TX, 800, P('M0 -70 V-40', p.ink, 6) + R(-15, -46, 30, 42, 8, RED) + D('M-28 14 L-19 -8 H19 L28 14Z', RED) + D('M-28 14 L-19 -8 H19 L28 14Z', '#000', DK()) + el(0, 14, 28, 8, CREAM), 1, 4 * sin(t, .5)) + '</g>';
    // الكتاب من ظهره: غلافه بلون الخزنة
    const side = (sd: number, inner: string) => D(`M0 -132 L${sd * 288} -160 V142 L0 160Z`, GREEN) + (sd > 0 ? D(`M0 -132 L288 -160 V142 L0 160Z`, '#000', DK(.1)) : '') + D(`M${sd * 32} -112 L${sd * 268} -135 V121 L${sd * 32} 136Z`, 'none', `stroke="${GOLD}" stroke-width="5" stroke-linejoin="round"`) + `<g transform="matrix(1 ${(-sd * .082).toFixed(3)} 0 1 ${sd * 150} 2)">${inner}</g>`;
    const H4 = [[-74, 92, GOLD], [-25, 146, WH], [24, 116, RED], [73, 186, GOLD]] as const, chart = H4.map(([x, h, f], i) => { const z = h * (.22 + .78 * b(t, .1 + i * .15, .45)); return R(x - 19, 92 - z, 38, z, 7, f); }).join('') + R(-106, 92, 212, 10, 5, CREAM);
    const rowz = [S('تقارير', 'Sales'), S('المبيعات', 'reports')], fitz = (w: string) => Math.min(62, Math.floor(62 * 176 / width(w, 62)));
    const plate = R(-110, -88, 220, 176, 14, CREAM) + R(-101, -79, 202, 158, 8, 'none', `stroke="${GOLD}" stroke-width="4"`) + u(0, 0, T(0, -8, rowz[0], fitz(rowz[0]), p.ink) + T(0, 54, rowz[1], fitz(rowz[1]), p.ink));
    if (on > .01) o += G(TX, by, D('M0 -146 L-282 -175 V-150 L0 -120 L282 -150 V-175Z', WH) + D('M0 -140 L-284 -168 V-156 L0 -126 L284 -156 V-168Z', ASH) + side(-1, plate) + side(1, chart) + R(-15, -134, 30, 296, 9, GREEN) + R(-15, -134, 30, 296, 9, '#000', DK(.3)) + Q.map((sd) => [0, 1, 2, 3].map((i) => R(sd * 288 - 26, -34 + i * 31, 52, 28, 14, SKIN)).join('')).join(''), 1, .8 * sin(t, .6), on);
    // الإغلاق: لحاف مشدود وعينان في العتمة
    if (shut > 0) { const w = 262 * shut, eye = `M${TX - 176} 984 C${TX - 110} 904 ${TX + 110} 904 ${TX + 176} 984 C${TX + 110} 1052 ${TX - 110} 1052 ${TX - 176} 984Z`;
      o += `<clipPath id="krs"><path d="${mouth}"/></clipPath><clipPath id="krd"><rect x="${TX - 270}" y="700" width="${(270 - 262 + w).toFixed(1)}" height="700"/><rect x="${(TX + 262 - w).toFixed(1)}" y="700" width="${(w + 8).toFixed(1)}" height="700"/></clipPath><g clip-path="url(#krs)"><g clip-path="url(#krd)">` + D(`M${TX - 280} 700 H${TX + 280} V1400 H${TX - 280}Z ${eye}`, q, 'fill-rule="evenodd"') + dots + '</g></g>';
      o += `<g opacity="${shut.toFixed(3)}">` + D(eye, p.ink) + D(eye, 'none', `stroke="${p.light}" stroke-width="12"`) + P(`M${TX} 1046 C${TX - 8} 1140 ${TX + 10} 1270 ${TX} ${GY}`, p.light, 12) + P(`M${TX - 40} 1078 C${TX - 110} 1130 ${TX - 170} 1230 ${TX - 190} ${GY - 20} M${TX + 40} 1078 C${TX + 110} 1130 ${TX + 170} 1230 ${TX + 190} ${GY - 20} M${TX - 24} 1100 C${TX - 60} 1180 ${TX - 80} 1290 ${TX - 84} ${GY - 10} M${TX + 24} 1100 C${TX + 60} 1180 ${TX + 80} 1290 ${TX + 84} ${GY - 10}`, '#000', 9, DK(.2))
        + Q.map((sd) => `<g transform="translate(${TX + sd * 58} 978) scale(1 ${(t - O0) % .9 > .62 && (t - O0) % .9 < .72 ? .1 : 1})">` + C(0, 0, 41, WH) + C(gx * 17, gy * 14, 19, HAIR) + C(gx * 17 - 6, gy * 14 - 7, 6, WH) + '</g>').join('') + Q.map((sd) => G(TX + sd * 27, 1078, R(-25, -28, 50, 58, 22, SKIN) + [0, 1].map((i) => P(`M${-22 + i * 4} ${-6 + i * 17} h${36 - i * 6}`, TAN, 5)).join(''), 1, sd * 8)).join('') + '</g>'; }
    // الخزنة طاولة سرير وحارس
    const zz = .66, SX = 938, look2: SL = t < K0 ? {mood: 'smile', x: -1, y: -.3} : t < O0 ? {mood: 'worry', x: gx, y: -.2} : {mood: 'mad', x: 0, y: .1};
    o += R(16, GY, 1048, 12, 6, c.ink) + G(SX, GY, safe(c, t, look2), zz) + G(SX + 48, GY - 350 * zz, flask(1, RED), .6) + G(SX - 40, GY - 350 * zz - 40, Q.map((sd) => C(sd * 24, -34, 14, GOLD) + P(`M${sd * 22} 32 l${sd * 8} 8`, GOLD, 8)).join('') + C(0, 0, 40, GOLD) + C(0, 0, 31, WH) + P('M0 0 V-19 M0 0 L13 8', p.ink, 6), 1, t > K0 && t < E0 ? 5 * Math.sin(t * 50) : 0);
    return o; }),
  /* مفتاح أصغر من مخدّته وفخور، والكبار نايمين تحت الزجاج إلى أن يطلبهم أحد */
  tinykey: act((c, u) => { const {t, d, p, S} = c, GY = 1392, CC = caps(c), S0 = c.at('بأصغر|بأقل|small', d * .34) - .1, W0 = c.at('ويلي|واللي|people', d * .57), q1 = c.at('أكتر|أكثر|more', d * .7), q2 = c.at('بيسألك|يطلب|ask', d * .8), A1 = Math.min(q1, q2), A2 = Math.min(Math.max(q1, q2) + .1, d - .75), SY = 872;
    const knock = t > A1 - .1 && t < A2 ? Math.max(0, Math.sin((t - A1) * 21)) : 0, open = b(t, A2, .4), DX = [198, 540, 876];
    let o = C(540, 1080, 330, WH, 'opacity=".6"') + R(16, GY, 1048, 12, 6, p.ink);
    // الرفّ والكبار النايمين
    const mask = (k: number) => G(0, lerp(38, -44, k), P('M-60 -8 Q0 -22 60 -8', p.ink, 7) + D('M-52 -12 C-40 -30 -14 -30 0 -18 C14 -30 40 -30 52 -12 C48 24 14 28 0 10 C-14 28 -48 24 -52 -12Z', p.ink) + Q.map((s1) => P(`M${s1 * 26 - 12} -4 q12 11 24 0`, WH, 5)).join(''), 1, -12 * k);
    const glass = 'M-106 0 V-132 A106 106 0 0 1 106 -132 V0Z', bell2 = D(glass, WH, 'opacity=".24"') + D(glass, 'none', `stroke="${p.soft}" stroke-width="9"`) + P('M-80 -36 V-130 A82 82 0 0 1 -42 -200', WH, 12, 'opacity=".9"') + C(0, -252, 14, GOLD) + R(-120, -10, 240, 18, 9, GOLD);
    o += R(40, SY, 1000, 22, 6, WOOD) + R(40, SY + 22, 1000, 11, 4, BARK) + DX.map((x, i) => { const up = i === 0 ? open : 0, br = sin(t, .32, i * 2), tilt = i === 0 ? lerp(7, 0, up) + 7 * up * sin(t, 1.3) * Math.exp(-(t - A2) * 1.5) : [0, -7, 6][i], hop = i === 0 && t > A2 ? 30 * Math.abs(Math.sin((t - A2) * 7)) * Math.exp(-(t - A2) * 2.6) : 0, r1 = 7 + 5 * (br + 1);
      const k1 = G(x, SY - 8 - hop, G(0, -190, key(c, CC[i + 1], 272) + mask(up), .7), 1, tilt), lid = up > 0 ? G(x - 108, SY, G(108, 0, bell2), 1, -66 * up) : G(x, SY, bell2, 1, i === 0 ? 1.6 * knock : 0);
      return k1 + (up > .4 ? '' : C(x + 46, SY - 200 - r1 * .5, r1, WH, `opacity=".85" stroke="${p.soft}" stroke-width="3"`)) + lid; }).join('') + spark(DX[0], SY - 150, (t - A2 - .12) / .5, GOLD, 112, 158, 12);
    // المخدّة الكبيرة
    const brt = 1 + .008 * sin(t, .5), T5 = (x: number, y: number, r: number) => G(x, y, C(0, 0, 13, GOLD) + [-1, 0, 1].map((i) => P(`M0 8 L${i * 12} 46`, GOLD, 9)).join(''), 1, r + 4 * sin(t, .5, x));
    const land = b(t, S0, .4), jump = t > S0 && t < S0 + .5 ? 54 * Math.sin((t - S0) / .5 * Math.PI) : 0, dent = t > S0 + .5 ? 10 * Math.exp(-(t - S0 - .5) * 6) * Math.cos((t - S0 - .5) * 20) : 0;
    const rays = Array.from({length: 14}, (_, i) => { const a = (i / 14) * 6.2832 + t * .16, r2 = (i % 2 ? 182 : 206) * lerp(.86, 1, land); return `M${(116 * Math.cos(a - .075)).toFixed(1)} ${(116 * Math.sin(a - .075)).toFixed(1)} L${(r2 * Math.cos(a)).toFixed(1)} ${(r2 * Math.sin(a)).toFixed(1)} L${(116 * Math.cos(a + .075)).toFixed(1)} ${(116 * Math.sin(a + .075)).toFixed(1)}Z`; }).join('');
    o += G(540, 1092, D(rays, GOLD) + C(0, 0, 108, CREAM), 1);
    o += G(540, GY, G(0, 0, D('M-300 -196 C-240 -236 -90 -222 0 -206 C90 -222 240 -236 300 -196 C336 -150 336 -58 300 -14 C230 6 -230 6 -300 -14 C-336 -58 -336 -150 -300 -196Z', p.vivid) + D('M-300 -14 C-322 -40 -330 -76 -327 -112 C-240 -64 240 -64 327 -112 C330 -76 322 -40 300 -14 C230 6 -230 6 -300 -14Z', '#000', DK(.13)) + D('M-282 -186 C-226 -216 -100 -204 -60 -198 C-130 -192 -236 -184 -270 -150 C-292 -146 -300 -168 -282 -186Z', WH, 'opacity=".3"') + P('M-327 -112 C-240 -64 240 -64 327 -112', GOLD, 9) + el(0, -200 + dent, 74, 15 + dent * .4, '#000', DK(.24)) + P(`M-86 -186 q-34 16 -60 52 M86 -186 q34 16 60 52`, '#000', 8, DK(.16))), 1) + T5(238, GY - 198, 62) + T5(842, GY - 198, -62) + T5(238, GY - 14, 28) + T5(842, GY - 14, -28);
    // الصغير الفخور
    const crown = b(t, S0 + .22, .35);
    o += G(540, GY - 190 + dent - jump, G(0, -150, key(c, CC[0], 262), .6, 0) + (crown > 0 ? G(0, lerp(-250, -170, crown), D('M-30 0 L-36 -34 L-16 -18 L0 -42 L16 -18 L36 -34 L30 0Z', GOLD) + R(-30, -4, 60, 9, 4, RUST) + C(0, -46, 6, RED) + Q.map((s1) => C(s1 * 37, -38, 5, RED)).join(''), 1, 6 * sin(t, .5)) : ''), brt, 2.4 * sin(t, .5)) + spark(540, 1092, (t - S0 - .3) / .5, GOLD, 150, 214, 14);
    // اللي بدّه أكتر يسأل، وصاحب المحل يجاوب
    const px = lerp(66, 122, e(t, 0, .5)), pw = .8, FY = GY - 96, reach = e(t, A1 - .45, .35), bk = e(t, A1 - .3, .3), ok = b(t, A2 - .22, .3);
    const ph: [number, number] = [lerp(118, 112 + 12 * knock, reach), lerp(-190, -596, reach)];
    o += G(108, GY, parcel(p.pop, WOOD), 1.18 * .84) + R(30, GY - 98, 158, 0, 0, WH) + G(px - 4, FY, packer(c, t, 0, open > .5 ? {mouth: 'grin', eyes: 'wide', x: .5, y: -1, brow: .8} : reach > .3 ? {mouth: 'oh', eyes: 'wide', x: .6, y: -1, brow: 1} : {mouth: 'smile', x: .9, y: t < W0 ? .1 : -.8, brow: .4}) + stout([[-124, -150], ph]), pw);
    o += knock > .3 ? [-1, 0, 1].map((i) => P(`M${252 + i * 6} ${SY - 62 + i * 26} l${22 - Math.abs(i) * 4} ${i * 10 - 4}`, p.ink, 8)).join('') : '';
    o += G(964, GY, boss(c, t, 0, t < W0 ? {mouth: 'grin', x: -1, y: -.2, brow: .3} : ok > .5 ? {mouth: 'grin', x: -1, y: -.5, brow: .4} : {mouth: 'smile', x: -1, y: -.5, brow: .5}) + sleeves(c, [[lerp(-120, -132, ok), lerp(-214, -330, Math.max(ok, 1 - e(t, 1.2, .4)))], [112, -218]]), .82);
    const say = (x: number, sd: number, f: string, k: number, s1: string) => k <= 0 ? '' : G(x, 1000, D(`M${sd * 20} 34 L${sd * 74} 74 L${sd * 48} 14Z`, f) + C(0, 0, 54, f) + s1, k);
    o += say(330, -1, p.pop, bk, u(0, 0, T(0, 27, S('؟', '?'), 82, over(c, p.pop)))) + say(756, 1, GREEN, ok, u(0, 0, P('M-24 2 L-7 20 L26 -17', WH, 13)));
    return o; }),
  /* رجع مفتاح الخزنة لجيب صاحبها، فنامت مبتسمة، والمصوّر معه مفتاحه الصغير وصورة أخيرة */
  safeposter: act((c) => { const {t, d, p} = c, GY = 1285, CC = caps(c), J0 = Math.max(.95, c.at('جيب|pocket', d * .32)), P0 = Math.max(J0 + .45, c.at('والصلاحيات|permissions', d * .46)), fl = io(t, J0 - .8, .86), tuck = b(t, J0 + .04, .3), zzz = io(t, J0 + .3, .4), k = c.ink;
    const MX = 846, MS = 1.12, FX = 178, FS = .95, SX = 512, SS = 1.02, snap = d - 1.35;
    let o = C(540, 950, 368, p.soft, 'opacity=".3"') + R(64, GY, 952, 12, 6, k);
    // متر الصلاحيات فوق الخزنة: مفتاح لكل واحد
    const rail = [1, 2, 3], RX = [388, 512, 636];
    o += R(326, 622, 372, 40, 8, GOLD) + Array.from({length: 13}, (_, i) => R(337 + i * 28, i % 5 ? 645 : 635, 5, i % 5 ? 17 : 27, 2, '#000', 'opacity=".6"')).join('') + C(326, 642, 11, ASH) + C(698, 642, 11, ASH);
    o += rail.map((i, j) => { const q = b(t, P0 - .1 + j * .16, .42), sw = q > 0 ? 13 * Math.exp(-(t - P0 - j * .16) * 2) * Math.sin((t - P0) * 9 + j) : 0; return P(`M${RX[j]} 676 v18 q0 15 14 12`, k, 7) + (q > 0 ? G(RX[j], lerp(610, 700, q), key(c, CC[i], 250), .5 * Math.min(1, q * 1.4), sw) : '') + G(RX[j], 642, C(0, 0, 40, WH) + C(0, 0, 33, CC[i].f) + G(0, 0, icon(CC[i].job!, CC[i].f), .66)); }).join('');
    // الخزنة بطاقية النوم
    const br = 1 + .012 * sin(t, .3), mood: Mood = zzz > .5 ? 'sleep' : tuck > .5 ? 'smile' : 'worry', ex = lerp(-1, 1, fl), nc = p.pop, bub = 13 + 11 * (.5 + .5 * sin(t, .3));
    const night = G(6, -346, D('M94 4 C98 -78 46 -128 -22 -126 C-104 -124 -158 -76 -196 34 C-160 -8 -128 -30 -92 -26 L-96 4Z', nc) + D('M94 4 C98 -78 46 -128 -22 -126 C36 -110 62 -60 60 4Z', '#000', DK(.14)) + P('M-112 -88 l22 34 M-58 -116 l12 38 M2 -122 l0 38', WH, 11, 'opacity=".75"') + R(-108, -14, 216, 34, 17, WH) + C(-198, 48, 25, WH), 1, 1.4 * sin(t, .3));
    o += G(SX, GY, `<g transform="scale(${(2 - br).toFixed(4)} ${br.toFixed(4)})">` + safe(c, t, {mood, x: ex, y: lerp(-.5, -.6, fl) + .5 * tuck, dial: 0}) + night + (zzz > .8 ? C(24 + bub * .7, -150 - bub * .5, bub, WH, 'opacity=".62"') + C(20 + bub * .4, -156 - bub * .8, bub * .22, WH) : '') + '</g>', SS);
    // صاحب العطور: يد على خزنته، والمفتاح بجيب مريوله
    const rel = (x: number, y: number, ax: number, z: number): [number, number] => [(x - ax) / z, (y - GY) / z], pat = 5 * Math.max(0, sin(t, 1.1)), arm = rel(642, 920 - pat, MX, MS), tap: [number, number] = [lerp(112, 74, io(t, J0 + .05, .2)) + 40 * io(t, J0 + .5, .3), lerp(-222, -238, io(t, J0 + .05, .2)) - 10 * io(t, J0 + .5, .3)];
    o += G(MX, GY, boss(c, t, 0, t < J0 ? {mouth: 'smile', eyes: 'wide', x: -.8, y: -.3, brow: .5} : {mouth: 'grin', x: -.8, y: 0, eyes: zzz > .5 ? 'calm' : 'dot', brow: .3}) + sleeves(c, [arm, tap], 1), MS);
    const land: [number, number] = [MX, GY - 300 * MS], from: [number, number] = [FX + 112, 820], kx = lerp(from[0], land[0], fl), ky = lerp(from[1], land[1], fl) - 96 * Math.sin(fl * Math.PI) + 12 * tuck, kl = lerp(330, 176, cl((fl - .55) / .45)), kz = lerp(.62, .54 * MS, fl);
    const gk = G(kx, ky, gold(kl), kz, fl >= 1 ? 0 : lerp(-24, 360, cl(fl * 1.3)));
    if (fl >= 1) o += `<clipPath id="krp"><rect x="${MX - 90}" y="600" width="180" height="${(GY - 236 * MS - 600).toFixed(1)}"/></clipPath><g clip-path="url(#krp)">${gk}</g>` + G(MX, GY, R(-34, -262, 68, 44, 8, p.ink) + R(-34, -262, 68, 44, 8, 'none', `stroke="${p.soft}" stroke-width="6"`) + R(-34, -214, 68, 34, 0, p.ink), MS);
    o += G(MX, GY, sleeves(c, [arm, tap], 2), MS) + spark(MX, land[1] + 30, (t - J0 - .1) / .5, WH, 74, 122, 12);
    // المصوّر: واقف مستقيم، ومفتاحه الصغير على حزامه
    const up = io(t, P0 - .3, .32), hold = 1 - io(t, J0 - .8, .3), tiny = G(-28, -286, ring(0, 4, 13, 6, ASH) + G(0, 16, key(c, CC[0], 230), .52, 5 * sin(t, .5)), 1);
    const hL: [number, number] = [lerp(-104, -62, up), lerp(-256, -556, up)], hR: [number, number] = [lerp(lerp(84, (from[0] - FX) / FS - 4, hold), 62, up), lerp(lerp(-262, (from[1] - GY) / FS + 20, hold), -556, up)];
    o += G(FX, GY, foto(c, t, 0, {mouth: 'grin', x: 1, y: hold > .5 ? 0 : -.1, brow: .5}, tiny) + (up < .05 ? P('M-24 -496 L-26 -392 M24 -496 L26 -392', p.ink, 7) : '') + G(0, lerp(-352, -574, up), cam(c, lerp(.6, .84, up))) + thin([hL, hR], 1), FS);
    if (fl < 1) o += gk;
    o += G(FX, GY, thin([hL, hR], 2), FS) + flash(FX, GY - 574 * FS, (t - P0 - .22) / .5, 156) + flash(FX, GY - 574 * FS, (t - snap) / .5, 156);
    return o; }),
};
