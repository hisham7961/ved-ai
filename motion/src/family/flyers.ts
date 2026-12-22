/* مشاهد «أيّ إعلان اشتغل معك؟» للنوميا كيو آر: ورقة وكيس ولوحة، مشتبه فيهم أول، ثم عدّائين، والورقة آخرها تتكلّم.
   كل كود هنا زينة على شبكة ١٥×١٥: ليس كوداً صالحاً ولا يُمسح. والعدّادات حزم خطوط، لا رقم يُقرأ كإحصاء. */
import {T, R, C, D, P, PD, G, b, e, io, cl, lerp, sin, on, width, type Ctx} from './kit';
import {RED, GREEN, GOLD, WOOD, BARK, SKIN} from './goods';
import {spark} from './gear';
import {WH, HAIR, TAN, NECK, ASH, STEEL, LEAD, KRAFT, TAPE, rnd, boss, sleeves, type Look} from './folk';
type K = Ctx & {m: boolean};
type Sc = (c: Ctx) => string;
type XY = [number, number];
/** يُرسم المشهد باتجاه العربية مرة واحدة، والإنجليزي مرآته. */
const both = (f: (k: K) => string): Sc => (c) => { const s = f({...c, en: false, m: c.en}); return c.en ? `<g transform="translate(1080 0) scale(-1 1)">${s}</g>` : s; };
/** ما يُقرأ لا ينعكس في المرآة. */
const un = (k: K, x: number, y: number, s: string, z = 1, r = 0, op = 1) => z <= 0 || op <= 0 ? '' : `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k.m ? -z : z} ${z})" opacity="${op}">${s}</g>`;
const E = (x: number, y: number, rx: number, ry: number, f: string, z = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${Math.max(0, ry)}" fill="${f}" ${z}/>`;
const BLUE = '#1D4ED8', SKY = '#2AA8E0', FOG = '#DADEE8', SLATE = '#48556F';
const TONE = [SKY, RED, GREEN], PRINT = [BLUE, RED, GREEN];

/* ─── الكود ─── */
const memo = new Map<string, string>();
/** كود زينة: ثلاث زوايا وحشوة عشوائية ثابتة لكل بذرة. المرساة مركزه. */
const code = (seed: number, s: number, col: string) => { const u = s / 15, h = s / 2, key = seed + '|' + s; let d = memo.get(key);
  if (!d) { d = ''; for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) { if ((x < 6 && y < 6) || (x > 8 && y < 6) || (x < 6 && y > 8) || (x > 9 && y > 9 && x < 14 && y < 14)) continue; if (rnd(seed * 61 + y * 15 + x) > .47) d += `M${(x * u - h).toFixed(1)} ${(y * u - h).toFixed(1)}h${(u + .4).toFixed(1)}v${(u + .4).toFixed(1)}h-${(u + .4).toFixed(1)}z`; } memo.set(key, d); }
  const eye = (x: number, y: number) => R(x * u - h, y * u - h, 5 * u, 5 * u, u, col) + R((x + 1) * u - h, (y + 1) * u - h, 3 * u, 3 * u, u * .5, WH) + R((x + 1.6) * u - h, (y + 1.6) * u - h, 1.8 * u, 1.8 * u, u * .35, col);
  return D(d, col) + eye(0, 0) + eye(10, 0) + eye(0, 10) + R(10 * u - h, 10 * u - h, 3 * u, 3 * u, 0, col) + R(11 * u - h, 11 * u - h, u, u, 0, WH); };

/* ─── الأبطال الثلاثة: ٠ ورقة، ١ كيس، ٢ لوحة رول ─── */
type Mood = 'smile' | 'grin' | 'sly' | 'worry' | 'sleep' | 'joy' | 'go' | 'oh';
/** الوجه: المرساة بين العينين. */
const mug = (k: K, m: Mood, lx = 0, ly = 0, ph = 0, mask = 0) => { const I = k.p.ink, bl = (k.t + ph * .83 + .7) % 3.1 < .13 ? .1 : 1;
  const eyes = m === 'joy' ? P('M-66 6 q22 -30 44 0 M22 6 q22 -30 44 0', mask > .3 ? WH : I, 10) : m === 'sleep' ? P('M-66 -2 q22 20 44 0 M22 -2 q22 20 44 0', I, 10) : bl < 1 ? P('M-68 0 q24 13 48 0 M20 0 q24 13 48 0', mask > .3 ? WH : I, 9) : [-44, 44].map((x) => G(x, 0, E(0, 0, 30, 32, WH) + C(lx * 13, ly * 14, 15, I) + C(lx * 13 - 5, ly * 14 - 6, 5, WH))).join('');
  const brow = mask > .3 ? '' : {smile: 'M-66 -48 q20 -14 40 -4 M26 -52 q20 -10 40 4', grin: 'M-68 -52 q22 -16 42 -4 M26 -56 q20 -12 42 4', sly: 'M-68 -52 q20 -18 42 -8 M24 -46 q20 -8 42 0', worry: 'M-70 -40 L-32 -56 M32 -56 L70 -40', sleep: '', joy: 'M-68 -40 q22 -12 44 -4 M24 -44 q22 -8 44 4', go: 'M-68 -56 L-26 -38 M26 -38 L68 -56', oh: 'M-66 -58 q20 -14 40 -4 M26 -62 q20 -10 40 4'}[m];
  const mouth = {smile: P('M-26 50 q26 24 52 0', I, 10), grin: D('M-34 44 H34 C32 84 -32 84 -34 44Z', I) + D('M-20 69 Q0 58 20 69 Q12 77 0 77 T-20 69Z', RED), sly: C(22, 56, 12, I) + C(22, 56, 5, WH, 'opacity=".5"'), worry: P('M-28 58 q9.3 -15 18.6 0 t18.6 0 t18.6 0', I, 9), sleep: E(0, 52, 9, 8, I), joy: D('M-36 40 H36 C34 82 -34 82 -36 40Z', I) + D('M-21 67 Q0 54 21 67 Q13 75 0 75 T-21 67Z', RED), go: R(-32, 44, 64, 24, 11, I) + R(-26, 50, 52, 12, 5, WH), oh: E(0, 60, 14, 18, I)}[m];
  const veil = mask > 0 ? G(0, 2, D('M-104 -32 C-76 -62 -26 -52 0 -36 C26 -52 76 -62 104 -32 C100 18 72 46 40 42 C18 40 10 24 0 20 C-10 24 -18 40 -40 42 C-72 46 -100 18 -104 -32Z', I), Math.min(1.08, mask)) : '';
  return veil + eyes + (brow ? P(brow, I, 9) : '') + (mask > .3 ? '' : [-1, 1].map((s) => E(s * 78, 36, 17, 11, WH, 'opacity=".3"')).join('')) + mouth; };
/** قبعة لكل مكان: فنجان المقهى، وكاب الكيس، وخيمة المعرض. المرساة على حافة الرأس. */
const HATS = [
  (k: K) => [0, 1].map((i) => P(`M${-14 + i * 30} -112 q${-13 - 3 * sin(k.t, .5, i)} -15 0 -30 t0 -28`, k.bg === k.p.light ? LEAD : WH, 9)).join('') + P('M54 -74 C96 -80 96 -20 50 -26', BLUE, 14) + D('M-62 -92 H62 L52 -14 Q50 4 32 4 H-32 Q-50 4 -52 -14Z', BLUE) + R(-70, -102, 140, 18, 9, WH) + D('M-57 -58 H57 L53 -26 H-53Z', WH) + E(0, -42, 15, 10, KRAFT, 'transform="rotate(-24 0 -42)"') + P('M-9 -37 Q0 -46 9 -47', WH, 3),
  (k: K) => D('M-64 2 C-78 -92 78 -92 64 2Z', WH, `stroke="${k.p.ink}" stroke-width="8" stroke-linejoin="round"`) + D('M-28 0 C-36 -72 36 -72 28 0Z', RED) + C(0, -74, 10, k.p.ink) + D('M66 -6 Q0 -30 -66 -8 Q-112 -2 -118 14 Q-60 2 -20 6 T66 6Z', RED, `stroke="${k.p.ink}" stroke-width="8" stroke-linejoin="round"`),
  (k: K) => P('M0 -128 V-176', k.p.ink, 7) + D(`M3 -176 L${52 + 5 * sin(k.t, 1.2)} -160 L3 -144Z`, RED) + D('M0 -136 L78 0 H-78Z', GREEN) + D('M0 -136 L26 0 H-26Z', WH) + [0, 1, 2, 3, 4].map((i) => D(`M${-78 + i * 31.2} -2 h31.2 v6 a15.6 13 0 0 1 -31.2 0Z`, i % 2 ? WH : GREEN)).join(''),
];
type Who = {look?: XY; mood?: Mood; L?: XY; R?: XY; run?: number; ph?: number; own?: number; hat?: number; mask?: number; leg?: number; col?: string; over?: string; arms?: boolean; roll?: number; tag?: number; ping?: number; legs?: boolean};
const SIZE: [number, number, number][] = [[240, 340, 62], [252, 322, 56], [214, 500, 50]];
/** ورقة أو كيس أو لوحة، بوجه ويدين ورجلين. المرساة على الأرض. L وR موضعا الكفّين. */
const who = (k: K, i: number, o: Who = {}) => { const {t, p} = k, I = p.ink, [w, h, l0] = SIZE[i], l = o.leg ?? l0, ph = o.ph ?? i, col = o.col || TONE[i], mine = (o.own ?? 0) > .5, fl = o.own === undefined ? 1 : Math.max(.06, Math.abs(Math.cos(cl(o.own) * Math.PI))), run = o.run || 0, hat = o.hat || 0;
  const legs = o.legs === false ? '' : [-1, 1].map((s) => { const q = t * 13 + ph + (s > 0 ? Math.PI : 0), a = run * Math.sin(q), up = run * 26 * Math.max(0, Math.cos(q)), x = s * w * .2, fx = x + a * 46; return P(`M${x} ${-l - 8} Q${(x + fx) / 2 - run * 16} ${-l * .5 - up * .4} ${fx} ${-12 - up}`, I, 15) + G(fx, -up, D('M-32 0 V-6 Q-30 -20 -12 -21 H8 Q13 -21 13 -14 V0Z', I), 1, a * -22); }).join('');
  const sy = -l - h * [.47, .46, .52][i], arm = (s: number, q?: XY) => { const x0 = s > 0 && i === 1 ? w / 2 + 34 : s * (w / 2 - 6), [hx, hy] = q || [x0 + s * 32, sy + 96 + 3 * sin(t, .5, ph)], mx = (x0 + hx) / 2 + s * 26, my = (sy + hy) / 2 + (hy > sy ? 14 : 34); return P(`M${x0} ${sy} Q${mx} ${my} ${hx} ${hy}`, I, 14) + C(hx, hy, 18, WH, `stroke="${I}" stroke-width="7"`); };
  const tag = o.tag ?? 1, ping = o.ping || 0, panel = (y: number, z: number, r = 0) => tag <= 0 ? '' : G(0, y, (ping > 0 ? R(-z / 2 - 22, -z / 2 - 22, z + 44, z + 44, 20, GOLD, `opacity="${cl(ping * 1.4).toFixed(2)}"`) : '') + R(-z / 2 - 13, -z / 2 - 13, z + 26, z + 26, 12, WH) + `<g transform="scale(${fl.toFixed(3)} 1)">` + code(mine ? i + 2 : 1, z, mine ? PRINT[i] : I) + '</g>', lerp(2, 1, e(tag, 0, 1)) + .12 * ping, r, cl(tag * 3));
  let body = '', fy = 0, hy = 0;
  if (i === 0) { const f = 5 * sin(t, .6, ph), sheet = `M-120 -340 H64 L120 -284 V-4 Q60 ${10 + f} 0 0 T-120 -2Z`; fy = -254; hy = -334;
    body = D(sheet, I, 'opacity=".16" transform="translate(9 11)"') + D(sheet, WH) + D('M-106 -326 H58 V-296 Q58 -278 76 -278 H106 V-162 H-106Z', col) + D('M64 -340 L120 -284 H78 Q64 -284 64 -298Z', ASH) + panel(-82, 118) + [-1, 1].map((s) => [0, 1, 2].map((j) => R(s * 92 - 13, -130 + j * 40, 26, 9, 4, ASH)).join('')).join(''); }
  else if (i === 1) { fy = -222; hy = -318;
    body = P('M-34 -340 C-34 -430 94 -430 94 -340', I, 11) + D('M-126 -322 L-90 -348 H166 L126 -322Z', col) + D('M-126 -322 L-90 -348 H166 L126 -322Z', I, 'opacity=".5"') + D('M125 -322 L166 -348 V-30 L125 0Z', col) + D('M125 -322 L166 -348 V-30 L125 0Z', I, 'opacity=".28"') + D('M-126 -322 H126 V-12 Q126 0 114 0 H-114 Q-126 0 -126 -12Z', col) + P('M-74 -300 C-74 -416 74 -416 74 -300', I, 11) + C(-74, -300, 9, I) + C(74, -300, 9, I) + panel(-76, 102, -5); }
  else { fy = -404; hy = -516;
    body = R(-5, -536, 10, 40, 4, I) + R(-107, -508, 214, 480, 0, col) + D('M-107 -96 L107 -150 V-28 H-107Z', WH, 'opacity=".22"') + R(-116, -520, 232, 24, 10, I) + panel(-226, 136); }
  const roll = o.roll ?? 1, face = G(0, fy, mug(k, o.mood || 'smile', ...(o.look || [0, 0]), ph, o.mask), [1, .96, 1][i]), base = R(-134, -36, 268, 36, 14, I) + R(-116, -26, 60, 8, 4, WH, 'opacity=".35"');
  if (i === 2) body = (roll < 1 ? `<defs><clipPath id="flroll"><rect x="-140" y="-600" width="280" height="572"/></clipPath></defs><g clip-path="url(#flroll)">${G(0, (1 - roll) * 474, body + face)}</g>` : body + face) + base; else body += face;
  return legs + (o.arms === false || roll < .6 ? '' : arm(-1, o.L) + arm(1, o.R)) + G(0, -l, body + (hat > 0 ? G(0, hy + (1 - roll) * 474 - 220 * (1 - Math.min(1, hat)), HATS[i](k), 1, [-6, -5, 4][i] + 14 * (1 - Math.min(1, hat)), cl(hat * 4)) : '') + (o.over || '')); };

/* ─── صاحب المقهى: هو نفسه في كل المشاهد، وقبعته تتبدّل مع الشغلة ─── */
const CAPS = {
  fedora: (k: K) => E(0, -78, 178, 30, k.p.ink) + D('M-108 -82 C-116 -190 -78 -222 -34 -206 Q0 -192 34 -206 C78 -222 116 -190 108 -82 Q0 -58 -108 -82Z', k.p.ink) + D('M-109 -112 Q0 -84 109 -112 L108 -80 Q0 -54 -108 -80Z', RED),
  straw: () => E(0, -74, 196, 36, GOLD) + E(0, -70, 196, 30, WOOD) + D('M-108 -84 C-108 -196 108 -196 108 -84 Q0 -58 -108 -84Z', GOLD) + D('M-108 -112 Q0 -84 108 -112 L108 -82 Q0 -56 -108 -82Z', GREEN),
  rail: (k: K) => D('M-112 -96 C-150 -150 -120 -196 0 -196 C120 -196 150 -150 112 -96Z', k.p.ink) + D('M-112 -112 Q0 -88 112 -112 V-70 Q0 -46 -112 -70Z', RED) + D('M-112 -72 Q0 -48 112 -72 Q92 -34 0 -30 Q-92 -34 -112 -72Z', k.p.ink) + C(0, -92, 21, GOLD) + C(0, -92, 9, k.p.ink),
};
type Man = {walk?: number; look?: Look; hands?: [XY, XY]; cap?: string; held?: string; front?: string};
const man = (k: K, {walk = 0, look = {}, hands = [[-128, -176], [128, -176]], cap = '', held = '', front = ''}: Man = {}) => boss(k, k.t, walk, look) + G(0, -walk * 8 * Math.abs(sin(k.t, 1.7)), G(0, -478, cap, .56) + sleeves(k, hands, 1) + held + sleeves(k, hands, 2) + front);
/** فقاعة كلام بذيل يشير إلى نقطة نسبية من مركزها. */
const say = (k: K, x: number, y: number, s: string, z: number, bg: string, fg: string, tail: XY, g: number) => { const w = width(s, z) / 2 + z * .62, h = z * .98, tx = tail[0] * (k.m ? -1 : 1), r = cl(tx, -w + 74, w - 74), d = `M${r - 34} ${h} L${tx} ${tail[1]} L${r + 34} ${h}`;
  return un(k, x, y, R(-w, -h, w * 2, h * 2, 34, bg, `stroke="${k.p.ink}" stroke-width="11"`) + D(d + 'Z', bg) + P(d, k.p.ink, 11) + D(`M${r - 28} ${h - 6} H${r + 28} L${lerp(r + 26, tx, .14)} ${h + 9} H${lerp(r - 26, tx, .14)}Z`, bg) + T(0, z * .34, s, z, fg), g); };
/** سكّة قطار على مسار: عوارض تحت وقضيبين فوق. */
const rail = (d: string, bar: string, tie: string, n = 60) => { const key = d + bar + tie; let v = memo.get(key); if (v) return v; const q = Array.from({length: n + 1}, (_, i) => on(d, i / n)), off = (s: number) => q.map((h, i) => { const a = h.a * Math.PI / 180; return `${i ? 'L' : 'M'}${(h.x - Math.sin(a) * s).toFixed(1)} ${(h.y + Math.cos(a) * s).toFixed(1)}`; }).join('');
  v = q.filter((_, i) => i % 3 === 1).map((h) => G(h.x, h.y, R(-7, -31, 14, 62, 4, tie), 1, h.a)).join('') + P(off(17), bar, 10) + P(off(-17), bar, 10); memo.set(key, v); return v; };
/** زبون بقميص أزرق وبلا لحية. المرساة على الأرض وطوله نحو ٥١٠. */
type Guest = {shirt?: string; walk?: number; hands?: [XY, XY]; look?: XY; grin?: boolean; held?: string; front?: string};
const guest = (k: K, {shirt = BLUE, walk = 0, hands = [[-104, -176], [104, -176]], look = [0, 0], grin = true, held = '', front = ''}: Guest = {}) => { const {t} = k, I = k.p.ink, shut = (t + 1.7) % 2.9 < .12 ? .12 : 1, by = -walk * 8 * Math.abs(sin(t, 1.7));
  const arm = (s: number, [x, y]: XY) => P(`M${s * 70} -318 Q${s * 118 + (x - s * 104) * .3} ${(y - 318) / 2 + 36} ${x} ${y}`, shirt, 40), fist = ([x, y]: XY) => C(x, y, 24, SKIN);
  return [-1, 1].map((s) => G(s * 30, -186, P('M0 0 V154', SLATE, 50) + D('M28 156 H-8 q-26 4 -26 30 H28Z', WH, `stroke="${I}" stroke-width="6"`), 1, s * walk * 18 * sin(t, 1.7))).join('') + G(0, by, D('M-86 -160 V-296 C-86 -356 -46 -368 0 -368 C46 -368 86 -356 86 -296 V-160Z', shirt) + P('M-30 -368 Q0 -334 30 -368', WH, 9) + R(-18, -384, 36, 34, 12, NECK)
    + G(0, -432, [-1, 1].map((s) => C(s * 55, 6, 12, SKIN)).join('') + D('M-54 -30 C-54 -84 54 -84 54 -30 V14 C54 52 30 70 0 70 C-30 70 -54 52 -54 14Z', SKIN) + D('M-60 -10 C-74 -70 -42 -98 6 -94 C50 -98 74 -62 60 -10 C55 -26 51 -34 44 -46 C16 -34 -20 -38 -38 -50 C-48 -40 -55 -28 -60 -10Z', HAIR) + [-1, 1].map((s) => `<g transform="translate(${s * 22 + look[0] * 6} ${-2 + look[1] * 5}) scale(1 ${shut})">${C(0, 0, 7.5, HAIR)}</g>` + P(`M${s * 12} -24 q${s * 10} -9 ${s * 22} -2`, HAIR, 6)).join('') + P('M-1 6 q-8 13 3 15', TAN, 5) + (grin ? D('M-22 32 H22 C20 58 -20 58 -22 32Z', I) + D('M-13 48 Q0 40 13 48 Q8 53 0 53 T-13 48Z', RED) : P('M-16 38 q16 15 32 0', HAIR, 6)))
    + hands.map((h, i) => arm(i ? 1 : -1, h)).join('') + held + hands.map(fist).join('') + front); };
/** قناع يطير عن وجه صاحبه. */
const veil = (k: K) => D('M-104 -32 C-76 -62 -26 -52 0 -36 C26 -52 76 -62 104 -32 C100 18 72 46 40 42 C18 40 10 24 0 20 C-10 24 -18 40 -40 42 C-72 46 -100 18 -104 -32Z M-44 -28 a24 25 0 1 0 .1 0Z M44 -28 a24 25 0 1 0 .1 0Z', k.p.ink, 'fill-rule="evenodd"');
/** ظلّ على الأرض. */
const shade = (k: K, x: number, y: number, rx: number) => E(x, y, rx, 13, k.p.ink, 'opacity=".16"');
/** قفزة واحدة: صفر، ذروة، صفر. */
const hop = (t: number, a: number, d = .4) => { const q = (t - a) / d; return q > 0 && q < 1 ? Math.sin(q * Math.PI) : 0; };
/** عدسة: المرساة مركزها، وفيها ما يُكبَّر. */
const lens = (r: number, inner: string, k: K) => R(-10, r + 4, 20, 96, 8, k.p.ink) + C(0, 0, r, WH) + inner + C(0, 0, r + 4, 'none', `stroke="${k.p.ink}" stroke-width="15"`) + P(`M${-r * .68} ${-r * .3} A${r * .74} ${r * .74} 0 0 1 ${-r * .2} ${-r * .71}`, WH, 9);
export const FLYERS: Record<string, Sc> = {
  /* طابور المشتبه فيهم: علامة السؤال تنطّ من راس لراس، والمحقق صاحب المقهى */
  lineup: both((k) => { const {t, d, p, S} = k, I = p.ink, w = k.at('عندك|put', d * .47), n = k.at('ثلاثة|three', d * .58), z = Math.min(k.at('أماكن|places', d * .8) - .3, d - .95), F = 1392, X = [922, 652, 394], TOP = [950, 872, 776], TIP = [998, 918, 824], sc = .95;
    let o = [0, 1, 2, 3, 4, 5, 6].map((i) => R(-80, 760 + i * 92, 1240, i % 2 ? 6 : 12, 0, I, 'opacity=".13"')).join('') + [0, 1, 2, 3, 4, 5, 6].map((i) => R(1040, 760 + i * 92 - 1, i % 2 ? 40 : 100, i % 2 ? 8 : 14, 0, I)).join('');
    const sw = 2.4 * sin(t, .32), lx = 800, ly = 624;
    o += D(`M${lx - 92} ${ly + 118} L${lx - 600 - sw * 13} ${F} H${lx + 330 - sw * 13} L${lx + 92} ${ly + 118}Z`, WH, 'opacity=".38"') + R(lx - 60, ly - 12, 120, 16, 8, I) + G(lx, ly, P('M0 0 V40', I, 9) + D('M-28 34 H28 L40 58 C84 66 98 86 100 108 H-100 C-98 86 -84 66 -40 58Z', I) + E(0, 108, 52, 15, GOLD) + E(0, 107, 40, 9, WH), 1, sw) + R(-80, F, 1240, 14, 0, I);
    // من تحت العلامة ينكشف، والباقي يصفّر ببراءة
    const seg = t < w - .1 ? Math.min(2, Math.floor((t + .02) / ((w - .1) / 3))) : 3, s0 = seg * (w - .1) / 3, q = seg === 0 ? 1 : io(t, s0 - .16, .32), at = (i: number): XY => [X[i] - 4, TOP[i]], A = at(Math.max(0, Math.min(2, seg) - 1)), B = at(Math.min(2, seg)), mx = lerp(A[0], B[0], q), my = lerp(A[1], B[1], q) - 60 * Math.sin(q * Math.PI);
    [0, 1, 2].forEach((i) => { const hot = seg === i && q > .5, up = 34 * hop(t, n - .08 + i * .15, .34) + (hot ? 10 * Math.abs(sin(t, 2.2)) : 0), pn = b(t, z + i * .13, .4), back = (s: number): XY => [s * (SIZE[i][0] / 2 + 4) + (s > 0 && i === 1 ? 26 : 0), -SIZE[i][2] - SIZE[i][1] * .22];
      o += shade(k, X[i] + 6, F - 1, 124 - up * .5) + G(X[i], F - 2 - up, who(k, i, {mood: hot ? 'oh' : pn > 0 ? 'worry' : 'sly', look: hot ? [0, -.9] : pn > 0 ? [-.3, -.9] : [seg < 3 ? Math.sign(mx - X[i]) * .8 : [-.9, .9, .9][i], -.3], L: hot ? [-SIZE[i][0] / 2 - 44, -SIZE[i][1] - SIZE[i][2] + 40] : back(-1), R: hot ? [SIZE[i][0] / 2 + 44 + (i === 1 ? 26 : 0), -SIZE[i][1] - SIZE[i][2] + 40] : back(1)}), sc);
      if (pn > 0) o += un(k, X[i] + [0, 10, 0][i], TIP[i] + 4 * sin(t, .6, i), D('M0 0 C-34 -42 -56 -64 -56 -98 A56 56 0 1 1 56 -98 C56 -64 34 -42 0 0Z', TONE[i], `stroke="${WH}" stroke-width="8"`) + C(0, -98, 39, WH) + T(0, -74, S('؟', '?'), 66, I), pn * .84); });
    if (t < z + .1) o += un(k, mx, my, T(0, 0, S('؟', '?'), 230, I), (1 + .05 * sin(t, 1.6)) * (1 - cl((t - z) / .1)), 5 * sin(t, .8));
    // العدسة تكبّر عينه وهي تلاحقهم
    const ex = seg < 3 ? lerp(.2, 1, (mx - 394) / 520) : .6 + .4 * sin(t, .45), ey = -.35;
    const lx1 = 46, ly1 = -482, lin = C(0, 0, 60, SKIN) + E(0, 2, 44, 46, WH) + C(ex * 15, 2 + ey * 14, 25, I) + C(ex * 15 - 9, ey * 14 - 8, 8, WH) + P('M-40 -46 q38 -24 80 -4', HAIR, 13);
    return o + shade(k, 142, F - 1, 130) + G(142, F, man(k, {look: {x: .9, y: -.2, mouth: 'worry', brow: .6}, cap: CAPS.fedora(k), hands: [[-122, -196], [96, -330]], held: G(lx1, ly1, lens(60, lin, k), 1, -16)}), 1.1); }),
  /* ورقة على باب، وملصق على كيس، ولوحة في خيمة. والكود واحد، فالقناع واحد */
  triplets: both((k) => { const {t, d, p} = k, I = p.ink, F = 1392, a1 = k.at('ملصق|sticker', d * .32), a2 = k.at('لوحة|sign', d * .56), m = k.at('والكود|All', d * .78), q = Math.min(k.at('واحد|one', d * .88), d - .85), Y = 1130, mk = (j: number) => b(t, m - .06 + j * .1, .35), pg = (j: number) => Math.max(0, hop(t, m + j * .1, .5), t > q - .05 ? .5 + .3 * sin(t, 1.3) : 0);
    // حبل أعلام من الخيمة إلى الباب
    const rope = 'M196 640 Q480 770 730 700';
    let o = P(rope, I, 6) + Array.from({length: 9}, (_, i) => { const h = on(rope, .07 + i * .107); return G(h.x, h.y, D('M-25 0 H25 L0 48Z', [RED, GREEN, SKY, GOLD][i % 4]), 1, h.a + 7 * sin(t, .5, i)); }).join('') + R(-80, F, 1240, 14, 0, I);
    // ذراع زبون من ورا الباب تحمل الكيس
    const sg2 = 2.6 * sin(t, .42) + 5 * Math.exp(-Math.max(0, t - a1) * 4) * (t > a1 ? Math.sin((t - a1) * 18) : 0), HX = 566, HY = 806;
    o += P(`M800 908 Q690 902 ${HX + 26} ${HY - 4}`, BLUE, 74) + G(HX + 46, HY + 14, R(-15, -44, 30, 88, 8, WH), 1, 34);
    // باب المقهى
    o += R(726, 742, 308, F - 742, 14, I) + R(752, 768, 256, 596, 10, FOG) + D('M752 1010 L1008 800 V890 L752 1100Z M752 1140 L1008 930 V956 L752 1166Z', WH, 'opacity=".7"') + R(752, 1300, 256, 64, 0, I, 'opacity=".12"') + R(764, 1214, 12, 78, 6, I) + R(700, 690, 360, 26, 10, I) + Array.from({length: 7}, (_, i) => D(`M${706 + i * 49.8} 712 h50.2 v56 a25 20 0 0 1 -50.2 0Z`, i % 2 ? WH : RED)).join('');
    o += G(880, 640, C(0, 0, 54, I) + C(0, 0, 45, WH) + G(-4, 26, HATS[0](k), .44), 1, 0);
    // خيمة المعرض
    const roof = (x: number, w: number) => Array.from({length: 6}, (_, i) => D(`M${x} 606 L${x - w + i * w / 3} 786 h${w / 3 + .6}Z`, i % 2 ? WH : GREEN) + D(`M${x - w + i * w / 3} 784 h${w / 3 + .6} v14 a${w / 6} 22 0 0 1 ${-w / 3 - .6} 0Z`, i % 2 ? WH : GREEN)).join('');
    o += P(`M34 790 V${F} M358 790 V${F}`, I, 13) + roof(196, 180) + P('M196 610 V570', I, 8) + D(`M200 570 L${246 + 4 * sin(t, 1.1)} 585 L200 600Z`, RED);
    // الورقة ملزوقة على الباب، ورجليها بالهوا
    const tape = (x: number, r: number) => G(x, -338, R(-38, -15, 76, 30, 3, TAPE, `stroke="${WH}" stroke-width="4"`), 1, r);
    o += G(880, Y + 144, who(k, 0, {mood: t > q ? 'worry' : t > m ? 'oh' : t < a1 ? 'grin' : 'smile', look: t > m ? [-.9, 0] : t > a1 ? [-.9, .1] : [-.2, .2], mask: mk(0), ping: pg(0), L: [-150, -150 + 8 * sin(t, .7)], R: [150, -150 - 8 * sin(t, .7)], over: tape(-104, -38) + tape(104, 38)}), 1, 1.6 * sin(t, .5));
    // كيس بيد زبون، والملصق ينطبع عليه
    const tg = cl((t - a1 + .08) / .2);
    o += G(HX, HY, G(-30, Y + 134 - HY, who(k, 1, {mood: t > q ? 'worry' : t > m ? 'oh' : t > a1 && t < a1 + 1 ? 'oh' : t < a1 ? 'sly' : 'smile', look: t > m ? [.9, 0] : t > a1 && t < a1 + .8 ? [0, .9] : [.7, .1], mask: mk(1), ping: pg(1), tag: tg, L: [-158, -190], R: [196, -190]})) + G(0, 0, R(-40, -42, 84, 82, 36, SKIN) + P('M-22 -8 V30 M2 -12 V34 M26 -8 V30', TAN, 6), 1, -sg2 * .6), 1, sg2);
    // اللوحة تنسحب من قاعدتها
    const ro = io(t, a2 - .15, .75);
    o += shade(k, 196, F - 1, 130) + G(196, F, who(k, 2, {mood: t > q ? 'worry' : t > m ? 'oh' : t < a2 + 1 ? 'grin' : 'smile', look: t > m ? [.9, 0] : [.5, -.2], mask: mk(2), ping: pg(2), roll: ro, L: [-134, -196], R: [134, -196]}), .92);
    const eq = b(t, q - .05, .35), same = (x: number) => G(x, Y, C(0, 0, 50, I) + C(0, 0, 41, WH) + R(-23, -17, 46, 12, 5, I) + R(-23, 6, 46, 12, 5, I), eq * (1 + .04 * sin(t, 1.3)));
    return o + same(738) + same(354); }), 
  /* الزبون صار جوّا البيت، ووراه ثلاثة أبواب مفتوحة */
  whichdoor: both((k) => { const {t, d, p, S} = k, I = p.ink, F = 1392, B = 1236, X = [866, 540, 214], n = k.at('وما|can', d * .5), q = Math.min(k.at('أيّ|which', d * .72), d - 1.1), s1 = k.at('موقعك|site', d * .3), nm = S('موقعك', 'Your site'), nw = width(nm, 70) / 2, w = 72, y0 = 900;
    let o = D('M540 604 L1076 806 H4Z', RED) + D('M540 604 L1076 806 H1012 L540 630 L68 806 H4Z', I) + R(60, 806, 960, F - 806, 0, p.light) + D(`M60 ${B} H1020 V${F} H60Z`, FOG) + R(60, B - 7, 960, 14, 0, I);
    const arch = (x: number, g: number, c: string) => D(`M${x - w - g} ${B} V${y0} A${w + g} ${w + g} 0 0 1 ${x + w + g} ${y0} V${B}Z`, c);
    X.forEach((x, i) => { const v = b(t, q - .05 + i * .13, .4), pw = q - .05 + i * .13;
      o += D(`M${x - w} ${B + 7} H${x + w} L${x + w + 40} ${F} H${x - w - 40}Z`, WH, 'opacity=".8"') + arch(x, 13, I) + arch(x, 0, SKY)
        + D(`M${x - w} ${B - 92} Q${x} ${B - 138} ${x + w} ${B - 92} V${B} H${x - w}Z`, p.vivid) + D(`M${x - 8} ${B - 114} Q${x + 28} ${B - 70} ${x - 30} ${B} H${x + 42} Q${x + 58} ${B - 60} ${x + 8} ${B - 114}Z`, p.light);
      if (t < pw + .1) o += un(k, x, B - 112, i === 1 ? R(-66, -118, 132, 118, 8, RED) + P('M-34 -112 C-34 -168 34 -168 34 -112', I, 9) : HATS[i](k), .68 * (1 - cl((t - pw) / .1)));
      if (v > 0) o += un(k, x, 1030, T(0, 0, S('؟', '?'), 214, I), v * (1 + .05 * sin(t, 1.3, i)), 5 * sin(t, .7, i));
      // الباب الأوسط درفتين، والطرفين درفة لبرّا
      (i === 0 ? [1] : i === 1 ? [-1, 1] : [-1]).forEach((s) => { const sw = (i === 1 ? 42 : 58) + 12 * sin(t, .55, i * 1.9), x1 = x + s * w, x2 = x1 + s * sw; const lf = `M${x1} ${y0 - 26} L${x2} ${y0 - 50} V${B + 34} L${x1} ${B + 2}Z`; o += D(lf, PRINT[i]) + D(lf, I, `fill-opacity="${i === 1 ? .3 : 0}" stroke="${I}" stroke-width="9" stroke-linejoin="round"`) + C(x2 - s * 15, 1070, 7, WH); }); });
    o += un(k, 540, 738, R(-nw - 34, -58, nw * 2 + 68, 108, 20, I) + R(-nw - 24, -48, nw * 2 + 48, 88, 13, 'none', `stroke="${WH}" stroke-width="4" opacity=".6"`) + T(0, 20, nm, 70, WH), 1 + .08 * hop(t, s1, .45));
    const ln = t < n ? .7 : Math.sin((t - n) * 3.1) > 0 ? .9 : -.9, wv = io(t, n - .1, .5), up = e(t, n - .5, .5);
    o += shade(k, 372, F - 3, 112) + G(372, F - 3, man(k, {look: {x: ln, y: -.35, eyes: 'wide', mouth: t > n ? 'worry' : 'oh', brow: t > n ? .8 : .3}, hands: [[-122, -178], [lerp(122, 72 + 5 * sin(t, 2.2), up), lerp(-176, -562, up)]]}), .9);
    const ph = G(-60, -262, un(k, 0, 0, R(-40, -68, 80, 136, 16, I) + R(-31, -56, 62, 112, 8, WH) + R(-22, -44, 44, 34, 5, p.vivid) + R(-22, 0, 44, 9, 4, SLATE) + R(-22, 18, 30, 9, 4, SLATE), 1, -8));
    return o + shade(k, 706, F - 3, 106) + G(706, F - 3 - 16 * hop(t, .05, .4), guest(k, {look: [wv > .5 ? -.5 : .1, wv > .5 ? .8 : 0], hands: [[-52, -214], [lerp(116 + 16 * sin(t, 1.5), 4, wv), lerp(-452, -206, wv)]], held: ph}), .96); }),
  /* مكنة الأكواد: كل واحد يخلع القناع ويلبس قبعة مكانه وكوده */
  owncode: both((k) => { const {t, d, p, S} = k, I = p.ink, F = 1392, X = [892, 552, 206], Z = [1.03, 1.05, .77], nm = S('لنوميا كيو آر', 'Lynomia QR'), W = [k.at('تسوّي|make', d * .44), k.at('لكل|separate', d * .6), k.at('كود|each', d * .74)].map((v, i) => Math.min(v, d - 1.35 + i * .12) - .08), on1 = k.at('لنوميا|Lynomia', .4);
    const busy = W.reduce((a, w) => a + hop(t, w - .25, .5), 0), jx = busy * 4 * Math.sin(t * 60), nw = Math.min(520, width(nm, 82) + 90);
    let o = R(-80, F, 1240, 14, 0, I);
    // المكنة من فوق، وثلاث فتحات
    const gear = (x: number, y: number, r: number, s: number, c: string) => G(x, y, Array.from({length: 8}, (_, i) => G(0, 0, R(-r * .2, -r * 1.24, r * .4, r * .5, 4, c), 1, i * 45)).join('') + C(0, 0, r, c) + C(0, 0, r * .42, p.light), 1, s * t * 60 + s * busy * 30);
    const mach = gear(118, 640, 46, 1, SLATE) + gear(968, 636, 52, -1, SLATE) + R(44, 640, 992, 128, 30, I) + R(60, 654, 960, 12, 6, WH, 'opacity=".16"')
      + X.map((x, i) => { const g = hop(t, W[i] - .12, .42); return D(`M${x - 92 - 8 * g} 760 H${x + 92 + 8 * g} L${x + 66 + 12 * g} ${806 + 8 * g} H${x - 66 - 12 * g}Z`, SLATE) + R(x - 66 - 12 * g, 800 + 8 * g, 132 + 24 * g, 14, 5, PRINT[i]) + C(x, 783, 12, t > W[i] - .1 ? PRINT[i] : I) + C(x, 783, 12, 'none', `stroke="${WH}" stroke-width="4"`); }).join('')
      + un(k, 540, 668, R(-nw / 2, -56, nw, 112, 22, p.vivid, `stroke="${I}" stroke-width="10"`) + T(0, 29, nm, 82, I), 1 + .06 * hop(t, on1, .5));
    X.forEach((x, i) => { const w = W[i], q = cl((t - w) / .34), got = t > w + .26, hat = cl((t - w) / .3), own = cl((t - w - .2) / .34), fly = t - w - .24, dz = Z[i], sq = hop(t, w + .24, .26);
      // شعاع من الفتحة لين يلبس
      if (q > 0) o += D(`M${x - 58} 812 H${x + 58} L${x + 118 * dz} ${F - 6} H${x - 118 * dz}Z`, PRINT[i], `opacity="${(.2 * (1 - cl((t - w - .7) / .5)) + .07).toFixed(3)}"`);
      o += shade(k, x, F - 1, 122 * dz) + `<g transform="translate(${x} ${F - 1}) scale(${(dz * (1 + .05 * sq)).toFixed(4)} ${(dz * (1 - .07 * sq)).toFixed(4)})">` + who(k, i, {mood: got ? (t > w + 1.1 ? 'grin' : 'joy') : t > w - .3 ? 'oh' : 'worry', look: got ? [i === 1 ? 0 : i ? .4 : -.4, .1] : [0, -.95], mask: got ? 0 : 1, own, ping: got ? .5 * (1 - cl((t - w - .3) / .5)) : 0,
        L: got && t < w + 1.2 ? [-SIZE[i][0] / 2 - 46, -SIZE[i][1] - SIZE[i][2] + 60] : undefined, R: got && t < w + 1.2 ? [SIZE[i][0] / 2 + 46 + (i === 1 ? 30 : 0), -SIZE[i][1] - SIZE[i][2] + 60] : undefined}) + '</g>';
      const hy = [-334, -318, -516][i] - SIZE[i][2]; if (q > 0) o += G(x, lerp(800, F + hy * dz, 1 - (1 - hat) ** 2), HATS[i](k), dz * (1 + .08 * sq), [-6, -5, 4][i] + (1 - hat) * 24);
      // القناع يطير ويسقط على الأرض
      if (fly > 0) { const fx = x + Math.min([140, 172, 164][i], fly * 340), fy0 = F + [-316, -278, -454][i] * dz, fy = Math.min(F - 12, fy0 - 380 * fly + 2300 * fly * fly); o += G(fx, fy, veil(k), .72, fy >= F - 12 ? 6 : fly * 520); }
      o += spark(x, F - (SIZE[i][2] + [82, 76, 226][i]) * dz, cl((t - w - .3) / .5), PRINT[i], 96, 150, 12); });
    return o + `<g transform="translate(${jx.toFixed(1)} 8)">${mach}</g>`; }),
  /* بوابات مترو: كل واحد واقف على عدّاده، والطرق الثلاثة لنفس الصفحة */
  turnstiles: both((k) => { const {t, d, p} = k, I = p.ink, F = 1392, op = k.at('تفتح|open', d * .3), pg = k.at('الصفحة|page', d * .44), ev = k.at('كل|each', d * .66), ct = Math.min(k.at('عدّاد|counter', d * .82), d - .75), PX = [962, 602, 118], LX = [806, 428, 276], TX = [690, 530, 420], TY = 838;
    let o = R(-80, F, 1240, 14, 0, I);
    const lane = (i: number, u: number): XY => [lerp(LX[i], TX[i], u), lerp(F, TY, u)], wd = (u: number) => lerp(76, 34, u);
    LX.forEach((_, i) => { const [x0] = lane(i, 0), [x1] = lane(i, 1), k1 = e(t, op - .5 + i * .12, .7);
      o += D(`M${x0 - 76} ${F} L${x1 - 34} ${TY} H${x1 + 34} L${x0 + 76} ${F}Z`, p.light, `stroke="${I}" stroke-width="9" stroke-linejoin="round"`);
      for (let j = 0; j < 9; j++) { const u = .05 + .95 * (j + (t * .9) % 1) / 9, [x, y] = lane(i, u), q = wd(u); if (u < k1) o += P(`M${x - q * .5} ${y + q * .3} L${x} ${y - q * .1} L${x + q * .5} ${y + q * .3}`, PRINT[i], q * .24, `opacity="${cl(Math.min((1 - u) * 8, (u - .045) * 26)).toFixed(2)}"`); } });
    // زوّار يمشون لفوق على الطرق
    const back = (c: string, w: number) => [-1, 1].map((s) => G(s * 18, -78, P('M0 0 V66', SLATE, 26) + R(-15, 58, 30, 18, 8, I), 1, 0)).join('') + D('M-52 -70 V-150 C-52 -186 -28 -194 0 -194 C28 -194 52 -186 52 -150 V-70Z', c) + P(`M-52 -160 Q-70 -128 ${-62} ${-96 + w * 8} M52 -160 Q70 -128 62 ${-96 - w * 8}`, c, 20) + C(0, -224, 36, HAIR) + R(-13, -200, 26, 18, 6, NECK);
    const per = 2.6, vis: [number, string][] = [];
    LX.forEach((_, i) => { for (let j = 0; j < 2; j++) { const u = ((t / per + j / 2 + i * .17) % 1), [x, y] = lane(i, u * 1.02 - .02), z = lerp(.92, .3, u) * Math.min(1, u * 22); if (u < e(t, op - .7, .9) + .02 && z > .05) vis.push([y, G(x, y + 6 * Math.abs(sin(t, 2, i + j)) * -z, back([WH, SKY, '#2A3550', RED, SLATE, GOLD][(i * 2 + j + Math.floor(t / per + j / 2 + i * .17)) % 6], sin(t, 2, i + j)), z)]); } });
    o += vis.sort((a, z) => a[0] - z[0]).map((v) => v[1]).join('');
    // الصفحة نفسها، وتفرح مع كل زيارة
    const pop1 = .05 * hop(t, pg - .1, .45), pj = t > pg - .1;
    o += G(540, 722, R(-196, -112, 392, 236, 26, I) + R(-184, -100, 368, 212, 17, WH) + D('M-184 -56 V-83 q0 -17 17 -17 H167 q17 0 17 17 V-56Z', SKY) + [0, 1, 2].map((i) => C(-158 + i * 26, -78, 8, WH)).join('') + R(-60, -88, 190, 20, 10, WH, 'opacity=".55"') + G(0, 6, E(-44, 0, 20, 23, I) + E(44, 0, 20, 23, I) + C(-50, -8, 7, WH) + C(38, -8, 7, WH) + (pj ? D('M-34 36 H34 C32 72 -32 72 -34 36Z', I) + D('M-20 60 Q0 48 20 60 Q12 67 0 67 T-20 60Z', RED) : P('M-26 40 q26 22 52 0', I, 10)) + E(-84, 30, 18, 12, RED, 'opacity=".28"') + E(84, 30, 18, 12, RED, 'opacity=".28"'), .98), 1 + pop1);
    // البوابات: عمود فيه نافذة العدّاد، وذراع ثلاثية تلف، والبطل فوقه
    const tally = (n: number, a: number) => Array.from({length: n}, (_, j) => { const g = Math.floor(j / 5), m = j % 5, x = -58 + g * 62 + m * 13; return PD(m === 4 ? `M${-66 + g * 62} 20 L${-58 + g * 62 + 47} -18` : `M${x} -25 V25`, I, 8, e(t, a + j * .07, .14)); }).join('');
    PX.forEach((x, i) => { const s = i === 2 ? 1 : -1, ph = (t / per + i * .17) % .5 / .5, turn = -120 * io(ph, .02, .3), lit = t > ev - .1 + i * .1, z = [.74, .7, .66][i], up = 14 * hop(t, ev - .1 + i * .12, .4);
      o += G(x + s * 92, 1280, [0, 1, 2].map((j) => G(0, 0, R(0, -9, 94, 18, 9, I) + R(12, -4, 71, 8, 4, WH), 1, j * 120 + turn + (s > 0 ? 0 : 180))).join('') + C(0, 0, 20, I) + C(0, 0, 9, GOLD));
      o += R(x - 98, 1196, 196, F - 1196, 20, I) + R(x - 110, 1184, 220, 24, 10, SLATE) + R(x - 82, 1238, 164, 94, 12, lit ? WH : SLATE) + (lit ? un(k, x + 5, 1285, tally([8, 6, 7][i], ct - .5 + i * .06)) : '') + R(x - 82, 1346, 164, 16, 8, PRINT[i]);
      o += G(x, 1186 - up, who(k, i, {mood: lit ? 'grin' : 'smile', look: lit ? [0, .9] : [s * .6, .3], own: 1, hat: 1, L: s < 0 ? undefined : [-SIZE[i][0] / 2 - 26, -200], R: undefined}), z); });
    return o; }),
  /* الكود ينفتح مثل ساعة الوقواق، وتنطّ منه ثلاثة أجوبة على زنبركات */
  whenwhere: both((k) => { const {t, d, p} = k, I = p.ink, F = 1392, z = 1.42, cx = 540, cy = F - 144 * z, a0 = k.at('الإحصاءات|statistics', d * .14), W = [k.at('متى|when', d * .36), k.at('ومن|where', d * .6), Math.min(k.at('وبأي|what', d * .78), d - .95)].map((v) => v - .06), sc = k.at('مسحوا|scanned', d * .45);
    let o = C(cx, 1034, 378, p.vivid) + Array.from({length: 18}, (_, i) => { const a = (i * 20 + t * 5) * Math.PI / 180; return P(`M${(cx + 404 * Math.cos(a)).toFixed(1)} ${(1034 + 404 * Math.sin(a)).toFixed(1)} L${(cx + 434 * Math.cos(a)).toFixed(1)} ${(1034 + 434 * Math.sin(a)).toFixed(1)}`, p.vivid, 12); }).join('') + R(-80, F, 1240, 14, 0, I) + D(`M-80 ${F + 14} H1160 V1500 H-80Z`, p.light);
    const op = io(t, a0 - .2, .5), last = Math.max(...W.map((w) => t > w ? w : -9)), jig = last > 0 ? Math.exp(-(t - last) * 5) * Math.sin((t - last) * 30) : 0, seen = W.filter((w) => t > w).length;
    const watch: XY = seen === 0 ? [0, op > .4 ? .9 : .5] : seen === 1 ? [.8, -.6] : seen === 2 ? [-.8, -.6] : [-.7, .4];
    const up = Math.max(...W.map((w) => hop(t, w - .05, 1.1)));
    o += shade(k, cx, F - 1, 190) + G(cx, F - 1, who(k, 0, {own: 1, hat: 1, tag: op > 0 ? 0 : 1, mood: seen ? (t - last < .55 ? 'joy' : 'grin') : op > .3 ? 'oh' : 'smile', look: watch, L: [-158, lerp(-116, -262, up) + 8 * sin(t, 1.1)], R: [158, lerp(-116, -262, up) - 8 * sin(t, 1.1)]}), z, 1.6 * jig);
    // العلبة والدرفتين: نصف الكود على كل درفة
    const q = 118 * z, hw = q / 2 + 18, a = op * 74 * Math.PI / 180, half = (s: number) => `<g transform="translate(${s * hw} 0) scale(${Math.max(.2, Math.cos(a)).toFixed(3)} 1) skewY(${(s * op * -9).toFixed(2)})"><g transform="translate(${-s * hw} 0)" clip-path="url(#flsh${s > 0 ? 'r' : 'l'})">${R(-hw, -hw, hw * 2, hw * 2, 16, WH) + code(2, q, BLUE)}</g></g>`;
    if (op > 0) o += `<defs><clipPath id="flshl"><rect x="${-hw - 2}" y="${-hw - 2}" width="${hw + 2}" height="${hw * 2 + 4}"/></clipPath><clipPath id="flshr"><rect x="0" y="${-hw - 2}" width="${hw + 2}" height="${hw * 2 + 4}"/></clipPath></defs>` + G(cx, cy, R(-hw, -hw, hw * 2, hw * 2, 16, I) + R(-hw + 20, -hw + 20, hw * 2 - 40, hw * 2 - 40, 8, '#2A3550') + E(0, 40, 44, 14, I), 1, 1.6 * jig);
    // زنبرك من العلبة إلى الجواب
    const coil = (x1: number, y1: number, k1: number) => { const x0 = cx, y0 = cy + 26, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; let s = ''; for (let i = 0; i <= 96; i++) { const u = i / 96, w = u * 8 * Math.PI * 2, r = 24 * Math.min(1, u * 9, (1 - u) * 9), v = u * L + 13 * Math.cos(w), n = r * Math.sin(w); s += `${i ? 'L' : 'M'}${(x0 + ux * v - uy * n).toFixed(1)} ${(y0 + uy * v + ux * n).toFixed(1)}`; } return P(s, I, 15) + P(s, k1 ? k1 === 1 ? RED : GREEN : SKY, 7); };
    const spots: [number, number, number][] = [[898, 800, 6], [180, 806, -6], [176, 1196, -5]];
    const art = [
      () => { const h = Math.min(1, (t - W[0]) / .9), m = 330 * (1 - (1 - h) ** 3) + 30 * (t - W[0]); return P('M-62 84 L-84 118 M62 84 L84 118', I, 18) + [-1, 1].map((s) => G(s * 66, -92, D('M-44 20 A44 44 0 0 1 44 20Z', RED, `stroke="${I}" stroke-width="9" stroke-linejoin="round"`), 1, s * 36)).join('') + R(-9, -138, 18, 34, 6, I) + C(0, 0, 110, I) + C(0, 0, 92, WH) + Array.from({length: 12}, (_, i) => G(0, 0, R(-4, -84, 8, i % 3 ? 12 : 22, 4, i % 3 ? STEEL : I), 1, i * 30)).join('') + G(0, 0, R(-7, -46, 14, 54, 7, I), 1, 60 + m / 12) + G(0, 0, R(-5, -72, 10, 82, 5, RED), 1, m) + C(0, 0, 12, I); },
      () => D('M-118 40 L-40 16 L40 40 L118 16 V112 L40 136 L-40 112 L-118 136Z', WH, `stroke="${I}" stroke-width="10" stroke-linejoin="round"`) + D('M-40 16 L40 40 V136 L-40 112Z', p.light) + P('M-40 18 V112 M40 40 V134', STEEL, 6) + P('M-104 104 Q-60 60 -20 86 T100 50', SKY, 13) + G(0, 78 - 54 * hop(t, W[1] + .1, .45), E(0, 2, 30, 9, I, 'opacity=".25"') + D('M0 0 C-44 -56 -70 -84 -70 -126 A70 70 0 1 1 70 -126 C70 -84 44 -56 0 0Z', RED, `stroke="${I}" stroke-width="10" stroke-linejoin="round"`) + C(0, -126, 29, WH)),
      () => R(-104, -84, 208, 142, 16, I) + R(-90, -70, 180, 114, 6, SKY) + D('M-90 44 L20 -70 H70 L-40 44Z', WH, 'opacity=".3"') + D('M-128 58 H128 L112 84 H-112Z', SLATE, `stroke="${I}" stroke-width="8" stroke-linejoin="round"`) + G(76, 26, R(-46, -84, 92, 168, 18, GREEN, `stroke="${I}" stroke-width="9"`) + R(-32, -62, 64, 112, 7, WH) + E(-13, -14, 6, 8, I) + E(13, -14, 6, 8, I) + P('M-11 10 q11 11 22 0', I, 6) + C(0, 64, 7, WH), 1, 8),
    ];
    let items = ''; W.forEach((w, i) => { if (t <= w) return; const r = e(t, w, .26), wob = Math.exp(-(t - w) * 4.2) * Math.sin((t - w) * 19), [x, y, r0] = spots[i], fx = cx + (x - cx) * (r + .1 * wob), fy = cy + (y - cy) * (r + .1 * wob) + 5 * sin(t, .5, i * 2); o += coil(fx, fy + [20, 60, 10][i], i); items += un(k, fx, fy, art[i](), lerp(.3, 1.1, r), (k.m ? -1 : 1) * (r0 + 3 * sin(t, .45, i) + 12 * wob)); });
    o += op > 0 ? G(cx, cy, half(-1) + half(1), 1, 1.6 * jig) : '';
    // زبون يمسح من برّا
    const fl = Math.max(hop(t, sc - .04, .4), hop(t, a0 - .34, .3)), hx = 902 + 4 * sin(t, .5), hy = 1262;
    o += D(`M${hx - 66} ${hy - 58} L${cx + hw} ${cy - hw + 6} V${cy + hw - 6} L${hx - 66} ${hy + 40}Z`, op > .1 && fl < .02 ? WH : SKY, `opacity="${(.22 + .5 * fl).toFixed(3)}"`);
    o += P(`M1180 ${hy + 200} Q1080 ${hy + 120} ${hx + 50} ${hy + 62}`, BLUE, 74) + G(hx, hy, R(-66, -112, 132, 224, 24, I) + R(-54, -96, 108, 180, 12, WH) + un(k, 0, -6, P('M-34 -22 V-40 H-16 M16 -40 H34 V-22 M34 22 V40 H16 M-16 40 H-34 V22', fl > .02 ? GREEN : I, 9) + (fl > .02 || op > .5 ? P('M-18 0 L-5 14 L20 -14', GREEN, 12) : code(2, 44, I))) + [0, 1, 2, 3].map((i) => R(44, -52 + i * 34, 46, 28, 14, SKIN)).join('') + R(-84, 34, 70, 32, 16, SKIN), 1, -8);
    return o + items; }),
  /* سباق: اللي يُنادى عليه يتقدّم، والكأس عليها علامة سؤال */
  race: both((k) => { const {t, d, p, S} = k, I = p.ink, Y = [1290, 1392, 1190], Z = [.82, .86, .66], wk = k.at('أسبوع|week', d * .13), cmp = k.at('تقارن|compare', d * .27);
    const c1 = k.at('المقهى|café', d * .5) - .12, c2 = k.at('الكيس|bag', d * .69) - .12, c3 = Math.min(k.at('المعرض|fair', d * .85) - .14, d - .92), nm = S('أسبوع', 'Week');
    // ترتيب كل عدّاء عبر الزمن
    const T0 = [[650, 424, 868], [420, 676, 908], [668, 408, 908], [904, 664, 446]], step = [c1, c2, c3].map((v) => io(t, v, .46)), xs = [0, 1, 2].map((i) => lerp(lerp(lerp(T0[0][i], T0[1][i], step[0]), T0[2][i], step[1]), T0[3][i], step[2]) + (12 + 14 * (1 - step[0])) * sin(t, .55, i * 2.1)), lead = t > c3 + .1 ? 2 : t > c2 + .1 ? 1 : t > c1 + .1 ? 0 : -1;
    let o = C(236, 868, 226, p.light) + R(-80, 1096, 1240, 318, 0, p.light) + R(-80, 1090, 1240, 12, 0, I) + R(-80, 1400, 1240, 14, 0, I) + [1198, 1298].map((y) => R(-80, y, 1240, 8, 0, I, 'opacity=".8"')).join('');
    for (let j = 0; j < 8; j++) for (let i = 0; i < 3; i++) { const y = 1102 + j * 37.25, x = 180 - j * 13 + i * 40; o += D(`M${x} ${y} h40 l-13 37.6 h-40Z`, (i + j) % 2 ? WH : I); }
    // منصّة بلا أرقام، وكأس عليها السؤال
    const step1 = (x: number, y: number, w: number, c: string) => R(x, y, w, 1092 - y, 6, WH, `stroke="${I}" stroke-width="10"`) + R(x + 5, y + 5, w - 10, 20, 0, c);
    o += step1(50, 1006, 124, SKY) + step1(300, 1028, 124, GREEN) + step1(166, 950, 142, RED);
    o += G(237, 944, P('M-70 -218 C-138 -222 -132 -118 -54 -114 M70 -218 C138 -222 132 -118 54 -114', I, 30) + P('M-70 -218 C-138 -222 -132 -118 -54 -114 M70 -218 C138 -222 132 -118 54 -114', GOLD, 13) + D('M-84 -246 H84 C84 -128 56 -78 18 -66 V-40 H58 V0 H-58 V-40 H-18 V-66 C-56 -78 -84 -128 -84 -246Z', GOLD, `stroke="${I}" stroke-width="11" stroke-linejoin="round"`) + D('M-62 -232 H-40 C-40 -150 -30 -112 -8 -92 C-44 -108 -62 -150 -62 -232Z', WH, 'opacity=".55"') + un(k, 2, -118, T(0, 0, S('؟', '?'), 138, I), 1 + .06 * sin(t, 1.4), 4 * sin(t, .8)), 1, 1.5 * sin(t, .6));
    // غبار وخطوط سرعة خلف الجميع
    const ord = [2, 0, 1];
    ord.forEach((i) => { const x = xs[i], z = Z[i], sp = lead === i ? 1 : .55, w2 = SIZE[i][0] / 2;
      o += shade(k, x + 6, Y[i] - 2, 108 * z) + [0, 1, 2].map((j) => P(`M${x + (w2 + 58 + (i === 1 ? 34 : 0)) * z + j * 12} ${Y[i] - (120 + j * [92, 84, 130][i]) * z} h${((60 + j * 26) * sp + 14 * sin(t, 3, j + i)).toFixed(1)}`, I, 9, `opacity="${(.35 + .5 * sp).toFixed(2)}"`)).join('')
        + [0, 1, 2].map((j) => { const u = (t * 2.4 + j / 3 + i * .2) % 1; return C(x + (w2 + 10 + u * 110) * z, Y[i] - 8 - u * 26, (8 + 20 * u) * z, WH, `opacity="${(.9 * (1 - u)).toFixed(2)}" stroke="${I}" stroke-width="3" stroke-opacity=".35"`); }).join(''); });
    // صاحب المقهى يرفع روزنامة الأسبوع فوق راسه
    const bx = Array.from({length: 7}, (_, i) => { const x = (k.m ? -1 : 1) * (150 - i * 50), on7 = e(t, wk - .5 + i * .13, .2); return R(x - 21, 12, 42, 42, 9, on7 > 0 ? WH : FOG, `stroke="${STEEL}" stroke-width="4"`) + PD(`M${x - 12} 33 L${x - 3} 43 L${x + 13} 22`, GREEN, 11, on7); }).join(''), sway = 1.6 * sin(t, .7), up = 6 * Math.abs(sin(t, 1.1));
    o += G(722, 1114, man(k, {look: {x: -.9, y: .7, mouth: lead >= 0 ? 'grin' : 'smile', eyes: 'wide', brow: .4}, hands: [[-276, -596 - up], [276, -596 - up]], held: ''}), .7)
      + un(k, 722, 690 - up * .7, R(-192, -76, 384, 152, 22, WH, `stroke="${I}" stroke-width="10"`) + D('M-187 -6 V-54 q0 -17 17 -17 H170 q17 0 17 17 V-6Z', RED) + [-1, 1].map((s) => R(s * 120 - 8, -96, 16, 40, 8, I)).join('') + T(0, -29, nm, 52, WH) + bx, 1, sway) + [-1, 1].map((s) => R(722 + s * 192 - 19, 1114 - (596 + up) * .7 - 24 + s * 5 * sin(t, .7), 38, 48, 17, SKIN)).join('');
    ord.forEach((i) => { const win = lead === i, w2 = SIZE[i][0] / 2, sy = -SIZE[i][2] - SIZE[i][1] * [.47, .46, .52][i], a = sin(t, 2.07, i * 1.3), by = 12 * Math.abs(sin(t, 2.07, i * 1.3 + .6));
      o += G(xs[i], Y[i] - 3, G(0, -by, who(k, i, {own: 1, hat: 1, run: 1, ph: i * 1.3, mood: win ? 'grin' : lead >= 0 && t > cmp ? 'worry' : 'go', look: [-.85, -.05], L: [-w2 - 44 - 30 * a, sy + 34 - 46 * a], R: [w2 + 40 + (i === 1 ? 32 : 0) - 24 * a, sy + 40 + 44 * a]}), 1, win ? -9 : -6), Z[i]); });
    return o; }),
  /* بستاني يسقي اللي يطلّع أوراق، وينقل النايم من الظلّ للشمس */
  watering: both((k) => { const {t, d, p} = k, I = p.ink, F = 1392, w1 = k.at('اطبع|Print', d * .26), mo = k.at('أكثر|more', d * .34), sl = k.at('نام|sleepy', d * .64) - .1, mv = Math.min(k.at('شوف|new', d * .76), d - 1.35), go = e(t, mv, .7), wake = io(t, mv + .42, .42), up = wake > .5;
    const pour = io(t, w1 - .25, .4) * (1 - io(t, sl - .1, .4)), sx = lerp(376, 176, go);
    // الشمس وبقعتها، والغيمة وظلّها
    let o = D(`M58 720 L-10 ${F} H330 L150 700Z`, p.vivid, `opacity="${(.3 + .35 * wake).toFixed(3)}"`) + G(84, 686, Array.from({length: 12}, (_, i) => G(0, 0, D('M-13 -92 L0 -128 L13 -92Z', p.vivid, `stroke="${I}" stroke-width="7" stroke-linejoin="round"`), 1, i * 30 + t * 8)).join('') + C(0, 0, 80, p.vivid, `stroke="${I}" stroke-width="9"`) + E(-26, -10, 9, 12, I) + E(26, -10, 9, 12, I) + (up ? D('M-32 16 H32 C30 50 -30 50 -32 16Z', I) + D('M-19 40 Q0 28 19 40 Q11 47 0 47 T-19 40Z', RED) : P('M-24 20 q24 22 48 0', I, 9)), (1 + .07 * wake) * .93);
    o += D(`M290 800 H474 L514 ${F} H240Z`, I, 'opacity=".12"') + R(-80, F, 1240, 14, 0, I);
    const pot = (c: string, wheel = 0) => (wheel ? [-52, 52].map((x) => G(x, 128, C(0, 0, 20, I) + C(0, 0, 8, WH) + R(-2, -16, 4, 32, 2, FOG), 1, wheel)).join('') : '') + D('M-86 10 H86 L68 122 H-68Z', c) + D('M86 10 L68 122 H34 L46 10Z', I, 'opacity=".2"') + R(-98, -16, 196, 36, 9, c) + R(-98, 12, 196, 10, 4, I, 'opacity=".25"');
    // نبتة المنشورات
    const px = 896, sq = pour * .03 * sin(t, 1.8), bend = 2.4 * sin(t, .5), MN: [number, number, number][] = [[1052, 1186, 6], [742, 1002, -8], [1062, 1010, 9], [748, 812, -10], [1050, 838, 8]];
    o += shade(k, px, F - 1, 112);
    MN.forEach(([x, y], i) => { const g = e(t, mo - .12 + i * .13, .34); o += PD(`M${px} 1250 C${px} ${lerp(1250, y, .4)} ${lerp(px, x, .7)} ${y + 40} ${x} ${y - 4}`, GREEN, 12, g); });
    o += P(`M${px} 1260 Q${px - 8} 1200 ${px} 1120`, GREEN, 22) + [[-1, 1206, 1], [1, 1226, .9]].map(([s, y, z]) => G(px, y, D('M0 0 C20 -46 74 -50 98 -22 C76 14 28 20 0 0Z', GREEN) + P('M8 -4 Q46 -24 82 -20', I, 5, 'opacity=".45"'), z, s < 0 ? 184 + 5 * sin(t, .6) : -4 + 5 * sin(t, .6, 1))).join('');
    MN.forEach(([x, y, r], i) => { const g = b(t, mo + .17 + i * .13, .34); if (g > .02) o += G(x, y, who(k, 0, {own: 1, arms: false, legs: false, leg: 0, ph: i * 1.7, mood: 'grin', look: [Math.sign(px - x) * .5, .3]}), .37 * g, r + 4 * sin(t, .7, i)); });
    o += G(px, 1136, who(k, 0, {own: 1, hat: 1, leg: 0, legs: false, mood: pour > .3 || t > mo ? 'joy' : 'smile', look: [-.7, .4], L: [-150, t > mo ? -270 + 10 * sin(t, 1.6) : -120], R: [150, t > mo ? -270 - 10 * sin(t, 1.6) : -120]}), .85 * (1 + sq), bend) + G(px, 1266, D('M-84 4 Q0 -22 84 4Z', BARK) + pot(RED));
    // النايم: لوحة نص مطوية في أصيص على عجل
    const nod = up ? 0 : 5 + 2.5 * sin(t, .32), hopz = 22 * hop(t, mv + .8, .36);
    o += shade(k, sx, F - 1, 110) + G(sx, F - 146 - hopz, G(0, 12, who(k, 2, {own: 1, hat: 1, leg: 0, legs: false, roll: lerp(.62 + .012 * sin(t, .32), 1, wake), mood: up ? 'joy' : wake > .1 ? 'oh' : 'sleep', L: up ? [-150, -470 + 8 * sin(t, 1.6)] : [-118, -60], R: up ? [150, -470 - 8 * sin(t, 1.6)] : [118, -60]}), .7, nod) + pot(BLUE, 1 - go * 640));
    if (!up) o += [0, 1, 2].map((i) => { const u = (t * .38 + i / 3) % 1, big = 1 + .35 * hop(t, sl, .5); return un(k, sx - 84 - u * 74, 1012 - u * 128, T(0, 0, 'z', 92, I), (.45 + .6 * u) * big * Math.min(1, u * 6, (1 - u) * 5) * (1 - cl(wake * 4)), -10 + 8 * sin(t, .5, i)); }).join('');
    const cx = 384 + 8 * sin(t, .25); o += G(cx, 756, D('M-90 40 a44 44 0 0 1 6 -88 a62 62 0 0 1 116 -16 a50 50 0 0 1 62 104Z', FOG, `stroke="${I}" stroke-width="8" stroke-linejoin="round"`), 1.1);
    // صاحب المقهى بمرشّة ومجرفة
    const mx = 604, z = .92, thr = hop(t, mv - .12, .5), hl: XY = [-140 - 74 * thr, -232 + 10 * thr], hr: XY = [148, lerp(-300, -344, pour) + 4 * sin(t, .9)], ang = lerp(-6, 34, pour);
    const can = G(hr[0], hr[1], P('M52 84 L128 6', I, 30) + P('M52 84 L128 6', SKY, 14) + D('M-54 22 H54 L62 112 H-62Z', SKY, `stroke="${I}" stroke-width="9" stroke-linejoin="round"`) + D('M-58 66 H58 L62 90 H-60Z', WH, 'opacity=".45"') + G(132, 2, D('M-26 -14 L22 -24 V24 L-26 14Z', SKY, `stroke="${I}" stroke-width="8" stroke-linejoin="round"`), 1, -46) + P('M-42 20 C-42 -18 42 -18 42 20', I, 13), 1, ang);
    const rake = P(`M${hl[0] + 62} ${hl[1] - 190} L${hl[0] - 46} ${hl[1] + 141}`, WOOD, 17) + G(hl[0] - 50, hl[1] + 152, R(-14, -40, 22, 80, 6, SLATE), 1, 18);
    o += shade(k, mx, F - 1, 124) + G(mx, F, man(k, {look: {x: t > sl ? -.9 : .9, y: t > sl ? .3 : -.1, mouth: up || t < sl ? 'grin' : 'oh', brow: t > sl && !up ? .7 : .2}, cap: CAPS.straw(), hands: [hl, hr], held: rake + can}), z, -3 * thr);
    if (pour > .5) { const a = ang * Math.PI / 180, tx = mx + z * (hr[0] + 150 * Math.cos(a) + 14 * Math.sin(a)), ty = F + z * (hr[1] + 150 * Math.sin(a) - 14 * Math.cos(a)); for (let i = 0; i < 12; i++) { const u = (t * 2.1 + i / 12) % 1, q = (i % 4 - 1.5) * 9; o += E(tx + 4 + q + u * (24 + q * .5), ty + 10 + u * u * (1256 - ty - 12) + u * 6, 6, 11, SKY, `stroke="${I}" stroke-width="3" stroke-opacity=".5"`); } }
    return o; }),
  /* محوّل سكّة: الكود مكانه، والوجهة تتبدّل */
  railswitch: both((k) => { const {t, d, p, S} = k, I = p.ink, F = 1392, of = k.at('العرض|offer', d * .15), sw = k.at('تبدّل|switch', d * .4) - .05, go = Math.min(k.at('يفتحها|opens', d * .56) - .12, d - 2), pp = Math.min(k.at('الورق|paper', d * .74), d - 1.25), st = Math.min(k.at('يبقى|stays', d * .84), d - .85);
    const nw = b(t, of - .1, .45), flip = io(t, sw, .36), on2 = flip > .5, z = 1.1, fx = 892, cy = F - 144 * z, J = 604;
    // محطتان: لوحتا صفحة على عمودين
    const card = (x: number, y: number, s: string, old: number, k1: number, r: number) => un(k, x, y, R(-182, -116, 364, 232, 24, I) + R(-170, -104, 340, 208, 15, old > .5 ? FOG : WH) + D('M-170 -54 V-89 q0 -15 15 -15 H155 q15 0 15 15 V-54Z', old > .5 ? SLATE : SKY) + [0, 1, 2].map((i) => C(-144 + i * 26, -79, 8, WH)).join('') + T(0, 24, s, Math.min(74, 74 * 306 / width(s, 74)), old > .5 ? SLATE : I)
      + (old > .5 ? P('M-58 66 q9 -12 18 0 t18 0 t18 0 t18 0 t18 0 t18 0', SLATE, 8) : D('M-30 52 H30 C27 88 -27 88 -30 52Z', I) + D('M-17 74 Q0 62 17 74 Q10 81 0 81 T-17 74Z', RED)), k1, r);
    let o = R(-80, F, 1240, 14, 0, I) + R(84, 700, 20, F - 700, 4, I) + R(336, 700, 20, F - 700, 4, I);
    const main = `M${fx - 74 * z} ${cy} H${J}`, low = `M${J} ${cy} H396`, high = `M${J} ${cy} C500 ${cy} 446 1170 446 1070 V900 C446 800 440 752 396 752`;
    o += on2 ? rail(low, LEAD, STEEL, 21) + rail(high, I, BARK, 66) : rail(high, LEAD, STEEL, 66) + rail(low, I, BARK, 21);
    o += card(220, 1232, S('عرض قديم', 'Old offer'), on2 ? 1 : 0, 1, on2 ? -4 * Math.min(1, (t - sw) * 2) : 0);
    o += nw < 1 ? R(38, 636, 364, 232, 24, p.light, `stroke="${I}" stroke-width="9" stroke-dasharray="26 20"`) : '';
    if (nw > .02) o += card(220, 752, S('عرض جديد', 'New offer'), 0, nw * (1 + .06 * hop(t, go + .95, .4)), 1.4 * sin(t, .6)) + spark(220, 752, cl((t - go - .95) / .55), WH, 210, 270, 14);
    // الورقة ثابتة مكانها
    
    const hl = b(t, pp - .12, .4) * (1 + .05 * hop(t, st, .4)); if (hl > .02) o += G(fx, F, D('M-184 0 V-330 A184 184 0 0 1 184 -330 V0Z', p.light), hl);
    o += shade(k, fx, F - 1, 140);
    o += G(fx, F - 1, who(k, 0, {own: 1, hat: 1, mood: t > st ? 'grin' : t > pp - .1 ? 'smile' : t > go ? 'grin' : 'sly', look: t > pp - .1 ? [0, .1] : t > go && t < go + 1.1 ? [-.9, .3] : [-.9, -.1], L: [-122, -182], R: [122, -182]}), z);
    o += rail(main, I, BARK, 21) + C(J, cy, 27, I) + C(J, cy, 16, on2 ? GREEN : GOLD);
    // زائر يطلع من الكود ويروح للوجهة
    const route = `M${fx - 74 * z} ${cy} H${J} ` + high.slice(high.indexOf('C')), ride = io(t, go, 1.05), kid = (x: number, y: number, m: number) => G(x, y, un(k, 0, 0, G(0, -46, C(-34, 4, 8, SKIN) + C(34, 4, 8, SKIN) + D('M-33 -18 C-33 -52 33 -52 33 -18 V10 C33 32 18 43 0 43 C-18 43 -33 32 -33 10Z', SKIN) + D('M-37 -6 C-46 -44 -26 -60 4 -58 C30 -60 46 -38 37 -6 C34 -16 31 -21 27 -28 C10 -21 -12 -23 -23 -31 C-29 -24 -34 -17 -37 -6Z', HAIR) + C(-13, -1, 5, HAIR) + C(13, -1, 5, HAIR) + D('M-13 18 H13 C12 33 -12 33 -13 18Z', I))) + D('M-52 -10 H52 L44 34 H-44Z', RED, `stroke="${I}" stroke-width="8" stroke-linejoin="round"`) + C(-24, 40, 13, I) + C(24, 40, 13, I) + C(-24, 40, 5, WH) + C(24, 40, 5, WH), m);
    // ناظر المحطة على رصيفه يشدّ الذراع
    const mx = 646, my = 1150, mz = .84, ang = lerp(12, -34, flip) + 5 * hop(t, sw + .3, .3), lx = 552, L = 196, hx = lx + L * Math.sin(ang * Math.PI / 180), hy = my - 8 - L * Math.cos(ang * Math.PI / 180);
    o += R(516, my, 222, 26, 6, I) + R(530, my + 26, 18, 40, 0, I) + R(706, my + 26, 18, 40, 0, I) + G(lx, my - 4, R(-11, -L - 6, 22, L + 6, 9, I) + R(-34, -14, 68, 20, 8, SLATE), 1, ang);
    o += G(mx, my, man(k, {look: {x: t > pp ? .9 : -.9, y: t > pp ? .5 : t > go ? -.2 : .2, mouth: t > sw ? 'grin' : 'smile', brow: .3}, cap: CAPS.rail(k), hands: [[(hx - mx) / mz, (hy - my) / mz], [98, -204]]}), mz, -2.5 * hop(t, sw - .05, .5)) + C(hx, hy, 21, RED, `stroke="${I}" stroke-width="7"`);
    // دبابيس تثبّت الورقة
    [[-104, -320], [106, -14], [-106, -16]].forEach(([x, y], i) => { const v = b(t, st - .1 + i * .12, .22); if (v > .02) o += G(fx + x * z, F - 1 + (y - 62) * z, E(5, 9, 17, 12, I, 'opacity=".25"') + C(0, 0, 18, RED, `stroke="${I}" stroke-width="7"`) + C(-6, -6, 5, WH), 1.9 - .9 * v); });
    // يمرّ قدّام الرصيف
    if (ride > 0 && ride < 1) { const h = on(route, ride); o += kid(h.x, h.y - 22, Math.min(1.12, ride * 12, (1 - ride) * 12)); }
    return o; }),
  /* البوستر الأخير: مقابلة صحفية، والورقة تجاوب */
  flyerposter: both((k) => { const {t, d, p, S} = k, I = p.ink, F = 1283, ask = k.at('اسأل|ask', d * .3) - .1, wh = k.at('وين|where', d * .5) - .45, an = Math.min(k.at('العميل|from', d * .62) + .22, d - 1.3), nm = k.at('كيو|QR', d * .88), fx = 540, z = 1.16, en = k.m;
    const got = t > an, talk = got && t < an + 1 ? Math.sin((t - an) * 26) : 1, mic = io(t, ask - .1, .45), qb = b(t, wh, .4) * (1 - .14 * io(t, an - .1, .3)), ab = b(t, an, .45);
    let o = C(fx, 968, 318, p.vivid) + Array.from({length: 20}, (_, i) => { const a = (i * 18 + t * 5) * Math.PI / 180; return P(`M${(fx + 340 * Math.cos(a)).toFixed(1)} ${(968 + 340 * Math.sin(a)).toFixed(1)} L${(fx + 366 * Math.cos(a)).toFixed(1)} ${(968 + 366 * Math.sin(a)).toFixed(1)}`, p.vivid, 11); }).join('') + D(`M-20 ${F} H1100 V1345 H-20Z`, p.light) + R(-20, F, 1120, 12, 0, I);
    // الكيس واللوحة ورا، رافعين إيديهم
    const wv = (i: number) => 14 * sin(t, 1.3, i * 2), jmp = (i: number) => 14 * Math.abs(sin(t, .9, i * 1.6)) * (got ? .4 : 1);
    o += shade(k, 756, F - 1, 80) + G(756, F - 1 - jmp(1), who(k, 2, {own: 1, hat: 1, mood: got ? 'joy' : 'grin', look: [-.8, .1], R: [140 + wv(1), -600], L: [-140, -210]}), .66, 2) + shade(k, 908, F - 1, 100) + G(908, F - 1 - jmp(2), who(k, 1, {own: 1, hat: 1, mood: got ? 'joy' : 'grin', look: [-.8, -.2], R: [164 + wv(2), -438], L: [-160, -160]}), .74);
    // الورقة نجمة المقابلة
    const sqz = .03 * hop(t, an, .4) + (got ? .012 * talk : 0);
    o += shade(k, fx, F - 1, 140) + `<g transform="translate(${fx} ${F - 1}) scale(${(z * (1 - sqz)).toFixed(4)} ${(z * (1 + sqz)).toFixed(4)})">` + who(k, 0, {own: 1, hat: 1, mood: got ? (talk > -.2 ? 'grin' : 'oh') : t > ask ? 'oh' : 'smile', look: got ? [.1, 0] : t > ask ? [-.9, .1] : [-.3, 0], ping: Math.max(0, hop(t, nm - .1, .9)), L: got ? [-150 + 4 * sin(t, 1.2), -418 + 8 * sin(t, 1.2)] : [-122, -182], R: [122, -182]}) + '</g>';
    // صاحب المقهى بالميكروفون
    const mx = 152, mz = .96, hx = lerp(146, 236, mic), hy = lerp(-250, -272, mic) + 4 * sin(t, .8);
    const mk = G(hx, hy, D('M-13 -8 L-9 86 H9 L13 -8Z', I) + C(0, -30, 32, SLATE, `stroke="${I}" stroke-width="8"`) + P('M-22 -40 L10 -8 M-10 -52 L22 -20 M-22 -20 L10 -52 M-10 -8 L22 -40', LEAD, 4) + R(-22, -6, 44, 15, 6, RED), 1, lerp(8, 38, mic));
    o += shade(k, mx, F - 1, 118) + G(mx, F, man(k, {look: {x: .9, y: got ? -.2 : 0, mouth: got ? 'grin' : t > wh - .1 && t < an - .2 && Math.sin(t * 24) > 0 ? 'oh' : 'smile', brow: got ? .6 : .2}, hands: [[-108, -182], [hx, hy + 14]], held: mk}), mz);
    o += say(k, en ? 206 : 188, 668, S('من وين؟', 'Where from?'), en ? 47 : 62, WH, I, [-26, 104], qb);
    return o + say(k, en ? 836 : 838, 668, S('من المقهى', 'From the café'), en ? 53 : 70, BLUE, WH, [-150, 162], ab * (1 + .015 * sin(t, .9))); }),
};
