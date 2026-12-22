/* مشاهد «كلمة ضد كلمة»: العميل يقول ما جاني أحد، والسائق يقول كنت عند الباب، والمدير محشور بينهما إلى أن يُفتح المسار.
   ثلاثة أشخاص بثياب ثابتة من أول مشهد إلى آخره: المدير بالبرتقالي، والسائق بلون سيارته، والعميل بثوبه وغترته.
   السيارة هي سيارة track.ts نفسها، والخرائط أحياء مرسومة بلا أسماء. لا شاشة منتج هنا ولا رقم. */
import {T, R, C, D, P, PD, G, b, io, cl, lerp, sin, on, width, type Ctx} from './kit';
import {GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {bell, spark} from './gear';
import {WH, HAIR, TAN, NECK, KRAFT, TAPE, CREAM, ASH, STEEL, LEAD, X, F, head, palm, cat, type Look} from './folk';
type Sc = (c: Ctx) => string;
type Pt = [number, number];
type Who = 'boss' | 'drv' | 'cus';
/* ألوان السيارة والخريطة كما في track.ts */
const SKY = '#3DB5E6', GLASS = '#CFE3FF', TYRE = '#0A1230', ROAD = '#2B3447', DASH = '#F7C948', PARK = '#BFE3D3', LOT = '#F1F6FF';
const PIN = 'M0 0 C-26 -32 -36 -46 -36 -62 A36 36 0 1 1 36 -62 C36 -46 26 -32 0 0Z';
/** النسخة الإنجليزية مرآة: الرسم كله يُعكس، والنص يُكتب فوقه بلا عكس. */
const M = (c: Ctx, s: string) => c.en ? `<g transform="matrix(-1 0 0 1 1080 0)">${s}</g>` : s;
const oval = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${Math.max(0, ry)}" fill="${f}" ${q}/>`;

/* ─── الناس ─── */
/** ملامح بقياس رأس folk نفسه، لمن لا يحمل لحية صاحب المتجر. brow موجب قلق وسالب انزعاج. */
const traits = (t: number, {x = 0, y = 0, eyes = 'dot', mouth = 'smile', brow = 0}: Look, lip: string, ph: number, my = 0) => { const shut = (t + ph) % 3.3 < .12 ? .12 : 1;
  return G(0, my, ({smile: P('M-26 70 q26 25 52 0', lip, 10), grin: D('M-36 62 H36 C34 106 -34 106 -36 62Z', lip === HAIR ? HAIR : WH) + (lip === HAIR ? D('M-29 62 H29 L26 77 H-26Z', WH) : ''), worry: P('M-27 80 q9 -14 18 0 t18 0 t18 0', lip, 9), oh: oval(0, 80, 15, 19, lip)})[mouth]) + P('M-2 -2 q-13 24 6 26', TAN, 8)
    + [-1, 1].map((s) => eyes === 'calm' ? P(`M${s * 42 - 17} -14 q17 17 34 0`, HAIR, 8) : `<g transform="translate(${s * 42} -14) scale(1 ${shut})">` + (eyes === 'wide' ? C(0, 0, 25, WH) : '') + C(x * (eyes === 'wide' ? 13 : 6), y * (eyes === 'wide' ? 13 : 5), 11, HAIR) + '</g>').join('')
    + [-1, 1].map((s) => P(`M${s * 22} ${-47 - brow * 8} Q${s * 44} ${-60 - Math.abs(brow) * 2} ${s * 66} ${-47 + brow * 8}`, HAIR, 9)).join(''); };
const JAW = 'M-98 -40 C-98 -112 98 -112 98 -40 V26 C98 92 54 128 0 128 C-54 128 -98 92 -98 26Z';
const CLOTH = 'M-156 178 C-134 106 -118 40 -118 -40 C-124 -130 -74 -166 0 -166 C74 -166 124 -130 118 -40 C118 40 134 106 156 178';
/** رأس كل واحد: المدير رأس folk، والسائق بقبعته، والعميل بغترته وعقاله. */
const mug = (c: Ctx, who: Who, t: number, l: Look = {}, back = false) => { const soft = c.p.soft, hem = `stroke="${soft}" stroke-width="6" stroke-linejoin="round"`, agal = P('M-117 -78 C-84 -110 84 -110 117 -78', HAIR, 16) + P('M-113 -103 C-80 -136 80 -136 113 -103', HAIR, 16);
  if (who === 'boss') return head(t, l);
  if (who === 'drv') return [-1, 1].map((s) => C(s * 99, 10, 21, SKIN)).join('') + D('M-104 -70 L-103 6 L-86 -4 L-82 -70Z M104 -70 L103 6 L86 -4 L82 -70Z', HAIR) + D(JAW, SKIN) + D('M-100 -66 L-99 4 C-90 0 -86 -20 -84 -52Z M100 -66 L99 4 C90 0 86 -20 84 -52Z', HAIR) + [-1, 1].map((s) => C(s * 62, 44, 15, c.p.pop, 'opacity=".22"')).join('') + traits(t, l, HAIR, .2)
    + D('M-109 -66 C-116 -150 -62 -178 0 -178 C62 -178 116 -150 109 -66Z', SKY) + D('M-56 -70 C-56 -136 -38 -168 0 -168 C38 -168 56 -136 56 -70Z', WH) + G(0, -84, D(PIN, c.p.pop) + C(0, -62, 14, WH), .68) + C(0, -178, 10, SKY) + D('M-120 -62 C-66 -92 66 -92 120 -62 C130 -46 114 -36 98 -42 C52 -62 -52 -62 -98 -42 C-114 -36 -130 -46 -120 -62Z', c.p.ink);
  if (back) return D(CLOTH + ' C110 226 50 238 0 238 C-50 238 -110 226 -156 178Z', WH, hem) + P('M-60 60 C-66 120 -72 170 -84 210 M60 60 C66 120 72 170 84 210 M0 90 V226', soft, 6) + agal;
  return D(CLOTH + ' C112 206 70 198 44 168 H-44 C-70 198 -112 206 -156 178Z', WH, hem) + D(JAW, SKIN) + D('M-50 58 C-48 40 -20 48 0 48 C20 48 48 40 50 58 C56 98 34 133 0 134 C-34 133 -56 98 -50 58Z', HAIR) + traits(t, l, SKIN, 1.7, 4)
    + D(CLOTH + ' C132 196 106 200 84 192 C98 130 92 60 88 0 C86 -48 60 -72 16 -74 L0 -60 L-16 -74 C-60 -72 -86 -48 -88 0 C-92 60 -98 130 -84 192 C-106 200 -132 196 -156 178Z', WH, hem) + P('M-106 30 C-108 84 -118 128 -128 168 M106 30 C108 84 118 128 128 168', soft, 6) + agal; };
type Pose = {l?: Pt; r?: Pt; lk?: Look; legs?: 'stand' | 'sit' | 'hang' | 'none'; walk?: number; tilt?: number; sq?: number; back?: boolean; pl?: number; pr?: number; hl?: string; hr?: string; ql?: number; qr?: number; under?: string; arms?: boolean; kick?: number};
/** ذراع مطاطية من الكتف إلى الكف: q جهة الكوع، وإلا فالخارج ثم الأسفل. */
const limb = (c: Ctx, who: Who, s: number, [x, y]: Pt, q = 0, pa?: number, held = '') => { const x0 = s * 80, y0 = -360, dx = x - x0, dy = y - y0, L = Math.hypot(dx, dy) || 1, h = 1.3 * Math.sqrt(Math.max(420, 12200 - L * L / 4)), nx = -dy / L, ny = dx / L, k = q || (s * nx + .8 * ny >= 0 ? 1 : -1), d = `M${x0} ${y0} Q${((x0 + x) / 2 + nx * h * k).toFixed(1)} ${((y0 + y) / 2 + ny * h * k).toFixed(1)} ${x} ${y}`;
  return (who === 'cus' ? P(d, c.p.soft, 56) + P(d, WH, 45) + C(s * 62, -350, 25, WH) : who === 'drv' ? P(d, TYRE, 52, 'opacity=".12"') + P(d, SKIN, 36) + PD(d, SKY, 48, .5) + C(s * 60, -350, 24, SKY) : P(d, TYRE, 56, 'opacity=".12"') + P(d, c.p.pop, 46) + C(s * 60, -350, 24, c.p.pop)) + (held ? G(x, y, held) : '') + (pa === undefined ? C(x, y, 26, SKIN) : palm(x, y, .78, pa)); };
const arms = (c: Ctx, who: Who, o: Pose, only = '') => (only === 'r' ? '' : limb(c, who, -1, o.l || [-130, -158], o.ql, o.pl, o.hl)) + (only === 'l' ? '' : limb(c, who, 1, o.r || [130, -158], o.qr, o.pr, o.hr));
/** الشخص كاملاً: القدمان على المرساة وطوله نحو ٦٠٠، ومع sit تكون المرساة سطح المقعد. */
const fig = (c: Ctx, who: Who, t: number, o: Pose = {}) => { const {legs = 'stand', walk = 0, sq = 0, under = ''} = o, soft = c.p.soft, hem = `stroke="${soft}" stroke-width="6" stroke-linejoin="round"`, cus = who === 'cus', shoe = who === 'boss' ? BARK : c.p.pop, sit = legs === 'sit', a = walk * 15 * sin(t, 1.7), S2 = [-1, 1];
  const foot = (x: number, y: number) => cus ? R(x - 30, y - 30, 60, 30, 14, SKIN) + P(`M${x - 24} ${y - 22} Q${x} ${y - 34} ${x + 24} ${y - 22}`, HAIR, 9) + R(x - 33, y - 7, 66, 9, 4, HAIR) : R(x - 34, y - 36, 68, 30, 15, shoe) + R(x - 36, y - 11, 72, 12, 5, who === 'boss' ? HAIR : WH);
  const low = legs === 'none' ? '' : cus ? (sit ? S2.map((s) => foot(s * 44, 128)).join('') + D('M-96 -70 H96 L106 92 Q0 112 -106 92Z', WH, hem) + P('M-40 10 Q-46 60 -42 96 M40 10 Q46 60 42 96', soft, 6) : S2.map((s) => G(0, 0, foot(s * 46 + s * a * .9, 0 - Math.max(0, s * a) * .6))).join(''))
    : S2.map((s) => sit ? R(s * 42 - 29, 0, 58, 104, 20, TYRE) + R(s * 42 - 37, -38, 74, 70, 30, TYRE) + foot(s * 42, 128) : legs === 'hang' ? G(s * 42, -190, P(`M0 24 L0 84`, TYRE, 57) + G(0, 84, R(-28, -28, 56, 118, 24, TYRE) + G(0, 100, foot(0, 6), 1, s * 10 * (o.kick ?? 1)), 1, s * (o.kick ?? 1) * (15 + 17 * sin(t, 1.3, s * 1.57 + 1))), 1, -s * (o.kick ?? 1) * (15 + 7 * sin(t, 1.3, s * 1.57))) : G(s * 42, -190, R(-29, 0, 58, 170, 18, TYRE) + foot(0, 190), 1, s * a)).join('');
  const y1 = sit ? 172 : 0, bob = -walk * 7 * Math.abs(sin(t, 1.7));
  const body = cus ? D(sit ? 'M-94 -172 V-326 C-94 -392 -54 -408 0 -408 C54 -408 94 -392 94 -326 V-172Z' : 'M-94 -326 C-94 -392 -54 -408 0 -408 C54 -408 94 -392 94 -326 L114 -30 C60 -16 -60 -16 -114 -30Z', WH, hem) + (o.back ? '' : P('M0 -392 V-262', soft, 6) + [-350, -310].map((y) => C(0, y, 6, soft)).join('')) + (sit ? '' : P('M-48 -44 V-150 M52 -44 V-196', soft, 6))
    : D('M-98 -170 V-326 C-98 -392 -56 -408 0 -408 C56 -408 98 -392 98 -326 V-170Z', who === 'boss' ? c.p.pop : SKY) + (who === 'boss' ? D('M-46 -408 L0 -348 L46 -408 L30 -418 H-30Z', WH) + D('M-14 -384 H14 L9 -364 L18 -246 L0 -222 L-18 -246 L-9 -364Z', c.p.ink) : D('M-40 -406 L0 -356 L40 -406Z', WH) + P('M0 -352 V-186', c.p.ink, 5, 'opacity=".35"') + R(-98, -262, 196, 20, 0, WH) + G(52, -296, D(PIN, c.p.pop) + C(0, -62, 14, WH), .4)) + R(-98, -188, 196, 20, 0, TYRE);
  const ar = o.arms === false ? '' : 'x', far = ar && under ? arms(c, who, o, under === 'lr' ? '' : under) : '', near = ar && under !== 'lr' ? arms(c, who, o, under === 'l' ? 'r' : under === 'r' ? 'l' : '') : '';
  return low + G(0, y1 + bob, far + R(-30, -444, 60, 56, 20, NECK) + body + `<g transform="translate(0 -492) rotate(${o.tilt || 0}) scale(${(.7 * (1 - sq)).toFixed(3)} ${(.7 * (1 + sq * .6)).toFixed(3)})">` + mug(c, who, t, o.lk, o.back) + '</g>' + near); };

/** دبّوس الموقع: ok يرسم فيه علامة صح لا تنعكس في النسخة الإنجليزية. */
const spot = (c: Ctx, x: number, y: number, s: number, f: string, ok = 0) => G(x, y, D(PIN, f, `stroke="${WH}" stroke-width="5"`) + C(0, -62, ok > 0 ? 25 : 14, WH) + (ok > 0 ? F(c, PD('M-12 -62 L-3 -52 L14 -73', GREEN, 8, ok)) : ''), s);
/** خطوط طقّة صغيرة إلى الأعلى. */
const ping = (x: number, y: number, k: number, col: string, r = 46, n = 5, from = -150, to = -30) => k <= 0 || k >= 1 ? '' : Array.from({length: n}, (_, i) => { const a = lerp(from, to, n < 2 ? .5 : i / (n - 1)) * Math.PI / 180, q = r + 40 * k, l = 8 + 30 * (1 - k); return P(`M${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)} L${(x + (q + l) * Math.cos(a)).toFixed(1)} ${(y + (q + l) * Math.sin(a)).toFixed(1)}`, col, 4 + 8 * (1 - k)); }).join('');
/* ─── السيارة والخريطة ─── */
/** سيارة track.ts نفسها: المرساة على الأرض تحت وسطها ومقدّمتها لليمين، وroll دوران العجلات بالدرجات. */
const van = (t: number, roll = 0, run = 0, over = '') => G(0, -106 + 2 * run * sin(t, 3), D('M-190 60 V-70 Q-190 -96 -164 -96 H60 V60Z', WH) + D('M60 60 V-66 H120 Q138 -66 148 -50 L186 6 Q192 14 192 26 V60Z', SKY) + D('M80 -44 H116 Q124 -44 130 -34 L152 2 H80Z', GLASS) + R(-190, 20, 250, 22, 0, SKY) + over + R(-196, 52, 392, 16, 8, '#0B2A6F') + [-110, 118].map((x) => C(x, 66, 40, TYRE) + G(x, 66, C(0, 0, 18, ASH) + R(-3, -18, 6, 36, 0, '#8794AE'), 1, roll)).join(''));
/** كرتونة الطلب المتنازع عليه من الأمام: المرساة على الأرض. */
const parcel = (w = 160, h = 122) => R(-w / 2, -h, w, h, 9, WOOD) + D(`M${w / 2 - w * .16} ${-h} H${w / 2 - 9} q9 0 9 9 V-9 q0 9 -9 9 H${w / 2 - w * .16}Z`, KRAFT) + R(-w * .11, -h, w * .22, h * .34, 0, TAPE);
/** فقاعة كلام منفوخة كالبالون: نصفا قياسها w وh، وذيلها ينتهي عند (tx,ty)، وdent خسفة الوجه في جانبها الداخلي sd. */
const puff = (w: number, h: number, f: string, tx: number, ty: number, dent: number, sd: 1 | -1, shine: string) => { const q = (x: number) => (x * sd).toFixed(1), a = w - dent;
  return D(`M${q(w * .1)} ${h * .8} Q${q(w * .1 + (tx * sd - w * .1) * .3)} ${h * .8 + (ty - h * .8) * .8} ${tx} ${ty} Q${q(w * .6)} ${h * .8 + (ty - h * .8) * .7} ${q(w * .66)} ${h * .62}Z`, f)
    + D(`M0 ${-h} C${q(-w * .78)} ${-h} ${q(-w)} ${-h * .78} ${q(-w)} 0 C${q(-w)} ${h * .78} ${q(-w * .78)} ${h} 0 ${h} C${q(w * .74)} ${h} ${q(w * 1.02)} ${h * .9} ${q(w)} ${h * .56} C${q(w * .98)} ${h * .32} ${q(a)} ${h * .3} ${q(a)} 0 C${q(a)} ${-h * .3} ${q(w * .98)} ${-h * .32} ${q(w)} ${-h * .56} C${q(w * 1.02)} ${-h * .9} ${q(w * .74)} ${-h} 0 ${-h}Z`, f)
    + D(`M${q(-w)} ${h * .08} C${q(-w)} ${h * .78} ${q(-w * .78)} ${h} 0 ${h} C${q(w * .62)} ${h} ${q(w * .92)} ${h * .94} ${q(w * .98)} ${h * .74} C${q(w * .5)} ${h * .9} ${q(-w * .86)} ${h * .98} ${q(-w)} ${h * .08}Z`, TYRE, 'opacity=".1"') + P(`M${q(-w * .88)} ${-h * .42} C${q(-w * .86)} ${-h * .62} ${q(-w * .78)} ${-h * .74} ${q(-w * .62)} ${-h * .8}`, shine, 12); };
/** باب بيت العميل المفتوح: المرساة على العتبة. */
const door = (c: Ctx) => R(-140, -510, 280, 510, 18, c.p.ink) + R(-114, -484, 228, 484, 6, CREAM) + D('M114 -484 L176 -516 V20 L114 0Z', WOOD) + D('M126 -440 L164 -458 V-270 L126 -264Z M126 -226 L164 -230 V-34 L126 -44Z', BARK, 'opacity=".55"') + C(164, -246, 9, GOLD) + R(-160, -8, 330, 16, 6, c.p.soft);
/** كلام: الفم يفتح ويغلق ما دام دوره. */
const says = (t: number, a: number, z: number, rest: Look['mouth'] = 'smile'): Look['mouth'] => t > a && t < z ? (sin(t, 2.6) > -.1 ? 'oh' : rest) : rest;
/** حيّ مرسوم بلا أسماء كما في خرائط track.ts. */
const blocks = (() => { let o = ''; for (let i = -2; i < 9; i++) for (let j = -2; j < 10; j++) o += R(i * 150 + (j % 2) * 24, j * 116, 134, 100, 10, (i * 3 + j * 5 + 40) % 7 === 0 ? PARK : LOT); return G(0, 0, o, 1, -7); })();
const road = (d: string, w = 64) => P(d, WH, w + 14) + P(d, ROAD, w) + P(d, DASH, 5, `stroke-dasharray="20 18"`);
/** السيارة نفسها من فوق، ومقدّمتها لليمين. */
const vtop = (x: number, y: number, a: number, s = 1) => G(x, y, R(-68, -32, 142, 72, 14, TYRE, 'opacity=".25"') + [-1, 1].map((q) => R(42, q * 36 - 5, 12, 10, 3, TYRE)).join('') + D('M16 -31 H48 Q72 -28 74 0 Q72 28 48 31 H16Z', SKY) + R(-70, -34, 92, 68, 8, WH, `stroke="${SKY}" stroke-width="5"`) + D('M34 -22 H46 Q56 -14 56 0 Q56 14 46 22 H34Z', TYRE) + P('M-54 -16 H8 M-54 16 H8', ASH, 5), s, a);
/** يد المدير بكمّه البرتقالي وإصبعه ممدودة لليمين: المرساة طرف الإصبع. */
const finger = (c: Ctx) => R(-640, -62, 420, 124, 26, c.p.pop) + R(-236, -56, 46, 112, 14, WH) + R(-196, -50, 124, 100, 42, SKIN) + R(-108, -44, 116, 36, 18, SKIN) + P('M-104 6 H-84 M-108 30 H-88', TAN, 8) + D('M-168 -44 C-150 -84 -108 -84 -96 -56 L-120 -34Z', SKIN);
/** بكرة لُفّ عليها الطريق نفسه. */
const reel = (c: Ctx, x: number, y: number, a: number) => G(x, y, C(0, 0, 125, WH) + C(0, 0, 118, ROAD) + C(0, 0, 96, 'none', `stroke="${DASH}" stroke-width="5" stroke-dasharray="20 17.7"`) + C(0, 0, 72, 'none', `stroke="${DASH}" stroke-width="4" stroke-dasharray="14 14.3" opacity=".6"`) + C(0, 0, 56, WH) + [0, 1, 2, 3, 4, 5].map((i) => G(0, 0, R(-8, -50, 16, 22, 4, c.p.ink), 1, i * 60)).join('') + C(0, 0, 19, c.p.ink), 1, a);
const TAPEWAY = 'M270 864 C340 864 360 806 446 806 C552 806 560 868 660 860 C730 854 750 864 810 864';
const SAYS = 'M842 1402 L802 1226 H890 A104 104 0 0 0 994 1122 V820 A104 104 0 0 0 890 716 H190 A104 104 0 0 0 86 820 V1122 A104 104 0 0 0 190 1226 H640 Z';
/** كنبة العميل: المرساة على الأرض تحت وسطها، وسطح المقعد عند y=-104. */
const sofa = (c: Ctx, w: number) => R(-w / 2 + 18, -266, w - 36, 200, 44, c.p.vivid) + R(-w / 2 + 18, -266, w - 36, 200, 44, TYRE, 'opacity=".12"') + P(`M0 -250 V-110`, TYRE, 6, 'opacity=".2"') + R(-w / 2 + 40, -112, w - 80, 86, 20, c.p.vivid) + P(`M0 -100 V-34`, TYRE, 6, 'opacity=".2"') + [-1, 1].map((q) => R(q * (w / 2 - 26) - 34, -176, 68, 154, 32, c.p.vivid) + R(q * (w / 2 - 44) - 11, -24, 22, 24, 5, HAIR)).join('');
/** موجات رنين حول نقطة. */
const rings = (x: number, y: number, t: number, col: string, r = 60, w = 9) => [0, 1, 2].map((i) => { const k = (t * 1.5 + i / 3) % 1; return [-1, 1].map((q) => P(`M${x + q * (r + 60 * k) * .8} ${y - (r + 60 * k) * .6} Q${x + q * (r + 60 * k) * 1.2} ${y} ${x + q * (r + 60 * k) * .8} ${y + (r + 60 * k) * .6}`, col, w, `opacity="${(Math.sin(k * Math.PI)).toFixed(2)}"`)).join(''); }).join('');
const awning = (w: number, h: number, a: string, n = 8) => Array.from({length: n}, (_, i) => { const x = -w / 2 + i * w / n; return D(`M${x} 0 H${x + w / n + .5} V${h} A${w / n / 2} ${w / n / 2.4} 0 0 1 ${x} ${h}Z`, i % 2 ? WH : a); }).join('');
/** بيت حيّ بسطح مستوٍ: المرساة على الأرض، وtop لون سترة السطح. */
const villa = (w: number, h: number, wall: string, top: string, lit = 0) => R(-w / 2, -h, w, h, 4, wall) + R(-w / 2 - 6, -h - 12, w + 12, 18, 5, top) + R(-13, -46, 26, 46, 4, BARK) + C(7, -22, 3, DASH) + [-1, 1].map((q) => R(q * w * .31 - 13, -h + 24, 26, 28, 4, lit ? DASH : '#93A8D8') + P(`M${q * w * .31} ${-h + 24} v28`, WH, 4)).join('');
const bush = (x: number, y: number, s = 1) => G(x, y, C(-16, -14, 17, GREEN) + C(14, -13, 16, GREEN) + C(0, -28, 19, GREEN) + R(-30, -9, 60, 11, 5, TYRE, 'opacity=".16"'), s);
/** قلم كبير: المرساة سنّه، ويمتد إلى الأعلى. */
const pencil = (L: number) => D('M0 0 L-24 -62 H24Z', TAPE) + D('M0 0 L-9 -23 H9Z', HAIR) + R(-24, -L, 48, L - 60, 0, DASH) + R(-8, -L, 16, L - 60, 0, GOLD) + R(-24, -L - 20, 48, 24, 0, STEEL) + R(-24, -L - 54, 48, 40, 14, '#F58220');
/** يدان متصافحتان. */
const clasp = (x: number, y: number, r = 0) => G(x, y, R(-52, -25, 74, 50, 22, SKIN) + R(-20, -27, 74, 52, 22, SKIN) + P('M-8 -10 H22 M-8 4 H24 M-6 17 H20', TAN, 6) + D('M10 -27 C-4 -52 -26 -46 -26 -28 L-12 -14Z', SKIN), 1, r);
/** أصابع تمسك حافة ورقة من فوق. */
const grip = (x: number, y: number, s = 1) => G(x, y, [0, 1, 2, 3].map((i) => R(-31 + i * 16, -14 + Math.abs(i - 1.5) * 3, 14, 40, 7, SKIN)).join(''), s);
export const REPLAY: Record<string, Sc> = {
  /* ٠ · كل كلمة بالونة تنتفخ، والمدير يُعصر بينهما ويرتفع عن الأرض */
  twostories: (c) => { const {t, d, p, S} = c, A = c.at('العميل|customer', d * .15), B = Math.max(A + 1, c.at('السائق|driver', d * .55)), k1 = b(t, A - .15, .5), k2 = b(t, B - .15, .5), GY = 1392, by = c.en ? 752 : 722, z = 1.04;
    const s1 = lerp(.84, 1, k1) + .01 * sin(t, .7), s2 = lerp(.84, 1, k2) + .01 * sin(t, .7, 2), up = .4 * k1 + .6 * k2, mx = 540 - 22 * k1 + 22 * k2, my = lerp(GY - 116, by + 520, up) + 5 * sin(t, .6) * up, sq = .02 + .06 * k1 + .08 * k2;
    let o = C(540, 1000, 440, p.soft, 'opacity=".28"') + R(-60, GY, 1200, 12, 0, p.ink);
    o += G(905, GY, door(c)) + G(146, GY, `<g transform="scale(-1 1)">${van(t)}</g>`, .98) + G(540, GY, oval(0, 2, 112, 12, TYRE, 'opacity=".3"') + parcel(176, 118));
    // ذيل كل بالونة ينزل جنب الرأس إلى فم صاحبها
    o += G(848, by, puff(222, 160, WH, -30, 256 - (c.en ? 26 : 0), 22 * k1, -1, p.light), s1) + G(232, by, puff(222, 160, SKY, -14, 250 - (c.en ? 26 : 0), 22 * k2, 1, WH), s2);
    o += G(905, GY, fig(c, 'cus', t, {lk: {x: -1, y: -.4, mouth: says(t, A, B), brow: .3}, l: [lerp(-130, -172, k1), lerp(-158, -290, k1)], r: [lerp(130, 150, k1), lerp(-158, -286, k1)], ...(k1 > .5 ? {pl: -38, pr: 38} : {})}), .78);
    o += G(322, GY, fig(c, 'drv', t, {lk: {x: 1, y: -.4, mouth: says(t, B, d - .3), brow: .5}, r: [lerp(130, -14, k2), lerp(-158, -288, k2)], l: [lerp(-130, -176, k2), lerp(-158, -272, k2)], ...(k2 > .5 ? {pl: -58} : {})}), .78);
    o += G(mx, my, fig(c, 'boss', t, {legs: 'hang', kick: cl(up * 1.6), sq, tilt: -5 * k1 + 5 * k2 + 2 * sin(t, .8), lk: {x: t < A ? 1.2 * Math.sign(sin(t, .9, 1)) : t < B ? 1 : 0, y: 0, eyes: 'wide', mouth: t > B ? 'oh' : 'worry', brow: 1}, l: [-112, -352], pl: -52, r: [112, -352], pr: 52}), z);
    if (t > B) o += [[-24, 0], [10, .4], [34, .72]].map(([x, f]) => { const q = (t * .85 + f) % 1; return G(mx + x * (1 + .6 * q), by - 112 - 46 * q, D('M0 -18 C11 -2 11 11 0 13 C-11 11 -11 -2 0 -18Z', WH), .95, x * .7, Math.sin(q * Math.PI)); }).join('');
    const say = (x: number, rows: string[], k: number, s: number, z: number) => k < .3 ? [0, 1, 2].map((i) => C(X(c, x) + (i - 1) * 54, by - 12 * Math.max(0, sin(t, 1.1, -i * .9)), 15, p.ink)).join('') : G(X(c, x), by, rows.map((r, i) => T(0, z * .34 + (i - .5) * z * 1.1, r, z, p.ink)).join(''), s * cl(k + .1, .6, 1.05));
    return M(c, o) + say(858, c.en ? ['Nobody', 'came'] : ['ما جاني', 'أحد'], k1, s1, c.en ? 82 : 86) + say(220, c.en ? ['I was at', 'the door'] : ['كنت عند', 'الباب'], k2, s2, c.en ? 74 : 84) + T(X(c, 532), GY - 20, S('؟', '?'), 78, p.ink); },
  /* ١ · أرجوحة الميزان: يقف مع واحد فيُعلَّق الثاني في الهواء، ثم ينزل العميل ويمشي */
  seesaw: (c) => { const {t, d, p} = c, U = c.at('يزعل|upset', d * .27), L = Math.max(U + 1.6, c.at('تخسر|lose', d * .7)), B1 = Math.max(.15, c.at('العميل|customer', .7) - .45), B2 = (U + L) / 2 - .1, GY = 1392, PX = 506, PY = 1196, z = .94;
    const w1 = io(t, B1, .75), w2 = io(t, B2, .8), off = cl((t - L + .1) / .5), side = w1 - 2 * w2, wob = Math.exp(-Math.max(0, t - B1 - .7) * 3) * sin(t - B1, 1.6) * (t < B2 ? 2 : 0) + (t > B2 + .75 ? 2 * Math.exp(-(t - B2 - .75) * 3) * sin(t - B2, 1.6) : 0), th = 12 * side + wob - 3 * io(t, L + .05, .3) + (t < B1 ? 1.5 * sin(t, .9) : 0), rad = th * Math.PI / 180;
    const at = (r: number, up = 17): Pt => [PX + r * Math.cos(rad) + up * Math.sin(rad), PY + r * Math.sin(rad) - up * Math.cos(rad)], [dx, dy] = at(-322), [cx, cy] = at(322), [bx, by] = at(118 * side), mv = (t > B1 && t < B1 + .75) || (t > B2 && t < B2 + .8) ? 1 : 0;
    const mad = cl((t - U + .15) / .3) * (1 - cl((t - B2 - .2) / .3));
    let o = C(540, 1010, 420, WH, 'opacity=".55"') + R(-60, GY, 1200, 12, 0, p.soft) + D(`M${PX} ${PY + 6} L${PX + 112} ${GY} H${PX - 112}Z`, p.ink) + C(PX, PY + 14, 20, DASH);
    o += G(PX, PY, R(-436, -17, 872, 34, 17, p.vivid) + R(-436, 5, 872, 12, 6, p.ink, 'opacity=".28"') + [-1, 1].map((s) => R(s * 424 - 12, -58, 24, 58, 8, p.ink) + R(s * 424 - 40, -68, 80, 20, 10, p.ink)).join(''), 1, th);
    // السائق معلّق: ذراعاه مكتوفتان وغيمة فوق رأسه
    o += G(dx, dy, fig(c, 'drv', t, {legs: 'sit', lk: {x: mad > .5 ? -.6 : 1, y: mad > .5 ? .3 : 0, mouth: mad > .5 ? 'worry' : 'smile', brow: mad > .5 ? -1 : 0}, l: [lerp(-118, 46, mad), lerp(-168, -286, mad)], r: [lerp(118, -46, mad), lerp(-168, -272, mad)]}), z, .35 * th);
    if (mad > 0) o += G(dx + 4, dy - 486 * z + 6 * sin(t, .6), D('M-92 34 a40 40 0 0 1 8 -79 a58 58 0 0 1 108 -17 a46 46 0 0 1 60 96Z', p.ink) + D('M8 -52 L-26 0 H-4 L-16 48 L30 -14 H6 L22 -52Z', DASH), .92 * b(t, U - .1, .35));
    if (off <= 0) o += G(cx, cy, fig(c, 'cus', t, {legs: 'sit', lk: {x: -1, y: 0, mouth: t > B2 + .3 ? 'worry' : 'smile', brow: t > B2 + .3 ? 1 : 0}, l: [-118, -168], r: [118, -168]}), z, .35 * th);
    // المدير واقف على اللوح ويده على كتف من صدّقه
    const kc = cl((side - .01) / .55), kd = cl((-side - .01) / .55), free = 10 * sin(t, 1.2), dip = (k: number, s: number, q: Pt): Pt => { const u = 1 - k; return [u * u * s * 196 + 2 * u * k * s * 24 + k * k * q[0], u * u * -352 - 2 * u * k * 104 + k * k * q[1] + u * u * s * -free]; }, shc: Pt = [(cx - 92 * z - bx) / z, (cy - 196 * z - by) / z], shd: Pt = [(dx + 92 * z - bx) / z, (dy - 196 * z - by) / z];
    o += G(bx, by - (mv ? 5 * Math.abs(sin(t, 3)) : 0), fig(c, 'boss', t, {walk: mv, tilt: side * 6 + (t > L ? 8 : 0), lk: {x: t > L ? 1.2 : mad > .5 ? -1.2 : side > .3 ? 1.2 : side < -.3 ? -1.2 : Math.sign(sin(t, 1.1)), y: 0, eyes: 'wide', mouth: t > L || mad > .5 ? 'oh' : 'smile', brow: .8}, l: dip(kd, -1, shd), pl: lerp(-62, -104, cl(kd * 2)), r: t > L - .1 ? [lerp(196, 232, io(t, L - .1, .3)), lerp(-352, -396, io(t, L - .1, .3))] : dip(kc, 1, shc), pr: t > L - .1 ? 78 : lerp(62, 104, cl(kc * 2))}), z, .4 * th);
    // العميل ينزل ويمشي وظهره لنا
    if (off > 0) { const go = cl((t - L - .4) / 1.5), wz = lerp(z, .8, go); o += G(lerp(lerp(cx, 902, off), 1006, go), lerp(cy + 172 * z, GY, off * off) - 70 * Math.sin(Math.PI * off), fig(c, 'cus', t, {back: true, walk: off >= 1 ? 1 : 0, tilt: 4, l: [-124, -172 + 18 * sin(t, 1.7)], r: [124, -172 - 18 * sin(t, 1.7)]}), wz); }
    return M(c, o); },
  /* ٢ · شريط كاسيت شريطه هو الطريق: يسجّل، ثم يرجع والسيارة تمشي للخلف. اتجاه أزرار التشغيل واحد في اللغتين فلا يُعكس المشهد */
  cassette: (c) => { const {t, d, p} = c, r = Math.max(1.4, c.at('ترجع|back', d * .57)), w = Math.max(r + .9, c.at('تتفرج|watch', d * .78)), back = t > r && t < w - .05, play = t >= w - .05;
    const top = .84, low = .2, f = t < r ? lerp(.12, top, cl(t / (r - .1))) : lerp(top, low, io(t, r, w - r - .1)) + (play ? .13 * (t - w) : 0), q = on(TAPEWAY, f), roll = f * 1100, jit = back ? 3 * Math.sin(t * 70) : 0;
    let o = R(60 + 8, 612 + 14, 960, 610, 50, TYRE, 'opacity=".22"') + R(60, 612, 960, 610, 50, p.pop) + D('M226 1222 L276 1118 H804 L854 1222Z', p.ink, 'opacity=".2"') + [[104, 1176], [976, 1176], [370, 1172], [710, 1172]].map(([x, y], i) => C(x, y, i < 2 ? 15 : 17, i < 2 ? WH : p.ink) + (i < 2 ? P(`M${x - 7} ${y - 7} L${x + 7} ${y + 7}`, p.pop, 5) : '')).join('');
    o += `<defs><clipPath id="rwm"><rect x="100" y="648" width="880" height="440" rx="28"/></clipPath></defs><g clip-path="url(#rwm)">` + R(100, 648, 880, 440, 0, p.light) + G(100 + jit, 560, blocks) + R(100, 648, 880, 440, 0, p.soft, 'opacity=".42"') + '</g>' + R(100, 648, 880, 440, 28, 'none', `stroke="${WH}" stroke-width="10"`);
    o += P(TAPEWAY, WH, 58) + P(TAPEWAY, ROAD, 44) + P(TAPEWAY, DASH, 5, 'stroke-dasharray="20 18"') + PD(TAPEWAY, p.pop, 13, t < r ? f : top) + reel(c, 270, 960, roll) + reel(c, 810, 960, roll);
    o += R(404, 918, 272, 142, 18, WH, `stroke="${p.soft}" stroke-width="5"`) + (c.en ? T(540, 980, 'Yesterday\'s', 43, p.ink) + T(540, 1034, 'trip', 52, p.ink) : T(540, 1008, 'رحلة أمس', 56, p.ink));
    o += G(q.x, q.y + 10, van(t, roll, back ? 1.4 : 1), .66, q.a) + (back ? [0, 1, 2].map((i) => P(`M${q.x + 146 + i * 12} ${q.y - 92 + i * 34} h${44 + 26 * Math.abs(sin(t, 3, i))}`, p.pop, 9)).join('') + `<g clip-path="url(#rwm)">` + [0, 1, 2].map((i) => R(100, 1100 - ((t * 620 + i * 170) % 520), 880, [26, 12, 40][i], 0, WH, 'opacity=".4"')).join('') + '</g>' : '');
    // مفتاحان كبيران، ويد المدير على كل واحد
    const key = (x: number, on1: number, ico: string) => R(x - 150, 1268, 300, 128, 26, TYRE, 'opacity=".45"') + G(x, 1322 + 14 * on1, R(-150, -64, 300, 124, 26, on1 > .5 ? DASH : WH) + ico), tri = (x: number, s: number) => D(`M${x + s * 26} 0 L${x - s * 24} -32 V32Z`, p.ink, `stroke="${p.ink}" stroke-width="8" stroke-linejoin="round"`), k1 = cl((t - r + .12) / .12) * (1 - cl((t - w + .1) / .1)), k2 = cl((t - w + .12) / .12);
    o += key(362, k1, tri(-34, -1) + tri(26, -1)) + key(718, k2, tri(4, 1));
    return o + G(lerp(150, 252, io(t, r - .75, .6)) - 90 * io(t, w - .3, .4), 1322 + 14 * k1, finger(c)) + `<g transform="translate(${lerp(930, 828, io(t, w - .7, .6))} ${1322 + 14 * k2}) scale(-1 1)">` + finger(c) + '</g>'; },
  /* ٣ · المسار نفسه فقاعة كلام، وكل كلمة تضيء علامتها */
  stops: (c) => { const {t, d, p, S} = c, A = [Math.min(c.at('وين|where', d * .18), .7), c.at('وكم|how', d * .42), c.at('ومتى|when', d * .69)], k = A.map((a) => b(t, a - .12, .4)), lit = A.map((a) => t > a - .1), end = d - .4;
    const f = t < A[2] ? lerp(.03, .3446, io(t, -.45, A[0] + .5)) : lerp(.3446, .462, io(t, A[2] + .05, end - A[2])), q = on(SAYS, f), fill = cl((t - A[1] + .05) / Math.max(.6, A[2] - A[1] - .15)), cx = 540, cy = 982, r = 142, a = fill * 250;
    let o = D(SAYS, WH) + `<defs><clipPath id="stm"><path d="${SAYS}"/></clipPath></defs><g clip-path="url(#stm)" opacity=".85">` + R(40, 600, 1000, 820, 0, p.light) + G(60, 580, blocks) + '</g>' + road(SAYS, 78);
    o += P('M292 640 V712', lit[2] ? GREEN : p.soft, 13) + G(292, 634, C(0, 0, 58, WH) + C(0, 0, 49, lit[2] ? GREEN : p.soft) + P('M25 0 H-21 M-2 -21 L-23 0 L-2 21', WH, 13), lit[2] ? lerp(.84, 1, k[2]) : .84);
    o += vtop(q.x, q.y, q.a, 1.06) + spot(c, 772, 688, 1.12 * (lit[0] ? lerp(.8, 1, k[0]) : .8), lit[0] ? p.pop : p.soft);
    // المدير يصغي للمسار ويده عند أذنه، ونظره يتبع كل علامة
    const nod = [0, 1, 2].reduce((m, i) => m + (t > A[i] - .1 && t < A[i] + .35 ? Math.sin((t - A[i] + .1) / .45 * Math.PI) : 0), 0);
    o += oval(206, 1404, 92, 11, TYRE, 'opacity=".2"') + G(206, 1404, fig(c, 'boss', t, {tilt: 9 + 5 * nod, lk: lit[2] ? {x: .5, y: -1, eyes: 'wide', mouth: 'grin', brow: .5} : lit[1] ? {x: 1.2, y: -.2, eyes: 'wide', mouth: 'smile', brow: .5} : {x: 1.1, y: -.9, eyes: 'wide', mouth: 'oh', brow: .7}, r: [112, -424], pr: -16, l: [-122, -190]}), .62);
    // ساعة التوقيف بلا أرقام: العقرب يمشي مع عقارب الساعة في اللغتين
    const rad = (g: number) => (g - 90) * Math.PI / 180, pt = (g: number, z: number) => `${(cx + z * Math.cos(rad(g))).toFixed(1)} ${(cy + z * Math.sin(rad(g))).toFixed(1)}`;
    const watch = R(cx - 22, cy - r - 50, 44, 44, 8, p.ink) + R(cx - 48, cy - r - 74, 96, 36, 13, p.pop) + G(cx, cy, R(-14, -r - 40, 28, 36, 8, p.ink), 1, 42) + C(cx + 6, cy + 12, r + 20, TYRE, 'opacity=".16"') + C(cx, cy, r + 18, p.ink) + C(cx, cy, r, WH) + (a > 1 ? D(`M${cx} ${cy} L${pt(0, r - 9)} A${r - 9} ${r - 9} 0 ${a > 180 ? 1 : 0} 1 ${pt(a, r - 9)}Z`, p.pop, 'opacity=".9"') : '') + Array.from({length: 12}, (_, i) => G(cx, cy, R(-4, -r + 11, 8, i % 3 ? 14 : 25, 4, p.ink), 1, i * 30)).join('') + G(cx, cy, R(-7, -r + 30, 14, r + 8, 7, p.ink), 1, a) + C(cx, cy, 18, p.ink);
    const tag = (x: number, y: number, s: string, on1: boolean, col: string, kk: number) => { const z = c.en ? 50 : 56, w = width(s, z) + 60; return G(x, y, R(-w / 2, -47, w, 94, 24, on1 ? col : WH, `stroke="${on1 ? col : p.soft}" stroke-width="6"`) + T(0, z * .34, s, z, on1 ? (col === p.pop ? p.ink : WH) : p.soft), on1 ? lerp(.9, 1, kk) : .9); };
    return M(c, o) + watch + tag(X(c, 786), 824, S('وين وقف', 'Where'), lit[0], p.pop, k[0]) + tag(540, 1152, S('كم طوّل', 'How long'), lit[1], p.ink, k[1]) + tag(X(c, 290), 824, S('متى تحرّك', 'When'), lit[2], GREEN, k[2]); },
  /* ٤ · بيت مقطوع بالنصف: السائق عند الباب ومكانه مثبت، والجوال يرنّ تحت المخدّة */
  atdoor: (c) => { const {t, d, p} = c, H = c.at('الباب|door', d * .22), V = c.at('وصل|arrive', d * .48), Q = Math.max(V + .5, c.at('ويمكن|maybe', d * .66) - .35), GY = 1392, park = io(t, -.35, H * .85), vx = lerp(-300, 106, park), W0 = H - .25, out = io(t, W0, .9), dx = lerp(-130, 322, out), put = io(t, H + .42, .25), lift = io(t, H + .62, .2), K0 = H + .8, call = b(t, V - .25, .35), ring = t > Q ? 1 : 0, beat = ring * Math.exp(-((t - Q) % 1.05) * 1.6), sh = 7 * beat * Math.sin(t * 46), kn = t > K0 && t < V - .05 ? Math.max(0, sin(t - K0, 2.6)) : 0;
    let o = R(-60, GY, 1200, 14, 0, p.ink) + G(170, 690, D('M-90 40 a44 44 0 0 1 6 -88 a62 62 0 0 1 116 -16 a50 50 0 0 1 62 104Z', WH, 'opacity=".22"'), 1.2 + .02 * sin(t, .2));
    // البيت: واجهة فيها الباب، ثم الصالة مكشوفة
    o += R(400, 690, 210, 702, 0, p.light) + R(394, 696, 14, 696, 0, p.soft) + R(606, 690, 560, 702, 0, CREAM) + R(594, 690, 20, 702, 0, p.ink) + R(368, 652, 800, 44, 10, p.ink) + R(614, 1360, 560, 32, 0, WOOD);
    o += G(500, GY, R(-84, -424, 168, 424, 14, p.ink) + R(-66, -406, 132, 406, 6, WOOD) + R(-46, -380, 92, 150, 8, BARK, 'opacity=".5"') + R(-46, -206, 92, 160, 8, BARK, 'opacity=".5"') + C(-46, -218, 11, DASH)) + G(500, 902, D('M-34 0 H34 L22 -36 H-22Z', p.ink) + C(0, 4, 12, DASH));
    o += P('M846 694 V790', p.ink, 7) + D('M776 862 L808 790 H884 L916 862Z', p.pop) + oval(846, 865, 32, 11, DASH) + R(968, 742, 140, 116, 8, p.ink) + R(980, 754, 116, 92, 3, LOT) + D('M980 846 L1018 790 L1038 816 L1056 796 L1096 846Z', p.soft) + C(1070, 780, 11, DASH);
    o += G(872, GY - 22, sofa(c, 508));
    // العميل مرتاح مع قهوته يدندن، ولا يدري عن الجوال
    const sip = Math.max(0, sin(t, .28, -.6)), cup = D('M-22 -32 H22 L15 10 H-15Z', WH, `stroke="${p.soft}" stroke-width="5"`) + P('M-7 -48 q8 -10 0 -20 M9 -48 q8 -10 0 -20', p.soft, 5);
    o += [0, .5].map((f) => { const q = (t * .42 + f) % 1; return G(888 - 26 * q + 12 * sin(t, .6, f * 6), 1010 - 104 * q, F(c, C(-9, 14, 11, p.vivid) + P('M0 14 V-28 q18 2 20 20', p.vivid, 7)), 1.15, -8, Math.sin(q * Math.PI)); }).join('');
    o += G(990, 1262, fig(c, 'cus', t, {legs: 'sit', tilt: 4 * sin(t, .42), lk: {eyes: 'calm', mouth: 'smile'}, r: [110, -256], l: [lerp(-100, -50, sip), lerp(-250, -330, sip)], hl: G(0, -22, cup)}), .82);
    // الجوال يهزّ المخدّة التي فوقه
    o += (ring ? rings(728, 1130, t, p.pop, 128, 13) : '') + G(746, 1180, G(-62 + sh, -44, R(-54, -100, 108, 200, 18, TYRE) + R(-43, -84, 86, 156, 8, ring ? GREEN : p.soft) + (ring ? G(-2, -36, D('M-20 -16 q20 -16 40 0 l-5 13 q-7 -3 -10 -8 q-10 -4 -20 0 q-1 6 -10 8Z', WH, 'transform="rotate(-40) scale(1.5)"')) : ''), 1, -30 + sh) + G(20 - sh * .6, 24 - 9 * beat, D('M-86 -52 Q0 -74 86 -52 Q102 0 86 56 Q0 74 -86 56 Q-102 0 -86 -52Z', DASH) + C(0, 2, 9, p.pop) + P('M-66 -36 L-50 -24 M66 -36 L50 -24 M-66 38 L-50 26 M66 38 L50 26', p.pop, 6), 1.06, 9 + sh * .8));
    o += G(vx, GY, van(t, vx * 1.4, park < 1 ? 1 : 0), .8);
    // المكان مثبت: دبّوس السيارة صار فيه صح
    const pk = b(t, H - .15, .45); if (pk > 0) o += spot(c, 92, 1186 - 10 * Math.abs(sin(t, .7)), 2.65 * pk, p.pop, cl((t - V) / .3));
    // السائق يجي من خلف سيارته حامل الطرد، يحطه عند الباب ويدق
    if (t > W0) o += G(dx, GY, fig(c, 'drv', t, {walk: out > 0 && out < 1 ? 1 : 0, lk: {x: 1, y: 0, mouth: call > .5 ? says(t, V, d) : 'smile', brow: .4}, l: [lerp(-130, -78, call), lerp(-158, -476, call)], hl: call > .3 ? G(-4, -4, R(-16, -52, 32, 96, 8, TYRE), 1, 8) : '', r: [lerp(lerp(118, 150, put), 164 + 14 * kn, lift), lerp(lerp(-190, -92, put), -312, lift)]}), .8) + ping(474, 1136, kn > 0 ? .25 + .5 * (1 - kn) : 0, p.ink, 26, 3, -120, -60);
    if (t > W0) o += G(dx + lerp(84, 130, put), lerp(GY - 150, GY, put * put), parcel(118, 88));
    // خيط النداء من جواله إلى الجوال الذي تحت المخدّة
    if (ring) { const w = 'M262 990 C262 800 520 744 630 800 C716 846 706 960 690 1050', n = cl((t - Q) / .45); o += Array.from({length: 14}, (_, i) => { const k = (i / 14 + t * .4) % 1; if (k > n) return ''; const g = on(w, k); return C(g.x, g.y, 11, p.pop, `stroke="${WH}" stroke-width="4"`); }).join(''); }
    return M(c, o); },
  /* ٥ · المسار لفّ حول سيخ الشاورما، وشارع العميل فاضي إلا من قطّة */
  otherstreet: (c) => { const {t, d, p, S} = c, G2 = c.at('الشارع|street', d * .35), K = Math.max(G2 + .8, c.at('لك|then', d * .57) - .1), B = Math.max(K + .35, c.at('السائق|driver', d * .73) - .6), GY = 1392, cx = 288, N = 3.25, F1 = .38, run = cl((t + .5) / (K + .4)), k0 = cl(run / F1), kk = cl((run - F1) / (1 - F1));
    const at = (k: number) => { const f = k * N * 2 * Math.PI, rx = lerp(144, 188, k); return {x: cx + rx * Math.cos(f), y: lerp(GY - 262, GY - 596, k) + 32 * Math.sin(f), s: Math.sin(f)}; };
    const seg = (from: number, to: number) => { let q = ''; const n = Math.max(2, Math.ceil((to - from) * 90)); for (let i = 0; i <= n; i++) { const g = at(lerp(from, to, i / n)); q += `${i ? 'L' : 'M'}${g.x.toFixed(1)} ${g.y.toFixed(1)}`; } return q; };
    const lead = `M1160 1156 C960 1156 580 1070 ${cx + 144} ${GY - 262}`, wire = (q: string) => P(q, WH, 40) + P(q, p.vivid, 26);
    const half = (fr: boolean) => { let q = ''; for (let i = 0; i < N * 2; i++) { const a = i / (N * 2), z = Math.min(kk, 1, (i + 1) / (N * 2)); if (z > a && (i % 2 === 0) === fr) q += wire(seg(a, z)); } return q; };
    const v = kk > 0 ? at(kk) : {...on(lead, k0), s: 1}, face = kk > 0 ? -Math.sign(v.s || 1) * cl(Math.abs(v.s) * 2.2, .5, 1) : -1, ride = G(v.x, v.y + 8, `<g transform="scale(${face.toFixed(3)} 1)">` + van(t, t * 420, 1) + '</g>', .56);
    let o = C(300, 1000, 420, WH, 'opacity=".5"') + R(-60, GY, 1200, 12, 0, p.soft);
    // شارع العميل: لوحته وبيته، والعميل على الباب يدوّر بعينيه، والشارع فاضي
    o += G(1020, 874, R(-108, -240, 216, 240, 6, CREAM) + R(-124, -266, 248, 36, 8, p.ink) + R(-88, -200, 60, 66, 8, p.soft) + P('M-58 -200 V-134 M-88 -167 H-28', WH, 6) + R(-14, -212, 108, 212, 8, p.ink) + R(-1, -199, 82, 199, 4, WOOD)) + G(1060, 874, fig(c, 'cus', t, {lk: {x: 1.2 * sin(t, .35), eyes: 'wide', mouth: 'worry', brow: .8}, r: [150, -250], l: [-74, -536], pl: 78, ql: -1}), .34);
    o += R(730, 700, 16, 176, 4, LEAD) + road('M672 918 H1200', 74) + G(lerp(1170, 700, (t * .13 + .12) % 1), 946, F(c, cat(c, t, 1, '')), .4);
    // عربة الشاورما: المسار نصفه خلف السيخ ونصفه أمامه
    const lay = Array.from({length: 12}, (_, i) => { const w = lerp(256, 128, i / 11), y = -664 + i * 36, s = 7 * sin(t, .35, i * 1.9), g = 14 + ((i * 47 + t * 60) % Math.max(20, w - 74)); return R(-w / 2 + s * .4, y, w, 40, 18, [BARK, KRAFT, WOOD, BARK, WOOD, KRAFT][i % 6]) + R(-w / 2 + g, y + 12, 46, 9, 4, TAPE, 'opacity=".75"'); }).join('');
    o += G(cx, GY, R(-228, -760, 456, 560, 0, CREAM) + [-1, 1].map((q) => R(q * 228 - 9, -760, 18, 560, 4, p.ink)).join('') + R(-206, -690, 34, 456, 10, LEAD) + [0, 1, 2, 3, 4].map((i) => R(-199, -676 + i * 88, 20, 68, 8, p.pop, `opacity="${(.65 + .3 * sin(t, 1, i)).toFixed(2)}"`)).join('') + R(-6, -740, 12, 520, 4, LEAD) + R(-236, -198, 472, 198, 14, p.ink) + R(-256, -218, 512, 32, 10, WOOD));
    o += half(false) + (v.s < 0 ? ride : '') + G(cx, GY, lay) + half(true) + PD(lead, WH, 40, k0) + PD(lead, p.vivid, 26, k0) + (v.s >= 0 ? ride : '');
    o += G(cx, GY - 794, awning(536, 86, p.pop) + R(-282, -18, 564, 28, 8, p.ink));
    // كلام ثاني بهدوء: ورقة المسار بيد المدير، والسائق يسمع
    const dk = io(t, K - .4, .6), mk = io(t, B - .1, .7), z = .7; if (dk > 0) o += '<defs><clipPath id="osd"><rect x="536" y="480" width="700" height="960"/></clipPath></defs>' + `<g${dk < 1 ? ' clip-path="url(#osd)"' : ''}>` + G(lerp(430, 676, dk), GY, fig(c, 'drv', t, {walk: dk < 1 ? 1 : 0, lk: {x: mk > .3 ? 1 : 0, y: mk > .8 ? .4 : 0, mouth: mk > .8 ? says(t, B + .9, d) : 'smile', brow: mk > .3 ? .7 : 0}, l: [-44, -268], hl: G(0, -26, D('M-24 -46 Q0 -66 24 -46 L15 48 H-15Z', TAPE) + D('M-20 -8 L20 -2 L15 50 H-15Z', WH, `stroke="${p.soft}" stroke-width="4"`) + C(-8, -50, 9, GREEN) + C(9, -48, 8, p.pop)), r: [126, -168]}), z) + '</g>';
    // المدير واقف من البداية يقرأ ورقة المسار وهي تُرسم، ثم يقترب من السائق ويريه إياها
    const far = 1 - mk; o += G(lerp(1016, 956, mk), GY, fig(c, 'boss', t, {walk: mk > 0 && mk < 1 ? 1 : 0, tilt: -5 * far, lk: {x: -1, y: lerp(dk > .4 ? 0 : .9, .1, mk), mouth: mk > .9 ? says(t, B + .5, B + 1.2) : dk > .4 ? 'smile' : 'worry', brow: lerp(.9, .3, mk)}, l: [-150, -262], hl: G(-34, -54, R(-86, -66, 172, 132, 8, WH, `stroke="${p.soft}" stroke-width="5"`) + PD('M70 42 C20 52 -44 46 -46 30 C-48 14 46 18 46 2 C46 -14 -42 -10 -42 -26 C-42 -40 6 -38 22 -40', p.vivid, 9, run) + G(24, -38, D(PIN, p.pop), .34 * b(t, K - .2, .3)), 1, -5)}), z);
    const rows = c.en ? ["Customer's", 'street'] : ['شارع العميل'], zt = c.en ? 47 : 52, w = Math.max(...rows.map((r) => width(r, zt))) + 40, h = rows.length * zt * 1.1 + 34;
    return M(c, o) + G(X(c, 738), 690, R(-w / 2, -h / 2, w, h, 16, p.ink) + R(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 10, 'none', `stroke="${WH}" stroke-width="4"`) + rows.map((r, i) => T(0, zt * .34 + (i - (rows.length - 1) / 2) * zt * 1.1, r, zt, WH)).join('')) + T(X(c, cx), GY - 68, S('شاورما', 'Shawarma'), c.en ? 74 : 92, WH); },
  /* ٦ · خطّ المنطقة نفسه سلك الجرس: يرسمه المدير حول الحيّ، فأول ما تلمسه السيارة يدقّ */
  zone: (c) => { const {t, d, p} = c, Z0 = Math.min(.45, c.at('منطقة|zone', .4)), A = c.at('تنبيه|alert', d * .5), N = Math.max(A + 1, c.at('تقرب|close', d * .82) - .12), RX = 345, RY = 152, ox = 690, oy = 1192, z = .98, bx = 300, by = 1196;
    const dr = io(t, Z0 - .35, Math.min(1.75, A - Z0 - .15)), th = (k: number) => (183 - 360 * k) * Math.PI / 180, rg = (k: number): Pt => [ox + RX * Math.cos(th(k)), oy + RY * Math.sin(th(k))];
    const arc = (from: number, to: number) => { let q = ''; const n = Math.max(2, Math.ceil((to - from) * 60)); for (let i = 0; i <= n; i++) { const [x, y] = rg(lerp(from, to, i / n)); q += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; } return q; };
    const hit = cl((t - N) / .3), go = t > N ? 1 : 0, glow = go * (.75 + .25 * sin(t, 2)), col = go ? DASH : p.pop, rope = (q: string) => P(q, WH, 26 + 6 * glow) + P(q, col, 14 + 6 * glow), ck = cl((t - A + .28) / .35), bk = b(t, A - .05, .45), ringing = cl((t - N - .28) / .1), sw = ringing * 13 * Math.sin(t * 26), BS = 1.45, BX = 862, BY = 800;
    // السلك ينتهي عند لسان الجرس ويتأرجح معه
    const CORD = 'M1024 1154 C1096 1060 1010 1000 902 962 C874 952 862 946 862 916', ex = BX - 150 * BS * Math.sin(sw * Math.PI / 180), cord = ringing > 0 ? `M1024 1154 C1096 1060 1010 1000 902 962 C874 952 ${ex.toFixed(1)} 946 ${ex.toFixed(1)} 916` : CORD;
    let o = C(470, 900, 330, p.soft, 'opacity=".28"');
    // القلم يميل مع مكان سنّه فلا يغطّي الوجه، ثم يستريح بيد المدير
    const [tx, ty] = rg(dr), done = io(t, Math.min(A - .15, Z0 + 1.45), .5), u = (tx - ox + RX) / (2 * RX), ang = lerp(lerp(20, -50, u), -5, done), px = lerp(tx, 520, done), py = lerp(ty, 1034, done), LN = lerp(372, 344, done), gr = lerp(lerp(250, 316, u), 176, done), hx = px + gr * Math.sin(ang * Math.PI / 180), hy = py - gr * Math.cos(ang * Math.PI / 180);
    const look: Look = t > N ? {x: 1.2, y: -.3, eyes: 'wide', mouth: 'grin', brow: .6} : t > A - .1 && t < A + .8 ? {x: 1.2, y: -.2, mouth: 'smile', brow: .5} : {x: 1, y: .9, mouth: 'smile'}, hand: Pt = [(hx - bx) / z, (hy - by) / z];
    o += G(bx, by, fig(c, 'boss', t, {legs: 'none', arms: false, tilt: 2, lk: look}) + limb(c, 'boss', -1, [-150, -196]), z);
    // الطاولة: مجسّم الحيّ
    const TB = 'M64 1012 H1016 Q1034 1012 1040 1030 L1128 1352 Q1134 1384 1102 1384 H-22 Q-54 1384 -48 1352 L40 1030 Q46 1012 64 1012Z';
    o += `<g transform="translate(0 24)">${D(TB, p.ink)}</g>` + D(TB, p.light) + `<defs><clipPath id="znm"><path d="${TB}"/></clipPath></defs><g clip-path="url(#znm)">` + `<g transform="translate(-60 890) scale(1 .52)">${blocks}</g>` + P('M-80 1268 H1160', WH, 86) + P('M-80 1268 H1160', ROAD, 72) + P('M-80 1268 H1160', DASH, 6, 'stroke-dasharray="30 26"') + '</g>' + P(TB, WH, 9);
    // المنطقة: نصفها الخلفي خلف البيوت ونصفها الأمامي أمامها
    if (dr >= 1) o += oval(ox, oy, RX, RY, col, `opacity="${(go ? .42 + .2 * glow : .16 * cl((t - Z0 - 1.4) / .3)).toFixed(2)}"`);
    if (dr > .5) o += rope(arc(.5, dr));
    o += G(560, 1146, villa(112, 92, CREAM, SKY, go)) + G(706, 1130, villa(120, 118, WH, p.ink, go)) + G(850, 1148, villa(112, 88, CREAM, GREEN, go)) + bush(632, 1158, .8) + bush(926, 1170, .9) + G(752, 1226, villa(150, 104, WH, p.pop, go)) + bush(492, 1200, .9) + G(880, 1236, fig(c, 'cus', t, {lk: {x: -1, mouth: go ? 'grin' : 'smile'}, l: go ? [-140, -470 + 14 * sin(t, 2)] : [-130, -158], ...(go ? {pl: -14} : {}), r: [130, -158]}), .29);
    if (dr > 0) o += rope(arc(0, Math.min(.5, dr))) + (dr > .53 ? P(arc(.47, .53), col, 14 + 6 * glow) : '') + (dr >= 1 ? P(arc(-.03, .03), col, 14 + 6 * glow) : '');
    const vx = t < N - .85 ? lerp(-6, 44, cl(t / Math.max(1, N - .85))) : lerp(44, 262, io(t, N - .85, .86)) + 26 * cl((t - N) / .6); o += G(vx, 1290, van(t, vx * 3, 1), .5);
    // الجرس
    o += P('M1040 1012 V662 Q1040 634 1012 634 H862 V684', p.ink, 20) + (ck > 0 ? PD(cord, WH, 24, ck) + PD(cord, col, 13, ck) + C(1024, 1154, 17 * ck, WH) + C(1024, 1154, 10 * ck, col) : '');
    o += G(BX, BY, bell(bk > 0 ? GOLD : p.soft, t, ringing) + (bk > 0 ? G(0, -90, G(0, 90, P('M-30 10 C-32 -30 -26 -52 -12 -62', WH, 10, 'opacity=".7"')), 1, sw) : ''), BS * (bk > 0 ? lerp(.86, 1.06, bk) : .92));
    if (go && hit < 1) { const q = hit < .55 ? rg(.09 + hit / .55 * .43) : (() => { const g = on(CORD, (hit - .55) / .45); return [g.x, g.y] as Pt; })(); o += C(q[0], q[1], 28, WH) + C(q[0], q[1], 16, p.pop); }
    if (ringing > 0) o += rings(BX, BY, t, DASH, 168, 14);
    o += spark(BX, BY, (t - A + .05) / .5, WH, 140, 210, 12);
    return M(c, o + G(px, py, pencil(LN), 1, ang) + G(bx, by, limb(c, 'boss', 1, hand), z)); },
  /* ٧ · الملصق على السيارة أمام الكل، والمصافحة تحته */
  honest: (c) => { const {t, d, p, S} = c, L0 = c.at('لسائقك|driver', .5), Y = c.at('أول|day', L0 + .4), F1 = Math.max(L0 + 1, c.at('فيها|tracked', d * .4)), H = Math.max(F1 + .9, c.at('حقه|right', d * .62)), E = Math.max(H + .7, c.at('يريح|easier', d * .8) - .35), GY = 1392, z = .8, VS = 2.3, vx = 500, vy = 1150;
    const fly = cl((t - F1 + .5) / .5), st = fly >= 1 ? Math.exp(-(t - F1) * 5) : 0, sh = io(t, H - .55, .55), shake = sh >= 1 ? 9 * Math.sin((t - H) * 13) * Math.exp(-(t - H) * 1.1) : 0, cin = io(t, E - .15, .7), hx = 516, hy = 1158 + shake;
    let o = C(540, 1000, 440, WH, 'opacity=".55"') + R(-60, 1112, 1200, 76, 0, ROAD) + P('M-60 1150 H1140', DASH, 6, 'stroke-dasharray="34 28"') + R(-60, GY, 1200, 12, 0, p.soft);
    o += `<g transform="translate(${vx} ${vy}) rotate(${(-1.4 * st * Math.sin((t - F1) * 24)).toFixed(2)})">` + G(0, 0, van(t, 0, 0, P('M-178 -84 V10', ASH, 3) + D('M-186 -83 Q-180 -96 -164 -96 H60 V-89 H-164 Q-177 -89 -186 -83Z', ASH) + P('M66 14 V-52 H76', TYRE, 2, 'opacity=".18"') + R(70, 14, 22, 6, 3, p.ink) + D('M178 14 Q190 14 192 26 V34 H176Z', DASH) + R(-196, 34, 8, 14, 2, p.pop)), VS) + '</g>';
    const dx = lerp(300, 392, sh), mx = lerp(706, 640, sh), hold = fly <= 0;
    // المدير يرفع الملصق أمام السائق قبل أن يلصقه
    o += G(dx, GY, fig(c, 'drv', t, {walk: sh > 0 && sh < 1 ? .6 : 0, lk: {x: 1, y: fly > 0 && sh < .5 ? -1 : .1, mouth: t > H - .2 ? 'grin' : t > Y + .1 && t < Y + .8 ? 'oh' : 'smile', brow: t < F1 ? .6 : .2}, l: [-122, -170], r: sh > 0 ? [lerp(120, (hx - 392) / z, sh), lerp(-180, (hy - GY) / z, sh)] : [96, -250], qr: sh > 0 ? 1 : 0}), z);
    o += G(mx, GY, fig(c, 'boss', t, {walk: sh > 0 && sh < 1 ? .6 : 0, lk: {x: -1, y: fly > 0 && sh < .5 ? -1 : .1, mouth: hold ? says(t, .05, F1 - .5) : t > H - .2 ? 'grin' : 'smile', brow: .3}, r: [lerp(-24, 122, io(t, F1 - .1, .4)), lerp(-236, -170, io(t, F1 - .1, .4))], l: sh > 0 ? [lerp(-156, (hx - 640) / z, sh), lerp(-376, (hy - GY) / z, sh)] : [lerp(lerp(-262, -214, fly), -156, io(t, F1, .3)), lerp(lerp(-236, -430, fly), -376, io(t, F1, .3))], ql: sh > 0 ? -1 : 0, ...(fly >= 1 && sh <= 0 ? {pl: -34} : {})}), z);
    if (sh >= 1) o += clasp(hx, hy) + ping(hx, hy - 20, (t - H) / .5, p.pop, 40);
    if (cin > 0) o += G(lerp(1290, 978, cin), GY, fig(c, 'cus', t, {walk: cin < 1 ? 1 : 0, lk: {x: -1, mouth: cin >= 1 ? 'grin' : 'smile'}, l: [-60, -236], r: [60, -236]}) + G(0, -196, parcel(150, 112)) + C(-72, -240, 25, SKIN) + C(72, -240, 25, SKIN), z);
    // الملصق نفسه، من يد المدير إلى الصندوق: يمرّ بين الرأسين على حافته فلا يغطّي وجهاً
    const wx = vx - 65 * VS, wy = vy - (106 + 38) * VS, k = fly * fly * (3 - 2 * fly), bz = (a: number, m: number, e: number) => (1 - k) * (1 - k) * a + 2 * k * (1 - k) * m + k * k * e, sx = bz(mx - 114, 470, wx), sy = bz(GY - 262 * z + 4 * sin(t, .8), 700, wy), ss = lerp(.62, 1, k) + .06 * st, zt = c.en ? 92 : 96, tx = S('فيها تتبّع', 'Tracked'), w = width(tx, zt) + 170, side = c.en ? -1 : 1;
    const gl = cl((t - F1 - .25) / .55), tag = R(-w / 2 + 6, -72 + 9, w, 148, 22, TYRE, 'opacity=".18"') + R(-w / 2, -74, w, 148, 22, DASH) + `<defs><clipPath id="hnt"><rect x="${-w / 2}" y="-74" width="${w}" height="148" rx="22"/></clipPath></defs>` + (gl > 0 && gl < 1 ? `<g clip-path="url(#hnt)">${G(lerp(-w / 2 - 70, w / 2 + 70, gl), 0, R(-26, -130, 52, 260, 0, WH, 'opacity=".75"') + R(40, -130, 16, 260, 0, WH, 'opacity=".75"'), 1, 18)}</g>` : '') + R(-w / 2 + 11, -63, w - 22, 126, 13, 'none', `stroke="${p.ink}" stroke-width="6"`) + G(side * (w / 2 - 66), 32, D(PIN, p.pop) + C(0, -62, 14, WH), .78) + T(-side * 34, zt * .33, tx, zt, p.ink);
    // وجهه للمدير أولاً، ثم يقلبه للسائق
    const turn = cl((t - Y) / .36), flat = Math.abs(Math.cos((fly > 0 ? cl(k / .6) : turn) * Math.PI)), back = R(-w / 2 + 6, -72 + 9, w, 148, 22, TYRE, 'opacity=".18"') + R(-w / 2, -74, w, 148, 22, WH, `stroke="${p.soft}" stroke-width="6"`) + P(`M${-w / 2 + 40} 0 H${w / 2 - 40}`, p.soft, 6, 'stroke-dasharray="4 20"') + D(`M${w / 2 - 62} 74 H${w / 2 - 20} Q${w / 2} 74 ${w / 2} 54 V12Z`, DASH);
    return M(c, o) + G(X(c, sx), sy, `<g transform="scale(${Math.max(.04, flat).toFixed(3)} 1)">` + (turn < .5 ? F(c, back) : tag) + '</g>', ss, (c.en ? -1 : 1) * lerp(4, -4, k)); },
  /* ٨ · البوستر: تنفتح الخريطة فتختفي الكلمتان، وخطّ واحد واضح بين يدي الثلاثة */
  routeposter: (c) => { const {t, d, p} = c, O = c.at('افتح|open', d * .4), Rt = Math.max(O + .4, c.at('المسار|route', d * .48)), GY = 1284, z = 1.06, MW = 160, MH = 350, my = 934;
    const k = io(t, O - .12, .62), w = lerp(.17, .985, k), sk = lerp(.02, .15, k), px = (x: number) => 540 + (x - 3 * MW) * w, py = (x: number, y: number) => { const i = Math.min(5, Math.max(0, Math.floor(x / MW))), f = x - i * MW; return my + y + (i % 2 ? (MW - f) * sk : f * sk); };
    const RT = 'M70 284 C150 302 196 252 236 200 C276 146 330 116 400 132 C470 148 474 240 548 256 C640 274 684 238 780 222', rk = cl((t - Rt + .05) / .95), q = on(RT, Math.max(.02, rk)), pk = b(t, Rt + .85, .45), calm = t > O;
    let o = C(540, 960, 420, p.soft, 'opacity=".28"') + oval(540, GY + 2, 500, 14, TYRE, 'opacity=".22"');
    const dn: Look = {x: 0, y: .9}, hold = k > .5;
    o += G(196, GY, fig(c, 'drv', t, {lk: calm ? {...dn, x: .7, mouth: t > Rt + .6 ? 'grin' : 'smile', brow: .2} : {x: 1, mouth: 'worry', brow: .9}, l: hold ? [-112, -322] : [-126, -170], r: hold ? [104, -322] : [40, -286], ql: hold ? -1 : 0, qr: hold ? 1 : 0, under: hold ? 'lr' : ''}), z);
    o += G(884, GY, fig(c, 'cus', t, {lk: calm ? {...dn, x: -.7, mouth: t > Rt + .6 ? 'grin' : 'smile', brow: .2} : {x: -1, mouth: 'worry', brow: .6}, r: hold ? [112, -322] : [126, -170], l: hold ? [-104, -322] : [-40, -286], ql: hold ? -1 : 0, qr: hold ? 1 : 0, under: hold ? 'lr' : ''}), z);
    o += G(540, GY, fig(c, 'boss', t, {lk: calm ? {...dn, mouth: t > Rt + .3 ? 'grin' : 'smile', brow: .3} : {x: 1.1 * Math.sign(sin(t, .8)), eyes: 'wide', mouth: 'worry', brow: .8}, l: [-92, -250], r: [92, -250], under: 'lr'}), z);
    // الخريطة: ستّ طيّات، ومحتواها واحد
    const mapIn = R(0, 0, 960, MH, 0, p.light) + G(-40, -70, blocks) + ['M-20 120 H980', 'M-20 250 H980', 'M250 -20 V370', 'M560 -20 V370', 'M740 -20 V370'].map((g) => P(g, WH, 26)).join('') + PD(RT, WH, 42, rk) + PD(RT, p.pop, 28, rk) + R(4, 4, 952, MH - 8, 0, 'none', `stroke="${WH}" stroke-width="12"`);
    o += `<defs><clipPath id="rpc"><rect x="0" y="0" width="160.8" height="${MH}"/></clipPath><g id="rpm">${mapIn}</g></defs>`;
    for (let i = 0; i < 6; i++) o += `<g transform="matrix(${w.toFixed(4)} ${(i % 2 ? -sk : sk).toFixed(4)} 0 1 ${px(i * MW).toFixed(2)} ${(my + (i % 2 ? MW * sk : 0)).toFixed(2)})"><g clip-path="url(#rpc)"><use href="#rpm" x="${-i * MW}"/></g>` + (i % 2 ? R(0, 0, 160.8, MH, 0, p.ink, 'opacity=".1"') : '') + '</g>';
    if (k < .6) o += `<g transform="translate(540 ${my}) scale(${(1 - cl(k / .5)).toFixed(3)} 1)">` + R(-84, -2, 168, MH + 6, 8, WH) + R(-84, MH - 66, 168, 70, 8, p.pop) + R(-84, MH - 74, 168, 30, 0, p.pop) + G(0, 196, D(PIN, p.vivid) + C(0, -62, 14, WH), 1.7) + P('M-56 226 C-30 210 20 240 56 218', p.soft, 8, 'stroke-dasharray="2 18"') + '</g>';
    if (k > .9) { o += G(px(826), py(826, 214) - 2, villa(112, 98, WH, p.pop, 1), 1.02) + G(px(70), py(70, 284), C(0, 0, 25, WH) + C(0, 0, 15, p.ink)); if (rk > 0) o += vtop(px(q.x), py(q.x, q.y), q.a, .84); if (pk > 0) o += spot(c, px(826), py(826, 104) - 6 * Math.abs(sin(t, .7)), 1.12 * pk, p.pop, 1); }
    o += hold ? grip(px(46), py(46, 0), 1.2) + grip(px(914), py(914, 0), 1.2) + grip(px(400), py(400, 0), 1.2) + grip(px(560), py(560, 0), 1.2) : [-1, 1].map((s) => C(540 + s * lerp(86, 100, k), my + 80, 27, SKIN)).join('');
    // الكلمتان: تصغران وتنفقعان مع فتح الخريطة
    const pop = cl((t - O + .02) / .22); if (pop < 1) o += G(370, 668, puff(80, 58, SKY, -50, 88, 0, 1, WH), (1 - pop * .9) * (1 + .03 * sin(t, .9))) + G(710, 668, puff(80, 58, WH, 50, 88, 0, -1, p.light), (1 - pop * .9) * (1 + .03 * sin(t, .9, 2))) + [370, 710].map((x) => [0, 1, 2].map((i) => C(x + (i - 1) * 32, 668 - 8 * Math.max(0, sin(t, 1.1, -i * .9)), 10 * (1 - pop), p.ink)).join('')).join('');
    o += spark(370, 668, (t - O - .15) / .45, SKY, 40, 110, 10) + spark(710, 668, (t - O - .15) / .45, WH, 40, 110, 10);
    return M(c, o); },
};
