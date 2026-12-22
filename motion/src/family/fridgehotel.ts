/* مشاهد «أوتيل البرّاد» لهايدروجين (fridge-hotel): كريم تي كي إن ساكن بالغلط مع اللبنة، والبرّاد أوتيل وموظّفه بطريق.
   البطريق واحد من المشهد الثاني إلى الآخر: طاقيته ووجهه وببيونته نفسها. العبوة صورة حقيقية لا يلمسها رسم.
   الهيئة تلوّن الرسم ليلكياً وحدها، والذهبي لعنصر واحد في كل مشهد داخل <g data-gold="1">. */
import {R, C, D, P, G, b, e, io, cl, lerp, sin, shade, type Ctx} from './kit';
import {RED, GOLD, WOOD, BARK, SKIN} from './goods';
import {WH, HAIR, TAN, RUST} from './folk';
type Sc = (c: Ctx) => string;
type Pt = [number, number];
const BOTTLE = 'tkn-cream', BOX = 'tkn-cream-box';
const f1 = (n: number) => n.toFixed(1);
const E = (x: number, y: number, rx: number, ry: number, f: string, x2 = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(Math.max(0, rx))}" ry="${f1(Math.max(0, ry))}" fill="${f}" ${x2}/>`;
const two = (f: (s: number) => string) => f(-1) + f(1);
const gold = (s: string) => `<g data-gold="1">${s}</g>`;
const hop = (t: number, a: number, d = .4) => { const k = (t - a) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
const jolt = (t: number, a: number, amp = 8, sp = 34, fade = 5) => t < a ? 0 : amp * Math.exp(-(t - a) * fade) * Math.sin((t - a) * sp);
/** علامة + بميل الشعار: r نصف ارتفاعها. */
const plusD = (r: number) => { const a = r * .37, w = r * .97; return 'M' + [[-a, -r], [a, -r], [a, -a], [w, -a], [w, a], [a, a], [a, r], [-a, r], [-a, a], [-w, a], [-w, -a], [-a, -a]].map(([x, y]) => f1(x - y * .197) + ' ' + f1(y)).join('L') + 'Z'; };
/** حافّة حول الرسمة كلها بلون واحد: تفصل الداكن عن الأرضية الداكنة، والأبيض عن الفاتحة. */
const rim = (s: string, col: string, w = 6) => s.replace(/<(path|circle|rect|ellipse)\b([^>]*?)\/>/g, (_, n, a) => { const none = /fill="none"/.test(a), sw = /stroke="(?!none)/.test(a) ? +(/stroke-width="([\d.]+)"/.exec(a)?.[1] ?? 1) : 0;
  return `<${n}${a.replace(/\s(fill|stroke|stroke-width|stroke-linejoin|opacity)="[^"]*"/g, '')} fill="${none ? 'none' : col}" stroke="${col}" stroke-width="${f1(sw + w * 2)}" stroke-linejoin="round"/>`; }) + s;
type Mood = {x?: number; y?: number; eyes?: 'open' | 'joy' | 'shut' | 'wide' | 'side'; mouth?: 'smile' | 'grin' | 'oh' | 'flat' | 'worry' | 'yawn'; brow?: number};
/** عينان بيضاوان وفم: g نصف المسافة، r نصف قطر العين، my مكان الفم تحتهما. */
const mug = (t: number, g: number, r: number, my: number, {x = 0, y = 0, eyes = 'open', mouth = 'smile', brow}: Mood, skin = '', ink = HAIR, ph = 0) => { const blink = (eyes === 'open' || eyes === 'side') && (t + ph) % 3.1 < .1, w = r * .3;
  return two((s) => G(s * g, 0, eyes === 'joy' ? P(`M${-r} ${r * .35} q${r} ${-r * 1.5} ${r * 2} 0`, ink, w) : eyes === 'shut' || blink ? P(`M${-r} 0 q${r} ${r * .8} ${r * 2} 0`, ink, w) : E(0, 0, r, r * (eyes === 'wide' ? 1.22 : 1.1), WH) + E(x * r * .42, y * r * .42, r * .54, r * .62, HAIR) + C(x * r * .42 - r * .18, y * r * .42 - r * .22, r * .18, WH) + (eyes === 'side' ? R(-r - 5, -r * 1.3, r * 2 + 10, r * .92, 0, skin) + P(`M${-r - 2} ${-r * .4} H${r + 2}`, ink, w * .9) : '')) + (brow === undefined ? '' : P(`M${s * g - r * .8} ${f1(-r * 1.65 - (s > 0 ? brow : brow * .2) * r * .5)} q${r * .8} ${-r * .4} ${r * 1.6} 0`, ink, w * 1.05)))
    + G(0, my, {smile: P(`M${-r * .8} 0 q${r * .8} ${r * .75} ${r * 1.6} 0`, ink, w), grin: D(`M${-r} ${-r * .2} H${r} C${r} ${r * 1.1} ${-r} ${r * 1.1} ${-r} ${-r * .2}Z`, ink) + R(-r * .75, -r * .2, r * 1.5, r * .3, 0, WH), oh: E(0, r * .2, r * .36, r * .46, ink), flat: P(`M${-r * .6} 0 H${r * .6}`, ink, w), worry: P(`M${-r * .9} ${r * .2} q${r * .3} ${-r * .6} ${r * .6} 0 t${r * .6} 0 t${r * .6} 0`, ink, w), yawn: E(0, r * .5, r * .62, r * .9, ink) + E(0, r * .95, r * .36, r * .3, RED)}[mouth]); };

/* ---------- البطريق ---------- المرساة على الأرض بين القدمين، وطوله مع الطاقية نحو ٤٠٠ وعرضه ٢٤٠. */
type Guin = Mood & {la?: Pt; ra?: Pt; cap?: boolean; lean?: number; step?: number; shorts?: boolean; tiptoe?: number; lens?: number};
const cap = (c: Ctx) => R(-60, -26, 120, 30, 10, c.p.deep) + D('M-54 -14 L-48 -66 Q0 -80 48 -66 L54 -14Z', c.p.deep) + R(-58, -28, 116, 15, 6, c.p.soft) + C(0, -76, 11, c.p.soft) + C(0, -46, 10, WH);
const flip = (a: Pt, z: Pt, col: string) => { const mx = (a[0] + z[0]) / 2 + (z[0] < a[0] ? -8 : 8), my = (a[1] + z[1]) / 2 + 18; return P(`M${a} Q${f1(mx)} ${f1(my)} ${f1(z[0])} ${f1(z[1])}`, col, 44); };
const guin = (c: Ctx, t: number, {la = [-138, -96], ra = [138, -96], lean = 0, step = 0, shorts = false, tiptoe = 0, x = 0, y = 0, eyes = 'open', mouth = 'smile', brow, ...o}: Guin = {}) => { const {p} = c, K = p.vivid, dark = c.bg === p.vivid, hat = o.cap !== false, shut = eyes === 'open' && (t + .8) % 3.4 < .1;
  const legs = two((s) => { const u = step * Math.max(0, s * Math.sin(t * 9)); return tiptoe ? P(`M${s * 44} -44 V${f1(-tiptoe - 10 - u * 40)}`, p.pop, 18) + D(`M${s * 44 - 26} ${f1(-u * 40)} L${s * 44 - 10} ${f1(-tiptoe - 14 - u * 40)} H${s * 44 + 14} L${s * 44 + 22} ${f1(-u * 40)}Z`, p.pop) : E(s * 48, -12 - u * 22, 46, 17, p.pop); });
  const body = flip([-84, -196], la, K) + flip([84, -196], ra, K) + D('M0 -352 C60 -352 94 -312 94 -262 C94 -234 122 -190 122 -118 C122 -42 74 -14 0 -14 C-74 -14 -122 -42 -122 -118 C-122 -190 -94 -234 -94 -262 C-94 -312 -60 -352 0 -352Z', K);
  const brows = brow === undefined ? '' : two((s) => P(`M${s * 32 - 14} ${f1(-324 - brow * 7)} q14 -8 28 0`, K, 7));
  const face = two((s) => E(s * 32, -284, 41, 45, WH)) + E(0, -254, 56, 34, WH) + two((s) => E(s * 56, -250, 14, 10, RED, 'opacity=".32"') + G(s * 32, -284, eyes === 'joy' ? P('M-16 7 q16 -24 32 0', HAIR, 9) : eyes === 'shut' || shut ? P('M-16 -2 q16 16 32 0', HAIR, 9) : E(x * 12, y * 11, eyes === 'wide' ? 17 : 14, eyes === 'wide' ? 20 : 17, HAIR) + C(x * 12 - 5, y * 11 - 6, 5, WH))) + brows
    + (mouth === 'oh' || mouth === 'grin' ? D('M-22 -254 Q0 -248 22 -254 Q12 -216 0 -214 Q-12 -216 -22 -254Z', p.deep) + D('M-28 -258 Q0 -284 28 -258 Q0 -242 -28 -258Z', p.pop) : D('M-28 -258 Q0 -282 28 -258 Q12 -232 0 -230 Q-12 -232 -28 -258Z', p.pop) + P(mouth === 'worry' ? 'M-18 -248 Q0 -258 18 -248' : 'M-19 -252 Q0 -242 19 -252', K, 5));
  const wear = shorts ? D('M-121 -104 H121 C120 -40 74 -14 0 -14 C-74 -14 -120 -40 -121 -104Z', p.pop) + R(-121, -112, 242, 20, 9, WH) + [[-74, -64], [-28, -44], [22, -70], [68, -52]].map(([a, d]) => C(a, d, 11, WH)).join('') : [-148, -112, -76].map((q) => two((s) => C(s * 24, q, 9, p.deep))).join('');
  const s = legs + `<g transform="rotate(${f1(lean)} 0 -14)">` + body + (hat ? G(4, -326, cap(c), 1, 6) : '') + '</g>';
  return (dark ? rim(s, p.soft, 6) : s) + `<g transform="rotate(${f1(lean)} 0 -14)">` + E(0, -118, 90, 92, WH) + face + wear + (shorts ? '' : D('M0 -204 L-38 -226 V-184Z M0 -204 L38 -226 V-184Z', p.deep) + C(0, -205, 10, p.soft)) + '</g>'; };

/* ---------- الكوسايات ---------- المرساة على الأرض، وطولها نحو ٢٩٠. */
type Zuc = Mood & {robe?: boolean; top?: 'stem' | 'towel' | 'rice'; la?: Pt; ra?: Pt; step?: number; col?: string; hold?: string; edge?: string};
const zuc = (c: Ctx, t: number, ph: number, {robe = false, top = 'stem', la = [-78, -86], ra = [78, -86], step = 0, col = c.p.pop, hold = '', edge = '', ...m}: Zuc = {}) => { const {p} = c, sl = robe ? WH : col;
  const arm = (s: number, z: Pt) => P(`M${s * 46} -138 Q${f1((s * 46 + z[0]) / 2 + s * 18)} ${f1((z[1] - 138) / 2 + 16)} ${f1(z[0])} ${f1(z[1])}`, sl, 30) + C(z[0], z[1], 17, col);
  const feet = two((s) => { const u = step * 16 * Math.sin(t * 6 + ph) * s; return P(`M${s * 24} -40 L${f1(s * 24 + u)} -14`, col, 17) + D(`M${f1(s * 24 + u - 34)} 0 q-2 -24 30 -24 q32 0 32 24Z`, p.deep); });
  const s = feet + arm(-1, la) + D('M0 -286 C40 -286 54 -258 54 -216 C58 -160 70 -118 70 -84 C70 -40 42 -30 0 -30 C-42 -30 -70 -40 -70 -84 C-70 -118 -58 -160 -54 -216 C-54 -258 -40 -286 0 -286Z', col)
    + (robe ? D('M-60 -166 C-40 -152 40 -152 60 -166 C78 -120 84 -76 86 -26 H-86 C-84 -76 -78 -120 -60 -166Z', WH) : '') + arm(1, ra) + hold
    + (top === 'stem' ? D('M-20 -282 L-13 -316 H15 L20 -282Z', p.deep) : top === 'towel' ? D('M-60 -244 C-74 -318 -20 -340 14 -334 C52 -330 74 -300 58 -244 C30 -266 -30 -266 -60 -244Z', WH) : [-30, -10, 12, 32, -20, 2, 22].map((q, i) => E(q, -284 - (i > 3 ? 14 : 0), 14, 10, WH, `transform="rotate(${i * 40} ${q} -284)"`)).join(''));
  return (edge ? rim(s, edge, 5) : s) + [[-40, -196], [42, -178], [36, -238], [-34, -250]].map(([a, d]) => E(a, d, 5, 8, p.soft)).join('') + (robe ? P('M-34 -154 L0 -104 L34 -154', p.soft, 12) + P('M-80 -92 Q0 -76 80 -92', p.deep, 13) + P('M8 -84 L18 -50 M8 -84 L-8 -54', p.deep, 9) : '') + (top === 'towel' ? P('M-46 -262 C-20 -300 20 -310 46 -318 M-30 -264 C0 -286 30 -290 58 -282', p.soft, 7) : '') + G(0, -222, mug(t, 20, 13, 26, m, '', HAIR, ph)); };

/* ---------- عدّة الأوتيل ---------- */
/** زبدية اللبنة: المرساة أسفلها، وعرضها ٥٤٠ وارتفاعها ٣٣٠ والزيت فوقها. */
const labneh = (c: Ctx, t: number, m: Mood, oil = GOLD, lid = c.p.ink) => { const {p} = c, q = 4 * sin(t, .5), B = p.ink;
  return D('M-92 0 L-104 -26 H104 L92 0Z', B) + D('M-270 -232 C-262 -92 -150 -22 0 -22 C150 -22 262 -92 270 -232Z', B) + P('M-243 -150 C-222 -124 -200 -104 -176 -90 M243 -150 C222 -124 200 -104 176 -90', p.pop, 16) + E(0, -232, 270, 58, p.pop) + D(`M-246 -232 C-250 -274 -196 -286 -172 -278 C-160 -318 -88 -322 -62 -304 C-30 -334 48 -332 70 -306 C104 -322 168 -312 176 -280 C216 -284 250 -262 246 -232 C220 -190 -220 -190 -246 -232Z`, WH)
    + P('M-206 -244 C-150 -206 90 -204 196 -242 M-160 -268 C-140 -252 -120 -248 -96 -246 M172 -266 C160 -254 140 -248 118 -246', p.soft, 9) + E(4, -272, 128, 30, p.soft) + (oil === GOLD ? gold : String)(E(4, -274, 118, 25, oil) + D(`M70 -262 C96 -250 104 -222 ${f1(100 + q)} -198 C98 -184 80 -184 80 -200 C80 -222 66 -236 40 -252Z`, oil)) + P('M-60 -280 Q-20 -292 30 -288', WH, 7, 'opacity=".8"')
    + G(-20, -282, D('M0 0 C-30 -30 -62 -28 -72 -20 C-58 -2 -26 8 0 0Z M0 0 C-10 -34 4 -56 20 -64 C34 -40 24 -12 0 0Z', p.deep)) + G(10, -122, mug(t, 74, 38, 62, m, lid, p.soft, .5)); };
/** طنجرة المحشي: المرساة أسفلها، w عرضها وh ارتفاعها، وما فيها يطلّ فوق حافّتها. */
const pot = (c: Ctx, w: number, h: number, inside: string, col: string, line: string) => two((s) => P(`M${s * w * .5} ${-h * .72} h${s * w * .1} v${h * .2} h${-s * w * .1}`, line, w * .045)) + E(0, -h, w / 2, w * .085, c.p.ink) + inside + D(`M${-w / 2} ${-h} C${-w / 2} ${-h + w * .115} ${w / 2} ${-h + w * .115} ${w / 2} ${-h} L${w * .47} ${-h * .1} Q${w * .46} 0 ${w * .38} 0 H${-w * .38} Q${-w * .46} 0 ${-w * .47} ${-h * .1}Z`, col) + P(`M${-w / 2} ${-h} C${-w / 2} ${-h + w * .115} ${w / 2} ${-h + w * .115} ${w / 2} ${-h}`, line, w * .035);
const steam = (t: number, x: number, y: number, z: number, col: string, n = 3) => Array.from({length: n}, (_, i) => { const k = (t * .45 + i / n) % 1; return P(`M${f1(x + (i - (n - 1) / 2) * 62 * z)} ${f1(y - 50 * z * k)} q${f1(-22 * z)} ${f1(-24 * z)} 0 ${f1(-48 * z)} t0 ${f1(-48 * z)}`, col, 13 * z, `opacity="${f1(.95 * Math.sin(k * Math.PI))}"`); }).join('');
/** برّاد صغير بشطبة: المرساة المركز ونصف قطره ٦٠. */
const nofridge = (c: Ctx) => C(0, 0, 60, WH) + R(-20, -34, 40, 66, 8, c.p.vivid) + R(-20, -10, 40, 5, 0, WH) + R(8, -26, 5, 12, 2, WH) + R(8, 0, 5, 16, 2, WH) + C(0, 0, 53, 'none', `stroke="${c.p.pop}" stroke-width="13"`) + P('M-36 -36 L36 36', c.p.pop, 13);
const TONG = (c: Ctx) => [c.p.pop, WH, c.p.deep, c.p.soft];
/** كتابة لا تُقرأ: أربعة خطوط بأربعة طباع. */
const SCRIB = ['M0 0 q9 -18 18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0', 'M0 8 L12 -10 L24 8 L36 -10 L48 8 M66 -8 V8 M84 -8 h22 M95 -8 V8 M122 -8 L140 8', 'M0 0 h26 M42 0 h50 M108 0 h34', 'M0 4 q14 -24 26 -4 q8 16 22 0 M62 0 h30 M108 4 q14 -24 26 -4'];
const lady = (c: Ctx, t: number, {x = 0, y = 0, brow = 0, oh = false}: {x?: number; y?: number; brow?: number; oh?: boolean}) => { const {p} = c, shut = (t + 1.4) % 3 < .1;
  return D('M-172 330 C-170 200 -120 146 -60 120 H60 C120 146 170 200 172 330Z', p.vivid) + D('M0 -146 C96 -146 122 -70 114 10 C110 70 122 120 134 156 C70 206 -70 206 -134 156 C-122 120 -110 70 -114 10 C-122 -70 -96 -146 0 -146Z', p.pop) + P('M-96 120 C-40 166 50 160 104 96', p.deep, 9) + E(0, 4, 80, 96, SKIN)
    + D('M-84 0 C-96 -124 96 -124 84 0 C70 -74 -70 -74 -84 0Z', p.pop) + two((s) => E(s * 52, 34, 15, 10, RED, 'opacity=".3"') + P(`M${s * 17} ${f1(-38 - brow * 10)} q${s * 17} -10 ${s * 36} 3`, HAIR, 6.5) + G(s * 34, -4, shut ? P('M-18 0 q18 14 36 0', HAIR, 8) : E(0, 0, 21, 23, WH) + E(x * 8, y * 8, 12.5, 14.5, HAIR) + C(x * 8 - 4, y * 8 - 5, 4.6, WH) + P(`M${s * -17} -14 C${s * -6} -27 ${s * 12} -27 ${s * 22} -9`, HAIR, 5.5))) + P('M-1 8 q-9 17 5 20', TAN, 6.5) + (oh ? E(0, 56, 11, 14, RED) : P('M-20 48 q20 17 40 0', RED, 8.5)); };
/** شمس بنظّارة، أو نجمة قبل أن تنكشف. k من ٠ نجمة إلى ١ شمس. */
const STAR = 'M' + Array.from({length: 10}, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 34 : 78; return f1(r * Math.cos(a)) + ' ' + f1(r * Math.sin(a)); }).join('L') + 'Z';
const sun = (t: number, k: number, i: number) => { const sx = Math.max(.04, Math.abs(Math.cos(cl(k) * Math.PI))); return `<g transform="scale(${sx.toFixed(3)} 1)">` + (k < .5 ? `<path d="${STAR}" fill="${GOLD}" stroke="${GOLD}" stroke-width="16" stroke-linejoin="round"/>` : G(0, 0, Array.from({length: 10}, (_, q) => G(0, 0, R(-8, -84 - 5 * sin(t, 1.1, q % 2 * 3 + i), 16, 28, 8, GOLD), 1, q * 36)).join(''), 1, t * 22) + C(0, 0, 53, GOLD) + two((s) => D(`M${s * 3} -20 H${s * 43} C${s * 44} 8 ${s * 32} 14 ${s * 22} 14 C${s * 8} 14 ${s * 3} 2 ${s * 3} -20Z`, HAIR) + P(`M${s * 14} -12 l${s * 7} 12`, WH, 4)) + P('M-14 27 q16 14 30 -2', HAIR, 7)) + '</g>'; };

export const FRIDGEHOTEL: Record<string, Sc> = {
  /* ١ · من جوّا البرّاد: اللبنة تزور الجار الجديد من طرف عينها، والزيتونة تقرّب منه وترجع */
  labnehflat: (c) => { const {t, p} = c, cream = c.at('كريمك', .5), live = c.at('ساكن', 1), lab = c.at('اللبنة', 1.6), S = 1326;
    let o = D('M110 604 H970 Q1010 604 1010 644 V1356 Q1010 1396 970 1396 H110 Q70 1396 70 1356 V644 Q70 604 110 604Z', p.deep) + D('M122 636 H664 Q684 636 684 656 V1326 H102 V656 Q102 636 122 636Z', p.soft);
    // المطبخ وراها، ثم هي تطلّ
    o += R(136, 690, 116, 150, 8, WH, 'opacity=".55"') + G(410 + 8 * sin(t, .3), lerp(900, 868, b(t, 0, .5)) + 4 * sin(t, .5), lady(c, t, {x: t < live ? .9 : .2, y: .75, brow: .7 + .5 * hop(t, cream - .1, .5), oh: true}), 1.22, -5) + [0, 1, 2, 3].map((i) => R(82, 1010 + i * 27, 58, 24, 12, SKIN)).join('');
    // لمبة البرّاد فوق الجار
    o += D('M700 604 H970 Q1010 604 1010 644 V760 C960 860 740 860 690 760Z', p.pop, 'opacity=".5"') + D('M744 604 H932 C948 760 728 760 744 604Z', p.soft, 'opacity=".35"') + D('M770 604 H906 C902 662 774 662 770 604Z', WH);
    o += R(70, S, 940, 22, 0, p.soft) + R(70, S + 22, 940, 48, 0, p.vivid, 'opacity=".55"') + [0, 1, 2, 3, 4, 5, 6].map((i) => R(130 + i * 128, S + 22, 10, 44, 0, p.soft, 'opacity=".6"')).join('');
    o += shade(838, S, 270, '#000000', .5) + c.pic(BOTTLE, 838, S, 636);
    const gl = io(t, .1, .3), huff = 1 + .012 * sin(t, .8) + .03 * hop(t, lab - .1, .4); o += shade(388, S, 420, '#000000', .4) + G(384, S, labneh(c, t, {x: lerp(.2, 1, gl), y: .25, eyes: 'side', mouth: t > lab ? 'worry' : 'flat', brow: 1 + .8 * hop(t, live, .5)}), +huff.toFixed(4));
    // الزيتونة
    const go = io(t, .15, Math.max(.4, live - .1)), back = io(t, Math.max(live + .25, lab - .35), .7), ox = lerp(560, 702, go) - 96 * back;
    return o + shade(ox, S + 14, 90, '#000000', .5) + G(ox, S - 26, E(0, 0, 47, 38, p.pop, `stroke="${WH}" stroke-width="5"`) + E(30, 0, 12, 14, p.vivid), 1, (ox - 560) * 1.6) + G(ox - 4, S - 32, mug(t, 14, 11, 20, {x: back > 0 ? -.4 : 1, y: -.6, mouth: back > .1 ? 'oh' : 'smile'}, '', WH)); },

  /* ٢ · البرّاد صار أوتيل ثلج: بطريق بالاستقبال، وكوسايات بأرواب، والإطلالة على طنجرة محشي */
  fridgelobby: (c) => { const {t, p} = c, open = c.at('البراد', .9), hotel = c.at('أوتيل|اوتيل', 1.7), pen = c.at('بطريق', 3.3), F0 = 1392, DY = 1130;
    let o = R(-80, F0, 1240, 10, 0, p.soft);
    // كورنيش ثلج
    o += D('M90 606 H990 V636 ' + Array.from({length: 15}, (_, i) => { const x = 990 - i * 60, h = [44, 22, 58, 30, 18][i % 5]; return `L${x - 12} 640 L${x - 30} ${640 + h} L${x - 48} 640`; }).join(' ') + ' L90 636Z', p.soft);
    // الشبّاك والطنجرة
    const wx = 278, wy = 890, br = 1 + .05 * b(t, open - .1, .5) * hop(t, open - .1, .5);
    o += G(wx, wy, R(-184, -186, 368, 372, 20, p.deep) + R(-164, -166, 328, 332, 8, p.vivid) + C(0, 20, 150, p.pop, 'opacity=".45"') + steam(t, 0, -66, .8, WH) + G(0, 156, pot(c, 236, 150, [-68, 0, 68].map((x, i) => G(x, -28 + 4 * sin(t, .7, i * 2), zuc(c, t, i, {top: 'rice', col: p.soft, eyes: 'joy', la: [-50, -100], ra: [50, -100]}), .52)).join(''), WH, p.soft))
      + two((s) => D(`M${s * 170} -170 H${s * 84} C${s * 92} -60 ${s * 130} -10 ${s * 158} 20 L${s * 170} 166Z`, p.soft)) + R(-200, -194, 400, 24, 10, p.deep) + R(-206, 172, 412, 28, 10, p.deep), br);
    // كرتونة البيض لوحة المفاتيح
    o += G(822, 738, R(-168, -84, 336, 172, 22, p.deep) + [0, 1].map((r) => [0, 1, 2, 3].map((i) => { const x = -120 + i * 80, y = -46 + r * 78, sw = 8 * sin(t, .5, i + r * 2) + jolt(t, hotel, 14, 26, 3); return C(x, y, 31, p.vivid) + E(x, y - 6, 21, 27, WH) + G(x + 16, y + 10, P('M0 0 V16', p.pop, 5) + C(0, 22, 8, 'none', `stroke="${p.pop}" stroke-width="6"`) + P('M0 30 V46 h7', p.pop, 6), 1, sw); }).join('')).join(''));
    // البطريق ورا الطاولة يدقّ الجرس
    const beat = hop(t, .25, .3) + hop(t, hotel - .08, .3) + hop(t, hotel + .3, .3), bx = 668, up = b(t, pen - .12, .4);
    const G0: Pt = [812, 1274]; const hz: Pt = [(bx + 40 - G0[0]) / 1.12, (lerp(1000, 1046, cl(beat)) - G0[1]) / 1.12];
    o += G(G0[0], G0[1] - 14 * hop(t, pen - .1, .4), guin(c, t, {la: hz, ra: [lerp(140, 128, up), lerp(-120, -300, up) + 8 * sin(t, 1.4) * up], x: t < hotel ? -.9 : t < pen ? -.4 : 0, y: t < pen ? .4 : 0, eyes: t > pen ? 'joy' : 'open', mouth: t > hotel ? 'grin' : 'smile', lean: 2 * sin(t, .4)}), 1.12);
    // طاولة ثلج محفورة
    o += D(`M600 ${DY} H990 L972 ${F0} H618Z`, p.soft) + D(`M618 ${F0} L608 ${DY + 60} L700 ${DY + 20} L740 1250 L680 ${F0}Z`, WH, 'opacity=".7"') + D(`M780 ${F0} L800 1240 L900 1190 L984 1230 L972 ${F0}Z`, WH, 'opacity=".45"') + P(`M700 ${DY + 20} L740 1250 L680 ${F0} M740 1250 L800 1240 L780 ${F0} M800 1240 L900 1190 L984 1230`, p.pop, 5) + G(850, 1306, [0, 60, 120].map((a) => G(0, 0, P('M0 -44 V44 M-12 -38 L0 -26 L12 -38 M-12 38 L0 26 L12 38', p.deep, 8), 1, a)).join('')) + R(576, DY - 14, 438, 34, 12, WH, `stroke="${p.deep}" stroke-width="7"`);
    // الجرس الذهبي
    const rg = jolt(t, .4, 8, 40, 5) + jolt(t, hotel + .02, 12, 40, 3.5); o += G(bx, DY - 18, R(-72, -14, 144, 16, 7, p.deep) + gold(G(0, -14, D('M-62 0 C-62 -84 62 -84 62 0Z', GOLD) + R(-8, -80, 16, 20, 4, GOLD) + E(0, -82, 19, 10, GOLD), 1, rg)) + P('M-40 -26 C-36 -46 -26 -56 -12 -60', WH, 8)) + [hotel, .38].map((a) => { const k = (t - a) / .6; return k > 0 && k < 1 ? [-1, 0, 1].map((s) => G(bx, DY - 60, P(`M0 ${f1(-74 - 30 * k)} V${f1(-104 - 34 * k)}`, p.deep, 10 * (1 - k) + 2), 1, s * 38)).join('') : ''; }).join('');
    // الجار ينتظر
    o += shade(512, F0, 210, '#23113F', .4) + c.pic(BOTTLE, 512, F0, 492);
    // الكوسايات
    const w = cl(t / Math.max(3, c.d)), za = (x: number, i: number, m: Zuc) => shade(x, F0, 170, '#23113F', .3) + G(x, F0 - 5 * Math.abs(Math.sin(t * 6 + i)), zuc(c, t, i * 1.6, {robe: true, step: 1, edge: p.deep, ...m}), 1.06, 2.5 * Math.sin(t * 6 + i));
    return o + za(lerp(142, 172, w), 0, {top: 'towel', eyes: 'shut', la: [-72, -80], ra: [74, -84]}) + za(lerp(296, 322, w), 1, {x: .9, y: -.4, mouth: 'oh', brow: .5, la: [-72, -84], ra: [80, -128], hold: G(82, -128, D('M-22 -4 H22 L16 -48 H-16Z', p.pop) + P('M4 -48 L14 -74', p.deep, 6))}); },

  /* ٣ · العلبة واقفة، والبطريق يدور حواليها بعدسة +، وتطلع أربع لغات وكلها تنتهي ببرّاد مشطوب */
  fourtongues: (c) => { const {t, p} = c, id = c.at('هوية', .5), cream = c.at('كريم', 1.6), side = c.at('جنب', 3.1), four = c.at('أربع|اربع', 4), S = 1384, BX = 640;
    const has = (() => { try { return c.pic(BOX, BX, S, 770); } catch { return ''; } })(), pack = has || c.pic(BOTTLE, BX, S, 770), hw = has ? 160 : 119;
    let o = C(BX, 1000, 380, p.deep, 'opacity=".32"');
    // الأشرطة الأربعة: لفّات أول، ثم تنفرد
    const st = Math.min(side - .1, c.d - 2.3), gap = cl((four - side) / 3.4, .14, .32), cols = TONG(c);
    const rib = [0, 1, 2, 3].map((i) => { const y = 716 + i * 168, k = e(t, st + i * gap, .5), x0 = BX - hw + 40, len = lerp(0, x0 - 170, k), x1 = x0 - len, w = 8 * sin(t, .7, i), fg = i === 0 || i === 2 ? WH : p.vivid; if (k <= 0) return '';
      return D(`M${x0} ${y - 47} C${f1(lerp(x0, x1, .35))} ${f1(y - 47 - w * 2)} ${f1(lerp(x0, x1, .65))} ${f1(y - 47 + w * 2)} ${f1(x1)} ${y - 47} V${y + 47} C${f1(lerp(x0, x1, .65))} ${f1(y + 47 + w * 2)} ${f1(lerp(x0, x1, .35))} ${f1(y + 47 - w * 2)} ${x0} ${y + 47}Z`, cols[i]) + (k > .7 ? `<g opacity="${f1(cl((k - .7) * 5))}">` + G(250, y, P(SCRIB[i], fg, 10), 1.25) + '</g>' : '') + (k < 1 ? C(x1, y, 47 + 24 * (1 - k), cols[i]) + C(x1, y, 26, 'none', `stroke="${fg}" stroke-width="7"`) : '') + G(162, y, nofridge(c), 1.12 * b(t, st + i * gap + .3, .4), 4 * sin(t, .6, i)); }).join('');
    // البطريق: يطلّ من اليسار، يختفي، ويطلع من اليمين
    const sw = Math.max(1, Math.min(cream + .5, st - .45)), k0 = io(t, sw, .34), k1 = b(t, sw + .36, .46), L = k1 <= 0, q = L ? 1 - k0 : k1, sg = L ? -1 : 1, z = 1.34;
    const gx = BX + sg * lerp(0, (L ? 196 : 158) + (has ? (L ? 40 : 26) : 0), q), ln = sg * 13 * q, look = Math.sin(t * 2.2) * .5;
    const body = guin(c, t, {lean: ln, x: -sg * (.7 + .2 * look), y: .3, la: L ? [-150, -190] : [-120, -120], ra: L ? [120, -120] : [132, -190], mouth: t > st ? 'grin' : 'smile', brow: .7});
    // العدسة على عينه: العين تكبر
    const hd = ln * Math.PI / 180, ey: Pt = [sg * 60 * Math.cos(hd) + 282 * Math.sin(hd), -14 - 282 * Math.cos(hd) + sg * 60 * Math.sin(hd)], hand: Pt = [sg * 140 * Math.cos(hd) + 176 * Math.sin(hd), -14 - 176 * Math.cos(hd) + sg * 140 * Math.sin(hd)];
    const lens = G(ey[0], ey[1], P(`M${f1((hand[0] - ey[0]) * .3)} ${f1((hand[1] - ey[1]) * .3)} L${f1(hand[0] - ey[0])} ${f1(hand[1] - ey[1])}`, p.soft, 20) + D(plusD(66), WH) + E(-sg * 6, 3, 27, 32, HAIR) + C(-sg * 6 - 10, -9, 9, WH) + gold(D(plusD(66), 'none', `stroke="${GOLD}" stroke-width="15" stroke-linejoin="round"`))) + C(hand[0], hand[1], 24, p.vivid, `stroke="${p.soft}" stroke-width="6"`);
    const near = q > .02 ? G(gx, S, body + lens, z) : '';
    // بطاقة النزيل معلّقة بيده وقت السؤال
    const kc = b(t, id - .3, .4) * (1 - io(t, sw - .1, .3)); o += rib + near + (kc > 0 ? G(228, 1262, R(-112, -78, 224, 156, 16, WH) + R(-112, -78, 224, 34, 12, p.pop) + R(-90, -26, 66, 84, 8, p.soft) + P('M-57 -6 v0 M-57 22 v0', p.deep, 24) + [-10, 18, 46].map((y, i) => R(-6, y - 8, [96, 74, 88][i], 13, 6, p.soft)).join(''), kc, -7 + 2 * sin(t, .5)) : '');
    return o + shade(BX, S, 420, '#000000', .6) + pack; },

  /* ٤ · الأسهم الأربعة عالباب: يعتذر البطريق، ويطلع النزيل للنور من باب + الدوّار */
  wrongaddress: (c) => { const {t, p} = c, all = c.at('ضد', .7), fr = c.at('البراد', 1.1), tr = c.at('الترجمة', 1.9), hy = c.at('هايدروجين', 3), sy = c.at('بسوريا', 4.7), F0 = 1390, X = 300, cols = TONG(c);
    let o = R(-80, F0, 1240, 10, 0, p.soft);
    // الباب والنور
    const arch = (w: number, top: number, q = 14) => `M${X - w} ${F0} V${top + q} Q${X - w} ${top} ${X - w + q} ${top} H${X + w - q} Q${X + w} ${top} ${X + w} ${top + q} V${F0}Z`, lit = .55 + .45 * io(t, fr - .2, .8), sp = Math.cos(io(t, .1, Math.max(1.6, hy + .3)) * Math.PI * 4), spin = Math.abs(sp) < .07 ? .07 : sp;
    o += D(`M${X + 60} ${F0} L${X + 206} ${F0} L760 1420 H${X - 60}Z`, p.soft, `opacity="${f1(lit * .6)}"`) + D(arch(214, 606), p.deep) + D(arch(186, 634), p.vivid) + gold(R(+f1(X - 186 * lit), 634, +f1(372 * lit), F0 - 634, 0, GOLD)) + `<g transform="translate(${X} 750) scale(${spin.toFixed(3)} 1)">` + D(plusD(90), p.deep, `stroke="${WH}" stroke-width="14" stroke-linejoin="round"`) + '</g>' + R(X - 236, 604, 472, 40, 12, p.deep) + R(X - 214, 618, 428, 10, 5, p.soft) + R(X - 236, F0 - 12, 472, 24, 8, p.deep);
    const out = io(t, 0, .9); o += shade(X, F0 - 8, 260, '#23113F', .5) + c.pic(BOTTLE, lerp(X + 40, X, out), F0 - 10, 510);
    // الأشرطة صارت أسهم
    o += [0, 1, 2, 3].map((i) => { const y = 648 + i * 82, k = e(t, all - .25 + i * .09, .35), nud = 10 * Math.max(0, sin(t, .9, -i * .7)) * (t > all ? 1 : 0), x0 = 988, x1 = lerp(700, 628 - (i % 2) * 34, k) - nud, h = lerp(0, 40, k); return D(`M${x0} ${y - 23} H${f1(x1)} V${f1(y - 23 - h * .5)} L${f1(x1 - 52 * k - 1)} ${y} L${f1(x1)} ${f1(y + 23 + h * .5)} V${y + 23} H${x0} L${x0 - 20} ${y}Z`, cols[i], `stroke="${p.deep}" stroke-width="6" stroke-linejoin="round"`) + G(706, y, P(SCRIB[i], i === 0 || i === 2 ? WH : p.vivid, 8), 1.2) + G(944, y, nofridge(c), .5); }).join('');
    // الكوسايات تودّع
    const wv = (i: number) => { const a = 20 * Math.sin(t * 7 + i * 1.5); return {ra: [84, -216 + a * .5] as Pt, hold: G(86, -222 + a * .5, D('M-6 0 C10 -36 40 -20 62 -44 C66 -20 60 10 40 26 C26 14 10 22 -6 0Z', WH), 1, a - 40)}; };
    o += [0, 1].map((i) => { const x = [876, 958][i]; return shade(x, F0, 150, '#23113F', .3) + G(x, F0 - 8 * hop(t, sy + i * .15, .35), zuc(c, t, i * 1.4, {robe: true, top: i ? 'stem' : 'towel', edge: p.deep, x: -1, y: -.1, eyes: t > hy ? 'joy' : 'open', mouth: t > tr ? 'grin' : 'oh', la: [-70, -84], ...wv(i)}), .93); }).join('');
    // البطريق: يمزّق البطاقة ثم ينحني
    const rip = io(t, Math.max(.4, fr - .15), .35), off = io(t, tr - .25, .45), bow = io(t, tr + .05, .55) * (1 - io(t, Math.max(tr + 1.5, sy - .4), .5)), GX = 676, z = .97, fall = cl((t - fr - .25) / 1.1);
    const hl: Pt = [lerp(-70, -120, rip) - 34 * off, lerp(-150, -176, rip) + 6 * off], hr: Pt = off > 0 ? [lerp(116, 22, off), lerp(-176, -132, off)] : [lerp(70, 116, rip), lerp(-150, -176, rip)];
    o += shade(GX, F0, 260, '#23113F', .4) + G(GX, F0, guin(c, t, {cap: off < .1, lean: -27 * bow, la: hl, ra: hr, x: off ? -.8 : -.1, y: bow > .4 ? .6 : .3, eyes: bow > .5 ? 'shut' : t > sy ? 'joy' : 'open', mouth: t < tr ? 'worry' : 'smile', brow: t < tr ? .4 : undefined}), z);
    const half = (s: number) => { const x = GX + s * lerp(36, 104, rip) + s * 40 * fall, y = lerp(1208, 1196, rip) + 176 * fall * fall; return G(x, y, D(s < 0 ? 'M-56 -62 H38 L26 -34 L42 -10 L24 18 L40 62 H-56Z' : 'M56 -62 H-34 L-46 -34 L-30 -10 L-48 18 L-32 62 H56Z', WH, `stroke="${p.deep}" stroke-width="6" stroke-linejoin="round"`) + R(s < 0 ? -40 : -14, -40, 52, 12, 5, p.pop) + R(s < 0 ? -40 : -14, -10, 44, 12, 5, p.soft) + R(s < 0 ? -40 : -14, 18, 50, 12, 5, p.soft), z * (1 - .3 * fall), s * (10 * rip + 60 * fall)); };
    if (off > 0) { const a = -27 * bow * Math.PI / 180, hx = GX + (hl[0] * Math.cos(a) - (hl[1] + 14) * Math.sin(a)) * z, hyy = F0 + (-14 + hl[0] * Math.sin(a) + (hl[1] + 14) * Math.cos(a)) * z; o += G(hx, hyy + 6, rim(cap(c), WH, 6), 1.02, -24 - 16 * bow); }
    return o + (fall < 1 ? half(-1) + half(1) : ''); },

  /* ٥ · تابلو السيارة منتجع: خمس نجوم تقلب خمس شموس، والشوكولا تسيح عالشيزلونغ */
  dashresort: (c) => { const {t, p} = c, five = c.at('خمس', 1.6), every = c.at('كل', 2.5), sn = c.at('شمس', 3), F0 = 1396, flipA = Math.min(every - .05, c.d - 1.6), hot = io(t, flipA, .8), melt = cl((t - .5) / Math.max(1.6, sn + .3 - .5));
    // من جوّا السيارة: سقفها فوق وعموداها عالجنبين، والزجاج الأمامي بينهما وراه بحر ورمل
    let o = R(-80, 800, 1240, 330, 0, p.soft) + C(540, 960, 118, WH, `opacity="${f1(.25 + .3 * hot)}"`) + D('M-80 1000 C160 986 300 1008 540 998 C780 988 920 1008 1160 996 V1130 H-80Z', p.pop, 'opacity=".45"') + D('M-80 1052 C200 1018 380 1062 600 1044 C800 1030 960 1062 1160 1040 V1140 H-80Z', WH, 'opacity=".75"');
    o += two((s) => D(`M${540 + s * 390} 776 L${540 + s * 446} 776 L${540 + s * 560} 1150 H${540 + s * 486}Z`, p.deep)) + D('M-80 776 H1160 V806 C860 834 220 834 -80 806Z', p.deep) + P('M-80 806 C220 834 860 834 1160 806', p.pop, 8);
    o += G(540, 822, P('M0 0 V26', p.vivid, 16) + R(-96, 20, 192, 62, 28, p.vivid) + R(-81, 31, 162, 40, 18, p.pop));
    // النجوم الخمس
    o += gold([0, 1, 2, 3, 4].map((i) => G(168 + i * 186, 690 - 12 * hop(t, five + i * .07, .35), sun(t, cl((t - flipA - i * .06) / .42), i), .98 + .1 * cl((t - flipA - i * .06) / .42) + .06 * sin(t, .8, i))).join(''));
    // التابلو بعرض السيارة، وعليه غطاء العدّادات
    o += D('M-80 1140 C240 1088 840 1088 1160 1140 V1396 H-80Z', p.deep) + P('M-80 1160 C250 1108 830 1108 1160 1160', p.soft, 9) + R(486, 1230, 470, 132, 26, p.vivid) + [0, 1].map((i) => G(608 + i * 226, 1296, R(-98, -46, 196, 92, 18, p.deep) + [-24, 0, 24].map((y) => R(-80, y - 6, 160, 12, 6, p.pop)).join(''))).join('') + D('M66 1290 C66 1180 130 1150 250 1150 C370 1150 434 1180 434 1290 V1396 H66Z', p.vivid);
    // حرّ طالع
    o += [0, 1, 2, 3].map((i) => { const k = (t * .6 + i * .27) % 1; return P(`M${[420, 520, 900, 960][i]} ${f1(1104 - 60 * k)} q-14 -14 0 -28 t0 -28 t0 -28`, p.pop, 9, `opacity="${f1(Math.sin(k * Math.PI) * (.4 + .6 * hot))}"`); }).join('');
    // الشيزلونغ والشوكولا
    const CX = 706, CY = 1150, m = melt; o += shade(CX, CY + 40, 440, '#000000', .4) + P(`M${CX - 180} ${CY + 40} L${CX - 60} ${CY - 60} M${CX - 60} ${CY + 40} L${CX - 180} ${CY - 60} M${CX + 70} ${CY + 40} L${CX + 176} ${CY - 60} M${CX + 176} ${CY + 40} L${CX + 70} ${CY - 60}`, p.vivid, 15) + P(`M${CX - 190} ${CY - 62} H${CX + 70} L${CX + 190} ${CY - 216}`, WH, 30) + P(`M${CX - 170} ${CY - 62} H${CX - 130} M${CX - 80} ${CY - 62} H${CX - 40} M${CX + 14} ${CY - 62} H${CX + 54} M${CX + 100} ${CY - 100} L${CX + 124} ${CY - 131} M${CX + 150} ${CY - 165} L${CX + 172} ${CY - 193}`, p.pop, 30);
    const h = lerp(196, 92, m), w = lerp(136, 158, m), pd = m * 1; o += E(CX - 60, CY - 82, 60 + 96 * pd, 8 + 13 * pd, p.ink) + [[-150, 74], [-60, 48], [26, 90]].map(([x, l], i) => P(`M${CX + x} ${CY - 78} V${f1(CY - 78 + l * cl(m * 1.5 - i * .25))}`, p.ink, 22 * cl(m * 3))).join('');
    o += G(CX - 4, CY - 78, D(`M${-w / 2} 0 L${f1(-w / 2 + 8 * m)} ${f1(-h)} Q${f1(-w / 2 + 8)} ${f1(-h - 12 + 20 * m)} 0 ${f1(-h + 14 * m)} T${f1(w / 2 - 6 * m)} ${f1(-h + 26 * m)} L${f1(w / 2 + 16 * m)} 0Z`, p.ink) + [.26, .5, .74].map((q) => P(`M${f1(-w / 2 + 12)} ${f1(-h * q)} Q0 ${f1(-h * q + 16 * m)} ${f1(w / 2 - 12)} ${f1(-h * q)}`, p.pop, 5)).join('') + two((s) => P(`M${f1(s * w / 6)} -8 V${f1(-h + 24 + 6 * m)}`, p.pop, 5)) + R(-44, -h * .66 - 30, 88, 82 - 10 * m, 18, p.ink) + D(`M${f1(-w / 2 - 7)} 4 V${f1(-h * .3)} L${f1(-w / 3)} ${f1(-h * .3 - 16)} L${f1(-w / 6)} ${f1(-h * .3)} L0 ${f1(-h * .3 - 16)} L${f1(w / 6)} ${f1(-h * .3)} L${f1(w / 3)} ${f1(-h * .3 - 16)} L${f1(w / 2 + 7)} ${f1(-h * .3)} V4Z`, WH) + R(-w / 2 - 7, -h * .2, w + 14, h * .2 + 4, 4, p.pop) + G(0, -h * .66, mug(t, 28, 18, 34, {eyes: m > .6 ? 'shut' : m > .3 ? 'wide' : 'joy', y: .6, mouth: m > .6 ? 'worry' : m > .3 ? 'oh' : 'smile'}, '', WH)), 1, 20 * (1 - m) + 6);
    o += G(906, 990, P('M0 116 V-20', p.vivid, 12) + D('M-118 -14 C-104 -110 104 -110 118 -14 C90 -34 66 -34 40 -14 C20 -34 -20 -34 -40 -14 C-66 -34 -90 -34 -118 -14Z', p.pop) + D('M-40 -14 C-34 -62 -14 -86 0 -86 C14 -86 34 -62 40 -14 C20 -34 -20 -34 -40 -14Z', WH), .8, 8);
    // البطريق بالشورت على روس أصابعه
    const px = lerp(224, 372, cl(t / c.d)), up = Math.abs(Math.sin(t * 5)); return o + shade(px, 1118, 190, '#000000', .5) + G(px, 1118 - 26 * up, guin(c, t, {shorts: true, tiptoe: 34, step: 1, la: [-150, -214 - 26 * up], ra: [150, -214 - 26 * up], eyes: 'wide', x: .6, y: .7, mouth: 'oh', lean: 5 * Math.sin(t * 5)}), .8)
      // العدّادات ثم المقود أقرب شي إلنا
      + two((s) => G(250 + s * 62, 1262, C(0, 0, 50, WH) + [-120, -60, 0, 60, 120].map((r) => G(0, 0, R(-3, -44, 6, 13, 2, p.vivid), 1, r)).join('') + G(0, 0, R(-4, -36, 8, 40, 4, RED), 1, (s > 0 ? lerp(-60, 118, hot) : -96) + 3 * sin(t, 2)) + C(0, 0, 9, p.vivid)))
      + `<defs><clipPath id="fhdash"><path d="M-80 1040 H560 V1396 H-80Z"/></clipPath></defs><g clip-path="url(#fhdash)">` + C(250, 1356, 192, 'none', `stroke="${p.soft}" stroke-width="46"`) + P('M66 1362 H434', p.soft, 50) + C(250, 1356, 192, 'none', `stroke="${p.ink}" stroke-width="34"`) + P('M66 1362 H434', p.ink, 38) + R(174, 1322, 152, 90, 34, p.ink, `stroke="${p.soft}" stroke-width="6"`) + G(250, 1364, D(plusD(20), p.soft)) + '</g>'; },

  /* ٦ · رفّ عادي وهدوء: الشمس تزحف، تلاقي الستارة، وترجع. وميزان الحرارة يتثاوب */
  quietshelf: (c) => { const {t, p} = c, sh = c.at('رف', .9), room = c.at('الغرفة', 2.2), far = c.at('وبعيد', 3), S = 1236;
    let o = R(-80, 1392, 1240, 8, 0, p.soft) + C(540, 930, 318, p.soft, 'opacity=".34"');
    // الشبّاك والستارة
    const cut = b(t, Math.min(far, c.d - 1.4) - .1, .6), pull = lerp(.5, .92, cut); o += G(208, 812, R(-126, -166, 252, 352, 14, p.deep) + R(-108, -148, 216, 316, 6, WH) + R(-108, -148, 216, 316, 6, p.pop, 'opacity=".35"') + R(-5, -148, 10, 316, 0, p.deep) + R(-108, 4, 216, 10, 0, p.deep));
    const cw = 236 * pull, wob = 4 * sin(t, .35); o += D(`M336 640 H${f1(336 - cw)} C${f1(336 - cw + 12)} 780 ${f1(336 - cw - 8 + wob)} 900 ${f1(336 - cw + wob)} 1046 q${f1(cw / 8)} 14 ${f1(cw / 4)} 0 t${f1(cw / 4)} 0 t${f1(cw / 4)} 0 t${f1(cw / 4)} 0Z`, p.pop) + [.25, .5, .75].map((q) => P(`M${f1(336 - cw * q)} 660 C${f1(336 - cw * q + 8)} 800 ${f1(336 - cw * q - 6)} 920 ${f1(336 - cw * q + wob)} 1030`, p.deep, 6)).join('') + R(70 + 20, 626, 266, 18, 9, p.vivid) + C(92, 635, 14, p.vivid) + C(354, 635, 14, p.vivid);
    // شعاع الشمس يزحف ثم يرجع
    const go = io(t, .1, Math.max(1.4, Math.min(far, c.d - 1.4) - .3)), bk = io(t, Math.min(far, c.d - 1.4) + .1, 1.1), tip = lerp(lerp(230, 480, go), 196, bk), up = 12 * Math.abs(sin(t, .8)) * (bk > 0 ? .3 : 1);
    const HX = tip, HY = 1392 - up * .4, rays = Array.from({length: 7}, (_, i) => G(0, 0, R(-7, -98 - 5 * sin(t, 1, i % 2 * 3), 14, 26, 7, GOLD), 1, -84 + i * 28)).join('');
    o += D(`M104 988 L206 988 L${f1(HX + 10)} 1392 H104Z`, p.soft, `opacity="${f1(.35 * (1 - bk))}"`) + gold(R(104, 1366, +f1(HX - 104), 26, 13, GOLD) + G(HX, HY, D('M-64 0 A64 64 0 0 1 64 0Z', GOLD) + rays)) + G(HX + (bk > .1 ? -4 : 4), HY - 32, mug(t, 21, 14, 19, {x: bk > .1 ? -.7 : .9, y: -.4, mouth: bk > .1 ? 'flat' : go > .85 ? 'oh' : 'smile'}));
    // الرفّ والعبوة
    o += two((s) => P(`M${540 + s * 176} ${S + 22} V${S + 92} M${540 + s * 176} ${S + 84} L${540 + s * 112} ${S + 26}`, BARK, 15)) + R(290, S, 500, 26, 6, WOOD) + R(290, S + 24, 500, 9, 4, BARK) + shade(540, S, 330, '#23113F', .42) + c.pic(BOTTLE, 540, S, 624);
    void sh;
    // ميزان الحرارة يتثاوب
    const ya = [.35, Math.max(room - .1, 1.9)].reduce((m, a) => Math.max(m, Math.min(io(t, a, .4), 1 - io(t, a + .95, .4))), 0), yy = 6 * sin(t, .3);
    return o + G(896, 900 + yy * .4, P('M0 -270 V-236', p.vivid, 9) + C(0, -274, 11, p.vivid) + R(-74, -240, 148, 470, 74, p.deep) + R(-58, -224, 116, 438, 58, p.light) + R(-15, -200, 30, 230, 15, WH, `stroke="${p.pop}" stroke-width="6"`) + R(-7, -70, 14, 130, 7, p.pop) + [-170, -130, -90, -50, -10].map((y, i) => R(24, y, i % 2 ? 16 : 26, 7, 3, p.pop)).join('') + C(0, 110, 88, p.pop) + G(0, 92, mug(t, 30, 18, 38, {eyes: ya > .25 ? 'shut' : 'open', x: -.6, y: .1, mouth: ya > .3 ? 'yawn' : 'smile'}, '', p.vivid)), 1 + .02 * ya, 3 * sin(t, .25) - 4 * ya)
      + (ya > .3 ? P(`M968 ${f1(884 - 20 * ya)} h26 l-26 32 h26`, p.pop, 9, `opacity="${ya.toFixed(2)}"`) : ''); },

  /* ٧ · كامل العدد: طنجرة المحشي مالية الأوتيل، واللبنة لحالها فوق، والكريم برّا على رفّه */
  fullfridgeposter: (c) => { const {t, p} = c, lab = c.at('اللبنة', 2), fr = c.at('البراد', 3.3), B = 1285;
    let o = D('M124 600 H586 Q622 600 622 636 V1262 H88 V636 Q88 600 124 600Z', p.pop) + R(116, 628, 478, 612, 14, p.soft) + R(116, 628, 478, 30, 10, WH) + R(130, 1258, 90, 27, 6, p.pop) + R(490, 1258, 90, 27, 6, p.pop);
    // رفّ اللبنة لحالها
    o += R(116, 838, 478, 16, 0, WH) + R(116, 852, 478, 7, 0, p.deep) + G(356, 838, labneh(c, t, {eyes: t > lab - .1 && t < lab + 1.1 ? 'joy' : 'shut', mouth: t > lab - .1 ? 'grin' : 'smile'}, RUST), .57 + .012 * sin(t, .35)) + two((s) => P(`M${356 + s * 148} 716 Q${356 + s * 196} ${f1(700 + 4 * sin(t, .4))} ${356 + s * 208} 822`, p.ink, 17));
    // الطنجرة والنزلاء عالبلكون
    const shk = jolt(t, fr, 5, 30, 4), heads = [[-150, -2, -9], [-52, -26, -3], [52, -22, 4], [150, 0, 10]].map(([x, y, r], i) => G(x, -118 + y - 14 * b(t, .05 + i * .08, .5) - 16 * hop(t, fr + i * .08, .35) + 4 * sin(t, .6, i * 1.7), zuc(c, t, i, {top: 'rice', col: i % 2 ? p.pop : p.deep, eyes: t > fr ? 'joy' : 'open', x: i < 2 ? .5 : .9, y: .1, mouth: i === 1 || t > fr ? 'grin' : 'smile', edge: p.vivid}), .84, r)).join('');
    o += steam(t, 355, 930, .8, WH, 4) + G(355 + shk, 1238, `<g data-gold="1">` + pot(c, 400, 226, heads, GOLD, GOLD) + '</g>' + P('M-200 -226 C-200 -180 200 -180 200 -226', p.ink, 9) + two((s) => G(s * 104, -192, P('M0 0 q14 18 28 0', WH, 1, 'opacity="0"'))) + R(-150, -128, 18, 84, 9, WH, 'opacity=".55"'));
    o += [[-150, -9], [-52, -3], [52, 4], [150, 10]].map(([x], i) => two((s) => R(355 + shk + x * .93 + s * 27 - 11, 1238 - 206 + (i === 1 || i === 2 ? 20 : 8), 22, 32, 11, i % 2 ? p.pop : p.deep, `stroke="${p.vivid}" stroke-width="4"`))).join('');
    // الباب مفتوح واليافطة والبطريق
    o += D('M622 612 L786 646 Q800 650 800 666 V1262 Q800 1276 786 1277 L622 1262Z', p.deep) + D('M640 640 L776 668 V1254 L640 1240Z', p.pop, 'opacity=".5"') + R(782, 860, 13, 120, 6, WH);
    const sw = 4 * sin(t, .5) + jolt(t, .5, 12, 16, 2.4) + jolt(t, fr + .1, 9, 16, 2.4); o += G(708, 716, C(0, 0, 11, WH) + G(0, 0, P('M-58 58 L0 0 L58 58', WH, 7) + R(-78, 54, 156, 142, 16, WH) + G(0, 176, pot(c, 92, 52, [-24, 0, 24].map((x) => E(x, -60, 13, 24, p.deep)).join(''), p.vivid, p.vivid)), 1, sw));
    o += shade(706, B, 240, '#000000', .6) + G(706, B - 10 * hop(t, fr, .35), guin(c, t, {la: [-104, -334 + 6 * sin(t, .5)], ra: [112, -334 + 6 * sin(t, .5)], x: t < fr ? .5 : 0, y: t < fr ? -.7 : 0, eyes: t > fr ? 'joy' : 'open', mouth: 'grin'}), .84);
    // الكريم على رفّه الخشب
    return o + two((s) => P(`M${902 + s * 62} 1206 V1284 M${902 + s * 62} 1268 L${902 + s * 20} 1210`, BARK, 13)) + R(812, 1186, 180, 24, 6, WOOD) + R(812, 1208, 180, 8, 4, BARK) + shade(902, 1186, 220, '#000000', .5) + c.pic(BOTTLE, 902, 1186, 540); },
};
