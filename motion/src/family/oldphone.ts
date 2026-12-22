/* مشاهد «جوالك القديم» للنوميا أو تي بي: خال متقاعد ينام في درج، ثم يرجع لشغله.
   البطل نفسه في المشاهد الستة: جوال على شاشته وجه بشارب، زاويته مشروخة وعليها لصقة، والشريحة رفيقه المفتول.
   كل مشهد يُرسم مرة واحدة للعربية ويُعكس كاملاً للإنجليزية، والنص وعلامة الصح وحدهما يعودان إلى وجههما. رسم توضيحي بلا ماركة ولا واجهة حقيقية. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, width, type Ctx} from './kit';
import {item, front, RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {spark, face} from './gear';
import {WH, TAPE, CREAM, ASH, RUST, TAN, head, torso, pal} from './folk';
type Sc = (c: Ctx) => string;
const O = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${Math.max(0, rx)}" ry="${Math.max(0, ry)}" fill="${f}" ${x2}/>`;
const flip = (c: Ctx, s: string) => c.en ? `<g transform="translate(1080 0) scale(-1 1)">${s}</g>` : s;
/** داخل مشهد معكوس: يعيد النص والصح إلى وجههما. */
const U = (c: Ctx, x: number, y: number, s: string, k = 1, r = 0, op = 1) => G(x, y, c.en ? `<g transform="scale(-1 1)">${s}</g>` : s, k, r, op);
/** مجموعة بمقياسين: للمطّ والانضغاط وللوجه المعكوس. */
const M = (x: number, y: number, s: string, sx = 1, sy = 1, r = 0) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})">${s}</g>`;
/** قفزة واحدة: صفر، ذروة، صفر. */
const hop = (t: number, a: number, d = .4) => { const k = (t - a) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
/** شكل أبيض بحدّ حبر: الحدّ أولاً ثم التعبئة، فتلتحم القطع المتراكبة. */
const inked = (k: string, f: (c: string, x: string) => string, c = WH, w = 13) => f(k, `stroke="${k}" stroke-width="${w}" stroke-linejoin="round"`) + f(c, '');
const cord = (k: string, d: string, w: number, c = WH) => P(d, k, w + 13) + P(d, c, w);

/* ─── الجوال الخال ─── جسمه ٣٠٠×٥٠٠ ومركزه الصفر، والكتفان عند (±١٤٦، ٤٠) والوركان عند (±٦٢، ٢٤٤). */
type Hand = 'fist' | 'open' | 'thumb' | 'point';
/** يد بقفّاز أبيض: المرساة المعصم والأصابع لفوق. */
const glove = (k: string, h: Hand) => h === 'open' ? P('M-15 -34 L-23 -60 M0 -38 L-1 -68 M15 -34 L22 -60 M-14 -14 L-38 -28', k, 28) + R(-28, -46, 56, 56, 24, k) + P('M-15 -34 L-23 -60 M0 -38 L-1 -68 M15 -34 L22 -60 M-14 -14 L-38 -28', WH, 15) + R(-21.5, -40, 43, 44, 18, WH)
  : (h === 'thumb' ? P('M-10 -34 L-12 -66', k, 30) : h === 'point' ? P('M-8 -40 L-8 -74', k, 28) : '') + R(-30, -48, 60, 58, 26, k) + (h === 'thumb' ? P('M-10 -34 L-12 -66', WH, 17) : h === 'point' ? P('M-8 -40 L-8 -74', WH, 15) : '') + R(-23.5, -41, 47, 45, 20, WH) + P('M4 -26 h12 M4 -12 h12', k, 5);
const bent = (x0: number, y0: number, x1: number, y1: number, q: number) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1; return `M${x0} ${y0} Q${((x0 + x1) / 2 - (y1 - y0) / L * q).toFixed(1)} ${((y0 + y1) / 2 + (x1 - x0) / L * q).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
/** طرف: موضع المعصم، والانثناء، وشكل اليد وزاويتها. */
type Limb = [number, number, number, Hand?, number?];
type Look = {lid?: number; lid2?: number; px?: number; py?: number; brow?: number; ang?: number; curl?: number; puff?: number; mouth?: string};
type Bod = Look & {lit?: number; L?: Limb; R?: Limb; behind?: string; feet?: [number, number, number, number, number, number]; crack?: number; chest?: string; top?: string; turn?: number; fx?: number; fz?: number};
const shoe = (k: string) => inked(k, (q, x) => D('M-22 -26 H8 Q14 -16 32 -12 Q50 -8 50 12 H-24 Q-30 -8 -22 -26Z', q, x), WH, 11) + P('M-22 12 H49', k, 9);
const tash = (u: number) => { const tx = lerp(88, 104, u), ty = lerp(46, -10, u), h = (s: number) => `C${s * 22} -34 ${s * 58} -32 ${s * 76} ${lerp(4, -2, u)} Q${s * lerp(90, 88, u)} ${lerp(20, 8, u)} ${s * tx} ${ty} Q${s * lerp(84, 106, u)} ${lerp(54, 34, u)} ${s * 60} ${lerp(40, 34, u)} C${s * 34} ${lerp(30, 30, u)} ${s * 16} 24 0 12`; return D(`M0 -16 ${h(1)} M0 -16 ${h(-1)}Z`, WH, 'fill-rule="nonzero"'); };
const mug = (c: Ctx, lit: number, o: Look) => { const {p} = c, {lid = 0, px = 0, py = 0, brow = 0, ang = 0, curl = .5, puff = 0, mouth = 'smile'} = o, K = p.ink, skin = (d: string) => D(d, p.soft) + (lit > 0 ? D(d, p.pop, `opacity="${lit.toFixed(2)}"`) : '');
  const eye = (s: number) => { const l = cl(s > 0 ? o.lid2 ?? lid : lid), r = 39, y = -r + 2 * r * l, q = Math.sqrt(Math.max(0, r * r - y * y)); return G(s * 54, -8, l > .93 ? skin(`M-39 0 a39 39 0 1 1 78 0 a39 39 0 1 1 -78 0Z`) + D('M-39 0 a39 39 0 1 1 78 0 a39 39 0 1 1 -78 0Z', K, 'opacity=".2"') + P('M-34 10 Q0 40 34 10', K, 9) : C(0, 0, r, WH) + C(px * 15, py * 15 + 2, 18, K) + C(px * 15 - 6, py * 15 - 5, 6.5, WH) + (l > .02 ? skin(`M${-q} ${y} A${r} ${r} 0 ${l > .5 ? 1 : 0} 1 ${q} ${y}Z`) + D(`M${-q} ${y} A${r} ${r} 0 ${l > .5 ? 1 : 0} 1 ${q} ${y}Z`, K, 'opacity=".2"') + P(`M${-q} ${y} H${q}`, K, 7) : '')); };
  const eb = (s: number) => M(s * 54, -66 - brow, D('M-42 10 C-34 -20 22 -26 44 2 C48 14 36 16 24 8 C6 0 -16 4 -30 18 C-40 24 -47 18 -42 10Z', WH), s, 1, s * ang);
  const lip: Record<string, string> = {smile: P('M-26 70 q26 22 52 0', K, 9), grin: D('M-40 58 H40 C38 108 -38 108 -40 58Z', K) + D('M-24 90 Q0 72 24 90 Q12 97 0 97 Q-12 97 -24 90Z', RED), oh: O(0, 80, 15, 20, K), sad: P('M-24 86 q24 -20 48 0', K, 9), flat: P('M-20 78 h40', K, 9), blow: C(0, 74, 13, p.light) + C(0, 74, 7, K)};
  return [-1, 1].map((s) => O(s * (92 - puff * 4), 36, 18 + puff * 8, 14 + puff * 12, p.light, `opacity="${(.32 + puff * .3).toFixed(2)}"`)).join('') + eye(-1) + eye(1) + eb(-1) + eb(1) + (lip[mouth] ?? mouth) + G(0, 46, tash(curl)); };
const plaster = R(-66, -23, 132, 46, 22, TAPE) + R(-23, -23, 46, 46, 0, WOOD) + [-46, 46].map((x) => [-9, 9].map((y) => C(x - 6, y, 3.6, WOOD) + C(x + 8, y, 3.6, WOOD)).join('')).join('') + [-9, 9].map((y) => C(-9, y, 3.6, TAPE) + C(9, y, 3.6, TAPE)).join('');
/** ذراع واحدة: s=-1 اليسرى و1 اليمنى. تُرسم وحدها حين يمرّ شيء بينها وبين الجسم. */
const arm = (c: Ctx, s: number, a?: Limb) => { if (!a) return ''; const [x, y, q, h = 'fist', r = 0] = a, g = glove(c.p.ink, h); return P(bent(s * 146, 40, x, y, q), c.p.ink, 17) + G(x, y, s > 0 ? `<g transform="scale(-1 1)">${g}</g>` : g, 1, r); };
const uncle = (c: Ctx, o: Bod) => { const {p} = c, {lit = 1, L, R: Rt, behind = '', feet, crack = 1, chest = '', top = ''} = o, K = p.ink;
  const legs = feet ? [-1, 1].map((s, i) => { const [x, y, q] = feet.slice(i * 3, i * 3 + 3); return P(bent(s * 62, 240, x, y - 14, q), K, 18) + M(x, y - 12, shoe(K), s, 1); }).join('') : '';
  const body = R(-136, -240, 302, 502, 50, p.soft) + [-150, -72].map((y) => R(-160, y, 14, 62, 5, p.soft)).join('') + R(-150, -250, 300, 500, 48, ASH) + R(-141, -241, 282, 482, 40, K) + R(-120, -192, 240, 366, 20, p.soft) + (lit > 0 ? R(-120, -192, 240, 366, 20, p.pop, `opacity="${lit.toFixed(2)}"`) : '') + D('M-120 -24 L48 -192 H92 L-120 20Z', WH, 'opacity=".09"')
    + R(-36, -223, 72, 11, 5.5, p.soft) + C(62, -217.5, 6.5, p.soft) + [-2, -1, 0, 1, 2].map((i) => C(i * 20, 208, 5.5, p.soft)).join('')
    + D('M141 -236 L128 -214 L120 -192 H70 L82 -178 L92 -176 L98 -160 L108 -158 L120 -138 V-192Z', K) + P('M82 -178 L50 -182 L28 -166 L-8 -172 M92 -176 L74 -152 L42 -146 M98 -160 L96 -134 M50 -182 L74 -152 M28 -166 L42 -146 L36 -132 M108 -158 L96 -134 L110 -116 M120 -198 L134 -218 M108 -200 L112 -226', WH, 5.5 * crack) + G(-124, -218, plaster, 1, -42);
  return (behind.includes('L') ? arm(c, -1, L) : '') + (behind.includes('R') ? arm(c, 1, Rt) : '') + legs + body + chest + G(0, 0, G(o.fx || 0, 0, mug(c, lit, o), o.fz || 1.08), 1, o.turn || 0) + (behind.includes('L') ? '' : arm(c, -1, L)) + (behind.includes('R') ? '' : arm(c, 1, Rt)) + top; };

/* ─── الشريحة ─── بطاقة ١٤٠×١٧٦ مركزها الصفر، وعضلات بطنها نقاط تلامسها الذهبية. flex من ٠ إلى ١. */
const sim = (c: Ctx, t: number, flex: number, o: {mouth?: 'grin' | 'flat'; px?: number; feet?: boolean; arms?: string} = {}) => { const K = c.p.ink, pu = .5 + .5 * sin(t, 1.6), up = cl(flex);
  const card = (q: string, x: string) => D('M-70 -72 q0 -16 16 -16 H28 L70 -46 V72 q0 16 -16 16 H-54 q-16 0 -16 -16Z', q, x);
  const beef = (q: string, x: string) => { const z = 14 * up * pu; return D(`M58 -30 C66 -48 88 -50 100 -40 C108 ${-66 - z} 142 ${-62 - z} 144 -30 L142 -84 C142 -96 178 -96 178 -84 C188 -44 192 -4 166 14 C140 32 92 32 58 22Z`, q, x) + R(133, -132, 52, 48, 20, q, x); };
  const arm = inked(K, beef) + P('M150 -112 h16 M150 -100 h16', K, 5) + P('M112 -14 q14 -10 26 -4', K, 5);
  return (o.feet === false ? '' : [-1, 1].map((s) => P(`M${s * 28} 84 V122`, K, 16) + M(s * 30, 124, shoe(K), s * .72, .72)).join('')) + (o.arms ?? [-1, 1].map((s) => M(0, 0, arm, s, 1)).join('')) + inked(K, card) + D('M-70 -62 H54 L70 -46 V-40 H-70Z', RED) + P('M-72 -52 L-98 -66 M-72 -48 L-100 -40', RED, 11)
    + [-1, 1].map((s) => C(s * 25 + (o.px || 0) * 5, -14, 9.5, K) + P(`M${s * 40} -36 L${s * 14} -27`, K, 8)).join('') + (o.mouth === 'flat' ? P('M-12 9 h24', K, 6) : D('M-18 2 H18 C17 22 -17 22 -18 2Z', K)) + R(-42, 26, 84, 54, 10, GOLD) + P('M0 26 V80 M-42 44 H42 M-42 62 H42', RUST, 5); };

/* ─── البطارية ─── تعبانة من سنين: المرساة قاعدتها، وtired من ٠ إلى ١ يفرّغها ويقعّدها. */
const cell = (c: Ctx, t: number, tired: number) => { const K = c.p.ink, h = lerp(74, 20, tired), z = cl(tired * 1.4 - .3); return P(`M-24 -10 Q-40 22 -34 54 M24 -10 Q40 22 34 54`, K, 13) + M(-35, 54, shoe(K), -.7, .7) + M(35, 54, shoe(K), .7, .7)
  + M(0, 0, P(`M-64 -96 Q-92 ${lerp(-84, -60, tired)} -86 ${lerp(-40, -14, tired)} M64 -96 Q92 ${lerp(-84, -60, tired)} 86 ${lerp(-40, -14, tired)}`, K, 13) + R(-28, -222, 56, 34, 10, K) + inked(K, (q, x) => R(-64, -194, 128, 194, 28, q, x)) + R(-50, -14 - h, 100, h, 14, RED, `opacity="${tired > .5 ? (.62 + .38 * sin(t, 1.7)).toFixed(2) : 1}"`)
    + [-1, 1].map((s) => z > .8 ? P(`M${s * 25 - 14} -126 q14 13 28 0`, K, 8) : C(s * 25, -124, 14, K, 'opacity=".12"') + C(s * 25, -122, 8.5, K) + R(s * 25 - 17, -142, 34, 14 + 14 * z, 0, WH) + P(`M${s * 25 - 15} ${-128 + 14 * z} h30`, K, 6)).join('') + P('M-13 -88 q6.5 -9 13 0 t13 0', K, 7) + (z > .2 ? D('M1 -89 q7 -7 13 0 V-72 q-6.5 10 -13 0Z', RED) : ''), lerp(1, 1.12, tired), lerp(1, .8, tired), 7 * tired); };
/* ─── يد الطبيب ─── كمّ أبيض من يمين الكادر، وتنتهي بما تمسكه. */
const medic = (c: Ctx, x: number, y: number, ok: number) => { const K = c.p.ink, up = ok ? 330 : 236, d = `M1210 ${y - up} Q${x + 260} ${y - up * .8} ${x + 62} ${y - 34}`; return (ok ? '' : P(`M${x} ${y} C${x + 24} ${y + 86} ${x + 150} ${y + 60} ${x + 170} ${y - 40} S${x + 330} ${y - 300} 1210 ${y - 350}`, K, 11)) + cord(K, d, 62) + G(x + 60, y - 34, R(-8, -38, 24, 76, 8, c.p.pop), 1, ok ? -44 : -34)
  + (ok ? G(x + 18, y - 4, P('M-4 -20 L-12 -70', SKIN, 27) + R(-34, -34, 72, 70, 28, SKIN) + P('M-30 -8 H-4 M-28 10 H-4', TAN, 5), 1, -10) : C(x, y, 42, K) + C(x, y, 32, ASH) + C(x, y, 18, WH) + G(x, y, P('M34 -26 L4 -8', SKIN, 27) + R(14, -56, 60, 62, 27, SKIN) + P('M52 -4 L26 12', SKIN, 23))); };

/* ─── العنكبوت ─── جار الدرج: المرساة أعلى جسمه حيث الخيط. */
const spider = (c: Ctx, t: number, lid = .45, px = 0, py = 0, arm = '') => { const K = c.p.ink; return [-1, 1].map((s) => [0, 1, 2, 3].map((i) => i === 0 && arm && s > 0 ? '' : P(`M${s * 26} ${26 + i * 11} Q${s * (62 + 4 * i)} ${-6 + i * 20 + 3 * sin(t, 1.1, i + s)} ${s * (70 - 4 * i)} ${40 + i * 22 + 4 * sin(t, 1.1, i + s)}`, K, 7)).join('')).join('') + O(0, 40, 40, 38, K) + [-1, 1].map((s) => G(s * 15, 34, C(0, 0, 14, WH) + C(px * 5, py * 5 + 2, 6.5, K) + (lid > 0 ? D(`M-15 ${-14 + 28 * lid} V-15 H15 V${-14 + 28 * lid}Z`, K) : ''))).join('') + P('M-8 58 q8 -7 16 0', WH, 4) + arm; };

/** بطاقة الموظف: حبلها حول كتفيه. وتُرسم في إحداثيات الجوال. */
const badge = (c: Ctx, sw = 0) => { const {p} = c, K = p.ink; return cord(K, `M-148 84 L0 146 L148 84`, 11, p.vivid) + G(0, 140, inked(K, (q, x) => R(-122, 8, 244, 136, 18, q, x), WH, 12) + D('M-122 40 V26 q0 -18 18 -18 H104 q18 0 18 18 V40Z', p.vivid) + R(-26, -10, 52, 24, 8, K) + G(76, 92, R(-34, -44, 68, 88, 12, K) + R(-28, -36, 56, 70, 7, p.pop) + G(0, -2, mug(c, 1, {curl: 1, lid: .1}), .25), 1, 4)
  + U(c, -38, 0, T(0, 88, c.S('موظف', 'New'), 47, K) + T(0, 132, c.S('جديد', 'hire'), 47, K)), 1, sw); };

/* ─── أدوات المشاهد ─── */
/** رسالة صغيرة: فقاعة فيها سطران. */
const puffy = (c: Ctx, f: string, line: string) => inked(c.p.ink, (q, x) => D('M-64 -44 q0 -14 14 -14 H50 q14 0 14 14 V24 q0 14 -14 14 H20 L-6 66 L-4 38 H-50 q-14 0 -14 -14Z', q, x), f, 11) + R(-42, -34, 84, 14, 7, line) + R(-42, -4, 54, 14, 7, line);
/** فقاعة رسالة بمقاس نصّها، وذيلها نحو الجوال. icon يُرسم في مقدّمتها. */
const speech = (c: Ctx, rows: string[], z: number, bg: string, fg: string, icon: string, foot = '', fh = 0) => { const tw = Math.max(foot ? 392 : 0, ...rows.map((r) => width(r, z))), iw = icon ? 128 : 0, w = tw + iw + 84, h = rows.length * z * 1.22 + 62 + fh, x0 = -w / 2; return {w, h, svg: D(`M${x0} ${-h / 2 + 34} q0 -34 34 -34 H${-x0 - 34} q34 0 34 34 V${h / 2 - 34} q0 12 -5 20 L${-x0 + 42} ${h / 2 + 26} L${-x0 - 60} ${h / 2} H${x0 + 34} q-34 0 -34 -34Z`, bg)
  + (icon ? G(-x0 - 34 - 58, -fh / 2, icon) : '') + U(c, -iw / 2, -fh / 2, rows.map((r, i) => T(0, z * .36 + (i - (rows.length - 1) / 2) * z * 1.22, r, z, fg)).join('')) + foot + P(`M${x0 + 26} ${-h / 2 + 46} q4 -20 24 -24`, WH, 9, 'opacity=".55"')}; };
/** الخال في مكانه: مركزه ومقياسه وميله، و(X,Y) في المشهد تصير إحداثيات أطرافه. */
const rel = (cx: number, cy: number, s: number, r: number) => (X: number, Y: number): [number, number] => { const a = -r * Math.PI / 180, x = (X - cx) / s, y = (Y - cy) / s; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
/** العكس: من إحداثيات الجوال إلى المشهد. */
const abs = (cx: number, cy: number, s: number, r: number, x: number, y: number): [number, number] => { const a = r * Math.PI / 180; return [cx + s * (x * Math.cos(a) - y * Math.sin(a)), cy + s * (x * Math.sin(a) + y * Math.cos(a))]; };
/** سلك ملفوف على نفسه: n لفّات بين x0 وx1. */
const coil = (x0: number, x1: number, y0: number, y1: number, n: number, rx: number, ry: number, ph: number) => Array.from({length: Math.round(n * 30) + 1}, (_, i) => { const u = i / Math.round(n * 30), a = u * n * 6.283 + ph; return `${i ? 'L' : 'M'}${(lerp(x0, x1, u) + rx * Math.sin(a)).toFixed(1)} ${(lerp(y0, y1, u) + ry * Math.cos(a) * (1 + .25 * Math.sin(u * 9 + ph))).toFixed(1)}`; }).join('');
const usb = (k: string) => inked(k, (q, x) => R(-15, -52, 30, 34, 4, q, x), ASH, 11) + inked(k, (q, x) => R(-23, -20, 46, 58, 10, q, x), WH, 11);
const prong = (k: string) => P('M-13 -34 V-14 M13 -34 V-14', ASH, 9) + inked(k, (q, x) => R(-31, -18, 62, 50, 14, q, x), WH, 11);
/** بيت عنكبوت في زاوية: ينفتح نحو اليمين والأسفل. */
const web = (L: number, w = 5) => { const A = [0, 24, 47, 70, 90].map((a) => a * Math.PI / 180), q = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; return P(A.map((a) => `M0 0L${q(L, a)}`).join('') + [.4, .66, .9].map((k) => 'M' + q(L * k, 0) + A.slice(1).map((a, i) => `Q${q(L * k * .8, (a + A[i]) / 2)} ${q(L * k, a)}`).join('')).join(''), WH, w); };
const NIGHT = '#8A5320';
/** الدرج مفتوحاً: back الخزانة وجوفها، وfront وجه الدرج. dy كم ينزل وجهه. */
const chest = (c: Ctx, dy = 0) => { const K = c.p.ink; return {
  back: R(88, 1330, 74, 68, 10, NIGHT) + R(918, 1330, 74, 68, 10, NIGHT) + R(84, 672, 912, 672, 16, WOOD) + R(84, 1010, 912, 334, 16, BARK) + R(128, 712, 824, 470, 14, NIGHT) + R(128, 712, 824, 46, 14, K, 'opacity=".28"') + R(56, 632, 968, 52, 16, BARK) + R(56, 632, 968, 34, 16, WOOD),
  walls: D(`M128 1010 L64 ${1176 + dy} V${1300 + dy} H128Z M952 1010 L1016 ${1176 + dy} V${1300 + dy} H952Z`, BARK),
  front: R(44, 1164 + dy, 992, 214, 22, WOOD) + R(44, 1164 + dy, 992, 24, 12, TAPE) + R(88, 1216 + dy, 904, 132, 16, 'none', `stroke="${BARK}" stroke-width="7"`) + C(540, 1286 + dy, 40, BARK) + C(540, 1280 + dy, 36, GOLD) + C(530, 1270 + dy, 10, WH, 'opacity=".7"')}; };
const CORDS: [string, string][] = [['soft', coil(196, 900, 1142, 1122, 6.5, 74, 44, .6)], ['pop', coil(860, 200, 1150, 1120, 5.4, 88, 50, 2.2)], ['light', coil(184, 860, 1126, 1158, 7.3, 64, 38, 4)], ['vivid', coil(480, 900, 1100, 1146, 4.2, 66, 42, 1)], ['light', coil(196, 520, 1108, 1146, 3.6, 72, 36, 5)]];

export const OLDPHONE: Record<string, Sc> = {
  /* الخال نايم في الدرج كأنه سريره، والأسلاك لحافه، والعنكبوت جاره متضايق من شخيره */
  snoredrawer: (c) => { const {t, p} = c, K = p.ink, a = c.at('جوال|phone', .8), dr = c.at('الدرج|drawer', 1.5), per = 1.24, q = ((t + .5) % per) / per, inn = q < .5 ? io(q, 0, .5) : 1 - io(q, .5, .3), out = q > .5 ? Math.sin(cl((q - .5) / .42) * Math.PI) : 0;
    const peek = io(t, a - .05, .22) * (1 - io(t, a + .5, .28)); // يفتح عيناً حين يسمع اسمه ثم يرجع ينام
    const dy = 30 * io(t, -.45, .7) - 32 + 14 * b(t, dr - .05, .4), ch = chest(c, dy), cx = 704, cy = 916 - 5 * inn, s = 1.12, r = 19, at = rel(cx, cy, s, r), [hx, hy] = at(424, 1270 + dy + 5 * inn), pose = (z: string) => G(cx, cy, z, s, r);
    let o = ch.back + ch.walls;
    o += pose(M(0, 250, G(0, -250, uncle(c, {lit: 0, lid: 1, lid2: 1 - .62 * peek, px: -.7, py: .1, brow: 4 * inn + 9 * peek, ang: 6, curl: lerp(.1, .75, out) + .22 * out * Math.sin(t * 46), mouth: O(0, 82, 13 + 5 * inn, 13 + 12 * inn, K), R: [96, -150, 190, 'fist', 60], behind: 'R'})), 1 + .012 * inn, 1 + .022 * inn));
    // لافتة «ممنوع الإزعاج» معلّقة على جدار الدرج وتتأرجح مع كل زفير. تُعاد مرآتها حيث انقلب المشهد كي تُقرأ
    const L = c.en ? ['Do not', 'disturb'] : ['ممنوع', 'الإزعاج'];
    o += C(262, 672, 9, K) + G(262, 672, P('M0 0 L-46 62 M0 0 L46 62', WH, 6) + R(-92, 56, 184, 150, 16, K, 'opacity=".25" transform="translate(5 7)"') + R(-92, 56, 184, 150, 16, '#FFF3D2') + R(-80, 68, 160, 126, 10, 'none', `stroke="${RED}" stroke-width="6"`) + `<g transform="scale(${c.en ? -1 : 1} 1)">` + L.map((w, k) => T(0, 126 + k * 50, w, Math.min(50, 50 * 138 / width(w, 50)), K)).join('') + '</g>', 1, 7 * out + 2 * sin(t, .6));
    o += [0, 1, 2].map((i) => { const k = ((t + .5) / per * .5 + .3 - i / 3 + 1) % 1; return U(c, 486 - 50 * k + 16 * Math.sin(k * 9), 1010 - 260 * k, P('M-20 -22 H20 L-20 22 H20', WH, 13), .5 + 1.05 * k, 12, cl(k * 8) * cl((1 - k) * 6)); }).join('');
    // اللحاف: أسلاك ملفوفة على بعضها، ويده ورجلاه مدلّاة على وجه الدرج
    const LEG = [[330, 250, 1254, 0], [290, 164, 1236, 1.3]], cords = (i: number, j: number) => CORDS.slice(i, j).map(([q1, d]) => cord(K, d, 15, p[q1 as 'soft'])).join('');
    o += cords(0, 2) + LEG.map(([x0, x]) => P(`M${x0} 1180 C${x0 - 10} 1080 ${x + 2} 1072 ${x} 1170`, K, 20)).join('') + cords(2, 5) + G(890, 1112, usb(K), 1, 24) + G(560, 1112, prong(K), 1, -24) + ch.front;
    o += LEG.map(([, x, y, ph]) => { const w = 5 * sin(t, .8, ph); return P(`M${x} 1146 L${x + w} ${y + dy - 20}`, K, 20) + M(x + w, y + dy, shoe(K), -1.3, 1.3, -10 + w); }).join('');
    o += cord(K, `M770 1130 C772 1190 828 1170 830 ${1224 + dy}`, 15, p.light) + G(830, 1272 + dy, usb(K), 1, 180 + 5 * sin(t, .9)) + pose(arm(c, -1, [hx, hy, 30, 'open', 180 - r + 6 * sin(t, .8)]));
    return flip(c, o); },
  /* كشف طبي: الزاوية مشروخة، والبطارية تنهدّ من التعب، ثم تطلع الشريحة من درجها وتستعرض عضلاتها */
  checkup: (c) => { const {t, d, p} = c, K = p.ink, A1 = c.at('مكسور|cracked', d * .1), A2 = c.at('بطاري|battery', d * .27), A3 = Math.max(A2 + .4, c.at('تعبان|tired', d * .4)), A4 = c.at('الشريح|sim', d * .68), A5 = Math.max(A4 + .35, c.at('تشتغل|works', d * .8));
    const ouch = t > A1 ? Math.exp(-(t - A1) * 2.2) : 0, bat = b(t, A2 - .1, .4), low = io(t, A3 - .05, .45), sl = io(t, A4 - .3, .4), up = b(t, A5 - .08, .4), glad = cl(up), slump = low * (1 - sl), cx = lerp(560, 660, sl), cy = 906, s = 1.08, lid = lerp(lerp(.34, .56, slump), .12, glad);
    const px = lerp(lerp(.6, 1, cl(bat)), -1, sl), py = lerp(lerp(-.9, .9, cl(bat)), -.1, sl);
    let o = C(560, 920, 372, p.vivid, 'opacity=".13"');
    // نبض ضعيف يصير قوياً مع الشريحة
    const beat = Array.from({length: 7}, (_, i) => { const x = -70 + i * 190 - (t * 150) % 190, h = lerp(16, 86, glad); return `H${(x + 60).toFixed(1)} l14 ${(-h * .3).toFixed(1)} l16 ${(h * 1.1).toFixed(1)} l20 ${(-h * 1.8).toFixed(1)} l18 ${(h * 1.3).toFixed(1)} l12 ${(-h * .3).toFixed(1)}`; }).join(' '); o += P(`M-120 776 ${beat} H1200`, glad > .5 ? GREEN : p.vivid, 9, `opacity="${glad > .5 ? .6 : .45}"`);
    // السرير: مرتبة وورق فحص وعجلات
    o += P('M176 1236 V1372 M904 1236 V1372 M176 1322 H904', p.soft, 18) + [176, 904].map((x) => C(x, 1380, 18, K) + C(x, 1380, 7, ASH)).join('') + inked(K, (q, x) => R(82, 1104, 200, 74, 34, q, x), WH, 11) + R(56, 1170, 968, 74, 32, p.vivid) + D(`M320 1166 H800 V1288 ${Array.from({length: 24}, (_, i) => `l-20 ${i % 2 ? 16 : -16}`).join(' ')}Z`, WH);
    // الشريحة على درجها
    const tx = lerp(520, 84, sl); o += R(tx, 1016, 560 - tx, 30, 10, K) + R(tx + 6, 1022, 548 - tx, 18, 6, ASH);
    if (t > A4 - .12) { const k = b(t, A4 - .12, .4); o += spark(246, 872, (t - A5) / .7, GOLD, 214, 300, 14) + G(246, 1016, M(0, 0, G(0, -136, sim(c, t, up, {px: glad ? .4 : 1, arms: up > .2 ? undefined : ''})), 1.14 * cl(k), 1.14 * k)); }
    const thermo = G(-6, 82, R(-7, -4, 14, 96, 7, WH) + R(-3, 20, 6, 64, 3, RED), 1, 62) + P('M-18 80 h36', K, 9), sw = 7 * sin(t, .5);
    o += G(cx, cy, uncle(c, {lit: lerp(.42, .85, glad), lid, lid2: Math.max(lid, ouch), px, py, brow: 14 * glad - 6 * slump - 6 * ouch, ang: lerp(16, 0, glad), curl: lerp(.12, 1, glad), mouth: glad > .5 ? 'grin' : ouch > .3 ? 'sad' : thermo, crack: 1 + .9 * ouch,
      feet: [-62 + sw, 378, 6, 62 - sw, 378, -6], L: [-196, 232, -20, 'fist', 180], R: [lerp(196, 170, sl), lerp(232, 172, sl), 20, 'fist', 180]}), s, -3 * slump + 1.2 * sin(t, .4));
    // شظايا من الزاوية لحظة الكلمة
    const sh = (t - A1 + .05) / .8; if (sh > 0 && sh < 1) o += [[70, -96, 17], [150, -50, 21], [136, 30, 14], [0, -104, 14], [176, 70, 12]].map(([x, y, r], i) => G(cx + 150 + x * e(sh, 0, 1), cy - 250 + y * e(sh, 0, 1) + 120 * sh * sh, D(`M0 ${-r} L${r} ${r * .7} L${-r * .8} ${r * .5}Z`, i % 2 ? p.pop : WH, `stroke="${K}" stroke-width="6" stroke-linejoin="round"`), 1.2, 200 * sh * (i % 2 ? 1 : -1), 1 - sh ** 4)).join('') + spark(cx + 146, cy - 256, sh, p.vivid, 60, 130, 9);
    const gone = io(t, A4 - .5, .35), thumb = io(t, A5, .35); o += gone < 1 ? G(420 * gone, 0, medic(c, cx + 66 + 5 * sin(t, .7), 1040, 0)) : thumb > 0 ? G(420 * (1 - thumb), 0, medic(c, 884, 860, 1)) : '';
    if (bat > 0) o += M(894, 1176, cell(c, t, low), 1.12 * cl(bat), 1.12 * bat + .02 * sin(t, .5));
    return flip(c, o); },
  /* مقابلة عمل: يدخل قابسه في المتجر فتنوّر الشاشة والمحل، وتطير له بطاقة موظف */
  hired: (c) => { const {t, d, p, S} = c, K = p.ink, A1 = c.at('تربط|link', d * .26), A2 = Math.max(A1 + .6, c.at('متجر|store', d * .51)), A3 = c.at('يصير|sends', d * .66), A4 = Math.max(A3 + .5, c.at('يرسل|messages', d * .8)), go = io(t, A1 - .1, A2 - A1), on = t > A2 ? 1 : 0, wake = b(t, A2, .4), jolt = on ? Math.exp(-(t - A2) * 5) : 0, tag = cl((t - A3 + .5) / .4), fall = cl((t - A3 + .1) / .16) ** 2, worn = t > A3 + .06;
    const cx = lerp(868, 832, go), cy = 956 - 16 * hop(t, A2 + .02, .34), s = 1.08, r = lerp(3, -2, go) + 3 * jolt * Math.sin(t * 40), at = rel(cx, cy, s, r), px = lerp(694, 622, go), py = 1108, sx = 240;
    const lit = on ? 1 : .42, sign = S('متجرك', 'Your store'), sz = c.en ? 62 : 78, sw = width(sign, sz) + 76;
    let o = C(560, 990, 420, WH, 'opacity=".1"') + R(20, 1386, 1040, 12, 6, K);
    const inside = R(-180, 60, 360, 540, 0, on ? CREAM : ASH) + R(-180, 214, 360, 14, 0, WOOD) + R(-180, 228, 360, 6, 0, BARK) + [item.shoe(p.vivid), item.bag(p.pop), item.cup(GOLD)].map((q, i) => G(-108 + i * 108, 172, q, .72)).join('') + G(0, 366, torso(c, 200) + head(t, {x: 1, y: on ? 0 : .5, eyes: 'dot', mouth: worn ? 'grin' : on ? 'smile' : 'worry', brow: on ? .3 : 1}), .74) + R(-180, 486, 360, 120, 0, WOOD) + R(-190, 474, 380, 22, 8, TAPE) + (on ? '' : R(-180, 60, 360, 546, 0, K, 'opacity=".42"'));
    o += G(sx, 786, front(c, 360, 604, 1, inside)) + G(sx, 704, P(`M${-sw * .3} 40 V74 M${sw * .3} 40 V74`, K, 12) + R(-sw / 2, -56, sw, 104, 22, on ? GOLD : p.soft, `stroke="${K}" stroke-width="9"`) + U(c, 0, 0, T(0, sz * .32, sign, sz, K)), 1 + .06 * jolt);
    // علبة الربط: عليها شعارنا نفسه، ويدخلها القابس
    o += cord(K, `M${px + 40} ${py} C${px + 96} ${py + 6} 716 1230 700 1330 C690 1392 800 1384 ${cx} ${cy + 262}`, 13);
    o += G(502, py, R(-92, -92, 184, 184, 30, K) + R(-80, -80, 160, 160, 22, p.pop) + U(c, 0, 0, `<image href="${c.logo}" x="-62" y="-58" width="124" height="116" preserveAspectRatio="xMidYMid meet"/>`) + R(76, -34, 22, 68, 8, on ? GOLD : p.soft), 1 + .05 * jolt + .07 * hop(t, c.at('لنوميا|lynomia', .2), .5));
    const [hx, hy] = at(px + 44, py + 6), free = io(t, A3 + .1, .4);
    const wave: Limb = [lerp(hx, -212, free), lerp(hy, -150 + 10 * sin(t, 1.5), free), lerp(30, 60, free), free > .5 ? 'open' : 'fist', lerp(90, -16 + 12 * sin(t, 1.5), free)];
    o += G(cx, cy, uncle(c, {lit, lid: lerp(.3, .04, cl(wake)), px: -1, py: worn ? -.1 : .5, brow: 4 + 14 * cl(wake) + 10 * jolt, ang: on ? 0 : 8, curl: lerp(.25, 1, cl(wake)), mouth: worn ? 'grin' : on ? 'oh' : 'smile', feet: [-66, 400, 6, 66, 400, -6], chest: worn ? badge(c, 9 * Math.exp(-(t - A3) * 2) * Math.sin((t - A3) * 9)) : '',
      L: free > 0 ? wave : undefined, R: [190, 214, 20, 'fist', 180]}), s, r);
    o += G(px, py, prong(K), 1.25, -90) + (free > 0 ? '' : G(cx, cy, arm(c, -1, wave), s, r));
    if (tag > 0 && !worn) o += G(lerp(300, cx, tag), lerp(1010, cy - 300 * (1 - fall), tag) - 60 * Math.sin(tag * Math.PI), badge(c), s * lerp(.5, 1, tag), lerp(-40, r, tag));
    // رسايلك تطلع من يده
    o += [0, 1, 2].map((i) => { const a = A4 - .1 + i * .26, k = cl((t - a) / 1.3); return k <= 0 || k >= 1 ? '' : G(590 - 60 * k + 34 * Math.sin(k * 5 + i), lerp(742, 610, k), puffy(c, [GREEN, WH, GOLD][i], [WH, p.soft, K][i]), .3 + .62 * e(k, 0, .4), 8 * Math.sin(k * 5 + i), 1 - k ** 5); }).join('');
    o += spark(596, py, (t - A2) / .5, GOLD, 70, 150, 12);
    return flip(c, o); },
  /* ينفخ الرسايل كفقاعات صابون: كل فقاعة تطلع مع جملتها وتطير لعميلها */
  sender: (c) => { const {t, d, p, S, en} = c, K = p.ink, A = [c.at('طلبك|order', 0), c.at('شحنتك|parcel', d * .34), c.at('هذا|here', d * .62)], z = en ? 54 : 70, cx = 832, s = 1.08, lift = Math.max(...A.map((a) => io(t, a - .55, .3) * (1 - io(t, a + .45, .35)))), wind = Math.max(...A.map((a) => cl((t - a + .3) / .15) * cl((a + .42 - t) / .15)));
    const cy = 956 + 5 * wind, r = -3 * wind + 1.2 * sin(t, .5), at = rel(cx, cy, s, r), rx = 598, ry = 1058, wy = lerp(1196, ry, lift), [hx, hy] = at(rx + 6, wy + 150);
    let o = C(720, 1000, 400, p.vivid, 'opacity=".13"') + R(20, 1386, 1040, 12, 6, K);
    const dots = [0, 1, 2, 3, 4, 5].map((i) => R(-196 + i * 67, -40, 57, 80, 12, WH) + C(-167.5 + i * 67, 0, 13 * b(t, A[2] + .3 + i * .06, .25), K)).join('');
    const B = [speech(c, en ? ['Your order', 'is confirmed'] : ['طلبك تأكّد'], z, GREEN, WH, U(c, 0, 0, C(0, 0, 50, WH) + PD('M-22 2 L-6 20 L24 -16', GREEN, 13, e(t, A[0] + .3, .3)))),
      speech(c, en ? ['Your parcel is', 'on its way'] : ['شحنتك', 'في الطريق'], z, GOLD, K, G(0, 58, pal(c, 86, 82, RED, t, {arms: 0, leg: 30, step: 1, look: -1}), 1, 0)),
      speech(c, [S('رمز التحقّق', "Here's your code")], en ? 52 : 62, p.pop, WH, '', G(0, 40, dots), 104)];
    const Y = en ? [706, 940, 1190] : [690, 906, 1160];
    o += G(cx, cy, uncle(c, {lit: 1, lid: lerp(.1, .5, wind), px: -1, py: lerp(-.5, .5, wind), brow: lerp(14, -4, wind), ang: -10 * wind, curl: 1, puff: wind, mouth: wind > .4 ? 'blow' : 'grin', feet: [-66, 400, 6, 66, 400, -6], chest: badge(c, 2 * sin(t, .6)), R: [150, 190, 90, 'fist', 180]}), s, r);
    // الحلقة، وأثر النفخة
    o += cord(K, `M${rx} ${wy + 52} L${rx + 6} ${wy + 164}`, 12, GOLD) + C(rx, wy, 50, WH, `opacity="${.25 + .3 * wind}"`) + C(rx, wy, 50, 'none', `stroke="${K}" stroke-width="27"`) + C(rx, wy, 50, 'none', `stroke="${GOLD}" stroke-width="14"`) + G(cx, cy, arm(c, -1, [hx, hy, 34, 'fist', 0]), s, r);
    if (wind > .1) o += [-16, 6, 28].map((y, i) => P(`M${760 - 30 * ((t * 3 + i * .3) % 1)} ${ry - 18 + y} H${712 - 20 * ((t * 3 + i * .3) % 1)}`, WH, 8, `opacity="${wind.toFixed(2)}"`)).join('');
    A.forEach((a, i) => { const k = b(t, a - .12, .5), f = io(t, a + .42, .55), q = B[i]; if (k <= 0) return; const x1 = 48 + q.w / 2, x0 = rx - 40 - q.w / 2 * k; o += M(lerp(x0, x1, f), lerp(i === 2 ? Y[2] : ry, Y[i], f) + 6 * sin(t, .4, i * 2), q.svg, k * (1 + .02 * sin(t, 1.1, i)), k * (1 - .02 * sin(t, 1.1, i)), 1.5 * sin(t, .35, i)); });
    // رغوة صغيرة تطير مع كل نفخة
    A.forEach((a, i) => { for (let j = 0; j < 4; j++) { const k = (t - a - .16 * j) / 1.25, z = [20, 12, 16, 10][(j + i) % 4]; if (k > 0 && k < 1) o += G(rx + [-2, 38, 14, 50][j] + 10 * Math.sin(k * 6 + j * 2), ry - 74 - 260 * k, C(0, 0, z, WH, `fill-opacity=".7" stroke="${p.pop}" stroke-width="5"`) + P(`M${-z * .5} ${-z * .1} q${z * .1} ${-z * .4} ${z * .5} ${-z * .45}`, p.pop, 4), cl(k * 7), 0, cl((1 - k) * 4)); } });
    return flip(c, o); },
  /* أرجوحة حبالها أسلاك الشاحن: وجهه يدور مع الشاشة كأي جوال ينام على جنبه، وتحته دفتر من وافقوا وعليه حارس */
  charger: (c) => { const {t, d, p, S} = c, K = p.ink, A1 = c.at('الشاحن|charger', d * .15), A2 = c.at('رسايله|messages', d * .34), A3 = c.at('بس|only', d * .5), A5 = c.at('رقمه|number', d * .73), A6 = c.at('ووافق|agreed', d * .8);
    const a = 1.4 * sin(t, .3), q = a * Math.PI / 180, ro = (x: number, y: number): [number, number] => [540 + (x - 540) * Math.cos(q) - (y - 600) * Math.sin(q), 600 + (x - 540) * Math.sin(q) + (y - 600) * Math.cos(q)], on = cl((t - A1) / .25), fill = io(t, A1, 1.5), LX = 128, RX = 952, RY = 826;
    let o = C(540, 960, 400, WH, 'opacity=".1"') + R(20, 1386, 1040, 12, 6, K);
    // المشترك، والشاحنان، والسلكان
    const [lx, ly] = ro(LX, RY), [rx, ry] = ro(RX, RY), cab = [`M112 730 C112 776 ${lx} 782 ${lx} ${ly}`, `M968 730 C968 776 ${rx} 782 ${rx} ${ry}`];
    o += R(56, 590, 968, 62, 22, K) + [1, 2, 3].map((i) => G(112 + i * 214, 621, R(-36, -19, 72, 38, 10, p.soft) + R(-15, -9, 8, 18, 4, K) + R(7, -9, 8, 18, 4, K))).join('') + cab.map((z) => cord(K, z, 13)).join('') + [112, 968].map((x) => G(x, 640, inked(K, (z, x2) => R(-40, 0, 80, 92, 18, z, x2)) + D('M8 18 L-16 52 H-2 L-8 78 L16 42 H2Z', on ? GOLD : p.soft))).join('');
    // الأرجوحة: ظهرها، ثم هو، ثم وجهها
    const back = `M${LX} ${RY} C220 880 300 860 420 860 H700 C800 860 880 880 ${RX} ${RY} C940 940 900 1076 760 1084 H330 C190 1076 140 940 ${LX} ${RY}Z`, face1 = `M${LX} ${RY} C190 936 270 1000 390 1002 H740 C840 1000 900 936 ${RX} ${RY} C940 940 900 1076 760 1084 H330 C190 1076 140 940 ${LX} ${RY}Z`;
    const cx = 598, cy = 876, s1 = 1.05, turn = -90 * b(t, .4, .45), calm = lerp(.18, .62, io(t, A1 + .5, .7)) * (1 - io(t, A6, .3)) + .2 * io(t, A6, .3), foot = 7 * sin(t, .9);
    const batt = G(0, 136, R(-16, -66, 32, 16, 5, WH) + R(-34, -54, 68, 112, 14, WH) + R(-26, -46, 52, 96, 8, K) + R(-21, 45 - 86 * lerp(.16, 1, fill), 42, 86 * lerp(.16, 1, fill), 5, fill > .3 ? GREEN : RED) + (on ? D('M7 -30 L-15 6 H-2 L-7 34 L15 -4 H2Z', WH) : ''), 1, -90);
    let h = D(back, p.soft, `stroke="${K}" stroke-width="11" stroke-linejoin="round"`) + P(`M344 846 Q272 838 ${212 + foot * .3} ${806 + foot}`, K, 19) + M(202 + foot * .3, 806 + foot, shoe(K), -1.15, 1.15, 82 + foot * .5);
    h += G(cx, cy, uncle(c, {lit: lerp(.6, 1, fill), lid: calm, px: lerp(-.2, -.6, on), py: .7, brow: 6 + 8 * on * (1 - fill), curl: lerp(.5, 1, fill), mouth: 'smile', turn, fx: 24, fz: .98, chest: batt}), s1, 90) + P(`M344 900 Q270 868 ${196 - foot * .3} ${760 - foot * .4}`, K, 19) + M(188 - foot * .3, 752 - foot * .4, shoe(K), -1.15, 1.15, 104 - foot * .6);
    h += `<clipPath id="oph-cloth"><path d="${face1}"/></clipPath>` + D(face1, WH, `stroke="${K}" stroke-width="13" stroke-linejoin="round"`) + `<g clip-path="url(#oph-cloth)">` + Array.from({length: 7}, (_, i) => P(`M${196 + i * 122} 806 Q${lerp(290, 790, i / 6)} 986 ${lerp(330, 760, i / 6)} 1106`, p.pop, 42)).join('') + '</g>' + D(face1, 'none', `stroke="${K}" stroke-width="7" stroke-linejoin="round"`) + Array.from({length: 11}, (_, i) => P(`M${lerp(320, 770, i / 10)} 1086 v${16 + 4 * sin(t, .6, i)}`, WH, 9)).join('');
    const lazy = 5 * sin(t, .6); h += P(`M672 1004 Q664 1040 ${684 + lazy} 1070`, K, 18) + G(684 + lazy, 1072, glove(K, 'open'), 1.05, 174 - lazy);
    o += G(540, 600, G(-540, -600, h), 1, a);
    // الكهرباء تمشي في السلكين
    if (on) o += cab.map((z) => P(z, GOLD, 9, `stroke-dasharray="2 24" stroke-dashoffset="${(-t * 60).toFixed(1)}"`)).join('') + spark(112, 688, (t - A1) / .5, GOLD, 60, 100, 9) + spark(968, 688, (t - A1) / .5, GOLD, 60, 100, 9);
    // دفتر الموافقين
    const row = (x: number, y: number, i: number) => G(x, y, G(84, 0, face(28, [p.pop, GREEN, RED, GOLD, p.soft][i], undefined, p.light)) + [0, 1, 2, 3, 4, 5].map((j) => C(38 - j * 16, 0, lerp(3.5, 6, b(t, A5 - .05 + j * .03 + i * .04, .25)), t > A5 + j * .03 + i * .04 ? K : ASH)).join('') + R(-108, -24, 48, 48, 10, 'none', `stroke="${p.soft}" stroke-width="5"`) + U(c, -84, 0, PD('M-17 0 L-4 15 L24 -20', GREEN, 12, e(t, A6 - .05 + i * .09, .25))));
    const page = 'M0 -112 C40 -134 180 -136 268 -120 V108 C180 94 40 98 0 122Z';
    o += G(334, 1268, D('M-284 -126 H284 V122 H-284Z', p.pop, `stroke="${K}" stroke-width="12" stroke-linejoin="round"`) + D(page, WH) + M(0, 0, D(page, WH), -1, 1) + D('M0 -112 C18 -122 40 -127 62 -129 V99 C36 102 14 110 0 122Z', K, 'opacity=".08"') + U(c, 140, -72, T(0, 14, S('وافقوا', 'Agreed'), 56, K)) + row(140, -8, 0) + row(140, 62, 1) + row(-138, -84, 2) + row(-138, -12, 3) + row(-138, 60, 4));
    // الحارس: يوقف الرسالة عند «بس»، ويسمح لها عند «وافق»
    const stop = io(t, A3 - .1, .25) * (1 - io(t, A6 + .1, .3)), nod = hop(t, A6 + .1, .3);
    const hips = (s: number) => M(0, 0, cord(K, 'M70 -12 L126 14 L84 58', 34) + inked(K, (z, x) => O(78, -16, 24, 21, z, x)), s, 1), halt = cord(K, 'M-70 -12 L-126 -6 L-134 -66', 34) + G(-134, -78, glove(K, 'open'), .92, -6 + 4 * sin(t, 2)) + inked(K, (z, x) => O(-78, -16, 24, 21, z, x));
    o += G(872, 1254 + 8 * nod, sim(c, t, 0, {mouth: stop > .5 ? 'flat' : 'grin', arms: (stop > .5 ? halt : hips(-1)) + hips(1)}) + R(-52, -34, 46, 32, 11, K) + R(6, -34, 46, 32, 11, K) + P('M-52 -26 H52', K, 8) + P('M-40 -24 l10 14 M18 -24 l10 14', WH, 5, 'opacity=".8"'), 1.02);
    // رسالة تنزل من الأرجوحة: توقف عند كفّ الحارس، ثم تدخل الدفتر
    const m0 = b(t, A2 - .05, .35), m1 = io(t, A2 + .25, Math.max(.3, A3 - A2 - .3)), m2 = io(t, A6 + .15, .4);
    if (m0 > 0) o += G(lerp(lerp(700, 690, m1), 634, m2), lerp(lerp(1110, 1136, m1), 1142, m2) - 60 * Math.sin(m2 * Math.PI) + 4 * sin(t, .8) * (1 - m2), puffy(c, GREEN, WH), .82 * m0, 4 * sin(t, .9));
    return flip(c, o); },
  /* يقفز من الدرج إلى الدوام: ربطة عنق وشنطة، والشريحة معه، والعنكبوت يودّعه */
  drawerposter: (c) => { const {t, d, p} = c, K = p.ink, J = c.at('جوالك|old', d * .22), A2 = Math.max(J + .5, c.at('شغل|job', d * .5)), A3 = Math.max(A2 + .4, c.at('لنوميا|lynomia', d * .66)), op = b(t, .02, .45), up = b(t, J - .1, .5), out = up > .82, land = cl((t - J - .1) / .4), kit = b(t, A2 - .1, .4), bob = land * 8 * sin(t, .45);
    let o = '';
    // وهج خلف القفزة
    o += G(540, 912, D(Array.from({length: 40}, (_, i) => { const a = i / 40 * 6.283, r = (i % 2 ? 306 : 360) + 6 * cl(up); return `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; }).join('') + 'Z', p.vivid), lerp(.86, 1, cl(up)), t * 5);
    // الدرج: جوفه وأسلاكه
    const py = lerp(1034, 1092, op), sc = lerp(.93, 1, op);
    o += D(`M170 1004 H910 L1000 ${py + 20} V1240 H80 V${py + 20}Z`, BARK) + D(`M190 1018 H890 L960 ${py + 30} H120Z`, NIGHT);
    const wires = ([['soft', coil(170, 910, 1090, 1084, 6.5, 70, 34, .6)], ['pop', coil(860, 200, 1096, 1078, 5, 84, 36, 2.2)], ['light', coil(170, 880, 1090, 1100, 7.3, 60, 30, 4)]] as [string, string][]).map(([q, z]) => cord(K, z, 13, p[q as 'soft'])).join('');
    const panel = wires + G(540, py, R(-474, 0, 948, 192, 22, WOOD) + R(-474, 0, 948, 24, 12, TAPE) + R(-434, 50, 868, 112, 16, 'none', `stroke="${BARK}" stroke-width="7"`) + C(0, 110, 38, BARK) + C(0, 104, 34, GOLD) + C(-9, 95, 9, WH, 'opacity=".7"'), sc);
    // هو: يطلّ بعينيه، ثم يقفز
    const cx = lerp(540, 548, up), cy = lerp(1030, 836, up) + bob, s = .95, r = 8 * land + 1.5 * land * sin(t, .45, 1), look = Math.sin(t * 5);
    const tie = G(0, 150, D('M-44 -26 L0 2 L-30 34Z M44 -26 L0 2 L30 34Z', WH, `stroke="${K}" stroke-width="9" stroke-linejoin="round"`) + G(0, 4, D('M-13 8 L13 8 L34 118 L0 158 L-34 118Z', p.vivid, `stroke="${K}" stroke-width="10" stroke-linejoin="round"`) + P('M-20 62 L18 42 M-28 100 L26 74', WH, 9) + D('M-20 -14 H20 L13 14 H-13Z', p.vivid, `stroke="${K}" stroke-width="10" stroke-linejoin="round"`), 1, 13 + 9 * sin(t, 1.1)), land);
    const hand: Limb = [lerp(214, 288, kit), lerp(-160, -16, kit), 40, 'fist', lerp(14, 172, kit)], hero = uncle(c, {lit: 1, lid: out ? .02 : .12, px: out ? .1 : .9 * look, py: out ? .2 : .1, brow: 12 + 10 * hop(t, J, .5), curl: 1, mouth: out ? 'grin' : 'smile', chest: '', top: tie, L: out ? [-226, -200, -46, 'fist', -14] : undefined, R: out ? hand : undefined,
      feet: out ? [lerp(-60, -132, land), lerp(262, 356, land), 46, lerp(60, 176, land), lerp(262, 322, land), 60] : undefined});
    const him = G(cx, cy, hero, s, r);
    o += out ? panel : him + panel + [372, 708].map((x) => G(x, py + 26, glove(K, 'fist'), 1.05)).join('');
    if (out) { const [bx, by] = abs(cx, cy, s, r, hand[0], hand[1] + 14); if (kit > 0) o += G(bx, by, inked(K, (z, x) => R(-34, -8, 68, 44, 14, z, x), GOLD, 11) + R(-16, 10, 32, 30, 5, WH) + inked(K, (z, x) => R(-122, 28, 244, 168, 22, z, x), WOOD) + R(-122, 96, 244, 12, 0, BARK) + G(0, 112, R(-62, -56, 124, 112, 16, WH, `stroke="${K}" stroke-width="8"`) + U(c, 0, 0, `<image href="${c.logo}" x="-50" y="-48" width="100" height="96" preserveAspectRatio="xMidYMid meet"/>`), b(t, A3 - .05, .35)), kit, 4 * sin(t, .6)) + spark(bx, by + 112, (t - A3) / .6, GOLD, 130, 190, 14); o += him; }
    // الشريحة على حافة الدرج
    const sk = b(t, J + .25, .4); if (sk > 0) o += G(208, py + 6, M(0, 0, G(0, -136, sim(c, t, b(t, A2, .4), {px: .6, arms: t > A2 ? undefined : ''})), .78 * cl(sk), .78 * sk));
    // الجار يودّعه بمنديل
    const w = 22 * sin(t, 1.3), wave = P(`M26 26 Q62 12 ${70 + w * .4} -22`, K, 7) + G(70 + w * .4, -24, D(`M0 0 Q18 ${-26 + w * .4} 50 -16 Q42 6 56 26 Q26 22 4 6Z`, WH, `stroke="${K}" stroke-width="6" stroke-linejoin="round"`), 1, w);
    o += G(856, py + 10, P('M0 0 V46', WH, 4) + G(0, 40, spider(c, t, .1, -1, -.6, wave), 1.12), b(t, .3, .4), 3 * sin(t, .5));
    return flip(c, o); },
};
