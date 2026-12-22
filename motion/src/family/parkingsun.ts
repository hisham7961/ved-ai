/* «الشمس جايبة شنطتها» · لافكو مع أكوا فلويد من جوفيلاب.
   أبطال ثابتون في المشاهد السبعة: الشمس المتبجّحة بنظّارتها وقفّازيها وحذائها (sun)، وهي بطرحة ميرمية وعباية خوخية (lady)،
   وعدّاد الموقف الذي يقيس وقت الواقي (meter). العبوة صورة حقيقية من c.pic: لا تُرسم ولا يُغطّى ملصقها. */
import {T, R, C, D, P, G, cl, lerp, e, io, b, sin, on, shade, type Ctx} from './kit';
import {GOLD, RED, GREEN, SKIN, WOOD, BARK} from './goods';
import {WH, HAIR, TAN, KRAFT, TAPE, CREAM, ASH, STEEL, LEAD, RUST} from './folk';
type Sc = (c: Ctx) => string;
const PACK = 'aquafluid-spf50';
/** برتقالي طباعة العبوة: لأشعة الشمس وأطرافها، فتبدو من عائلة العبوة نفسها. */
const TANG = '#EF8A2B';
const f1 = (v: number) => +v.toFixed(1);
const O = (x: number, y: number, rx: number, ry: number, f: string, q = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(Math.max(0, rx))}" ry="${f1(Math.max(0, ry))}" fill="${f}" ${q}/>`;
const two = (f: (s: number) => string) => f(-1) + f(1);
const many = (n: number, f: (i: number) => string) => Array.from({length: n}, (_, i) => f(i)).join('');
/** مجموعة بمقياسين: للمطّ والانضغاط والعكس. */
const M = (x: number, y: number, s: string, sx = 1, sy = 1, r = 0) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${r.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})">${s}</g>`;
/** قفزة واحدة: صفر، ذروة، صفر. */
const hop = (t: number, a: number, d = .4) => { const k = (t - a) / d; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
/** ارتجاف يخفت بعد صدمة. */
const jolt = (t: number, a: number, f = 3, z = 4) => t < a ? 0 : Math.exp(-(t - a) * z) * Math.sin((t - a) * f * 6.283);
const blink = (t: number, ph = 0) => (t + ph) % 3.1 < .12;
/** حدّ حبر واحد خلف كل القطع ثم ألوانها: تلتحم الأجزاء المتراكبة. */
const ink = (k: string, L: [string, string][], w = 15) => L.map(([d]) => D(d, k, `stroke="${k}" stroke-width="${w}" stroke-linejoin="round"`)).join('') + L.map(([d, f]) => D(d, f)).join('');
const cord = (k: string, d: string, w: number, f: string, o = 14) => P(d, k, w + o) + P(d, f, w);
const butt = (s: string) => s.replace(/stroke-linecap="round"/g, 'stroke-linecap="butt"');
/** قوس بين نقطتين: q انثناء الكوع أو الركبة. */
const mid = (x0: number, y0: number, x1: number, y1: number, q: number) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1; return [(x0 + x1) / 2 - (y1 - y0) / L * q, (y0 + y1) / 2 + (x1 - x0) / L * q]; };
const bent = (x0: number, y0: number, x1: number, y1: number, q: number) => { const [a, z] = mid(x0, y0, x1, y1, q); return `M${f1(x0)} ${f1(y0)}Q${f1(a)} ${f1(z)} ${f1(x1)} ${f1(y1)}`; };
let uidn = 0;
const cut = (d: string, inner: string) => { const id = `ps${uidn = (uidn + 1) % 1e6}`; return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g>`; };

/* ─── الأيدي والأذرع ─── المرساة المعصم والأصابع لفوق. */
type Hand = 'fist' | 'open' | 'hold' | 'none';
const palm = (k: string, h: Hand, f: string) => h === 'none' ? '' : h === 'open' ? P('M-15 -34L-23 -58M0 -38L-1 -66M15 -34L22 -58M-15 -14L-38 -28', k, 29) + R(-29, -46, 58, 58, 25, k) + P('M-15 -34L-23 -58M0 -38L-1 -66M15 -34L22 -58M-15 -14L-38 -28', f, 16) + R(-22, -39, 44, 44, 18, f)
  : h === 'hold' ? R(-30, -44, 60, 56, 25, k) + R(-23, -37, 46, 42, 18, f) + P('M-2 -25h16M-2 -12h16', k, 5) : C(0, -14, 29, k) + C(0, -14, 22, f) + P('M-9 -30V-20M1 -32V-21M11 -30V-20', k, 4.5);
/** ذراع: المعصم (x,y) وq الانثناء أو e كوع صريح وr زاوية الكفّ وs قياسها (سالب يعكسها) وheld ما تمسكه وover ما يعلو الأصابع. */
type Arm = {x: number; y: number; e?: [number, number]; q?: number; r?: number; hand?: Hand; held?: string; over?: string; s?: number};

/* ─── الشمس ─── المنشأ مركز القرص ونصف قطره ١٥٠. slip ينزّل النظّارة على الأنف فتظهر العينان. */
type Mood = 'smirk' | 'grin' | 'oh' | 'worry' | 'sulk' | 'pout' | 'sip';
type SunO = {mood?: Mood; slip?: number; look?: number; up?: number; cap?: number; capx?: number; capr?: number; turn?: number; brow?: number; fz?: number; bald?: number[]};
const RAY = 12, LIPS = '#D8506A';
const capOf = (c: Ctx) => { const k = c.p.ink; return ink(k, [['M-108 -8C-166 -58 -160 -122 -100 -136C-40 -154 40 -154 100 -136C160 -122 166 -58 108 -8Q0 16 -108 -8Z', WH], ['M-112 -6L-120 -50Q0 -20 120 -50L112 -6Q0 24 -112 -6Z', c.p.soft]], 14)
  + D('M-116 -8Q0 24 116 -8Q122 24 62 31Q0 37 -62 31Q-122 24 -116 -8Z', k, `stroke="${k}" stroke-width="12" stroke-linejoin="round"`) + P('M-84 14Q0 34 84 14', WH, 5, 'opacity=".5"') + many(8, (i) => M(0, -78, P('M0 -23V-31', RUST, 9), 1, 1, i * 45)) + C(0, -78, 17, GOLD); };
const sunny = (c: Ctx, o: SunO = {}) => { const k = c.p.ink, {mood = 'smirk', slip = 0, look = 0, up = 0, cap = 0, turn = 0, brow = 0, fz = 1, bald = [5, 6]} = o;
  const ray = (i: number) => { const q = i % 2 ? .66 : 1; return `M-36 -128C-36 ${f1(-150 - 18 * q)} -20 ${f1(-150 - 46 * q)} 14 ${f1(-150 - 68 * q)}C10 ${f1(-150 - 42 * q)} 26 ${f1(-150 - 20 * q)} 37 -128Z`; };
  const fan = (f: string, x: string) => many(RAY, (i) => bald.includes(i) ? '' : `<g transform="rotate(${f1(turn + 15 + i * 360 / RAY)})">${D(ray(i), f, x)}</g>`);
  const eye = (s: number) => O(s * 50, lerp(-26, -54, slip), 31, 35, k) + O(s * 50, lerp(-26, -54, slip), 25, 29, WH) + C(s * 50 + look * 10, lerp(-26, -54, slip) + up * 9 + 2, 13, k) + C(s * 50 + look * 10 - 4, lerp(-26, -54, slip) + up * 9 - 4, 4.6, WH);
  const lens = 'M-118 -34C-119 -42 -113 -47 -106 -47L-24 -45C-14 -45 -10 -39 -11 -31L-16 12C-20 36 -42 45 -66 45C-92 45 -110 32 -113 8Z';
  const specs = M(look * 5, -26 + slip * 46, P('M-110 -34L-146 -50M110 -34L146 -50', k, 13) + P('M-22 -30Q0 -42 22 -30', k, 15) + two((s) => M(0, 0, D(lens, k, `stroke="${k}" stroke-width="9" stroke-linejoin="round"`) + D('M-100 -24L-76 -26L-94 24Q-102 18 -104 4Z', WH, 'opacity=".86"') + D('M-64 -27L-53 -28L-71 33L-81 31Z', WH, 'opacity=".5"'), s < 0 ? 1 : 1, 1).replace('translate(0 0)', s < 0 ? 'translate(0 0)' : 'translate(127 0)')), 1, 1, slip * 4);
  const by = -92 - brow * 14 - slip * 8, brows: Record<Mood, string> = {smirk: `M-88 ${by + 14}Q-58 ${by} -28 ${by + 10}M26 ${by - 6}Q56 ${by - 28} 88 ${by - 8}`, grin: `M-88 ${by + 4}Q-58 ${by - 16} -28 ${by + 2}M28 ${by + 2}Q58 ${by - 16} 88 ${by + 4}`, oh: `M-86 ${by - 6}Q-58 ${by - 28} -30 ${by - 10}M30 ${by - 10}Q58 ${by - 28} 86 ${by - 6}`, worry: `M-92 ${by + 12}Q-62 ${by + 2} -34 ${by - 18}M34 ${by - 18}Q62 ${by + 2} 92 ${by + 12}`, sulk: `M-92 ${by - 6}Q-60 ${by - 2} -30 ${by + 16}M30 ${by + 16}Q60 ${by - 2} 92 ${by - 6}`, pout: `M-92 ${by + 14}Q-62 ${by + 6} -34 ${by - 14}M34 ${by - 14}Q62 ${by + 6} 92 ${by + 14}`, sip: `M-88 ${by + 4}Q-58 ${by - 14} -28 ${by + 4}M28 ${by + 4}Q58 ${by - 14} 88 ${by + 4}`};
  const my = 6 * slip, lips: Record<Mood, string> = {smirk: P(`M-42 ${86 + my}Q8 ${118 + my} 58 ${72 + my}`, k, 11) + P(`M50 ${62 + my}Q66 ${66 + my} 67 ${82 + my}`, k, 9),
    grin: D(`M-62 ${64 + my}Q0 ${82 + my} 62 ${64 + my}Q56 ${126} 0 ${130}Q-56 ${126} -62 ${64 + my}Z`, k, `stroke="${k}" stroke-width="8" stroke-linejoin="round"`) + D(`M-55 ${69 + my}Q0 ${86 + my} 55 ${69 + my}L51 ${84 + my}Q0 ${100 + my} -51 ${84 + my}Z`, WH) + O(4, 121, 25, 8, c.p.pop),
    oh: O(0, 98 + my, 20, 24, k) + O(0, 109 + my, 11, 8, c.p.pop), worry: P(`M-46 ${100 + my}Q-32 ${82 + my} -16 ${97 + my}T16 ${97 + my}T46 ${92 + my}`, k, 11), sulk: P(`M-42 ${110 + my}Q0 ${74 + my} 42 ${110 + my}`, k, 12) + P(`M-15 ${120 + my}Q0 ${113 + my} 15 ${120 + my}`, k, 7), pout: P(`M-36 ${104 + my}Q0 ${74 + my} 36 ${104 + my}`, k, 12) + D(`M-19 ${104 + my}Q0 ${93 + my} 19 ${104 + my}Q0 ${122 + my} -19 ${104 + my}Z`, TANG, `stroke="${k}" stroke-width="6"`), sip: O(0, 92, 22, 19, k) + O(0, 92, 15, 12.5, TANG)};
  return fan(k, `stroke="${k}" stroke-width="15" stroke-linejoin="round"`) + fan(TANG, '') + C(0, 0, 158, k) + C(0, 0, 150, GOLD) + D('M141 -51A150 150 0 0 1 -63 136A196 196 0 0 0 141 -51Z', TANG, 'opacity=".42"') + P('M-126 -36A131 131 0 0 1 -70 -111', CREAM, 15, 'opacity=".95"')
    + M(0, 0, two((s) => O(s * 104, 48, 24, 17, c.p.pop)) + (slip > .03 ? two(eye) : '') + P(brows[mood], k, 12) + O(0, 34, 19, 14, TANG) + O(-6, 29, 6, 4, CREAM, 'opacity=".8"') + specs + lips[mood], fz, fz) + (cap ? M(o.capx || 0, -128, capOf(c), cap * .9, cap * .9, o.capr ?? -7) : ''); };
/** طرف الشمس: برتقالي بقفّاز أبيض. */
const glove = (c: Ctx, x0: number, y0: number, a: Arm) => { const k = c.p.ink; return cord(k, bent(x0, y0, a.x, a.y, a.q || 0), 22, TANG) + (a.held ? G(a.x, a.y, a.held) : '') + M(a.x, a.y, palm(k, a.hand || 'fist', WH), a.s || 1, Math.abs(a.s || 1), a.r || 0) + (a.over ? G(a.x, a.y, a.over) : ''); };
const shoe = (c: Ctx) => { const k = c.p.ink; return ink(k, [['M-26 -34H12Q18 -20 40 -15Q62 -9 62 12H-28Q-36 -12 -26 -34Z', c.p.soft], ['M-32 6H64Q66 24 54 24H-22Q-34 24 -32 6Z', WH]], 12) + P('M10 -20L22 -28M20 -13L32 -22', k, 5); };
/** ساق من الورك إلى الكاحل، ثم حذاء يشير إلى s. */
const leg = (c: Ctx, x0: number, y0: number, x: number, y: number, q = 0, s = 1, r = 0, z = .92) => cord(c.p.ink, bent(x0, y0, x, y - 34 * z, q), 24, TANG) + M(x, y - 24 * z, shoe(c), s * z, z, r);

/* ─── هي ─── طرحة ميرمية وعباية خوخية بوسط كريمي. رأسها منشؤه وسط الوجه، وجسمها منشؤه الأرض بين القدمين. */
type Lip = 'smile' | 'grin' | 'oh' | 'worry' | 'calm';
type Face = {lip?: Lip; eye?: 'open' | 'shut' | 'wink' | 'wide'; look?: number; up?: number; brow?: number; tilt?: number; scarf?: string; skin?: string; on?: string; pin?: string; bl?: boolean};
const OPEN = 'M0 -86C52 -86 78 -51 79 -8C80 36 62 74 48 100C36 124 -36 124 -48 100C-62 74 -80 36 -79 -8C-78 -51 -52 -86 0 -86Z';
/** ظلّ خفيف تحت الذقن وحده: الرقبة بلون الوجه، فلا يُقرأ الظلّ لحية. */
const chin = (sk: string) => D('M-46 77Q-26 93 0 93Q26 93 46 77Q30 103 0 103Q-30 103 -46 77Z', sk === SKIN ? TAN : BARK, `opacity="${sk === SKIN ? .62 : .5}"`);
const her = (c: Ctx, o: Face = {}) => { const k = c.p.ink, {lip = 'smile', eye = 'open', look = 0, up = 0, brow = 0, scarf = c.p.soft, skin: sk = SKIN} = o, w = eye === 'wide' ? 1.16 : 1;
  const lid = (s: number) => P(`M${s * 13} 3Q${s * 32} 19 ${s * 51} 3M${s * 50} 6l${s * 9} 6`, HAIR, 7);
  const see = (s: number) => o.bl || eye === 'shut' || (eye === 'wink' && s > 0) ? (eye === 'shut' || eye === 'wink' ? P(`M${s * 13} 8Q${s * 32} -14 ${s * 51} 8`, HAIR, 8) + P(`M${s * 51} 6l${s * 10} 4`, HAIR, 6) : lid(s)) : O(s * 32, 0, 19 * w, 22 * w, WH) + C(s * 32 + look * 7, up * 7 + 1, 12.5, HAIR) + C(s * 32 + look * 7 - 4, up * 7 - 4, 4.4, WH) + P(`M${s * 12} ${f1(-11 * w)}Q${s * 32} ${f1(-33 * w)} ${s * 52} ${f1(-7 * w)}l${s * 11} -7`, HAIR, 7);
  const mouth: Record<Lip, string> = {smile: D('M-22 46Q-10 41 0 45Q10 41 22 46Q13 66 0 66Q-13 66 -22 46Z', LIPS) + P('M-26 44Q0 61 26 44', HAIR, 5), calm: D('M-16 50Q-7 45 0 48Q7 45 16 50Q9 62 0 62Q-9 62 -16 50Z', LIPS) + P('M-18 51Q0 56 18 51', HAIR, 5), grin: D('M-28 43Q0 52 28 43Q24 71 0 72Q-24 71 -28 43Z', HAIR) + D('M-23 46Q0 54 23 46L21 53Q0 61 -21 53Z', WH) + O(1, 67, 11, 4.5, RED), oh: O(0, 56, 11, 14, HAIR) + O(0, 63, 6, 5, RED), worry: P('M-20 57Q-10 46 1 55T21 52', HAIR, 7)};
  return D('M-114 44C-130 -88 -84 -146 0 -146C84 -146 130 -88 114 44C114 88 106 120 90 144H-90C-106 120 -114 88 -114 44Z', k, `stroke="${k}" stroke-width="15" stroke-linejoin="round"`) + D(OPEN, sk) + chin(sk)
    + two((s) => O(s * 52, 32, 15, 10, c.p.pop, 'opacity=".95"')) + (o.on || '') + two(see) + P(`M-52 ${f1(-38 - brow * 7)}Q-32 ${f1(-52 - brow * 9)} -13 ${f1(-41 - brow * (lip === 'worry' ? 13 : 5))}M52 ${f1(-38 - brow * 7)}Q32 ${f1(-52 - brow * 9)} 13 ${f1(-41 - brow * (lip === 'worry' ? 13 : 5))}`, HAIR, 7) + P('M-1 12q-9 16 4 20', sk === SKIN ? TAN : BARK, 6) + mouth[lip]
    + D('M-114 44C-130 -88 -84 -146 0 -146C84 -146 130 -88 114 44C114 88 106 120 90 144H-90C-106 120 -114 88 -114 44Z' + OPEN, scarf, 'fill-rule="evenodd"') + P(OPEN, k, 7) + P('M-96 4C-104 -70 -66 -120 -6 -124', WH, 7, 'opacity=".45"')
    + ink(k, [['M-92 70C-70 122 -34 146 8 142C58 138 88 112 100 58C138 98 144 158 108 196C62 232 -62 232 -110 194C-138 162 -124 110 -92 70Z', scarf]], 14) + P('M-86 112C-50 156 42 170 108 104M-96 150C-50 190 40 196 112 152', k, 5, 'opacity=".45"') + (o.pin === '' ? '' : C(74, 128, 11, k) + C(74, 128, 8, GOLD)); };
type Lady = Face & {x: number; y: number; s?: number; L?: Arm; R?: Arm; lean?: number; bob?: number; coat?: string; behind?: string; head?: string; hx?: number; hy?: number; feet?: number; mid?: string};
const elbow = (x0: number, y0: number, a: Arm) => a.e || mid(x0, y0, a.x, a.y, a.q || 0);
/** مسار الكمّ من v إلى المعصم: قوس واحد، أو عضد وساعد عند كوع صريح (وv عندها على العضد وحده). */
const route = (x0: number, y0: number, a: Arm, v = 0) => { const [mx, my] = elbow(x0, y0, a), x1 = lerp(x0, mx, v), y1 = lerp(y0, my, v), x2 = lerp(mx, a.x, v), y2 = lerp(my, a.y, v), end = `${f1(a.x)} ${f1(a.y)}`; return a.e ? `M${f1(x1)} ${f1(y1)}L${f1(mx)} ${f1(my)}L${end}` : `M${f1(lerp(x1, x2, v))} ${f1(lerp(y1, y2, v))}Q${f1(x2)} ${f1(y2)} ${end}`; };
/** ساعد يدور حول كوعه: th الزاوية من فوق للخارج بالدرجات، s الجهة، n طول الساعد. */
const fore = (s: number, ex: number, ey: number, th: number, n: number): Arm => ({e: [ex, ey], x: ex + s * n * Math.sin(th / 57.296), y: ey - n * Math.cos(th / 57.296)});
/** الكمّ من u إلى المعصم: صفر كمّ كامل، وفوقه ما يعلو الطرحة وحده، وحدّه يبدأ بعد لونه بقليل فلا يظهر خطّ وصل. */
const sleeve = (c: Ctx, x0: number, y0: number, a: Arm, coat: string, u = 0) => { const k = c.p.ink, [mx, my] = elbow(x0, y0, a), r = Math.atan2(a.y - my, a.x - mx) * 180 / Math.PI + 90;
  return (u > 0 ? butt(P(route(x0, y0, a, u), k, 64) + P(route(x0, y0, a, Math.max(0, u - .06)), coat, 50)) : cord(k, route(x0, y0, a), 50, coat, 14)) + M(a.x, a.y, palm(k, a.hand || 'fist', SKIN), a.s || 1, Math.abs(a.s || 1), a.r ?? r) + M(a.x, a.y, R(-33, -4, 66, 26, 9, k) + R(-27, 2, 54, 14, 5, WH), 1, 1, r) + (a.held ? G(a.x, a.y, a.held) : '') + (a.over ? G(a.x, a.y, a.over) : ''); };
/** أين يخرج الكمّ من تحت طيّة الطرحة: أول نقطة على قوسه خارج بيضويّ الطيّة. الكتف تحتها دائماً، والكفّ فوقها. */
const leave = (x0: number, y0: number, a: Arm) => { const [mx, my] = elbow(x0, y0, a); for (let u = .1; u < .9; u += .02) { const x1 = lerp(x0, mx, u), y1 = lerp(y0, my, u), x = a.e ? x1 : lerp(x1, lerp(mx, a.x, u), u), y = a.e ? y1 : lerp(y1, lerp(my, a.y, u), u); if (((x - 4) / 172) ** 2 + ((y + 402) / 118) ** 2 > 1) return u; } return a.e ? .9 : .5; };
const lady = (c: Ctx, o: Lady) => { const k = c.p.ink, {coat = c.p.pop, lean = 0, bob = 0} = o, back = o.behind || '';
  const arm = (s: number, a?: Arm) => a ? sleeve(c, s * 74, -366, a, coat) : '', low = (s: number, a?: Arm) => a ? cord(k, route(s * 74, -366, a), 50, coat, 14) : '', top = (s: number, a?: Arm) => a ? sleeve(c, s * 74, -366, a, coat, leave(s * 74, -366, a)) : '';
  return G(o.x, o.y, two((s) => M(s * 40 + (s > 0 ? o.feet || 0 : 0), -14, ink(k, [['M-26 -30H10Q36 -20 44 14H-30Z', HAIR]], 9), s, 1)) + `<g transform="translate(0 ${f1(-bob)}) rotate(${f1(lean)})">` + (back.includes('L') ? arm(-1, o.L) : '') + (back.includes('R') ? arm(1, o.R) : '')
    + ink(k, [['M-56 -408C-92 -400 -108 -376 -113 -334L-140 -40Q0 -14 140 -40L113 -334C108 -376 92 -400 56 -408Z', coat]], 15) + D('M-24 -404L-46 -28Q0 -24 46 -28L24 -404Z', CREAM) + P('M-24 -404L-46 -30M24 -404L46 -30', k, 7) + P('M-88 -300L-103 -56M88 -300L103 -56', k, 5, 'opacity=".28"') + (o.mid || '')
    + (back.includes('L') ? '' : low(-1, o.L)) + (back.includes('R') ? '' : low(1, o.R)) + `<g transform="translate(${f1(o.hx || 0)} ${f1(-548 + (o.hy || 0))}) rotate(${f1(o.tilt || 0)})">${her(c, o)}${o.head || ''}</g>` + (back.includes('L') ? '' : top(-1, o.L)) + (back.includes('R') ? '' : top(1, o.R)) + '</g>', o.s || 1); };

/* ─── العدّاد ─── المنشأ أرضه. k امتلاؤه من ٠ إلى ١، ومزاجه يتبعه. */
type MeterO = {k: number; mood?: 'ok' | 'nervous' | 'panic' | 'gulp' | 'open'; look?: number; up?: number; flag?: number; tilt?: number; bulge?: number; plate?: string; sq?: number};
const meter = (c: Ctx, t: number, o: MeterO) => { const k = c.p.ink, {mood = 'ok', look = 0, up = 0, flag = 0, tilt = 0, bulge = -1, sq = 1} = o, a = lerp(-74, 74, cl(o.k));
  const seg = (a0: number, a1: number, f: string) => { const q = (v: number) => `${f1(Math.sin(v * Math.PI / 180) * 78)} ${f1(-Math.cos(v * Math.PI / 180) * 78)}`; return P(`M${q(a0)}A78 78 0 0 1 ${q(a1)}`, f, 22).replace('stroke-linecap="round"', 'stroke-linecap="butt"'); };
  const box = 'M-132 118V-52C-132 -160 -70 -214 0 -214C70 -214 132 -160 132 -52V118Q132 152 98 152H-98Q-132 152 -132 118Z', big = mood === 'panic' ? 1.14 : 1;
  const eye = (s: number) => mood === 'gulp' ? P(`M${s * 68} 5L${s * 26} 15L${s * 68} 25`, k, 10) : blink(t, .4) && mood !== 'panic' ? P(`M${s * 46 - 24} 16Q${s * 46} 30 ${s * 46 + 24} 16`, k, 9) : C(s * 46, 14, 31 * big, k) + C(s * 46, 14, 25 * big, WH) + C(s * 46 + look * 10, 14 + up * 9, mood === 'panic' ? 8 : 12.5, k) + (mood === 'panic' ? '' : C(s * 46 + look * 10 - 4, 9 + up * 9, 4.4, WH));
  const mouth = {ok: D('M-46 72Q0 88 46 72Q40 122 0 122Q-40 122 -46 72Z', k) + D('M-39 77Q0 91 39 77L35 88Q0 101 -35 88Z', WH) + O(2, 114, 17, 6, c.p.pop), nervous: P('M-40 100Q-27 82 -13 96T13 96T40 92', k, 10), panic: D('M-34 118C-38 62 38 62 34 118Q0 104 -34 118Z', k) + O(0, 104, 14, 6, c.p.pop), gulp: P('M-18 98Q0 86 18 98', k, 11), open: O(0, 98, 36, 27, k) + O(0, 113, 19, 9, c.p.pop)}[mood];
  return R(-78, -30, 156, 34, 14, k) + R(-70, -22, 140, 20, 9, LEAD) + cord(k, 'M0 -30V-380', 40, LEAD) + P('M-10 -40V-370', WH, 6, 'opacity=".4"') + (bulge >= 0 && bulge < 1 ? O(0, lerp(-372, -50, bulge), 36, 34, k) + O(0, lerp(-372, -50, bulge), 29, 27, LEAD) : '')
    + (o.plate === '' ? '' : G(0, -226, R(-104, -46, 208, 92, 18, k) + R(-96, -38, 192, 76, 12, WH) + T(0, 21, o.plate || 'موقف', 60, k)))
    + `<g transform="translate(0 -500) rotate(${f1(tilt)}) scale(${f1(2 - sq) === 1 ? 1 : (2 - sq).toFixed(3)} ${sq.toFixed(3)})">` + (flag > 0 ? M(104, -150, cord(k, `M0 0V${f1(-150 * flag)}`, 10, STEEL, 10) + (flag > .25 ? M(4, -150 * flag, R(-7, -8, 196, 100, 14, k) + R(0, -1, 182, 86, 9, RED) + T(91, 62, 'خلص', 62, WH), cl(flag * 1.25 - .25), 1) : ''), 1, 1, 8) : '')
    + R(-52, 140, 104, 34, 10, k) + R(-44, 142, 88, 24, 6, STEEL) + ink(k, [[box, STEEL]], 15) + D('M132 -52V118Q132 152 98 152H60C100 120 104 -20 84 -170C116 -140 132 -100 132 -52Z', LEAD, 'opacity=".55"') + P('M-112 -40C-110 -110 -84 -156 -44 -180', WH, 9, 'opacity=".7"')
    + G(0, -42, D('M-112 12A112 112 0 0 1 112 12Q112 22 102 22H-102Q-112 22 -112 12Z', k) + D('M-101 8A101 101 0 0 1 101 8Q101 12 97 12H-97Q-101 12 -101 8Z', WH) + seg(-84, -42, RED) + seg(-42, 8, GOLD) + seg(8, 84, GREEN) + M(0, 0, D('M-8 2L-2.5 -76H2.5L8 2Z', k), 1, 1, a) + C(0, 0, 15, k) + C(0, 0, 6, WH))
    + two((s) => O(s * 92, 66, 19, 13, c.p.pop)) + two(eye) + mouth + '</g>'; };

/** حدّ حبر خلف صورة العبوة في المشاهد الفاتحة، بسماكة حدود الرسم نفسها. الصورة فوقه كما هي. */
const EDGE = '548 2 554 6 556 12 559 60 561 300 563 450 566 520 569 550 567 580 563 610 563 1754 558 1760 547 1766 530 1772 507 1778 474 1784 427 1790 350 1796 284 1799 215 1796 136 1790 89 1784 57 1778 36 1772 22 1766 15 1760 13 1754 10 610 2 580 0 550 3 520 8 450 8 12 10 6 19 2'.split(' ').map(Number);
const back = (c: Ctx, x: number, y: number, h: number, w = 5.5) => { const q = h / 1800; return D('M' + EDGE.map((v, i) => f1(i % 2 ? y - h + v * q : x + (v - 285) * q)).join(' ') + 'Z', c.p.ink, `stroke="${c.p.ink}" stroke-width="${2 * w}" stroke-linejoin="round"`); };
/* ─── أغراضهم ─── */
/** كوب قهوة سفري بغطاء وكفّها ملفوفة على أسفله: المرساة المعصم عن يسار الكوب، الراحة خلفه والأصابع فوقه، والقلب ظاهر فوقها. */
const coffee = (k: string, r = 0) => M(50, -36, R(-60, -8, 60, 68, 24, k) + R(-53, -1, 46, 54, 17, SKIN) + ink(k, [['M-33 -52H33L23 66H-23Z', WH], ['M-32 -42H32L28 4H-28Z', KRAFT], ['M-40 -70Q-40 -78 -32 -78H32Q40 -78 40 -70V-52H-40Z', WH], ['M-26 -92H26V-76H-26Z', WH]], 12) + D('M0 -4C-20 -18 -13 -33 0 -23C13 -33 20 -18 0 -4Z', WH) + P('M-33 -52H33', k, 5, 'opacity=".5"')
  + P('M-38 16H9M-38 33H12M-38 50H8', k, 26) + P('M-44 16H9M-44 33H12M-44 50H8', SKIN, 14), .95, .95, r);
/** مفتاح ومعه ميدالية سيارة صغيرة: المرساة أعلى الحلقة. */
const keys = (k: string, sw: number) => M(0, 0, C(0, 26, 27, k) + C(0, 26, 11, k) + M(0, 40, ink(k, [['M-4 14V84H8V72H20V60H8V14Z', GOLD], ['M2 -6A19 19 0 1 1 1.9 -6Z', GOLD]], 11) + C(2, 11, 7, k), 1, 1, 24 - sw * .5) + M(4, 42, P('M0 -8V14', STEEL, 7) + M(0, 40, ink(k, [['M-40 16V2Q-40 -8 -28 -10L-18 -26Q-14 -32 -6 -32H12Q20 -32 24 -26L32 -10Q44 -8 44 4V16Z', RED]], 11) + D('M-12 -22H0V-10H-20ZM8 -22H15L22 -10H8Z', WH) + two((s2) => C(s2 * 22 + 2, 17, 10, k) + C(s2 * 22 + 2, 17, 4, WH))), 1, 1, -20 - sw * .7) + C(0, 26, 18, 'none', `stroke="${STEEL}" stroke-width="8"`), 1, 1, sw * .5);
/** عصير بشريحة برتقال: المرساة منتصف الكأس. */
const juice = (k: string, full: number) => ink(k, [['M-40 -62H40L30 62Q30 70 22 70H-22Q-30 70 -30 62Z', WH]], 13) + D(`M${f1(lerp(-30.5, -37, full))} ${f1(lerp(56, -40, full))}H${f1(lerp(30.5, 37, full))}L29 58Q29 63 22 63H-22Q-29 63 -29 58Z`, TANG) + D('M-30 -50L-22 50', WH) + P('M-24 -46L-18 40', WH, 8, 'opacity=".65"') + M(38, -62, C(0, 0, 31, k) + C(0, 0, 25, GOLD) + C(0, 0, 19, CREAM) + many(4, (i) => P('M-17 0H17', GOLD, 5, `transform="rotate(${i * 45})"`)), 1, 1, 12);
/** شنطة سفر كبيرة بملصقات رحلات عامة: المرساة منتصف أسفلها. */
const luggage = (c: Ctx, w: number, h: number, up = 0) => { const k = c.p.ink; return P(`M-44 ${-h + 4}V${f1(-h - 56 * up - 6)}Q-44 ${f1(-h - 56 * up - 22)} -28 ${f1(-h - 56 * up - 22)}H28Q44 ${f1(-h - 56 * up - 22)} 44 ${f1(-h - 56 * up - 6)}V${-h + 4}`, k, 27) + P(`M-44 ${-h + 4}V${f1(-h - 56 * up - 6)}Q-44 ${f1(-h - 56 * up - 22)} -28 ${f1(-h - 56 * up - 22)}H28Q44 ${f1(-h - 56 * up - 22)} 44 ${f1(-h - 56 * up - 6)}V${-h + 4}`, STEEL, 13)
  + two((s) => R(s * w * .34 - 20, -20, 40, 24, 8, k)) + R(-w / 2 - 7, -h - 7, w + 14, h - 4, 34, k) + R(-w / 2, -h, w, h - 18, 28, c.p.soft) + D(`M${w / 2 - 34} ${-h}H${w / 2 - 28}Q${w / 2} ${-h} ${w / 2} ${-h + 28}V-46Q${w / 2} -18 ${w / 2 - 28} -18H${w / 2 - 50}Q${w / 2 - 26} -60 ${w / 2 - 34} ${-h}Z`, k, 'opacity=".14"')
  + two((s) => R(s * w * .33 - 15, -h, 30, h - 18, 0, TANG) + R(s * w * .33 - 19, -h * .55, 38, 30, 6, k) + R(s * w * .33 - 12, -h * .55 + 7, 24, 16, 3, GOLD))
  + M(-4, -h * .75, C(0, 0, 33, WH) + D(HEARTY, RED), 1, 1, -10) + M(8, -h * .33, R(-37, -30, 74, 60, 8, WH) + P('M-6 22Q-2 0 6 -8', BARK, 8) + P('M6 -8Q-14 -22 -26 -8M6 -8Q-4 -26 -14 -26M6 -8Q14 -24 26 -14M6 -8Q24 -8 27 6', GREEN, 7), 1, 1, 9); };
const HEARTY = 'M0 20C-32 -3 -21 -27 0 -11C21 -27 32 -3 0 20Z';
/** باب بيتها: open من ٠ مغلق إلى ١ مفتوح، وinside ما يقف في الفتحة خلف العتبة. */
const door = (c: Ctx, x: number, y: number, w: number, h: number, open: number, inside: string) => { const k = c.p.ink, u = w - 56, q = lerp(1, .17, open), z = 26 * open, a = x + 28, top = y - h + 30;
  return R(x - 7, y - h - 7, w + 14, h + 7, 16, k) + R(x, y - h, w, h, 11, WH) + R(a, top, u, h - 30, 0, CREAM) + D(`M${a} ${top}H${a + u}L${a + u * .8} ${top + 60}H${a + u * .2}L${a} ${y}Z`, c.p.pop, 'opacity=".35"') + (open > .02 ? cut(`M${a} ${top}H${a + u}V${y + 8}H${a}Z`, inside) : '')
    + D(`M${a} ${top}L${f1(a + u * q)} ${f1(top - z * .2)}V${f1(y + z * .3)}L${a} ${y}Z`, WOOD, `stroke="${k}" stroke-width="7" stroke-linejoin="round"`) + [[.1, .3], [.4, .5]].map(([g, hh]) => D(`M${f1(a + u * q * .18)} ${f1(top + (h - 30) * g)}H${f1(a + u * q * .82)}V${f1(top + (h - 30) * (g + hh * .82))}H${f1(a + u * q * .18)}Z`, BARK, 'opacity=".5"')).join('') + O(a + u * q * .88, top + (h - 30) * .54, 13 * Math.max(.5, q), 13, k) + O(a + u * q * .88, top + (h - 30) * .54, 8.5 * Math.max(.5, q), 8.5, GOLD); };

/** كرسي بحر قابل للطيّ من جنبه: إطار خشب متصالب وقماش مخطّط يحضن القرص. المنشأ مركز القرص وr نصف قطره؛ يُرسم الإطار خلف الشمس والقماش فوق أشعتها. */
const SLING = (r: number) => { const q = r + 33, at = (d: number) => [q * Math.cos(d * Math.PI / 180), q * Math.sin(d * Math.PI / 180)], [ax, ay] = at(16), [bx, by] = at(118), up = 262, lo = 92; return {top: [ax + up * .276, ay - up * .961], low: [bx - lo * .883, by - lo * .469], d: `M${f1(ax + up * .276)} ${f1(ay - up * .961)}L${f1(ax)} ${f1(ay)}A${q} ${q} 0 0 1 ${f1(bx)} ${f1(by)}L${f1(bx - lo * .883)} ${f1(by - lo * .469)}`}; };
const chair = (c: Ctx, r: number, floor: number) => { const k = c.p.ink, {top: [tx, ty], low: [lx, ly], d} = SLING(r), bar = (x: number, y: number) => C(x, y, 21, k) + C(x, y, 14, WOOD) + C(x, y, 5, BARK);
  const back = cord(k, `M${f1(tx)} ${f1(ty)}L${f1(tx - 372)} ${floor - 10}`, 26, WOOD) + cord(k, `M${f1(lx)} ${f1(ly)}L${f1(lx + 392)} ${floor - 10}`, 26, WOOD) + cord(k, `M${f1(tx - 318)} ${floor - 104}L${f1(lx + 306)} ${floor - 104}`, 13, WOOD);
  const cloth = P(d, k, 66).replace('stroke-linecap="round"', 'stroke-linecap="butt"') + P(d, WH, 50).replace('stroke-linecap="round"', 'stroke-linecap="butt"') + P(d, c.p.pop, 50, 'stroke-dasharray="38 38"').replace('stroke-linecap="round"', 'stroke-linecap="butt"') + bar(tx, ty) + bar(lx, ly);
  return {back, cloth}; };

/* ─── ٠ · الشمس جايبة شنطتها ─── نازلة ضيفةً ليوم كامل قدّام بابها. تطلع بقهوتها ومفتاحها فتتجمّد. */
const sunsuitcase: Sc = (c) => { const {t, p} = c, k = p.ink, tO = c.at('واقي', .5), tOut = c.at('الشمس', .85), tS = c.at('يكفي', 1.75), tM = c.at('المغرب', 2.34);
  const see = e(t, tS, .16), out = io(t, tO + .1, .85), j = jolt(t, tS, 4, 5), sip = 1 - e(t, tS - .1, .2), low = b(t, tS + .16, .34), wave = b(t, tM - .1, .36), sw = 14 * sin(t, 1.1) * out + 30 * j, front = t > tO + .5;
  const she = lady(c, {x: lerp(232, 238, out), y: 1400, s: lerp(.82, .98, out), bob: 12 * Math.abs(sin(t, 1.7)) * (1 - e(t, tOut + .35, .2)) + 26 * hop(t, tS, .26), lip: see > .5 ? 'oh' : 'smile', eye: see > .5 ? 'wide' : 'open', look: lerp(0, .95, see), up: see * .1, brow: see * 1.2, bl: false, tilt: 3 * j,
    L: {e: [-134, -240], x: -110, y: -258 - 16 * hop(t, tS, .3), hand: 'none', held: coffee(k, -3 + 9 * j)}, R: {x: 86, y: -306, q: -42, hand: 'hold', over: M(-16, 20, keys(k, sw), 1, 1)}});
  const hx = 752, hy = 948 + 5 * sin(t, .5), r = 166, tw = 11 + 2 * sin(t, .5) - 9 * low, seat = chair(c, r, 1400 - hy), gx = 640, gy = 1150 + 4 * sin(t, .5, 1), ta = tw * Math.PI / 180, lx = hx - 100 * Math.sin(ta), ly = hy + 100 * Math.cos(ta);
  // مصّاصة قصيرة سميكة مقلّمة من الكأس إلى الفم، تبقى في كأسها حين يتوقّف عن الشرب
  const pipe = `M${gx - 6} ${gy + 36}L${gx + 10} ${f1(gy - 88)}` + (sip > .05 ? `Q${gx + 14} ${f1(ly - 2)} ${f1(gx + 38)} ${f1(ly - 2)}L${f1(lx - 4)} ${f1(ly)}` : `Q${gx + 13} ${gy - 112} ${gx + 36} ${gy - 116}L${gx + 50} ${gy - 119}`), straw = P(pipe, k, 27) + P(pipe, WH, 15) + butt(P(pipe, RED, 15, `stroke-dasharray="13 15" stroke-dashoffset="${f1(-28 * (t * 1.6 % 1) * sip)}"`));
  const sun = (wave > .02 ? glove(c, hx + 140, hy + 40, {x: lerp(hx + 90, hx + 206, wave), y: lerp(hy - 70, hy - 206, wave), q: 40 * wave, hand: 'open', r: 14 + 16 * sin(t, 2.2) * wave, s: -1.12}) : cord(k, `M${hx + 128} ${hy + 60}Q${hx + 282} ${hy - 48} ${hx + 118} ${hy - 124}`, 22, TANG))
    + M(hx, hy, sunny(c, {mood: sip > .5 ? 'sip' : 'grin', slip: low, look: -1, up: .1, turn: 3 * sin(t, .4), brow: low * .6, bald: [2, 3, 4, 5, 6]}), r / 150 * (1 + .012 * sin(t, 1.2) * sip), r / 150 * (1 - .012 * sin(t, 1.2) * sip), tw);
  const drink = straw + G(gx, gy, juice(k, lerp(.95, .5, cl(t / 1.8))), 1.12) + glove(c, hx - 138, hy + 66, {x: gx - 56, y: gy + 26, q: 40, hand: 'hold', r: 84, s: 1.05});
  return door(c, 92, 1400, 288, 756, e(t, tO - .08, .5), front ? '' : she) + G(hx, hy, seat.back) + sun + G(hx, hy, seat.cloth)
    + leg(c, hx - 92, hy + 128, 676, 1398, 62, -1) + leg(c, hx - 116, hy + 108, 612, 1398, 58, -1) + (front ? she : '')
    + drink
    + M(470, 1398, luggage(c, 186, 250, 1), 1, 1 + .02 * hop(t, tS, .3), 0); };

/** دفتر المخالفات: المرساة وسطه، وk ما كُتب فيه. */
const book = (c: Ctx, w: number) => { const k = c.p.ink; return R(-98, -70, 196, 146, 18, k) + R(-90, -62, 180, 130, 12, WH) + D('M-90 -8V-50Q-90 -62 -78 -62H78Q90 -62 90 -50V-8Z', RED) + T(0, -20, 'مخالفة', 46, WH) + many(5, (i) => P(`M${-64 + i * 32} -76V-52`, k, 9)) + P('M-66 20H66M-66 48H40', ASH, 7) + (w > 0 ? P(`M-66 20${many(Math.floor(cl(w) * 13), (i) => `q5 ${i % 2 ? 13 : -13} 9.4 0`)}`, k, 7) : ''); };
/** قلم الضابط داخل القبضة، ورأسه لأسفل. */
const pen = (k: string) => ink(k, [['M-9 -74H9V34H-9Z', TANG], ['M-9 34H9L0 62Z', CREAM]], 11) + P('M12 -66V-30', k, 6);
/** كفّ على حافّة الدفتر عند البطن: s=-1 اليسرى و1 اليمنى. */
const grip = (k: string, s: number) => M(s * 92, -104, palm(k, 'hold', WH), s * .95, .95, s * 78);
/** الشمس ضابط موقف: واقفة، ودفترها عند بطنها. up يرفع القلم، وw ما كُتب. */
type Off = SunO & {x: number; y?: number; s?: number; pen?: number; w?: number; step?: number; hold?: string; L?: Arm; R?: Arm; legs?: number; sq?: number; lean?: number};
const officer = (c: Ctx, o: Off) => { const k = c.p.ink, {step = 0, w = 0, lean = 0, sq = 1} = o, up = o.pen ?? 0, wob = w > 0 && w < 1 ? sin(c.t, 4) * 7 : 0, st = (ph: number) => 22 * Math.max(0, sin(step, 1, ph));
  return G(o.x, o.y ?? 1400, leg(c, -48, -180, -58, -2 - st(0), 6, -1) + leg(c, 48, -180, 52, -2 - st(Math.PI), -6, -1) + M(0, -318 - 8 * Math.abs(sin(step, 1)), sunny(c, {cap: 1, ...o}), 2 - sq, sq, lean)
    + glove(c, -140, -278, o.L ?? {x: -92, y: -96, q: 46, hand: 'none'}) + (o.hold ?? G(0, -108, book(c, w)))
    + (o.L ? '' : grip(k, -1)) + glove(c, 142, -278, o.R ?? {x: lerp(116 + wob, 186, up), y: lerp(-74, -418, up), q: lerp(-58, -34, up), hand: 'fist', r: lerp(-66, 10, up), held: M(lerp(-12, 3, up), lerp(-7, -20, up), pen(k), 1.06, 1.06, lerp(66, 24, up))}), o.s || 1); };

/* ─── ١ · باقي لك دقيقة ─── العدّاد يرتجف ومؤشّره ينزل، والشمس متربّصة خلفه بقبّعة ضابط ودفتر. */
const meterface: Sc = (c) => { const {t, p} = c, k = p.ink, tP = c.at('موقف', .65), tS = c.at('واقي', 2.08), tW = c.at('وقته', 2.73), tX = c.at('يخلص', 3.08), tR = c.at('ولازم', 3.78), tN = c.at('تجددينه', 4.2);
  const left = .46 - .12 * cl(t / tW) - .34 * io(t, tW - .1, .55) + .012 * sin(t, 3) * (1 - e(t, tX, .2)), x0 = io(t, tP + .35, .55), out = e(t, tX, .14), wr = cl((t - tR + .05) / 1.1), oops = e(t, tX + .04, .18), wait = b(t, tN - .06, .3), j = jolt(t, tX, 5, 5);
  return officer(c, {x: lerp(648, 812, x0), step: x0 > 0 && x0 < 1 ? t * 2.4 : 0, pen: 1 - io(t, tR - .3, .34), w: wr, mood: t > tX - .1 ? 'grin' : 'smirk', look: -1, slip: .0, turn: 3 * sin(t, .4), lean: -4 + 3 * sin(t, .7), capr: -9, brow: .4 * hop(t, tX, .5)})
    + G(490, 1400, meter(c, t, {k: Math.max(0, left), mood: out > .5 ? 'panic' : t > tP + .5 ? 'nervous' : 'ok', look: t < tP + .4 ? 0 : t < tX ? .9 : 0, flag: b(t, tX, .34), tilt: 2.2 * sin(t, 3.4) * cl((t - tP) / 1) * (1 - out) + 5 * j, sq: 1 + .06 * hop(t, tP, .34) - .05 * hop(t, tX, .3)}))
    + (t > tP + .5 ? two((s) => { const q = (t * .9 + (s > 0 ? .5 : 0)) % 1; return G(490 + s * (112 + 30 * q), 760 - 60 * hop(q, 0, 1) + 90 * q, D('M0 -22C14 -4 17 4 17 11A17 17 0 0 1 -17 11C-17 4 -14 -4 0 -22Z', k, `stroke="${k}" stroke-width="10"`) + D('M0 -22C14 -4 17 4 17 11A17 17 0 0 1 -17 11C-17 4 -14 -4 0 -22Z', WH), 1 - .3 * q, s * -24, 1 - cl((q - .7) / .3)); }) : '')
    + lady(c, {x: 200, y: 1400, s: .95, bob: 18 * hop(t, tX, .26), lip: oops > .5 ? (wait > .5 ? 'worry' : 'oh') : t > tW - .3 ? 'worry' : 'calm', eye: oops > .5 ? 'wide' : 'open', look: t < tP + .5 ? .8 : 1, up: -.1, brow: t > tW - .3 ? .9 : 0, bl: oops < .5 && blink(t, .7), tilt: 2 * j + 2 * sin(t, .4), head: SPOTS.map(([x, y], i) => dab(k, x, y, 1.1 * b(t, tS + i * .045, .26) * (1 - io(t, tW + .1 + i * .085, .3)))).join(''),
      L: {e: [-134, -240], x: -110, y: -258 + 4 * sin(t, .6), hand: 'none', held: coffee(k, -3 + 8 * j)}, R: {...fore(1, lerp(103, 118, wait), lerp(-282, -258, wait), lerp(174, 10 + 7 * sin(t, 1.8) * wait, wait), 94), hand: wait > .4 ? 'open' : 'fist', s: 1.08}}); };

/* ─── ٢ · وصلت التغطية ─── العبوة الحقيقية نجمة على عربة فالي ذهبية فوقها مظلّة صغيرة، والضابط ينزّل نظّارته. */
/** مظلّة قماش مخطّطة بحافّة مقوّسة: من x0 إلى x1، وسقفها y. */
const canopy = (c: Ctx, x0: number, x1: number, y: number, h: number, n: number, flap = 0) => { const k = c.p.ink, w = (x1 - x0) / n, top = (i: number) => x0 + 34 + (x1 - x0 - 68) / n * i;
  const seg = (i: number) => `M${f1(top(i))} ${y}H${f1(top(i + 1))}L${f1(x0 + w * (i + 1))} ${f1(y + h)}A${f1(w / 2)} ${f1(w * .46 + flap * (i % 2 ? 5 : -5))} 0 0 1 ${f1(x0 + w * i)} ${f1(y + h)}Z`;
  return ink(k, Array.from({length: n}, (_, i) => [seg(i), i % 2 ? WH : c.p.pop] as [string, string]), 14) + P(`M${f1(x0 + 4)} ${f1(y + h)}H${f1(x1 - 4)}`, k, 4, 'opacity=".25"'); };
const trolley = (c: Ctx, x: number, w: number, roll: number, wide: number, flap: number) => { const k = c.p.ink, a = x - w / 2, z = x + w / 2, post = (px: number) => cord(k, `M${px} 1330V676`, 18, GOLD) + P(`M${px - 4} 1310V700`, CREAM, 5, 'opacity=".8"');
  return {back: post(a + 20) + post(z - 20), front: R(a - 22, 1322, w + 44, 40, 16, k) + R(a - 15, 1329, w + 30, 26, 10, GOLD) + R(a - 5, 1333, w + 10, 7, 3.5, CREAM, 'opacity=".8"') + two((s) => M(x + s * (w / 2 - 18), 1380, C(0, 0, 25, k) + C(0, 0, 17, STEEL) + P('M-10 0H10M0 -10V10', k, 5), 1, 1, roll)), top: canopy(c, x - wide / 2, x + wide / 2, 604, 78, 7, flap)}; };
/** قطرة سائل خفيفة. */
const DROP = 'M0 -46C22 -14 32 2 32 18A32 32 0 0 1 -32 18C-32 2 -22 -14 0 -46Z';
const drop = (k: string, f = WH) => D(DROP, k, `stroke="${k}" stroke-width="13" stroke-linejoin="round"`) + D(DROP, f) + P('M-17 18Q-15 33 0 36', ASH, 6);
/** ريشة خفيفة تحمل القطرة: المرساة وسطها. */
const feather = (k: string, f: string) => P('M-84 32Q-62 24 -44 14', k, 16) + ink(k, [['M-50 15C-46 -8 -28 -27 -5 -34L2 -19L11 -37C30 -42 52 -41 72 -32C66 -9 45 9 17 18L9 6L1 21C-15 26 -36 27 -50 15Z', f]], 13) + P('M-84 32Q-20 14 52 -24', LEAD, 6) + P('M-30 -2L-26 12M-14 -14L-8 5M20 -24L23 -9M38 -28L40 -17', LEAD, 4, 'opacity=".55"');
const valetpack: Sc = (c) => { const {t, p} = c, k = p.ink, tS = c.at('سائل', 2.19), tL = c.at('وخفيف', 2.55), tC = c.at('حماية', 3.59), tF = c.at('خمسين', 4.03), tB = c.at('بلس', 4.47);
  const go = io(t, -.35, 1.35), dx = lerp(-420, 0, go), stop = 1.0, tilt = 3.2 * jolt(t, stop - .12, 1.6, 5), px = 484 + dx, wide = lerp(420, 508, b(t, tC, .42)), flap = 1.4 * sin(t, 1.5) * (1 - cl((t - stop) / .6)) + 1.6 * jolt(t, tC, 3, 4), T0 = trolley(c, px, 316, dx * 2, wide, flap);
  const fear = e(t, tF, .24), gulp = hop(t, tF + .3, .3), fall = cl((t - tB) / .36), up = b(t, tS, .4), fl = cl((t - tS) / .4), ride = b(t, tL - .08, .42), dy = -118 - 9 * sin(t, .55) * fl - 84 * ride, sway = 7 * sin(t, .5) * fl, gaze = io(t, tS, .18) * (1 - io(t, tC - .28, .2));
  const she = lady(c, {x: 212 + dx, y: 1400, s: .92, lean: 3 * (1 - cl((t - stop) / .3)), bob: 9 * Math.abs(sin(t, 1.8)) * (1 - cl((t - stop + .1) / .2)), lip: t > tC ? 'grin' : 'smile', look: lerp(.92, -.8, gaze), up: -.35 * gaze, bl: blink(t, .75), tilt: lerp(3, -4, gaze), brow: t > tC ? .5 : .1,
    L: {e: [lerp(-114, -138, up), lerp(-290, -254, up)], x: lerp(-102, -190, up), y: lerp(-206, -324, up), hand: up > .3 ? 'open' : 'fist', r: lerp(-160, -16, up), s: 1.05}, R: {e: [116, -248], x: 135, y: -316, hand: 'hold'}});
  const sx = 836, sz = .94, land = fall * fall, dropX = 42 + sway;
  return T0.back + she + T0.top + (t > tS - .02 ? G(dropX, 1400 - 318 * .92 - 60 + (dy + 60) * up, M(0, 0, drop(k), 1.2 + .04 * sin(t, 1.1), 1.2 - .04 * sin(t, 1.1), sway * .6), up) + (ride > .02 ? G(lerp(-120, dropX + 4, ride), 1400 - 318 * .92 + dy + 88, feather(k, CREAM), 1.1, lerp(-50, 4, ride) + sway * .6, cl(ride * 3)) : '') : '')
    + shade(px, 1326, 210, '#000000', .34) + T0.front + c.pic(PACK, px, 1326, 604, {rot: tilt})
    + officer(c, {x: sx, s: sz, mood: fear > .5 ? 'worry' : 'smirk', slip: fear, look: -1, up: fear * .1, brow: fear * .6, capr: -8 - 5 * fear, lean: 3 * fear + 2.4 * jolt(t, tC + .06, 3, 4), sq: 1 - .05 * gulp, turn: 3 * sin(t, .4), hold: fall > 0 ? '' : G(0, -108, book(c, 1)),
      L: {x: lerp(-214, -110, fear), y: lerp(-330, -204, fear), q: lerp(-28, 44, fear), hand: 'open', r: lerp(-14, 30, fear), s: 1.02}, R: {x: lerp(104, 112, fall), y: lerp(-92, -204, fall), q: lerp(-40, -44, fall), hand: fall > .3 ? 'open' : 'hold', r: fall > .3 ? -30 : lerp(-78, -40, fall), s: fall > .3 ? -1.02 : -.95}})
    + (fall > 0 ? G(lerp(sx, sx + 60, land), lerp(1298, 1336, land), book(c, 1), sz, lerp(0, 11, land) + 5 * jolt(t, tB + .36, 3, 7)) : ''); };

/* ─── ٣ · خلّي الشمس تنتظر برّا ─── ركن في بيتها واقف على القاعدة، رخامته عتبة الشبّاك: توزّع النقط على وجهها ورقبتها، والشمس تدقّ الزجاج، والمؤقّت على ٢٠. */
/** مرآة يد من ظهرها: مستطيلة ناعمة فلا تكرّر دائرة الإطار. المرساة قبضتها. */
const handglass = (c: Ctx) => { const k = c.p.ink; return R(-19, -40, 38, 112, 17, k) + R(-11, -34, 22, 98, 11, GOLD) + R(-73, -216, 146, 186, 48, k) + R(-66, -209, 132, 172, 42, GOLD) + R(-53, -196, 106, 146, 32, c.p.pop) + D('M-36 -176Q-30 -184 -14 -184L-38 -146Z', WH, 'opacity=".7"') + M(0, -124, D(HEARTY, WH), 1.1, 1.1); };
/** مؤقّت مطبخ: المرساة منتصف قاعدته، وn رقمه وk ظهوره. */
const timer = (c: Ctx, n: string, k: number, ring: number) => { const q = c.p.ink; return M(0, 0, R(-26, -214, 52, 40, 12, q) + R(-18, -206, 36, 34, 8, STEEL) + two((s) => M(s * 74, -184, R(-24, -16, 48, 30, 14, q) + R(-17, -9, 34, 18, 9, RED), 1, 1, s * 34)) + two((s) => R(s * 66 - 17, -14, 34, 18, 7, q)) + R(-120, -190, 240, 184, 46, q) + R(-111, -181, 222, 166, 38, RED) + R(-92, -162, 184, 128, 22, q) + R(-85, -155, 170, 114, 16, WH)
  + (k > .02 ? M(0, -98, T(0, 35, n, 104, q), k, k) : P('M-46 -98H-14M14 -98H46', ASH, 12)), 1, 1, ring) + (k > .5 ? two((s) => P(`M${s * 104} -222l${s * 15} -23M${s * 128} -196l${s * 25} -12`, q, 9, `opacity="${(.6 + .4 * sin(c.t, 2)).toFixed(2)}"`)) : ''); };
/** نقط واقي على الجبين والخدّين والأنف والذقن، والأخيرتان على الرقبة تحت الذقن مباشرة. */
const SPOTS: [number, number][] = [[0, -65], [-51, 30], [51, 30], [1, 22], [0, 84], [-22, 100], [22, 100]];
const dab = (k: string, x: number, y: number, z: number) => z <= 0 ? '' : M(x, y, C(0, 0, 11.5, k, 'opacity=".5"') + C(0, 0, 9.7, WH) + P('M-4 3.5Q0 6.5 4.5 2.5', ASH, 2.6), z, z);
const gatewait: Sc = (c) => { const {t, p} = c, k = p.ink, tA = c.at('منه', .54), tN = c.at('والرقبة', 1.32), tQ = c.at('قبل', 2.12), tT = c.at('بعشرين', 3.02), tL = c.at('الأقل', 4.26);
  const when = [-.2, tA, tA + .16, tA + .32, tA + .46, tN, tN + .16], dots = SPOTS.map(([x, y], i) => dab(k, x, y, b(t, when[i], .28))).join(''), stop = b(t, tQ + .02, .38), done = b(t, tT, .36), slump = io(t, tL - .3, .5), kn = (t > 1.5 && t < tL - .3) ? Math.max(0, sin(t, 2.6)) : 0, rap = kn * (t > tQ - .1 ? 1 : .5);
  // الشبّاك وسط المشهد والشمس كاملة فيه، والعبوة وحدها على يمينه أمام جدار فاضي
  const W0 = 532, W1 = 842, H0 = 612, H1 = 1222, hole = `M${W0 + 21} ${H0 + 21}H${W1 - 21}V${H1}H${W0 + 21}Z`, sx = 688, sy = 858 + 24 * slump, z = .76;
  const out = R(W0, H0, W1 - W0, H1 - H0, 0, p.soft) + D(`M${W0} 1222V1096Q${W0 + 60} 1050 ${W0 + 130} 1088Q${W0 + 190} 1040 ${W0 + 250} 1076Q${W0 + 290} 1056 ${W1} 1080V1230Z`, GREEN, 'opacity=".4"') + M(sx, sy, sunny(c, {cap: 1, capr: -8 - 6 * slump, mood: slump > .5 ? 'sulk' : t > tQ ? 'oh' : 'smirk', slip: .9 * slump, look: slump > .5 ? -.2 : -1, up: slump > .5 ? .7 : 0, turn: 3 * sin(t, .4)}), z + .03 * slump, z - .02 * slump, -5 - 7 * slump)
    + glove(c, sx + 98, sy + 56, {x: 786, y: lerp(1014, 1022, slump), q: -28, hand: 'open', r: 10, s: .98}) + glove(c, sx - 98, sy + 56, {x: 594 + 6 * rap, y: lerp(1000 - 30 * rap, 1022, slump), q: 28, hand: slump > .5 ? 'open' : 'fist', r: -12, s: slump > .5 ? -.98 : .98});
  const window = R(W0 - 8, H0 - 8, W1 - W0 + 16, H1 - H0 + 8, 14, k) + R(W0, H0, W1 - W0, H1 - H0, 8, WH) + D(hole, k, `stroke="${k}" stroke-width="12"`) + cut(hole, out + D(`M${W0 + 21} ${H0 + 130}L${W0 + 130} ${H0 + 21}H${W0 + 172}L${W0 + 21} ${H0 + 172}Z`, WH, 'opacity=".3"') + D(`M${W1 - 21} ${H1 - 190}L${W1 - 140} ${H1}H${W1 - 104}L${W1 - 21} ${H1 - 140}Z`, WH, 'opacity=".3"'));
  const she = lady(c, {x: 282, y: 1780, s: 1.64, lip: t > tQ + .2 ? 'smile' : 'calm', look: t > tQ + .1 && t < tQ + .85 ? 1 : -.95, up: .1, bl: blink(t, 2.4), brow: .2, tilt: -3 + 1.2 * sin(t, .5), head: dots,
    L: {e: [-82, -250], x: -110, y: -424 + 3 * sin(t, .5), hand: 'none', held: M(-3, -46, handglass(c), .68, .68, -7), over: M(0, 0, palm(k, 'hold', SKIN), .94, .94, -6)}, R: {...fore(1, 130, lerp(-170, -246, stop), lerp(20, 6 + 4 * sin(t, 1.6) * stop, stop), lerp(60, 158, stop)), hand: 'open', s: 1.02}});
  const unit = [[238, 0], [540, 1], [842, 2]].map(([x]) => R(x - 132, 1270, 264, 104, 14, 'none', `stroke="${k}" stroke-width="6" opacity=".5"`) + C(x, 1294, 9, k) + C(x, 1294, 5, GOLD)).join('');
  return window + (rap > .3 ? [-1, 0, 1].map((q) => P(`M${594 + q * 30} ${936 + Math.abs(q) * 12}l${q * 13} -24`, k, 8)).join('') : '') + cut('M-80 500H1160V1216H-80Z', she)
    + two((q) => R(540 + q * 404 - 22, 1380, 44, 20, 6, k)) + R(98, 1236, 884, 154, 16, k) + R(105, 1236, 870, 147, 10, p.soft) + unit + R(70, 1207, 940, 44, 15, k) + R(77, 1214, 926, 30, 9, WOOD) + R(77, 1214, 926, 9, 4.5, TAPE, 'opacity=".8"')
    + G(702, 1226, timer(c, c.N(20), done, 4 * jolt(t, tT, 6, 3) + (t > tT + .4 ? .8 * sin(t, 6) : 0)), .84) + back(c, 930, 1226, 436, 5) + c.pic(PACK, 930, 1226, 436); };

/* ─── ٤ · مين الشبح في الصورة؟ ─── صورة أربع صديقات والشمس متطفّلة وراهن. وحدة وجهها طباشير من الكريم ورافعة شرشف الشبح بيدها، وبطلتنا نقطها تذوب وبشرتها طبيعية وتغمز. */
const cloud = (x: number, y: number, z: number) => G(x, y, D('M-92 34A32 32 0 0 1 -84 -28A46 46 0 0 1 -4 -52A54 54 0 0 1 82 -22A30 30 0 0 1 90 34Z', WH, 'opacity=".62"'), z);
/** الصديقة الشبح: بشرتها كبشرة الباقيات، وفوقها طبقة كريم سميكة حافّتها ممسوحة بالأصابع فيبان الجلد حولها. mood: ٠ مبتسمة للكاميرا، ١ انتبهت، ٢ محرجة تضحك. wipe مسحة نظيفة على خدّها. */
const CAST = 'M-61 -42C-60 -70 -34 -79 -8 -75C18 -82 54 -74 61 -46C71 -30 66 -8 70 12C70 38 56 52 44 66C36 84 18 90 0 88C-20 92 -38 82 -44 66C-60 54 -69 34 -69 10C-66 -10 -71 -26 -61 -42Z';
const ghostly = (look: number, up: number, wipe: number, mood: number, bl: boolean) => { const eye = (s: number) => O(s * 32, 1, 27, 29, ASH) + (bl ? P(`M${s * 32 - 19} 3Q${s * 32} 17 ${s * 32 + 19} 3`, HAIR, 7) : O(s * 32, 0, 19, 22, WH) + O(s * 32, 0, 19, 22, 'none', `stroke="${LEAD}" stroke-width="3"`) + C(s * 32 + look * 7, 2 + up * 7, 12.5, HAIR) + C(s * 32 + look * 7 - 4, -3 + up * 7, 4.4, WH) + P(`M${s * 12} -11Q${s * 32} -33 ${s * 52} -7l${s * 11} -7`, HAIR, 7)), arc = `M64 10Q${f1(64 - 10 * wipe)} ${f1(10 + 30 * wipe)} ${f1(64 - 40 * wipe)} ${f1(10 + 46 * wipe)}`, shy = mood > 1.5 ? 1 : 0;
  return D(CAST, WH, `stroke="${ASH}" stroke-width="7" stroke-linejoin="round"`) + P('M-50 -50Q-40 -64 -22 -66M8 -67Q30 -69 44 -56M-58 26Q-54 50 -36 60M-20 80Q0 86 20 79', ASH, 7) + (wipe > .01 ? P(arc, ASH, 34) + P(arc, SKIN, 26) : '')
    + two(eye) + P(`M-52 ${f1(-42 - 9 * shy)}Q-32 ${f1(-55 - 12 * shy)} -13 ${f1(-44 - 14 * shy)}M52 ${f1(-42 - 9 * shy)}Q32 ${f1(-55 - 12 * shy)} 13 ${f1(-44 - 14 * shy)}`, HAIR, 7) + P('M-1 14q-9 14 4 18', LEAD, 6)
    + (mood < .5 ? P('M-22 48Q0 68 22 48', HAIR, 7) : mood < 1.5 ? O(0, 56, 12, 14, HAIR) + O(0, 63, 6, 5, RED) : D('M-24 46H24Q22 67 0 68Q-22 67 -24 46Z', HAIR) + D('M-19 50H19Q17 62 0 62Q-17 62 -19 50Z', WH) + P('M-7 50V61M7 50V61', ASH, 3)); };
/** شبح صغير على عود، من أغراض صور الحفلات: المرساة القبضة أسفل العود. */
const spook = (k: string, t: number) => P('M0 14L0 -90', k, 20) + P('M0 14L0 -90', WOOD, 9) + M(0, -150, D(`M-55 72C-62 -6 -42 -76 0 -76C42 -76 62 -6 55 72q-9 ${f1(17 + 3 * sin(t, 1.4))} -18 0q-9.3 ${f1(-15 - 3 * sin(t, 1.4))} -18.6 0q-9 ${f1(17 + 3 * sin(t, 1.4))} -18.4 0q-9.3 ${f1(-15 - 3 * sin(t, 1.4))} -18.6 0q-9 17 -18.4 0q-9 -13 -18 0Z`, WH, `stroke="${k}" stroke-width="12" stroke-linejoin="round"`) + P('M-34 10Q-38 38 -34 60M34 10Q38 38 34 60', ASH, 7) + two((s) => O(s * 18, -22, 9.5, 13, k) + O(s * 34, 2, 9, 6, '#F6C8CF')) + D('M-13 4Q0 10 13 4Q11 24 0 24Q-11 24 -13 4Z', k), 1, 1, 5 * sin(t, .8));
/** صورة جماعية: وجهان كبيران في الأمام، الشبح بكريمها الأبيض وبطلتنا ببشرتها الطبيعية، وخلفهما صديقتان والشمس متطفّلة. */
const selfieghost: Sc = (c) => { const {t, p} = c, k = p.ink, tB = c.at('البشرة', .67), tW = c.at('وما', 1.69), tL = c.at('أثر', 2.49), tA = c.at('أبيض', 2.77);
  const x0 = 98, x1 = 982, y0 = 602, y1 = 1398, ix = x0 + 26, iw = x1 - x0 - 52, iy = y0 + 26, ih = 690, snap = t > .56 ? .55 * Math.pow(1 - cl((t - .56) / .3), 2) : 0, turn = e(t, tW, .25), touch = b(t, tL - .4, .3), wipe = cl((t - tL + .04) / .28), away = io(t, tL + .26, .34), shy = t > tA + .06, wink = t > tA + .1, br = (ph: number) => 5 * sin(t, .5, ph);
  const friend = (x: number, y: number, z: number, o: Partial<Lady>) => lady(c, {...o, x, y: y + 548 * z, s: z});
  // الشبح: عودها بيد، وأصابع يدها الثانية تمسح خدّها فتترك أثراً نظيفاً
  const gh = friend(360, 1066 + br(1), 1.36, {scarf: LIPS, coat: CREAM, pin: '', tilt: 3 + 1.6 * sin(t, .5) - 4 * hop(t, tL, .4), head: cut(OPEN, ghostly(shy ? 0 : turn > .5 ? .8 : 0, shy ? 0 : turn > .5 ? .2 : 0, wipe, shy ? 2 : turn > .5 ? 1 : 0, blink(t, 2.6))),
    L: {e: [-104, -238], x: -124, y: -436 + 3 * sin(t, .8), hand: 'hold', r: -4, held: spook(k, t), over: M(0, 0, palm(k, 'hold', SKIN), 1, 1, -4)},
    R: touch > .02 ? {e: [118, -250], x: lerp(lerp(150, 96 - 34 * wipe, touch), 134, away), y: lerp(lerp(-330, -492 + 42 * wipe, touch), -318, away), hand: 'fist', r: lerp(-34, 4, away), s: 1.04} : undefined});
  const spots = SPOTS.map(([x, y], i) => { const a = tB + i * .085, u = 1 - io(t, a, .36), r = cl((t - a - .22) / .34); return dab(k, x, y, 1.12 * u) + (r > 0 && r < 1 ? C(x, y, 7 + 17 * r, 'none', `stroke="${WH}" stroke-width="4" opacity="${(.9 * (1 - r)).toFixed(2)}"`) : ''); }).join('');
  const she = friend(738, 1074 + br(0), 1.36, {lip: wink ? 'grin' : 'smile', eye: wink ? 'wink' : 'open', look: wink ? 0 : lerp(0, -.9, turn), up: 0, bl: blink(t, 1.2), brow: wink ? .5 : .1, tilt: -3 + 2 * sin(t, .5) + (wink ? 5 : 0), head: spots});
  const inside = R(ix, iy, iw, ih, 0, STEEL) + cloud(392, 690, .74) + cloud(660, 672, .5)
    + glove(c, 770, 806, {x: 716, y: 728 + 6 * sin(t, .8), q: 22, hand: 'open', r: -14 + 12 * sin(t, 1.6), s: .9}) + M(852, 768 + br(2), sunny(c, {mood: 'grin', look: turn > .5 ? -1 : -.2, up: turn * .5, slip: .9 * turn, turn: 4 * sin(t, .4), brow: .4}), .62, .62, -8 + 5 * sin(t, .5))
    + friend(212, 792 + br(3), .86, {scarf: GOLD, skin: TAN, coat: p.soft, lip: turn > .5 ? 'oh' : 'grin', look: turn > .5 ? .7 : .1, up: turn > .5 ? .8 : 0, brow: turn, tilt: -5 + 5 * turn, pin: ''})
    + friend(548, 800 + br(4), .82, {scarf: LEAD, coat: CREAM, lip: turn > .5 ? 'oh' : 'smile', look: turn > .5 ? -.8 : 0, up: turn > .5 ? .8 : 0, brow: turn * .8, tilt: 3 - 5 * turn, bl: blink(t, 2), pin: '', head: two((s) => C(s * 32, 1, 27, 'none', `stroke="${GOLD}" stroke-width="6"`)) + P('M-6 -3Q0 -8 6 -3', GOLD, 6)})
    + R(112, 1170, 150, 170, 0, p.soft) + R(500, 1180, 96, 160, 0, CREAM) + gh + she + (snap > .01 ? R(ix, iy, iw, ih, 0, WH, `opacity="${snap.toFixed(2)}"`) : '');
  return R(x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16, 22, k) + R(x0, y0, x1 - x0, y1 - y0, 16, WH) + cut(`M${ix} ${iy}h${iw}v${ih}h${-iw}Z`, inside) + G(930, y1 - 42, D(HEARTY, RED), 1.1 + .1 * sin(t, 1)); };

/* ─── ٥ · جدّدي قبل المخالفة ─── قطرة تنزل في فم العدّاد فيمتلئ. ثم عوّامة ومنشفة، تجفّف وجهها، وتدخل العبوة فتزيح الضابط. */
/** عوّامة سباحة: نصفها الخلفي يُرسم وراءها والأمامي قدّامها. */
const ring = (c: Ctx, front: boolean) => { const k = c.p.ink, at = (a: number, inn: boolean) => `${f1((inn ? 130 : 192) * Math.cos(a * Math.PI / 180))} ${f1((inn ? -7 : 0) + (inn ? 23 : 86) * Math.sin(a * Math.PI / 180))}`, go = (a: number, z: number, inn: boolean) => `A${inn ? '130 23' : '192 86'} 0 ${Math.abs(z - a) > 180 ? 1 : 0} ${z > a ? 1 : 0} ${at(z, inn)}`;
  const slice = (a: number, z: number) => `M${at(a, false)}${go(a, z, false)}L${at(z, true)}${go(z, a, true)}Z`, a0 = front ? -12 : 168, a1 = a0 + 204, e0 = front ? 0 : a0, e1 = front ? 180 : a1;
  return [true, false].map((inn) => P(`M${at(e0, inn)}${go(e0, e1, inn)}`, k, 14).replace('stroke-linecap="round"', 'stroke-linecap="butt"')).join('') + D(slice(a0, a1), WH) + many(5, (i) => D(slice(a0 + 12 + i * 45 - 11.5, a0 + 12 + i * 45 + 11.5), RED)) + (front ? P('M-112 34Q-84 47 -52 52', WH, 9, 'opacity=".75"') : ''); };
const towel = (k: string, w: number, h: number, sw = 0) => ink(k, [[`M${-w / 2} ${-h / 2}Q0 ${-h / 2 + 14} ${w / 2} ${-h / 2}L${f1(w / 2 + 5 + sw)} ${h / 2}Q${f1(sw)} ${h / 2 + 14} ${f1(-w / 2 - 5 + sw)} ${h / 2}Z`, WH]], 13) + [[24, 13], [44, 7]].map(([d, q]) => P(`M${f1(-w / 2 + 3 + sw * .7)} ${h / 2 - d}Q${f1(sw * .8)} ${h / 2 - d + 14} ${f1(w / 2 - 3 + sw * .7)} ${h / 2 - d}`, TANG, q)).join('');
/** المنشفة وهي مرفوعة: مجموعة عند القبضة وطرفاها يتدلّيان بطيّات. المرساة موضع الأصابع. */
const drape = (k: string, sw = 0) => { const a = `M-36 -84C-18 -98 26 -98 42 -82C52 -54 46 -24 48 6L${f1(62 + sw)} 78Q${f1(38 + sw)} 90 ${f1(12 + sw)} 80L8 34Z`, z = `M-36 -84C-52 -56 -46 -24 -50 8L${f1(-64 + sw)} 100Q${f1(-34 + sw)} 114 ${f1(-6 + sw)} 100L10 30L20 -88Z`;
  return ink(k, [[a, WH], [z, WH]], 13) + P(`M${f1(59 + sw * .8)} 56Q${f1(36 + sw * .8)} 67 ${f1(11 + sw * .8)} 57`, TANG, 12) + P(`M${f1(-58 + sw * .8)} 76Q${f1(-32 + sw * .8)} 89 ${f1(-4 + sw * .8)} 77`, TANG, 12) + P(`M${f1(-56 + sw * .7)} 56Q${f1(-32 + sw * .7)} 67 ${f1(0 + sw * .7)} 57`, TANG, 6) + P(`M8 34L${f1(-1 + sw * .9)} 92`, k, 6) + P('M-16 -76Q-24 -40 -26 -14M22 -74Q28 -46 28 -18M-28 22L-34 48', ASH, 7); };
const bead = (k: string, x: number, y: number, z: number, op = 1) => z <= 0 || op <= 0 ? '' : G(f1(x), f1(y), D(DROP, k, `stroke="${k}" stroke-width="18" stroke-linejoin="round"`) + D(DROP, WH), z, 0, op);
const goggles = (k: string) => P('M-108 -76Q-60 -112 0 -110Q60 -112 108 -76', k, 21) + P('M-108 -76Q-60 -112 0 -110Q60 -112 108 -76', TANG, 9) + two((s) => M(s * 32, -106, R(-32, -24, 64, 46, 21, k) + R(-25, -17, 50, 32, 14, TANG) + R(-18, -11, 36, 20, 9, ASH) + P('M-10 -2L-2 -8', WH, 5), 1, 1, s * 6));
const coinrefill: Sc = (c) => { const {t, p} = c, k = p.ink, tR = c.at('تجددينه', .85), tV = c.at('وبعد', 1.81), tW = c.at('السباحة', 2.39), tD = c.at('نشفي', 3.43), tM = c.at('وحطي', 5.03), tG = c.at('مرة', 5.41), tX = tM - .74;
  const fly = cl((t - tR + .42) / .42), gulp = t > tR && t < tR + .34, full = b(t, tR + .12, .5), wet = io(t, tW, .7), dry = cl((t - tD - .1) / 1), again = b(t, tM + .04, .45), k0 = lerp(.05, .97, full), lvl = t > tM ? lerp(lerp(k0, .1, wet), .97, again) : lerp(k0, .1, wet);
  const mx = 804, sx = 228, q = on('M318 1000C420 760 640 700 796 996', fly * fly * .4 + fly * .6), beach = b(t, tV - .02, .4), leave = io(t, tX, .42), tw = io(t, tD - .24, .3) * (1 - io(t, tM - .5, .3)), patting = tw > .9, pat = patting ? Math.abs(sin(t - tD, 1.5)) : 0, cheer = 34 * (hop(t, tW + .34, .34) + hop(t, tW + .72, .34));
  const sun = officer(c, {x: lerp(544, 992, leave), y: 1400 - cheer - 50 * hop(t, tX, .42), s: .75, mood: t < tR + .1 ? 'smirk' : t < tW + .25 ? 'sulk' : t < tX ? 'grin' : 'oh', slip: t > tR + .1 && t < tW + .25 ? .85 : t > tX + .06 ? .9 : 0, look: t < tV ? 1 : -1, pen: t > tX + .06 ? .8 : 0, w: t < tW + .3 ? .45 : cl(.45 + (t - tW - .3) / 3), lean: 22 * Math.sin(Math.PI * leave), capr: -8 + 14 * hop(t, tX + .06, .5)});
  const face = (t < tD + 1.2 ? [[-58, -36, .3], [47, -58, .26], [-30, 34, .28], [60, 24, .32], [22, 74, .24]].map(([x, y, z], i) => { const f = (t * .55 + i * .37) % 1; return bead(k, x, y + 16 * f, z * cl((t - tW + .1 - i * .06) * 6) * (1 - cl(dry * 2.4 - i * .12))); }).join('') : '')
    + (beach > .02 ? G(0, -90 * (1 - beach), goggles(k), 1, 0, cl(beach * 4)) : '') + SPOTS.map(([x, y], i) => dab(k, x, y, b(t, tG - .04 + i * .055, .26))).join('');
  // المنشفة على العوّامة، ترفعها بيد وحدة إلى خدّها ووجهها كله باين، ثم ترجّعها مكانها
  const lift = 12 * hop(t, tR + .1, .3) + 22 * hop(t, tV, .3), down = e(t, tR + .16, .26), rest = (s2: number): Arm => ({x: s2 * lerp(118, 150, beach), y: lerp(-210, -266, beach), q: -s2 * lerp(26, 36, beach), hand: 'fist', r: s2 * lerp(176, 200, beach)});
  const hoop = (y: number, front: boolean) => beach > .02 ? G(0, y + 120 * (1 - beach), ring(c, front), lerp(.7, 1, beach), 0, cl(beach * 4)) : '';
  const she = lady(c, {x: sx, y: 1400, bob: lift, lip: t < tR + .1 ? 'calm' : t > tM - .4 ? 'grin' : 'smile', eye: patting ? 'shut' : 'open', look: t < tR + .2 ? lerp(.3, 1, fly) : t < tV || t > tM - .5 ? .95 : 0, bl: blink(t, .5), brow: .2, tilt: patting ? -5 + 3 * pat : 1.2 * sin(t, .75), head: face,
    mid: hoop(-254, true) + (beach > .02 && tw < .05 ? G(-84, -184 + 120 * (1 - beach), towel(k, 84, 128), lerp(.7, 1, beach), 0, cl(beach * 4)) : ''),
    L: tw >= .05 ? {e: [lerp(-122, -146, tw), lerp(-300, -282, tw)], x: lerp(-118, -119 + 10 * pat, tw), y: lerp(-216, -434 - 5 * pat, tw), hand: 'hold', r: lerp(-170, 10, tw), held: G(4, lerp(6, -20, tw), drape(k, 6 * sin(t, 1.5)), lerp(.8, 1, tw), lerp(150, 0, tw)), over: M(0, 0, palm(k, 'hold', SKIN), 1, 1, lerp(-170, 10, tw))} : rest(-1),
    R: down < 1 ? {...fore(1, lerp(116, 103, down), lerp(-262, -284, down), lerp(lerp(4, 32, fly), 172, down), lerp(104, 84, down)), hand: down < .6 ? 'open' : 'fist', s: 1.05} : rest(1)});
  const sq = tW - .12, splash = t > sq && t < sq + .75 ? many(9, (i) => { const u = (t - sq) / .75, a = -160 + i * 17.5, v = 150 + 60 * (i % 3); return bead(k, sx + Math.cos(a * Math.PI / 180) * (150 + v * u), 1130 + Math.sin(a * Math.PI / 180) * v * u * 1.5 + 330 * u * u, .5 + .16 * (i % 2), 1 - cl((u - .75) / .25)); }) : '';
  // العبوة ترتفع بمقاسها الكامل من فتحة في الأرض كمصعد مسرح، بعد أن يقفز الضابط عن مكانها
  const px = 540, ph = 560, rise = io(t, tM - .48, .46), py = 1397 + (ph + 24) * (1 - rise), hole = io(t, tM - .62, .16) * (1 - io(t, tM + .02, .3));
  return splash + sun + G(mx, 1400, meter(c, t, {k: cl(lvl), mood: gulp ? 'gulp' : fly > .1 && t < tR ? 'open' : lvl < .3 ? 'nervous' : 'ok', look: t < tR ? -1 : t > tM - .5 ? -1 : wet > .1 ? -.8 : 0, tilt: 3 * jolt(t, tR + .12, 3, 4), sq: 1 + .07 * hop(t, tR + .1, .3) + .04 * hop(t, tM + .06, .3)}))
    + G(sx, 1400 - lift, hoop(-254, false)) + she
    + (fly < 1 ? G(q.x, q.y, M(0, 0, D(DROP, k, `stroke="${k}" stroke-width="14" stroke-linejoin="round"`) + D(DROP, GOLD) + D('M0 -26C13 -8 18 2 18 11A18 18 0 0 1 -18 11C-18 2 -13 -8 0 -26Z', WH), 1.15 * Math.max(.25, Math.abs(Math.cos(fly * 6.28))), 1.15)) : '')
    + (hole > .02 ? O(px, 1399, 118 * hole, 12 * hole, k) : '') + (rise > .01 ? cut(`M${px - 150} 700H${px + 150}V1400H${px - 150}Z`, back(c, px, py, ph) + c.pic(PACK, px, py, ph)) : c.pic(PACK, px, 1397, ph, {op: 0})); };

/* ─── ٦ · الشمس أخذت مخالفة ─── الموقف موقفها: العبوة في الظلّ، والعدّاد مليان، والشمس برّا الخطّ على شنطتها ومخالفتها بيدها. */
/** شمسية بحر: المنشأ أسفل وسط قماشها، وw عرضه وk انفتاحه. */
const parasol = (c: Ctx, w: number, h: number, k: number) => { const q = c.p.ink, n = 6, x = (i: number) => (-w / 2 + w / n * i) * lerp(.16, 1, k), y = (i: number) => lerp(150, 0, k) - 22 * Math.sin(Math.PI * i / n) * -k, gore = (i: number) => { const [a, z] = [x(i), x(i + 1)]; return `M0 ${-h}Q${f1(a * .82)} ${f1(-h * .86)} ${f1(a)} ${f1(y(i))}Q${f1((a + z) / 2)} ${f1(Math.max(y(i), y(i + 1)) + 26)} ${f1(z)} ${f1(y(i + 1))}Q${f1(z * .82)} ${f1(-h * .86)} 0 ${-h}Z`; };
  return C(0, -h - 8, 17, q) + ink(q, Array.from({length: n}, (_, i) => [gore(i), i % 2 ? WH : c.p.pop] as [string, string]), 14) + C(0, -h - 8, 10, GOLD); };
/** الشنطة نفسها راقدة على جنبها: مقعد. مقبضها على وجهها، والأحزمة عند طرفيها. المنشأ منتصف أسفلها. */
const flatcase = (c: Ctx, w: number, h: number) => { const k = c.p.ink; return R(-w / 2 - 7, -h - 7, w + 14, h + 12, 30, k) + R(-w / 2, -h, w, h - 2, 24, c.p.soft) + D(`M${-w / 2} -34H${w / 2}V-26Q${w / 2} -2 ${w / 2 - 24} -2H${-w / 2 + 24}Q${-w / 2} -2 ${-w / 2} -26Z`, k, 'opacity=".14"') + P(`M${-w / 2 + 4} ${-h * .5}H${w / 2 - 4}`, k, 5, 'opacity=".45"')
  + two((s) => R(s * w * .36 - 13, -h, 26, h - 2, 0, TANG) + R(s * w * .36 - 17, -h * .5 - 14, 34, 28, 6, k) + R(s * w * .36 - 10, -h * .5 - 7, 20, 14, 3, GOLD)) + M(w * .22, -h * .74, C(0, 0, 21, WH) + D(HEARTY, RED, 'transform="scale(.62)"'), 1, 1, 10); };
/** ورقة المخالفة نفسها، صارت بيد الشمس. */
const ticket = (k: string) => ink(k, [['M-84 -96H84V92L63 78L42 92L21 78L0 92L-21 78L-42 92L-63 78L-84 92Z', WH]], 14) + R(-84, -96, 168, 62, 0, RED) + T(0, -50, 'مخالفة', 46, WH) + P('M-60 -8H60M-60 20H60M-60 48H14', ASH, 9) + C(44, 46, 15, GOLD) + many(8, (i) => M(44, 46, P('M0 -21V-26', GOLD, 6), 1, 1, i * 45));
const parasolposter: Sc = (c) => { const {t, p} = c, k = p.ink, tM = c.at('موقف', .66), tQ = c.at('أكوا', 1.7), tF = c.at('فلويد', 2.02), tP = c.at('تطبيق', 2.94), F0 = 1264;
  const open = lerp(.35, 1, b(t, tM - .2, .5)), full = lerp(.5, .98, b(t, tM, .5)), got = b(t, tQ - .05, .36), sad = e(t, tQ + .12, .25), jump = cl((t - tF - .3) / .46), wink = t > tP && t < tP + .5, sway = 1.2 * sin(t, .35);
  const slab = ink(k, [['M124 1226H742L786 1282H80Z', k], ['M80 1280H786V1291Q786 1298 779 1298H87Q80 1298 80 1291Z', p.deep]], 13) + D('M124 1226H742L786 1282H80Z', LEAD, 'opacity=".55"') + D('M138 1231H728L732 1240H158L136 1277H112ZM708 1231H728L764 1277H740Z', WH);
  const pole = cord(k, 'M345 1262L356 640', 17, WOOD, 13) + P('M341 1250L351 720', TAPE, 4, 'opacity=".8"'), z = .82, X = 200;
  const she = lady(c, {x: X, y: 1266, s: z, lip: wink ? 'grin' : 'smile', eye: wink ? 'wink' : 'open', look: t < tQ ? .9 : wink ? 0 : 1, bl: blink(t, 1.2), brow: .2, tilt: 2 + 1.5 * sin(t, .5),
    L: {e: [-134, -240], x: -110, y: -258 + 3 * sin(t, .6), hand: 'none', held: coffee(k, -3)}, R: {x: 160, y: -392, q: 56, hand: 'hold', r: 74}});
  const sx = 922, sy = 1040 + 3 * sin(t, .5) + 5 * sad, v = .76, bare = jump > 0, tap = 7 * Math.max(0, sin(t, 1.3)) * sad;
  const sun = M(sx + 10, 1284, flatcase(c, 236, 126)) + leg(c, sx - 24, 1146, sx - 32, 1268, 10, -1, 0, .74) + leg(c, sx + 24, 1146, sx + 26, 1268 - tap, -10, 1, 0, .74)
    + M(sx, sy, sunny(c, {mood: bare && jump < 1 ? 'oh' : sad > .5 ? 'pout' : 'smirk', slip: .8 * sad, look: sad > .5 ? -.4 : -1, up: bare && jump < 1 ? -.7 : sad * .9, cap: bare ? 0 : 1, capr: -8 - 12 * sad, turn: 3 * sin(t, .4)}), v, v, 7 * sad + 2 * sin(t, .5))
    + glove(c, sx + 104, sy + 36, {x: lerp(sx + 132, sx + 84, sad), y: lerp(sy + 128, sy + 92, sad), q: lerp(-22, -50, sad), hand: 'fist', r: lerp(150, -34, sad), s: .92})
    + glove(c, sx - 104, sy + 36, {x: lerp(sx - 128, sx - 178, got), y: lerp(sy + 128, 1186, got), q: lerp(26, -34, got), hand: 'hold', r: lerp(200, 78, got), s: .92, held: got > .02 ? M(74, 0, ticket(k), .88 * got, .88 * got, -5 + 2 * sin(t, .7)) : ''});
  // القبّعة تترك الشمس وتستقرّ على العدّاد: صار هو الضابط
  const mx = 668, flown = on(`M${sx + 11} 880C${sx - 30} 660 ${mx + 60} 610 ${mx} 800`, jump * jump * (3 - 2 * jump)), sit = hop(t, tF + .76, .28);
  return slab + pole + M(356, 640, parasol(c, 590, 78, open), 1, 1, 3 + sway) + M(mx, F0, meter(c, t, {k: full + .01 * sin(t, 2), mood: 'ok', look: t > tQ && t < tP ? 1 : 0, plate: 'موقفك', sq: 1 + .06 * hop(t, tM, .34) - .05 * sit}), .68, .68) + she
    + sun + (bare ? M(flown.x, flown.y + 14 * sit, capOf(c), lerp(.684, .6, jump), lerp(.684, .6, jump) - .05 * sit, lerp(-13, -5, jump) - 360 * jump * (jump < 1 ? 1 : 0)) : '') + shade(472, F0, 210, '#000000', .4) + c.pic(PACK, 472, F0, 560); };

export const PARKINGSUN: Record<string, Sc> = {
  sunsuitcase, meterface, valetpack, gatewait, selfieghost, coinrefill, parasolposter,
};
