/* «موظّف ما يداوم الصبح» لعراق كوزمتكس: الريتينول موظّف ليل، يستلم الدوام من الشمس ويسلّمه إليها، وقطّ حارس يمشي معه من أول الفيلم إلى آخره.
   العبوة صورة حقيقية: لا وجه عليها ولا يد ولا شيء فوق ملصقها، وما حولها هو الذي يتحرّك. وكل مشهد فيه العبوة ليل. */
import {T, R, C, D, P, G, b, e, io, cl, lerp, sin, shade, type Ctx} from './kit';
import {RED, GOLD, WOOD, BARK, SKIN} from './goods';
import {HAIR, CREAM, ASH, STEEL, LEAD, RUST, TAPE} from './folk';
type Sc = (c: Ctx) => string;
type Pt = [number, number];
const WH = '#FFFFFF';
/** فيروزي قاشاني الإطار، وورديّ بتلات عقده، وظلّ البشرة: كما في الفيلم الأول لهذا المتجر. */
const TEAL = '#1F7A74', ROSE = '#B5434E', TINT = '#D79C6C';
/** ليل الشباك: فيروزي الإطار نفسه حين تنطفي الأضوية، ودرجة أفتح منه للبيوت. */
const NIGHT = '#123940', DUSK = '#1E5359';
/** برتقالي المخاريط والسمكة. */
const PEEL = '#F0892B';

/* ── أدوات ── */
const f1 = (v: number) => +v.toFixed(1);
const O = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(Math.max(0, rx))}" ry="${f1(Math.max(0, ry))}" fill="${f}" ${q}/>`;
const two = (f: (s: number) => string) => f(-1) + f(1);
const many = (n: number, f: (i: number) => string) => Array.from({length: n}, (_, i) => f(i)).join('');
/** مجموعة بمقياسين: للمطّ والانضغاط وللمرآة. */
const M = (x: number, y: number, s: string, sx = 1, sy = 1, r = 0) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})">${s}</g>`;
/** قفزة واحدة: صفر ثم ذروة ثم صفر. */
const hop = (t: number, a: number, d = .4) => { const k = (t - a) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
/** اهتزاز يخمد. */
const jolt = (t: number, a: number, f = 3, z = 4) => t < a ? 0 : Math.exp(-(t - a) * z) * Math.sin((t - a) * f * 6.283);
/** رمشة: جفن مغمض لإطارات قليلة، لا عين مضغوطة. */
const blink = (t: number, ph: number, eyes: Eyes): Eyes => eyes !== 'joy' && (t + ph) % 3.1 < .12 ? 'calm' : eyes;
/** أشكال بحدّ حبر واحد: الحدّ خلف الجميع ثم الألوان، فتلتحم القطع. */
const ink = (k: string, L: [string, string][], w = 14) => L.map(([d]) => D(d, k, `stroke="${k}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`)).join('') + L.map(([d, f]) => D(d, f)).join('');
/** أنبوب بحدّ حبر: ذراع أو حبل. */
const cord = (k: string, d: string, w: number, f: string, o = 14) => P(d, k, w + o) + P(d, f, w);
const bent = (x0: number, y0: number, x1: number, y1: number, q: number) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1; return `M${f1(x0)} ${f1(y0)}Q${f1((x0 + x1) / 2 - (y1 - y0) / L * q)} ${f1((y0 + y1) / 2 + (x1 - x0) / L * q)} ${f1(x1)} ${f1(y1)}`; };
/** مزج لونين: من ٠ الأول إلى ١ الثاني. */
const mix = (a: string, z: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(z.slice(i, i + 2), 16), cl(k))).toString(16).padStart(2, '0')).join('');
let uid = 0;
/** يقصّ ما بداخله على شكل مسار. */
const cut = (d: string, inner: string) => { const id = `ns${uid = (uid + 1) % 1e6}`; return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g>`; };
const box4 = (x: number, y: number, w: number, h: number) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
const oval = (x: number, y: number, rx: number, ry = rx) => `M${f1(x - rx)} ${f1(y)}A${f1(rx)} ${f1(ry)} 0 1 1 ${f1(x + rx)} ${f1(y)}A${f1(rx)} ${f1(ry)} 0 1 1 ${f1(x - rx)} ${f1(y)}Z`;
const rr = (x: number, y: number, w: number, h: number, r: number) => `M${f1(x + r)} ${f1(y)}h${f1(w - 2 * r)}q${r} 0 ${r} ${r}v${f1(h - 2 * r)}q0 ${r} ${-r} ${r}h${f1(2 * r - w)}q${-r} 0 ${-r} ${-r}v${f1(2 * r - h)}q0 ${-r} ${r} ${-r}Z`;
/** جدار المشهد كاملاً، فلا تظهر طاقة الإطار خلف العبوة. */
const wall = (f: string) => R(-80, 440, 1240, 1000, 0, f);
/** نجمة رباعية هادئة. */
const star = (x: number, y: number, r: number, f = CREAM, op = 1) => op <= 0 ? '' : D(`M${f1(x)} ${f1(y - r)}Q${f1(x + r * .16)} ${f1(y - r * .16)} ${f1(x + r)} ${f1(y)}Q${f1(x + r * .16)} ${f1(y + r * .16)} ${f1(x)} ${f1(y + r)}Q${f1(x - r * .16)} ${f1(y + r * .16)} ${f1(x - r)} ${f1(y)}Q${f1(x - r * .16)} ${f1(y - r * .16)} ${f1(x)} ${f1(y - r)}Z`, f, op < 1 ? `opacity="${op.toFixed(2)}"` : '');

/* ── القطّ الحارس ── نفسه في المشاهد كلها: قبّعة ورديّة بلون شريط العبوة وعليها هلال، ولفّاف فيروزي، وحزام. المرساة بين قدميه، وطوله ٥٢٠. */
type Eyes = 'open' | 'wide' | 'joy' | 'calm' | 'sleepy';
type Mouth = 'smile' | 'grin' | 'oh' | 'flat' | 'yawn' | 'none';
type Arm = {x: number; y: number; q?: number; r?: number; held?: string; flip?: number; back?: boolean};
type Cat = {L?: Arm; R?: Arm; eyes?: Eyes; look?: Pt; mouth?: Mouth; brow?: number; tilt?: number; hx?: number; hy?: number; lean?: number; walk?: number; tail?: number; capR?: number; capY?: number; hat?: boolean; keys?: boolean; sq?: number};
const HEAD = 'M-118 -8C-122 -72 -70 -104 0 -104C70 -104 122 -72 118 -8C117 22 130 30 142 40C124 44 114 52 104 62C84 88 44 98 0 98C-44 98 -84 88 -104 62C-114 52 -124 44 -142 40C-130 30 -117 22 -118 -8Z';
const ear = (s: number) => `M${s * 120} -24C${s * 130} -62 ${s * 136} -100 ${s * 130} -136Q${s * 124} -148 ${s * 112} -140C${s * 84} -124 ${s * 62} -108 ${s * 42} -90Z`;
const MOON = 'M4 -14A14.5 14.5 0 1 0 14 6A12 12 0 1 1 4 -14Z';
/** قبّعة الحارس: المرساة وسط أسفل شريطها. */
const cap = (c: Ctx) => { const K = c.p.ink; return ink(K, [['M-70 -24C-76 -42 -108 -52 -108 -78C-108 -110 -52 -124 0 -124C52 -124 108 -110 108 -78C108 -52 76 -42 70 -24Z', ROSE], [rr(-76, -36, 152, 34, 9), CREAM]], 14) + P('M-94 -62C-56 -46 56 -46 94 -62', K, 5, 'opacity=".4"') + P('M-84 -90C-66 -106 -38 -112 -14 -113', WH, 7, 'opacity=".4"')
  + ink(K, [['M-82 -6C-60 -14 60 -14 82 -6C94 14 50 34 0 34C-50 34 -94 14 -82 -6Z', HAIR]], 12) + P('M-50 15Q0 26 50 15', CREAM, 5, 'opacity=".35"') + C(0, -68, 27, K) + C(0, -68, 21, GOLD) + G(0, -68, D(MOON, K), .92); };
const PAW = 'M-27 10V-26C-27 -58 -14 -66 0 -66C14 -66 27 -58 27 -26V10Z';
const paw = (k: string) => ink(k, [[PAW, CREAM]], 13) + P('M-9 -56V-42M9 -56V-42', k, 5);
/** وجه القطّ وحده بلا قبّعة: المرساة مركزه ونصف عرضه ١١٨. */
const catFace = (c: Ctx, t: number, {eyes: e0 = 'open', look = [0, 0], mouth = 'smile', brow = 0}: Cat = {}) => { const K = c.p.ink, [lx, ly] = look, eyes = blink(t, .4, e0);
  return ink(K, [[ear(-1), GOLD], [ear(1), GOLD], [HEAD, GOLD]], 15) + two((s) => D(`M${s * 112} -66C${s * 116} -88 ${s * 116} -104 ${s * 113} -120C${s * 96} -108 ${s * 84} -100 ${s * 74} -92Z`, ROSE, 'opacity=".75"')) + cut(HEAD, P('M-30 -106V-74M0 -108V-70M30 -106V-74', RUST, 13) + two((s) => P(`M${s * 128} -8Q${s * 108} -6 ${s * 98} 2M${s * 128} 18Q${s * 110} 16 ${s * 98} 20`, RUST, 11)))
    + O(-25, 44, 37, 29, CREAM) + O(25, 44, 37, 29, CREAM) + O(0, 68, 28, 20, CREAM) + two((s) => O(s * 82, 40, 20, 13, ROSE, 'opacity=".38"') + P(`M${s * 60} 38l${s * 62} -10M${s * 60} 50l${s * 64} 4`, K, 4.5)
      + (eyes === 'joy' ? P(`M${s * 48 - 25} 2Q${s * 48} -32 ${s * 48 + 25} 2`, K, 10) : eyes === 'calm' ? P(`M${s * 48 - 25} -8Q${s * 48} 18 ${s * 48 + 25} -8`, K, 10)
        : G(s * 48, -10, O(0, 0, 33, 38, K) + O(0, 0, 26, 31, WH) + (eyes === 'wide' ? O(lx * 11, ly * 12, 13, 16, HAIR) + C(lx * 11 + 5, ly * 12 - 6, 5, WH) : O(lx * 5, ly * 5 + 1, 21, 26, HAIR) + C(lx * 5 + 8, ly * 5 - 9, 8, WH) + C(lx * 5 - 7, ly * 5 + 12, 4, WH, 'opacity=".75"')) + (eyes === 'sleepy' ? D('M-28 2A28 33 0 0 1 28 2Z', GOLD) + P('M-28 2H28', K, 8) : '')))
      + (brow ? P(`M${s * 26} ${f1(-56 - brow * 8)}Q${s * 48} ${f1(-66 - brow * 8)} ${s * 70} ${f1(-54 - brow * 2)}`, RUST, 9) : ''))
    + ink(K, [['M-14 18H14Q17 21 3 34Q0 37 -3 34Q-17 21 -14 18Z', ROSE]], 7)
    + (mouth === 'none' ? '' : mouth === 'yawn' ? O(0, 66, 30, 35, K) + O(0, 84, 19, 14, ROSE) + D('M-18 44L-11 58L-5 42ZM18 44L11 58L5 42Z', WH) : mouth === 'oh' ? P('M0 36V44', K, 6) + O(0, 60, 13, 15, K) : mouth === 'grin' ? D('M-32 46Q0 58 32 46C30 88 -30 88 -32 46Z', K, `stroke="${K}" stroke-width="6" stroke-linejoin="round"`) + O(0, 74, 16, 8, ROSE) : mouth === 'flat' ? P('M0 36V46M-18 52Q0 44 18 52', K, 6) : P('M0 36V44M-28 42Q-24 60 0 46Q24 60 28 42', K, 6.5)); };
const TAIL = 'M0 0C70 14 104 -48 82 -112C70 -148 86 -180 116 -176';
const BODY = 'M-58 -236C-94 -190 -108 -120 -100 -60C-95 -22 -60 -12 0 -12C60 -12 95 -22 100 -60C108 -120 94 -190 58 -236Z', BELLY = 'M0 -214C-46 -200 -64 -140 -60 -86C-56 -40 -30 -26 0 -26C30 -26 56 -40 60 -86C64 -140 46 -200 0 -214Z';
const key = (k: string, f = GOLD) => ink(k, [[rr(-7, 14, 14, 66, 4), f], [rr(4, 56, 22, 10, 3), f], [rr(4, 38, 16, 10, 3), f]], 10) + C(0, 0, 22, k) + C(0, 0, 16, f) + C(0, 0, 7, k);
/** حلقة المفاتيح: المرساة أعلى الحلقة. */
const ringOf = (c: Ctx, sw = 0) => { const K = c.p.ink; return G(-14, 60, G(0, 18, key(K, GOLD)), .8, 22 + sw) + G(14, 60, G(0, 18, key(K, STEEL)), .8, -20 + sw * .7) + G(0, 64, G(0, 18, key(K, c.p.pop)), .8, sw) + C(0, 34, 34, 'none', `stroke="${K}" stroke-width="19"`) + C(0, 34, 34, 'none', `stroke="${STEEL}" stroke-width="8"`); };
const guard = (c: Ctx, t: number, o: Cat = {}) => { const {L = {x: -112, y: -96, q: -20, r: 190}, R: Q = {x: 112, y: -96, q: 20, r: 170}, tilt = 0, hx = 0, hy = 0, lean = 0, walk = 0, tail = 8 * sin(t, .5), capR = -7, capY = 0, hat = true, keys = true, sq = 0} = o, K = c.p.ink, w = walk * sin(t, 2.2), feet = two((s) => G(f1(s * 52 + s * w * 16), f1(-Math.max(0, s * w) * 18), ink(K, [[oval(0, -21, 46, 23), GOLD]], 14) + O(0, -17, 34, 17, CREAM) + P('M-11 -14v11M11 -14v11', K, 5)));
  const arm = (s: number, a: Arm) => cord(K, bent(s * 66, -212, a.x, a.y, a.q || 0), 42, GOLD) + (a.held ? G(a.x, a.y, a.held) : '') + M(a.x, a.y, paw(K), a.flip || 1, 1, a.r || 0);
  return `<g transform="scale(${(1 + sq * .5).toFixed(3)} ${(1 - sq).toFixed(3)})">` + M(76, -48, cord(K, TAIL, 34, GOLD) + D(TAIL, 'none', `stroke="${RUST}" stroke-width="34" stroke-dasharray="0 74 13 30 13 30 13 30 13 400"`), 1, 1, tail)
    + (L.back ? arm(-1, L) : '') + (Q.back ? arm(1, Q) : '')
    + `<g transform="rotate(${lean.toFixed(2)})">` + ink(K, [[BODY, GOLD]], 15) + cut(BODY, two((s) => P(`M${s * 112} -166Q${s * 84} -164 ${s * 72} -152M${s * 114} -128Q${s * 86} -126 ${s * 74} -114M${s * 112} -52Q${s * 88} -52 ${s * 78} -42`, RUST, 13)) + D(BELLY, CREAM) + P('M-120 -100Q0 -62 120 -100', K, 32) + P('M-120 -100Q0 -62 120 -100', BARK, 19)) + ink(K, [[rr(-21, -96, 42, 34, 7), GOLD]], 11) + R(-9, -87, 18, 16, 3, K) + feet
    + (keys ? G(-72, -86, ringOf(c, 6 * sin(t, .9)), .56) : '')
    + M(26, -206, ink(K, [[rr(-19, 0, 40, 88, 8), TEAL]], 13) + P('M-14 58H16M-14 72H16', CREAM, 6), 1, 1, -10 + 3 * sin(t, .7)) + ink(K, [['M-72 -248C-40 -216 40 -216 72 -248C84 -226 80 -206 66 -196C36 -176 -36 -176 -66 -196C-80 -206 -84 -226 -72 -248Z', TEAL]], 14) + P('M-52 -206Q0 -186 52 -206', CREAM, 6, 'opacity=".9"')
    + `<g transform="translate(${f1(hx)} ${f1(-316 + hy)}) rotate(${tilt.toFixed(2)})">` + catFace(c, t, o) + (hat ? M(0, -84 + capY, cap(c), .9, .9, capR) : '') + '</g>'
    + (L.back ? '' : arm(-1, L)) + (Q.back ? '' : arm(1, Q)) + '</g></g>'; };

/** القطّ ممدّداً على بطنه: الرأس يساراً فوق كفّيه والجسم خلفه، والمرساة على السطح تحت وسطه. wrap الذيل ملفوف قدّامه للنوم. */
const LOAF = 'M-168 -4C-186 -78 -122 -138 -34 -146C36 -152 92 -182 158 -172C232 -160 264 -98 252 -32C250 -12 240 -4 226 -4Z', CURL = 'M-160 -4C-180 -84 -118 -156 -8 -176C96 -192 196 -156 212 -72C218 -28 202 -4 176 -4Z';
const lying = (c: Ctx, t: number, o: Cat & {wrap?: boolean; puff?: number} = {}) => { const {tilt = 0, hx = 0, hy = 0, tail = 8 * sin(t, .5), capR = -7, capY = 0, wrap = false, puff = 0, keys = true} = o, K = c.p.ink, toe = (x: number, r = 0) => M(x, -4, ink(K, [[rr(-50, -40, 104, 44, 21), CREAM]], 13) + P('M-34 -28h13M-37 -14h14', K, 5), 1, 1, r), W = 'M196 -46C226 4 150 6 78 -10C30 -20 -14 -26 -56 -22', SH = wrap ? CURL : LOAF;
  return (wrap ? '' : M(222, -46, cord(K, TAIL, 34, GOLD) + D(TAIL, 'none', `stroke="${RUST}" stroke-width="34" stroke-dasharray="0 74 13 30 13 30 13 30 13 400"`), .92, .92, tail - 8))
    + M(0, 0, ink(K, [[SH, GOLD]], 15) + cut(SH, wrap ? P('M-6 -190V-136M40 -200V-142M86 -196L82 -138M134 -190L124 -134M176 -166L160 -114M216 -128L186 -92M228 -78L196 -64', RUST, 14) : P('M18 -170V-112M60 -180V-116M196 -190L186 -124M232 -168L212 -112M262 -128L230 -90', RUST, 14) + P('M116 -200Q142 -92 112 8', K, 34) + P('M116 -200Q142 -92 112 8', BARK, 20)) + (wrap ? P('M96 -30C60 -66 82 -118 140 -112', K, 7, 'opacity=".55"') : P('M150 -10C116 -52 138 -104 190 -104', K, 7, 'opacity=".6"')), 1, 1 + puff)
    + (wrap ? '' : ink(K, [[rr(150, -36, 96, 36, 17), CREAM]], 13) + P('M166 -24v12M182 -26v14', K, 5)) + (keys ? G(92, -98, ringOf(c, 5 * sin(t, .9)), .52, 8) : '') + toe(-196) + ink(K, [[`M-150 -128C-110 -84 -60 -70 -4 -78C16 -66 14 -40 -6 -30C-70 -18 -130 -38 -172 -84Z`, TEAL]], 14) + P('M-140 -92C-100 -58 -52 -46 0 -50', CREAM, 6, 'opacity=".9"') + (wrap ? cord(K, W, 32, GOLD) + D(W, 'none', `stroke="${RUST}" stroke-width="32" stroke-dasharray="0 58 14 34 14 34 14 34 14 400"`) : toe(-92))
    + `<g transform="translate(${f1(-118 + hx)} ${f1(-122 + hy)}) rotate(${tilt.toFixed(2)})">` + catFace(c, t, o) + M(0, -84 + capY, cap(c), .9, .9, capR) + '</g>'; };

/* ── أكفّ ── المرساة المعصم والأصابع لفوق، والإبهام لليسار. للكفّ الثانية تُقلب بـ M. */
type Hand = 'fist' | 'open' | 'flat' | 'none';
const FINGERS = 'M-17 -40L-28 -76M-6 -44L-10 -88M7 -44L11 -86M19 -38L31 -70M-18 -14L-46 -34', MITT = 'M-26 8V-50C-26 -84 -12 -98 2 -98C18 -98 30 -84 30 -50V8Z';
const palm = (k: string, h: Hand, f: string, line = TINT) => h === 'none' ? '' : h === 'open'
  ? P(FINGERS, k, 29) + D(rr(-27, -52, 56, 62, 24), k, `stroke="${k}" stroke-width="12"`) + P(FINGERS, f, 16) + D(rr(-27, -52, 56, 62, 24), f) + P('M-8 -14Q6 -24 20 -16', line, 4)
  : h === 'flat' ? P('M-16 -16L-42 -44', k, 31) + D(MITT, k, `stroke="${k}" stroke-width="13" stroke-linejoin="round"`) + P('M-16 -16L-42 -44', f, 18) + D(MITT, f) + P('M-7 -90V-58M9 -92V-58', line, 4)
  : D(rr(-29, -46, 58, 54, 24), k, `stroke="${k}" stroke-width="13"`) + D(rr(-29, -46, 58, 54, 24), f) + P('M-10 -44v14M5 -45v15', line, 4) + P('M-24 -16Q-6 -28 12 -18', k, 5);
type Limb = {x: number; y: number; q?: number; r?: number; hand?: Hand; flip?: number; s?: number; held?: string};
/** ذراع لابس: من الكتف (x0,y0) إلى المعصم بكُمّ لونه f، ثم المحمول، ثم الكفّ بلون skin، ثم حافّة الكُمّ. */
const limb = (k: string, x0: number, y0: number, a: Limb, w: number, f: string, skin: string, cuff = '') => { const {x, y, q = 0, r = 0, hand = 'fist', flip = 1, s = .66, held = ''} = a; return cord(k, bent(x0, y0, x, y, q), w, f, 13) + (held ? G(f1(x), f1(y), held) : '') + M(x, y, M(0, -10, palm(k, hand, skin, RUST), s * flip, s) + (cuff ? ink(k, [[rr(-w * .6, -w * .28, w * 1.2, w * .5, w * .2), cuff]], 11) : ''), 1, 1, r); };
const SHOE = 'M-24 -28H8Q14 -16 32 -12Q52 -8 52 12H-26Q-32 -8 -24 -28Z';
const shoe = (k: string, f: string) => ink(k, [[SHOE, f]], 12) + P('M-24 12H50', k, 9);

/* ── ملامح ── لما ليس إنساناً: القمر والشمس والمصباح والأنبوب. المرساة وسط الوجه، والعينان عند ±٣٦. */
type Mien = {eyes?: Eyes; look?: Pt; mouth?: Mouth; brow?: number; lash?: boolean; lid?: string; bags?: number; ph?: number; cheek?: number; mad?: number; turn?: number};
const mien = (K: string, t: number, {eyes: e0 = 'open', look = [0, 0], mouth = 'smile', brow = 0, lash = false, lid = CREAM, bags = 0, ph = 1, cheek = .4, mad = 0, turn = 0}: Mien) => { const [lx, ly] = look, eyes = blink(t, ph, e0);
  return `<g transform="translate(${f1(turn * 20)} 0)">` + two((s) => O(s * 62, 30, 18, 12, ROSE, `opacity="${cheek}"`) + P(`M${s * 14} ${f1(-42 - brow * 10 + mad * 12)}Q${s * 36} ${f1(-56 - brow * 10)} ${s * 60} ${f1(-42 - brow * 4 - mad * 8)}`, K, 9)
      + (bags ? P(`M${s * 36 - 15} 29q15 9 30 0`, K, 5, `opacity="${.45 * bags}"`) : '')
      + (eyes === 'joy' ? P(`M${s * 36 - 21} 2Q${s * 36} -26 ${s * 36 + 21} 2`, K, 9.5) : eyes === 'calm' ? P(`M${s * 36 - 21} -8Q${s * 36} 14 ${s * 36 + 21} -8`, K, 9.5) + (lash ? P(`M${s * 54} -2l${s * 11} 5M${s * 44} 5l${s * 7} 10`, K, 5.5) : '')
        : G(s * 36, -6, O(0, 0, 25, 29, K) + O(0, 0, 19, 23, WH) + (eyes === 'wide' ? C(lx * 8, ly * 10, 9.5, HAIR) + C(lx * 8 + 3, ly * 10 - 4, 3.5, WH) : O(lx * 5, ly * 6, 13, 16, HAIR) + C(lx * 5 + 5, ly * 6 - 6, 5, WH)) + (eyes === 'sleepy' ? D('M-22 1A22 26 0 0 1 22 1Z', lid) + P('M-22 1H22', K, 7) : '') + (lash ? P(eyes === 'sleepy' ? `M${s * 18} 2l${s * 14} 3M${s * 10} 4l${s * 13} 11` : `M${s * 17} -14l${s * 12} -8M${s * 9} -23l${s * 8} -11`, K, 5.5) : ''))))
    + (mouth === 'yawn' ? O(0, 56, 25, 30, K) + O(0, 72, 16, 11, ROSE) : mouth === 'oh' ? O(0, 48, 12, 14, K) : mouth === 'grin' ? D('M-30 36Q0 46 30 36C28 74 -28 74 -30 36Z', K, `stroke="${K}" stroke-width="6" stroke-linejoin="round"`) + O(0, 60, 15, 7, ROSE) : mouth === 'flat' ? P('M-18 52Q0 42 18 52', K, 8) : mouth === 'none' ? '' : P('M-24 40Q0 64 24 40', K, 8)) + '</g>'; };
/** شفايف بلون حمرة الإطار لمن هي أنثى. */
const lips = (K: string) => D('M-27 44C-17 38 -7 38 0 43C7 38 17 38 27 44C16 66 -16 66 -27 44Z', ROSE, `stroke="${K}" stroke-width="5" stroke-linejoin="round"`) + P('M-25 45Q0 55 25 45', K, 4);

/* ── القمر ── موظّف الليل. المرساة مركز رأسه ونصف قطره ١٠٠. */
const luna = (c: Ctx, t: number, o: Mien = {}) => { const K = c.p.ink, pit = (x: number, y: number, r: number) => O(x, y, r, r * .8, c.p.soft) + D(`M${x - r} ${y}A${r} ${f1(r * .8)} 0 0 1 ${x + r} ${y}A${r} ${f1(r * .56)} 0 0 0 ${x - r} ${y}Z`, TINT, 'opacity=".6"'); return C(0, 0, 107, K) + C(0, 0, 100, CREAM) + D('M14 -99A100 100 0 0 1 14 99A122 122 0 0 0 14 -99Z', c.p.soft, 'opacity=".6"')
  + pit(-50, -70, 15) + pit(76, -30, 11) + pit(-76, 44, 10) + pit(40, 80, 11) + pit(-20, -88, 6) + mien(K, t, {lid: CREAM, ...o}); };
type Body = {L?: Limb; R?: Limb; face?: Mien; tilt?: number; dy?: number; legs?: boolean; step?: number};
/** القمر كاملاً بسترة الدوام الليلي: لون قبّعة الحارس نفسه، وباج الموظّف على صدره. القدمان عند y=٣٤٦. */
const moonMan = (c: Ctx, t: number, {L = {x: -128, y: 214, q: -12, r: 186}, R: Q = {x: 128, y: 214, q: 12, r: 174, flip: -1}, face = {}, tilt = 0, dy = 0, legs = true}: Body = {}) => { const K = c.p.ink;
  return (legs ? two((s) => cord(K, `M${s * 36} 230V318`, 44, CREAM) + P(`M${s * 49} 262V312`, ROSE, 7) + M(s * 38, 334, shoe(K, BARK), s, 1)) : '')
    + ink(K, [['M-46 84C-92 88 -108 124 -110 178L-114 248Q0 266 114 248L110 178C108 124 92 88 46 84Z', ROSE]], 14) + P('M0 150V254', K, 6, 'opacity=".55"') + ink(K, [['M-40 78L0 142L40 78Z', WH]], 11) + ink(K, [['M-9 104H9L15 146L0 162L-15 146Z', TEAL], [rr(-13, 92, 26, 19, 6), TEAL]], 9) + two((s) => D(`M${s * 44} 80L${s * 2} 152L${s * 30} 158L${s * 62} 90Z`, ROSE, `stroke="${K}" stroke-width="7" stroke-linejoin="round"`))
    + C(14, 186, 8, GOLD, `stroke="${K}" stroke-width="5"`) + C(14, 222, 8, GOLD, `stroke="${K}" stroke-width="5"`) + G(-58, 178, R(-3, -30, 6, 18, 2, K) + ink(K, [[rr(-23, -18, 46, 54, 7), WH]], 9) + R(-23, -18, 46, 12, 4, TEAL) + G(0, 10, D(MOON, TEAL), .8) + P('M-11 28H11', ASH, 5), 1, -5)
    + limb(K, -92, 128, L, 44, ROSE, CREAM, GOLD) + limb(K, 92, 128, Q, 44, ROSE, CREAM, GOLD) + `<g transform="translate(0 ${f1(dy)}) rotate(${tilt.toFixed(2)})">` + luna(c, t, face) + '</g>'; };

/* ── الشمس ── موظّفة النهار، وشعاعها شعرها: يرتخي حين تتعب. المرساة مركزها ونصف قطرها ١٠٠. droop من ٠ منتصب إلى ١ ذابل. */
const sunny = (c: Ctx, t: number, {droop = 0, spin = 0, long = 158, neck = false, face = {}}: {droop?: number; spin?: number; long?: number; neck?: boolean; face?: Mien} = {}) => { const K = c.p.ink, n = 14, at = (a: number, r: number) => `${f1(r * Math.sin(a))} ${f1(-r * Math.cos(a))}`;
  const ray = (i: number) => { const a = (i + .5) / n * 6.283 - 3.1416 + spin * (1 - droop), w = .135, tired = droop * (i % 2 ? 1 : .55), L = long * (1 - .07 * tired) * (1 + .02 * sin(t, .8, i * 2)); return neck && Math.abs(a) > 2.3 ? 'M0 0' : `M${at(a - w, 121)}Q${at(a, 126)} ${at(a + w, 121)}L${at(a + .24 * tired * Math.sin(a), L)}Z`; };
  return ink(K, Array.from({length: n}, (_, i): [string, string] => [ray(i), GOLD]), 13) + C(0, 0, 107, K) + C(0, 0, 100, c.p.pop) + D('M20 -98A100 100 0 0 1 20 98A132 132 0 0 0 20 -98Z', GOLD, 'opacity=".55"') + mien(K, t, {lash: true, lid: c.p.pop, cheek: .5, ...face, mouth: face.mouth && face.mouth !== 'smile' ? face.mouth : 'none'}) + (!face.mouth || face.mouth === 'smile' ? G(f1((face.turn || 0) * 20), 0, lips(K)) : ''); };
/** شال رقبتها: عقدة ورجلان. k من ٠ مشدود إلى ١ مرتخٍ ومعوجّ. */
const foulard = (K: string, k: number) => ink(K, [[`M${f1(-60 + 4 * k)} ${f1(82 - 4 * k)}Q0 ${f1(112 + 22 * k)} ${f1(60 - 4 * k)} ${f1(82 - 4 * k)}L${f1(66 - 2 * k)} ${f1(100 + 4 * k)}Q0 ${f1(134 + 26 * k)} ${f1(-66 + 2 * k)} ${f1(100 + 4 * k)}Z`, ROSE]], 11) + M(-10 * k, 116 + 22 * k, ink(K, [[`M-4 0C-22 20 -34 40 ${f1(-32 - 6 * k)} ${f1(56 + 26 * k)}L${f1(-8 - 6 * k)} ${f1(62 + 30 * k)}Q-4 34 4 8Z`, ROSE], [`M4 0C16 20 26 36 ${f1(26 + 4 * k)} ${f1(48 + 10 * k)}L${f1(4 + 4 * k)} ${f1(56 + 10 * k)}Q4 32 -4 8Z`, ROSE], [rr(-15, -13, 30, 26, 10), ROSE]], 11) + P(`M${f1(-34 - 5 * k)} ${f1(42 + 24 * k)}l24 6M${f1(6 + 4 * k)} ${f1(44 + 9 * k)}l22 -7`, CREAM, 5), 1, 1, 12 * k);
type Lady = Body & {droop?: number; long?: number; spin?: number; loose?: number; feet?: string; bag?: boolean};
/** الشمس كاملة بثوب الدوام الفيروزي وياقته. القدمان عند y=٣٤٦. */
const sunLady = (c: Ctx, t: number, {L = {x: -122, y: 222, q: -12, r: 186}, R: Q = {x: 122, y: 222, q: 12, r: 174, flip: -1}, face = {}, tilt = 0, dy = 0, legs = true, droop = 0, long = 158, spin = 0, loose = 0, step = 0, bag = false}: Lady = {}) => { const K = c.p.ink;
  return (legs ? two((s) => cord(K, `M${s * 34} 280L${f1(s * 38 + step * s * 8)} 322`, 26, GOLD) + M(s * 40 + step * s * 8, 334, ink(K, [['M-30 -20C-12 -36 28 -30 48 -4V12H-34Z', CREAM]], 11) + C(24, -20, 11, ROSE, `stroke="${K}" stroke-width="6"`), s, 1)) : '')
    + ink(K, [['M-44 84C-88 88 -102 122 -102 170L-134 296Q0 322 134 296L102 170C102 122 88 88 44 84Z', TEAL]], 14) + P('M-46 214L-62 296M0 220V306M46 214L62 296', K, 6, 'opacity=".4"') + P('M-103 186Q0 206 103 186', K, 6, 'opacity=".55"')
        + ink(K, [['M0 98C-10 132 -52 134 -66 106C-60 90 -42 82 -30 80Z', CREAM], ['M0 98C10 132 52 134 66 106C60 90 42 82 30 80Z', CREAM]], 11) + (bag ? P('M58 92Q92 130 84 206', K, 18) + P('M58 92Q92 130 84 206', RUST, 7) + G(84, 206, bagOf(K, WOOD), .62, -3) : '') + foulard(K, loose)
    + (Q.y < 130 || Q.y > 8e3 ? '' : limb(K, 88, 126, Q, 38, TEAL, c.p.pop, CREAM)) + `<g transform="translate(0 ${f1(dy)}) rotate(${tilt.toFixed(2)})">` + sunny(c, t, {droop, long, spin, face, neck: true}) + '</g>' + (Q.y < 130 ? limb(K, 88, 126, Q, 38, TEAL, c.p.pop, CREAM) : '') + (L.y > 9e3 ? '' : limb(K, -88, 126, L, 38, TEAL, c.p.pop, CREAM)); };
const bagOf = (K: string, f: string) => P('M-34 4C-34 -70 34 -70 34 4', K, 22) + P('M-34 4C-34 -70 34 -70 34 4', RUST, 9) + ink(K, [['M-62 0H62L72 92Q72 104 60 104H-60Q-72 104 -72 92Z', f]], 14) + ink(K, [['M-62 0H62L50 46Q0 66 -50 46Z', f]], 9) + C(0, 48, 11, GOLD, `stroke="${K}" stroke-width="6"`);
/** سفرطاس: ثلاث طبقات وعلاقة، عشاء الدوام الليلي. المرساة مسكته. */
const tiffin = (K: string) => P('M-48 118V24Q-48 0 -24 0H24Q48 0 48 24V118', K, 22) + P('M-48 118V24Q-48 0 -24 0H24Q48 0 48 24V118', LEAD, 9) + ink(K, [[rr(-40, 28, 80, 28, 13), TEAL], [rr(-44, 52, 88, 34, 8), ASH], [rr(-44, 86, 88, 34, 8), ASH], [rr(-44, 120, 88, 34, 8), ASH]], 12) + P('M-44 86H44M-44 120H44', K, 6) + P('M-28 62V76M-28 96V110M-28 130V144', WH, 7) + C(0, 26, 8, GOLD, `stroke="${K}" stroke-width="5"`);

/* ── ساعة الدوام ── خشب بلوط وقرصها نصفه ليل ونصفه نهار. المرساة على الأرض تحت وسطها، وارتفاعها ٧٧٠. hand زاوية العقرب، وring من ٠ ساكتة إلى ١ لحظة الختم، وslot الكرت النازل فيها. */
const timeclock = (c: Ctx, hand: number, ring: number, slot: string) => { const K = c.p.ink, half = 'M0 -96A96 96 0 0 0 0 96Z';
  return ink(K, [[rr(-128, -330, 256, 322, 8), WOOD], [rr(-150, -40, 300, 40, 9), BARK], [rr(-158, -760, 316, 450, 30), WOOD], ['M-120 -760C-100 -794 -44 -788 -34 -806C-20 -826 20 -826 34 -806C44 -788 100 -794 120 -760Z', BARK]], 15)
    + P('M-134 -734V-340M134 -734V-340', BARK, 8, 'opacity=".55"') + C(0, -792, 11, GOLD, `stroke="${K}" stroke-width="6"`)
    + C(0, -638, 112, K) + C(0, -638, 104, GOLD) + C(0, -638, 91, K) + G(0, -638, C(0, 0, 96, c.p.light) + D(half, NIGHT) + star(-62, -34, 11) + star(-34, -66, 8) + star(-70, 22, 7) + G(-50, 20, D(MOON, CREAM), 1.7, -8)
      + G(52, 14, many(8, (i) => G(0, 0, R(-3.5, -34, 7, 13, 3.5, RUST), 1, i * 45)) + C(0, 0, 17, GOLD, `stroke="${RUST}" stroke-width="5"`)) + many(12, (i) => G(0, 0, R(-4, -90, 8, i % 3 ? 12 : 20, 4, i > 6 ? CREAM : K), 1, i * 30)) + G(0, 0, ink(ROSE, [['M-6 14L0 -70L6 14Z', ROSE]], 7), 1, hand) + C(0, 0, 13, ROSE) + C(0, 0, 5, CREAM), .9)
    + R(-104, -428, 208, 34, 10, HAIR) + slot + ink(K, [[rr(-118, -406, 236, 72, 14), BARK]], 11) + P('M-92 -388H60', WOOD, 7, 'opacity=".6"') + C(86, -372, 14, K) + C(86, -372, 9, ring > .05 ? c.p.pop : RUST)
    // رفّ الكروت: لكل موظّف كرته، والكلام خطوط
    + ink(K, [[rr(-100, -302, 200, 242, 9), HAIR]], 9) + many(6, (i) => { const x = i % 2 ? 6 : -86, y = -292 + Math.floor(i / 2) * 78, up = [0, 8, 4, 12, 2, 7][i]; return R(x + 7, y + 10 - up, 66, 58, 5, [CREAM, c.p.soft, c.p.soft, CREAM, CREAM, c.p.soft][i]) + R(x + 16, y + 20 - up, 38, 6, 3, [ROSE, TEAL, TEAL, ROSE, TEAL, ROSE][i]) + D(`M${x} ${y + 36}H${x + 80}V${y + 70}H${x}Z`, BARK) + P(`M${x} ${y + 36}H${x + 80}`, WOOD, 6); }); };
/** كرت الدوام: عليه هلال للقمر، أو شمس صغيرة للشمس. */
const card = (K: string, moon = true) => ink(K, [[rr(-40, -70, 80, 140, 8), WH]], 12) + R(-40, -58, 80, 18, 0, moon ? TEAL : ROSE) + (moon ? G(-1, -12, D(MOON, TEAL), 1.5) : C(0, -8, 15, GOLD) + many(8, (i) => G(0, -8, R(-2.5, -29, 5, 9, 2.5, GOLD), 1, i * 45))) + P('M-24 34H24M-24 52H10', ASH, 8);
/** بيوت بغدادية واطية بشناشيل: ظلال وبعض شبابيكها مضوية. lit كم شباكاً يبقى مضوياً. */
const HOMES: [number, number, number, number][] = [[-20, 190, 210, 0], [190, 150, 150, 1], [330, 170, 240, 0], [500, 130, 170, 1], [620, 180, 230, 0], [790, 150, 160, 1], [930, 200, 220, 0]];
const homes = (y: number, f: string, lit: (i: number) => number, k = 1, dark = NIGHT) => HOMES.map(([x, w, h, z], i) => { const H = h * k; return R(x, f1(y - H), w, f1(H + 10), 0, f) + R(x - 8, f1(y - H - 12), w + 16, 14, 3, f) + (z ? D(`M${x + 22} ${f1(y - H + 34)}h${w - 44}v56l-14 16h${72 - w}l-14 -16Z`, dark, 'opacity=".45"') : '') + two((s) => R(x + w / 2 + s * w * .24 - 15, f1(y - H + (z ? 42 : 38)), 30, 40, 4, lit(i * 2 + (s > 0 ? 1 : 0)) > 0 ? GOLD : dark, `opacity="${lit(i * 2 + (s > 0 ? 1 : 0)) > 0 ? .95 : .5}"`)); }).join('');

/* ── مصباح الليل ── ممثّل الريتينول في الدوام: أبيض وعليه خطّ العبوة الأحمر. المرساة أسفل قاعدته، وارتفاعه ٢٩٠. on من ٠ مطفي إلى ١. */
const lampy = (c: Ctx, t: number, {on: lit = 1, face = {}, legs = false, arms = '', tilt = 0, pull = 0}: {on?: number; face?: Mien; legs?: boolean; arms?: string; tilt?: number; pull?: number} = {}) => { const K = c.p.ink, SH = 'M-60 -288H60L108 -112Q0 -92 -108 -112Z';
  return (legs ? two((q) => cord(K, `M${q * 26} -12Q${q * 34} 40 ${q * 30} 82`, 18, GOLD) + M(q * 32, 94, shoe(K, TEAL), q * .8, .8)) : '') + ink(K, [['M-66 0Q-66 -36 -20 -42H20Q66 -36 66 0Z', TEAL], [rr(-11, -124, 22, 90, 8), GOLD], [oval(0, -74, 20, 15), GOLD]], 13) + P('M-48 -12H48', CREAM, 6, 'opacity=".7"')
    + `<g transform="rotate(${tilt.toFixed(2)})">` + (lit > .02 ? C(0, -196, 168, c.p.pop, `opacity="${(.16 * lit).toFixed(2)}"`) + C(0, -196, 210, c.p.pop, `opacity="${(.1 * lit).toFixed(2)}"`) : '') + P(`M62 -116V${f1(-62 + 18 * pull)}`, K, 11) + P(`M62 -116V${f1(-62 + 18 * pull)}`, GOLD, 4) + C(62, -54 + 18 * pull, 11, GOLD, `stroke="${K}" stroke-width="6"`)
    + ink(K, [[SH, WH]], 15) + cut(SH, R(-120, -300, 240, 220, 0, c.p.pop, `opacity="${(.12 + .34 * lit).toFixed(2)}"`) + D('M36 -300H70L120 -90H66Z', c.p.soft, 'opacity=".4"') + P('M-72 -274H72', RED, 9) + P('M-116 -136Q0 -114 116 -136', RED, 17)) + G(0, -196, mien(K, t, {lid: CREAM, ph: 1.1, ...face}), .95) + '</g>' + arms; };
/** سمكة ذهب في حوضها. المرساة أسفل الحوض، ونصف قطره ٨٠. side وجهها، وslosh ميل الماء. */
const bowl = (c: Ctx, t: number, side: number, wide: number, slosh: number) => { const K = c.p.ink, a = 6 * slosh, W1 = `M-90 ${f1(-104 - a)}Q0 ${f1(-104 + a * .4)} 90 ${f1(-104 + a)}V10H-90Z`;
  return C(0, -80, 84, K) + C(0, -80, 77, WH) + cut(oval(0, -80, 77), D(W1, TEAL, 'opacity=".34"') + P('M-40 10Q-52 -14 -38 -34M-40 10Q-26 -10 -30 -26', TEAL, 9) + O(20, -4, 70, 14, GOLD, 'opacity=".55"')
      + M(6 + 5 * sin(t, .7), -66 + 4 * sin(t, 1.1), ink(K, [['M30 0C52 -26 66 -26 64 -4C66 20 52 22 30 0Z', PEEL], [oval(0, 0, 40, 28), PEEL], ['M-6 -24C4 -44 26 -40 26 -20Z', PEEL]], 9) + P('M18 -14Q26 0 18 14', K, 4, 'opacity=".5"') + C(-16, -6, 13 + 3 * wide, WH, `stroke="${K}" stroke-width="5"`) + C(-19, -5, 6, HAIR) + (wide > .5 ? O(-37, 10, 5, 6, K) : P('M-36 10q6 5 11 1', K, 4)), side, 1)
      + [0, .5].map((f) => { const k = (t * .7 + f) % 1; return C(-34 * side + 6 * Math.sin(k * 9), -72 - 34 * k, 5 * (1 - k * .4), WH, `opacity="${(1 - k).toFixed(2)}"`); }).join('')) + O(0, -150, 50, 9, 'none', `stroke="${K}" stroke-width="8"`) + P('M-56 -106Q-60 -76 -44 -50', WH, 9, 'opacity=".85"'); };
/** ذراعان مكتوفتان على الصدر: كُمّان متقاطعان والكفّ البرّانية تمسك العضد. */
const crossed = (K: string, f: string, skin: string, w = 38, y = 0) => cord(K, `M88 ${126 + y}L104 ${178 + y}L-20 ${184 + y}`, w, f) + cord(K, `M-88 ${126 + y}L-104 ${186 + y}L30 ${166 + y}`, w, f) + M(58, 160 + y, palm(K, 'fist', skin, RUST), .62, .62, 78);
/** كنبة الدوام: من x0 إلى x1، وسطح مقعدها عند y. الوسط طيّات تتباعد كلما انمطّت. */
const couch = (c: Ctx, x0: number, x1: number, y: number, f: string) => { const K = c.p.ink, w = x1 - x0, n = 7, back = rr(x0 + 26, y - 196, w - 52, 236, 46), seat = rr(x0 + 44, y - 26, w - 88, 122, 26);
  return two((s) => ink(K, [[`M${(x0 + x1) / 2 + s * (w / 2 - 74) - 13} ${y + 90}h26l-5 ${1400 - y - 92}h-16Z`, GOLD]], 11)) + ink(K, [[back, f]], 15) + cut(back, many(n - 1, (i) => { const x = lerp(x0 + 26, x1 - 26, (i + 1) / n); return P(`M${f1(x)} ${y - 196}Q${f1(x + 7 * Math.sign(i - 2.5))} ${y - 90} ${f1(x)} ${y - 8}`, K, 7, 'opacity=".4"'); }) + many(n, (i) => C(lerp(x0 + 26, x1 - 26, (i + .5) / n), y - 106, 9, K, 'opacity=".55"') + C(lerp(x0 + 26, x1 - 26, (i + .5) / n), y - 108, 6, c.p.pop)) + P(`M${x0 + 70} ${y - 176}H${x1 - 70}`, WH, 9, 'opacity=".28"'))
    + ink(K, [[seat, f]], 15) + cut(seat, R(x0, y + 44, w, 60, 0, K, 'opacity=".16"') + P(`M${x0 + 60} ${y - 6}H${x1 - 60}`, WH, 9, 'opacity=".28"')) + two((s) => { const x = s < 0 ? x0 : x1 - 78; return ink(K, [[rr(x, y - 100, 78, 204, 36), f]], 15) + C(x + 39, y - 58, 19, 'none', `stroke="${K}" stroke-width="7" opacity=".5"`) + P(`M${x + 18} ${y - 2}V${y + 74}`, WH, 8, 'opacity=".25"'); }); };

/* ── الدرب ── حصى الدرب هو الاستعارة: فجواته تضيق وسطحه يستوي ولونه يتساوى، بلا تبييض. */
/** فانوس: المرساة مسكته، وطوله ١٣٠. */
const lantern = (c: Ctx, k = 1) => { const K = c.p.ink; return C(0, 78, 128, c.p.pop, `opacity="${(.15 * k).toFixed(2)}"`) + C(0, 78, 84, c.p.pop, `opacity="${(.22 * k).toFixed(2)}"`) + P('M-26 36C-30 -10 30 -10 26 36', K, 17) + P('M-26 36C-30 -10 30 -10 26 36', STEEL, 6) + ink(K, [['M-34 46L-20 26H20L34 46Z', TEAL], ['M-32 46H32L36 110H-36Z', c.p.pop], [rr(-42, 108, 84, 20, 7), TEAL]], 12) + P('M-12 50L-14 104M12 50L14 104', K, 5) + D('M0 62C14 78 13 98 0 98C-13 98 -14 78 0 62Z', WH); };
/** مطرقة رأسها ملفوف بقماش كي لا يُسمع لها صوت: المرساة المقبض، والرأس لفوق. */
const hush = (K: string) => ink(K, [[rr(-9, -112, 18, 150, 7), WOOD]], 11) + ink(K, [['M-50 -150C-62 -146 -62 -104 -50 -100C-30 -90 30 -90 50 -100C62 -104 62 -146 50 -150C30 -160 -30 -160 -50 -150Z', CREAM]], 13) + P('M-22 -154Q-14 -124 -22 -95M18 -155Q26 -124 18 -94', ROSE, 8) + ink(K, [['M20 -128L42 -142L40 -114Z', ROSE], ['M20 -128L0 -142L2 -114Z', ROSE]], 7);
/** ديك نايم على حافّة الشناشيل: لو صحى صار صبح. المرساة تحت رجليه، ووجهه لليسار، وطوله ١٩٠. */
const cock = (c: Ctx, t: number, peek: number, bub: number) => { const K = c.p.ink, br = 2.5 * sin(t, .45);
  return ink(K, [['M52 -84C96 -96 118 -150 98 -186C140 -160 150 -104 116 -66Z', TEAL], ['M50 -70C104 -70 146 -104 146 -140C172 -104 150 -48 96 -34Z', ROSE], ['M50 -52C100 -40 150 -56 166 -84C172 -44 134 -10 84 -14Z', GOLD]], 13)
    + P('M-6 -14V0M22 -14V0', K, 14) + `<g transform="translate(0 ${f1(-br)})">` + ink(K, [['M-62 -118C-74 -60 -60 -12 0 -10C54 -8 90 -36 84 -78C60 -66 30 -76 14 -112Z', CREAM]], 14) + P('M-4 -62C16 -36 48 -38 62 -56M4 -44C18 -30 34 -30 46 -38', K, 6, 'opacity=".55"')
    + `<g transform="translate(-28 ${f1(-126 + br * .6)}) rotate(${f1(-16 + 12 * peek)})">` + ink(K, [['M-24 -30C-46 -56 -22 -76 -10 -58C-14 -92 22 -94 20 -60C38 -80 58 -56 36 -26Z', ROSE], ['M-30 14C-42 34 -28 50 -16 42C-8 34 -10 20 -14 12Z', ROSE], [oval(0, 0, 40, 38), CREAM], ['M-34 -8L-68 8L-32 18Z', GOLD]], 12) + (peek > .5 ? C(-10, -4, 12, WH, `stroke="${K}" stroke-width="5"`) + C(-13, -1, 5, HAIR) : P('M-22 -4Q-10 8 2 -4', K, 7)) + O(6, 14, 9, 6, ROSE, 'opacity=".4"') + '</g></g>'
    + (bub > .05 ? C(-112 - 22 * bub, -120 - 8 * bub, 34 * bub, ASH, `fill-opacity=".35" stroke="${ASH}" stroke-width="6"`) + C(-122 - 26 * bub, -132 - 14 * bub, 7 * bub, WH) : ''); };
/** بيت من طابوق ليلي. */
const brickwall = (x: number, y: number, w: number, h: number, f: string, l: string) => R(x, y, w, h, 0, f) + cut(box4(x, y, w, h), many(Math.ceil(h / 74), (r) => many(Math.ceil(w / 128), (i) => (i * 5 + r * 3) % 4 === 1 ? R(x + 18 + i * 128 + (r % 2) * 58, y + 20 + r * 74, 74, 26, 5, l, 'opacity=".55"') : '')));
/** شناشيل: صندوق خشب مشبّك طالع من الجدار. المرساة وسط حافته العليا. */
const shanshul = (c: Ctx, w: number, h: number, glow: number) => { const K = c.p.ink, n = 3, cw = (w - 40) / n;
  return ink(K, [[`M${-w / 2 + 16} ${h - 4}L${-w / 2 + 52} ${h + 46}H${w / 2 - 52}L${w / 2 - 16} ${h - 4}Z`, BARK], [rr(-w / 2, 0, w, h, 6), BARK], [rr(-w / 2 - 20, -20, w + 40, 34, 8), WOOD], [rr(-w / 2 - 12, h - 16, w + 24, 26, 7), WOOD]], 13)
    + many(n, (i) => { const x = -w / 2 + 20 + i * cw + 8, W = cw - 16, H = h - 62, q = box4(x, 28, W, H); return R(x, 28, W, H, 5, glow > 0 && i === 1 ? GOLD : HAIR) + cut(q, many(9, (j) => P(`M${f1(x - H + j * 34)} ${28 + H}L${f1(x + j * 34)} 28M${f1(x - H + j * 34)} 28L${f1(x + j * 34)} ${28 + H}`, WOOD, 5.5))) + D(q, 'none', `stroke="${K}" stroke-width="7"`); }); };
/** حصاة الدرب: x مركزها، w عرضها، y أعلاها، dome تكوّرها، r ميلها. */
const cobble = (K: string, x: number, w: number, y: number, h: number, dome: number, r: number, f: string, lite: string) => { const q = 22; return M(x, y + h, ink(K, [[`M${f1(-w / 2)} 0V${f1(-h + q + dome * .5)}Q${f1(-w / 2)} ${f1(-h + dome * .4)} ${f1(-w / 2 + q)} ${f1(-h + dome * .2)}Q0 ${f1(-h - dome)} ${f1(w / 2 - q)} ${f1(-h + dome * .2)}Q${f1(w / 2)} ${f1(-h + dome * .4)} ${f1(w / 2)} ${f1(-h + q + dome * .5)}V0Z`, f]], 9) + P(`M${f1(-w / 2 + q)} ${f1(-h + 15 + dome * .2)}Q0 ${f1(-h + 13 - dome)} ${f1(w / 2 - q - 6)} ${f1(-h + 15 + dome * .2)}`, lite, 9), 1, 1, r); };

/* ── هي ── وجه صاحبة الخزانة نفسه من الفيلم الأول، وعليه حجاب كريمي ببتلات. المرساة مركز الوجه ونصف عرضه ٩٤، والحبر أنحف لأنها تُرسم كبيرة. */
const SHEFACE = 'M-94 -30V28C-94 82 -52 124 0 124C52 124 94 82 94 28V-30C94 -90 58 -118 0 -118C-58 -118 -94 -90 -94 -30Z', OPEN = 'M0 -99C55 -99 85 -70 87 -24V26C87 75 49 114 0 114C-49 114 -87 75 -87 26V-24C-85 -70 -55 -99 0 -99Z', VEIL = 'M-116 30C-134 -84 -88 -154 -4 -156C88 -156 134 -88 118 30C116 82 108 118 90 146H-90C-108 118 -114 82 -116 30Z', DRAPE = 'M-101 44C-84 104 -42 138 4 136C56 134 92 98 109 36C146 82 154 140 120 170C76 204 -66 208 -118 168C-150 138 -138 88 -101 44Z';
const petals = (L: [number, number, number][], s = 1) => L.map(([x, y, r]) => G(x, y, many(5, (i) => C(f1(6.8 * Math.sin(i * 1.2566)), f1(-6.8 * Math.cos(i * 1.2566)), 5.4, mix(ROSE, CREAM, .3))) + C(0, 0, 4, GOLD), s, r)).join('');
type Her = {open?: number; look?: Pt; mouth?: 'smile' | 'oh' | 'grin'; brow?: number; on?: string; tilt?: number; dx?: number};
const her = (c: Ctx, t: number, {open = 0, look = [0, 0], mouth = 'smile', brow = 0, on = '', tilt = 0, dx = 0}: Her = {}) => { const K = c.p.ink, [lx, ly] = look, wake = open > .5 && blink(t, 1, 'open') === 'open';
  return ink(K, [[`M-60 170C-150 176 -210 214 -218 330V420H218V330C210 214 150 176 60 170Z`, ROSE]], 7.5) + P('M-60 232C-40 270 -14 300 0 330C14 300 40 270 60 232', CREAM, 9)
    + `<g transform="translate(${f1(dx)} 0) rotate(${tilt.toFixed(2)} 0 90)">` + ink(K, [[VEIL, CREAM]], 7.5) + D(SHEFACE, SKIN) + cut(OPEN, D('M0 -120C60 -120 94 -80 94 -24V26C94 82 52 124 0 124L0 112C46 112 80 74 80 28V-20C78 -64 50 -90 0 -90C-50 -90 -78 -64 -80 -20V28C-80 74 -46 112 0 112V124C-52 124 -94 82 -94 26V-24C-94 -80 -60 -120 0 -120Z', TINT, 'opacity=".4"') + P('M-84 -46C-70 -84 -38 -97 0 -97C38 -97 70 -84 84 -46', TEAL, 15))
      + two((s) => O(s * 62, 46, 20, 12, ROSE, 'opacity=".34"') + P(`M${s * 20} ${f1(-36 - brow * 8)}Q${s * 41} ${f1(-51 - brow * 11)} ${s * 66} ${f1(-34 - brow * 4)}`, HAIR, 6.4)
        + (wake ? G(s * 41, 4, O(0, 0, 21, 21, K) + O(0, .5, 17.5, 17.5, WH) + O(lx * 5, ly * 4 + 1, 11.5, 14, HAIR) + C(lx * 5 + 4, ly * 4 - 5, 4.4, WH) + P('M-21 -5Q0 -26 21 -5', HAIR, 5.5) + P(`M${s * 20} -7l${s * 9} -6M${s * 13} -15l${s * 7} -8`, HAIR, 3.8))
          : P(`M${s * 41 - 24} 0Q${s * 41} 23 ${s * 41 + 24} 0`, HAIR, 6.2) + P(`M${s * 62} 4l${s * 10} 6M${s * 52} 11l${s * 7} 9M${s * 40} 14l${s * 2} 9`, HAIR, 3.6)))
      + P('M-4 24Q-12 42 6 43', TINT, 5) + (mouth === 'oh' ? O(0, 76, 12, 14, K) + O(0, 82, 7, 6, ROSE) : D('M-35 65C-22 58 -10 58 0 63C10 58 22 58 35 65C21 92 -21 92 -35 65Z', ROSE) + P(mouth === 'grin' ? 'M-39 61Q0 86 39 61' : 'M-38 63Q0 79 38 63', K, 3.6) + P('M-12 82Q0 86 12 82', WH, 3.4, 'opacity=".45"')) + on
      + D(VEIL + OPEN, CREAM, 'fill-rule="evenodd"') + P(OPEN, K, 5.4) + P('M-100 10C-108 -74 -70 -122 -10 -132M106 -20C102 -84 70 -120 28 -132M-96 60C-90 84 -80 104 -66 118', K, 3, 'opacity=".34"') + petals([[-106, -30, 14], [-86, -94, 38], [-36, -130, 66], [26, -132, 100], [82, -100, 138], [107, -38, 166], [-103, 46, -8], [104, 44, 188]], .92) + '</g>' + ink(K, [[DRAPE, CREAM]], 7.5) + petals([[-112, 132, 30], [-66, 176, 70], [2, 186, 95], [66, 174, 118], [118, 120, 150]]) + P('M-96 92C-66 150 40 172 116 84M-112 128C-60 182 44 192 130 118', K, 3, 'opacity=".42"') + C(92, 88, 9.5, K) + C(92, 88, 6.4, GOLD); };
/** لافتة بعصا كلافتات عبور الأطفال: المرساة قبضة اليد، وقرصها فوقها. */
const lolly = (K: string, r: number, len: number, face: string) => ink(K, [[rr(-8, -len - r, 16, len + r + 44, 7), WOOD]], 12) + G(0, -len - r, C(0, 0, r + 8, K) + C(0, 0, r, WH) + face);
/** «مو هنا»: رسمة داخل حلقة حمراء عليها شطب. */
const barred = (r: number, pic: string) => { const q = f1(r * .56), d = `M${-q} ${-q}L${q} ${q}`; return pic + C(0, 0, r - 9, 'none', `stroke="${RED}" stroke-width="15"`) + P(d, WH, 21) + P(d, RED, 12); };
const eyeSign = (K: string) => D('M-62 6Q0 -52 62 6Q0 56 -62 6Z', WH, `stroke="${K}" stroke-width="8" stroke-linejoin="round"`) + C(0, 3, 25, BARK) + C(0, 3, 13, HAIR) + C(8, -5, 6, WH) + P('M-46 -15l-10 -13M-22 -31l-5 -16M22 -31l5 -16M46 -15l10 -13', K, 8);
const lipSign = (K: string) => D('M-62 0C-42 -22 -20 -38 0 -24C20 -38 42 -22 62 0C40 40 -40 40 -62 0Z', ROSE, `stroke="${K}" stroke-width="8" stroke-linejoin="round"`) + P('M-52 0Q-22 -6 0 2Q22 -6 52 0', K, 6) + P('M-18 22Q0 27 18 22', WH, 6, 'opacity=".55"');
/** حبّة كريم لها طرف ملفوف، لا بيضة. المرساة وسطها. */
const dollop = (K: string) => ink(K, [['M-29 9C-34 -7 -19 -15 -10 -17C-13 -27 1 -33 7 -43C11 -32 17 -24 12 -16C26 -13 34 -4 29 9C24 21 -24 21 -29 9Z', WH]], 9) + P('M-15 1Q3 8 17 -4', ASH, 5);
/** لوح تنبيه واقف على رجلين: المرساة على الأرض تحت وسطه. n وa وz ظهور الأسطر الثلاثة على كلماتها، فيُقرأ وحده كاملاً. */
const notice = (c: Ctx, n: number, a: number, z: number) => { const K = c.p.ink, w = 390, line = (y: number, s: string, q: number, f: string, k: number) => k > 0 ? G(0, y, T(0, 0, s, q, f, 'middle', 800), lerp(1.45, 1, cl(k)), 0, cl(k * 3)) : '';
  return two((s) => ink(K, [[rr(s * 128 - 13, -560, 26, 562, 6), WOOD]], 13)) + ink(K, [[rr(-w / 2, -578, w, 430, 22), CREAM]], 15) + ink(K, [[`M${-w / 2 + 22} -578H${w / 2 - 22}Q${w / 2} -578 ${w / 2} -556V-528H${-w / 2}V-556Q${-w / 2} -578 ${-w / 2 + 22} -578Z`, RED]], 11) + two((s) => C(s * (w / 2 - 30), -553, 7, CREAM))
    + line(-428, 'ما يصلح', 92, RED, n) + line(-306, 'للحامل', 116, K, a) + line(-186, 'والمرضع', 102, K, z); };

/* ── واقي الشمس ── أنبوب فيروزي بلا كلمة عليه، واقف على غطائه، بقبّعة خوص. المرساة على الأرض، وطوله ٥٨٦. shades من ٠ على القبّعة إلى ١ على العيون. */
const TUBE = 'M-80 -82C-92 -160 -106 -260 -108 -446H108C106 -260 92 -160 80 -82Z';
const tube = (c: Ctx, t: number, {L = {x: -150, y: -160, q: -16, r: 190}, R: Q = {x: 150, y: -160, q: 16, r: 170, flip: -1}, face = {}, tilt = 0, shades = 0, back = ''}: {L?: Limb; R?: Limb; face?: Mien; tilt?: number; shades?: number; back?: string} = {}) => { const K = c.p.ink, gy = lerp(-532, -330, shades), glass = two((q) => D(`M${q * 7} -20H${q * 68}Q${q * 74} 22 ${q * 44} 26Q${q * 12} 28 ${q * 7} -20Z`, HAIR, `stroke="${K}" stroke-width="9" stroke-linejoin="round"`) + P(`M${q * 26} -8l${q * 14} 14`, WH, 6, 'opacity=".6"')) + P('M-9 -16H9', K, 10);
  return `<g transform="rotate(${tilt.toFixed(2)})">` + back + limb(K, 92, -268, Q, 32, TEAL, WH) + ink(K, [[TUBE, TEAL], [rr(-86, -92, 172, 92, 18), CREAM]], 15) + many(6, (i) => P(`M${-55 + i * 22} -70V-22`, K, 5, 'opacity=".28"')) + cut(TUBE, P('M-120 -112H120', ROSE, 13) + P('M-84 -420C-86 -350 -80 -240 -72 -150', WH, 13, 'opacity=".42"')) + ink(K, [[rr(-80, -410, 160, 178, 44), CREAM]], 10)
    + many(8, (i) => G(0, -170, R(-4, -40, 8, 15, 4, c.p.pop), 1, i * 45)) + C(0, -170, 18, c.p.pop)
    + G(0, -326, mien(K, t, {lid: CREAM, ph: .7, ...face}), .98)
    + ink(K, [['M-88 -470C-94 -556 -58 -588 0 -588C58 -588 94 -556 88 -470Z', TAPE], [oval(0, -462, 172, 32), TAPE]], 15) + P('M-150 -462Q0 -436 150 -462M-128 -474Q-100 -480 -92 -480M92 -480Q104 -480 128 -474', BARK, 5, 'opacity=".55"') + P('M-60 -566Q0 -546 60 -566M-78 -540Q0 -518 78 -540', BARK, 5, 'opacity=".55"') + D('M-90 -512Q0 -486 90 -512L91 -474Q0 -446 -91 -474Z', ROSE, `stroke="${K}" stroke-width="8" stroke-linejoin="round"`)
    + G(0, gy, glass, lerp(.86, 1, shades)) + limb(K, -92, -268, L, 32, TEAL, WH) + '</g>'; };
/** شمسية تنفتح: المرساة أسفل قماشها عند العصا، ونصف عرضها ١٩٠. */
const brolly = (K: string, k: number) => M(0, 0, ink(K, [['M-190 0C-180 -106 -90 -150 0 -150C90 -150 180 -106 190 0C160 -24 122 -24 95 0C68 -24 28 -24 0 0C-28 -24 -68 -24 -95 0C-122 -24 -160 -24 -190 0Z', ROSE]], 14) + D('M-95 0C-92 -90 -46 -140 0 -150C46 -140 92 -90 95 0C68 -24 28 -24 0 0C-28 -24 -68 -24 -95 0Z', CREAM) + P('M-95 0C-92 -90 -46 -140 0 -150C46 -140 92 -90 95 0M0 0V-150', K, 6), lerp(.13, 1, k), lerp(1.2, 1, k)) + ink(K, [[rr(-7, -174, 14, 28, 6), GOLD]], 9);
/** سجلّ الدوام مفتوحاً: المرساة وسط أسفله. يمينه ختم الشمس حين يُضرب. */
const ledger = (K: string, ink1: number) => ink(K, [['M0 8L-172 -8L-156 -136L0 -116L156 -136L172 -8Z', BARK]], 13) + ink(K, [['M0 -4C-40 -26 -110 -24 -158 -20L-146 -132C-100 -136 -40 -134 0 -114Z', WH], ['M0 -4C40 -26 110 -24 158 -20L146 -132C100 -136 40 -134 0 -114Z', WH]], 8) + P('M-128 -108L-30 -98M-130 -46L-24 -34M28 -98L128 -108', ASH, 7) + P('M0 -110V-8', K, 5) + G(-78, -74, D(MOON, TEAL), 1.35, -8)
  + (ink1 > 0 ? G(94, -72, many(8, (i) => G(0, 0, R(-3.5, -31, 7, 12, 3.5, ROSE), 1, i * 45)) + C(0, 0, 14, ROSE), 1.12, -7) : '');
/** ختم خشبي: المرساة مقبضه، ووجهه لتحت. */
const stamp = (K: string) => ink(K, [[rr(-10, -10, 20, 54, 8), WOOD], [oval(0, -14, 21, 19), WOOD], ['M-34 66C-34 44 -14 40 -10 34H10C14 40 34 44 34 66Z', WOOD], [rr(-38, 62, 76, 18, 5), ROSE]], 11);

export const NIGHTSHIFT: Record<string, Sc> = {
  /* ٠ · تبديل الدوام: القمر يختم كرته والشمس طالعة وكرتها بيدها */
  nightbadge: (c) => { const {t, p} = c, K = p.ink, A = c.at('ريتينول', .5), Z = c.at('الصبح', 1.1), dn = io(t, A - .16, .2), hit = A + .04, ding = t > hit ? Math.exp(-(t - hit) * 2.2) : 0, j = 5 * jolt(t, hit, 9, 6), yawn = io(t, Z - .12, .2);
    let o = wall(NIGHT) + R(540, 440, 640, 1000, 0, ROSE) + R(540, 870, 640, 560, 0, p.pop, 'opacity=".18"') + R(540, 1040, 640, 400, 0, p.pop, 'opacity=".24"');
    o += [[108, 742, 15], [206, 664, 11], [306, 760, 18], [60, 880, 10], [392, 600, 13], [352, 700, 9]].map(([x, y, r], i) => star(x, y, r * (1 + .3 * sin(t, .9, i * 2)), i % 2 ? CREAM : p.pop)).join('') + G(858, 742, D('M-92 34a40 40 0 0 1 8 -79a58 58 0 0 1 108 -17a46 46 0 0 1 60 96Z', CREAM, 'opacity=".3"'), .9);
    o += cut(box4(-80, 1100, 620, 320), homes(1410, DUSK, () => 0)) + `<g opacity=".34">` + cut(box4(540, 1100, 620, 320), homes(1410, K, () => 0, 1, HAIR)) + '</g>';
    o += C(216, 971, 168, CREAM, 'opacity=".1"') + C(216, 971, 202, CREAM, 'opacity=".07"');
    // الكرت ينزل في شقّ الساعة والعقرب ينتقل من نصف النهار إلى نصف الليل
    const cy = lerp(-486, -424, dn), S = 1.24, mx = 216, my = 971, X = (x: number) => (x - mx) / S, Y = (y: number) => (y - my) / S;
    o += G(540, 1400, timeclock(c, lerp(38, -40, io(t, hit - .04, .35)) + 2 * j, ding, G(16, cy, card(K), 1.12)), 1, j * .3);
    o += two((s) => ding > .1 ? P(`M${540 + s * 180} 790q${s * 22} -34 0 -70M${540 + s * 206} 806q${s * 34} -50 0 -102`, s < 0 ? p.pop : CREAM, 10, `opacity="${cl(ding * 1.6).toFixed(2)}"`) : '');
    o += G(mx, my, moonMan(c, t, {face: {eyes: t > hit ? 'joy' : 'open', look: [1, -.1], mouth: t > hit ? 'grin' : 'smile', brow: .5}, tilt: 3 + 3 * hop(t, hit - .1, .3), L: {x: -112, y: 186, q: -14, r: 186, held: G(0, 18, tiffin(K), .66)}, R: {x: X(492), y: Y(1400 + cy + 26), q: 34, r: 70, flip: -1, s: .7}}), S);
    // الشمس: انتهى دوامها، شعرها ذابل ونعلها بيتي وكرتها مختوم بيدها
    o += G(852 + 4 * sin(t, .5), 971, sunLady(c, t, {droop: .8, long: 150, loose: 1, bag: true, step: .4, tilt: 5 + 3 * yawn, dy: 4 * sin(t, .8), face: {eyes: yawn > .5 ? 'calm' : 'sleepy', look: [-.4, .3], mouth: yawn > .5 ? 'yawn' : 'flat', bags: 1, brow: yawn}, L: {x: -92, y: 166, q: -30, r: 178, held: G(2, 72, card(K, false), .84, -7 + 2.5 * sin(t, .5))}, R: {x: lerp(74, 58, yawn), y: lerp(158, 84, yawn), q: lerp(34, 62, yawn), r: lerp(-60, -28, yawn), hand: yawn > .5 ? 'flat' : 'fist', flip: -1}}), S);
    return o; },
  /* ١ · الكنبة أطول من الحديث: الشمس بطرف والمصباح بطرف، والسمكة بالنص منحرجة */
  notalking: (c) => { const {t, p} = c, K = p.ink, A = c.at('دوام', .6), B = c.at('والريتينول', 1.9), X1 = c.at('ما', 2.9), X2 = c.at('يتفاهم', 3.3), Z = c.at('وياها', 3.9), go = .55 * b(t, X1 - .05, .3) + .45 * b(t, X2 - .02, .3), y = 1204, x0 = lerp(156, 54, go), x1 = lerp(924, 1026, go), shy = Math.sin(t * 3.3), lit = cl((t - B) / .1) * (1 - cl((t - Z) / .08)), peek = io(t, Z + .05, .15), huff = hop(t, X1 - .05, .3) + hop(t, X2, .3);
    let o = many(13, (i) => R(-60 + i * 96, 440, 40, 926, 0, p.soft, 'opacity=".3"')) + R(-80, 1352, 1240, 110, 0, mix(p.vivid, CREAM, .5)) + R(-80, 1338, 1240, 22, 0, mix(p.soft, CREAM, .45)) + P('M-80 1360H1160', K, 5, 'opacity=".35"');
    // لوح الدوام: مغناطيس لكل موظّف
    const mag = (y1: number, a: number, z: string) => { const k = b(t, a, .28); return k <= 0 ? '' : G(410, y1, z, lerp(1.7, 1, cl(k)) * (k > 1 ? k : 1), lerp(-26, 0, cl(k)), cl((t - a) / .08)); }, row = (y1: number, w: string, a: number) => R(340, y1 - 46, 400, 92, 12, DUSK, 'opacity=".6"') + T(716, y1 + 23, w, 68, CREAM, 'start') + (t > a + .2 ? '' : C(410, y1, 34, 'none', `stroke="${CREAM}" stroke-width="5" stroke-dasharray="11 10" opacity=".65"`));
    o += G(32.4, 29.5, ink(K, [[rr(312, 574, 456, 236, 18), WOOD]], 15) + R(328, 590, 424, 204, 9, TEAL) + row(643, 'الصبح', A - .05) + row(743, 'الليل', B - .05) + [[326, 588], [754, 588], [326, 796], [754, 796]].map(([x, v]) => C(x, v, 4, BARK)).join('')
      + mag(643, A - .05, many(9, (i) => G(0, 0, D('M-8 -31L0 -47L8 -31Z', GOLD, `stroke="${K}" stroke-width="6" stroke-linejoin="round"`), 1, i * 40)) + C(0, 0, 29, p.pop, `stroke="${K}" stroke-width="7"`) + two((q) => C(q * 10, -4, 4, K)) + P('M-9 8Q0 16 9 8', K, 4.5)) + mag(743, B - .05, D('M10 -35A36 36 0 1 0 35 10A29 29 0 1 1 10 -35Z', CREAM, `stroke="${K}" stroke-width="7" stroke-linejoin="round"`)), .94);
    o += couch(c, x0, x1, y, ROSE);
    // المصباح: يضوي حين يُذكر اسم شغله، ثم يطفي بوجهها
    o += G(x0 + 150, y - 14, lampy(c, t, {on: lit, legs: true, tilt: -5 - 4 * go - 4 * huff, pull: hop(t, Z - .08, .25), face: {eyes: t > B && t < X1 ? 'open' : 'calm', look: [.9, .1], turn: t > B && t < X1 ? .2 : -.8, mouth: 'flat', brow: t > B && t < X1 ? .6 : 0, mad: go}, arms: cord(K, 'M10 -100Q52 -88 44 -62L-34 -52', 17, GOLD, 12) + cord(K, 'M-10 -100Q-52 -84 -46 -54L30 -64', 17, GOLD, 12) + M(44, -66, palm(K, 'fist', WH, ASH), .46, .46, 80)}), 1.2);
    // الشمس: قاعدة بفخر وظهرها إله
    o += G(x1 - 162, y - 224 - 7 * huff, two((q) => cord(K, `M${q * 30} 290L${q * 40} 346`, 22, p.pop, 13) + M(q * 38, 358, ink(K, [['M-22 -28C-10 -22 12 -22 24 -28C32 -8 34 12 22 26Q0 36 -22 26C-32 12 -32 -8 -22 -28Z', ROSE]], 12) + D('M-15 -26C-6 -20 8 -20 17 -26Q16 -6 1 -4Q-14 -6 -15 -26Z', p.pop) + P('M-14 14Q0 24 14 14', WH, 5, 'opacity=".5"'), 1, 1, -q * 7)) + ink(K, [['M-44 84C-88 88 -102 122 -102 168C-140 186 -150 236 -140 300Q0 326 140 300C150 236 140 186 102 168C102 122 88 88 44 84Z', TEAL]], 14) + P('M-128 214Q-60 240 0 224Q60 240 128 214M0 226V308M-70 244L-80 304M70 244L80 304', K, 6, 'opacity=".4"')
      + ink(K, [['M0 98C-10 132 -52 134 -66 106C-60 90 -42 82 -30 80Z', CREAM], ['M0 98C10 132 52 134 66 106C60 90 42 82 30 80Z', CREAM]], 11) + foulard(K, 0) + crossed(K, TEAL, p.pop, 38, 22) + `<g transform="rotate(${(6 + 4 * go + 5 * huff).toFixed(2)})">` + sunny(c, t, {neck: true, spin: .1 * sin(t, .2), long: 146 + 6 * huff, face: {eyes: peek > .5 ? 'open' : t < A ? 'open' : 'calm', look: peek > .5 ? [-1, .1] : [.1, 0], turn: t < A ? 0 : .8, brow: .5 + peek * .5, mad: .5 * go}}) + '</g>', 1.08);
    // السمكة بينهم: تلتفت لهذا وتلتفت لهذي
    o += ink(K, [['M438 1306h28l-10 94h-18ZM614 1306h28v94h-18Z', BARK], [rr(404, 1288, 272, 28, 10), WOOD]], 13) + O(540, 1286, 62, 8, K, 'opacity=".3"') + G(540, 1288, bowl(c, t, shy > 0 ? 1 : -1, go > .1 ? 1 : 0, 3 * jolt(t, X1, 2, 1.6) + 3 * jolt(t, X2, 2, 1.6)), 1.08);
    return o; },
  /* ٢ · الحارس الغافي يصحى: وصل حارس الليل الحقيقي تحت عمود الضوء */
  nightguard: (c) => { const {t, p} = c, K = p.ink, IN = .42, land = IN + .56, sal = c.at('عناية', 1.5), F = c.at('للوجه', 2.55), N = c.at('والرقبة', 3.13), px = 668, awake = t > land - .08, up = hop(t, land - .05, .34), s1 = io(t, sal - .1, .2) * (1 - io(t, F - .12, .2)), f1k = io(t, F - .1, .2) * (1 - io(t, N - .1, .2)), n1 = io(t, N - .08, .22);
    let o = wall(NIGHT) + [[192, 660, 14], [494, 758, 13], [548, 566, 9], [84, 850, 11], [980, 760, 13], [790, 700, 11], [118, 762, 9], [456, 852, 9]].map(([x, y, r], i) => star(x, y, r * (1 + .3 * sin(t, .8, i * 2)), i % 2 ? CREAM : p.pop)).join('');
    o += homes(1410, DUSK, (i) => [4, 7, 9, 12].includes(i) && t < 1.2 + .5 * ((i * 7) % 5) ? 1 : 0, 1.35);
    o += C(404, 642, 96, CREAM, 'opacity=".1"') + G(404, 642, luna(c, t, {eyes: t > sal ? 'joy' : 'open', look: [.8, .5], mouth: 'smile', brow: .4}), .6, 6);
    // عمود الضوء ومخروطه: خلف العبوة دائماً
    o += D(`M${px - 34} 716H${px + 34}L${px + 262} 1410H${px - 262}Z`, TEAL, 'opacity=".62"') + D(`M${px - 26} 716H${px + 26}L${px + 180} 1410H${px - 180}Z`, TEAL, 'opacity=".75"') + O(px, 1398, 250, 20, p.pop, 'opacity=".22"');
    const post = `M948 1400V742Q948 604 830 604H${px + 40}Q${px} 604 ${px} 634`;
    o += cord(K, post, 19, BARK, 13) + ink(K, [[rr(916, 1290, 64, 112, 10), BARK], [rr(902, 1372, 92, 30, 8), BARK], [rr(928, 1120, 40, 26, 8), GOLD]], 13) + P(`M880 606Q944 640 946 700`, GOLD, 7)
      + C(px, 676, 118, p.pop, 'opacity=".13"') + C(px, 676, 82, p.pop, 'opacity=".2"') + ink(K, [[`M${px - 30} 634H${px + 30}L${px + 46} 712H${px - 46}Z`, p.pop], [`M${px - 40} 640L${px - 14} 616H${px + 14}L${px + 40} 640Z`, BARK], [rr(px - 50, 706, 100, 15, 6), BARK]], 12) + P(`M${px - 12} 646L${px - 18} 700M${px + 12} 646L${px + 18} 700`, K, 5, 'opacity=".5"') + C(px, 676, 13, WH);
    // ضوء المصباح اليدوي خلف العبوة
    const cx = 246, tilt = awake ? 0 : 9 + 3 * sin(t, .5), S = 1.12, hold: Pt = [120, -150];
    if (awake) o += D(`M${cx + hold[0] * S + 40} ${1400 + hold[1] * S - 14}L${px + 70} 1190V1396L${cx + hold[0] * S + 40} ${1400 + hold[1] * S + 14}Z`, p.pop, `opacity="${(.34 * cl((t - land) / .12)).toFixed(2)}"`);
    const torch = G(16, 0, ink(K, [[rr(-52, -17, 92, 34, 9), STEEL], ['M38 -19L68 -32V32L38 19Z', ROSE]], 12) + R(-30, -17, 9, 34, 0, LEAD) + D('M68 -30Q84 0 68 30Z', awake ? p.pop : ASH), 1, awake ? 4 : 74);
    const L: Arm = {x: lerp(lerp(lerp(-112, -116, s1), -84, f1k), -34, n1), y: lerp(lerp(lerp(-96, -372, s1), -262, f1k), -190 + 9 * sin(t, 2.2), n1), q: lerp(lerp(lerp(-20, -54, s1), -42, f1k), -56, n1), r: lerp(lerp(lerp(190, 42, s1), 22, f1k), 74, n1)};
    o += G(cx, 1400 - 34 * up, guard(c, t, {eyes: !awake ? 'calm' : n1 > .5 ? 'calm' : f1k > .5 ? 'joy' : t < sal - .1 ? 'wide' : 'open', look: [1, -.15], mouth: !awake ? 'flat' : t < sal - .1 ? 'oh' : 'smile', brow: awake ? .8 : 0, tilt: tilt - 7 * n1 + 7 * f1k, hy: awake ? -4 : 8 + 5 * sin(t, .5), capY: -26 * hop(t, land, .32), L, R: {x: hold[0], y: awake ? hold[1] : -96, q: 18, r: awake ? 96 : 170, held: torch}, sq: -.05 * up}), S);
    return o + c.pic('medee-retinol', lerp(1230, px, e(t, IN, .6)), 1400, 640, {rot: 5 * (1 - e(t, IN + .1, .56)), op: t > .2 ? 1 : 0}); },
  /* ٣ · عامل الليل الساكت: يسوّي حصى الدرب واحدة واحدة، والديك ما لازم يصحى */
  poreshush: (c) => { const {t, p} = c, K = p.ink, A = c.at('تقليل', 1), B = c.at('مظهر', 1.5), C1 = c.at('المسام', 2), Z1 = c.at('بالمناطق', 2.6), OIL = c.at('الدهنية', 3.5), H2 = c.at('ويساعد', 4.6), DUL = c.at('الباهتة', 5.7), SH = c.at('تبين', 6.6), SOFT = c.at('أنعم', 7.4), S = .94, Y = 1204;
    let o = wall(NIGHT) + [[330, 690, 11], [430, 620, 15], [470, 760, 9], [560, 860, 12], [360, 880, 9], [628, 800, 8]].map(([x, y, r], i) => star(x, y, r * (1 + .3 * sin(t, .8, i * 2)), i % 2 ? CREAM : p.pop)).join('') + C(562, 684, 112, CREAM, 'opacity=".1"') + G(562, 684, luna(c, t, {eyes: t > SOFT - .2 ? 'joy' : t > OIL - .3 && t < H2 ? 'wide' : 'open', look: [t < Z1 ? -.7 : .8, .9], mouth: t > OIL - .3 && t < H2 - .3 ? 'oh' : 'smile', brow: .3}), .74, -4);
    // بيوت الدرب
    o += brickwall(-80, 600, 366, 700, mix(p.deep, NIGHT, .42), mix(p.deep, NIGHT, .1)) + brickwall(664, 560, 500, 740, mix(p.deep, NIGHT, .2), p.vivid) + P('M286 600V1300M664 560V1300', K, 10) + G(120, 730, shanshul(c, 250, 200, 0)) + G(880, 846, shanshul(c, 330, 190, 1));
    const wake = io(t, OIL + .02, .1) * (1 - io(t, H2 - .22, .2)), snore = wake > .1 ? 0 : .5 + .5 * sin(t, .45);
    o += G(900, 826, cock(c, t, wake, snore), .98);
    // الحصى: قبله وبعده
    const pitch = 150, tap = [-9, -9, -9, A, B, OIL + .62, OIL + .86, OIL + 1.02], hh = [0, 0, 0, -20, 30, -12, 26, -16], rt = [0, 0, 0, -7, 5, -5, 6, -6], oily = [5, 6], X = (i: number) => -10 + i * pitch;
    const done = (i: number) => b(t, tap[i], .2), clean = (x: number) => io(t, DUL - .5 + (1048 - x) / 1048 * .8, .3);
    o += R(-80, Y + 24, 1240, 240, 0, HAIR) + many(9, (i) => { const x = -85 + i * pitch, k = i < 4 ? 1 : b(t, C1 - .06 + (i - 4) * .07, .2), q = clean(x); return cobble(K, x, lerp(106, 143, k), Y + 122 + (1 - k) * (i % 2 ? 14 : -10), 96, 6 * (1 - k), (1 - k) * (i % 2 ? 4 : -4), mix(i % 3 ? mix(LEAD, K, .2) : mix(LEAD, K, .3), i % 3 ? mix(LEAD, K, .1) : mix(LEAD, K, .13), q), mix(mix(LEAD, WH, .16), STEEL, q)); })
      + many(8, (i) => { const x = X(i), k = done(i), q = clean(x); return cobble(K, x, lerp(100, 143, k), Y + hh[i] * (1 - k), 108 + (1 - k) * (-hh[i] + 6), lerp(12, 3, k), rt[i] * (1 - k), mix(i % 2 ? LEAD : mix(LEAD, K, .12), i % 2 ? mix(LEAD, STEEL, .3) : mix(LEAD, STEEL, .42), q), mix(mix(LEAD, WH, .4), ASH, q)); });
    // الدهن على الحصاتين: لمعة تنمسح بالقماش
    const wipe = io(t, OIL + .42, .62);
    o += oily.map((i, j) => { const k = cl(wipe * 2 - j * .9), x = X(i), y = Y + hh[i] * (1 - done(i)); return k >= 1 ? '' : `<g opacity="${(1 - k).toFixed(2)}">` + M(x, y, ink(K, [[`M-44 6C-46 -10 44 -10 46 6V34C46 48 30 48 30 34V26C30 16 16 16 16 28V58C16 72 -2 72 -2 58V28C-2 18 -16 18 -16 28V38C-16 50 -44 50 -44 32Z`, p.pop]], 8) + P('M-28 8Q0 -2 24 8', WH, 8), 1 - .35 * k, 1, rt[i] * (1 - done(i))) + '</g>'; }).join('');
    // نفخة ناعمة عند كل دقّة
    o += [A, B, OIL + 1.02].map((a, j) => { const k = (t - a) / .42, x = [X(3), X(4), X(7)][j]; return k <= 0 || k >= 1 ? '' : two((q) => C(f1(x + q * (52 + 34 * k)), f1(Y - 6 - 20 * k), f1(17 * (1 - k * .5)), ASH, `opacity="${(.8 * (1 - k)).toFixed(2)}"`) + C(f1(x + q * (30 + 26 * k)), f1(Y - 16 - 34 * k), f1(11 * (1 - k * .5)), ASH, `opacity="${(.7 * (1 - k)).toFixed(2)}"`)); }).join('');
    // مشيته على أطراف أصابعه، وزلقته، ثم فرحته
    const slip = OIL - .34, cx = 232 + 150 * io(t, A + .14, .3) + 196 * io(t, Z1 - .2, slip - Z1 + .2) + 126 * e(t, slip, .42), mv = (t > A + .14 && t < A + .46) || (t > Z1 - .2 && t < slip) ? 1 : 0, skid = io(t, slip, .1) * (1 - io(t, slip + .4, .16)), shh = io(t, OIL + .06, .12) * (1 - io(t, OIL + .36, .14)), rub = io(t, OIL + .36, .1) * (1 - io(t, OIL + 1.02, .12));
    const hit = [A, B].reduce((m, a) => Math.max(m, t < a - .26 || t > a + .3 ? 0 : t < a ? io(t, a - .16, .16) : 1 - io(t, a + .1, .2)), 0), lift = io(t, H2 + .1, .3) * (1 - io(t, SH - .24, .2)), low = io(t, SH - .1, .3);
    const mal = G(0, 0, hush(K), 1, lerp(lerp(24, 140, hit), 60, skid)), rag = M(8, 26, ink(K, [['M-44 -14C-20 -26 24 -26 46 -12C54 4 50 26 40 30C24 20 12 34 0 28C-14 22 -26 36 -42 26C-52 12 -52 -4 -44 -14Z', CREAM]], 11) + P('M-30 14Q0 6 30 12', ROSE, 6), 1.55, 1.3);
    const R0: Arm = {x: lerp(lerp(lerp(126, 118, hit), 150, skid), 96 + 46 * Math.sin((t - OIL) * 15), rub), y: lerp(lerp(lerp(-226, -128, hit), -270, skid), -40, rub), q: lerp(20, 34, rub), r: lerp(lerp(30, 110, hit), 170, rub), held: rub > .5 ? rag : mal};
    const L0: Arm = {x: lerp(lerp(lerp(-124, -168, skid), -14, shh), -138, lift), y: lerp(lerp(lerp(-168, -286, skid), -222, shh), -372, lift), q: lerp(-22, -44, Math.max(shh, lift)), r: lerp(lerp(lerp(196, 280, skid), 28, shh), -8, lift), held: G(-4, 6, lantern(c, 1 + .5 * lift), .92, lerp(3 * sin(t, .6), -24, skid))};
    if (low < .5) o += M(cx, Y - 5 - 10 * hop(t, slip + .02, .3) + 40 * low, guard(c, t, {L: L0, R: R0, eyes: skid > .4 || shh > .5 ? 'wide' : lift > .5 ? 'joy' : 'open', look: rub > .4 ? [.5, .8] : shh > .4 ? [.9, -.9] : hit > .1 ? [.9, .7] : lift > .4 ? [-.9, .2] : [.9, .1], mouth: skid > .4 ? 'oh' : shh > .5 ? 'none' : lift > .5 ? 'grin' : 'smile', brow: skid > .3 || shh > .3 ? 1 : .2, walk: mv, lean: -13 * skid + 5 * hit + 5 * rub, tilt: 4 * hit + 6 * rub - 5 * lift, capY: -34 * hop(t, slip + .06, .34), tail: 8 * sin(t, .5) - 26 * skid, sq: .12 * low}), S, S);
    else { const k = b(t, SH + .02, .3); o += M(lerp(cx - 40, cx - 118, e(t, SH + .02, .5)), Y - 4 + 30 * (1 - k), lying(c, t, {eyes: t > SOFT - .28 ? 'joy' : 'calm', mouth: 'smile', tilt: lerp(-6, -24, io(t, SOFT - .3, .26)), hx: lerp(0, -10, io(t, SOFT - .3, .26)), hy: lerp(-6, 0, k), capR: 2, tail: 12 * sin(t, .7)}), 1.04, 1.04); }
    return o; },
  /* ٤ · وجه نظيف وناشف، ولافتة للعين ولافتة للشفايف، ثم تلحقه الكاميرا إلى لوح التنبيه وقرص الوقوف */
  nogozones: (c) => { const {t, p} = c, K = p.ink, CLN = c.at('نظيف', 1.5), DRY = c.at('وناشف', 2.1), FAR = c.at('بعيد', 3.2), EY = c.at('العين', 3.85), LP = c.at('والشفايف', 4.4), NO = c.at('يصلح', 6), PR = c.at('للحامل', 6.5), NU = c.at('والمرضع', 7.3), Z = 2.15, fx = 764, fy = 986, PAN = 768;
    // الكاميرا تلحق الحارس من وجهها إلى لوح التنبيه: ثمانية بلاطات بالضبط
    const go = NO - .62, wk = io(t, go, .58), off = PAN * wk, down = io(t, go - .14, .14);
    const tile = mix(TEAL, NIGHT, .42), line = mix(TEAL, NIGHT, .72);
    let o = wall(tile) + many(11, (i) => R(-80, 470 + i * 96, 1240, 6, 0, line)) + G(f1(off), 0, many(20, (i) => R(-20 + (i - 8) * 96, 440, 6, 980, 0, line)) + [[1, 2], [2, 1], [3, 3], [0, 4], [10, 2], [9, 0], [2, 5], [4, 0], [-7, 2], [-6, 1], [-8, 4], [-5, 3], [-4, 0], [-2, 1], [0, 1], [-1, 0]].map(([i, j]) => D(`M${31 + i * 96} ${500 + j * 96}l22 24l-22 24l-22 -24Z`, p.pop, 'opacity=".34"')).join(''));
    // قطرات الغسل ثم المنشفة، ثم الكريم على الجبين والخدّين وحدها
    const dab = io(t, DRY - .16, .16) * (1 - io(t, DRY + .42, .18)), pat = dab * Math.sin((t - DRY) * 17), rub = io(t, LP + .5, .4);
    const drops = [[-36, -76, 1.05], [16, -72, .8], [54, -68, .72], [-58, 62, .72], [2, 95, .55], [56, 65, .7]].map(([x, y, z], i) => { const g = io(t, DRY + .02 + i * .07, .14), sl = 5 * Math.max(0, sin(t, .35, i * 1.7)); return g >= 1 ? '' : G(x, y + sl, D('M0 -14C8 -3 10 3 10 7C10 13 5 17 0 17C-5 17 -10 13 -10 7C-10 3 -8 -3 0 -14Z', ASH, `stroke="${TEAL}" stroke-width="3" opacity=".95"`) + C(-3, 7, 3, WH), z * (1 - g)); }).join('');
    const glint = [[-70, 31, CLN, 13], [70, 27, CLN + .1, 13], [-10, -66, CLN + .2, 15], [-60, 42, LP + .74, 15], [62, 45, LP + .84, 15], [0, -72, LP + .94, 17]].map(([x, y, a, r]) => { const k = (t - a - .02) / .5; return k <= 0 || k >= 1 ? '' : star(x, y, r * Math.sin(k * Math.PI), WH); }).join('');
    const spots = [[-27, -70], [27, -70], [-65, 46], [65, 46]], due = (i: number) => FAR - .16 + i * .12;
    const cream = rub >= 1 ? '' : spots.map(([x, y], i) => { const k = b(t, due(i), .24); return k <= 0 ? '' : `<g opacity="${f1(1 - rub)}">` + M(x, y, dollop(K), .46 * k * (1 + .5 * rub), .46 * k * (1 - .5 * rub), i % 2 ? -8 : 8) + '</g>'; }).join('');
    if (off < PAN - 1) o += G(f1(fx + off), fy, her(c, t, {brow: .4 * io(t, FAR, .3) * (1 - io(t, EY, .5)), mouth: dab > .4 || t > LP + .5 ? 'grin' : 'smile', tilt: 1.6 * dab + .6 * pat + .7 * sin(t, .2), dx: 1.5 * pat, on: drops + cream + glint}), Z);
    // اللوح يُقرأ وحده: ما يصلح · للحامل · والمرضع
    if (wk > 0) o += G(f1(258 - PAN + off), 1400, notice(c, b(t, NO - .06, .22), b(t, PR - .04, .22), b(t, NU - .04, .22)), 1, 1.6 * jolt(t, go + .5, 3, 5));
    // الحارس: منشفة، ثم كريم، ثم لافتة للعين ولافتة للشفايف، ثم قرص الوقوف الكبير
    const eU = b(t, EY - .12, .3) * (1 - down), lU = b(t, LP - .12, .3) * (1 - down), eR = io(t, EY - .32, .22) * (1 - down), lR = io(t, LP - .32, .22) * (1 - down), stop = b(t, PR - .14, .32), left = 1 - spots.reduce((n, _, i) => n + io(t, due(i) - .04, .08) / 4, 0), poke = spots.reduce((n, _, i) => n + hop(t, due(i) - .06, .12), 0);
    const towel = ink(K, [['M-46 -40H40V66Q40 74 32 74H-38Q-46 74 -46 66Z', CREAM]], 12) + P('M-40 40H34M-40 54H34', ROSE, 6) + P('M-3 -34V26', K, 4, 'opacity=".3"');
    const L: Arm = wk > 0 ? {x: lerp(-84, -168, stop), y: lerp(-120, -326, stop), q: lerp(-10, -26, stop), r: lerp(200, -8, stop), back: true, held: stop > .02 ? M(0, 0, lolly(K, 108, 92, C(0, 0, 90, RED) + ink(K, [[rr(-62, -20, 124, 40, 8), WH]], 0)), stop, stop, -8 + 2.5 * jolt(t, PR + .14, 2.6, 4) + 3 * jolt(t, NU, 2.6, 4)) : ''}
      : {x: lerp(lerp(-122, -128, eR), -112, down), y: lerp(lerp(-246 - 6 * sin(t, .7) - 16 * poke, -350, eR), -110, down), q: lerp(-32, -20, eR), r: lerp(lerp(-8 + 16 * poke, 0, eR), 190, down), held: eU > .02 ? M(0, 0, lolly(K, 90, 150, barred(90, eyeSign(K))), eU, eU, 3 + 4 * jolt(t, EY + .1, 2.6, 4)) : left > .02 ? M(0, -66, dollop(K), 1.35 * left, 1.35 * left) : ''};
    const drop = io(t, FAR - .3, .2), Rr: Arm = wk > 0 ? {x: 112, y: -100, q: 20, r: 170} : {x: lerp(lerp(lerp(lerp(120, 236 + 10 * pat, dab), 112, drop), 128, lR), 112, down), y: lerp(lerp(lerp(lerp(-150, -300 + 8 * pat, dab), -104, drop), -350, lR), -100, down), q: lerp(lerp(lerp(26, 10, dab), 20, drop), 20, lR), r: lerp(lerp(lerp(lerp(150, 78, dab), 170, drop), 0, lR), 170, down), held: lU > .02 ? M(0, 0, lolly(K, 90, 150, barred(90, lipSign(K))), lU, lU, -2 - 4 * jolt(t, LP + .1, 2.6, 4)) : t < FAR - .3 ? M(6, -4, towel, .92, .92, lerp(-8, 6 + 5 * pat, dab)) : ''};
    const cx = lerp(262 + 58 * dab, 806, wk), cz = lerp(.95, 1.08, wk), hp = 22 * hop(t, EY - .12, .3) + 22 * hop(t, LP - .12, .3) + 18 * hop(t, PR - .12, .3), warn = t > go;
    o += G(f1(cx), f1(1400 - hp), guard(c, t, {L, R: Rr, eyes: dab > .5 ? 'joy' : 'open', look: warn ? [-.3, 0] : t > EY - .3 ? [0, 0] : [.95, -.35], mouth: warn ? 'flat' : 'smile', brow: warn ? .7 : .5, tilt: warn ? 5 : t > EY - .3 ? 0 : 5, walk: (wk > 0 && wk < 1) || (dab > 0 && dab < 1) ? 1 : 0}), f1(cz * 100) / 100);
    if (t > FAR - .3 && wk < 1) { const k = drop; o += M(cx + 62, 1400 - hp - 214 * cz, ink(K, [['M-30 -14Q0 -28 34 -12L42 84Q42 92 34 92H-20Q-28 92 -28 84Z', CREAM]], 12) + P('M-22 62H36M-22 76H37', ROSE, 6), k * (1 - wk), k * (1 - wk), -4); }
    return o; },
  /* ٥ · الفجر: الحارس يسلّم المفاتيح لواقي الشمس، والشمس تتثاوب وتختم السجلّ */
  handover: (c) => { const {t, p} = c, K = p.ink, V = c.at('واقي', .95), SUN = c.at('شمس', 1.5), NOT = c.at('ولا', 2.1), LONG = c.at('تطولين', 2.7), END = c.at('بالشمس', 3.2), hit = END + .1;
    let o = wall(mix(ROSE, CREAM, .5)) + C(540, 900, 560, mix(ROSE, CREAM, .66)) + C(540, 900, 420, mix(p.pop, CREAM, .5)) + C(540, 900, 300, mix(p.pop, CREAM, .18));
    o += G(188, 716 + 34 * io(t, 0, 3.6), luna(c, t, {eyes: 'sleepy', look: [.5, .5], mouth: t > .2 && t < 1 ? 'flat' : 'smile'}), .62, -10) + [[300, 640, 10], [96, 860, 9], [840, 640, 9]].map(([x, y, r], i) => star(x, y, r, WH, .9 - .7 * io(t, .3 + i * .5, .6))).join('') + homes(1410, mix(p.vivid, CREAM, .34), () => 0, 1.02, p.vivid);
    // الشمس وراء مكتب الدوام
    const up = e(t, .1, .8), yawn = 1 - io(t, .72, .24), lifted = io(t, END - .5, .28) * (1 - io(t, END + .02, .08)), hold = io(t, NOT - .2, .3), down = t > hit - .02 ? 1 : 0, S = 1.22, sy = lerp(930, 858, up), thud = hop(t, hit, .2);
    o += G(540, sy, sunLady(c, t, {legs: false, long: lerp(150, 164, up), droop: .35 * (1 - up), spin: .25 * io(t, .2, 3.6), tilt: lerp(-5, 3, io(t, .7, .3)) + 3 * thud, face: {eyes: yawn > .4 ? 'calm' : t < SUN ? 'sleepy' : t > hit ? 'joy' : 'open', look: t < SUN ? [.6, .4] : t > NOT ? [.4, .95] : [.7, .5], mouth: yawn > .4 ? 'yawn' : t > hit ? 'grin' : 'smile', brow: yawn}, L: {x: lerp(-168, -112, io(t, .75, .3)), y: lerp(-36, 158, io(t, .75, .3)), q: lerp(-46, -14, io(t, .75, .3)), r: lerp(-14, 150, io(t, .75, .3))}, R: {x: 9e3, y: 9e3}}), S);
    o += ink(K, [[rr(346, 1120, 388, 300, 6), BARK], [rr(316, 1088, 448, 38, 10), WOOD]], 15) + R(372, 1150, 156, 230, 8, K, 'opacity=".22"') + R(552, 1150, 156, 230, 8, K, 'opacity=".22"') + P('M334 1100H746', WH, 7, 'opacity=".35"');
    // الختم واقف على الورقة من البداية. يدها تطلع من ورا السجلّ، ترفعه وتضرب مرة واحدة، وترجع به
    const pressing = io(t, END - .02, .1), back = io(t, hit + .1, .4), arm = (a: number, h: number, u: number, d: number) => lerp(lerp(lerp(lerp(a, h, hold), u, lifted), d, pressing), a, back);
    const wr = arm(-165, -150, -30, -150), dx = Math.sin(wr / 57.3), dy = -Math.cos(wr / 57.3), X = arm(676, 654, 722, 654), Y = arm(960, 914, 884, 919) - 112 * hop(t, NOT - .2, .3) - 150 * hop(t, hit + .1, .4), far = back > .5, bow = lerp(30, 125, hold * (1 - back));
    const tool = back >= 1 ? '' : G(hold < 1 ? 640 : X + 28 * dx, hold < 1 ? 938 : Y + 28 * dy, stamp(K), 1.1, arm(0, 0, 40, 0)), mitt = hold <= 0 || back >= 1 ? '' : M(X, Y, M(0, -10, palm(K, 'fist', p.pop, RUST), -.82, .82) + ink(K, [[rr(-27, -13, 54, 23, 8), CREAM]], 12), 1, 1, wr), book = M(540, 1092 + 9 * thud, ledger(K, down), 1.06, 1.06 * (1 - .06 * thud));
    o += (mitt ? cord(K, `M700 1046Q${f1(X - bow * dx)} ${f1(Y - bow * dy)} ${f1(X)} ${f1(Y)}`, 38 * S, TEAL) : '') + (far ? tool + mitt + book : hold < .5 ? mitt + book + tool : book + tool + mitt);
    // المفاتيح تنتقل من الحارس إلى الواقي
    const give = io(t, V - .34, .26) * (1 - io(t, V + .16, .24)), take = io(t, V - .22, .2), pull = io(t, V + .12, .34), nap = io(t, LONG + .1, .5), yc = io(t, SUN + .1, .16) * (1 - io(t, NOT + .1, .2)), cx = 232, tx = 880, TS = .9, mx = 512, my = 1150, ring = (r: number) => G(0, -8, ringOf(c, r), 1.42);
    const cr: Arm = {x: lerp(lerp(150, mx - cx, give), 16, yc), y: lerp(lerp(-232, my - 1400, give), -230, yc), q: lerp(24, 12, give), r: lerp(lerp(140, 96, give), -30, yc), held: t < V + .06 ? ring(5 * sin(t, .8)) : ''};
    o += G(cx, 1400, guard(c, t, {keys: false, eyes: yc > .4 || nap > .5 ? 'calm' : 'sleepy', look: [.9, 0], mouth: yc > .4 ? 'yawn' : 'smile', capR: -15 - 4 * nap, capY: 4, tilt: 4 + 7 * nap + 2 * nap * sin(t, .5), hy: 5 * nap, R: cr}), 1.02);
    const rise = io(t, LONG - .16, .2), open = t < LONG - .16 ? 0 : Math.max(.02, b(t, LONG - .02, .3)), jig = hop(t, SUN - .04, .26) + .6 * hop(t, LONG + .02, .26);
    const LX = lerp(lerp(-150, (mx + 6 - tx) / TS, take), -176, pull), LY = lerp(lerp(-160, (my + 6 - 1400) / TS, take), -318, pull);
    o += G(tx, 1400 - 26 * jig, tube(c, t, {tilt: 2.5 * jolt(t, V + .4, 2, 4), shades: b(t, SUN - .04, .24), face: {eyes: t < V ? 'open' : 'joy', look: [-.9, .4], mouth: t > SUN ? 'grin' : 'smile', brow: .7}, L: {x: LX, y: LY, q: lerp(-16, -30, pull), r: lerp(lerp(190, 268, take), -20, pull), held: t >= V + .06 ? ring(9 * jolt(t, V + .3, 1.6, 2)) : ''}, R: {x: 146, y: -236, q: 34, r: 8, flip: -1}, back: open <= 0 ? '' : `<g transform="translate(${f1(60 * (1 - Math.min(1, rise)))} ${f1(430 * (1 - Math.min(1, rise)))})">` + P('M150 -200L-22 -760', K, 21) + P('M150 -200L-22 -760', WOOD, 10) + G(-10, -716, brolly(K, open), .95, -17) + '</g>'}), TS);
    return o; },
  /* ٦ · تصبحين على خير: القمر بدوامه، والشمس غافية، والحارس نام لأن العبوة واقفة */
  goodnightposter: (c) => { const {t, p} = c, K = p.ink, IN = .04, land = 1, NI = c.at('ليلك', .55), FROM = c.at('من', 2.55), px = 676, F = 1285, TOP = 1186, zz = io(t, FROM + .5, .5), yw = io(t, FROM - .2, .18) * (1 - io(t, FROM + .4, .2));
    let o = wall(NIGHT) + C(px, 900, 372, TEAL, 'opacity=".3"') + C(px, 900, 280, TEAL, 'opacity=".38"');
    o += [[132, 640, 13], [420, 600, 16], [96, 860, 11], [452, 800, 10], [880, 640, 15], [946, 800, 11], [830, 800, 9], [400, 930, 9], [540, 560, 10]].map(([x, y, r], i) => { const k = b(t, NI - .3 + i * .12, .3); return star(x, y, r * k * (1 + .28 * sin(t, .6, i * 2)), i % 2 ? CREAM : p.pop, cl(k)); }).join('');
    const wish = (t - c.at('كيو', 3.7)) / .75; if (wish > 0 && wish < 1) { const [x, y] = [lerp(566, 392, wish), lerp(560, 668, wish)], L = 90 * Math.sin(wish * Math.PI); o += P(`M${f1(x)} ${f1(y)}l${f1(L * .85)} ${f1(-L * .53)}`, CREAM, 7, `opacity="${(.6 * Math.sin(wish * Math.PI)).toFixed(2)}"`) + star(x, y, 22 * Math.sin(wish * Math.PI), CREAM); }
    o += C(256, 752, 156, CREAM, 'opacity=".1"') + C(256, 752, 126, CREAM, 'opacity=".1"') + G(256, 752, luna(c, t, {eyes: t > land ? 'joy' : 'open', look: [.7, .7], mouth: t > land ? 'grin' : 'smile', brow: .4}), .96, 7 + 2 * sin(t, .25));
    o += homes(1300, DUSK, (i) => i === 3 && t < 2.2 ? 1 : 0, .92);
    // الشمس نايمة ورا الكومدينو
    o += G(892, 1112 + 3 * sin(t, .3), sunny(c, t, {droop: .7, long: 150, face: {eyes: 'calm', brow: .8, mouth: 'smile'}}), .82, 9);
    // الكومدينو
    o += ink(K, [[rr(456, F - 70, 34, 72, 7), BARK], [rr(916, F - 70, 34, 72, 7), BARK], [rr(438, TOP + 26, 528, 58, 6), BARK], [rr(414, TOP, 576, 34, 10), WOOD]], 14) + R(470, TOP + 42, 464, 32, 6, K, 'opacity=".22"') + P('M432 1196H972', WH, 6, 'opacity=".35"') + D(`M${px - 126} ${TOP}H${px + 126}L${px + 118} ${TOP + 50}L${px} ${TOP + 74}L${px - 118} ${TOP + 50}Z`, ROSE, `stroke="${K}" stroke-width="11" stroke-linejoin="round"`) + P(`M${px - 104} ${TOP + 34}L${px} ${TOP + 55}L${px + 104} ${TOP + 34}`, CREAM, 6);
    o += shade(px, TOP + 2, 250, '#000000', .42) + c.pic('medee-retinol', lerp(1200, px, e(t, IN, .6)), TOP + 1, 596, {rot: 4 * (1 - e(t, IN + .1, .56))});
    o += M(332, F, lying(c, t, {wrap: true, keys: false, puff: .016 * sin(t, .28), eyes: zz > .3 ? 'calm' : yw > .4 ? 'calm' : t > land ? 'joy' : 'open', look: [.95, -.6], mouth: yw > .4 ? 'yawn' : 'smile', tilt: lerp(5, -9, zz), hy: lerp(-30, 8, zz) + 1.6 * sin(t, .28), capR: lerp(-7, -13, zz), capY: lerp(0, 16, zz)}), .9, .9);
    return o; },
};
