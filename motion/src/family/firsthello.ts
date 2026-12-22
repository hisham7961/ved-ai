/* مشاهد «أول سلام» للنوميا البريد: زبون مدّ يده يسلّم على باب المتجر، والباب ما ردّ، إلى أن تطلع من صندوق البريد يد بكمّ مرجاني.
   الأبطال أنفسهم من أول مشهد إلى آخره: الزبون بغترته وشاربه المعقوف وصديريته الزرقاء، والتاجر بقميصه الأخضر ومريوله وقبعته، والقطّ.
   والمرجاني للكمّ وحده: لا يلبسه غيره، ولا يطلع إلا من فتحة الصندوق الذهبي. كل مشهد يُرسم للعربية ويُعكس للإنجليزية، والنص وحده يعود إلى وجهه. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, on, type Ctx} from './kit';
import {GREEN, GOLD, RED, WOOD, BARK, SKIN} from './goods';
import {WH, HAIR, TAN, NECK, KRAFT, TAPE, CREAM, ASH, STEEL, LEAD, RUST, head} from './folk';
import {NAVY, BLUE, MIST} from './gear';
type Sc = (c: Ctx) => string;
type Pt = [number, number];
const two = [-1, 1];
/** النسخة الإنجليزية مرآة: الرسم كله يُعكس، والنص يُكتب فوقه بلا عكس. */
const M = (c: Ctx, s: string) => c.en ? `<g transform="matrix(-1 0 0 1 1080 0)">${s}</g>` : s;
/** نصّ داخل مشهد معكوس: يعود إلى وجهه. */
const U = (c: Ctx, x: number, y: number, s: string, k = 1, r = 0, op = 1) => G(x, y, c.en ? `<g transform="scale(-1 1)">${s}</g>` : s, k, r, op);
/** علامة لا تنعكس مع المشهد. */
const F2 = (c: Ctx, s: string) => c.en ? `<g transform="scale(-1 1)">${s}</g>` : s;
const el = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${Math.max(0, rx)}" ry="${Math.max(0, ry)}" fill="${f}" ${q}/>`;
/** خطّ طرفاه مقطوعان: للشريط والورق والمسطرة. */
const B = (d: string, s: string, w: number, q = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" ${q}/>`;
const rim = (w: number, k = NAVY) => `stroke="${k}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
/** شكل وله حدّ كحلي: يُرسم مرّتين، الحدّ ثم اللون. */
const inked = (f: (c: string, x: string) => string, c = WH, w = 13, k = NAVY) => f(k, rim(w, k)) + f(c, '');
const cord = (d: string, w: number, c = WH, o = 13, k = NAVY) => P(d, k, w + o) + P(d, c, w);
/** نجمة لمعان ذهبية. */
const star = (x: number, y: number, k: number, c = GOLD) => G(x, y, D('M0 -26 Q4 -4 26 0 Q4 4 0 26 Q-4 4 -26 0 Q-4 -4 0 -26Z', c), k);
const hop = (t: number, a: number, d = .4) => { const k = (t - a) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
/** اهتزاز يخفت بعد لحظته. */
const wob = (t: number, a: number, d = 1, sp = 3) => t < a || t > a + d ? 0 : Math.sin((t - a) * sp * 6.283) * (1 - (t - a) / d) ** 1.5;

/* ─── الأيدي ─── */
/** كفّ ممدودة للسلام من الجنب: المرساة المعصم، والأصابع لليمين، والإبهام لفوق. */
const offer = (f = SKIN, l = TAN, out = 0) => { const s = (c: string, x: string) => [72, 84, 80, 64].map((w, i) => R(30, -30 + i * 14.5, w, 17, 8.5, c, x)).join('') + R(-16, -31, 80, 62, 24, c, x) + D('M2 -20 C6 -50 34 -66 58 -72 C72 -75 78 -58 66 -51 C50 -42 46 -32 42 -16Z', c, x); return (out ? inked(s, f, out) : s(f, '')) + P('M54 -14.5 H98 M56 0 H104 M54 14.5 H98', l, 3.5); };
/** كفّ مفتوحة: المرساة المعصم، والأصابع لفوق. */
const open = (f = SKIN, l = TAN, out = 0) => { const q = 'M-19 -54 L-27 -92 M-7 -60 L-9 -106 M7 -60 L10 -104 M19 -54 L28 -88', h = 'M-18 -24 L-46 -52'; return (out ? P(q, NAVY, 16 + out) + P(h, NAVY, 18 + out) + R(-29, -72, 58, 78, 24, NAVY, rim(out)) : '') + P(q, f, 16) + P(h, f, 18) + R(-29, -72, 58, 78, 24, f) + P('M-14 -34 q12 10 26 2', l, 4); };
/** قبضة تمسك: المرساة وسطها، والأصابع تلتفّ من اليسار. */
const fist = (f = SKIN, l = TAN, out = 0) => { const s = (c: string, x: string) => R(-32, -30, 64, 60, 24, c, x); return (out ? inked(s, f, out) : s(f, '')) + P('M-30 -14 H-4 M-32 0 H-4 M-30 14 H-4', l, 3.5); };
/** يدان متصافحتان: a اليد القادمة من اليسار، وb القادمة من اليمين. */
const grip = (a: string, la: string, oa: number, bb: string, lb: string, ob: number) => { const B = (c: string, x: string) => R(-24, -31, 108, 62, 26, c, x), A = (c: string, x: string) => R(-82, -31, 104, 62, 26, c, x) + [50, 58, 56, 46].map((w, i) => R(-8, -30 + i * 14.5, w, 17, 8.5, c, x)).join(''), th = (c: string, x: string) => D('M54 -22 C44 -48 14 -60 -8 -56 C-22 -53 -22 -37 -8 -36 C6 -35 18 -28 24 -14Z', c, x);
  return (ob ? inked(B, bb, ob) : B(bb, '')) + (oa ? inked(A, a, oa) : A(a, '')) + P('M2 -14.5 H42 M2 0 H48 M2 14.5 H42', la, 3.5) + (ob ? inked(th, bb, ob) : th(bb, '')) + P('M-6 -40 C10 -40 26 -32 34 -20', lb, 3.5); };

/* ─── الوجوه: المرساة وسط الوجه ونصف عرضه ١٠٠ ─── */
type Face = {x?: number; y?: number; eyes?: 'wide' | 'calm' | 'shut' | 'wink' | 'half'; mouth?: 'beam' | 'smile' | 'oh' | 'worry' | 'flat'; brow?: number; lift?: number; wag?: number; turn?: number; own?: string; droop?: number; fly?: boolean};
const eyeset = (t: number, ph: number, {x = 0, y = 0, eyes = 'wide'}: Face) => { const nod = (t + ph) % 3.3 < .13; return two.map((s) => { const X = s * 42; if (nod || eyes === 'calm' || eyes === 'shut' || (eyes === 'wink' && s > 0)) return P(eyes === 'calm' || eyes === 'wink' ? `M${X - 18} -6 q18 -20 36 0` : `M${X - 18} -12 q18 16 36 0`, HAIR, 9);
  return `<g transform="translate(${X} -12)">` + C(0, 0, 26, WH) + C(x * 12, y * 12, 12.5, HAIR) + C(x * 12 + 4, y * 12 - 5, 4, WH) + (eyes === 'half' ? D('M-28 -4 A28 28 0 0 1 28 -4Z', TAN) : '') + '</g>'; }).join(''); };
/** حاجب سميك: lift ارتفاعه، وwag دورانه، وfly يحيطه بأبيض حين يطير عن الجبين. */
const BROW = 'M-33 1 C-28 -21 16 -25 36 3 C40 11 32 18 23 11 C10 -2 -9 -3 -21 9 C-28 15 -36 9 -33 1Z';
const browset = ({brow = 0, lift = 0, wag = 0}: Face, k = 1, fly = 0) => two.map((s) => { const L = fly * cl(lift / 24); return G(s * lerp(46, 60, L), -55 - lift - (L ? s * wag * .45 : 0), `<g transform="scale(${s} 1)">` + (fly ? D(BROW, WH, rim(13, WH)) : '') + D(BROW, HAIR) + '</g>', k * (1 + .42 * L), s * -brow * 16 + wag); }).join('');
const JAW = 'M-98 -44 C-98 -112 98 -112 98 -44 V28 C98 98 56 138 0 138 C-56 138 -98 98 -98 28Z';
const CLOTH = 'M-156 182 C-134 108 -119 40 -119 -40 C-124 -132 -74 -168 0 -168 C74 -168 124 -132 119 -40 C119 40 134 108 156 182';
const HALF = 'M-2 58 C12 66 28 71 46 74 C75 80 106 68 106 43 C106 21 82 17 78 32 C83 27 91 31 91 39 C91 51 77 56 66 47 C46 30 14 30 -2 47Z';
const stache = (droop = 0) => G(0, 52, D(HALF, HAIR, 'transform="translate(0 -52)"')) + `<g transform="scale(-1 1)">` + G(0, 52, D(HALF, HAIR, 'transform="translate(0 -52)"'), 1, 20 * droop) + '</g>';
const grin = (m: Face['mouth']) => ({beam: D('M-62 72 Q0 94 62 72 Q60 120 0 122 Q-60 120 -62 72Z', WH, rim(8, HAIR)) + P('M-56 96 Q0 112 56 96 M-22 82 V118 M22 82 V118', ASH, 4), smile: P('M-36 88 q36 28 72 0', HAIR, 9), oh: el(0, 98, 15, 18, HAIR), worry: P('M-30 100 q10 -15 20 0 t20 0 t20 0', HAIR, 8), flat: P('M-28 96 H28', HAIR, 9)})[m || 'beam'];
/** الزبون: غترة بيضاء وعقال وشارب معقوف. turn يلفّ ملامحه إلى جهة. */
const cust = (t: number, f: Face = {}) => { const q = rim(9), n = f.turn || 0, face = D(JAW, SKIN) + `<g transform="translate(${n * 38} 0) scale(${1 - Math.abs(n) * .28} 1)">` + two.map((s) => C(s * 70, 42, 19, RED, 'opacity=".16"')).join('') + P('M-3 -4 q-15 27 7 30', TAN, 9) + (f.own ?? grin(f.mouth)) + eyeset(t, 1.7, f) + '</g>', lip = `<g transform="translate(${n * 38} 0) scale(${1 - Math.abs(n) * .28} 1)">` + stache(f.droop) + browset(f, .94, f.fly ? 1 : 0) + '</g>';
  return D(CLOTH + ' C112 210 70 200 44 170 H-44 C-70 200 -112 210 -156 182Z', WH, q) + face + D(CLOTH + ' C132 200 106 204 84 196 C100 132 95 60 90 0 C86 -58 60 -86 16 -88 L0 -74 L-16 -88 C-60 -86 -86 -58 -90 0 C-95 60 -100 132 -84 196 C-106 204 -132 200 -156 182Z', WH, q) + P('M-106 30 C-108 86 -118 130 -128 170 M106 30 C108 86 118 130 128 170', STEEL, 6)
    + P('M-118 -80 C-84 -112 84 -112 118 -80', HAIR, 17) + P('M-114 -106 C-80 -139 80 -139 114 -106', HAIR, 17) + lip; };
/** التاجر: رأس الاستوديو نفسه بلحيته، وقبعة خضراء واجهتها كريمية. pop يرفع القبعة عن رأسه. */
const PEAKD = 'M-120 -66 C-66 -98 66 -98 120 -66 C132 -50 116 -40 100 -46 C52 -66 -52 -66 -100 -46 C-116 -40 -132 -50 -120 -66Z';
const cap = D('M-109 -70 C-116 -156 -64 -190 0 -190 C64 -190 116 -156 109 -70Z', GREEN) + D('M-62 -76 C-62 -152 -42 -182 0 -182 C42 -182 62 -152 62 -76Z', CREAM) + C(0, -190, 11, GREEN) + D(PEAKD, GREEN) + D(PEAKD, NAVY, 'opacity=".3"');
const boss = (t: number, f: Face = {}, up = 0, tip = 0) => { const m = f.mouth === 'beam' ? 'grin' : f.mouth === 'flat' ? 'smile' : f.mouth || 'smile'; return head(t, {x: f.x, y: f.y, eyes: f.eyes === 'half' || f.eyes === 'wink' ? 'dot' : f.eyes === 'shut' ? 'calm' : f.eyes, mouth: m, brow: f.fly ? -1 : f.brow}) + G(0, -up, cap, 1, tip) + (f.fly ? browset(f, 1.18, 1) : ''); };

/* ─── الأجسام: القدمان على الصفر، والكتفان عند ٣٥٦، ومركز الوجه عند ٤٩٢ ─── */
type Arm = {to: Pt; q?: number; hand?: string; ha?: number; hk?: number};
type Pose = {f?: Face; tilt?: number; l?: Arm; r?: Arm; under?: string; walk?: number; legs?: string; up?: number; tip?: number; sq?: number; flap?: number};
type Kit = {col: string; line?: string; body: string | ((t: number, o: Pose) => string); leg?: string; shoe: string; robe?: boolean; head: (t: number, o: Pose) => string; link?: string};
const elbow = (s: number, [x, y]: Pt, q?: number) => { const x0 = s * 82, y0 = -352, dx = x - x0, dy = y - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, h = q ?? 1.3 * Math.sqrt(Math.max(300, 12200 - L * L / 4)) * (s * nx + .8 * ny >= 0 ? 1 : -1); return `M${x0} ${y0} Q${((x0 + x) / 2 + nx * h).toFixed(1)} ${((y0 + y) / 2 + ny * h).toFixed(1)} ${x} ${y}`; };
/** ذراع من الكتف إلى المعصم بكمّها، وعليها كفّها. */
const arm = (k: Kit, s: number, a: Arm) => { const d = elbow(s, a.to, a.q), z = on(d, 1); return (k.line ? P(d, k.line, 58) : P(d, NAVY, 57, 'opacity=".18"')) + P(d, k.col, 46) + G(a.to[0], a.to[1], a.ha === undefined && Math.abs(z.a) > 90 ? `<g transform="scale(1 -1)">${a.hand ?? C(6, 0, 27, SKIN)}</g>` : a.hand ?? C(6, 0, 27, SKIN), a.hk ?? 1, a.ha ?? z.a) + (k.link ? G(a.to[0], a.to[1], R(-26, -26, 22, 52, 6, WH, k.line ? rim(6, k.line) : '') + C(-15, 0, 6, k.link), 1, z.a) : ''); };
const REST = (s: number): Arm => ({to: [s * 128, -166]});
const man = (t: number, k: Kit, o: Pose = {}) => { const {walk = 0, under = ''} = o, a = walk * 16 * sin(t, 1.7), bob = -walk * 7 * Math.abs(sin(t, 1.7)), arms = (u: boolean) => (['l', 'r'] as const).filter((q) => under.includes(q) === u).map((q) => arm(k, q === 'l' ? -1 : 1, o[q] || REST(q === 'l' ? -1 : 1))).join('');
  return (o.legs ?? (k.robe ? two.map((s) => G(s * 44 + s * a * .8, -Math.max(0, s * a) * .5, k.shoe)).join('') : two.map((s) => G(s * 40, -200, P('M0 0 V160', k.leg || NAVY, 56) + G(0, 200, k.shoe), 1, s * a)).join('')))
    + G(0, bob, arms(true) + R(-29, -446, 58, 62, 18, NECK) + (typeof k.body === 'string' ? k.body : k.body(t, o)) + `<g transform="translate(0 -492) rotate(${o.tilt || 0}) scale(${(.7 * (1 - (o.sq || 0))).toFixed(3)} ${(.7 * (1 + (o.sq || 0) * .6)).toFixed(3)})">` + k.head(t, o) + '</g>' + arms(false)); };
const sandal = R(-30, -30, 60, 30, 14, SKIN) + P('M-24 -19 Q0 -32 24 -19', BARK, 10) + R(-35, -9, 70, 11, 5, BARK);
const kicks = inked((c, x) => R(-32, -34, 64, 32, 15, c, x), WH, 10) + P('M-10 -26 H10 M-11 -17 H11', STEEL, 4);
const VEST = 'M-97 -322 C-97 -374 -72 -398 -40 -405 L0 -318 L40 -405 C72 -398 97 -374 97 -322 L105 -190 C60 -168 22 -160 0 -150 C-22 -160 -60 -168 -105 -190Z';
const HERO: Kit = {col: WH, line: NAVY, link: GOLD, robe: true, shoe: sandal, head: (t, o) => cust(t, {mouth: 'beam', ...o.f}),
  body: (t, o) => { const w = (o.flap || 0) * 26 * Math.sin(t * 14), z = (o.flap || 0) * 20 * Math.sin(t * 14 + 1.3); return D(`M-96 -326 C-96 -392 -54 -410 0 -410 C54 -410 96 -392 96 -326 L${116 + w} ${-30 + z} C${60 + w} ${-14 + z} ${-60 + w} ${-14 - z} ${-116 + w} ${-30 - z}Z`, WH, rim(9)) + P('M-46 -40 V-132 M48 -40 V-110 M0 -28 V-96', STEEL, 6) + D('M-38 -408 L0 -330 L38 -408Z', WH) + P('M0 -392 V-330', STEEL, 5) + D(VEST, BLUE) + P('M0 -314 V-156', NAVY, 5, 'opacity=".5"') + [-290, -248, -206].map((y) => C(13, y, 6, GOLD)).join('') + P('M42 -330 H74', NAVY, 5, 'opacity=".5"') + D('M46 -332 L52 -354 L60 -340 L70 -352 L72 -332Z', WH); }};
const KEEP: Kit = {col: GREEN, line: NAVY, leg: BARK, shoe: kicks, head: (t, o) => boss(t, o.f, o.up, o.tip),
  body: (t, o) => { const f = o.flap || 0, w = f * 26 * Math.sin(t * 13), z = f * 22 * Math.sin(t * 13 + 1.4); return D('M-100 -172 V-330 C-100 -394 -56 -412 0 -412 C56 -412 100 -394 100 -330 V-172Z', GREEN, rim(9)) + D('M-36 -412 L0 -364 L36 -412Z', WH) + D(`M-70 -190 V-318 H70 V-190 C${70 + f * 20} -160 ${70 + w} -150 ${72 + w} ${-120 + z} C${40 + w} ${-108 - w * .6} ${-40 + w} ${-108 + w * .6} ${-70 + w} ${-120 - z} C${-70 + w} -150 ${-70 - f * 14} -160 -70 -190Z`, CREAM, rim(7)) + P('M-60 -314 L-48 -398 M60 -314 L48 -398', NAVY, 21) + P('M-60 -314 L-48 -398 M60 -314 L48 -398', CREAM, 13) + R(-38, -256, 76, 54, 10, 'none', `stroke="${STEEL}" stroke-width="6"`); }};
const hero = (t: number, o: Pose = {}) => man(t, HERO, o);
const keeper = (t: number, o: Pose = {}) => man(t, KEEP, o);

/* ─── صندوق البريد وكمّه: المرساة وسط الفتحة ─── */
/** الصندوق الذهبي على الجدار: [خلف الكمّ، أمامه]. open يرفع غطاء الفتحة من ٠ إلى ١. */
const FLAP = (k: number) => { const y = lerp(26, -58, k), w = lerp(70, 84, k); return D(`M-70 -36 H70 L${w} ${y} Q0 ${y + 10 * (1 - 2 * k)} ${-w} ${y}Z`, RUST, rim(7)) + (k < .5 ? P(`M-26 ${-8 + 4 * k} H26`, GOLD, 8) : P(`M-60 ${y + 10} H60`, GOLD, 6)); };
const postbox = (k = 0): [string, string] => [D('M-104 178 V-66 C-104 -122 -64 -142 0 -142 C64 -142 104 -122 104 -66 V178 Q104 190 92 190 H-92 Q-104 190 -104 178Z', GOLD, rim(9)) + D('M104 -66 V178 Q104 190 92 190 H66 V-124 C90 -114 104 -96 104 -66Z', RUST, 'opacity=".55"') + P('M-70 -84 C-62 -112 -32 -118 0 -118', WH, 9, 'opacity=".6"') + R(-72, -36, 144, 66, 14, HAIR, rim(6)) + G(0, 104, R(-46, -30, 92, 62, 8, WH, rim(6)) + P('M-42 -24 L0 8 L42 -24', NAVY, 6)), FLAP(k)];
const cuff = (w: number) => R(-32, -w / 2 - 9, 38, w + 18, 11, WH, rim(8)) + C(-13, 0, 8, GOLD);
/** الكمّ المرجاني على مسار d من الفتحة، وفي طرفه القفّاز بزاوية ha. */
const limb = (col: string, fold: string, d: string, hand: string, ha?: number, hk = 1, w = 64, folds = [.3, .46, .62, .78], cloth = '') => { const z = on(d, 1); return (cloth || cord(d, w, col) + folds.map((k) => { const q = on(d, k); return G(q.x, q.y, P(`M-7 ${-w * .46} Q9 0 -5 ${w * .4}`, fold, 6), 1, q.a); }).join('')) + G(z.x, z.y, G(4, 0, hand, hk, (ha ?? z.a) - z.a) + cuff(w), 1, z.a); };
/** خطّ موازٍ للمسار d على بُعد off من وسطه: للظلّ والخياطة. */
const beside = (d: string, off: number, n = 34) => Array.from({length: n + 1}, (_, i) => { const q = on(d, i / n), a = q.a * Math.PI / 180; return `${i ? 'L' : 'M'}${(q.x - off * Math.sin(a)).toFixed(1)} ${(q.y + off * Math.cos(a)).toFixed(1)}`; }).join(' ');
/** قماش كمّ البوّاب: مرجاني بظلّ على بطنه وخياطة بيضاء على ظهره، وثنيات قصيرة عند الكوع وحده، وشريطان ذهبيان قبل الكفّة. بلا ثنيات = قصّة مستقيمة تكمل ما تحتها. */
const fabric = (c: Ctx, d: string, w: number, ks: number[] = [], o = 13, bands = 0, m = 1) => { let L = 0, q0 = on(d, 0); for (let i = 1; i <= 24; i++) { const q = on(d, i / 24); L += Math.hypot(q.x - q0.x, q.y - q0.y); q0 = q; }
  return (ks.length ? cord(d, w, c.p.pop, o) : B(d, NAVY, w + o) + B(d, c.p.pop, w)) + B(beside(d, w * .34), c.p.deep, w * .32, 'opacity=".42"') + B(beside(d, m * w * .3), WH, w * .075, `stroke-dasharray="${(w * .22).toFixed(1)} ${(w * .16).toFixed(1)}"`)
    + ks.map((k) => { const q = on(d, k), v = ((on(d, Math.min(1, k + .05)).a - on(d, Math.max(0, k - .05)).a + 540) % 360) - 180, i = v < 0 ? -1 : 1; return Math.abs(v) < 8 ? '' : G(q.x, q.y, P(`M0 ${i * w * .44} Q${w * .12} ${i * w * .26} ${w * .02} ${i * w * .04}`, c.p.deep, w * .1), 1, q.a); }).join('')
    + (bands && (L > w * 3 || !ks.length) ? [.78, 1.06].map((m) => { const q = on(d, 1 - m * w / L); return G(q.x, q.y, B(`M0 ${-w / 2 - 2} V${w / 2 + 2}`, NAVY, w * .2) + B(`M0 ${-w / 2} V${w / 2}`, GOLD, w * .11), 1, q.a); }).join('') : ''); };
const sleeve = (c: Ctx, d: string, hand: string, ha?: number, hk = 1, w = 64, folds: number[] = [.3, .46, .62, .78], m = 1) => limb(c.p.pop, c.p.deep, d, hand, ha, hk, w, folds, fabric(c, d, w, folds, 13, 1, m));
/** هدف اليد داخل جسم مائل: الكتف S في المشهد، وميل الجسم be، ومقاسه k، وpx موضع الكتف في الجسم. */
const reach = (S: Pt, W: Pt, be: number, k: number, px = 0): Pt => { const x = (W[0] - S[0]) / k, y = (W[1] - S[1]) / k, a = -be * Math.PI / 180; return [px + x * Math.cos(a) - y * Math.sin(a), -352 + x * Math.sin(a) + y * Math.cos(a)]; };

/* ─── ما تعلّق على الذراع: المرساة نقطة التعليق على أعلى الذراع ─── */
const umbrella = D('M-15 92 C-46 120 -42 236 -10 316 L0 344 L10 316 C42 236 46 120 15 92Z', GREEN, rim(8)) + D('M-5 96 C-22 130 -18 250 0 330 C18 250 22 130 5 96Z', WH) + P('M-34 176 Q0 196 34 176', NAVY, 8) + P('M0 340 V362', STEEL, 9) + P('M-44 26 V-2 C-44 -44 0 -44 0 -2 V96', NAVY, 23) + P('M-44 26 V-2 C-44 -44 0 -44 0 -2 V96', BARK, 14);
/** fly يرفع الكمّين جناحين. */
const coat = (sw = 0, fly?: number) => P('M-15 34 V-6 C-15 -34 15 -34 15 -6 V34', NAVY, 17) + P('M-15 34 V-6 C-15 -34 15 -34 15 -6 V34', BARK, 9) + two.map((q) => G(q * 66, 84, P('M0 0 V166', NAVY, 57) + P('M0 0 V166', KRAFT, 46) + R(-26, 150, 52, 34, 9, BARK), 1, fly === undefined ? -q * 13 + sw : -q * (100 + fly))).join('') + D('M-30 30 C-58 38 -80 50 -86 70 L-100 336 Q0 356 100 336 L86 70 C80 50 58 38 30 30 Q0 44 -30 30Z', KRAFT, rim(8)) + P('M0 120 V338', NAVY, 5, 'opacity=".45"') + D('M-30 30 L-46 78 L-24 86 L0 150 V44 Q-16 40 -30 30Z M30 30 L46 78 L24 86 L0 150 V44 Q16 40 30 30Z', TAPE, rim(5)) + [178, 232].map((y) => two.map((q) => C(q * 26, y, 9, BARK)).join('')).join('') + P('M-78 236 H-48 M48 236 H78', NAVY, 6, 'opacity=".5"');
const bag = (c: Ctx) => P('M-36 92 V0 C-36 -42 36 -42 36 0 V92', NAVY, 21) + P('M-36 92 V0 C-36 -42 36 -42 36 0 V92', c.p.soft, 11) + D('M-70 84 H70 L80 236 H-80Z', WH, rim(8)) + D('M42 84 H70 L80 236 H48Z', c.p.soft) + C(-10, 158, 30, BLUE) + D('M-10 174 C-32 160 -24 142 -10 152 C4 142 12 160 -10 174Z', WH);
/* ─── القطّ: وجه قطّ الاستوديو نفسه ─── */
type Mew = 'nap' | 'wide' | 'joy' | 'look';
const mew = (e1: Mew = 'nap', lx = 0, ly = 0) => D('M-60 -22 L-54 -88 L-10 -50Z M60 -22 L54 -88 L10 -50Z', GOLD, rim(7)) + D('M-49 -40 L-46 -70 L-25 -50Z M49 -40 L46 -70 L25 -50Z', RUST) + el(0, 0, 68, 56, GOLD, rim(7)) + D('M-56 -22 L-52 -60 L-14 -50Z M56 -22 L52 -60 L14 -50Z', GOLD) + P('M-14 -50 v16 M2 -53 v21 M18 -50 v16', RUST, 9)
  + (e1 === 'nap' ? P('M-46 -8 q15 14 30 0 M16 -8 q15 14 30 0', HAIR, 8) : e1 === 'joy' ? P('M-46 -2 q15 -17 30 0 M16 -2 q15 -17 30 0', HAIR, 8) : two.map((q) => C(q * 31, -8, e1 === 'wide' ? 20 : 16, WH) + C(q * 31 + lx * 7, -8 + ly * 6, e1 === 'wide' ? 8 : 9, HAIR)).join('')) + el(0, 25, 33, 20, WH) + D('M-10 12 H10 L0 24Z', HAIR) + (e1 === 'wide' ? el(0, 36, 8, 9, HAIR) : P('M-12 30 q6 9 12 0 q6 9 12 0', HAIR, 5)) + P('M36 22 l38 -8 M36 32 l38 5 M-36 22 l-38 -8 M-36 32 l-38 5', HAIR, 4, 'opacity=".55"');
/** القطّ مرمياً على الذراع نايماً: المرساة أعلى الذراع تحت بطنه. */
const lazy = (t: number) => { const br = 2.5 * sin(t, .5); return P('M84 -26 C132 -14 126 66 112 128 C106 152 118 164 130 160', NAVY, 37) + P('M84 -26 C132 -14 126 66 112 128 C106 152 118 164 130 160', GOLD, 24) + P('M118 40 l14 3 M112 104 l14 3', RUST, 9) + D(`M-88 10 C-106 ${-62 - br} -46 ${-84 - br} 12 ${-84 - br} C82 ${-84 - br} 116 -46 104 10Z`, GOLD, rim(8)) + P(`M8 ${-78 - br} v26 M42 ${-74 - br} v28 M74 -60 v24`, RUST, 12) + [[-44, 92], [-8, 84], [52, 88], [84, 80]].map(([x, h], i) => { const q = `M${x} -8 V${h}`; return P(q, NAVY, 41) + P(q, i % 2 ? RUST : GOLD, 28) + P(`M${x - 5} ${h + 5} v6 M${x + 6} ${h + 5} v6`, HAIR, 4); }).join('') + G(-84, -34 + br * .4, mew('nap'), .98, -9); };

/* ─── المتجر ─── */
const awning = (x: number, y: number, w: number, h: number, n: number, t = 0, flap = 0) => { const q = w / n, L = (i: number) => h + flap * 16 * Math.sin(t * 9 + i * .9); return R(x, y + 6, w, h + 26, 0, NAVY, 'opacity=".22"') + Array.from({length: n}, (_, i) => D(`M${x + i * q} ${y} H${x + (i + 1) * q + .6} V${y + L(i + 1)} A${q / 2} ${q / 2.5} 0 0 1 ${x + i * q} ${y + L(i)}Z`, i % 2 ? WH : GREEN)).join('') + R(x - 14, y - 20, w + 28, 26, 8, CREAM, rim(6)); };
/** باب المتجر: المرساة وسط عتبته. word كلمة الترحيب على زجاجه. */
const door = (c: Ctx, w: number, h: number, lit: string, word = '') => R(-w / 2, -h, w, h, 8, WOOD, rim(9)) + R(-w / 2 + 24, -h + 26, w - 48, h - 200, 6, lit) + D(`M${-w / 2 + 24} ${-h + 130} L${w / 2 - 24} ${-h + 40} V${-h + 86} L${-w / 2 + 24} ${-h + 176}Z`, WH, 'opacity=".35"') + R(-w / 2 + 24, -146, w - 48, 118, 6, BARK) + C(w / 2 - 14, -196, 11, GOLD, rim(5)) + (word ? U(c, 0, -h + 250, R(-w / 2 + 6, -38, w - 12, 72, 12, WH, rim(6)) + T(0, 16, word, 46, NAVY)) + P(`M${-w / 2 + 40} ${-h + 214} L0 ${-h + 170} L${w / 2 - 40} ${-h + 214}`, NAVY, 5) : '');
/** الواجهة نفسها في مشاهد الباب: جدار ومظلّة وباب مقفل. */
const facade = (t: number, edge: number, gy: number) => R(-420, 640, 420 + edge, gy - 640, 0, BLUE) + R(-420, gy - 70, 420 + edge, 70, 0, NAVY, 'opacity=".35"') + R(edge - 14, 640, 14, gy - 640, 0, NAVY, 'opacity=".3"') + awning(-420, 640, 420 + edge + 44, 96, 9, t);

/* ─── ٠ · يده معلّقة، والشارع يعلّق عليها ─── */
const coatarm: Sc = (c) => { const {t} = c, a = Math.min(c.at('معلّق|hanging', 1), c.d - 1.75), L = [a, a + .28, a + .56, a + .92], gy = 1386, k = 1.2, hx = 952, ay = gy - 352 * k;
  const load = L.reduce((q, z, i) => q + (t > z + .16 ? [5, 9, 6, 10][i] : 0) + [16, 24, 18, 26][i] * hop(t, z + .14, .34), 0), wx = -470, line = (x: number) => ay + load * k * (1 - (x - (hx + wx * k)) / ((-82 - wx) * k)) - 27;
  const land = (i: number, x: number, s: string, sc: number) => { const z = L[i], q = cl((t - z) / .2); return t < z ? '' : G(x, lerp(line(x) - 150, line(x), q * q), s, sc * lerp(.4, 1, e(t, z, .13)), (q < 1 ? 8 : 0) + 9 * wob(t, z + .2, 1.1, 1.8)); };
  const asleep = t > L[3] + .7, look: Face = t < a ? {x: -.9, y: .1, brow: .3} : t < L[3] + .5 ? {x: -.9, y: .7, brow: .7, lift: 5} : {x: -.3, y: 0, brow: .5, lift: 4};
  let o = P(`M-80 ${gy + 5} H1160`, c.p.soft, 12) + G(566 + 8 * t, 716, D('M-92 40 a46 46 0 0 1 4 -92 a66 66 0 0 1 122 -14 a52 52 0 0 1 60 106Z', BLUE)) + [[-60, 0], [-14, .4], [34, .75], [72, .2]].map(([x, p]) => { const q = (t * .9 + p) % 1; return P(`M${566 + 8 * t + x - 8 * q} ${772 + 92 * q} l-4 20`, c.p.soft, 6, `opacity="${(Math.sin(q * Math.PI) * .9).toFixed(2)}"`); }).join('');
  o += facade(t, 252, gy) + G(-32, 960, postbox(0).join(''), .78) + G(154, gy, door(c, 172, 560, '#24476F', c.S('أهلاً', 'Hello')));
  o += el(hx, gy + 4, 170, 13, NAVY, 'opacity=".4"') + G(hx, gy, hero(t, {tilt: 2 * sin(t, .5), f: {...look, mouth: 'beam'}, r: {to: [112, -172]}, l: {to: [wx, -352 + load], q: 0, hand: offer(), hk: .95}}), k);
  o += land(0, 424, umbrella, .92) + land(2, 520, bag(c), .84) + land(1, 646, coat(5 * wob(t, L[1] + .2, 1.2, 1.6)), .88) + land(3, 800, lazy(t), .84);
  if (t > L[0] + .3) o += [0, 1, 2].map((i) => { const q = (t * 1.3 + i / 3) % 1; return el(424 + [-14, 10, 0][i], lerp(1246, gy - 6, q * q), 5, 8, c.p.soft, `opacity="${(1 - q * .4).toFixed(2)}"`); }).join('') + el(424, gy - 1, 60 * cl((t - L[0]) / 1.2), 7, c.p.soft);
  if (asleep) o += [0, 1, 2].map((i) => U(c, 704 - i * 30, 846 - i * 50, T(0, 0, 'Z', 36 + i * 12, WH), cl((t - L[3] - .7 - i * .2) / .3), 8 * sin(t, .5, i))).join('');
  return M(c, o); };

/* ─── ١ · الابتسامة نفسها بعد يوم، وتحتها دعامات، والقطّ يجرّب الدعامة بكفّه فتنزلق ─── */
/** دعامة مائلة كدعامات الجدران القديمة: القاعدة عند الصفر ورأسها عند (x,y). */
const brace = (x: number, y: number, w = 40) => { const L = Math.hypot(x, y), a = Math.atan2(y, x) * 180 / Math.PI + 90; return G(0, 0, R(-w / 2, -L, w, L, 5, WOOD, rim(9)) + R(w / 2 - 11, -L + 4, 11, L - 8, 0, BARK, 'opacity=".7"') + P(`M-6 ${-L * .3} v-34 M-8 ${-L * .72} v-26`, BARK, 5) + R(-w / 2 - 16, -L - 18, w + 32, 30, 8, KRAFT, rim(9)), 1, a); };
const tiredsmile: Sc = (c) => { const {t} = c, m = c.at('مدّ|held', 1.3), n = c.at('وللحين|still', 2.6), a = Math.min(c.at('واقف|standing', 3.1), c.d - 1.15), K = 2.24, fx = 540, fy = 996, py = 1336, sh = 1.6 * Math.sin(t * 40) * (t > n - .6 && t < a ? 1 : .35);
  const sag = b(t, a + .1, .45), pull = hop(t, m, .5), L: Pt = [lerp(-76, -62, sag), lerp(66 - 5 * pull + sh, 108, sag)], Rr: Pt = [76, 66 - 5 * pull - sh];
  const lipS = `M${L[0]} ${L[1]} Q${lerp(0, 6, sag)} ${90 + 6 * sag} ${Rr[0]} ${Rr[1]} Q66 122 6 127 Q${-56} ${lerp(126, 128, sag)} ${L[0]} ${L[1]}Z`;
  const own = D(lipS, WH, rim(8, HAIR)) + P(`M${L[0] + 8} ${L[1] + 14 - 8 * sag} Q4 ${113 + 2 * sag} ${Rr[0] - 8} ${Rr[1] + 15} M-26 ${88 + 8 * sag} V121 M6 91 V126 M38 86 V120`, ASH, 3.6);
  const cin = Math.min(m + (a - m) * .34, 1.95), test = a - .66, near = t > cin + .2;
  const day = cl(t / 1.5), sy = lerp(1420, 742, e(t, .1, 1.5)), my = lerp(760, 1420, day * day);
  let o = C(540, 1000, 392, MIST) + (day < 1 ? G(92, my, D('M18 -62 A62 62 0 1 0 62 26 A50 50 0 1 1 18 -62Z', c.p.soft), 1.25, -18) : '') + G(1004, sy, Array.from({length: 10}, (_, i) => G(0, 0, R(-8, -124, 16, 34, 8, GOLD), 1, i * 36 + t * 14)).join('') + C(0, 0, 74, GOLD));
  const tired: Face = {eyes: 'half', x: near ? -.74 : .1 * Math.sin(t * 1.3), y: t > a + .1 ? .75 : near ? .5 : .1, own, droop: sag, brow: lerp(.4, 1.3, sag) + .3 * hop(t, n, .3) + .5 * hop(t, test + .1, .4), lift: 2 + 4 * hop(t, n + .2, .25)};
  o += `<clipPath id="fh-bust"><rect x="-120" y="560" width="1320" height="${py - 540}"/></clipPath><g clip-path="url(#fh-bust)">` + G(fx, fy, cust(t + 2, tired) + P('M-62 26 q20 13 40 1 M24 27 q20 12 40 -1', TAN, 5), K, -1.2 * sag + .3 * Math.sin(t * 3));
  // القطّ يطلع من ورا اللوح، يلمس الدعامة مرّة، ثم مرّة ثانية، ثم ينزل تحت قبل أن تطيح عليه
  if (t > cin) { const Z = 1.42, duck = io(t, a + .02, .2), up = b(t, cin, .34) * (1 - duck) + .84 * b(t, a + .74, .34), cx = 70, cy = py + 400 - 308 * up, push = Math.max(hop(t, test - .06, .4), io(t, a - .3, .22) * (1 - io(t, a + .02, .14))), px = lerp(126, 232, push) + 20 * hop(t, a - .08, .2), qy = lerp(1350, 1262, push);
    const mood: Mew = t > a - .02 ? 'wide' : t > test - .3 && t < test - .14 ? 'nap' : 'look';
    o += `<g transform="translate(${cx} ${cy.toFixed(1)}) scale(${-Z} ${Z}) rotate(${(-4 * push).toFixed(2)})">${sit(t, mew(mood, t < test - .14 ? -1 : -.8, t < test - .14 ? -.9 : t > a ? -.6 : .7), 0, 1)}</g>`;
    if (push > .02) { const d = `M${cx + 44} ${cy - 118} Q${lerp(cx + 60, 168, push)} ${lerp(cy - 60, 1226, push)} ${px} ${qy}`; o += P(d, NAVY, 54) + P(d, GOLD, 37) + C(px, qy, 26, GOLD, rim(9)) + C(px, qy, 26, GOLD) + P(`M${px + 4} ${qy - 9} h14 M${px + 4} ${qy + 7} h14`, HAIR, 4.5); } }
  o += '</g>';
  const q = ((t - .3) / 1.9) % 1, drop = (z: number, x0: number, x3: number, y0: number, s: number, dy = 236) => z <= 0 || z >= 1 ? '' : G(fx + lerp(x0, x3, io(z, .5, .5)), fy + y0 + dy * z * z, D('M0 -30 C18 -4 24 8 24 20 A24 24 0 0 1 -24 20 C-24 8 -18 -4 0 -30Z', c.p.soft, rim(6)) + P('M-10 18 q2 12 12 12', WH, 5), s * Math.min(1, z * 6, (1 - z) * 6));
  o += t > .3 ? drop(q, 0, 2, -166, .98, 96) + drop(((t + .6) / 1.9) % 1, -170, -178, -64, .74, 200) + drop(((t + 1.35) / 1.9) % 1, 172, 178, -64, .74, 170) : '';
  // الدعامة اليمنى ثابتة، واليسرى تنزلق وتنام على اللوح
  const s1 = cl((t - a) / .34), fall = s1 * s1, tr = 2 * Math.sin(t * 40) * (t > n - .6 && t < a ? 1 : 0);
  o += G(fx + 316, py, brace(-142 + tr, -196 - 4 * pull)) + G(lerp(fx - 316, fx - 330, fall), py - 6 * fall, G(0, 0, brace(142 + tr + 11 * wob(t, test + .12, .5, 3), -196 - 4 * pull), 1, -lerp(0, 121, fall) + 5 * wob(t, a + .34, .5, 3)));
  o += R(-80, py, 1240, 44, 0, WOOD, rim(9)) + R(-80, py + 26, 1240, 18, 0, BARK, 'opacity=".75"') + [60, 470, 640, 1020].map((x) => C(x, py + 14, 6, NAVY, 'opacity=".55"')).join('');
  if (t > a + .3) o += [-1, 1].map((q2) => { const z = cl((t - a - .3) / .6); return [0, 1, 2].map((i) => C(150 + q2 * (40 + i * 46 * z), py - 12 - 26 * z - i * 7, (17 - i * 3) * (1 - z), ASH)).join(''); }).join('');
  return M(c, o); };

/** القطّ جالساً ينظر: المرساة على الأرض. paw من ٠ إلى ١ يرفع كفّه. */
const sit = (t: number, face: string, paw = 0, wagk = 1) => { const tail = `M40 -26 C96 -20 ${118 + 10 * wagk * sin(t, .9)} -70 ${96 + 16 * wagk * sin(t, .9)} -128`; return P(tail, NAVY, 38) + P(tail, GOLD, 25) + D('M-62 0 C-82 -74 -46 -146 0 -148 C46 -146 82 -74 62 0Z', GOLD, rim(8)) + el(0, -52, 34, 46, WH) + P('M52 -78 l-20 5 M58 -50 l-20 4 M-52 -78 l20 5 M-58 -50 l20 4', RUST, 9) + [-1, 1].map((q) => paw && q < 0 ? '' : R(q * 26 - 21, -30, 42, 32, 15, GOLD, rim(7)) + P(`M${q * 26 - 6} -8 v7 M${q * 26 + 7} -8 v7`, HAIR, 4)).join('') + G(0, -176, face, .95) + (paw ? (() => { const x = -76 - 8 * paw, y = lerp(-40, -128, paw), d = `M-34 -84 Q-80 -70 ${x} ${y}`; return P(d, NAVY, 41) + P(d, GOLD, 28) + C(x, y, 19, GOLD, rim(7)) + C(x, y, 19, GOLD); })() : ''); };
/** صرصور الليل وكمانه: المرساة تحت قدميه. bow حركة القوس. */
const cricket = (t: number, play: number) => { const bw = play * 26 * Math.sin(t * 7.5); return P('M-8 -124 C-22 -160 -46 -166 -58 -152 M12 -126 C24 -164 50 -168 60 -150', GREEN, 6) + P('M-30 -46 L-56 -78 L-62 0 M22 -44 L44 -74 L52 0', NAVY, 17) + P('M-30 -46 L-56 -78 L-62 0 M22 -44 L44 -74 L52 0', GREEN, 9) + P('M-10 -26 L-14 0 M12 -26 L16 0', GREEN, 9) + el(0, -52, 32, 42, GREEN, rim(6)) + P('M-24 -44 q24 12 48 0 M-20 -28 q20 10 40 0', NAVY, 4, 'opacity=".45"') + C(2, -102, 31, GREEN, rim(6)) + P('M-14 -106 q6 -7 13 0 M8 -106 q6 -7 13 0', HAIR, 5) + P('M-6 -90 q8 8 17 0', HAIR, 5) + D('M-14 -74 L2 -66 L-14 -58Z M20 -74 L4 -66 L20 -58Z', RED)
  + G(26, -66, el(0, 0, 25, 14, WOOD, rim(5)) + el(-20, 0, 14, 10, WOOD, rim(5)) + el(-6, 0, 22, 9, WOOD) + P('M22 0 H54', BARK, 7) + P('M-28 0 H50', WH, 2.5), 1, -24) + G(22, -72, P(`M${-44 + bw} -20 L${46 + bw} 14`, WH, 4) + C(-30 + bw, -15, 8, GREEN), 1, 34); };
const note = (x: number, y: number, k: number, c: string, s = 1) => G(x, y, el(-9, 0, 11, 8, c, 'transform="rotate(-18 -9 0)"') + P('M1 -3 V-44 q3 14 19 17', c, 5.5), s * Math.min(1, k * 5), 10 * Math.sin(k * 9), Math.min(1, (1 - k) * 3));
/** شبّاك المتجر، وهو نفسه نافذة المتصفّح: ثلاث نقاط وشريط، بلا اسم. */
const pane = (w: number, h: number, inner: string, id: string) => R(-w / 2, -h / 2, w, h, 26, CREAM, rim(9)) + `<clipPath id="fh-${id}">` + R(-w / 2 + 14, -h / 2 + 58, w - 28, h - 72, 12, WH) + `</clipPath><g clip-path="url(#fh-${id})">` + inner + '</g>' + [RED, GOLD, GREEN].map((q, i) => C(-w / 2 + 36 + i * 28, -h / 2 + 31, 9.5, q)).join('') + R(-w / 2 + 128, -h / 2 + 16, w - 156, 30, 15, WH);

/* ─── ٢ · يطير فوق الطاولة عشان القطّة ─── */
const counterleap: Sc = (c) => { const {t} = c, up = c.at('تقوم|get', .5), hi = c.at('هلا|welcome', 1.4), web = c.at('الموقع|website', 2.1), z = Math.min(c.at('سكوت|silence', 2.9), c.d - 1.1), tt = Math.min(t, z), gy = 1386, fr = t > z;
  const u = e(tt, Math.min(.2, up - .3), 1.05), bob = 12 * Math.sin(tt * 3.2) * cl((tt - 1) * 2), rot = lerp(-26, -63, u), x = lerp(1000, 900, u), y = lerp(1240, 1146, u) + bob, k = 1.14;
  let o = C(420, 980, 372, BLUE) + P(`M-80 ${gy + 5} H1160`, c.p.soft, 12);
  // الشبّاك وفيه اليد الممدودة
  const lit = cl((t - web) / .25), glowk = 1 + .035 * hop(t, web, .45), sky = R(-300, -200, 600, 400, 0, lit > .5 ? c.p.soft : '#5F86B4');
  o += G(936, 790, (lit ? R(-232, -172, 464, 344, 40, GOLD, `opacity="${(.9 * lit).toFixed(2)}"`) : '') + pane(428, 308, sky + el(-90, 118, 170, 60, GREEN, 'opacity=".55"') + el(150, 124, 150, 56, GREEN, 'opacity=".4"') + G(34, 34, cord('M230 0 H4', 48, WH, 11) + G(4, 0, `<g transform="rotate(180) scale(1 -1)">${offer()}</g>`, .92 + .04 * sin(t, .8)) + R(-6, -30, 24, 60, 6, WH, rim(6)) + C(6, 0, 6, GOLD) + G(74, -22, umbrella, .38, 4 * sin(tt, .5)) + G(134, -22, coat(), .4, -3 * sin(tt, .5)), 1.05), 'pane'), glowk);
  // الرفّ وعليه العازف
  o += R(-80, 846, 382, 18, 0, WOOD, rim(6)) + P('M30 864 v26 M250 864 v26', NAVY, 10) + G(12, 846, R(-34, -84, 68, 84, 10, WH, rim(6)) + R(-38, -98, 76, 20, 6, GOLD, rim(6)) + R(-22, -58, 44, 30, 5, c.p.soft)) + G(-64, 846, R(-30, -112, 60, 112, 8, GREEN, rim(6)) + R(-16, -132, 32, 24, 4, CREAM, rim(5)));
  const cr = b(t, z - .04, .34); if (cr > 0) o += G(150, 846, cricket(t, 1), 1.3 * cr);
  if (fr) o += [0, 1, 2].map((i) => { const q = ((t - z) * .9 + i / 3) % 1, a = (t - z) * .9 + i / 3; return a < i / 3 ? '' : note(262 + 20 * i + 14 * Math.sin(q * 5), 748 - 96 * q, q, i % 2 ? GOLD : WH, 1.05); }).join('');
  // الزائرة على العتبة
  o += R(20, gy - 16, 300, 20, 9, GREEN, rim(6)) + P(`M44 ${gy - 6} H296`, CREAM, 4, 'stroke-dasharray="14 12"') + G(170, gy - 14, sit(t, mew(fr ? 'look' : t > hi - .1 ? 'joy' : 'wide', 1, -.9), 0, fr ? 0 : 1), 1.02);
  // الطاولة
  const ct = R(706, 1132, 460, 258, 0, WOOD, rim(8)) + R(706, 1190, 460, 200, 0, BARK) + [752, 878, 1004].map((q) => R(q, 1216, 104, 142, 8, WOOD, 'opacity=".5"')).join('') + R(680, 1112, 500, 34, 8, TAPE, rim(8)) + G(1066, 1112, D('M-46 0 A46 42 0 0 1 46 0Z', GOLD, rim(6)) + R(-54, -8, 108, 12, 5, RUST, rim(5)) + C(0, -46, 8, GOLD, rim(5)));
  const leg = (q: number, a: number, kn: number) => G(q * 40, -196, P('M0 0 V74', BARK, 56) + G(0, 78, P('M0 0 V74', BARK, 54) + G(0, 112, kicks), 1, kn), 1, a);
  const me = G(x, y, keeper(tt, {flap: .5 + .5 * u, up: 26 * u + 6 * Math.sin(tt * 6), tip: -10 * u, tilt: lerp(20, 47, u), f: {eyes: 'wide', mouth: 'beam', brow: .5, x: fr ? 1 : -.6, y: fr ? -.1 : .7}, legs: leg(-1, 12 + 8 * Math.sin(tt * 5), 34) + leg(1, -16 - 8 * Math.sin(tt * 5), 58), under: 'r', l: {to: [lerp(-150, -214, u), lerp(-300, -510, u)], hand: open(), hk: .92, ha: -22}, r: {to: [lerp(170, 236, u), lerp(-320, -366, u)], hand: open(), hk: .92, ha: 52}}), k, rot);
  o += u < .5 ? me + ct : ct + me;
  if (!fr) o += [0, 1, 2].map((i) => P(`M${lerp(1080, 1010, u) + i * 26} ${1020 - i * 44 + bob} l${70 - i * 6} ${34}`, WH, 8, `opacity="${(.75 * (.6 + .4 * Math.sin(tt * 9 + i * 2))).toFixed(2)}"`)).join('');
  const sp = b(t, hi - .32, .3) * (1 - cl((t - web + .05) / .15));
  if (sp > 0) o += G(150, 676, D('M70 30 L182 66 L112 -14Z', WH) + U(c, c.en ? -14 : 0, 0, (c.en ? R(-165, -58, 330, 116, 44, WH) : R(-146, -58, 292, 116, 44, WH)) + T(0, 21, c.S('يا هلا!', 'Welcome!'), c.en ? 60 : 62, NAVY)), sp);
  return M(c, o); };

/* ─── ٣ · المتجر يلوّح، والكل يلتفت وراه ─── */
/** رأس رجل من الشارع بلا غترة: hair فوقه، وturn يلفّ وجهه. */
const lad = (t: number, f: Face, top: string, spec = '') => { const n = f.turn || 0, near = Math.abs(n) > .3 ? (n < 0 ? 1 : -1) : 0; return two.map((q) => near === -q ? '' : C(q * (97 - 22 * Math.abs(n)), 12, 22, SKIN)).join('') + D(JAW, SKIN) + `<g transform="translate(${n * 44} 0) scale(${1 - Math.abs(n) * .24} 1)">` + two.map((q) => C(q * 66, 46, 18, RED, 'opacity=".16"')).join('') + P(`M${-3 * (n < 0 ? 1 : -1)} -4 q${-15 * (n < 0 ? 1 : -1)} 27 ${7 * (n < 0 ? 1 : -1)} 30`, TAN, 9) + G(0, -26, f.own ?? grin(f.mouth || 'smile')) + eyeset(t, 2.6, f) + browset(f, .86) + spec + '</g>' + `<g transform="translate(${n * 10} 0)">${top}</g>` + (near ? C(near * (97 - 34 * Math.abs(n)), 12, 21, SKIN) + P(`M${near * (97 - 34 * Math.abs(n)) - 6} 6 q10 4 4 15`, TAN, 5) : ''); };
const CROP = D('M-104 -14 C-116 -112 -68 -150 4 -150 C76 -150 114 -110 104 -14 L92 -40 C88 -66 62 -80 20 -84 C-10 -88 -40 -78 -62 -84 C-80 -74 -90 -58 -92 -36Z', HAIR);
const BALD = two.map((q) => D(`M${q * 84} -52 C${q * 112} -50 ${q * 112} -8 ${q * 100} 16 L${q * 88} -4 C${q * 92} -22 ${q * 90} -36 ${q * 84} -52Z`, LEAD)).join('');
const SPECS = two.map((q) => C(q * 42, -12, 34, 'none', `stroke="${NAVY}" stroke-width="8"`)).join('') + P('M-10 -14 Q0 -20 10 -14', NAVY, 8);
/** رجل من الشارع بلون قميص وبنطال. */
const walker = (shirt: string, leg: string, hd: (t: number, f: Face) => string, neck = WH): Kit => ({col: shirt, line: NAVY, leg, shoe: kicks, head: (t, o) => hd(t, o.f || {}), body: D('M-100 -172 V-330 C-100 -394 -56 -412 0 -412 C56 -412 100 -394 100 -330 V-172Z', shirt, rim(9)) + D('M-36 -412 L0 -372 L36 -412Z', neck) + P('M0 -368 V-180', NAVY, 5, 'opacity=".35"') + R(-104, -190, 208, 20, 6, NAVY)});
const MANA = walker(GOLD, BLUE, (t, f) => lad(t, f, CROP)), MANB = walker(STEEL, BARK, (t, f) => lad(t, f, BALD, SPECS));
/** حمامة من الجنب تنظر لليسار: المرساة على الأرض. */
const pigeon = (nod = 0) => P('M-8 -26 V0 M14 -26 V0 M-20 0 H0 M2 0 H22', RED, 6) + D('M-46 -84 C-40 -30 40 -8 96 -40 L118 -58 C84 -64 66 -92 26 -98 C0 -102 -30 -100 -46 -84Z', LEAD, rim(7)) + D('M-4 -76 C22 -96 62 -78 88 -52 C54 -44 16 -46 -4 -76Z', STEEL) + G(-34, -88, D('M-26 14 C-30 -20 -26 -52 0 -54 C26 -52 26 -18 22 18Z', GREEN, rim(7)) + C(-4, -46, 25, LEAD, rim(7)) + D('M-22 14 C-26 -14 -24 -26 -20 -34 H18 C24 -14 22 0 20 14Z', GREEN) + D('M-26 -50 L-50 -40 L-26 -36Z', GOLD, rim(5)) + C(-10, -50, 8, WH) + C(-12, -50, 4, HAIR), 1, -10 * nod);
const whomewave: Sc = (c) => { const {t, S} = c, f = c.at('ينسى|forgets', 1.4), w = c.at('تلوّح|wave', 2.7), lk = c.at('يلتفت|looks', 4), bh = Math.min(c.at('وراه|behind', 5), c.d - 1.15), gy = 1386;
  const wave = cl((t - w) / .25), soft = c.p.soft; let o = [[60, 300, 150], [330, 380, 190], [560, 250, 160], [760, 420, 170], [930, 310, 200], [-60, 400, 130]].map(([x, h, q]) => R(x, gy - h, q, h, 0, MIST) + [0, 1, 2].map((j) => [0, 1].map((i) => R(x + q * (.2 + i * .38), gy - h + 34 + j * 78, q * .2, 40, 3, WH, 'opacity=".6"')).join('')).join('')).join('') + R(-420, gy - 58, 1960, 62, 0, ASH) + P(`M-80 ${gy + 5} H1160`, NAVY, 12);
  // الجدار الفاضي
  o += R(1096, gy - 420, 230, 366, 0, soft, rim(8)) + [0, 1, 2, 3].map((j) => P(`M${1124 + (j % 2) * 26} ${gy - 352 + j * 74} h36`, WH, 8)).join('');
  // المتجر يميل ويرفرف بمظلّته
  const lean = -4 - 6 * io(t, .2, .9) - 2 * wave + (wave ? 3.2 * Math.sin(t * 15) * wave : 1.2 * Math.sin(t * 4)), look: Pt = t > f && t < f + .9 ? [0, -1] : [1, .1], fade = 1 - cl((t - f) / .5), flap = lerp(6, 40, wave);
  const cloth = Array.from({length: 8}, (_, i) => { const q = 396 / 8, x = -198 + i * q, y = (j: number) => 104 + flap * Math.sin(t * (wave ? 17 : 5) + j * 1.15); return D(`M${x} 0 H${x + q + .6} V${y(i + 1)} A${q / 2} ${q / 2.4} 0 0 1 ${x} ${y(i)}Z`, i % 2 ? WH : GREEN); }).join('');
  o += `<g transform="translate(108 ${gy}) skewX(${lean.toFixed(2)})">` + R(-172, -646, 344, 646, 8, BLUE, rim(9)) + R(-190, -676, 380, 40, 8, CREAM, rim(8)) + two.map((q) => R(q * 74 - 52, -604, 104, 112, 46, WH, rim(8)) + C(q * 74 + look[0] * 20, -546 + look[1] * 24, 25, NAVY) + C(q * 74 + look[0] * 20 + 8, -556 + look[1] * 24, 8, WH) + G(q * 74, -622 - 10 * wave, P('M-34 0 Q0 -18 34 0', CREAM, 13), 1, q * (wave ? -8 : 8))).join('')
    + D('M-96 0 V-150 C-96 -196 96 -196 96 -150 V0Z', HAIR, rim(8)) + R(-60, -96, 120, 96, 6, WOOD, rim(7)) + C(38, -48, 8, GOLD) + D('M-78 -150 C-70 -178 70 -178 78 -150 L70 -132 H-70Z', WH)
    + R(-166, -470, 332, 100, 14, CREAM, rim(8)) + U(c, 0, -400, T(0, 0, S('متجرك', 'Your shop'), c.en ? 58 : 66, NAVY), 1, 0, fade) + (fade < .5 ? P('M-60 -420 h22 M-12 -420 h22 M36 -420 h22', STEEL, 9) : '') + G(0, -356, R(-212, -12, 424, 30, 8, CREAM, rim(7)) + G(0, 14, cloth), 1, wave * 7 * Math.sin(t * 15 + .6)) + '</g>';
  if (wave) o += [0, 1, 2].map((i) => P(`M${404 + i * 24} ${1010 - i * 16} q${26 + i * 6} ${40 + i * 10} 0 ${84 + i * 24}`, GREEN, 9, `opacity="${(.45 + .5 * Math.sin(t * 15 + i)).toFixed(2)}"`)).join('');
  // أيام تطير
  if (t < w) o += [0, 1, 2, 3].map((i) => { const z = (t - .1 - i * .34) / 1.5; return z <= 0 || z >= 1 ? '' : G(lerp(1190, 300, z), 706 + 26 * (i % 3) + 34 * Math.sin(z * 9 + i), R(-34, -36, 68, 74, 8, WH, rim(6)) + D('M-34 -16 V-28 Q-34 -36 -26 -36 H26 Q34 -36 34 -28 V-16Z', RED) + P('M-16 6 H16 M-16 22 H8', STEEL, 6), 1.35, 30 * Math.sin(z * 8 + i), Math.min(1, z * 6, (1 - z) * 6)); }).join('');
  // المارّة، كل واحد يلتفت بعد الثاني
  const tr = (a: number) => io(t, a, .24), ta = lerp(-.8, .95, tr(bh)), tb = lerp(-.8, .95, tr(bh + .22));
  o += el(796, gy - 20, 98, 9, NAVY, 'opacity=".2"') + el(958, gy - 38, 76, 8, NAVY, 'opacity=".2"') + G(958, gy - 40, man(t, MANB, {f: {turn: tb, x: tb, mouth: t > bh + .2 ? 'oh' : 'smile', brow: t > bh + .2 ? .8 : 0}, l: {to: [-122, -180]}, r: {to: [112, -200]}}), .7) + G(796, gy - 22, man(t, MANA, {f: {turn: ta, x: ta, mouth: t > bh ? 'oh' : 'smile', brow: t > bh ? .8 : .2}, r: {to: [120, -178]}, l: {to: [-96, -246], hand: G(4, -18, D('M-17 -8 H17 L12 -56 H-12Z', WOOD, rim(5)) + C(0, -70, 21, WH, rim(5))), hk: 1.1, ha: 0}}), .86);
  const pt = io(t, bh + .5, .2); o += G(1050, gy - 12, `<g transform="scale(${lerp(1, -1, pt).toFixed(2)} 1)">${pigeon(hop((t * 1.4) % 1, .2, .4))}</g>`, .74);
  // الزبون: أنا؟ ثم يلتفت
  const me = b(t, w + .5, .35), tn = lerp(-.55, 1, io(t, lk, .34)), stroll = 1 - cl((t - w) / .2), hx = lerp(620, 548, e(t, 0, w));
  o += G(hx, gy, hero(t, {walk: stroll, tilt: lerp(0, 5, io(t, lk, .34)), f: {turn: tn, x: tn, mouth: t > w + .3 ? 'oh' : 'smile', brow: .3 + .5 * me, lift: 6 * me}, r: {to: [118, -176]}, l: me > 0 ? {to: [lerp(-118, -26, me), lerp(-176, -262, me)], hand: open(), ha: lerp(150, 62, me), hk: .92} : {to: [-118, -176]}}), 1.17);
  return M(c, o); };

/* ─── ٤ · يداه مشغولة، فيسلّم بحواجبه ─── */
const crate = (w: number, h: number, face = 0) => R(-w / 2, -h, w, h, 7, WOOD, rim(8)) + D(`M${w / 2 - w * .15} ${-h} H${w / 2 - 7} q7 0 7 7 V-7 q0 7 -7 7 H${w / 2 - w * .15}Z`, KRAFT) + R(-w * .1, -h + 3, w * .2, h * .36, 0, TAPE) + (face ? P(`M${-w * .38} ${-h * .3} v${-h * .3} m-9 11 l9 -11 l9 11 M${-w * .27} ${-h * .3} v${-h * .3} m-9 11 l9 -11 l9 11`, BARK, 6) : '');
const roll = C(0, 0, 40, TAPE, rim(7)) + C(0, 0, 24, KRAFT) + C(0, 0, 17, NAVY);
const toewave: Sc = (c) => { const {t} = c, bz = c.at('مشغول|busy', 2.2), fl = c.at('مليانة|full', 3.2), z = Math.min(c.at('كراتين|boxes', 3.8), c.d - 1.35), gy = 1386, k = 1.24;
  const sw = 1.6 * Math.sin(t * 3.1), thud = hop(t, bz + .1, .3), kx = 7 * thud, on1 = t > bz + .12, tos = cl((t - bz + .3) / .42);
  let o = C(330, 1000, 366, BLUE) + P(`M-80 ${gy + 5} H1160`, c.p.soft, 12) + G(78, gy, crate(150, 96) + G(14, -96, crate(104, 74)));
  // حاجباه يطيران ويلوّحان
  const lift = (a: number) => b(t, a, .38), wv = (a: number) => t > a + .2 ? 27 * Math.sin((t - a - .2) * 15) : 0, ka = lift(z), kb = lift(z + .42);
  const hx = 316, eyesUp = t < bz ? {x: 1, y: .1} : t < z ? {x: on1 && t < bz + .7 ? 0 : 1, y: on1 && t < bz + .7 ? -1 : .1} : {x: .9, y: 0};
  o += el(hx, gy + 4, 170, 13, NAVY, 'opacity=".4"');
  const phone = G(97, -452, R(-25, -54, 50, 108, 12, WH, rim(7)) + R(-17, -42, 34, 78, 5, c.p.soft), 1, 21);
  const load = [[-196, 262, 104, 0], [-300, 214, 92, 1]].map(([y, w, h, f1], i) => G(sw * (1.2 + i * 2.2), y - kx * .3, crate(w, h, f1), 1, sw * (.5 + i * .5))).join('') + (tos > 0 ? G(sw * 5.4 + lerp(-440, 0, tos), lerp(-300, -392, tos) - 250 * Math.sin(tos * Math.PI) * (1 - tos * .35), crate(238, 82), 1, tos < 1 ? -150 * (1 - tos) : sw * 1.4 + 5 * wob(t, bz + .12, .7, 3)) : '');
  const dang = 14 * sin(t, .55) + 16 * wob(t, bz + .1, 1, 1.4);
  o += G(hx, gy, keeper(t, {under: 'lr', walk: 0, tilt: 6, sq: .05 * thud, l: {to: [-118, -196], q: 74}, r: {to: [118, -196], q: -74}, f: {...eyesUp, eyes: 'wide', mouth: t < z ? 'worry' : 'beam', brow: t < z ? .7 : 0, fly: ka > 0, lift: 24 * ka, wag: wv(z)}}) + phone + load + two.map((q) => G(q * 112 + sw, -196, R(-22, -18, 44, 38, 17, SKIN) + P('M-9 -16 V6 M3 -16 V6', TAN, 4))).join('') + G(-150, -276, P('M0 0 C-6 40 6 70 0 104', NAVY, 25) + P('M0 0 C-6 40 6 70 0 104', TAPE, 16) + G(0, 138, roll, .92), 1, dang), k);
  // الزبون ينتظر بأدب، ثم يردّ بحاجبيه
  o += el(874, gy + 4, 170, 13, NAVY, 'opacity=".4"') + G(874, gy, hero(t, {tilt: -3 + 2 * sin(t, .4), f: {x: -.9, y: 0, mouth: 'beam', brow: .3, fly: kb > 0, lift: 30 * kb, wag: -wv(z + .42)}, r: {to: [112, -172]}, l: {to: [-262, -330 + 5 * sin(t, .7)], q: 16, hand: offer(), hk: .98}}), 1.17);
  const tick = (x: number, y: number, a: number, q: number) => t > a + .2 ? [0, 1].map((i) => P(`M${x + q * (96 + i * 24)} ${y - 26 - i * 8} q${q * (18 + i * 5)} ${26 + i * 8} 0 ${52 + i * 16}`, WH, 8, `opacity="${(.5 + .5 * Math.sin(t * 15 + i * 1.6)).toFixed(2)}"`)).join('') : '';
  o += tick(hx + 12, 712, z, -1) + tick(hx + 12, 712, z, 1) + tick(874, 730, z + .42, 1) + tick(874, 730, z + .42, -1);
  if (t > fl - .1 && t < z + .1) o += [0, 1].map((i) => { const q = ((t - fl + .1) * 1.5 + i * .5) % 1; return G(hx + (i ? 128 : -120), 742 + 90 * q, D('M0 -20 C12 -3 16 5 16 13 A16 16 0 0 1 -16 13 C-16 5 -12 -3 0 -20Z', c.p.soft), 1, 0, Math.sin(q * Math.PI)); }).join('');
  return M(c, o); };

/* ─── ٥ · يد من الصندوق تسلّم بحرارة، فيطير الكوت ─── */
const HEART = 'M0 26 C-46 -6 -30 -40 0 -16 C30 -40 46 -6 0 26Z';
/** رسالة ترحيب: ظرف أبيض بختم قلب، وword تحته. */
const letter = (c: Ctx, word = '', k = 1) => G(0, 0, R(-104, -72, 208, 144, 13, WH, rim(8)) + P(word ? 'M-96 -64 L0 -14 L96 -64' : 'M-96 -64 L0 8 L96 -64', NAVY, 6) + G(0, word ? -24 : -4, C(0, 0, 25, c.p.pop, rim(6)) + G(0, 2, D(HEART, WH), .48)) + (word ? U(c, 0, 48, T(0, 0, word, 54, NAVY)) : P('M-46 46 H46', STEEL, 8)), k);
/** القطّ متشبّثاً بمخالبه وجسمه يتدلّى: المرساة أعلى الذراع. */
const cling = (t: number, sw = 0) => { const tl = `M22 214 C${66 + sw} 226 ${54 + sw * 2} 274 ${92 + sw * 2} 288`; return P(tl, NAVY, 42) + P(tl, GOLD, 29) + two.map((q) => { const d = `M${q * 24} 206 L${q * 34 + sw} 262`; return P(d, NAVY, 42) + P(d, GOLD, 29); }).join('') + D(`M-42 62 C-62 124 -58 206 -34 236 H34 C58 206 62 124 42 62Z`, GOLD, rim(8)) + el(0, 164, 27, 52, WH) + P('M44 126 l-18 5 M48 158 l-18 4 M-44 126 l18 5 M-48 158 l18 4', RUST, 9) + two.map((q) => { const d = `M${q * 40} 92 L${q * 46} -4`; return P(d, NAVY, 41) + P(d, GOLD, 28) + P(`M${q * 46 - 9} -14 v-9 M${q * 46} -16 v-9 M${q * 46 + 9} -14 v-9`, WH, 4); }).join('') + G(0, 62, mew('wide', .3 * Math.sin(t * 9), -.6), .86); };
/** المظلّة مفتوحة: المرساة وسط حافّتها. */
const brolly = () => P('M0 -10 V150 C0 196 -46 196 -46 158', NAVY, 21) + P('M0 -10 V150 C0 196 -46 196 -46 158', BARK, 12) + D('M-132 0 C-128 -98 -66 -134 0 -134 C66 -134 128 -98 132 0 Q110 -24 88 0 Q66 -24 44 0 Q22 -24 0 0 Q-22 -24 -44 0 Q-66 -24 -88 0 Q-110 -24 -132 0Z', GREEN, rim(8)) + D('M-88 0 C-86 -70 -40 -128 0 -134 C-20 -110 -42 -60 -44 0 Q-66 -24 -88 0Z M44 0 C42 -60 20 -110 0 -134 C40 -128 86 -70 88 0 Q66 -24 44 0Z', WH) + P('M0 -134 V-154', STEEL, 9);
/** ساق طائرة: سروال أبيض وكاحل وقدم من الجنب بنعلها. المرساة أعلى الساق تحت الذيل. */
const flyleg = P('M0 0 V74', NAVY, 47) + P('M0 0 V74', WH, 35) + P('M0 84 V112', NAVY, 36) + P('M0 84 V112', SKIN, 23) + D('M18 104 C24 128 18 146 0 146 H-58 C-80 146 -78 126 -58 122 C-36 118 -20 112 -14 98Z', SKIN, rim(8)) + P('M-34 122 Q-26 134 -30 146', BARK, 13) + R(-80, 142, 104, 17, 8, BARK, rim(6)) + R(-26, 62, 52, 22, 7, WH, rim(6));
const flapshake: Sc = (c) => { const {t} = c, rc = c.at('يمدّ|shakes', 1.5), hd = c.at('يده|hands', 1.85), sd = c.at('يرسل|sends', 2.9), wl = Math.max(sd + .85, c.at('ترحيب|welcome', 3.9)), al = c.at('لكل|everyone', 4.35), gy = 1386, RAD = Math.PI / 180;
  const up = io(t, hd + .06, .32), dn = io(t, sd + .3, .42), v = up * (1 - dn), ph = (t - hd) * 2.5 * 6.283, soft = t > hd && dn > .5 ? 9 : 0, A = (t > hd ? 50 * v + soft : 0);
  const W: Pt = [lerp(388, 352, v), lerp(964, 966, v) + A * Math.sin(ph)], al1 = v * (4 + 9 * Math.sin(ph - .9)), be = v * (-60 + 12 * Math.sin(ph - 1.5)), k = lerp(1.2, 1.02, v), Sx = lerp(854, W[0] + 334 * Math.cos(al1 * RAD), v), Sy = lerp(964, W[1] + 334 * Math.sin(al1 * RAD), v);
  const to = reach([Sx, Sy], W, be, k, -82), ang = Math.atan2(Sy - W[1], Sx - W[0]) / RAD;
  const at = (q: number): Pt => [lerp(W[0], Sx, q), lerp(W[1], Sy, q) - 27];
  let o = P(`M-80 ${gy + 5} H1160`, NAVY, 12) + C(690, 990, 372, MIST);
  // رسائل ترحيب لكل من يسجّل
  if (t > al - .1) { const w = 'M-20 880 C90 610 420 640 1290 700'; o += [0, 1, 2, 3, 4].map((i) => { const z = (t - al + .1 - i * .26) / 1.5; if (z <= 0 || z >= 1) return ''; const q = on(w, z); return G(q.x, q.y, letter(c), .46 * Math.min(1, z * 7), 8 * Math.sin(z * 14 + i)); }).join(''); }
  // الصندوق على الجدار نفسه
  const op = io(t, .3, .4), [bk, fr] = postbox(op + .12 * Math.sin(t * 22) * (t < 1.2 && t > .3 ? 1 : 0)); o += facade(t, 252, gy) + G(154, gy, door(c, 172, 560, '#24476F', c.S('أهلاً', 'Hello'))) + G(-32, 948, bk, .9);
  // ما كان معلّقاً يطير
  const gone = (i: number) => hd + .1 + i * .13, on1 = (i: number, x: number, s: string, sc: number) => t < gone(i) ? G(x, at((x - 388) / 466)[1], s, sc, 3 * sin(t, .5, i)) : '';
  const hung = on1(0, 424, umbrella, .92) + on1(2, 520, bag(c), .84) + on1(1, 646, coat(), .88);
  const zu = t - gone(0), zb = t - gone(2), zc = t - gone(1); let fly = '', bird = '';
  if (zu > 0) { const q = cl(zu / .62); fly += G(lerp(424, 516, q), lerp(930, 1300, q * q), q > .2 ? brolly() : umbrella, .82 * (q > .2 ? .7 + .3 * b(q, .2, .4) : 1.1), lerp(0, 172, io(q, .15, .8)) + 7 * wob(t, gone(0) + .62, 1.2, 2)); }
  if (zb > 0) { const q = cl(zb / .5), h = 100 * hop(t, gone(2) + .5, .42) + 26 * hop(t, gone(2) + .92, .24); fly += G(lerp(520, 722, q) + 14 * cl((zb - .5) / .4), lerp(930, gy - 198, q * q) - h, bag(c), .84, 12 * wob(t, gone(2) + .3, 1, 2)); }
  if (zc > 0) { const q = e(t, gone(1), .8), h = cl((t - sd - .02) / .5), x = (1 - q) ** 2 * 646 + 2 * q * (1 - q) * 990 + q * q * 1000 + 26 * Math.sin(zc * 2.1) * (1 - h) + 330 * h * h, y = (1 - q) ** 2 * 930 + 2 * q * (1 - q) * 1080 + q * q * 706 + 14 * Math.sin(zc * 9) - 50 * h; if (h < 1) bird = G(x, y, G(0, -150, coat(0, 36 * Math.sin(zc * 13))), .56, 10 * Math.sin(zc * 2.1) + 14 + 12 * h); }
  // الزبون: يقف متعباً، ثم يطير من حرارة السلام، ثم ينزل ويحضن رسالته
  const got = t > wl - .02, fc: Face = t < .8 ? {eyes: 'half', x: -.6, y: .2, brow: .5} : v > .3 ? {eyes: 'wide', x: -.4, y: -.3 + .5 * Math.sin(ph), brow: 1, lift: 5} : got ? {eyes: 'calm', brow: .4, lift: 4} : {eyes: 'wide', x: -.95, y: .1, brow: .7, lift: 4};
  const lw = cl((v - .15) / .45), kick = v > .15 ? two.map((q) => G(q * 42, lerp(-112, -44, lw), flyleg, lerp(.64, .8, lw), q * 13 * lw + 20 * lw * Math.sin(ph * 1.1 + q))).join('') : undefined;
  const hug = got ? b(t, wl, .3) : 0, me = G(Sx, Sy, G(82, 352, hero(t + .55, {legs: kick, flap: v, tilt: -be * .72 + (got ? 4 * sin(t, .5) : 0), f: {...fc, mouth: 'beam'}, l: {to, q: 0, hand: t < hd ? offer() : '', hk: .95}, r: v > .1 ? {to: [lerp(112, 208, v), lerp(-172, -420 + 40 * Math.sin(ph), v)], hand: open(), hk: .9, ha: 40} : {to: [lerp(112, 96, hug), lerp(-172, -196, hug)], ...(hug > .3 ? {hand: ''} : {})}}), 1), k, be);
  if (v < .4) o += el(952, gy + 5, 170 * (1 - v), 12, NAVY, 'opacity=".22"');
  o += me + (t < hd + .5 ? hung : '') + bird;
  // الكمّ والسلام
  const r = io(t, rc - .42, Math.max(.45, hd - rc + .42)), E: Pt = [lerp(24, W[0] - 168, r), lerp(1010, W[1] + (t < hd ? 6 : 0) - 8 * v * Math.sin(ph), r)], peek = b(t, .62, .35);
  const d = `M-32 940 C${lerp(-30, 10, r)} ${lerp(1000, 1080, r)} ${lerp(-20, E[0] - 120, r)} ${lerp(1010, E[1] + 70 - 40 * v * Math.sin(ph - 1), r)} ${E[0].toFixed(1)} ${E[1].toFixed(1)}`;
  if (r < .04) o += peek > 0 ? G(-32, 948, `<clipPath id="fh-slot"><rect x="-68" y="-60" width="136" height="88"/></clipPath><g clip-path="url(#fh-slot)">` + G(0, lerp(110, 62, peek), open(WH, NAVY, 12), 1, 12 * Math.sin(t * 9)) + '</g>', .9) : '';
  else if (t < hd) o += sleeve(c, d, offer(WH, NAVY, 12), 2 + 6 * Math.sin(t * 8) * r, 1.02, 62, [.34, .52, .7]);
  else o += sleeve(c, d, '', 0, 1, 62, [.34, .52, .7]) + G(W[0] - 80 * Math.cos(ang * RAD), W[1] - 80 * Math.sin(ang * RAD), grip(WH, NAVY, 11, SKIN, TAN, 0), 1.04, ang * .6);
  o += G(-32, 948, fr, .9);
  // القطّ يتشبّث
  const cx = at(.56); o += t < hd + .16 ? G(800, at(.885)[1], lazy(t), .84) : G(cx[0], cx[1] + 6, cling(t, 26 * v * Math.sin(ph - 1.8)), .82, ang * .5 + 16 * v * Math.sin(ph - 1.4));
  o += fly;
  if (t > hd && v > .2) o += [0, 1, 2].map((i) => P(`M${W[0] - 110 + i * 44} ${W[1] - 92 - i * 8} l${-10 + i * 10} -34`, c.p.pop, 10, `opacity="${(.4 + .6 * Math.abs(Math.sin(ph / 2 + i))).toFixed(2)}"`) + P(`M${W[0] - 110 + i * 44} ${W[1] + 84 + i * 6} l${-10 + i * 10} 32`, c.p.pop, 10, `opacity="${(.4 + .6 * Math.abs(Math.cos(ph / 2 + i))).toFixed(2)}"`)).join('');
  // رسالته تصل إلى حضنه
  const lz = cl((t - wl + .7) / .7), L: Pt = [lerp(-20, 946, lz), lerp(900, 1104, lz) - 760 * lz * (1 - lz)];
  if (lz > 0) o += G(L[0], L[1], letter(c, c.S('أهلاً', 'Hello')), lerp(.3, 1.12, lz) * (1 + .1 * hop(t, wl, .25)), lerp(-24, -7, lz)) + (hug > .3 ? G(1062, 1146, fist(), 1.12, 14) : '');
  if (got) o += [0, 1, 2].map((i) => { const z = ((t - wl) * .8 + i / 3) % 1; return (t - wl) * .8 < i / 3 - .34 ? '' : G(1010 + 38 * Math.sin(z * 5 + i * 2) + i * 24, 1010 - 190 * z, D(HEART, RED), .8, 14 * Math.sin(z * 6 + i), Math.min(1, z * 6, (1 - z) * 3)); }).join('');
  return M(c, o); };

/* ─── ٦ · التاجر نايم، والكمّ يسلّم على رؤوس الأصابع ─── */
const SPIKE = D('M-102 -8 C-112 -40 -112 -62 -104 -78 L-134 -112 L-94 -112 L-104 -160 L-58 -134 L-44 -186 L-10 -142 L22 -190 L40 -138 L88 -168 L82 -118 L128 -120 L102 -80 C112 -62 112 -40 102 -8 L90 -44 C70 -76 -70 -76 -90 -44Z', HAIR);
const bunny = two.map((q) => G(q * 13, -34, el(0, -20, 9, 23, WH, rim(6)) + el(0, -18, 4, 15, RED, 'opacity=".35"'), 1, q * 14)).join('') + el(0, -19, 38, 21, WH, rim(7)) + two.map((q) => C(q * 13, -23, 4, HAIR)).join('') + el(0, -14, 6, 4, RED, 'opacity=".6"');
const PYJ: Kit = {col: MIST, line: NAVY, leg: MIST, shoe: bunny, head: (t, o) => lad(t, o.f || {}, SPIKE), body: D('M-102 -164 V-330 C-102 -394 -56 -412 0 -412 C56 -412 102 -394 102 -330 V-164Z', MIST, rim(9)) + [-78, -46, 46, 78].map((x) => P(`M${x} ${Math.abs(x) > 60 ? -372 : -392} V-172`, BLUE, 7, 'opacity=".5"')).join('') + D('M-46 -410 L-58 -352 L0 -318 L58 -352 L46 -410 L0 -366Z', WH, rim(6)) + P('M0 -318 V-168', NAVY, 5) + [-280, -236, -192].map((y) => C(13, y, 6.5, GOLD)).join('')};
const pyjamaguest: Sc = (c) => { const {t} = c, on1 = Math.max(1.15, c.at('مرة|once', 1.4)), hi = c.at('يسلّم|hello', 2.4), zz = c.at('نايم|asleep', 4), gy = 1386, soft = c.p.soft;
  let o = C(880, 1010, 330, BLUE, 'opacity=".8"') + P(`M-80 ${gy + 5} H1160`, soft, 12) + G(1108, 700, D('M18 -62 A62 62 0 1 0 62 26 A50 50 0 1 1 18 -62Z', GOLD), 1.12, -18 + 3 * sin(t, .15)) + [[640, 650, 6], [760, 720, 5], [880, 640, 7], [560, 760, 5], [1120, 830, 6]].map(([x, y, r], i) => C(x, y, r * (1 + .4 * sin(t, .5, i * 2)), WH, 'opacity=".85"')).join('');
  // البيت: شبّاك فوق، وصندوق تحت
  o += R(-420, 640, 872, gy - 640, 0, BLUE) + R(-420, gy - 64, 872, 64, 0, NAVY, 'opacity=".35"') + R(-440, 618, 918, 30, 8, CREAM, rim(7)) + G(24, gy, door(c, 184, 430, '#24476F')) + awning(-420, 962, 910, 74, 14, t);
  const br = Math.sin(t * 2.2), pop1 = 16 + 22 * (1 + Math.sin(t * 2.2 - .5)) / 2 + 12 * cl((t - zz) / .4) * (1 + Math.sin(t * 2.2 - .5)) / 2;
  o += G(196, 790, R(-206, -138, 412, 276, 16, CREAM, rim(9)) + `<clipPath id="fh-bed"><rect x="-182" y="-114" width="364" height="228" rx="6"/></clipPath><g clip-path="url(#fh-bed)">` + R(-182, -114, 364, 228, 0, '#24476F') + R(-160, -60, 320, 200, 26, WOOD, rim(7)) + el(-10, 22, 150, 58, WH, rim(7)) + G(-8, 20, boss(t, {eyes: 'shut', mouth: 'smile'}, 0, -10), .66, -7) + D(`M-190 ${52 - 3 * br} C-120 ${26 - 4 * br} -70 ${34 - 4 * br} -8 ${36 - 4 * br} C60 ${36 - 4 * br} 120 ${26 - 4 * br} 190 ${52 - 3 * br} V130 H-190Z`, GREEN, rim(8)) + D(`M-190 ${74 - 3 * br} C-120 ${50 - 4 * br} -70 ${58 - 4 * br} -8 ${60 - 4 * br} C60 ${60 - 4 * br} 120 ${50 - 4 * br} 190 ${74 - 3 * br} V96 C120 74 60 84 -8 84 C-70 84 -120 74 -190 96Z`, CREAM) + two.map((q) => R(q * 62 - 27, 22 - 4 * br, 40, 34, 15, SKIN) + P(`M${q * 62 - 15} ${26 - 4 * br} v13 M${q * 62 - 4} ${26 - 4 * br} v13`, TAN, 3.5)).join('') + '</g>'
    + C(26 + pop1 * .7, 22 + pop1 * .2, pop1, WH, `opacity=".55" ${rim(4, WH)}`) + P(`M${26 + pop1 * .3} ${22 - pop1 * .3} q6 -8 ${pop1 * .5} -8`, WH, 5) + R(-222, 128, 444, 26, 8, WOOD, rim(8)));
  o += [0, 1, 2].map((i) => { const z = (t * .42 + i / 3) % 1; return U(c, 498 + 96 * z + 12 * Math.sin(z * 9), 800 - 130 * z, T(0, 0, 'Z', 44 + 34 * z, WH), 1, 10 * Math.sin(z * 7), Math.min(1, z * 6, (1 - z) * 3)); }).join('');
  // الرسالة تُكتب مرة وتنزل إلى الصندوق
  const fz = cl((t - on1 + .72) / .72), gulp = hop(t, on1, .34), [bk, fr] = postbox(t < on1 + .1 ? io(t, on1 - .45, .3) : t < hi - .35 ? 1 - io(t, on1 + .1, .2) : io(t, hi - .4, .25)), bx = 306, by = 1146;
  o += G(bx, by + 60, `<g transform="scale(${1 + .08 * gulp} ${1 - .07 * gulp}) translate(0 -60)">${bk}</g>`, .88);
  const lp: Pt = fz < .5 ? [lerp(300, 520, Math.sin(fz * Math.PI)), lerp(886, 1010, (fz * 2) ** 2)] : [lerp(520, bx, 1 - Math.cos((fz - .5) * Math.PI)), lerp(1010, by, Math.sin((fz - .5) * Math.PI))];
  const mail = fz < 1 ? G(lp[0], lp[1], letter(c), lerp(.78, .4, fz), 30 * Math.sin(fz * 5)) : '';
  // الزائر بالبيجاما
  const sh = Math.max(hi + .62, Math.min(zz - .35, c.d - 1.3)), soft1 = t > sh ? 9 * Math.sin((t - sh) * 7) : 0, hush = t > hi && t < sh ? Math.sin((t - hi) * 10) : 0, wx = 640, wy = 1066 + soft1;
  const gx = 912, gk = 1.08, f6: Face = t < hi ? {x: -.8, y: .25, mouth: 'smile', brow: .5} : t < sh ? {x: -.9, y: .3, mouth: 'oh', brow: .9, lift: 5} : {eyes: 'calm', mouth: 'smile', brow: .5};
  o += el(gx, gy + 4, 165, 12, NAVY, 'opacity=".4"') + G(gx, gy, man(t, PYJ, {tilt: -3 + 2 * sin(t, .4), f: f6, l: {to: [(wx - gx) / gk, (wy - gy) / gk], q: 18, hand: t < sh ? offer() : '', hk: .95}, r: {to: [112, -262], q: -60, hand: ''}}) + G(118, -300, R(-32, -56, 64, 112, 14, WH, rim(7)) + R(-23, -44, 46, 84, 6, GREEN) + F2(c, PD('M-13 -2 L-3 9 L14 -13', WH, 8, 1)) + R(8, 14, 40, 34, 15, SKIN) + P('M14 24 h22 M14 34 h22', TAN, 3.5), 1, 8), gk);
  o += mail;
  // الكمّ: هدوء بكفّ مبسوطة، ثم أخفّ سلام
  if (t > hi - .12) { const r = io(t, hi - .12, .42), r2 = io(t, sh - .26, .26), E: Pt = [lerp(lerp(bx + 20, 500, r), wx - 168, r2), lerp(lerp(by + 40, 1010 + 20 * hush, r), wy + 4, r2)], d = `M${bx} ${by - 6} C${bx + 6} ${by + lerp(40, 140, r)} ${lerp(bx + 20, E[0] - 110, r)} ${E[1] + 130} ${E[0].toFixed(1)} ${E[1].toFixed(1)}`;
    o += t < sh ? sleeve(c, d, open(WH, NAVY, 12), lerp(64 + 10 * hush, 60, r2), .98, 60, [.4, .66]) : sleeve(c, d, '', 0, 1, 60, [.4, .66]) + G(wx - 80, wy, grip(WH, NAVY, 11, SKIN, TAN, 0), 1, soft1 * .3); }
  o += G(bx, by + 60, `<g transform="scale(${1 + .08 * gulp} ${1 - .07 * gulp}) translate(0 -60)">${fr}</g>`, .88);
  return M(c, o); };

/* ─── ٧ · الكمّ على طاولة الخيّاط يلبس للعيد ─── */
/** يد التاجر من فوق الطاولة، تمسك بأطراف أصابعها: الصفر نقطة المسك، والذراع تأتي من from. */
const pinch = (x: number, y: number, from: Pt, let1 = 0) => { const a = Math.atan2(from[1] - y, from[0] - x) * 180 / Math.PI, r = a * Math.PI / 180, hx = x + 150 * Math.cos(r), hy = y + 150 * Math.sin(r), q = 9 * let1; return cord(`M${from[0]} ${from[1]} L${hx} ${hy}`, 92, GREEN, 16) + G(x, y, G(150, 0, R(-34, -56, 34, 112, 10, CREAM, rim(8))) + P(`M2 ${9 + q} L62 34`, NAVY, 41) + P(`M2 ${-9 - q} L60 -30`, NAVY, 41) + R(44, -52, 90, 104, 40, SKIN, rim(12)) + P(`M2 ${9 + q} L62 34`, SKIN, 28) + P(`M2 ${-9 - q} L60 -30`, SKIN, 28) + R(44, -52, 90, 104, 40, SKIN) + [-24, 0, 24].map((v) => P(`M64 ${v - 10} q-20 4 -14 16`, TAN, 5)).join(''), 1, a); };
const blossom = [0, 72, 144, 216, 288].map((a) => G(0, 0, el(0, -21, 15, 19, WH, rim(6)), 1, a)).join('') + [0, 72, 144, 216, 288].map((a) => G(0, 0, el(0, -21, 13, 17, WH), 1, a)).join('') + C(0, 0, 13, GOLD, rim(5));
const ticker = R(-24, -88, 48, 176, 12, BARK, rim(8)) + C(0, 0, 47, GOLD, rim(8)) + C(0, 0, 34, WH) + P('M0 -20 V2 L15 12', NAVY, 7);
const eidsleeve: Sc = (c) => { const {t, S} = c, ar = c.at('عربية|arabic', 1.3), dg = c.at('السحب|drag', 1.9), dr = Math.max(dg + .6, c.at('الإفلات|drop', 2.7)), sp = c.at('ثوب|up', 5), L = [dr, dr + .55, dr + 1.05, dr + 1.5], cx = 540;
  const jig = L.reduce((q, z) => q + 9 * wob(t, z, .45, 5), 0) + (t < dg ? 5 * Math.sin(t * 7) : 0), proud = io(t, sp + .15, .4), sway = jig + 12 * proud + 4 * proud * Math.sin(t * 5);
  let o = R(26, 632, 1028, 752, 34, WOOD, rim(10)) + P('M34 700 H70 M34 1000 H70 M34 1300 H70 M1010 760 H1046 M1010 1120 H1046', BARK, 7, 'opacity=".6"') + R(72, 672, 936, 672, 22, BLUE, rim(8)) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => P(`M${176 + i * 104} 684 V1332`, WH, 3, 'opacity=".16"')).join('') + [0, 1, 2, 3, 4].map((i) => P(`M84 ${784 + i * 112} H996`, WH, 3, 'opacity=".16"')).join('');
  // القالب المفصّل بالعربي، والقطعة تُسحب منه
  const pin2 = e(t, .15, .5), wr = cl((t - ar) / .3); o += G(lerp(40, 238, pin2), 836, R(-146, -140, 292, 280, 8, CREAM, rim(8)) + R(-122, -116, 244, 232, 4, 'none', `stroke="${STEEL}" stroke-width="5" stroke-dasharray="14 12"`) + R(-88, 28, 176, 72, 14, 'none', `stroke="${NAVY}" stroke-width="6" stroke-dasharray="13 11"`) + (wr > 0 ? U(c, 0, -26, T(0, 0, S('عربي', 'Arabic'), c.en ? 76 : 92, NAVY), lerp(.6, 1, b(t, ar, .35)), 0, wr) : P('M-70 -44 H70', STEEL, 12)) + C(0, -124, 12, RED, rim(5)), 1, -5);
  // أدوات الخيّاط
  o += G(884, 1218, two.map((q) => G(0, 0, P('M0 0 L0 -128', NAVY, 27) + P('M0 0 L0 -128', STEEL, 16) + C(0, 40, 31, 'none', `stroke="${NAVY}" stroke-width="25"`) + C(0, 40, 31, 'none', `stroke="${GREEN}" stroke-width="13"`), 1, q * 17)).join('') + C(0, 0, 9, GOLD, rim(5)), 1, 34) + P('M150 1268 C240 1330 330 1220 420 1290 S560 1330 640 1300', NAVY, 41) + P('M150 1268 C240 1330 330 1220 420 1290 S560 1330 640 1300', GOLD, 28) + B('M150 1268 C240 1330 330 1220 420 1290 S560 1330 640 1300', NAVY, 14, 'stroke-dasharray="4 22" transform="translate(0 -6)"');
  // الصندوق على طرف الطاولة، ومنه الكمّ
  const [bk, fr] = postbox(1), bx = 158, by = 1128, top = 946, d = `M${bx} ${by - 4} C${bx + 10} ${by + 190} ${cx - 40} ${by + 210} ${cx} ${by + 20} C${cx + 16} ${by - 60} ${cx + sway * .4} ${top + 90} ${cx + sway} ${top}`;
  o += G(bx, by, bk, .92) + fabric(c, d, 118, [.3, .42, .54], 18) + G(bx, by, fr, .92);
  const wig = t < dg ? 7 * Math.sin(t * 9) : 3 * Math.sin(t * 4) + 8 * proud * Math.sin(t * 9), tip = sway * .5;
  o += G(cx + sway, top - 2, open(WH, NAVY, 7), 2.25, tip + wig);
  // القطع: كل واحدة تُسحب ثم تُفلت فوق مكانها وتطقّ
  const spot: Pt[] = [[cx + sway * .75, top + 62], [cx + sway * .75 + 44, top + 62], [cx + sway * .95, top - 24], [cx + sway * .3 - 6, top + 176]], art = [R(-82, -46, 164, 92, 18, WH, rim(10)) + P('M-70 26 H70', GOLD, 9), C(0, 0, 21, GOLD, rim(7)) + C(-6, -3, 3.4, NAVY) + C(6, 3, 3.4, NAVY), G(0, 0, ticker, .92, 90), G(0, 0, blossom, 1.35)], from: Pt[] = [[250, 900], [1010, 700], [1040, 1010], [1000, 790]], arm1: Pt[] = [[1300, 620], [1300, 700], [1330, 1180], [1300, 720]];
  let hands = ''; art.forEach((q, i) => { const a = i ? L[i] - .5 : dg - .12, z = L[i], u = io(t, a, z - a - .06), [x, y] = spot[i], lift1 = 34 * (1 - cl((t - z + .06) / .12)), px = lerp(from[i][0], x, u), py = lerp(from[i][1], y, u) - (i ? 0 : 150 * Math.sin(u * Math.PI)); if (t < a) { if (!i) o += G(lerp(40, 238, pin2) + 6, 900, q, 1, -5); return; }
    o += (lift1 > 2 ? G(px + 16, py + 24, `<g opacity=".22">${q.replace(/fill="#[0-9A-Fa-f]+"/g, `fill="${NAVY}"`)}</g>`) : '') + G(px, py - lift1, q, 1 + lift1 / 240, t < z ? 5 * Math.sin(t * 9) : 6 * wob(t, z, .4, 4)) + (t > z ? [0, 1, 2, 3, 4, 5, 6, 7].map((n) => { const w = cl((t - z) / .32); if (w >= 1) return ''; const r = n * .785 + .4, v = 66 + 50 * w; return P(`M${x + v * Math.cos(r) * 1.25} ${y + v * Math.sin(r)} l${24 * (1 - w) * Math.cos(r)} ${24 * (1 - w) * Math.sin(r)}`, WH, 9); }).join('') : '');
    const back = io(t, z + .04, .4); if (back < 1) hands += pinch(lerp(px + (i ? 6 : 60), px + 420, back), lerp(py - lift1, py - 120, back), arm1[i], cl((t - z) / .1)); });
  o += hands;
  // الملعقة مرآته
  const m = e(t, sp - .1, .45); if (m > 0) { const mx = lerp(1260, 812, m), my = 838; o += G(mx, my, cord('M0 60 L40 300', 26, STEEL, 13) + el(0, 0, 92, 122, STEEL, rim(10)) + el(-4, -4, 76, 104, MIST) + `<clipPath id="fh-spoon"><ellipse cx="-4" cy="-4" rx="76" ry="104"/></clipPath><g clip-path="url(#fh-spoon)"><g transform="translate(-4 60) scale(-.92 .92) rotate(${(-tip - wig).toFixed(1)})">` + P('M0 10 V90', c.p.pop, 66) + open(WH, NAVY, 9) + R(-40, -2, 80, 38, 9, WH, rim(7)) + C(20, 17, 8, GOLD) + '</g>' + P('M-58 -30 C-52 -66 -36 -84 -14 -92', WH, 12) + '</g>', 1, 16 + 2 * sin(t, .5)) + pinch(mx - 44, my + 250, [1320, 1290]); }
  if (proud > .4) o += [[430, 740], [690, 716], [402, 930]].map(([x, y], i) => { const z = (t * 1.3 + i / 3) % 1; return star(x, y, 1.1 * Math.sin(z * Math.PI)); }).join('');
  return M(c, o); };

/* ─── يدان كبيرتان كالتلال، للقطات القريبة ─── */
const nail = (x: number, y: number, r = 0, k = 1) => G(x, y, R(-11, -8, 22, 16, 8, CREAM), k, r);
/** مصافحة قريبة: اليسرى أصابعها الأربع فوق، واليمنى إبهامها فوق. المعصمان عند ±200 ونصف عرضهما ٥٦، وa ميل الذراعين. */
const CLB = 'M206 -56 C160 -82 110 -92 60 -90 L-60 -76 V78 L40 90 C100 92 160 80 206 56Z', CLA = 'M-206 -56 C-160 -76 -110 -88 -60 -88 C-28 -88 -8 -82 6 -76 L14 82 C-14 92 -60 94 -104 86 C-146 80 -180 70 -206 56Z';
const clasp = (sl = 0, a = 7) => { const w = 10, tips: Pt[] = [[122, -76], [150, -37], [146, 2], [112, 41]], F = (c: string, q: string) => D(CLA, c, q) + tips.map(([x, y]) => R(-40, y, x + 40, 39, 19.5, c, q)).join(''), OUT = 'M150 -82 C118 -122 62 -146 -2 -142 C-42 -139 -64 -124 -58 -106 C-52 -90 -28 -92 -8 -88 C30 -82 62 -66 86 -42';
  return G(sl, 0, G(0, 0, D(CLB, SKIN, rim(w)) + [[-112, 66, 30], [-74, 76, 20], [-34, 82, 10]].map(([x, y, r]) => G(x, y, R(-20, -34, 40, 62, 20, SKIN, rim(w)), 1, r)).join(''), 1, -a)) + G(-sl, 0, G(0, 0, F(SKIN, rim(w)) + F(SKIN, '') + P(`M4 -37 H${tips[0][0] - 12} M8 2 H${tips[1][0] - 12} M10 41 H${tips[2][0] - 14}`, NAVY, 5) + tips.map(([x, y]) => nail(x - 17, y + 19.5)).join('') + P('M-26 -68 q12 6 10 18 M-22 -29 q12 6 10 18 M-20 10 q12 6 10 18 M-24 47 q12 6 10 16 M-178 -30 q10 30 0 60', TAN, 5), 1, a)) + G(sl, 0, G(0, 0, D(OUT + ' L150 -40Z', SKIN) + P(OUT, NAVY, w) + nail(-32, -117, 4, 1.05) + P('M38 -108 q14 4 22 14 M22 -114 q14 4 22 14', TAN, 5), 1, -a)); };
/** ذراع قريبة: كمّ يعرض كلما اقترب، من كتف عرضه w0 إلى معصم عرضه w1 وعليه كفّته. */
const taper = (d: string, w0: number, w1: number, col: string, cf: string) => { const n = 14, L: string[] = [], Q: string[] = []; for (let i = 0; i <= n; i++) { const q = on(d, i / n), a = q.a * Math.PI / 180, h = lerp(w0, w1, (i / n) ** 1.3) / 2; L.push(`${(q.x + h * Math.sin(a)).toFixed(1)} ${(q.y - h * Math.cos(a)).toFixed(1)}`); Q.unshift(`${(q.x - h * Math.sin(a)).toFixed(1)} ${(q.y + h * Math.cos(a)).toFixed(1)}`); } const z = on(d, 1);
  return D(`M${[...L, ...Q].join(' L')}Z`, col, rim(10)) + G(z.x, z.y, R(-44, -w1 / 2 - 13, 54, w1 + 26, 15, cf, rim(10)) + C(-17, 0, 12, GOLD, rim(5)), 1, z.a); };
/** كفّ مبسوطة كالمسرح، نراها من فوق بميل: المرساة وسط الكفّ، والمعصم عند x=210. */
const PALMQ = 'M210 -46 C170 -66 130 -104 60 -112 C0 -118 -60 -112 -96 -96 L-96 96 C-60 116 10 118 70 104 C130 88 170 62 210 46Z';
const stagepalm = (op = 1) => { const f: [number, number, number][] = [[-88, 118, 11], [-34, 150, 4], [24, 146, -4], [78, 108, -13]], th = 'M96 -84 C80 -150 34 -196 -10 -206 C-44 -212 -58 -186 -38 -168 C-8 -146 14 -124 30 -84Z', H = (c: string, q: string) => f.map(([y, l, a]) => G(-80, y, R(-l * op - 24, -25, l * op + 60, 50, 25, c, q), 1, a)).join('') + D(PALMQ, c, q) + D(th, c, q);
  return `<g transform="scale(1 .52)">` + `<g transform="translate(0 44)">` + H(NAVY, rim(22)) + H(NECK, '') + '</g>' + H(NAVY, rim(20)) + H(SKIN, '') + P('M120 -52 C60 -70 0 -40 -40 -10 M130 40 C80 60 20 62 -30 46 M96 -84 C110 -40 104 10 84 40', TAN, 7) + f.map(([y, l, a]) => G(-80, y, P(`M${-l * op * .42} -14 q-8 14 0 28`, TAN, 6), 1, a)).join('') + '</g>'; };
/** حبّة حلاوة ملفوفة لها وجه: المرساة أسفلها. */
const sweet = (t: number, bow = 0) => two.map((q) => `<g transform="translate(${q * 50} -58) scale(${q} 1) rotate(${(8 * Math.sin(t * 5)).toFixed(1)})">` + D('M0 0 L54 -44 Q48 -22 62 -10 Q48 0 62 12 Q46 24 54 44Z', GOLD, rim(8)) + P('M14 -6 L42 -20 M14 6 L42 20 M16 0 H44', RUST, 5) + '</g>').join('') + C(0, -58, 57, RED, rim(9)) + `<clipPath id="fh-sweet"><circle cx="0" cy="-58" r="53"/></clipPath><g clip-path="url(#fh-sweet)">` + [0, 1, 2, 3, 4, 5].map((i) => G(0, -58, D('M0 0 C20 -14 44 -20 66 -14 L62 18 C44 6 22 2 0 0Z', WH), 1, i * 60)).join('') + '</g>' + C(0, -58, 34, WH) + (bow > .5 ? P('M-18 -62 q6 -8 12 0 M6 -62 q6 -8 12 0', HAIR, 5) : two.map((q) => C(q * 12, -62, 5, HAIR)).join('')) + P('M-10 -48 q10 10 20 0', HAIR, 5);

/* ─── ٨ · سلام لزقت فيه الفاتورة ─── */
/** جزء من مسار: من a إلى b نسبةً. */
const part = (d: string, a: number, b1: number, n = 44) => b1 <= a ? '' : Array.from({length: n + 1}, (_, i) => { const q = on(d, lerp(a, b1, i / n)); return `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`; }).join(' ');
const tapeOf = (d: string, w: number) => d ? B(d, NAVY, w + 13) + B(d, CREAM, w) + B(d, LEAD, w * .56, 'stroke-dasharray="6 17"') : '';
const billpalm: Sc = (c) => { const {t, S} = c, ad = c.at('نصيحتنا|advice', 1.7), gr = c.at('تسلّم|greet', 3.4), z = Math.min(c.at('الفاتورة|bill', 4.2), c.d - 1.3), gy = 1386, k = 1.1, X1 = 72, X2 = 1006;
  const pull = cl((t - z) / .16), tug = pull * Math.sin((t - z) * 13), hey = t < ad ? 1 - cl((t - 1.1) / .4) : 0, px = 540 + 24 * tug, py = 1092 + 26 * hey * Math.sin(t * 15) + 4 * Math.sin(t * 3), grow = cl((t - ad + .45) / (gr - ad + .7)), slip = io(t, z, .3), x1 = X1 + slip * 34 + 8 * tug, x2 = X2 - slip * 34 + 8 * tug, K = 1.12, l1 = -7 * pull - 3 * tug, l2 = 7 * pull - 3 * tug;
  // كتف كل واحد بعد ميله
  const sh = (x: number, q: number, a: number): Pt => { const r = a * Math.PI / 180, X = q * 82 * k, Y = -352 * k; return [x + X * Math.cos(r) - Y * Math.sin(r), gy + X * Math.sin(r) + Y * Math.cos(r)]; }, A = sh(x1, 1, l1), Z = sh(x2, -1, l2), ra = 7 * Math.PI / 180, W1: Pt = [px - 196 * K * Math.cos(ra), py - 196 * K * Math.sin(ra)], W2: Pt = [px + 196 * K * Math.cos(ra), py - 196 * K * Math.sin(ra)];
  const f1: Face = pull ? {eyes: 'wide', x: .9, y: .4, mouth: 'worry', brow: 1.2} : {eyes: 'wide', x: grow > .3 ? 1 : .8, y: grow > .3 ? .1 : .5, mouth: t < ad ? 'beam' : 'worry', brow: t < ad ? .3 : .9}, f2: Face = pull ? {x: -.9, y: .5, mouth: 'oh', brow: 1.2, lift: 5} : grow > .45 ? {x: -.3, y: .95, mouth: 'oh', brow: 1, lift: 5} : {x: -.8, y: .5, mouth: t < ad ? 'beam' : 'smile', brow: t < ad ? .3 : .9, lift: 3};
  let o = C(540, 990, 388, BLUE) + P(`M-80 ${gy + 5} H1160`, c.p.soft, 12) + el(x1, gy + 4, 160, 12, NAVY, 'opacity=".4"') + el(x2, gy + 4, 160, 12, NAVY, 'opacity=".4"');
  o += G(x1, gy, keeper(t, {tilt: -6 * pull, f: f1, under: 'r', r: {to: [82, -330], q: 0, hand: ''}, l: {to: [-122, -172]}}), k, l1);
  // الشريط: من بين الكفّين، على الكمّ، لفّتين حول الرقبة، ثم إلى الشارع
  const ny = gy - 424 * k, nk = (dx: number, y: number) => { const r = l2 * Math.PI / 180, Y = y - gy; return `${(x2 + dx * Math.cos(r) - Y * Math.sin(r)).toFixed(1)} ${(gy + dx * Math.sin(r) + Y * Math.cos(r)).toFixed(1)}`; }, w = `M${px + 30} ${py - 30} C${px + 60} ${py - 190} ${px + 170} ${py - 190} ${Z[0] - 40} ${Z[1] - 66} C${Z[0] - 6} ${Z[1] - 84} ${nk(-92, ny + 50)} ${nk(-84, ny + 30)}`, off = `M${nk(80, ny - 16)} C${nk(130, ny - 60)} ${x2 + 170} ${ny + 44 + 16 * Math.sin(t * 5)} ${x2 + 320} ${ny - 30 + 20 * Math.sin(t * 5 + 1)}`;
  const g1 = cl(grow / .4), g2 = cl((grow - .4) / .18), g3 = cl((grow - .58) / .18), g4 = cl((grow - .76) / .24), band = (y: number, g: number) => tapeOf(part(`M${nk(-86, y + 6)} C${nk(-50, y + 40)} ${nk(50, y + 40)} ${nk(86, y - 8)}`, 0, g, 16), 42);
  o += (g4 > 0 ? tapeOf(part(off, 0, g4), 42) : '') + G(x2, gy, hero(t, {tilt: 6 * pull, f: f2, under: 'l', l: {to: [-82, -330], q: 0, hand: ''}, r: {to: [122, -172]}}), k, l2) + (g2 > 0 ? band(ny + 24, g2) : '') + (g3 > 0 ? band(ny - 22, g3) : '');
  // القطّ يلعب بطرفها، والورقة تتدلّى من تحت الكفّين
  o += G(716, gy, sit(t, mew(pull ? 'wide' : 'look', -1, -.4), .5 + .5 * Math.sin(t * 7)), .78);
  const un = lerp(.62, 1, e(t, .3, .8)); o += taper(`M${Z[0]} ${Z[1]} Q${lerp(Z[0], W2[0], .4)} ${W2[1] + 26} ${W2[0]} ${W2[1]}`, 56, 124, WH, WH) + G(px - 6, py + 70, D('M-114 -60 H114 V204 L95 186 L76 204 L57 186 L38 204 L19 186 L0 204 L-19 186 L-38 204 L-57 186 L-76 204 L-95 186 L-114 204Z', CREAM, rim(9)) + U(c, 0, 128, T(0, 0, S('فاتورة', 'Bill'), c.en ? 88 : 76, NAVY)) + P('M-74 160 H74', LEAD, 9), un, 3 * Math.sin(t * 2.4) + 6 * tug);
  o += tapeOf(part(w, 0, g1), 46) + taper(`M${A[0]} ${A[1]} Q${lerp(A[0], W1[0], .4)} ${W1[1] + 26} ${W1[0]} ${W1[1]}`, 56, 124, GREEN, CREAM) + G(px, py, `<g transform="scale(${(1 + .05 * pull * Math.abs(tug)).toFixed(3)} ${(1 - .05 * pull * Math.abs(tug)).toFixed(3)})">${clasp()}</g>`, K, 2 * tug);
  if (pull) o += two.map((q) => [0, 1, 2].map((i) => P(`M${px + q * (150 + i * 46)} ${py - 172 + i * 12} l${q * 22} -38`, c.p.soft, 10, `opacity="${(.45 + .55 * Math.abs(Math.sin(t * 13 + i))).toFixed(2)}"`)).join('')).join('') + two.map((q) => { const v = ((t - z) * 1.7 + (q > 0 ? .5 : 0)) % 1; return G((q < 0 ? x1 : x2) - q * 112, 724 + 90 * v, D('M0 -20 C12 -3 16 5 16 13 A16 16 0 0 1 -16 13 C-16 5 -12 -3 0 -20Z', c.p.soft), 1.1, 0, Math.sin(v * Math.PI)); }).join('');
  return M(c, o); };

/* ─── ٩ · سلام الجدّ: يد تروح، وفي الكفّ حلاوة ─── */
/** القطّ واقفاً على رجليه وذقنه على ذراع: [جسمه خلفها، رأسه وكفّاه فوقها]. المرساة على أعلى الذراع، وh بُعد الأرض. */
const peep = (t: number, h: number, face: string): [string, string] => { const tl = `M30 ${h - 30} C88 ${h - 22} ${104 + 12 * sin(t, .9)} ${h - 70} ${88 + 18 * sin(t, .9)} ${h - 122}`; return [P(tl, NAVY, 38) + P(tl, GOLD, 25) + two.map((q) => { const d = `M${q * 24} ${h - 60} L${q * 30} ${h - 14}`; return P(d, NAVY, 45) + P(d, GOLD, 32); }).join('') + D(`M-44 0 C-52 ${h * .4} -58 ${h * .7} -40 ${h - 34} H40 C58 ${h * .7} 52 ${h * .4} 44 0Z`, GOLD, rim(8)) + el(0, h * .56, 25, h * .26, WH) + P(`M46 ${h * .4} l-18 5 M50 ${h * .56} l-18 4 M-46 ${h * .4} l18 5 M-50 ${h * .56} l18 4`, RUST, 9), G(0, -44, face, .95) + two.map((q) => G(q * 58, 6, R(-19, -17, 38, 36, 16, GOLD, rim(7)) + P('M-6 6 v7 M6 6 v7', HAIR, 4), 1, q * 8)).join('')]; };
const palmsweet: Sc = (c) => { const {t, S} = c, hi = c.at('هلا|hi', .4), wh = c.at('مين|who', 1.2), of = c.at('وقدّم|offer', 1.9), z0 = Math.min(c.at('واحد|one', 3.1), c.d - 1.35), op = Math.max(of + .42, z0 - .42), z = Math.max(z0, op + .2), gy = 1386, k = 1.1, x1 = 72, x2 = 1006, K = 1.12;
  const hey = 1 - cl((t - 1.2) / .4), go = io(t, of, .5), opn = b(t, op, .4), px = 540, py = 1092 + 24 * hey * Math.sin(t * 14), ra = 7 * Math.PI / 180, A: Pt = [x1 + 82 * k, gy - 352 * k], Z: Pt = [x2 - 82 * k, gy - 352 * k], K2 = 1.16, sx = lerp(545, 514, opn), sy = lerp(1080, 1128, opn);
  const f1: Face = t < wh ? {eyes: 'wide', x: .9, y: .1, mouth: 'beam', brow: .3} : t < of ? {eyes: 'wide', x: .5, y: .8, mouth: 'smile', brow: .5} : t < z + .1 ? {eyes: 'wide', x: .9, y: .1, mouth: 'beam', brow: .8} : {eyes: 'wide', x: .9, y: .5, mouth: 'smile', brow: .4}, f2: Face = t < wh ? {x: -.8, y: 0, mouth: 'beam', brow: .3} : t < of ? {x: -1, y: .4, mouth: 'smile', brow: .5} : t < z ? {x: -.7, y: .8, mouth: 'oh', brow: .8, lift: 5} : {x: -.8, y: .8, mouth: 'beam', brow: .9, lift: 7};
  let o = C(540, 990, 388, MIST) + P(`M-80 ${gy + 5} H1160`, NAVY, 12) + el(x1, gy + 4, 160, 12, NAVY, 'opacity=".22"') + el(x2, gy + 4, 160, 12, NAVY, 'opacity=".22"');
  // البقعة المضيئة
  const lamp = b(t, z - .12, .3); if (lamp > 0) o += D(`M${sx - 60} 560 H${sx + 60} L${sx + 176} ${sy + 6} H${sx - 176}Z`, GOLD, `opacity="${(.34 * cl(lamp)).toFixed(2)}"`);
  // التاجر: يسلّم، يعرّف بنفسه، يغمز، ويسحب يده
  o += G(x1, gy, keeper(t, {tilt: 4 * go, f: f1, under: 'r', r: {to: [82, -330], q: 0, hand: ''}, l: {to: [-122, -172]}}), k);
  if (t > of + .1 && t < z + .35) o += G(x1 + 42 * .77, gy - 492 * k - 12 * .77, C(0, 0, 29, SKIN) + P('M-20 2 q20 -22 40 0', HAIR, 9) + P('M34 -20 l16 -12 M40 0 h19', c.p.ink, 6), .77);
  const tag = b(t, wh - .05, .35); if (tag > 0) o += G(x1 - 14, 1150, R(-128, -62, 256, 124, 16, WH, rim(8)) + D('M-128 -30 V-46 Q-128 -62 -112 -62 H112 Q128 -62 128 -46 V-30Z', GREEN) + C(0, -62, 9, STEEL, rim(5)) + U(c, 0, 34, T(0, 0, S('متجرك', 'Your shop'), c.en ? 48 : 62, NAVY)), tag * (1 + .06 * hop(t, wh + .5, .3)), -4 + 5 * wob(t, wh, .9, 2.5));
  // الزبون والقطّ
  const W2: Pt = go < .02 ? [px + 196 * K * Math.cos(ra), py - 196 * K * Math.sin(ra)] : [sx + 212 * K2, sy + 2], armd = `M${Z[0]} ${Z[1]} Q${lerp(Z[0], W2[0], .4)} ${W2[1] + (go < .02 ? 26 : 34)} ${W2[0]} ${W2[1]}`, w2 = go < .02 ? 124 : 104;
  const cat = b(t, of + .35, .4), ct = on(armd, .58), [cb, cf] = peep(t, gy - ct.y + 62, mew(t > z ? 'wide' : 'look', -1, t > z ? .2 : -.2)), cy = ct.y - 62 + 260 * (1 - cat);
  o += G(x2, gy, hero(t, {tilt: t > z ? -3 : 0, f: f2, under: 'l', l: {to: [-82, -330], q: 0, hand: ''}, r: {to: [122, -172]}}), k) + (cat > 0 ? `<clipPath id="fh-floor"><rect x="500" y="500" width="700" height="${gy - 500}"/></clipPath><g clip-path="url(#fh-floor)">${G(ct.x, cy, cb)}</g>` : '') + taper(armd, 56, w2, WH, WH);
  if (go < .02) o += taper(`M${A[0]} ${A[1]} Q${A[0] + 60} ${py + 8} ${px - 196 * K * Math.cos(ra)} ${py - 196 * K * Math.sin(ra)}`, 56, 124, GREEN, CREAM) + G(px, py, clasp(), K);
  else { const H: Pt = [lerp(330, 262, go), lerp(1066, 868, go)], wv = go > .9 ? 11 * Math.sin((t - of) * 10) * (1 - cl((t - z) / .2)) : 0; o += G(sx, sy, stagepalm(lerp(.34, 1, opn)), K2) + taper(`M${A[0]} ${A[1]} Q${lerp(230, 262, go)} ${lerp(1100, 1010, go)} ${H[0]} ${H[1]}`, 52, lerp(124, 58, go), GREEN, CREAM) + G(H[0], H[1], open(), lerp(1.9, 1.15, go), lerp(60, 8, go) + wv); }
  // الحلاوة على المسرح تنحني للجمهور
  const pop1 = b(t, z - .08, .36), bow = hop(t, z + .32, .75); if (pop1 > 0) o += el(sx - 4, sy + 6, 74 * pop1, 15, TAN, 'opacity=".7"') + G(sx - 4, sy + 8, G(0, 0, sweet(t, bow)), 1.36 * pop1, -20 * bow) + [0, 1, 2, 3].map((i) => { const q = (t * 1.1 + i / 4) % 1; return star(sx + [-150, 128, -98, 170][i], 900 + [0, 40, 130, -60][i] - 20 * q, 1.05 * Math.sin(q * Math.PI) * cl(pop1)); }).join('');
  o += cat > 0 ? `<g clip-path="url(#fh-floor)">${G(ct.x, cy, cf)}</g>` : '';
  const say = b(t, hi - .04, .3) * (1 - cl((t - wh + .1) / .15)); if (say > 0) o += G(300, 716, D('M-60 20 L-108 74 L-20 50Z', NAVY) + U(c, 0, 0, R(-104, -56, 208, 112, 44, NAVY) + T(0, 22, S('هلا!', 'Hi!'), 66, WH)), say);
  return M(c, o); };

/* ─── ١٠ · فكّ الرجّال ─── */
const hat = D('M-92 4 C-60 22 60 22 92 4 C70 -8 60 -10 56 -14 L46 -76 C40 -94 14 -84 0 -80 C-14 -84 -40 -94 -46 -76 L-56 -14 C-60 -10 -70 -8 -92 4Z', BARK, rim(8)) + D('M-55 -20 C-30 -10 30 -10 55 -20 L52 -38 C30 -28 -30 -28 -52 -38Z', CREAM);
const lampgrip: Sc = (c) => { const {t, S} = c, y1 = c.at('وافق|yes', 1.25), tap = y1 - .2, pt = tap + .74, st = Math.min(c.at('الشارع|street', 3.7), c.d - 1.12), gy = 1386, k = 1.04, x1 = 138, x2 = 566, k2 = .94;
  const ph = t * 2.7 * 6.283, amp = t > st ? 0 : t > tap && t < pt + .5 ? .6 : 1, s = io(t, st, .42), lamp = 1088, bend = 34 * amp * (.55 + .45 * Math.sin(ph - .5)), hug = (y: number): Pt => [lamp - bend * .5 - 4, y];
  const W: Pt = [770, 990 + 54 * amp * Math.sin(ph)], Sh: Pt = [lerp(930, 976, s), lerp(926 + 26 * amp * Math.sin(ph - .9), gy - 352 * k2, s)], be = lerp(-16 + 36 * amp * Math.sin(ph - 1.5), 5 * wob(t, st + .4, .6, 2.5), s);
  let o = C(640, 990, 384, BLUE) + P(`M-80 ${gy + 5} H1160`, c.p.soft, 12);
  // المتجر وصندوقه
  const shown = io(t, tap - .42, .42), [bk, fr] = postbox(io(t, tap - .6, .2)); o += facade(t, 22, gy) + G(-46, 930, bk, .8);
  // عمود النور
  const pole = `M${lamp} ${gy - 20} Q${lamp - bend * 2} 1010 ${lamp} 700`; o += C(lamp, 668, 104, GOLD, 'opacity=".2"') + C(lamp, 668, 76, GOLD, 'opacity=".25"') + P(pole, NAVY, 38) + P(pole, STEEL, 24) + R(lamp - 44, gy - 34, 88, 38, 9, STEEL, rim(8)) + R(lamp - 30, gy - 62, 60, 30, 7, STEEL, rim(8)) + D(`M${lamp - 34} 704 L${lamp - 48} 634 H${lamp + 48} L${lamp + 34} 704Z`, GOLD, rim(8)) + D(`M${lamp - 60} 636 L${lamp - 26} 608 H${lamp + 26} L${lamp + 60} 636Z`, STEEL, rim(8)) + R(lamp - 36, 700, 72, 16, 6, STEEL, rim(7));
  // الزبون الذي سجّل ووافق ينتظر بأدب، والكمّ يعبر فوق رأسه
  const u = io(t, pt, .36), pat = t > tap && t < pt ? 13 * Math.abs(Math.sin((t - tap) * 13)) : 0, nod = t > pt + .3 ? 9 * Math.sin((t - pt) * 9) : 0;
  const full = `M-46 924 C-50 1040 14 1010 22 880 C32 706 96 664 214 668 C${lerp(330, 344, u)} ${lerp(672, 668, u)} ${lerp(424, 470, u)} ${lerp(740, 706, u)} ${lerp(438, 462, u)} ${lerp(862, 780, u)} C${lerp(442, 456, u)} ${lerp(890, 822, u)} ${lerp(436, 428, u)} ${lerp(930, 838, u)} ${lerp(434, 392, u)} ${lerp(964, 838, u) - pat}`, d = shown < 1 ? part(full, 0, Math.max(.05, shown), 60) : full;
  o += shown > 0 ? sleeve(c, d, u > .5 ? `<g transform="scale(1 -1)">${offer(WH, NAVY, 12)}</g>` : offer(WH, NAVY, 12), shown < 1 ? undefined : lerp(48, 176 + nod, u), .98, 56, [.2, .34, .5, .64, .78], -1) : ''; o += G(-46, 930, fr, .8);
  o += el(x1, gy + 4, 150, 12, NAVY, 'opacity=".4"') + G(x1, gy, hero(t, {tilt: 2 * sin(t, .5) + (t > pt ? 3 * Math.sin((t - pt) * 5) : 0), f: t > pt + .1 ? {eyes: 'calm', mouth: 'beam', brow: .4, lift: 4} : {x: .9, y: .1, mouth: 'beam', brow: .3}, l: {to: [-112, -172]}, r: {to: [178, -338 + 5 * sin(t, .8)], q: -10, hand: offer(), hk: .96}}), k);
  const yes = b(t, y1 - .04, .34); if (yes > 0) o += G(x1 - 4, 1118, C(0, 0, 57, GREEN, rim(8)) + C(0, 0, 47, 'none', `stroke="${WH}" stroke-width="4"`) + U(c, 0, 17, T(0, 0, S('نعم', 'Yes'), 52, WH)), yes * (1 + .07 * hop(t, pt + .3, .3)), -8);
  // الغريب بين اليد والعمود، يرفرف كالعلم
  const kick = two.map((q) => G(q * 40, -200, P('M0 0 V160', BARK, 56) + G(0, 200, kicks), 1, (1 - s) * (q * 12 - 10 + 30 * amp * Math.sin(ph - 2.1 + q * .5)))).join('');
  o += el(lerp(906, 976, s), gy + 4, 130, 11, NAVY, 'opacity=".4"') + G(866, gy, R(-34, -112, 68, 34, 12, 'none', `stroke="${NAVY}" stroke-width="20"`) + R(-34, -112, 68, 34, 12, 'none', `stroke="${RUST}" stroke-width="9"`) + R(-76, -92, 152, 92, 12, BARK, rim(8)) + P('M-76 -52 H76', NAVY, 5) + R(-13, -62, 26, 20, 5, GOLD, rim(5)), 1, -3);
  const handL: Pt = [lerp(W[0], hug(1100)[0], s), lerp(W[1], 1100, s)];
  o += G(Sh[0], Sh[1], G(0, 352, man(t, MANB, {legs: kick, tilt: -be * .5, f: t > st + .2 ? {eyes: 'calm', mouth: 'smile', brow: .6} : {eyes: 'wide', x: -.8, y: .5 * Math.sin(ph), mouth: 'oh', brow: 1.2, lift: 6}, l: {to: reach(Sh, handL, be, k2), q: s > .5 ? 60 : 6, hand: s > .5 ? fist() : ''}, r: {to: reach(Sh, hug(lerp(886, 1010, s)), be, k2), q: s > .5 ? 26 : -10, hand: G(8, 0, fist()), hk: 1.05}})), k2, be);
  const hy = Sh[1] - 214 * k2, up = 22 + 46 * amp * Math.abs(Math.sin(ph / 2 - .6)); o += G(Sh[0] + 214 * k2 * Math.sin(be * Math.PI / 180), hy - lerp(up, 0, s) + 16 * (1 - Math.cos(be * Math.PI / 180)), hat, .72, lerp(16 * Math.sin(ph * .7), 0, s));
  // التاجر المتحمّس
  const saw = t > tap + .08, f2: Face = !saw ? {eyes: 'wide', x: .9, y: .1, mouth: 'beam', brow: .2} : t < pt + .2 ? {eyes: 'wide', x: -1, y: .1, mouth: 'oh', brow: .9} : t < st ? {eyes: 'wide', x: -.9, y: .2, mouth: 'smile', brow: .9} : {eyes: 'wide', x: -.8, y: .2, mouth: 'beam', brow: .6};
  o += el(x2, gy + 4, 150, 12, NAVY, 'opacity=".4"') + G(x2, gy, keeper(t, {tilt: saw ? -5 : 5, up: 9 * amp * Math.abs(Math.sin(ph)), f: f2, l: {to: [-112, -174], q: 26}, r: s > .3 ? {to: [lerp(180, 128, s), lerp(-380, -400, s)], hand: open(), hk: .98, ha: 14} : {to: [(W[0] - 78 - x2) / k, (W[1] - gy) / k], q: -16, hand: ''}}), k);
  if (t < st) o += G(W[0], W[1], grip(SKIN, TAN, 8, SKIN, TAN, 8), 1, 8 * Math.sin(ph + 1)) + [0, 1, 2].map((i) => P(`M${W[0] - 44 + i * 44} ${990 - 128 + (i % 2) * -12} v-30 M${W[0] - 44 + i * 44} ${990 + 124 + (i % 2) * 12} v30`, WH, 9, `opacity="${(amp * (.35 + .6 * Math.abs(Math.sin(ph / 2 + i)))).toFixed(2)}"`)).join('');
  if (shown >= 1 && u < .5) o += sleeve(c, part(full, .84, 1, 24), offer(WH, NAVY, 12), lerp(48, 176, u), .98, 56, [], -1);
  return M(c, o); };

/* ─── ١١ · سمكة ولّا كمّاشة ─── */
/** سمكة مرتخية تطلع من الكفّة: المرساة ذيلها، وجسمها لليمين. */
const fish = (c: Ctx) => D('M66 -40 L86 -70 L118 -40Z M78 36 L92 60 L108 32Z', BLUE, rim(7)) + D('M-6 -20 C36 -56 116 -56 162 -18 C174 -6 172 10 160 18 C112 50 36 46 -6 20Z', c.p.soft, rim(8)) + D('M4 18 C44 40 112 44 156 18 C118 22 54 26 4 6Z', WH) + P('M112 -36 q-16 32 0 64', NAVY, 5) + P('M44 -18 q10 8 0 18 M68 -26 q10 8 0 18 M68 0 q10 8 0 18 M90 -14 q10 8 0 18', BLUE, 5) + C(138, -14, 13, WH) + C(139, -10, 6, HAIR) + D('M124 -16 A14 14 0 0 1 152 -16Z', BLUE) + P('M168 6 q-14 8 -24 0', HAIR, 5);
const bean = (x: number, y: number, r = 0, k = 1) => G(x, y, el(0, 0, 20, 14, GREEN, rim(6)) + P('M-10 -4 q6 -5 12 -4', WH, 4), k, r);
/** برطمان بكلمته: المرساة وسط قاعدته. */
const jar = (c: Ctx, w: string, inner: string) => R(-94, -178, 188, 178, 26, WH, `fill-opacity=".85" ${rim(8)}`) + inner + R(-82, -198, 164, 26, 9, c.p.soft, rim(7)) + P('M-76 -140 V-40', WH, 9) + R(-85, -154, 170, 66, 10, CREAM, rim(6)) + U(c, 0, c.en ? -107 : -106, T(0, 0, w, c.en ? 40 : 52, NAVY));
const gripparade: Sc = (c) => { const {t, S} = c, sq = Math.max(1.28, c.at('شدّ|squeezed', 1.2)), rp = c.at('التقرير|report', 2.2), op = c.at('فتح|opened', 4), ck = Math.min(c.at('ضغط|clicked', 5.9), c.d - 1.08), gy = 1386, k = 1.12, mx = 540, off = rp - .1, hy = 870;
  let o = R(-420, 650, 1960, gy - 650, 0, MIST) + [0, 1, 2, 3, 4, 5].map((j) => P(`M-120 ${742 + j * 108} H1200`, WH, 6) + [0, 1, 2, 3, 4, 5, 6].map((i) => P(`M${-70 + i * 200 + (j % 2) * 100} ${634 + (j + 1) * 108 - (j ? 108 : 92)} v${j ? 108 : 92}`, WH, 6)).join('')).join('') + R(-440, 630, 2000, 30, 8, CREAM, rim(8)) + P(`M-80 ${gy + 5} H1160`, NAVY, 12);
  const hole = (x: number, inner: string) => C(x, hy, 76, CREAM, rim(9)) + C(x, hy, 56, HAIR, rim(6)) + inner;
  // لافتة الصفّ
  o += P('M62 660 L78 700 M282 660 L266 700', NAVY, 7) + G(172, 730, (c.en ? R(-146, -42, 292, 84, 12, WH, rim(8)) : R(-134, -42, 268, 84, 12, WH, rim(8))) + U(c, 0, c.en ? 17 : 20, T(0, 0, S('زباينك', 'Customers'), c.en ? 48 : 60, NAVY)), 1, 1.5 * sin(t, .4));
  // الأطراف يلوّحان
  const wv = (x: number, col: string, fo: string, q: number, a: number) => hole(x, limb(col, fo, `M${x} ${hy + 4} C${x} ${hy + 90} ${x + q * 60} ${hy + 90} ${x + q * 62} ${hy + 6}`, open(), -90 + 90 + a, 1.02, 50, [.5]));
  o += wv(-88, GOLD, RUST, 1, 14 * Math.sin(t * 6)) + wv(1142, BARK, NAVY, -1, 14 * Math.sin(t * 6 + 1.4));
  // السمكة في كفّتها، والكمّاشة في الجهة الثانية
  const fs = t < sq - .16, flop = fs ? 13 * Math.sin(t * 13 - 1.2) * cl((t - .3) * 4) : 9 * wob(t, sq - .16, 1.5, 1.6) + 2 * sin(t, .4), lf = fs ? 22 * Math.sin(t * 13) * cl((t - .3) * 4) : 0, fx = 100, fd = `M${fx} ${hy + 4} C${fx - 6} ${hy + 96} ${fx + 30} ${hy + 104 + lf * .5} ${fx + 88} ${hy + 92 + lf * .8}`;
  o += hole(fx, limb(STEEL, LEAD, fd, fish(c), (fs ? 3 : 76) + flop, 1.08, 50, [.5]));
  const hold = t > sq - .12 && t < off, sqz = hold ? cl((t - sq + .06) / .1) : 0, jit = sqz * 5 * Math.sin(t * 60), gd = `M904 ${hy + 4} C908 ${hy + 104} ${lerp(890, 880, sqz)} ${hy + 128} ${hold ? 838 + jit : 836} ${hold ? hy + 122 : hy + 112}`;
  o += hole(904, limb(BLUE, NAVY, gd, hold ? '' : `<g transform="scale(1 -1)">${offer()}</g>`, hold ? 180 : 176 + 7 * Math.sin(t * 5), 1.12, 58, [.5]));
  // التاجر بين الاثنتين
  const L: Pt = fs ? [308, 1000 + lf * 1.1] : [418, 946], Rr: Pt = hold ? [688 + jit, hy + 122] : [662, 946], at2 = io(t, off, .4), sore = t > off && t < off + 1.12, at3 = io(t, off + 1.12, .3), oww = io(t, off, .24), drop1 = t > op && t < op + 1, f: Face = fs ? {eyes: 'wide', x: -.9, y: .6, mouth: 'worry', brow: .8} : hold ? {eyes: 'wide', x: .7, y: .5, mouth: 'oh', brow: 1.4} : sore ? {eyes: 'wide', x: .9, y: 0, mouth: 'oh', brow: 1} : t < op - .1 ? {eyes: 'wide', x: .3 * Math.sin(t * 2), y: .9, mouth: 'smile', brow: .5} : t < ck - .3 ? {eyes: 'wide', x: .6, y: .95, mouth: drop1 ? 'beam' : 'smile', brow: .5} : {eyes: t > ck + .5 ? 'calm' : 'wide', x: -.6, y: .95, mouth: t > ck + .3 ? 'beam' : 'smile', brow: .7};
  const lo = (p1: Pt): Pt => [(p1[0] - mx) / k, (p1[1] - gy) / k], rest = (q: number): Pt => [mx + q * 144, gy - 178 * k];
  const lT: Pt = fs ? L : t < off ? rest(-1) : [lerp(rest(-1)[0], L[0], at2), lerp(rest(-1)[1], L[1] - 14 * hop(t, ck - .2, .3), at2)], rT: Pt = hold ? Rr : t < sq - .12 ? rest(1) : [lerp(lerp(688, 706, oww), Rr[0], at3), lerp(lerp(hy + 122, 896, oww), Rr[1] - 12 * hop(t, op, .3), at3)], swell = 1 + .3 * cl(1 - (t - off) / 2.2), hurt = cl(1 - (t - off) / 2) * .42;
  o += el(mx, gy + 4, 165, 12, NAVY, 'opacity=".22"') + G(mx, gy, keeper(t, {sq: .05 * sqz * Math.abs(Math.sin(t * 30)), tilt: fs ? -6 : hold ? 7 : 0, up: sqz * (62 + 16 * Math.sin(t * 34)) + 20 * hop(t, off, .3), tip: sqz * 13 * Math.sin(t * 30), f, l: {to: lo(lT), hand: G(6, 0, fist()), hk: 1.05, ...(fs ? {q: -96, ha: -128} : t >= off ? {ha: 90} : {})}, r: hold ? {to: lo(Rr), hand: '', q: -30} : sore ? {to: lo(rT), hand: open() + `<g opacity="${hurt.toFixed(2)}">${open(RED, RED)}</g>`, hk: swell, ha: 8 + 20 * Math.sin(t * 30)} : {to: lo(rT), hand: G(6, 0, fist() + (t > off ? `<g opacity="${hurt.toFixed(2)}">${fist(RED, RED)}</g>` : '')), hk: t > off ? 1.05 : 1, ...(t >= off ? {ha: 90} : {})}}), k);
  if (sore) o += [0, 1, 2].map((i) => P(`M${792 + i * 12} ${800 + i * 38} l${32 - i * 4} ${-14 + i * 12}`, RED, 9, `opacity="${(.35 + .65 * Math.abs(Math.sin(t * 15 + i))).toFixed(2)}"`)).join('');
  if (hold) o += G(764 + jit, hy + 122, grip(SKIN, TAN, 8, SKIN, TAN, 8), 1.14 - .06 * sqz, 0) + G(764 + jit, hy + 122, `<g opacity="${(.4 * sqz).toFixed(2)}">` + [50, 58, 56, 46].map((w, i) => R(-8, -30 + i * 14.5, w, 17, 8.5, RED)).join('') + '</g>', 1.14 - .06 * sqz) + [0, 1, 2, 3, 4].map((i) => { const a = -2.5 + i * .47, r = 92 + 12 * Math.sin(t * 26 + i); return P(`M${764 + r * Math.cos(a)} ${hy + 122 + r * Math.sin(a)} l${30 * Math.cos(a)} ${30 * Math.sin(a)}`, RED, 10); }).join('');
  if (sqz) o += two.map((q) => { const v = ((t - sq) * 2 + (q > 0 ? .5 : 0)) % 1; return G(mx + q * (118 + 30 * v), 800 - 60 * v, D('M0 -20 C12 -3 16 5 16 13 A16 16 0 0 1 -16 13 C-16 5 -12 -3 0 -20Z', BLUE), 1.1, q * 30, Math.sin(v * Math.PI)); }).join('');
  // التقرير: برطمانان على طاولة
  const up = b(t, rp - .04, .42); if (up > 0) { const pile: Pt[] = [[-52, -20], [-8, -19], [38, -20], [-30, -46], [16, -46], [60, -44]], jarY = 1190;
    const fall = (z: number, x0: number, x1: number, y1: number, k2: number) => { const q = (t - z) / .3; return q > 0 && q < 1 ? bean(lerp(x0, x1, q), lerp(-206, y1, q * q), 200 * q, k2) : ''; };
    const inL = pile.map(([x, y], i) => { const z = op + i * .13; return t > z + .3 ? bean(x, y, i * 47, 1.05 + .2 * hop(t, z + .3, .16)) : fall(z, -3, x * .8, y, 1.05); }).join(''), inR = t > ck + .3 ? bean(2, -20 - 26 * hop(t, ck + .3, .22), 12, 1.3) : fall(ck, 1, 2, -20, 1.3);
    o += `<clipPath id="fh-tbl"><rect x="-200" y="500" width="1500" height="${gy - 500}"/></clipPath><g clip-path="url(#fh-tbl)">` + G(0, 420 * (1 - up), G(665, jarY, jar(c, S('فتح', 'Opened'), inL)) + G(415, jarY, jar(c, S('ضغط', 'Clicked'), inR), 1 + .05 * hop(t, ck + .34, .3)) + R(270, jarY - 4, 540, 30, 8, WOOD, rim(8)) + R(292, jarY + 24, 496, 190, 0, KRAFT, rim(8)) + R(330, jarY + 52, 420, 108, 12, CREAM, rim(7)) + U(c, 540, jarY + 128, T(0, 0, S('التقرير', 'Report'), 66, NAVY))) + '</g>';
    if (t > ck + .34) o += [[364, 1140, .85], [470, 1130, 1], [478, 1170, .6]].map(([x, y, q], i) => star(x, y, q * (.35 + .65 * Math.abs(Math.sin((t - ck) * 4 + i * 1.3))) * cl((t - ck - .34) / .12))).join(''); }
  return M(c, o); };

/* ─── ١٢ · اليد التي انتظرت صار لها من يسلّم ─── */
const standposter: Sc = (c) => { const {t, S} = c, sg = c.at('وسجّل|sign', 2.1), hd = c.at('يده|hand', 4.4), nm = c.at('بريد|lynomia', 5.1), gy = 1275, x2 = 726, cx = 470, met = .86;
  const inn = io(t, .2, met - .2), on1 = t > met, x1 = lerp(76, 214, inn), lit = cl((t - .1) / .4), big = on1 ? 1 - .72 * cl((t - met - .9) / .5) + .5 * (hop(t, hd, .5) + hop(t, nm, .7)) : 0, ph = (t - met) * 14, yy = 914 + 22 * big * Math.sin(ph), joy = t > met - .05 && t < Math.max(sg, met + 1) + .1 || t > nm - .05;
  // الواجهة كلها، والباب مضاء في المساء
  let o = R(-420, 600, 1960, gy - 600, 0, BLUE) + `<clipPath id="fh-wall"><rect x="-420" y="600" width="1960" height="${gy - 600}"/></clipPath><g clip-path="url(#fh-wall)">` + C(cx, 950, 452 * (.9 + .1 * lit), GOLD, `opacity="${lit.toFixed(2)}"`) + C(cx, 950, 330, TAPE, `opacity="${(.8 * lit).toFixed(2)}"`) + R(-420, gy - 40, 1960, 40, 0, NAVY, 'opacity=".3"') + '</g>';
  o += G(cx, gy, door(c, 232, 520, lit > .5 ? CREAM : '#24476F')) + awning(-420, 612, 1960, 62, 26, t) + P(`M-80 ${gy + 5} H1160`, c.p.soft, 12);
  const sw = t > sg ? 9 * wob(t, sg, 1.2, 1.8) : 1.5 * sin(t, .4), fl = cl((t - sg + .1) / .2); o += G(cx, 680, P('M-70 0 V34 M70 0 V34', NAVY, 7) + G(0, 72, `<g transform="scale(1 ${Math.abs(1 - 2 * fl).toFixed(2)})">` + R(-116, -44, 232, 88, 14, WH, rim(8)) + U(c, 0, 20, T(0, 0, fl < .5 ? S('أهلاً', 'Hello') : S('سجّل', 'Sign up'), c.en ? 54 : 62, NAVY)) + '</g>', 1 + .08 * hop(t, sg, .35)), 1, sw);
  // الصندوق، والعلّاقة الجديدة وعليها كل ما كان على يده
  const [bk, fr] = postbox(io(t, hd - .62, .25)); o += G(46, 892, bk, .74);
  const sx = 1000, sway = (i: number) => 2.5 * sin(t, .45, i) + 6 * big * Math.sin(ph / 2 + i), legs = `M${sx} ${gy - 60} L${sx - 78} ${gy - 8} M${sx} ${gy - 60} L${sx + 78} ${gy - 8} M${sx} ${gy - 60} V${gy - 6}`, hooks = `M${sx} 748 C${sx - 30} 760 ${sx - 62} 750 ${sx - 70} 718 M${sx} 748 C${sx + 30} 760 ${sx + 62} 750 ${sx + 70} 718 M${sx} 1016 C${sx + 24} 1030 ${sx + 54} 1022 ${sx + 60} 998`;
  o += el(sx, gy + 3, 110, 10, NAVY, 'opacity=".4"') + P(legs, NAVY, 31) + P(legs, WOOD, 19) + P(`M${sx} ${gy - 40} V700`, NAVY, 38) + P(`M${sx} ${gy - 40} V700`, WOOD, 26) + P(hooks, NAVY, 27) + P(hooks, WOOD, 16) + C(sx, 694, 21, GOLD, rim(8));
  o += G(sx - 66, 748, coat(), .8, sway(0)) + G(sx + 64, 748, umbrella, .66, sway(1)) + G(sx + 58, 1024, bag(c), .68, sway(2)) + G(sx, 736, D('M0 0 C-14 -30 -52 -34 -50 -6 C-50 18 -16 14 0 0 C14 -30 52 -34 50 -6 C50 18 16 14 0 0Z M-6 4 L-26 46 L-10 42 L0 8 L10 42 L26 46 L6 4Z', RED, rim(6)) + C(0, 0, 10, RED, rim(5)), 1.05, 3 * sin(t, .6));
  // الاثنان يتصافحان أخيراً: التاجر يرفع قبعته، والزبون كفّه على صدره
  const W: Pt = [cx, yy], lean = 5 * big * Math.sin(ph), peek1 = t > hd - .2 && t < nm - .05, f1: Face = joy ? {eyes: 'calm', mouth: 'beam', brow: .4} : peek1 ? {eyes: 'wide', x: .8, y: .8, mouth: 'beam', brow: .8} : {eyes: 'wide', x: .9, y: .1, mouth: 'beam', brow: .3}, f2: Face = joy ? {eyes: 'calm', mouth: 'beam', brow: .4, lift: 4} : peek1 ? {x: -.9, y: .8, mouth: 'beam', brow: .8, lift: 5} : {x: -.9, y: .1, mouth: 'beam', brow: .3};
  const doff = b(t, met + .05, .35), lift1 = doff * (40 + 10 * big * Math.sin(ph * .5)), heart = b(t, met + .1, .4);
  o += el(x1, gy + 3, 145, 11, NAVY, 'opacity=".3"') + el(x2, gy + 3, 145, 11, NAVY, 'opacity=".3"') + G(x1, gy, keeper(t, {walk: 1.3 * (1 - cl((t - .7) / .16)), flap: .35 * big, up: lift1, tip: -9 * doff, tilt: 5 * inn + lean, f: f1, l: {to: [lerp(-128, -112, doff), lerp(-166, -536 - lift1 * .7, doff)], hand: G(4, 0, fist()), ...(doff > .5 ? {ha: -64} : {})}, r: on1 ? {to: [W[0] - 80 - x1, W[1] - gy], q: -8, hand: ''} : {to: [172, -360], q: -10, hand: offer()}})) + G(x2, gy, hero(t, {flap: .4 * big, tilt: -5 * inn - lean, f: f2, r: {to: [lerp(124, 34, heart), lerp(-168, -262, heart)], ...(heart > .4 ? {hand: open(), ha: -58, hk: .95} : {})}, l: on1 ? {to: [W[0] + 80 - x2, W[1] - gy], q: 8, hand: ''} : {to: [-176, -360], q: 10, hand: offer()}}));
  // القطّ خلف الذراع، ثم الأيدي فوق بعضها
  const ck = .8, cat = b(t, hd + .28, .4), ax = 592, ay = lerp(yy, 923, .6) - 24, down = 330 * (1 - cat), [cb, cf] = peep(t, (gy - ay) / ck, mew(joy ? 'joy' : 'look', -1, .3)); if (cat > 0) o += `<clipPath id="fh-pf"><rect x="300" y="500" width="700" height="${gy - 500}"/></clipPath><g clip-path="url(#fh-pf)">${G(ax, ay + down, cb, ck)}</g>`;
  if (t > nm) o += [-2.7, -2.15, -1.62, 1.2, 1.8, 2.95].map((a, i) => { const q = cl((t - nm - i * .04) / .5), v = 120 * (1 - (1 - q) ** 3), out = 1 - cl((t - nm - .75) / .5); return q <= 0 ? '' : G(cx + v * 1.25 * Math.cos(a), yy + 8 + v * .82 * Math.sin(a), D(HEART, RED, rim(7, WH)), [.8, .62, .62, .8, .7, .6][i] * Math.min(1, q * 3), a * 12, out); }).join('');
  if (on1) o += cord(`M${x1 + 130} ${lerp(923, yy, .5)} L${W[0] - 80} ${W[1]}`, 46, GREEN, 12) + cord(`M${x2 - 130} ${lerp(923, yy, .5)} L${W[0] + 80} ${W[1]}`, 46, WH, 12) + two.map((q) => G(W[0] + q * 78, W[1], R(-13, -29, 26, 58, 7, WH, rim(7)))).join('') + G(W[0], W[1], grip(SKIN, TAN, 9, SKIN, TAN, 9), 1.06);
  const r = io(t, hd - .5, .5), gl = 6 * Math.sin(t * 6) * (r >= 1 ? 1 : 0), E: Pt = [lerp(52, 402, r), lerp(960, yy + 74, r) + gl * .5], d = `M46 890 C46 ${lerp(960, 1030, r)} ${lerp(48, 126, r)} ${lerp(980, 1092, r)} ${lerp(50, 234, r)} ${lerp(970, 1080, r)} C${lerp(51, 318, r)} ${lerp(966, 1070, r)} ${lerp(52, 366, r)} ${lerp(962, E[1] + 50, r)} ${E[0].toFixed(1)} ${E[1].toFixed(1)}`;
  if (r > .03) o += sleeve(c, d, offer(WH, NAVY, 12), lerp(-10, -36 + gl, r), 1.02, 58, [.24, .42, .6, .78]);
  o += G(46, 892, fr, .74);
  if (cat > 0) { o += `<g clip-path="url(#fh-pf)">${G(ax, ay + down, cf, ck)}</g>`; const pw = b(t, hd + .55, .3), px = lerp(ax - 44, cx + 20, pw), py = lerp(ay + 8, yy - 40, pw); if (pw > 0) o += P(`M${ax - 38} ${ay + 8} Q${ax - 70} ${ay - 34 * pw} ${px} ${py}`, NAVY, 36) + P(`M${ax - 38} ${ay + 8} Q${ax - 70} ${ay - 34 * pw} ${px} ${py}`, GOLD, 23) + G(px, py, C(0, 0, 18, GOLD, rim(7)) + C(0, 0, 18, GOLD) + P('M-7 5 v8 M3 7 v7', HAIR, 4)); }
  if (t > met && t < met + .5) o += [-2.9, -2.45, -.7, -.25, .5, 2.6].map((a) => { const q = (t - met) / .5, v = 96 + 56 * q; return P(`M${cx + v * Math.cos(a)} ${914 + v * .8 * Math.sin(a)} l${36 * (1 - q) * Math.cos(a)} ${36 * (1 - q) * Math.sin(a)}`, c.p.deep, 11); }).join('');
  return M(c, o); };

export const FIRSTHELLO: Record<string, Sc> = {coatarm, tiredsmile, counterleap, whomewave, toewave, flapshake, pyjamaguest, eidsleeve, billpalm, palmsweet, lampgrip, gripparade, standposter};
