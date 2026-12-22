/* عدّة «يوميات رسالة»: أبطال الفيلم من أول مشهد إلى آخره. الرسالة الرحّالة وقبعتها وشنطتها، وأختها علامة الاستفهام،
   والكرسي الأصفر، وقطّة المحل، والعميل بثوبه ونظّارته، وموظف المحل، ودفتر اليوميات، وواجهة المحل بعتبتها ودعّاستها.
   كل دالّة تأخذ خياراتها في كائن واحد، فالزيادة عليها لا تكسر من يستعملها. المدير نفسه: boss من folk.ts.
   المقاسات: الرسالة ٣٣٠ طولاً مع القبعة وعرضها ٢٣٦ · أختها ٣٨٠ · الكرسي ٣٠٦ · القطّة ٢٧٠ · الناس ٥٦٠ · الواجهة ٩٠٠×٧٢٠. */
import {R, C, D, P, G, T, cl, lerp, sin, type Ctx} from './kit';
import {RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {WH, HAIR, TAN, NECK, KRAFT, TAPE, CREAM, ASH, STEEL, LEAD, RUST, trou, type Look} from './folk';
export const el = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${x}" cy="${y}" rx="${Math.max(0, rx)}" ry="${Math.max(0, ry)}" fill="${f}" ${q}/>`;
export const two = (f: (s: number) => string) => f(-1) + f(1);
export const blink = (t: number, ph = 0) => (t + ph) % 3.1 < .12 ? .12 : 1;
/** حدّ حبري موحّد لأبطال الفيلم. */
export const ol = (q: string, w = 9) => `stroke="${q}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
/** اتجاه القراءة: ‎-1 في العربية و1 في الإنجليزية. هذه الجهة التي تمشي إليها الرسالة ما لم يُطلب غيرها. */
export const way = (c: Ctx): 1 | -1 => c.en ? 1 : -1;
export type Pt = [number, number];
/** طرف رفيع بحدّ: يُرى على كل أرضية. */
export const limb = (d: string, k: string, w = 10, inner = WH) => P(d, k, w + 13) + P(d, inner, w);
/** يد الرسالة: open كفّ مفتوحة أصابعها باتجاه r (٠ لفوق). */
export const mitt = (x: number, y: number, open = false, r = 0, k = '#0A2846', fill = WH) => open ? G(x, y, P('M-11 -14 L-19 -36 M0 -18 V-42 M11 -14 L19 -36 M-15 -2 L-31 -13', k, 21) + C(0, 0, 21.5, k) + P('M-11 -14 L-19 -36 M0 -18 V-42 M11 -14 L19 -36 M-15 -2 L-31 -13', fill, 9) + C(0, 0, 15.5, fill), 1, r) : C(x, y, 18, fill, ol(k, 7));

/* ── القبعة ── */
export type Hat = {op?: number; col?: string; band?: string; tag?: boolean};
/** قبعة الرحّالة: المرساة وسط حافتها، وعرضها ٢٥٠ وارتفاعها ٩٦. tag وسم أصفر صغير على شريطها. */
export const hat = (c: Ctx, {op = 1, col = KRAFT, band = c.p.vivid, tag = false}: Hat = {}) => { const k = c.p.ink;
  return `<g opacity="${op}">` + D('M-70 0 C-76 -56 -60 -98 -36 -98 C-20 -98 -14 -86 0 -86 C14 -86 20 -98 36 -98 C60 -98 76 -56 70 0Z', col, ol(k)) + P('M-2 -78 C-8 -66 -6 -52 2 -44', BARK, 7) + D('M-71 -2 C-71 -16 -70 -26 -68 -34 C-30 -22 30 -22 68 -34 C70 -26 71 -16 71 -2 C30 10 -30 10 -71 -2Z', band, ol(k, 6))
    + D('M-126 -12 C-104 0 -84 -10 -68 -12 C-30 2 30 2 68 -12 C84 -10 104 0 126 -12 C120 18 58 27 0 27 C-58 27 -120 18 -126 -12Z', col, ol(k)) + P('M-104 7 C-60 17 -20 18 4 18', TAPE, 5, 'opacity=".75"') + (tag ? G(48, -20, R(-13, -16, 26, 36, 5, c.p.pop, ol(k, 5)) + C(0, -8, 3.5, k), 1, 14) : '') + '</g>'; };

/* ── الرسالة الرحّالة ── */
export type Msg = {
  /** جهة المشي والحذاء، وذيل الفقاعة يبقى وراءها */ dir?: 1 | -1;
  /** stand المرساة على الأرض بين القدمين · sit المرساة سطح المقعد والرجلان تتدلّيان إلى ‎+80 · floor قاعدة على الأرض · none الجسم وحده وأسفله عند ٠ */ pose?: 'stand' | 'sit' | 'floor' | 'none';
  walk?: number; /** مكان القدمين (يسار الصورة ثم يمينها) بدل الوقفة */ feet?: Pt[]; /** دوران الحذاءين */ toe?: number[];
  /** اليدان: يسار الصورة ثم يمينها، بالنسبة للمرساة. null يخفي الذراع */ arms?: (Pt | null)[]; /** إزاحة الكوع */ bend?: Pt[]; /** كفّ مفتوحة لكل يد، ودورانها */ open?: boolean[]; turn?: number[];
  look?: number[]; eyes?: 'dot' | 'wide' | 'calm' | 'sleep' | 'shut' | 'none'; mouth?: 'smile' | 'grin' | 'oh' | 'worry' | 'sad' | 'flat' | 'shout' | 'none'; /** موجب: مصمّمة · سالب: قلقانة · ٠ بلا حاجبين */ brow?: number; /** حمرة الخدّين ٠..١ */ cheek?: number; tears?: boolean;
  hat?: boolean; /** ميل القبعة، وارتفاعها عن الرأس */ tilt?: number; lift?: number; /** الوسم الأصفر على شريط القبعة */ tag?: boolean; band?: string;
  /** من ٠ إلى ١: يصير الجسم زجاجاً · ويروح لون الحذاء */ ghost?: number; drain?: number;
  col?: string; line?: string; nod?: number; /** ارتفاع القفزة */ hop?: number;
  /** طبقات تُرسم بمقاس الرسالة نفسه: وراءها · أمام الجسم وتحت الكفّين · فوق الكل */ under?: string; hold?: string; fore?: string};
/** حدّ جسم الرسالة وحده: أسفله عند ٠. لقصّ ما يُرى من خلالها. */
export const BODY = 'M-42 -176 H42 C84 -176 118 -142 118 -100 V-76 C118 -58 112 -42 102 -30 C108 -12 122 4 142 12 C112 20 82 14 62 0 H-42 C-84 0 -118 -34 -118 -76 V-100 C-118 -142 -84 -176 -42 -176Z';
/** حذاء الرسالة: المرساة تحت الكعب، ومقدّمته جهة dir. */
export const boot = (x: number, y: number, dir: number, k: string, q: string, r = 0, op = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${dir} 1)">` + D('M-17 -36 H13 V-17 C28 -15 40 -9 40 1 H-17Z', q, ol(k, 7) + ` fill-opacity="${op}"`) + (op > .4 ? P('M-13 -6 H34', BARK, 5) : '') + '</g>';
/** وجه الرسالة وحده: المرساة منتصف العينين. */
export const msgFace = (c: Ctx, t: number, {look = [0, 0], eyes = 'dot', mouth = 'smile', brow = 0, cheek = 1, tears = false}: Msg = {}, k = c.p.ink) => { const [lx, ly] = look, x = lx * 12, y = ly * 8;
  const eye = two((s) => { const ex = s * 37 + x; return eyes === 'none' ? '' : eyes === 'calm' ? P(`M${ex - 15} ${y + 4} q15 -19 30 0`, k, 8.5) : eyes === 'sleep' ? P(`M${ex - 15} ${y - 3} q15 15 30 0`, k, 8.5) : eyes === 'shut' ? P(`M${ex + s * 13} ${y - 11} L${ex - s * 11} ${y} L${ex + s * 13} ${y + 11}`, k, 8.5)
    : eyes === 'wide' && blink(t, .7) < 1 ? P(`M${ex - 21} ${y - 2} q21 15 42 0`, k, 8.5) : (eyes === 'wide' ? C(ex, y, 25, WH, ol(k, 7)) : '') + `<g transform="translate(${(ex + (eyes === 'wide' ? lx * 9 : 0)).toFixed(1)} ${(y + (eyes === 'wide' ? ly * 9 : 0)).toFixed(1)}) scale(1 ${blink(t, .7)})">` + el(0, 0, 11.5, 14.5, k) + C(4, -5, 4.4, WH) + '</g>'; });
  const m = {smile: P('M-17 37 q17 19 34 0', k, 8.5), grin: D('M-25 32 H25 C22 68 -22 68 -25 32Z', k, ol(k, 5)) + D('M-14 53 Q0 41 14 53 Q0 62 -14 53Z', RED), oh: el(0, 44, 10, 13, k), worry: P('M-24 44 q8 -13 16 0 t16 0 t16 0', k, 8), sad: P('M-18 50 q18 -20 36 0', k, 8.5), flat: P('M-16 42 H16', k, 8.5), shout: el(0, 48, 25, 29, k) + el(0, 63, 14, 10, RED), none: ''}[mouth];
  return eye + (brow ? two((s) => P(`M${s * 20 + x} ${-29 + brow * 9 + y} L${s * 52 + x} ${-30 - brow * 9 + y}`, k, 8)) : '') + (cheek > 0 ? two((s) => el(s * 72 + x * .6, 28 + y * .5, 15, 10, c.p.vivid, `opacity="${(.34 * cheek).toFixed(2)}"`)) : '') + G(x * .8, y * .6, m)
    + (tears ? two((s) => { const q = (t * 1.5 + (s > 0 ? .5 : 0)) % 1; return P(`M${s * 50 + x} ${y + 14} q${s * 12} 14 ${s * 12} 34`, c.p.soft, 9) + G(s * 66 + x, 58 + q * 26, D('M0 -14 C9 -2 10 4 10 8 A10 10 0 0 1 -10 8 C-10 4 -9 -2 0 -14Z', c.p.soft, ol(k, 4)), 1 - q * .4); }) : ''); };
/** الرسالة نفسها. الأذرع والأرجل رفيعة بحدّ، فتُرى على الأرضية القوية والفاتحة والليل. */
export const msg = (c: Ctx, t: number, o: Msg = {}) => {
  const {dir = way(c), pose = 'stand', walk = 0, feet, toe = [0, 0], arms = [[-146, pose === 'stand' ? -86 : -30], [146, pose === 'stand' ? -86 : -30]], bend = [[0, 0], [0, 0]], open = [false, false], turn = [0, 0], hat: hatOn = true, tilt = 0, lift = 0, tag = false, band, ghost = 0, drain = 0, col = WH, line = c.p.ink, nod = 0, hop = 0, under = '', hold = '', fore = ''} = o;
  const k = line, glass = ghost > 0, fo = 1 - .9 * ghost, up = (pose === 'stand' ? -66 : pose === 'sit' ? -3 : pose === 'floor' ? -8 : 0) - hop - walk * 7 * Math.abs(sin(t, 1.7)), inner = glass ? (ghost > .5 ? c.bg : WH) : WH;
  const leg = (s: number) => { const i = s < 0 ? 0 : 1, f = feet?.[i]; if (pose === 'none') return ''; const hx = s * 36, hy = up + (glass ? 4 : -4);
    if (f) return limb(`M${hx} ${hy} Q${(hx + f[0]) / 2 + s * 8} ${(hy + f[1]) / 2} ${f[0]} ${f[1] - 22}`, k, 10, inner) + boot(f[0], f[1], dir, k, KRAFT, toe[i], 1 - drain);
    if (pose === 'sit') return limb(`M${s * 40} ${hy + 4} Q${s * 50} 24 ${s * 48} 52`, k, 10, inner) + boot(s * 48, 80, dir, k, KRAFT, toe[i], 1 - drain);
    if (pose === 'floor') return limb(`M${s * 60} -20 Q${s * 112} -40 ${s * 150} -20`, k, 10, inner) + boot(s * 158, -1, s, k, KRAFT, toe[i] || s * -14, 1 - drain);
    return G(hx, hy, limb(`M0 0 V${-hy - 24 - hop * .5}`, k, 10, inner) + boot(0, -hy - hop * .5, dir, k, KRAFT, toe[i], 1 - drain), 1, s * walk * 24 * sin(t, 1.7)); };
  const arm = (s: number, part: number) => { const i = s < 0 ? 0 : 1, a = arms[i]; if (!a) return ''; const sx = s * (glass ? 119 : 111), sy = up - 74, [x, y] = a, [bx, by] = bend[i] || [0, 0];
    return part ? mitt(x, y, open[i], turn[i] || 0, k, glass ? `${WH}" fill-opacity="${(1 - .9 * ghost).toFixed(2)}` : WH) : limb(`M${sx} ${sy} Q${((sx + x) / 2 + s * 22 + bx).toFixed(1)} ${((sy + y) / 2 + 20 + by).toFixed(1)} ${x} ${y}`, k, 10, inner); };
  const body = `<g transform="scale(${-dir} 1)">` + D(BODY, col, ol(k, 10) + ` fill-opacity="${fo.toFixed(2)}"`) + D('M-112 -72 C-108 -36 -80 -5 -42 -5 H64 C82 7 102 11 120 10 C107 -1 101 -13 96 -31 C84 -19 62 -18 44 -18 H-36 C-72 -18 -102 -38 -112 -72Z', c.p.soft, `opacity="${(.55 * (1 - ghost)).toFixed(2)}"`) + (glass ? P('M-92 -104 C-90 -132 -72 -150 -46 -152 M-94 -80 v4', WH, 9, `opacity="${(.9 * ghost).toFixed(2)}"`) : P('M-94 -96 C-92 -126 -72 -148 -46 -150', WH, 8)) + '</g>';
  return under + leg(-1) + leg(1) + (arms[0] || arms[1] ? two((s) => arm(s, 0)) : '') + G(0, up, body + G(0, -104, msgFace(c, t, {...o, cheek: (o.cheek ?? 1) * (1 - ghost)}, k)) + (hatOn ? G(0, -160 - lift, hat(c, {tag, ...(band ? {band} : {})}), 1, tilt) : ''), 1, nod) + hold + two((s) => arm(s, 1)) + fore; };

/* ── شنطة السفر ── */
export type Bag = {w?: number; h?: number; col?: string; /** وسم على شكل الكرسي الأصفر، معلّق من المقبض */ tag?: boolean; stickers?: boolean; line?: string; handle?: boolean; swing?: number};
/** وسم أصفر بشكل الكرسي نفسه: ظهر وفتحة تحته ومقعد ورجلان. المرساة ثقب الخيط أعلاه، وطوله ١١٢. */
export const chairTag = (c: Ctx, s = 1) => G(0, 0, P('M0 0 V18', CREAM, 6) + D('M-24 14 Q0 6 24 14 Q30 16 29 22 L27 42 Q26 47 21 47 H18 V60 H24 Q28 60 30 64 L35 76 Q36 82 31 82 H28 L32 113 H20 L16 83 H-16 L-20 113 H-32 L-28 82 H-31 Q-36 82 -35 76 L-30 64 Q-28 60 -24 60 H-18 V47 H-21 Q-26 47 -27 42 L-29 22 Q-30 16 -24 14Z M-9 47 V60 H9 V47Z', c.p.pop, ol(c.p.ink, 6) + ' fill-rule="evenodd"') + C(0, 22, 4.5, c.p.ink), s);
/** الشنطة: المرساة أسفل وسطها، ومقبضها يعلوها ٣٦. */
export const bag = (c: Ctx, {w = 210, h = 146, col = WOOD, tag = false, stickers = true, line = c.p.ink, handle = true, swing = 0}: Bag = {}) => { const k = line, x = -w / 2, sg = way(c), brown = col === WOOD, strap = brown ? BARK : LEAD;
  return (handle ? P(`M-30 ${-h} V${-h - 18} Q-30 ${-h - 34} -14 ${-h - 34} H14 Q30 ${-h - 34} 30 ${-h - 18} V${-h}`, k, 24) + P(`M-30 ${-h} V${-h - 18} Q-30 ${-h - 34} -14 ${-h - 34} H14 Q30 ${-h - 34} 30 ${-h - 18} V${-h}`, strap, 10) : '')
    + R(x, -h, w, h, 20, col, ol(k, 9)) + R(x + 5, -h * .3, w - 10, h * .3 - 5, 14, '#000', 'opacity=".1"') + two((s) => R(s * w * .29 - 12, -h + 4, 24, h - 8, 0, strap) + R(s * w * .29 - 17, -h * .62, 34, 24, 5, GOLD, ol(k, 5)))
    + two((s) => D(`M${s * (w / 2 - 5)} ${-h + 40} V${-h + 20} Q${s * (w / 2 - 5)} ${-h + 5} ${s * (w / 2 - 20)} ${-h + 5} H${s * (w / 2 - 40)}Z M${s * (w / 2 - 5)} -40 V-20 Q${s * (w / 2 - 5)} -5 ${s * (w / 2 - 20)} -5 H${s * (w / 2 - 40)}Z`, brown ? CREAM : ASH)) + R(x, -h, w, h, 20, 'none', ol(k, 9))
    + (stickers ? G(-sg * w * .02, -h * .3, C(0, 0, 21, WH, ol(k, 4)) + D('M-13 1 L13 -10 L5 12 L-2 5Z', c.p.vivid), w / 210, -12) : '') + (tag ? G(sg * 30, -h - 26, chairTag(c), .8, -sg * 8 + swing) : ''); };

/* ── أختها الصغيرة ── */
export type Sis = {
  /** من ٠ علامة استفهام محنية إلى ١ علامة تعجّب واقفة */ straight?: number; walk?: number; arms?: (Pt | null)[]; open?: boolean[]; turn?: number[]; feet?: Pt[];
  look?: number[]; eyes?: 'dot' | 'wide' | 'calm' | 'sleep' | 'shut'; mouth?: 'smile' | 'grin' | 'oh' | 'worry' | 'flat' | 'sad'; brow?: number;
  /** حقيبة المدرسة على ظهرها */ pack?: boolean; bow?: boolean; /** نقطتها تحتها؛ false تُخفيها وتطلع الرجلان من الجذع */ dot?: boolean; col?: string; line?: string; hop?: number; under?: string; hold?: string; fore?: string};
/** لون أختها: أزرق السماء، فلا تختلط بوجه ولا بيد ولا بالوردي حولها. */
export const SIS = '#86B9EC';
/** حرف أختها كأنه مطبوع: شريط بطرفين مستويين، من استفهام (٠) إلى تعجّب عريض من فوقه ودقيق من تحته (١). side خطّ لمعة داخله. المرساة على الأرض. */
export const sisMark = (q: number, sx = -1, up = 0, side = 0) => { const A: Pt[] = [[-66, -244], [-74, -348], [72, -362], [76, -272], [80, -214], [0, -214], [0, -142]], Z: Pt[] = [[0, -430], [0, -396], [0, -350], [0, -300], [0, -250], [0, -196], [0, -146]], K = A.map(([x, y], i): Pt => [lerp(x, Z[i][0], q) * sx, lerp(y, Z[i][1], q) + up]);
  const at = (u: number): Pt => { const i = u < .5 ? 0 : 3, v = u < .5 ? u * 2 : u * 2 - 1, m = 1 - v, f = (j: 0 | 1) => m ** 3 * K[i][j] + 3 * m * m * v * K[i + 1][j] + 3 * m * v * v * K[i + 2][j] + v ** 3 * K[i + 3][j]; return [f(0), f(1)]; };
  const off = (u: number, z: number): string => { const [x, y] = at(u), [a, d] = at(Math.min(1, u + .01)), [g, h] = at(Math.max(0, u - .01)), m = Math.hypot(a - g, d - h) || 1, w = lerp(64 + 14 * Math.sin(Math.PI * Math.min(1, u * 1.2)), 104 - 50 * u, cl(q)) / 2 * z; return `${(x + (d - h) / m * w).toFixed(1)} ${(y - (a - g) / m * w).toFixed(1)}`; }, us = Array.from({length: 53}, (_, i) => i / 52);
  return side ? 'M' + Array.from({length: 7}, (_, i) => off(lerp(q > .5 ? .06 : .1, q > .5 ? .3 : .25, i / 6), side)).join(' L') : 'M' + us.map((u) => off(u, 1)).join(' L') + ' L' + us.reverse().map((u) => off(u, -1)).join(' L') + 'Z'; };
/** نقطة أختها وحدها: المرساة مركزها ونصف قطرها ٣٨. */
export const sisDot = (c: Ctx, col = SIS, k = c.p.ink) => C(0, 0, 36, col, ol(k, 9)) + P('M-20 -8 A22 22 0 0 1 -6 -22', WH, 7, 'opacity=".9"');
/** المرساة على الأرض. ظهرها جهة sx (يمين في الإنجليزية ويسار في العربية: ؟)، ووجهها على قوس رأسها. */
export const sis = (c: Ctx, t: number, {straight = 0, walk = 0, arms = [[-62, -122], [62, -122]], open = [false, false], turn = [0, 0], feet, look = [0, 0], eyes = 'dot', mouth = 'smile', brow = 0, pack = true, bow = true, dot = true, col = SIS, line = c.p.ink, hop = 0, under = '', hold = '', fore = ''}: Sis = {}) => {
  const k = line, sx = c.en ? 1 : -1, q = cl(straight, -.2, 1.25), up = -22 - hop - walk * 6 * Math.abs(sin(t, 1.8)), L = (a: number, z: number) => +lerp(a, z, q).toFixed(1), shape = sisMark(q, sx, up);
  const fx = L(4, 0) * sx + look[0] * 6, fy = L(-325, -360) + up + look[1] * 4, sh: Pt = [0, L(-176, -226) + up], base = dot ? -52 : -150;
  const legs = two((s) => { const f = feet?.[s < 0 ? 0 : 1], shoe = (x: number, y: number) => `<g transform="translate(${x} ${y}) scale(${-sx} 1)">` + D('M-13 -20 H8 Q30 -18 30 1 H-13Z', c.p.vivid, ol(k, 6)) + '</g>'; return f ? limb(`M${s * 15} ${base + up} Q${(s * 15 + f[0]) / 2 + s * 8} ${(base + f[1]) / 2} ${f[0]} ${f[1] - 14}`, k, 8) + shoe(f[0], f[1]) : G(s * 15, base + up, limb(`M0 0 V${-base - 16 + 22 + hop * .6}`, k, 8) + shoe(0, -base + 22 + hop * .6), 1, s * walk * 26 * sin(t, 1.8)); });
  const arm = (s: number, part: number) => { const i = s < 0 ? 0 : 1, a = arms[i]; if (!a) return ''; return part ? G(a[0], a[1], mitt(0, 0, open[i], turn[i] || 0, k), .82) : limb(`M${sh[0] + s * 22} ${sh[1]} Q${(sh[0] + s * 22 + a[0]) / 2 + s * 14} ${(sh[1] + a[1]) / 2 + 14} ${a[0]} ${a[1]}`, k, 8); };
  const satchel = pack ? G(sx * L(116, 58), L(-250, -258) + up, R(-34, -46, 68, 92, 20, c.p.vivid, ol(k, 8)) + D('M-30 -40 Q0 -52 30 -40 V-8 Q0 8 -30 -8Z', c.p.deep, ol(k, 5)) + R(-9, -14, 18, 22, 4, GOLD, ol(k, 5)) + P('M-16 -48 q16 -20 32 0', k, 7), 1, sx * L(8, 3)) : '';
  const eye = two((s) => { const x = fx + s * 17; return eyes === 'calm' ? P(`M${x - 8} ${fy - 2} q8 -11 16 0`, k, 6) : eyes === 'sleep' ? P(`M${x - 8} ${fy - 6} q8 9 16 0`, k, 6) : eyes === 'shut' ? P(`M${x + s * 8} ${fy - 13} L${x - s * 6} ${fy - 6} L${x + s * 8} ${fy + 1}`, k, 6) : eyes === 'wide' && blink(t, 1.6) < 1 ? P(`M${x - 12} ${fy - 6} q12 9 24 0`, k, 6) : (eyes === 'wide' ? C(x, fy - 5, 14, WH, ol(k, 5)) : '') + `<g transform="translate(${x + look[0] * 3} ${fy - 5 + look[1] * 2}) scale(1 ${blink(t, 1.6)})">` + el(0, 0, 7, 9, k) + C(2.5, -3, 2.6, WH) + '</g>'; });
  const m = {smile: P('M-9 15 q9 9 18 0', k, 5.5), grin: D('M-12 12 H12 C11 28 -11 28 -12 12Z', k), oh: el(0, 18, 5.5, 7, k), worry: P('M-13 19 q4.5 -8 9 0 t9 0 t9 0', k, 5), flat: P('M-8 17 H8', k, 5.5), sad: P('M-9 21 q9 -10 18 0', k, 5.5)}[mouth];
  return under + legs + satchel + two((s) => arm(s, 0)) + (dot ? G(0, -82 + up, sisDot(c, col, k)) : '') + D(shape, col, ol(k, 10)) + P(sisMark(q, sx, up, sx * .56), WH, 7, 'opacity=".85"') + (pack ? P(q > .5 ? `M${sx * 34} ${-286 + up} Q0 ${-262 + up} ${sx * -34} ${-268 + up}` : `M${sx * 106} ${-292 + up} Q${sx * 76} ${-300 + up} ${sx * 44} ${-282 + up}`, c.p.deep, 9) : '')
    + two((s) => el(fx + s * 28, fy + 12, 7, 5, c.p.vivid, 'opacity=".4"')) + eye + (brow ? two((s) => P(`M${fx + s * 9} ${fy - 21 + brow * 4} L${fx + s * 25} ${fy - 22 - brow * 4}`, k, 5)) : '') + G(fx, fy, m)
    + (bow ? G(L(36, 26) * sx, L(-362, -434) + up, D('M0 0 L-28 -17 Q-35 0 -28 17Z M0 0 L28 -17 Q35 0 28 17Z', c.p.vivid, ol(k, 6)) + C(0, 0, 9, c.p.vivid, ol(k, 6)), 1, sx * L(24, 12)) : '') + hold + two((s) => arm(s, 1)) + fore; };

/* ── الكرسي الأصفر ── */
export type Chair = {col?: string; line?: string; /** رِجل فوق رِجل */ cross?: number; legs?: boolean; glow?: number};
/** ظهر الكرسي ومقعده: ظهر قائم على عمودين، وبينه وبين المقعد فتحة، والمقعد مائل نحونا. بهذا يُقرأ كرسياً بأي حجم وأي ميل. */
const BACK = 'M-80 -298 Q0 -316 80 -298 Q99 -293 97 -274 L92 -222 Q90 -206 73 -204 Q0 -196 -73 -204 Q-90 -206 -92 -222 L-97 -274 Q-99 -293 -80 -298Z', SEAT = 'M-78 -176 H78 Q90 -176 95 -165 L113 -138 V-120 Q113 -106 98 -106 H-98 Q-113 -106 -113 -120 V-138 L-95 -165 Q-90 -176 -78 -176Z';
/** رسم الكرسي الغايب: حدّه وحده منقّطاً، بمقاس الكرسي نفسه ومرساته. */
export const chairGhost = (q = WH, w = 9) => { const x = `stroke-dasharray="1 ${w * 2.1}"`; return two((s) => P(`M${s * 64} -204 V-176`, q, w, x) + P(`M${s * 60} -106 L${s * 66} -30`, q, w, x) + P(`M${s * 92} -104 L${s * 104} -10`, q, w, x)) + P(BACK, q, w, x) + P(SEAT, q, w, x); };
/** المرساة على الأرض. وجه المقعد من ‎-176 خلفاً إلى ‎-138 أماماً، وعرضه ٢٢٦، وظهره إلى ‎-306. */
export const chair = (c: Ctx, {col = c.p.pop, line = c.p.ink, cross = 0, legs = true, glow = 0}: Chair = {}) => { const k = line;
  return (glow > 0 ? [250, 200].map((r) => C(0, -160, r, c.p.pop, `opacity="${(.2 * glow).toFixed(2)}"`)).join('') : '')
    + (legs ? two((s) => P(`M${s * 60} -112 L${s * 66} -24`, k, 25) + P(`M${s * 60} -112 L${s * 66} -24`, BARK, 11)) + two((s) => { const d = cross && s > 0 ? `M90 -108 L${lerp(104, -30, cross)} ${lerp(-10, -46, cross)}` : `M${s * 92} -108 L${s * 104} -10`; return P(d, k, 28) + P(d, WOOD, 14); }) : '')
    + two((s) => P(`M${s * 64} -214 L${s * 68} -158`, k, 29) + P(`M${s * 64} -214 L${s * 68} -158`, WOOD, 13))
    + D(BACK, col, ol(k)) + D('M73 -297 Q96 -292 94 -274 L89 -223 Q87 -209 72 -207 L46 -205 C62 -228 74 -264 73 -297Z', RUST, 'opacity=".34"') + two((s) => C(s * 34, -252, 6.5, RUST)) + P('M-78 -272 Q-78 -284 -64 -287 L-28 -292', WH, 8, 'opacity=".85"')
    + D(SEAT, col, ol(k)) + D('M-113 -138 H113 V-120 Q113 -106 98 -106 H-98 Q-113 -106 -113 -120Z', RUST, 'opacity=".42"') + D(SEAT, 'none', ol(k)) + P('M-108 -138 H108', k, 5, 'opacity=".5"') + P('M-76 -160 H-18', WH, 8, 'opacity=".85"'); };

/* ── قطّة المحل ── */
export type Kitty = {/** يسار الصورة ثم يمينها */ eyes?: ('open' | 'half' | 'shut' | 'wide')[]; look?: number[]; /** يد مرفوعة إلى نقطة */ paw?: Pt | null; mouth?: 'smile' | 'oh'; tail?: number; nod?: number; hold?: string; body?: boolean};
/** وجه القطّة: المرساة مركزه ونصف عرضه ٧٤. نفس ألوان cat وnap في folk.ts. */
export const catFace = (c: Ctx, t: number, {eyes = ['open', 'open'], look = [0, 0], mouth = 'smile'}: Kitty = {}) => D('M-64 -18 L-58 -92 L-10 -52Z M64 -18 L58 -92 L10 -52Z', GOLD) + D('M-53 -42 L-50 -73 L-26 -52Z M53 -42 L50 -73 L26 -52Z', RUST) + el(0, 0, 74, 60, GOLD) + P('M-16 -57 v19 M0 -59 v25 M16 -57 v19 M-72 -4 h17 M72 -4 h-17 M-67 14 h13 M67 14 h-13', RUST, 8)
  + two((s) => { const e = eyes[s < 0 ? 0 : 1], x = s * 28; return e === 'shut' ? P(`M${x - 15} -8 q15 15 30 0`, HAIR, 7.5) : `<g transform="translate(${x} -8) scale(1 ${blink(t, .3)})">` + C(0, 0, e === 'wide' ? 21 : 18, WH) + el(look[0] * 6, look[1] * 5, 8.5, 13, HAIR) + (e === 'half' ? D('M-21 -21 H21 V-1 Q0 -7 -21 -1Z', GOLD) + P('M-18 -2 Q0 -8 18 -2', HAIR, 6) : '') + '</g>'; })
  + el(-13, 25, 19, 15, WH) + el(13, 25, 19, 15, WH) + D('M-10 11 H10 L0 22Z', HAIR) + (mouth === 'oh' ? el(0, 36, 9, 11, HAIR) : P('M0 22 V28 M-15 27 q7 9 15 1 q8 8 15 -1', HAIR, 5)) + P('M36 20 l42 -9 M36 29 l42 3 M-36 20 l-42 -9 M-36 29 l-42 3', WH, 4);
/** قاعدة تواجهنا: المرساة على الأرض، وطولها ٢٧٠. */
export const kitty = (c: Ctx, t: number, o: Kitty = {}) => { const {paw = null, tail = 1, nod = 0, hold = '', body = true} = o;
  return (body ? G(56, -20, P('M0 0 C70 6 92 -44 66 -84 C56 -100 62 -120 82 -122', GOLD, 29) + P('M62 -92 C56 -104 62 -120 82 -122', RUST, 29), 1, 5 * tail * sin(t, .6)) + D('M-74 0 C-98 -74 -66 -150 -44 -172 H44 C66 -150 98 -74 74 0Z', GOLD) + P('M-80 -48 h24 M-78 -74 h20 M-70 -100 h16 M80 -48 h-24 M78 -74 h-20 M70 -100 h-16', RUST, 10) + el(0, -96, 34, 52, CREAM)
    + two((s) => paw && s === (paw[0] < 0 ? -1 : 1) ? '' : R(s * 24 - 19, -86, 38, 86, 18, GOLD) + P(`M${s * 24 - 6} -10 v8 M${s * 24 + 6} -10 v8`, RUST, 4)) + (paw ? P(`M${paw[0] < 0 ? -40 : 40} -132 Q${paw[0] * .9} ${(paw[1] - 100) / 2} ${paw[0]} ${paw[1]}`, GOLD, 38) + el(paw[0], paw[1], 21, 19, CREAM) : '') : '')
    + hold + G(0, -204, catFace(c, t, o), 1, nod); };

/* ── أهل المحل والعميل ── */
/** ذراعا شخص واقف (الكتفان عند ±٨٤، ‎-358). part 1 الكمّان وحدهما، و2 الكفّان وحدهما. */
export const reach = (col: string, hands: (Pt | null)[], part = 0, line = '') => hands.map((h, i) => { if (!h) return ''; const s = i ? 1 : -1, [x, y] = h, d = `M${s * 84} -354 Q${(s * 140 + (x - s * 120) * .3).toFixed(1)} ${((y - 354) / 2 + 40).toFixed(1)} ${x} ${y}`; return (part < 2 ? (line ? P(d, line, 60) : '') + P(d, col, 46) : '') + (part === 1 ? '' : C(x, y, 27, SKIN)); }).join('');
const eyesOf = (t: number, {x = 0, y = 0, eyes = 'dot'}: Look, ph: number) => two((s) => eyes === 'calm' ? P(`M${s * 42 - 18} -8 q18 -20 36 0`, HAIR, 9) : `<g transform="translate(${s * 42} -12) scale(1 ${blink(t, ph)})">` + (eyes === 'wide' ? C(0, 0, 26, WH) : '') + el(x * (eyes === 'wide' ? 13 : 7), y * (eyes === 'wide' ? 13 : 6), 11, 13, HAIR) + '</g>');
const lipsOf = (m: Look['mouth'] = 'smile', y = 72) => ({smile: P(`M-28 ${y} q28 26 56 0`, HAIR, 8), grin: D(`M-40 ${y - 8} H40 C36 ${y + 40} -36 ${y + 40} -40 ${y - 8}Z`, WH, ol(HAIR, 6)), worry: P(`M-28 ${y + 10} q9 -14 18 0 t18 0 t18 0`, HAIR, 8), oh: el(0, y + 8, 14, 17, HAIR)})[m];
/** رأس الموظف: شعر مجعّد ووجه بشوش بلا لحية. المرساة مركز الوجه ونصف عرضه ١٠٠. نفس مفاتيح head في folk.ts. */
export const mateHead = (t: number, l: Look = {}) => { const {brow = 0, mouth = 'smile'} = l;
  return [[-90, -34, 28], [-78, -78, 36], [-42, -110, 40], [4, -122, 42], [48, -110, 40], [82, -78, 35], [92, -36, 27]].map(([x, y, r]) => C(x, y, r, HAIR)).join('') + two((s) => C(s * 97, 16, 22, SKIN) + P(`M${s * 96} 8 q${s * 9} 8 0 17`, TAN, 6)) + D('M-97 -34 C-97 -108 97 -108 97 -34 V28 C97 94 54 128 0 128 C-54 128 -97 94 -97 28Z', SKIN) + [[-62, -80, 27], [-26, -92, 29], [14, -94, 29], [52, -84, 28], [80, -58, 21], [-84, -54, 19]].map(([x, y, r]) => C(x, y, r, HAIR)).join('')
    + two((s) => el(s * 64, 44, 20, 13, RED, 'opacity=".22"')) + P('M-2 2 q-13 24 6 26', TAN, 8) + eyesOf(t, l, .2) + two((s) => P(`M${s * 22} ${-46 - brow * 4} q${s * 20} ${-12 - brow * 6} ${s * 44} ${2 + brow * 8}`, HAIR, 11)) + lipsOf(mouth, 70); };
/** رأس العميل: شعر قصير ونظّارة مدوّرة وشارب خفيف. المرساة مركز الوجه ونصف عرضه ١٠٠. */
export const buyerHead = (t: number, l: Look = {}) => { const {brow = 0, mouth = 'smile'} = l;
  return two((s) => C(s * 97, 14, 21, SKIN)) + D('M-96 -30 C-98 -124 98 -124 96 -30 V28 C96 92 54 126 0 126 C-54 126 -96 92 -96 28Z', SKIN) + D('M-101 0 C-112 -92 -88 -140 -10 -142 C74 -144 114 -96 101 0 C97 -20 94 -40 86 -54 C50 -56 -6 -62 -34 -88 C-46 -66 -66 -54 -88 -50 C-95 -36 -99 -20 -101 0Z', HAIR)
    + two((s) => el(s * 68, 46, 17, 11, RED, 'opacity=".2"')) + two((s) => C(s * 43, -8, 37, WH, 'opacity=".55"') + C(s * 43, -8, 37, 'none', ol(HAIR, 8))) + P('M-7 -12 q7 -8 14 0 M-80 -12 L-97 -16 M80 -12 L97 -16', HAIR, 8) + eyesOf(t, l, 1.1) + two((s) => P(`M${s * 22} ${-58 - brow * 4} q${s * 20} ${-10 - brow * 6} ${s * 44} ${2 + brow * 8}`, HAIR, 9)) + P('M-2 6 q-12 20 6 22', TAN, 8)
    + D('M0 50 C-14 42 -34 44 -46 58 C-28 64 -12 64 0 58 C12 64 28 64 46 58 C34 44 14 42 0 50Z', HAIR) + G(0, 12, lipsOf(mouth, 70), .82); };
export type Folk = {walk?: number; look?: Look; /** الكفّان بالنسبة للمرساة، يسار الصورة ثم يمينها */ hands?: (Pt | null)[]; /** يُرسم بين الجسم والكفّين */ hold?: string; nod?: number; lean?: number; /** بلا ذراعين: ارسمهما بـreach */ bare?: boolean; badge?: boolean};
/** الموظف واقفاً: القدمان على المرساة وطوله ٥٦٠. قميص كحلي ومريلة وردية عليها فقاعة. */
export const mate = (c: Ctx, t: number, {walk = 0, look = {}, hands = [[-120, -190], [120, -190]], hold = '', nod = 0, lean = 0, bare = false}: Folk = {}) => { const q = trou(c) === c.p.ink ? LEAD : TAPE, by = -walk * 8 * Math.abs(sin(t, 1.7)), k = c.p.ink;
  return two((s) => G(s * 34, -200, P('M0 0 V166', q, 56) + `<g transform="scale(${way(c)} 1)">` + D('M-30 170 H8 q28 4 28 30 H-30Z', trou(c) === c.p.ink ? k : HAIR) + '</g>', 1, s * walk * 18 * sin(t, 1.7))) + G(0, by, G(0, -190, G(0, 190, R(-22, -424, 44, 40, 10, NECK) + D('M-100 -176 V-330 C-100 -396 -54 -412 -24 -412 Q0 -388 24 -412 C54 -412 100 -396 100 -330 V-176Z', k) + D('M-66 -160 V-316 Q0 -300 66 -316 V-160 Q0 -146 -66 -160Z', c.p.soft) + P('M-58 -314 L-46 -398 M58 -314 L46 -398', c.p.soft, 12) + R(-36, -240, 72, 46, 9, 'none', ol(k, 5)) + G(0, -278, R(-19, -14, 38, 27, 11, WH) + D('M4 8 L18 24 L18 6Z', WH) + two((s) => C(s * 7, 0, 2.8, k)))
    + (bare ? '' : reach(k, hands, 1)) + hold + G(0, -478, mateHead(t, look), .56, nod) + (bare ? '' : reach(k, hands, 2))), 1, lean)); };
/** العميل واقفاً في بيته: ثوب أبيض وصندل، والقدمان على المرساة وطوله ٥٦٠. */
export const buyer = (c: Ctx, t: number, {walk = 0, look = {}, hands = [[-122, -190], [122, -190]], hold = '', nod = 0, lean = 0, bare = false}: Folk = {}) => { const k = c.p.ink, by = -walk * 7 * Math.abs(sin(t, 1.7)), sg = way(c);
  const slip = (s: number) => G(s * 34, -34 + (s * sin(t, 1.7) > 0 ? -12 * walk : 0), R(-15, -16, 30, 34, 8, SKIN) + `<g transform="scale(${sg} 1)">` + D('M-26 12 C-26 4 40 0 46 24 H-26Z', SKIN) + R(-32, 22, 82, 12, 6, BARK) + D('M-4 8 C14 0 26 6 30 24 H-8Z', BARK) + '</g>');
  return two(slip) + G(0, by, G(0, -190, G(0, 190, R(-22, -424, 44, 40, 10, NECK) + D('M-88 -46 L-98 -330 C-98 -394 -54 -410 -26 -412 Q0 -396 26 -412 C54 -410 98 -394 98 -330 L88 -46 Q0 -30 -88 -46Z', WH, ol(k, 7)) + D('M46 -40 C66 -120 70 -240 62 -330 L92 -320 L84 -47Z', ASH, 'opacity=".8"') + P('M0 -396 V-290', ASH, 8) + [-374, -344, -314].map((y) => C(0, y, 5, k)).join('') + D('M-34 -414 Q0 -388 34 -414 L30 -396 Q0 -374 -30 -396Z', WH, ol(k, 5)) + R(22, -346, 40, 44, 6, 'none', ol(ASH, 6))
    + (bare ? '' : reach(WH, hands, 1, k)) + hold + G(0, -478, buyerHead(t, look), .56, nod) + (bare ? '' : reach(WH, hands, 2, k))), 1, lean)); };

/* ── دفتر اليوميات ── */
export type Page = {/** جهة التجليد: ‎1 يمين الصورة، ‎-1 يسارها. العادي بداية القراءة */ side?: 1 | -1; rules?: boolean; ear?: boolean; line?: string; paper?: string};
/** إطار صفحة من الدفتر: المرساة مركزها. inner يُرسم فوق السطور، ومساحته الصافية (w-130)×(h-70). */
export const page = (c: Ctx, w: number, h: number, inner = '', {side = c.en ? -1 : 1, rules = true, ear = true, line = c.p.ink, paper = CREAM}: Page = {}) => { const x = w / 2, y = h / 2, n = Math.max(3, Math.round(h / 90)), e = ear ? 54 : 1;
  return `<g transform="scale(${side} 1)">` + D(`M${-x + 16} ${-y} H${x - 8} Q${x} ${-y} ${x} ${-y + 8} V${y - 8} Q${x} ${y} ${x - 8} ${y} H${-x + e} L${-x} ${y - e} V${-y + 16} Q${-x} ${-y} ${-x + 16} ${-y}Z`, paper, ol(line, 9)) + (rules ? Array.from({length: Math.floor((h - 90) / 58)}, (_, i) => R(-x + 26, -y + 74 + i * 58, w - 96, 5, 2, c.p.soft, 'opacity=".6"')).join('') : '') + R(x - 66, -y + 5, 5, h - 10, 0, RED, 'opacity=".55"')
    + Array.from({length: n}, (_, i) => { const yy = -y + (i + .5) * h / n; return C(x - 32, yy, 11, line) + P(`M${x - 32} ${yy} C${x - 4} ${yy - 22} ${x + 18} ${yy - 14} ${x + 14} ${yy + 4}`, line, 13) + P(`M${x - 32} ${yy} C${x - 4} ${yy - 22} ${x + 18} ${yy - 14} ${x + 14} ${yy + 4}`, STEEL, 5); }).join('') + (ear ? D(`M${-x} ${y - e} H${-x + e} V${y}Z`, TAPE, ol(line, 7)) : '') + '</g>' + inner; };
export type Diary = {/** ٠ مغلق · ١ مفتوح */ open?: number; w?: number; h?: number; /** ما على الصفحتين: المرساة مركز كل صفحة */ left?: string; right?: string; /** كلمة الغلاف */ title?: string; col?: string};
/** الدفتر السميك: المرساة منتصف كعبه. مغلقاً يمتد من ٠ إلى w باتجاه القراءة، ومفتوحاً صفحة على كل جهة. */
export const diary = (c: Ctx, {open = 1, w = 230, h = 300, left = '', right = '', title = '', col = c.p.deep}: Diary = {}) => { const sg = way(c), k = c.p.ink, f = lerp(1, -1, cl(open)), y = -h / 2;
  const cover = R(-6, y - 10, w + 18, h + 20, 16, col, ol(k)), leaf = [16, 8, 0].map((d) => R(0, y + 4 + d * .3, w - 14 + d * .5, h - 8, 8, d % 16 ? TAPE : CREAM, ol(k, 4))).join(''), lines = Array.from({length: Math.floor((h - 70) / 44)}, (_, i) => R(24, y + 46 + i * 44, w - 66, 5, 2, c.p.soft, 'opacity=".6"')).join('');
  const face = cover + R(w - 34, y - 10, 15, h + 20, 0, c.p.pop, ol(k, 5)) + G(w * .42, y + h * .4, C(0, 0, 44, CREAM, ol(k, 7)) + D('M0 -32 L10 0 L0 32 L-10 0Z', c.p.vivid) + D('M0 -32 L10 0 H-10Z', k)) + (title ? `<g transform="translate(${w * .42} ${y + h * .78}) scale(${sg} 1)">` + T(0, 0, title, 44, CREAM) + '</g>' : ''), A = sg > 0 ? right : left, B = sg > 0 ? left : right;
  return `<g transform="scale(${sg} 1)">` + cover + leaf + (f < .98 ? lines : '') + '</g>' + (f < .98 && A ? G(sg * (w / 2 - 6), 0, A) : '') + `<g transform="scale(${(sg * f).toFixed(3)} 1)">` + (f > 0 ? face : cover + leaf + lines) + '</g>' + (f < -.98 && B ? G(-sg * (w / 2 - 6), 0, B) : '') + R(-7, y - 10, 14, h + 20, 6, col, ol(k, 5)); };

/* ── المحل وعتبته ── */
export type Door = {/** ٠ مغلق · ١ مشرّع */ open?: number; /** ضوء الداخل ٠..١ */ lit?: number; w?: number; h?: number; /** لوحة صغيرة على الزجاج */ sign?: string; signCol?: string; /** ما وراء الباب: المرساة أسفل وسط الفتحة */ inside?: string; frame?: string; glass?: string};
let uid = 0;
/** باب المحل: المرساة أسفل وسطه على العتبة. */
export const door = (c: Ctx, t: number, {open = 0, lit = 0, w = 300, h = 520, sign = '', signCol = RED, inside = '', frame = CREAM, glass = c.p.ink}: Door = {}) => { const k = c.p.ink, id = `dkd${uid = (uid + 1) % 9999}`, sg = way(c), f = Math.cos(cl(open) * 1.32), W2 = w - 44, H2 = h - 26;
  const leaf = R(0, -H2, W2, H2, 6, frame, ol(k, 7)) + R(30, -H2 + 32, W2 - 60, H2 - 142, 6, glass) + (lit > 0 ? R(30, -H2 + 32, W2 - 60, H2 - 142, 6, CREAM, `opacity="${lit.toFixed(2)}"`) : '') + R(30, -H2 + 32, W2 - 60, H2 - 142, 6, 'none', ol(k, 6)) + P(`M52 ${-H2 + 210} L${W2 - 92} ${-H2 + 60} M52 ${-H2 + 262} L${W2 - 60} ${-H2 + 98}`, WH, 9, 'opacity=".2"') + R(30, -84, W2 - 60, 54, 6, TAPE, ol(k, 5)) + R(W2 - 24, -H2 * .5, 13, 74, 6, GOLD, ol(k, 5));
  return R(-w / 2, -h, w, h, 8, c.p.deep, ol(k)) + `<defs><clipPath id="${id}"><rect x="${-W2 / 2}" y="${-H2}" width="${W2}" height="${H2}"/></clipPath></defs>` + R(-W2 / 2, -H2, W2, H2, 0, lit > 0 || open > 0 ? TAPE : k) + (inside ? `<g clip-path="url(#${id})">${inside}</g>` : '')
    + `<g transform="translate(${-sg * W2 / 2} 0) scale(${(sg * f).toFixed(3)} 1)">` + leaf + '</g>' + (sign ? G(-sg * W2 / 2 + sg * f * W2 / 2, -H2 * .62, P('M-44 -30 L0 -62 L44 -30', k, 6) + R(-84, -34, 168, 76, 12, WH, ol(k, 6)) + R(-75, -25, 150, 58, 7, signCol) + T(0, 21, sign, 46, WH), Math.max(.2, f), 2 * sin(t, .3)) : ''); };
export type Mat = {w?: number; h?: number; word?: string; col?: string};
/** دعّاسة الباب من فوق: المرساة مركزها، وعليها كلمة الترحيب. خضراء، فالأصفر في الفيلم كله للكرسي وحده. */
export const mat = (c: Ctx, {w = 330, h = 150, word = c.en ? 'Welcome' : 'أهلاً', col = GREEN}: Mat = {}) => { const k = c.p.ink, n = Math.round(h / 22); return two((s) => Array.from({length: n}, (_, i) => P(`M${s * w / 2} ${-h / 2 + (i + .5) * h / n} h${s * 17}`, k, 9) + P(`M${s * w / 2} ${-h / 2 + (i + .5) * h / n} h${s * 16}`, TAPE, 4)).join('')) + R(-w / 2, -h / 2, w, h, 10, col, ol(k)) + R(-w / 2 + 15, -h / 2 + 15, w - 30, h - 30, 4, 'none', `stroke="${CREAM}" stroke-width="6"`) + (word ? T(0, h * .14, word, Math.min(84, h * .5), WH) : ''); };
export type Facade = {/** نور الواجهة ٠..١ */ lit?: number; /** ما وراء الزجاج: المرساة أسفل وسط الواجهة الزجاجية، وعرضها ٤٦٠ وارتفاعها ٣٤٠ */ inside?: string; open?: number; doorIn?: string; doorLit?: number; sign?: string; signCol?: string; wall?: string; glass?: string; /** اسم عام على اللوحة */ name?: string; /** ستارة تنزل ٠..١ */ blind?: number; step?: boolean};
/** واجهة المحل كاملة: المرساة على الرصيف في وسطها، من x ‎-460 إلى 460 وارتفاعها ٧٢٠. الباب جهة بداية القراءة عند doorX (يمين في العربية) والزجاج في الجهة الثانية عند glassX. الدرجة ارتفاعها ٤٤. */
export const doorX = (c: Ctx) => way(c) * -268;
export const glassX = (c: Ctx) => way(c) * 158;
export const facade = (c: Ctx, t: number, {lit = 0, inside = '', open = 0, doorIn = '', doorLit = lit, sign = '', signCol = RED, wall = c.p.deep, glass = c.p.ink, name = '', blind = 0, step = true}: Facade = {}) => { const k = c.p.ink, id = `dkg${uid = (uid + 1) % 9999}`, gx = glassX(c), dx = doorX(c), n = 9, aw = 960 / n, base = step ? -44 : 0;
  let o = R(-460, -640, 920, 640, 10, wall, ol(k)) + R(-460, -122, 920, 122, 0, '#000', 'opacity=".12"') + R(gx - 252, base - 440, 504, 370, 12, CREAM, ol(k)) + `<defs><clipPath id="${id}"><rect x="${gx - 230}" y="${base - 420}" width="460" height="330"/></clipPath></defs>` + R(gx - 230, base - 420, 460, 330, 0, glass) + (lit > 0 ? R(gx - 230, base - 420, 460, 330, 0, TAPE, `opacity="${lit.toFixed(2)}"`) + `<g clip-path="url(#${id})">` + C(gx, base - 240, 210, c.p.pop, `opacity="${(.4 * lit).toFixed(2)}"`) + '</g>' : '');
  o += `<g clip-path="url(#${id})">` + G(gx, base - 90, inside) + P(`M${gx - 190} ${base - 190} L${gx - 40} ${base - 400} M${gx - 150} ${base - 170} L${gx + 10} ${base - 396}`, WH, 11, `opacity="${lit > .5 ? .35 : .16}"`) + (blind > 0 ? R(gx - 230, base - 420, 460, 330 * blind, 0, CREAM) + Array.from({length: 11}, (_, i) => i * 30 < 330 * blind - 8 ? R(gx - 230, base - 400 + i * 30, 460, 5, 0, TAPE) : '').join('') + R(gx - 230, base - 430 + 330 * blind, 460, 13, 4, BARK) : '') + '</g>' + R(gx - 230, base - 420, 460, 330, 0, 'none', ol(k, 7)) + R(gx - 270, base - 78, 540, 24, 6, WOOD, ol(k, 7));
  o += G(dx, base, door(c, t, {open, lit: doorLit, sign, signCol, inside: doorIn, w: 270, h: 456}));
  for (let i = 0; i < n; i++) { const ax = -480 + i * aw; o += D(`M${ax} -610 H${ax + aw} V-532 A${aw / 2} ${aw / 2.5} 0 0 1 ${ax} -532Z`, i % 2 ? WH : c.p.vivid, ol(k, 7)); }
  return o + R(-486, -652, 972, 48, 10, k) + (name ? G(0, -664, R(-210, -56, 420, 100, 14, CREAM, ol(k)) + T(0, 14, name, 58, k)) : '') + (step ? R(-480, -44, 960, 44, 8, ASH, ol(k)) + R(-475, -20, 950, 16, 0, LEAD, 'opacity=".5"') : ''); };
